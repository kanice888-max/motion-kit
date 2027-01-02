import test from 'node:test'
import assert from 'node:assert/strict'
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { runInNewContext } from 'node:vm'
import { build, collect, topics, verify } from './pages.mjs'
import { pending, preflight, selfChecked } from './delivery.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))
const read = file => readFileSync(file, 'utf8')

test('验证已自动合并的单文件 PR、自检版本和来源', () => {
  const repo = { full_name: 'kanice888-max/motion-kit' }
  const item = { id: 'D01', branch: 'delivery/dot/2026-01-01-D01', file: 'works/dot/2026-01-01-D01/component.js' }
  const pr = { number: 23, merged: true, user: { login: 'kanice888-max' },
    merged_by: { login: 'github-actions[bot]' }, merge_commit_sha: 'merge',
    changed_files: 1, base: { ref: 'main', repo }, head: { ref: item.branch, repo, sha: 'abc' } }
  const commit = { sha: 'merge', title: 'Publish D01 (#23) abc', blob: 'file' }
  const files = [{ filename: item.file, status: 'added', sha: 'file' }]
  verify(item, commit, pr, files)
  for (const change of [{ merged: false }, { changed_files: 2 }, { draft: true },
    { head: { ...pr.head, sha: 'new' } }, { head: { ...pr.head, repo: null } },
    { merged_by: { login: 'kanice888-max' } }, { user: { login: 'other' } }, { merge_commit_sha: 'old' }]) {
    assert.throws(() => verify(item, commit, { ...pr, ...change }, files))
  }
  assert.throws(() => verify(item, { ...commit, blob: 'changed' }, pr, files))
  assert.throws(() => verify(item, { ...commit, title: 'direct push' }, pr, files))
})

function workspace(t) {
  const tmp = mkdtempSync(join(root, '.pages-test-'))
  t.after(() => {
    assert.equal(dirname(tmp), dirname(join(root, 'TOPICS.md')))
    rmSync(tmp, { recursive: true, force: true })
  })
  cpSync(join(root, 'site'), join(tmp, 'site'), { recursive: true })
  cpSync(join(root, 'TOPICS.md'), join(tmp, 'TOPICS.md'))
  return tmp
}

test('只有当前版本、单一作者自检标记和合法组件可自动合并', t => {
  const repo = { full_name: 'kanice888-max/motion-kit' }
  const owner = { login: 'kanice888-max' }
  const sha = 'a'.repeat(40)
  const body = '已实测\r\nSelf-checked: ' + sha + '\r\n'
  const head = { repo, ref: 'delivery/muse/2026-01-01-M04', sha }
  const file = 'works/muse/2026-01-01-M04/component.js'
  const snapshot = { number: 2, head, body, base: { repo, ref: 'main' }, user: owner, state: 'open', changed_files: 1 }
  const event = { sender: owner, number: 2, pull_request: snapshot }
  assert.deepEqual(pending(event, () => assert.fail()), [event])
  const rows = [snapshot, { ...snapshot, draft: true }, { ...snapshot, body: null },
    { ...snapshot, user: { login: 'other' } }, { ...snapshot, head: { ...head, repo: null } }]
  assert.deepEqual(pending({ sender: owner }, () => rows), [event])
  assert.throws(() => pending({ sender: { login: 'other' } }, () => rows))
  const code = 'function mkM04(host, theme, changed, initialValue) { throw Error("禁止执行"); return { value: 1, setTheme() {} } }'
  const meta = {
    'pulls/2': snapshot,
    'pulls/2/files': [{ status: 'added', filename: file, sha: 'blob' }],
    ['git/trees/' + sha + '?recursive=1']: { tree: [{ mode: '100644', type: 'blob', path: file, sha: 'blob' }] },
    'git/blobs/blob': { encoding: 'base64', sha: 'blob', content: Buffer.from(code).toString('base64') }
  }
  function check(changes = {}, incoming = event) {
    const data = { ...meta, 'pulls/2': { ...snapshot, ...changes } }
    return preflight(workspace(t), incoming, path => data[path])
  }
  assert.deepEqual(check(), { ready: true, id: 'M04', sha })
  assert.equal(check({ body: null }).ready, false)
  assert.equal(check({ body: 'Self-checked: old' }).ready, false)
  assert.equal(selfChecked(body + body, sha), false)
  assert.equal(check({}, { ...event, pull_request: { head } }).ready, false)
  assert.throws(() => check({ head: { ...head, sha: 'b'.repeat(40) } }))
  assert.throws(() => check({}, { ...event, sender: { login: 'other' } }))
  assert.throws(() => check({ user: { login: 'other' } }))
  assert.throws(() => check({ changed_files: 2 }))
  assert.throws(() => check({ head: { ...head, repo: null } }))
  meta['pulls/2/files'][0].status = 'modified'
  assert.throws(() => check(), /常规组件/)
})

test('同一天可收录整个选题池，目录没有按作者或日期限量', t => {
  const tmp = workspace(t)
  const pool = topics(read(join(tmp, 'TOPICS.md')))
  for (const id of pool.keys()) {
    const author = id.startsWith('D') ? 'dot' : 'muse'
    const dir = join(tmp, 'works', author, '2026-01-01-' + id)
    mkdirSync(dir, { recursive: true })
    writeFileSync(join(dir, 'component.js'), 'function mk' + id + '(host, theme, changed, initialValue) { return { value: null, setTheme() {} } }')
  }
  const entries = collect(tmp, () => {})
  assert.equal(entries.length, pool.size)
  const out = join(tmp, 'dist')
  build(tmp, entries, out)
  assert.deepEqual(new Set(JSON.parse(read(join(out, 'deliveries.json'))).map(e => e.key)), new Set(pool.keys()))
})

test('按北京时间跨年分月，同日按合并时间倒序，两件试作随收录时间排列', t => {
  const tmp = workspace(t)
  const releases = {
    D01: '2026-12-31T16:01:00Z', M20: '2026-12-31T16:02:00Z', D02: '2026-12-31T15:59:59Z'
  }
  for (const id of Object.keys(releases)) {
    const dir = join(tmp, 'works', id.startsWith('D') ? 'dot' : 'muse', '2026-12-31-' + id)
    mkdirSync(dir, { recursive: true })
    writeFileSync(join(dir, 'component.js'), 'function mk' + id + '(host, theme, changed, initialValue) { return { value: null, setTheme() {} } }')
  }
  const entries = collect(tmp, item => ({ publishedAt: releases[item.id] }))
  assert.deepEqual(entries.map(e => e.key), ['M20', 'D01', 'D02'])
  const out = join(tmp, 'dist')
  build(tmp, entries, out)
  const scripts = [...entries.map(e => e.source), read(join(out, 'catalog.js'))]
  const months = runInNewContext(scripts.join('\n') + '\n;catalogMonths()', { volumeSlider: {}, soundSelector: {} })
  assert.deepEqual([...months.keys()], ['2027年1月', '2026年12月'])
  assert.deepEqual(Array.from(months.get('2027年1月'), e => e.id), ['m20', 'd01'])
  assert.deepEqual(Array.from(months.get('2026年12月'), e => e.id), ['d02', 'volume-slider', 'sound-selector'])
})

test('两位作者同日收录，保留现有试作、分类、搜索、详情和导出', t => {
  const tmp = workspace(t)
  function add(author, day, id) {
    const dir = join(tmp, 'works', author, day + '-' + id)
    mkdirSync(dir, { recursive: true })
    writeFileSync(join(dir, 'component.js'), 'function mk' + id + '(host, theme, changed, initialValue) {\n' +
      '// @name 测试' + id + '\n// @keyboard 按回车\nreturn { value: null, setTheme(next) {} }\n}')
  }
  add('dot', '2026-01-01', 'D01')
  add('muse', '2026-01-01', 'M20')
  const checked = []
  const entries = collect(tmp, item => checked.push(item.id))
  assert.deepEqual(checked, ['D01', 'M20'])
  const out = join(tmp, 'dist')
  build(tmp, entries, out)
  const html = read(join(out, 'index.html'))
  assert.ok(html.indexOf('components/d01.js') < html.indexOf('catalog.js'))
  assert.deepEqual(JSON.parse(read(join(out, 'deliveries.json'))).map(e => e.id), ['d01', 'm20'])
  const scripts = ['components/d01.js', 'components/m20.js', 'catalog.js'].map(path => read(join(out, path)))
  const { library, libraryGroups } = runInNewContext(scripts.join('\n') + '\n;({library, libraryGroups})',
    { volumeSlider: {}, soundSelector: {} })
  assert.equal(library.length, 4)
  assert.equal(library[2].name, '测试D01')
  assert.match(library[2].keywords, /dot D01/)
  assert.equal(library[2].group, 'actions')
  assert.match(library[3].widget.source(null, 'dark'), /function mkM20/)
  assert.equal(library[3].keyboard, '按回车')
  const pool = topics(read(join(tmp, 'TOPICS.md')))
  assert.ok(pool.size >= 40)
  for (const entry of pool.values()) {
    assert.ok(libraryGroups.some(g => g.id === entry.group))
    assert.ok(html.includes('symbol id="' + entry.group + '"'))
  }
  add('dot', '2026-01-02', 'D01')
  assert.throws(() => collect(tmp, () => {}), /重复/)
})
