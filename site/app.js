'use strict';

const $ = selector => document.querySelector(selector);
const $$ = selector => Array.from(document.querySelectorAll(selector));
const page = document.documentElement;
const query = $('#query');
const gallery = $('#gallery');
const examplesPath = '/examples';
const examples = $('#example');
const coverParts = ['m17', 'd06'];
const demos = [
  { path: '/examples/covers', tile: $('#cover-example'), parts: coverParts, exportHTML: exportCovers },
  { path: '/examples/ambient', tile: $('#ambient-example'), parts: ambient, exportHTML: exportAmbient }
].filter(demo => demo.parts.every(id => library.some(entry => entry.id === id)));
const cards = new Map();
let covers;
const grouping = $('#grouping');
const sections = { time: [], category: [] };
let arrangement = 'time';
try {
  if (localStorage.getItem('motion-kit-grouping') === 'category') arrangement = 'category';
} catch {}
const icons = id => `<svg aria-hidden="true"><use href="#${id}"/></svg>`;
const systemTheme = matchMedia('(prefers-color-scheme: dark)');
const narrow = matchMedia('(max-width: 600px)');
let active = null;
let mode = 'usage';
let lastList = '/';
let fromExample = '';
let noticeTimer;

function makeLink(entry, caption) {
  const link = document.createElement('a');
  link.className = 'part';
  link.href = '#/components/' + entry.id;
  link.innerHTML = `<strong></strong><small></small>${icons('arrow')}`;
  link.querySelector('strong').textContent = entry.name;
  link.querySelector('small').textContent = caption;
  if (caption) link.title = entry.name + ' · ' + caption;
  return link;
}

function enableMasonry(grid) {
  if (!('ResizeObserver' in window)) return;
  // Keep DOM and tab order intact. Each 1px grid span includes the gap below the card.
  const observer = new ResizeObserver(entries => {
    const gap = parseFloat(getComputedStyle(grid).columnGap);
    for (const { target, borderBoxSize } of entries) {
      const height = borderBoxSize?.[0]?.blockSize ?? target.offsetHeight;
      if (height) target.style.gridRowEnd = 'span ' + Math.ceil(height + gap);
    }
    grid.classList.add('masonry');
  });
  for (const item of grid.children) observer.observe(item, { box: 'border-box' });
}

function mountSection(label, entries) {
  const heading = document.createElement('h2');
  heading.hidden = true;
  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.setAttribute('aria-expanded', 'true');
  toggle.setAttribute('aria-controls', entries.map(entry => 'card-' + entry.id).join(' '));
  toggle.innerHTML = icons('chevron') + label + `<span>${entries.length} 个组件</span>`;
  toggle.onclick = () => {
    const collapse = toggle.getAttribute('aria-expanded') === 'true';
    toggle.setAttribute('aria-expanded', String(!collapse));
    for (const entry of entries) cards.get(entry.id).tile.hidden = collapse;
  };
  heading.append(toggle);
  gallery.append(heading);
  return { heading, toggle, entries };
}

function mountCard(entry) {
  const tile = document.createElement('article');
  tile.id = 'card-' + entry.id;
  tile.setAttribute('aria-label', entry.name);
  const stage = document.createElement('div');
  stage.className = 'stage';
  const host = document.createElement('div');
  host.className = 'widget';
  stage.append(host);
  tile.append(stage, makeLink(entry, entry.family));
  gallery.append(tile);

  const control = entry.widget.mount(host, page.dataset.theme, () => {
    if (active === entry) renderCode();
    if (!examples.hidden && ambient.includes(entry.id)) updateParts();
  });
  cards.set(entry.id, { entry, tile, stage, host, control });
}

function arrangeCatalog(value) {
  for (const { heading } of sections[arrangement]) heading.hidden = true;
  arrangement = value;
  grouping.querySelector('input[value="' + value + '"]').checked = true;
  // Keep both sets of headings observed and move the same interactive cards in reading order.
  const ordered = [];
  for (const { heading, toggle, entries } of sections[value]) {
    ordered.push(heading);
    for (const entry of entries) {
      const card = cards.get(entry.id);
      card.toggle = toggle;
      ordered.push(card.tile);
    }
  }
  gallery.prepend(...ordered);
}

grouping.onchange = event => {
  arrangeCatalog(event.target.value);
  try { localStorage.setItem('motion-kit-grouping', arrangement); } catch {}
  render();
};

function mountCatalog() {
  $('#total').textContent = library.length;
  const months = catalogMonths();
  const latest = [...months.values()].flat();
  for (const entry of latest) mountCard(entry);
  for (const [label, entries] of months) sections.time.push(mountSection(label, entries));
  for (const group of libraryGroups) {
    const entries = latest.filter(entry => entry.group === group.id);
    const count = entries.length;
    if (!count) continue;
    sections.category.push(mountSection(group.name, entries));
    const link = document.createElement('a');
    link.dataset.route = '/category/' + group.id;
    link.href = '#' + link.dataset.route;
    link.innerHTML = icons(group.id) + group.name + `<span class="qty">${count}</span>`;
    $('#categories').append(link);
  }

  arrangeCatalog(arrangement);
  $('#example-count').textContent = demos.length;
  for (const { path, tile, parts, exportHTML } of demos) {
    tile.hidden = false;
    const links = tile.querySelector('.parts');
    for (const key of parts) {
      const card = cards.get(key);
      card.part = makeLink(card.entry, '');
      links.append(card.part);
    }
    const actions = document.createElement('div');
    actions.className = 'actions';
    const button = document.createElement('button');
    button.type = 'button';
    button.innerHTML = icons('download') + '下载组合 HTML';
    const title = tile.querySelector('h2').textContent;
    button.setAttribute('aria-label', '下载组合 HTML · ' + title);
    button.onclick = () => {
      const html = exportHTML(parts.map(id => cards.get(id)), page.dataset.theme, title);
      downloadHTML(html, 'motion-kit-' + path.split('/').pop() + '.html');
    };
    actions.append(button);
    links.after(actions);
  }
}

function exampleFor(id) {
  return demos.find(demo => demo.parts.includes(id))?.path || '';
}

function showExamples() {
  if (!$('#cover-example').hidden && !covers) {
    // Separate demo instances keep the original product gallery and project name intact.
    covers = mountCovers($('#covers'), page.dataset.theme, ...coverParts.map(id => cards.get(id).entry.widget.mount), updateParts);
  }
  for (const key of ambient) $('#combined').append(cards.get(key).host);
  updateParts();
}

function updateParts() {
  if (covers) {
    const { index, names } = covers.value;
    cards.get('m17').part.querySelector('small').textContent = '第 ' + (index + 1) + ' 张';
    cards.get('d06').part.querySelector('small').textContent = names[index];
  }
  for (const key of ambient) {
    const card = cards.get(key);
    card.part.querySelector('small').textContent = card.entry.format(card.control.value);
  }
}

function setTheme(theme) {
  page.dataset.theme = theme;
  const dark = theme === 'dark';
  $('#theme').setAttribute('aria-label', dark ? '切换到浅色' : '切换到深色');
  $('#theme use').setAttribute('href', dark ? '#sun' : '#moon');
  for (const { control } of cards.values()) control.setTheme(theme);
  covers?.setTheme(theme);
  if (active) renderCode();
}

$('#theme').onclick = () => {
  setTheme(page.dataset.theme === 'dark' ? 'light' : 'dark');
  try { localStorage.setItem('motion-kit-theme', page.dataset.theme); } catch {}
};
systemTheme.onchange = e => {
  try { if (localStorage.getItem('motion-kit-theme')) return; } catch {}
  setTheme(e.matches ? 'dark' : 'light');
};

function menu(open) {
  $('#toggle-nav').setAttribute('aria-expanded', String(open));
  $('aside').classList.toggle('open', open);
}
$('#toggle-nav').onclick = () => menu(!$('aside').classList.contains('open'));
narrow.onchange = () => menu(false);
document.addEventListener('click', event => {
  if (!event.target.closest('aside') || event.target.closest('aside a')) menu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && $('aside').classList.contains('open')) {
    menu(false);
    $('#toggle-nav').focus();
  }
  if (event.key === '/' && !event.ctrlKey && !event.metaKey && !event.altKey &&
      !event.composedPath()[0].matches?.('input, textarea, [contenteditable]') && !event.isComposing) {
    event.preventDefault();
    menu(false);
    query.focus();
    query.select();
  }
});

function listGroup(path) {
  return libraryGroups.find(group => path.split('?')[0] === '/category/' + group.id);
}
function searchTerm(path) {
  return new URLSearchParams(path.split('?')[1]).get('q') || '';
}
function normalized(str) {
  return str.toLowerCase().replace(/[\s_-]+/g, '');
}
function search() {
  const word = query.value;
  lastList = lastList.split('?')[0] + (word ? '?q=' + encodeURIComponent(word) : '');
  history.replaceState(null, '', '#' + lastList);
  render(true);
}
query.addEventListener('input', search);
$('#clear').onclick = () => { query.value = ''; search(); query.focus(); };

function render(typing = false) {
  const route = location.hash.slice(1) || '/';
  const path = route.split('?')[0];
  const group = listGroup(route);
  const detail = library.find(entry => path === '/components/' + entry.id);
  const targetDemo = demos.find(demo => demo.path === path);
  const scene = path === examplesPath || !!targetDemo;
  const listing = !scene && !detail;
  if (!typing) menu(false);
  if (listing) {
    lastList = group || path === '/' ? route : '/';
    fromExample = '';
  } else if (detail) {
    const origin = exampleFor(detail.id);
    fromExample = !examples.hidden || history.state?.fromExample === origin ? origin : '';
    mode = 'usage';
  }
  if (!listing) {
    if (history.state?.list) lastList = history.state.list;
    history.replaceState({ list: lastList, fromExample }, '');
  }
  active = detail || null;
  if (!typing) query.value = listing ? searchTerm(lastList) : '';
  const term = normalized(query.value);

  const currentNav = scene || (detail && fromExample) ? examplesPath :
    searchTerm(lastList) ? '/' : lastList.split('?')[0];
  for (const link of $$('nav a')) {
    if (link.dataset.route === currentNav) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }

  gallery.hidden = !listing;
  examples.hidden = !scene;
  $('#detail').hidden = !detail;
  $('#return').hidden = listing;
  $('#empty').hidden = true;
  const grouped = listing && !group && !term;
  grouping.hidden = !grouped;
  for (const { heading } of sections[arrangement]) heading.hidden = !grouped;
  let count = 0;
  // Move the mounted controls instead of reconstructing or synchronizing replicas.
  for (const { entry, stage, tile, host, toggle } of cards.values()) {
    if (!scene || !ambient.includes(entry.id)) {
      const destination = detail === entry ? $('#solo') : stage;
      if (host.parentElement !== destination) destination.append(host);
    }
    const tokens = [entry.name, entry.family, entry.id, entry.keywords, entry.description,
      libraryGroups.find(g => g.id === entry.group).name];
    const match = term ? tokens.some(text => normalized(text).includes(term)) : !group || group.id === entry.group;
    tile.hidden = !match || (grouped && toggle.getAttribute('aria-expanded') === 'false');
    if (match) count++;
  }

  let title;
  if (listing) {
    title = term ? '搜索结果 · ' + count : group?.name || '全部组件';
    $('#empty').hidden = count !== 0;
  } else {
    const toExample = detail && fromExample;
    $('#return').href = '#' + (toExample ? fromExample : lastList);
    const listName = searchTerm(lastList) ? '搜索结果' : listGroup(lastList)?.name || '全部组件';
    $('#return span').textContent = '返回' + (toExample ? '组合示例' : listName);
    if (scene) {
      title = '组合示例';
      showExamples();
    } else {
      title = detail.name;
      $('#family').textContent = detail.family;
      $('#description').textContent = detail.description;
      $('#keyboard').textContent = detail.keyboard;
      $('.docs a').hidden = !!toExample || !exampleFor(detail.id);
      $('.docs a').href = '#' + exampleFor(detail.id);
      renderCode();
    }
  }
  $('#title').textContent = title;
  document.title = title + ' · Motion Kit';
  if (!typing) {
    window.scrollTo(0, 0);
    if (targetDemo) {
      // Wait for ResizeObserver to size the rows when opening a previously hidden grid.
      requestAnimationFrame(() => requestAnimationFrame(() => {
        if (location.hash === '#' + path && targetDemo.tile.offsetTop > examples.offsetTop + 1) {
          targetDemo.tile.scrollIntoView({ block: 'start' });
        }
      }));
    }
  }
  return targetDemo?.tile || $('#title');
}

function exportedPage() {
  const theme = page.dataset.theme;
  return standalone(active.name, theme, active.widget.source(cards.get(active.id).control.value, theme));
}

function exportCovers(parts, theme) {
  return coverDocument(parts.map(({ entry }) => entry.widget.mount), theme, covers.value);
}

function exportAmbient(parts, theme, title) {
  const snippets = parts.map(({ entry, control }) => entry.widget.source(control.value, theme));
  return standalone(title, theme, ...snippets);
}

function standalone(title, theme, ...snippets) {
  return `<!doctype html>
<html lang="zh-CN" data-theme="${theme}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title} · Motion Kit</title>
<style>
  body { margin: 0; display: grid; min-height: 100svh; place-items: center; font: 16px "Segoe UI", "Microsoft YaHei", sans-serif; background: ${theme === 'dark' ? '#101013' : '#f7f7f9'}; }
  main { width: min(360px, 100% - 32px);${snippets.length > 1 ? ' display: grid; gap: 32px;' : ''} }
</style>
</head>
<body>
<main>
${snippets.join('\n')}
</main>
</body>
</html>`;
}

function renderCode() {
  const theme = page.dataset.theme;
  const { entry, control } = cards.get(active.id);
  const text = {
    usage: () => entry.widget.usage(control.value, theme),
    source: exportedPage,
    ai: () => [entry.prompt(control.value), '使用' + (theme === 'dark' ? '深色' : '浅色') +
      '主题。下面是无外部依赖的 HTML 示例，请仅提取组件和必要的初始化代码，沿用目标页面的布局。', exportedPage()].join('\n\n')
  };
  for (const button of $$('[data-mode]')) {
    button.setAttribute('aria-pressed', String(button.dataset.mode === mode));
  }
  $('#copy-code span').textContent = { usage:'复制用法', source:'复制源码', ai:'复制给 AI' }[mode];
  $('#dependency').textContent = {
    usage: entry.dependency, source: '无外部依赖。保存为 HTML 即可运行，初始状态跟随上方预览。',
    ai: '包含当前设置、接入说明和完整源码。复制后可粘贴给 AI。'
  }[mode];
  $('#code').textContent = text[mode]();
  $('#notice').textContent = '';
}
for (const button of $$('[data-mode]')) {
  button.onclick = () => { mode = button.dataset.mode; renderCode(); $('pre').scrollTop = 0; };
}
function downloadHTML(html, filename) {
  const url = URL.createObjectURL(new Blob([html], { type: 'text/html;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
$('#download-code').onclick = () => downloadHTML(exportedPage(), active.id + '.html');
$('#copy-code').onclick = async () => {
  const code = $('#code');
  let message = '已复制到剪贴板';
  try {
    await navigator.clipboard.writeText(code.textContent);
  } catch {
    const selection = window.getSelection();
    selection.selectAllChildren(code);
    if (!document.execCommand('copy')) message = '内容已选中，请手动复制';
  }
  clearTimeout(noticeTimer);
  $('#notice').textContent = message;
  noticeTimer = setTimeout(() => { $('#notice').textContent = ''; }, 2200);
};

mountCatalog();
setTheme(page.dataset.theme);
render();
enableMasonry(gallery);
enableMasonry(examples);
window.addEventListener('hashchange', () => {
  render().focus({ preventScroll: true });
});
