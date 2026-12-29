import { execFileSync } from 'node:child_process'
import { appendFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { setTimeout as sleep } from 'node:timers/promises'
import { selfChecked } from './delivery.mjs'
import { validatePR } from './pages.mjs'

const repo = 'kanice888-max/motion-kit'
const owner = 'kanice888-max'
const bot = 'github-actions[bot]'
const timeout = 40 * 60 * 1000

function github(path, method = 'GET', data = {}) {
  const args = ['api', '--method', method, 'repos/' + repo + '/' + path]
  if (method !== 'GET') args.push('--input', '-')
  const raw = execFileSync('gh', args, {
    input: method === 'GET' ? undefined : JSON.stringify(data),
    encoding: 'utf8', maxBuffer: 16 * 1024 * 1024, timeout: 30000
  })
  return raw.trim() ? JSON.parse(raw) : null
}

export function decision(comments, reviewer, sha) {
  let result = null
  for (const comment of comments) {
    if (comment.user?.login !== owner) continue
    const [first, ...details] = comment.body.trim().split(/\r?\n/)
    const match = /^MK-Review: (dot|muse) (pass|changes|block) ([a-f0-9]{40})$/.exec(first)
    if (!match) {
      if (/^MK-Review:\s*(dot|muse)\b/i.exec(first)?.[1].toLowerCase() === reviewer) result = 'incomplete'
      continue
    }
    if (match[1] !== reviewer) continue
    const [, , action, revision] = match
    // A revision cannot clear an outstanding objection by simply aging out.
    if (revision !== sha && action === 'pass') continue
    result = action === 'pass' && !details.join('').trim() ? 'incomplete' : action
  }
  return result
}

function state(item, api) {
  const { number, id, sha } = item
  if (!Number.isSafeInteger(number) || !/^[DM]\d{2}$/.test(id) || !/^[a-f0-9]{40}$/.test(sha)) {
    throw Error('交付参数错误')
  }
  const author = id[0] === 'D' ? 'dot' : 'muse'
  const reviewer = author === 'dot' ? 'muse' : 'dot'
  const pr = api('pulls/' + number)
  if (pr.head.sha !== sha || pr.draft || !selfChecked(pr.body, sha) ||
      (pr.state !== 'open' && !pr.merged)) return null
  if (pr.number !== number || pr.user.login !== owner ||
      !new RegExp('^delivery/' + author + '/\\d{4}-\\d{2}-\\d{2}-' + id + '$').test(pr.head.ref)) {
    throw Error('PR 来源有变')
  }
  validatePR({ branch: pr.head.ref }, pr)
  const comments = []
  for (let page = 1; ; page++) {
    const batch = api('issues/' + number + '/comments?per_page=100&page=' + page)
    comments.push(...batch)
    if (batch.length < 100) break
  }
  const marker = '<!-- motion-kit-review ' + sha + ' -->'
  const records = comments.filter(c => c.user?.login === bot && c.body.startsWith('<!-- motion-kit-review '))
  const note = records.find(c => c.body.startsWith(marker))
  let verdict = decision(comments, reviewer, sha)
  // Preserve a recorded objection even if its original comment was removed before a revision.
  if (!verdict && /需修改|暂停发布/.test(records.at(-1)?.body)) verdict = 'incomplete'
  return { marker, note, reviewer, verdict, merged: pr.merged }
}

function expired(note, now) {
  const start = Date.parse(note.created_at)
  if (!Number.isFinite(start)) throw Error('无法确认互审开始时间')
  return now >= start + timeout
}

function status(api, item, state, text) {
  const body = state.marker + '\n' + item.id + ' · ' + state.reviewer + ' 互审 · ' + text + '\n\n版本 ' + item.sha
  if (!state.note) return api('issues/' + item.number + '/comments', 'POST', { body })
  if (state.note.body.replaceAll('\r', '') !== body) api('issues/comments/' + state.note.id, 'PATCH', { body })
  return state.note
}

export async function waitForReview(item, api = github, now = Date.now, pause = sleep) {
  let failures = 0
  for (;;) {
    let current
    try {
      current = state(item, api)
      failures = 0
    } catch (error) {
      // Retry transient CLI read failures only. Never infer silence from a failed request.
      if (error.status == null || ++failures > 3) throw error
      await pause(5000 * failures)
      continue
    }
    if (!current) return 'stale'
    const { note, verdict, merged } = current
    if (merged) {
      if (note && verdict === 'pass') status(api, item, current, '已通过')
      if (note && ['changes', 'block'].includes(verdict)) status(api, item, current, '已合并，补审发现问题，请原作者跟进')
      return 'merged'
    }
    if (verdict === 'pass') {
      status(api, item, current, '已通过')
      return 'pass'
    }
    if (verdict) {
      status(api, item, current, { changes: '需修改，等待复审', block: '严重问题，暂停发布',
        incomplete: '需补充有效复审记录，暂停发布' }[verdict])
      return verdict
    }
    // A rejected review must not silently become a timeout when its comment disappears.
    if (note && /需修改|暂停发布|已通过/.test(note.body)) return 'hold'
    if (note && expired(note, now())) {
      status(api, item, current, '待补审，已满 40 分钟，允许自动发布')
      return 'timeout'
    }
    const started = status(api, item, current, '等待互审，40 分钟后检查是否超时')
    const remaining = Date.parse(started.created_at) + timeout - now()
    if (!Number.isFinite(remaining)) throw Error('无法读取互审时间')
    await pause(Math.max(1000, Math.min(45000, remaining)))
  }
}

// Re-read both the head and all verdicts just before each SHA-locked merge attempt.
export async function publish(item, mode, api = github, now = Date.now, pause = sleep) {
  for (const delay of [0, 4000, 10000]) {
    if (delay) await pause(delay)
    const current = state(item, api)
    if (!current || current.merged) return false
    const { verdict, note } = current
    const allowTimeout = mode === 'timeout' && !verdict && note?.body.includes('待补审，已满') && expired(note, now())
    if (verdict !== 'pass' && !allowTimeout) return false
    let result
    try {
      result = api('pulls/' + item.number + '/merge', 'PUT', {
        sha: item.sha, merge_method: 'squash',
        commit_title: 'Publish ' + item.id + ' (#' + item.number + ') ' + item.sha,
        commit_message: verdict === 'pass' ? 'Peer review passed' : 'Review timed out after 40 minutes. Follow-up required.'
      })
    } catch (error) {
      if (delay === 10000) throw error
      continue
    }
    if (result?.merged) {
      api('dispatches', 'POST', { event_type: 'motion-kit-publish' })
      return true
    }
  }
  throw Error('合并失败，请检查 PR 状态')
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const item = { number: Number(process.env.PR), id: process.env.TOPIC, sha: process.env.HEAD_SHA }
  if (process.argv[2] === '--merge') {
    const merged = await publish(item, process.env.MODE)
    console.log(item.id, merged ? '已触发 Pages 发布' : '状态已变化，未重复发布')
  } else {
    const mode = await waitForReview(item)
    console.log(item.id, mode)
    appendFileSync(process.env.GITHUB_OUTPUT, 'mode=' + mode + '\n')
  }
}
