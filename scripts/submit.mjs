import { execFileSync } from 'node:child_process'
import { existsSync, lstatSync, readFileSync, realpathSync, unlinkSync } from 'node:fs'
import { randomUUID } from 'node:crypto'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { Script } from 'node:vm'

const repo = 'kanice888-max/motion-kit'
const remote = 'https://github.com/' + repo + '.git'
const root = fileURLToPath(new URL('../', import.meta.url))
const owners = { dot: 'D', muse: 'M' }

export function inspect(cwd, file) {
  file = file.replaceAll('\\', '/').replace(/^\.\//, '')
  const match = /^works\/(dot|muse)\/(\d{4}-\d{2}-\d{2})-([DM]\d{2})\/component\.js$/.exec(file)
  if (!match) throw Error('路径应为 works/作者/YYYY-MM-DD-题号/component.js')
  const [, author, date, id] = match
  const day = new Date(date + 'T00:00:00Z')
  if (!Number.isFinite(+day) || day.toISOString().slice(0, 10) !== date) throw Error('日期无效')
  const pool = readFileSync(join(cwd, 'TOPICS.md'), 'utf8')
  if (owners[author] !== id[0] || !pool.includes('| ' + id + ' |')) throw Error('题号或归属不符')
  const path = join(realpathSync(cwd), file)
  if (realpathSync(path) !== path || !lstatSync(path).isFile()) throw Error('仅允许普通文件')
  const code = readFileSync(path)
  const source = new TextDecoder('utf-8', { fatal: true }).decode(code)
  if (/<(?:!doctype\s+html|\/?(?:html|head|body|script))(?=[\s/>])/i.test(source)) {
    throw Error('只交组件，页面和脚本标签由网站生成')
  }
  const signature = /^\s*function\s+mk([DM]\d{2})\s*\(\s*host\s*,\s*theme\s*,\s*changed\s*,\s*initialValue\s*\)\s*\{/
  if (signature.exec(source)?.[1] !== id || !/\bsetTheme\b/.test(source) || !/\bvalue\b/.test(source)) {
    throw Error('请按 DELIVERY.md 提供 mk' + id + ' 的挂载函数、value 和 setTheme')
  }
  // Compile only. Never run a candidate as part of uploading it.
  new Script(source, { filename: file })
  new Script('(' + source.trim().replace(/;$/, '') + '\n)', { filename: file })
  const key = date + '-' + id
  return { file, code, author, date, id, key, branch: 'delivery/' + author + '/' + key }
}

// Read only public PR metadata. Closed PRs still count after branch deletion.
async function history() {
  const prs = []
  for (let page = 1; ; page++) {
    const res = await fetch('https://api.github.com/repos/' + repo + '/pulls?state=all&per_page=100&page=' + page,
      { signal: AbortSignal.timeout(20000) })
    if (!res.ok) throw Error('无法核对历史 PR，GitHub HTTP ' + res.status)
    const rows = await res.json()
    for (const { head, html_url, state } of rows) {
      if (head.repo?.full_name === repo) prs.push({ branch: head.ref, url: html_url, state })
    }
    if (rows.length < 100) return prs
  }
}

function run(cwd, args, opts = {}) {
  return execFileSync('git', args, { cwd, encoding: 'utf8', windowsHide: true, ...opts }).trim()
}

export function inventory(cwd, url, author, prs) {
  const git = (...args) => run(cwd, args)
  const prefix = 'delivery/' + author + '/'
  const heads = new Map(git('ls-remote', '--heads', url, 'main', prefix + '*')
    .split('\n').filter(Boolean).map(row => row.split(/\s+refs\/heads\//).reverse()))
  const main = heads.get('main')
  if (!main) throw Error('未找到远端 main')
  git('fetch', '--no-tags', '--no-write-fetch-head', url, main)
  const works = git('ls-tree', '--name-only', main, 'works/' + author + '/').split('\n')
  const keys = new Set(works.map(path => path.split('/').at(-1)).filter(Boolean))
  for (const branch of [...heads.keys(), ...prs.map(p => p.branch)]) {
    if (branch.startsWith(prefix)) keys.add(branch.slice(prefix.length))
  }
  return { main, heads, keys, prs }
}

// Build a single-file commit without touching the current branch or staging area.
export function upload(cwd, url, item, records) {
  const { main, heads, keys, prs } = records
  const { file, code, branch, key, date, id, author } = item
  for (const other of keys) {
    if (other !== key && (other.startsWith(date + '-') || other.endsWith('-' + id))) {
      throw Error('日期或题号已占用 ' + other)
    }
  }
  const prior = prs.find(p => p.branch === branch)
  if (prior?.state === 'closed') throw Error('原 PR 已结束，请查看 ' + prior.url)
  const git = (...args) => run(cwd, args)
  if (git('ls-tree', main, file)) throw Error('main 已有该作品，请沿用原结果')
  let sha = heads.get(branch)
  if (!sha && prior) throw Error('原 PR 分支缺失，请检查 ' + prior.url)
  if (sha) {
    git('fetch', '--no-tags', '--no-write-fetch-head', url, sha)
    const files = git('diff', '--name-only', main + '...' + sha)
    if (files) {
      const oid = run(cwd, ['hash-object', '--stdin'], { input: code })
      if (files !== file || git('rev-parse', sha + ':' + file) !== oid) {
        throw Error('已有分支内容不同，请核对原作，禁止覆盖')
      }
      return { sha, prior }
    }
    if (sha !== main) throw Error('已有空分支的基线不同，请先核对')
  }
  const index = resolve(cwd, git('rev-parse', '--git-path', 'delivery-' + randomUUID()))
  const isolated = (...args) => run(cwd, args, { env: { ...process.env, GIT_INDEX_FILE: index } })
  try {
    isolated('read-tree', main)
    const oid = run(cwd, ['hash-object', '-w', '--stdin'], { input: code })
    isolated('update-index', '--add', '--cacheinfo', '100644', oid, file)
    sha = git('commit-tree', isolated('write-tree'), '-p', main, '-m', 'Submit ' + author + ' ' + key)
    git('push', url, sha + ':refs/heads/' + branch)
    return { sha, prior }
  } finally {
    if (existsSync(index)) unlinkSync(index)
  }
}

function createPR({ branch, author, key, file }, sha, checked) {
  const gh = join(process.env.ProgramFiles || 'C:\\Program Files', 'GitHub CLI', 'gh.exe')
  const body = '组件 ' + file + (checked ? '\n\nSelf-checked: ' + sha : '')
  try {
    return execFileSync(existsSync(gh) ? gh : 'gh', [
      'pr', 'create', '--repo', repo, '--base', 'main', '--head', branch,
      '--title', '[' + author + '] ' + key, '--body', body
    ], { cwd: root, encoding: 'utf8', windowsHide: true, env: { ...process.env, GH_PROMPT_DISABLED: '1' } }).trim()
  } catch {
    throw Error('已提交，待建 PR。请用 GitHub 工具核对并补建 ' + branch + ' → main，或登录 gh 后重跑同一命令。')
  }
}

async function main(args) {
  const [first, second] = args
  if (first === '--list' && Object.hasOwn(owners, second) && args.length === 2) {
    const { keys } = inventory(root, remote, second, await history())
    console.log([...keys].sort().join('\n') || '尚无远端交付记录')
    return
  }
  const check = first === '--check'
  const checked = first === '--self-checked'
  if (args.length !== (check || checked ? 2 : 1)) throw Error('用法 node scripts/submit.mjs [--check|--self-checked] works/作者/YYYY-MM-DD-题号/component.js 或 --list dot|muse')
  const item = inspect(root, check || checked ? second : first)
  console.log(item.file, '→', item.branch)
  if (check) return
  const records = inventory(root, remote, item.author, await history())
  const { sha, prior } = upload(root, remote, item, records)
  console.log('https://github.com/' + repo + '/commit/' + sha)
  console.log(prior?.url || createPR(item, sha, checked))
  if (prior && checked) console.log('已有 PR，按 DELIVERY.md 核对并更新正文中的 Self-checked: ' + sha)
  if (!checked) console.log('尚未声明自检通过。实测完成后在 PR 正文单独一行添加 Self-checked: ' + sha)
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2)).catch(error => {
    console.error(error.message)
    process.exitCode = 1
  })
}
