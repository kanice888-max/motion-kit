import { execFileSync } from 'node:child_process'
import { appendFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { collect, validatePR } from './pages.mjs'
import { inspect } from './submit.mjs'

const repo = 'kanice888-max/motion-kit'
const owner = 'kanice888-max'

export function selfChecked(body, sha) {
  const markers = (body ?? '').split(/\r?\n/).filter(line => line.startsWith('Self-checked:'))
  return markers.length === 1 && markers[0].trim() === 'Self-checked: ' + sha
}

// Use only the trusted base's scripts. The candidate is a data blob, never a checkout.
export function preflight(root, event, api) {
  const { number, sender, pull_request: snapshot } = event
  if (sender.login !== owner || !Number.isSafeInteger(number)) throw Error('交付来源不符')
  const pr = api('pulls/' + number)
  const sha = pr.head.sha
  if (pr.state !== 'open' || pr.user.login !== owner || pr.number !== number ||
      sha !== snapshot.head.sha || !/^[a-f0-9]{40}$/.test(sha)) throw Error('PR 作者、状态或版本已变')
  const match = /^delivery\/(dot|muse)\/(\d{4}-\d{2}-\d{2}-[DM]\d{2})$/.exec(pr.head.ref)
  if (!match) throw Error('分支名不符')
  const file = 'works/' + match[1] + '/' + match[2] + '/component.js'
  validatePR({ branch: match[0] }, pr)
  const files = api('pulls/' + number + '/files')
  const tree = api('git/trees/' + sha + '?recursive=1')
  const entry = tree.tree.find(item => item.path === file)
  if (files.length !== 1 || files[0].filename !== file || files[0].status !== 'added' ||
      tree.truncated || entry?.mode !== '100644' || entry.type !== 'blob' || files[0].sha !== entry.sha) {
    throw Error('只允许新增本人目录的单个常规组件文件')
  }
  const blob = api('git/blobs/' + entry.sha)
  if (blob.encoding !== 'base64' || blob.sha !== entry.sha) throw Error('无法确认文件版本')
  const path = join(root, file)
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, Buffer.from(blob.content, 'base64'), { flag: 'wx' })
  const item = inspect(root, file)
  collect(root, () => {})
  const ready = selfChecked(snapshot.body, sha) && selfChecked(pr.body, sha)
  return { id: item.id, sha, ready }
}

export function pending(event, api) {
  if (event.sender?.login !== owner) throw Error('只允许本仓库作者触发交付')
  if (event.pull_request) return [event]
  if (event.issue) {
    if (!event.issue.pull_request || !Number.isSafeInteger(event.issue.number) ||
        event.comment?.user?.login !== owner || !event.comment.body.startsWith('MK-Review: ')) return []
    const pr = api('pulls/' + event.issue.number)
    if (pr.user.login !== owner || pr.draft || pr.head.repo?.full_name !== repo ||
        pr.base.ref !== 'main' || !pr.head.ref.startsWith('delivery/') || !selfChecked(pr.body, pr.head.sha) ||
        (pr.state !== 'open' && !(pr.merged && pr.merged_by?.login === 'github-actions[bot]'))) return []
    return [{ number: pr.number, sender: event.sender, pull_request: pr }]
  }
  const events = []
  for (let page = 1; ; page++) {
    const rows = api('pulls?state=open&base=main&per_page=100&page=' + page)
    for (const pr of rows) {
      if (pr.user.login === owner && !pr.draft && pr.head.repo?.full_name === repo &&
          pr.head.ref.startsWith('delivery/') && selfChecked(pr.body, pr.head.sha)) {
        events.push({ number: pr.number, sender: event.sender, pull_request: pr })
      }
    }
    if (rows.length < 100) return events
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const event = JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH, 'utf8'))
  const api = path => JSON.parse(execFileSync('gh', ['api', 'repos/' + repo + '/' + path],
    { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 }))
  const deliveries = []
  for (const candidate of pending(event, api)) {
    // A late review can only update the bot's existing note, never republish.
    if (event.issue && candidate.pull_request.merged) {
      const { ref, sha } = candidate.pull_request.head
      const id = ref.match(/-([DM]\d{2})$/)?.[1]
      if (id) deliveries.push({ number: candidate.number, id, sha })
      continue
    }
    const { id, sha, ready } = preflight(process.cwd(), candidate, api)
    console.log(id, sha, ready ? '自检版本匹配，进入交叉审核' : '等待作者在 PR 正文记录当前版本的自检结果')
    if (ready) deliveries.push({ number: candidate.number, id, sha })
  }
  appendFileSync(process.env.GITHUB_OUTPUT, 'deliveries=' + JSON.stringify(deliveries) + '\n')
}
