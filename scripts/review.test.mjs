import test from 'node:test'
import assert from 'node:assert/strict'
import { decision, waitForReview, publish } from './review.mjs'
import { pending } from './delivery.mjs'

const repo = { full_name: 'kanice888-max/motion-kit' }
const owner = { login: 'kanice888-max' }
const bot = { login: 'github-actions[bot]' }
const sha = 'a'.repeat(40)
const old = 'b'.repeat(40)
const item = { number: 12, id: 'D03', sha }
const comment = (action, revision = sha, reviewer = 'muse') => ({
  user: owner, body: 'MK-Review: ' + reviewer + ' ' + action + ' ' + revision + '\n实测主题切换和键盘操作'
})

function fixture() {
  const pr = {
    user: owner, number: 12, state: 'open', draft: false, changed_files: 1,
    head: { repo, ref: 'delivery/dot/2026-02-01-D03', sha },
    base: { repo, ref: 'main' }, body: 'Self-checked: ' + sha
  }
  const comments = [], writes = []
  let time = Date.parse('2026-02-01T08:00Z')
  const now = () => time
  const pause = async ms => { time += ms }
  function api(path, method = 'GET', data) {
    if (method !== 'GET') writes.push({ path, method, data })
    if (path === 'pulls/12') return pr
    if (path.startsWith('issues/12/comments?')) return comments
    if (path === 'issues/12/comments' && method === 'POST') {
      const note = { user: bot, id: 99, created_at: new Date(time).toISOString(), ...data }
      comments.push(note)
      return note
    }
    if (path === 'issues/comments/99') return Object.assign(comments.find(c => c.id === 99), data)
    if (path === 'pulls/12/merge' && method === 'PUT') {
      assert.equal(data.sha, pr.head.sha)
      pr.state = 'closed'
      pr.merged_by = bot
      pr.merged = true
      return { merged: true }
    }
    if (path === 'dispatches') return
    throw Error(path)
  }
  const run = (wait = pause) => waitForReview(item, api, now, wait)
  const publishItem = mode => publish(item, mode, api, now, pause)
  return { pr, api, comments, writes, now, run, pause, publishItem }
}

test('对方署名、共享账号、当前版本和审核说明必须匹配', () => {
  assert.equal(decision([comment('pass')], 'muse', sha), 'pass')
  assert.equal(decision([comment('pass', sha, 'dot')], 'dot', sha), 'pass')
  assert.equal(decision([comment('pass', sha, 'dot')], 'muse', sha), null)
  assert.equal(decision([comment('pass', old)], 'muse', sha), null)
  assert.equal(decision([{ ...comment('pass'), user: { login: 'visitor' } }], 'muse', sha), null)
  assert.equal(decision([{ user: owner, body: 'MK-Review: muse pass ' + sha }], 'muse', sha), 'incomplete')
})

test('自检不会立即发布，收到互审通过后只合并并触发一次 Pages', async () => {
  const f = fixture()
  const mode = await f.run(async ms => {
    await f.pause(ms)
    assert.match(f.comments[0].body, /等待互审/)
    f.comments.push(comment('pass'))
  })
  assert.equal(mode, 'pass')
  assert.equal(await f.publishItem(mode), true)
  assert.equal(f.writes.at(-2).data.commit_title, 'Publish D03 (#12) ' + sha)
  assert.equal(f.writes.at(-1).data.event_type, 'motion-kit-publish')
  assert.equal(await f.publishItem(mode), false)
  assert.equal(f.writes.filter(w => w.path === 'dispatches').length, 1)
})

test('无人审核时从机器人登记起满 40 分钟才可发布，重跑不重置时间，补审不重复发布', async () => {
  const f = fixture()
  const start = f.now()
  await assert.rejects(f.run(async () => { throw Error('中断') }))
  await f.pause(2399000)
  assert.equal(await f.publishItem('timeout'), false)
  const mode = await f.run()
  assert.equal(mode, 'timeout')
  assert.equal(f.now() - start, 2400000)
  assert.match(f.comments[0].body, /待补审/)
  assert.equal(await f.publishItem(mode), true)
  f.comments.push(comment('changes'))
  assert.equal(await f.run(), 'merged')
  assert.match(f.comments[0].body, /补审发现问题/)
  f.comments.push(comment('pass'))
  assert.equal(await f.run(), 'merged')
  assert.doesNotMatch(f.comments[0].body, /待补审/)
  assert.equal(f.writes.filter(w => w.path === 'dispatches').length, 1)
})

test('修改和阻断跨版本保留，不能借超时发布，当前版本复审通过后解除', async () => {
  for (const action of ['changes', 'block']) {
    const f = fixture()
    f.comments.push(comment(action, old))
    assert.equal(await f.run(), action)
    await f.pause(9000000)
    assert.equal(await f.run(), action)
    assert.equal(await f.publishItem('timeout'), false)
    f.comments.push(comment('pass'))
    assert.equal(await f.run(), 'pass')
    assert.equal(await f.publishItem('pass'), true)
  }
})

test('审核格式错误或改稿前删除了阻断意见，均不可超时放行', async () => {
  const f = fixture()
  f.comments.push(comment('block', 'abc123'))
  assert.equal(await f.run(), 'incomplete')
  await f.pause(3000000)
  assert.equal(await f.publishItem('timeout'), false)
  f.comments.push(comment('block'))
  assert.equal(await f.run(), 'block')
  f.comments.splice(0, f.comments.length, ...f.comments.filter(c => c.user === bot))
  f.pr.head.sha = old
  f.pr.body = 'Self-checked: ' + old
  const revised = { ...item, sha: old }
  assert.equal(await waitForReview(revised, f.api, f.now, f.pause), 'incomplete')
  f.comments.push(comment('pass', old))
  assert.equal(await waitForReview(revised, f.api, f.now, f.pause), 'pass')
})

test('合并前复核新反对意见、改稿和自检撤回', async () => {
  const f = fixture()
  f.comments.push(comment('pass'))
  assert.equal(await f.run(), 'pass')
  f.comments.push(comment('block'))
  assert.equal(await f.publishItem('pass'), false)
  f.pr.head.sha = old
  assert.equal(await f.run(), 'stale')
  f.pr.head.sha = sha
  f.pr.body = ''
  assert.equal(await f.publishItem('pass'), false)
  assert.equal(f.pr.state, 'open')
  const g = fixture()
  assert.equal(await g.run(), 'timeout')
  g.comments.push(comment('changes'))
  assert.equal(await g.publishItem('timeout'), false)
})

test('互审事件只处理对应 PR，忽略普通消息、无关 issue 和非本仓库来源', () => {
  const f = fixture()
  const event = { sender: owner, issue: { number: 12, pull_request: {} }, comment: comment('pass') }
  assert.equal(pending(event, f.api)[0].number, 12)
  assert.deepEqual(pending({ ...event, issue: {} }, f.api), [])
  assert.deepEqual(pending({ ...event, comment: { user: owner, body: 'hello' } }, f.api), [])
  f.pr.head.repo = null
  assert.deepEqual(pending(event, f.api), [])
})
