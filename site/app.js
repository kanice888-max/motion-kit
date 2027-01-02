'use strict';

const $ = selector => document.querySelector(selector);
const $$ = selector => Array.from(document.querySelectorAll(selector));
const page = document.documentElement;
const query = $('#query');
const gallery = $('#gallery');
const ambientPath = '/examples/ambient';
const coversPath = '/examples/covers';
const coverParts = ['m17', 'd06'];
const cards = new Map();
let covers;
const monthHeadings = [];
const icons = id => `<svg aria-hidden="true"><use href="#${id}"/></svg>`;
const systemTheme = matchMedia('(prefers-color-scheme: dark)');
const narrow = matchMedia('(max-width: 600px)');
let active = null;
let mode = 'usage';
let lastList = '/';
let fromExample = '';
let view = '/';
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

function enableMasonry() {
  if (!('ResizeObserver' in window)) return;
  // Keep DOM and tab order intact. Each 1px grid span includes the gap below the card.
  const observer = new ResizeObserver(entries => {
    const gap = parseFloat(getComputedStyle(gallery).columnGap);
    for (const { target, borderBoxSize } of entries) {
      const height = borderBoxSize?.[0]?.blockSize ?? target.offsetHeight;
      if (height) target.style.gridRowEnd = 'span ' + Math.ceil(height + gap);
    }
    gallery.classList.add('masonry');
  });
  for (const item of gallery.children) observer.observe(item, { box: 'border-box' });
}

function mountMonth(label, entries) {
  const heading = document.createElement('h2');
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
  monthHeadings.push(heading);
  for (const entry of entries) {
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
      if (view === ambientPath) updateParts();
    });
    cards.set(entry.id, { entry, tile, stage, host, control, toggle });
  }
}

function mountCatalog() {
  $('#total').textContent = library.length;
  for (const group of libraryGroups) {
    const count = library.filter(entry => entry.group === group.id).length;
    if (!count) continue;
    const link = document.createElement('a');
    link.dataset.route = '/category/' + group.id;
    link.href = '#' + link.dataset.route;
    link.innerHTML = icons(group.id) + group.name + `<span class="qty">${count}</span>`;
    $('#categories').append(link);
  }

  for (const [label, entries] of catalogMonths()) mountMonth(label, entries);
  const available = coverParts.every(key => cards.has(key));
  if (available) {
    $('#scenes').hidden = false;
    $('nav a[data-route="/examples/ambient"]').href = '#' + coversPath;
  }
  for (const key of available ? [...ambient, ...coverParts] : ambient) {
    const card = cards.get(key);
    card.part = makeLink(card.entry, '');
  }
}

function exampleFor(id) {
  if (ambient.includes(id)) return ambientPath;
  return coverParts.includes(id) && !$('#scenes').hidden ? coversPath : '';
}

function showExample(path) {
  const exporting = path === coversPath;
  $('#combined').hidden = exporting;
  $('#covers').hidden = !exporting;
  $('#example-actions').hidden = !exporting;
  for (const link of $$('#scenes a')) {
    if (link.hash === '#' + path) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  const ids = exporting ? coverParts : ambient;
  $('#parts').replaceChildren(...ids.map(key => cards.get(key).part));
  if (exporting) {
    // Separate demo instances keep the original product gallery and project name intact.
    covers ??= mountCovers($('#covers'), page.dataset.theme, ...ids.map(id => cards.get(id).entry.widget.mount), updateParts);
    $('#example-hint').textContent = '左右滑动选封面，点击文件名修改。每张图单独记住名称，下载时只导出当前图。';
  } else {
    for (const key of ambient) $('#combined').append(cards.get(key).host);
    $('#example-hint').textContent = '仅演示交互，不播放声音或更改系统音量。';
  }
  updateParts();
}

function updateParts() {
  if (view === coversPath && covers) {
    const { index, names } = covers.value;
    cards.get('m17').part.querySelector('small').textContent = '第 ' + (index + 1) + ' 张';
    cards.get('d06').part.querySelector('small').textContent = names[index];
    return;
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
  const scene = path === ambientPath || (path === coversPath && !$('#scenes').hidden);
  const listing = !scene && !detail;
  if (!typing) menu(false);
  if (listing) {
    lastList = group || path === '/' ? route : '/';
    fromExample = '';
  } else if (detail) {
    const origin = exampleFor(detail.id);
    fromExample = origin && (history.state?.fromExample === origin || view === origin) ? origin : '';
    mode = 'usage';
  }
  if (!listing) {
    if (history.state?.list) lastList = history.state.list;
    history.replaceState({ list: lastList, fromExample }, '');
  }
  view = path;
  active = detail || null;
  if (!typing) query.value = listing ? searchTerm(lastList) : '';
  const term = normalized(query.value);

  const currentNav = scene || (detail && fromExample) ? ambientPath :
    searchTerm(lastList) ? '/' : lastList.split('?')[0];
  for (const link of $$('nav a')) {
    if (link.dataset.route === currentNav) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }

  gallery.hidden = !listing;
  $('#example').hidden = !scene;
  $('#detail').hidden = !detail;
  $('#return').hidden = listing;
  $('#empty').hidden = true;
  const byMonth = listing && !group && !term;
  for (const heading of monthHeadings) heading.hidden = !byMonth;
  let count = 0;
  // Move the mounted controls instead of reconstructing or synchronizing replicas.
  for (const { entry, stage, tile, host, toggle } of cards.values()) {
    const destination = detail === entry ? $('#solo') :
      path === ambientPath && ambient.includes(entry.id) ? $('#combined') : stage;
    if (host.parentElement !== destination) destination.append(host);
    const tokens = [entry.name, entry.family, entry.id, entry.keywords, entry.description,
      libraryGroups.find(g => g.id === entry.group).name];
    const match = term ? tokens.some(text => normalized(text).includes(term)) : !group || group.id === entry.group;
    tile.hidden = !match || (byMonth && toggle.getAttribute('aria-expanded') === 'false');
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
      showExample(path);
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
  if (!typing) window.scrollTo(0, 0);
}

function exportedPage() {
  return standalone(active, cards.get(active.id).control.value, page.dataset.theme);
}

function standalone(entry, value, theme) {
  const snippet = entry.widget.source(value, theme);
  return `<!doctype html>
<html lang="zh-CN" data-theme="${theme}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${entry.name} · Motion Kit</title>
<style>
  body { margin: 0; display: grid; min-height: 100svh; place-items: center; font: 16px "Segoe UI", "Microsoft YaHei", sans-serif; background: ${theme === 'dark' ? '#101013' : '#f7f7f9'}; }
  main { width: min(360px, 100% - 32px); }
</style>
</head>
<body>
<main>
${snippet}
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
$('#download-example').onclick = () => {
  const mounts = coverParts.map(id => cards.get(id).entry.widget.mount);
  const html = coverDocument(mounts, page.dataset.theme, covers.value);
  downloadHTML(html, 'motion-kit-covers.html');
};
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
enableMasonry();
window.addEventListener('hashchange', () => {
  render();
  $('#title').focus({ preventScroll: true });
});
