import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { inspect, inventory, upload } from './submit.mjs'

function sandbox(t) {
  const root = fileURLToPath(new URL('../', import.meta.url))
  const cwd = mkdtempSync(join(root, '.delivery-test-'))
  t.after(() => {
    assert.equal(dirname(cwd), dirname(join(root, 'TOPICS.md')))
    rmSync(cwd, { recursive: true, force: true })
  })
  const git = (...args) => execFileSync('git', args, { cwd, encoding: 'utf8' }).trim()
  const url = join(cwd, 'local.git')
  git('init', '-q', '-b', 'main')
  git('config', 'user.name', 'Test')
  git('config', 'user.email', 'test@example.invalid')
  git('init', '-q', '--bare', '-b', 'main', url)
  writeFileSync(join(cwd, 'TOPICS.md'), '| D01 | Button |\n| M01 | Toggle |\n| D02 | Button Group |\n')
  git('add', 'TOPICS.md')
  git('commit', '-qm', 'start')
  git('push', '-q', url, 'main')
  writeFileSync(join(cwd, 'unrelated.txt'), 'leave staged')
  git('add', 'unrelated.txt')
  function make(author, key, text = '<html><title>测试</title></html>') {
    const path = 'works/' + author + '/' + key + '/index.html'
    mkdirSync(dirname(join(cwd, path)), { recursive: true })
    writeFileSync(join(cwd, path), text)
    return inspect(cwd, path)
  }
  const send = (item, prs = []) => upload(cwd, url, item, inventory(cwd, url, item.author, prs))
  return { git, url, make, send, cwd }
}

test('两位作者同日提交互相独立，保留本地暂存区，重跑复用远端提交和 PR', t => {
  const { git, url, make, send } = sandbox(t)
  const main = git('rev-parse', 'HEAD')
  for (const item of [make('dot', '2026-01-01-D01'), make('muse', '2026-01-01-M01')]) {
    const { sha } = send(item)
    assert.equal(git('--git-dir', url, 'diff', '--name-only', 'main', item.branch), item.file)
    assert.equal(send(item).sha, sha)
    const prior = { branch: item.branch, state: 'open', url: 'example' }
    assert.deepEqual(send(item, [prior]), { sha, prior })
  }
  assert.equal(git('rev-parse', 'HEAD'), main)
  assert.equal(git('--git-dir', url, 'rev-parse', 'main'), main)
  assert.equal(git('diff', '--cached', '--name-only'), 'unrelated.txt')
})

test('拒绝同日换题、跨日重题、覆盖已有内容、重建已关闭的 PR', t => {
  const { make, send, git, url } = sandbox(t)
  const item = make('dot', '2026-01-01-D01')
  send(item)
  assert.throws(() => send(make('dot', '2026-01-01-D02')), /占用/)
  assert.throws(() => send(make('dot', '2026-01-02-D01')), /占用/)
  assert.throws(() => send(make('dot', '2026-01-01-D01', '<html><title>改</title></html>')), /禁止覆盖/)
  git('push', '-q', url, '--delete', item.branch)
  const prs = [{ branch: item.branch, state: 'closed', url: 'example' }]
  assert.throws(() => send(item, prs), /已结束/)
  assert.throws(() => send(make('dot', '2026-01-02-D01'), prs), /占用/)
})

test('检查作者、选题池、日期、目录和文件格式', t => {
  const { make, cwd } = sandbox(t)
  assert.throws(() => make('dot', '2026-01-01-M01'), /归属/)
  assert.throws(() => make('dot', '2026-01-01-D99'), /题号/)
  assert.throws(() => make('muse', '2026-02-30-M01'), /日期/)
  assert.throws(() => inspect(cwd, '../index.html'), /路径/)
  assert.throws(() => make('dot', '2026-01-01-D01', ''), /HTML/)
})

test('合并后即使原分支被清理也能查重', t => {
  const { git, url, make, send } = sandbox(t)
  const item = make('muse', '2026-01-01-M01')
  const { sha } = send(item)
  git('push', '-q', url, sha + ':refs/heads/main')
  git('push', '-q', url, '--delete', item.branch)
  assert.throws(() => send(item), /main 已有/)
  assert.throws(() => send(make('muse', '2026-01-02-M01')), /占用/)
})
