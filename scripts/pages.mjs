import { cpSync, existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { inspect } from './submit.mjs'

const repo = 'kanice888-max/motion-kit'
const groups = new Map([
  ['按钮与操作', 'actions'], ['选择与设置', 'choices'], ['输入与编辑', 'inputs'],
  ['导航', 'navigation'], ['浮层', 'overlays'], ['反馈', 'feedback'],
  ['浏览与布局', 'layout'], ['数据与内容', 'data']
])

export function topics(markdown) {
  const map = new Map()
  let category
  for (const line of markdown.split(/\r?\n/)) {
    if (line.startsWith('## ')) category = line.slice(3).trim()
    if (!/^\| [DM]\d\d \|/.test(line)) continue
    const [, key, family, description] = line.split('|').map(s => s.trim())
    if (map.has(key) || !groups.has(category) || !family || !description) throw Error('选题池错误 ' + key)
    map.set(key, { id: key.toLowerCase(), family, description, group: groups.get(category) })
  }
  return map
}

export function validatePR(item, pr) {
  if (pr.base.ref !== 'main' || pr.base.repo.full_name !== repo ||
      pr.head.repo?.full_name !== repo || pr.head.ref !== item.branch ||
      pr.changed_files !== 1 || pr.draft) throw Error('交付分支、目标或文件数量不符')
}

// The bot records the exact self-checked revision in the squash title.
// Only a matching merged PR and its original blob can enter the public build.
export function verify(item, commit, pr, files) {
  validatePR(item, pr)
  if (!pr.merged || pr.user?.login !== 'kanice888-max' ||
      pr.merged_by?.login !== 'github-actions[bot]' ||
      pr.merge_commit_sha !== commit.sha ||
      commit.title !== 'Publish ' + item.id + ' (#' + pr.number + ') ' + pr.head.sha ||
      files.length !== 1 || files[0].status !== 'added' ||
      files[0].filename !== item.file || files[0].sha !== commit.blob) {
    throw Error('未找到匹配的自动合并记录 ' + item.file)
  }
}

function git(...args) {
  return execFileSync('git', args, { encoding: 'utf8' }).trim()
}

function api(path) {
  return JSON.parse(execFileSync('gh', ['api', 'repos/' + repo + '/pulls/' + path], { encoding: 'utf8' }))
}

function checkOrigin(item) {
  const [sha, title] = git('log', '-1', '--format=%H%n%s', '--', item.file).split('\n')
  const number = /^Publish [DM]\d\d \(#(\d+)\) [0-9a-f]{40}$/.exec(title)?.[1]
  if (!number) throw Error('缺少发布记录 ' + item.file)
  const blob = git('rev-parse', 'HEAD:' + item.file)
  const pr = api(number)
  verify(item, { sha, title, blob }, pr, api(number + '/files'))
  return { publishedAt: pr.merged_at }
}

export function collect(root, authorize) {
  const pool = topics(readFileSync(join(root, 'TOPICS.md'), 'utf8'))
  const used = new Set()
  const entries = []
  for (const author of ['dot', 'muse']) {
    const dir = join(root, 'works', author)
    if (!existsSync(dir)) continue
    for (const key of readdirSync(dir)) {
      const file = 'works/' + author + '/' + key + '/component.js'
      const item = inspect(root, file)
      if (used.has(item.id)) throw Error('题号重复 ' + key)
      used.add(item.id)
      const { publishedAt } = authorize(item) ?? {}
      const source = item.code.toString()
      const topic = pool.get(item.id)
      if (!topic) throw Error('没有对应选题 ' + key)
      const name = source.match(/^\s*\/\/ @name (.+)$/m)?.[1].trim() || topic.family
      const keyboard = source.match(/^\s*\/\/ @keyboard (.+)$/m)?.[1].trim() || '按 Tab 聚焦控件，使用键盘操作。'
      if (name.length > 40 || /[<>&]/.test(name)) throw Error('控件名称无效 ' + item.id)
      // Keep the author's work date separate from the verified merge timestamp.
      entries.push({ ...topic, name, keyboard, key: item.id, date: item.date, author, source,
        publishedAt: publishedAt ?? item.date + 'T00:00:00+08:00' })
    }
  }
  return entries.sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt) || a.id.localeCompare(b.id))
}

export function build(root, entries, out) {
  if (existsSync(out)) throw Error('请使用新的空输出路径')
  cpSync(join(root, 'site'), out, { recursive: true })
  const files = []
  const data = entries.map(({ source, ...entry }) => {
    const path = 'components/' + entry.id + '.js'
    writeFileSync(join(out, path), source)
    files.push('  <script defer src="' + path + '"></script>')
    return entry
  })
  const catalog = join(out, 'catalog.js')
  const calls = data.map(e => 'addDelivery(' + JSON.stringify(e) + ', mk' + e.key + ');')
  writeFileSync(catalog, readFileSync(catalog, 'utf8') + '\n' + calls.join('\n') + '\n')
  const html = join(out, 'index.html')
  const anchor = '  <script defer src="catalog.js"></script>'
  const page = readFileSync(html, 'utf8')
  if (!page.includes(anchor)) throw Error('找不到目录脚本')
  const catalogTag = anchor.replace('catalog.js', 'catalog.js?v=' + (process.env.GITHUB_SHA || 'local'))
  writeFileSync(html, page.replace(anchor, [...files, catalogTag].join('\n')))
  writeFileSync(join(out, 'deliveries.json'), JSON.stringify(data, null, 2) + '\n')
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = process.cwd()
  const entries = collect(root, checkOrigin)
  build(root, entries, join(root, 'dist'))
  console.log('已收录每日组件', entries.map(e => e.id))
}
