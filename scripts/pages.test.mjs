import test from 'node:test'
import assert from 'node:assert/strict'
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { runInNewContext } from 'node:vm'
import { build, collect, topics, verify } from './pages.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))
const read = file => readFileSync(file, 'utf8')

test('验证已合并的单文件 PR、审核版本和来源', () => {
  const repo = { full_name: 'kanice888-max/motion-kit' }
  const item = { id: 'D01', branch: 'delivery/dot/2026-01-01-D01', file: 'works/dot/2026-01-01-D01/component.js' }
  const pr = { number: 23, merged: true, merged_by: { login: 'kanice888-max' }, merge_commit_sha: 'merge',
    changed_files: 1, base: { ref: 'main', repo }, head: { ref: item.branch, repo, sha: 'abc' } }
  const commit = { sha: 'merge', title: 'Publish D01 (#23) abc', blob: 'file' }
  const files = [{ filename: item.file, status: 'added', sha: 'file' }]
  verify(item, commit, pr, files)
  for (const change of [{ merged: false }, { changed_files: 2 }, { draft: true },
    { head: { ...pr.head, sha: 'new' } }, { head: { ...pr.head, repo: null } },
    { merged_by: { login: 'other' } }, { merge_commit_sha: 'old' }]) {
    assert.throws(() => verify(item, commit, { ...pr, ...change }, files))
  }
  assert.throws(() => verify(item, { ...commit, blob: 'changed' }, pr, files))
  assert.throws(() => verify(item, { ...commit, title: 'direct push' }, pr, files))
  const other = { ...pr, merged_by: { login: 'author' } }
  const approval = { user: pr.merged_by, state: 'APPROVED', commit_id: 'abc' }
  verify(item, commit, other, files, [approval])
  assert.throws(() => verify(item, commit, other, files, [{ ...approval, commit_id: 'old' }]))
  assert.throws(() => verify(item, commit, other, files, [approval, { ...approval, state: 'CHANGES_REQUESTED' }]))
})

test('两位作者同日收录，保留现有试作、分类、搜索、详情和导出', t => {
  const tmp = mkdtempSync(join(root, '.pages-test-'))
  t.after(() => {
    assert.equal(dirname(tmp), dirname(join(root, 'TOPICS.md')))
    rmSync(tmp, { recursive: true, force: true })
  })
  cpSync(join(root, 'site'), join(tmp, 'site'), { recursive: true })
  cpSync(join(root, 'TOPICS.md'), join(tmp, 'TOPICS.md'))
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
