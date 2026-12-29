function mkM04(host, theme, changed, initialValue) {
  // @name 批量选择导出文件
  // @keyboard Tab 进入，空格勾选或取消，上下方向键在选项间移动，Home/End 跳到首尾
  const FILES = [
    { id: 'cover', name: '封面图.png', size: 2.4 * 1024, dot: 'iris' },
    { id: 'deck', name: '演示稿.pdf', size: 8.1 * 1024, dot: 'apricot' },
    { id: 'sheet', name: '数据表.xlsx', size: 340, dot: 'mint' },
    { id: 'notes', name: '说明文档.md', size: 18, dot: 'neutral' }
  ];
  const known = new Set(FILES.map(f => f.id));
  let selected = new Set(
    Array.isArray(initialValue) ? initialValue.filter(id => known.has(id)) : ['cover', 'deck']
  );
  let value = FILES.filter(f => selected.has(f.id)).map(f => f.id);
  const reduced = typeof matchMedia === 'function' &&
    matchMedia('(prefers-reduced-motion: reduce)').matches;

  host.dataset.theme = theme;
  const root = host.shadowRoot || host.attachShadow({ mode: 'open' });
  root.innerHTML = `
  <style>
    :host { display: block; font: inherit; }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    .wrap {
      --ink: #17181d; --muted: #6b7078; --line: #e6e8ed;
      --box-line: #a7adbb; --hover: #f4f5f8; --tint: rgba(80,95,230,.07);
      --iris: #505fe6; --check: #ffffff; --pill: #eef0f4;
      --box-shadow: 0 1px 3px rgba(80,95,230,.35), inset 0 1px 0 rgba(255,255,255,.35);
      --apricot: #e9591c; --mint: #009583; --neutral-dot: #a6abb6;
      width: 100%; max-width: 380px; color: var(--ink);
      font-family: inherit; -webkit-tap-highlight-color: transparent;
    }
    .wrap.dark {
      --ink: #f2f3f7; --muted: #9aa0ae; --line: rgba(255,255,255,.09);
      --box-line: rgba(255,255,255,.28); --hover: rgba(255,255,255,.05);
      --tint: rgba(148,164,255,.12);
      --iris: #94a4ff; --check: #10121a; --pill: rgba(255,255,255,.08);
      --box-shadow: none;
      --apricot: #ff965c; --mint: #63d8c2; --neutral-dot: #6e7482;
    }
    .row {
      display: flex; align-items: center; gap: 12px; width: 100%;
      padding: 0 10px; border: 0; background: none; color: inherit;
      font: inherit; text-align: left; cursor: pointer; border-radius: 12px;
      transition: background .18s ease;
    }
    .row:hover { background: var(--hover); }
    .row:focus-visible { outline: 2px solid var(--iris); outline-offset: -2px; }
    .head { height: 52px; }
    .item { height: 48px; }
    .item + .item { margin-top: 2px; }
    .item.on { background: var(--tint); }
    .item.on:hover { background: var(--tint); }
    .divider { height: 1px; background: var(--line); margin: 2px 10px 6px; }
    .box {
      position: relative; flex: none; width: 22px; height: 22px;
      border-radius: 7px; border: 1.5px solid var(--box-line);
      background: transparent;
      transition: background .22s ease calc(var(--d, 0ms) + 70ms),
                  border-color .22s ease calc(var(--d, 0ms) + 70ms),
                  box-shadow .25s ease var(--d, 0ms),
                  transform .12s ease;
    }
    .row:hover .box { border-color: var(--iris); }
    .row:active .box { transform: scale(.88); }
    .row[data-state="on"] .box, .row[data-state="mixed"] .box {
      background: var(--iris); border-color: var(--iris); box-shadow: var(--box-shadow);
      transition: background .15s ease var(--d, 0ms),
                  border-color .15s ease var(--d, 0ms),
                  box-shadow .25s ease var(--d, 0ms),
                  transform .12s ease;
    }
    .dark .row:active .box, .dark .row:focus-visible .box {
      box-shadow: 0 0 14px rgba(148,164,255,.45);
    }
    .box svg { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }
    .box path {
      fill: none; stroke: var(--check); stroke-width: 2.4;
      stroke-linecap: round; stroke-linejoin: round;
    }
    .tick {
      stroke-dasharray: 14; stroke-dashoffset: 14; opacity: 0;
      transition: stroke-dashoffset .16s ease var(--d, 0ms),
                  opacity .1s ease var(--d, 0ms);
    }
    .row[data-state="on"] .tick {
      stroke-dashoffset: 0; opacity: 1;
      transition: stroke-dashoffset .2s cubic-bezier(.3,.9,.3,1) calc(var(--d, 0ms) + 80ms),
                  opacity .08s ease calc(var(--d, 0ms) + 80ms);
    }
    .dash {
      transform-origin: 11px 11px; transform: scaleX(0); opacity: 0;
      transition: transform .14s ease var(--d, 0ms),
                  opacity .1s ease var(--d, 0ms);
    }
    .row[data-state="mixed"] .dash {
      transform: scaleX(1); opacity: 1;
      transition: transform .2s cubic-bezier(.3,.9,.3,1) calc(var(--d, 0ms) + 80ms),
                  opacity .08s ease calc(var(--d, 0ms) + 80ms);
    }
    .title { font-size: 15px; font-weight: 600; letter-spacing: .01em; }
    .name {
      flex: 1; min-width: 0; font-size: 14.5px; white-space: nowrap;
      overflow: hidden; text-overflow: ellipsis;
    }
    .dot {
      flex: none; width: 7px; height: 7px; border-radius: 50%; margin-left: -4px;
      transition: filter .25s ease var(--d, 0ms), opacity .25s ease var(--d, 0ms);
    }
    .item:not(.on) .dot { filter: saturate(.2); opacity: .5; }
    .dot.iris { background: var(--iris); }
    .dot.apricot { background: var(--apricot); }
    .dot.mint { background: var(--mint); }
    .dot.neutral { background: var(--neutral-dot); }
    .size {
      flex: none; font-size: 12.5px; color: var(--muted);
      font-variant-numeric: tabular-nums;
    }
    .pill {
      margin-left: auto; flex: none; display: inline-flex; align-items: baseline;
      gap: 2px; padding: 4px 10px; border-radius: 999px; background: var(--pill);
      font-size: 12.5px; color: var(--muted); font-variant-numeric: tabular-nums;
      white-space: nowrap; overflow: hidden;
      transition: background .25s ease, color .25s ease;
    }
    .pill b { font-size: 13.5px; font-weight: 700; color: var(--ink); display: inline-block; }
    .pill.full { background: var(--tint); color: var(--iris); }
    .pill.full b { color: var(--iris); }
    .rm .row, .rm .box, .rm .tick, .rm .dash, .rm .pill, .rm .name {
      transition: none !important;
    }
  </style>
  <div class="wrap${theme === 'dark' ? ' dark' : ''}${reduced ? ' rm' : ''}">
    <button class="row head" type="button" role="checkbox" aria-label="全部文件">
      <span class="box" aria-hidden="true"><svg viewBox="0 0 22 22">
        <path class="tick" d="M6 11.6 L9.7 15.2 L16 7.4"/>
        <path class="dash" d="M6.4 11 L15.6 11"/>
      </svg></span>
      <span class="title">全部文件</span>
      <span class="pill"><b></b><span class="rest"></span></span>
    </button>
    <div class="divider"></div>
    ${FILES.map(f => `
    <button class="row item" type="button" role="checkbox" data-id="${f.id}"
            aria-label="${f.name}">
      <span class="box" aria-hidden="true"><svg viewBox="0 0 22 22">
        <path class="tick" d="M6 11.6 L9.7 15.2 L16 7.4"/>
      </svg></span>
      <span class="dot ${f.dot}" aria-hidden="true"></span>
      <span class="name">${f.name}</span>
      <span class="size">${f.size >= 1024 ? (f.size / 1024).toFixed(1) + ' MB' : f.size + ' KB'}</span>
    </button>`).join('')}
  </div>`;

  const wrap = root.querySelector('.wrap');
  const head = root.querySelector('.head');
  const pill = root.querySelector('.pill');
  const pillNum = root.querySelector('.pill b');
  const pillRest = root.querySelector('.pill .rest');
  const rows = [...root.querySelectorAll('.item')];
  const allRows = [head, ...rows];
  let waveTimer = 0;

  function totalText() {
    const kb = FILES.filter(f => selected.has(f.id)).reduce((s, f) => s + f.size, 0);
    if (!kb) return '';
    return ' · ' + (kb >= 1024 ? (kb / 1024).toFixed(1) + ' MB' : Math.round(kb) + ' KB');
  }

  function render(animateCount) {
    const n = selected.size;
    const headState = n === 0 ? 'off' : n === FILES.length ? 'on' : 'mixed';
    head.dataset.state = headState;
    head.setAttribute('aria-checked',
      headState === 'mixed' ? 'mixed' : String(headState === 'on'));
    rows.forEach(row => {
      const on = selected.has(row.dataset.id);
      row.dataset.state = on ? 'on' : 'off';
      row.classList.toggle('on', on);
      row.setAttribute('aria-checked', String(on));
    });
    const prev = pillNum.textContent;
    pillNum.textContent = String(n);
    pillRest.textContent = ' / ' + FILES.length + totalText();
    pill.classList.toggle('full', n === FILES.length);
    if (animateCount && !reduced && prev !== '' && prev !== String(n)) {
      const dir = n > Number(prev) ? 1 : -1;
      pillNum.animate(
        [{ transform: `translateY(${dir * 9}px)`, opacity: 0 },
         { transform: 'translateY(0)', opacity: 1 }],
        { duration: 240, easing: 'cubic-bezier(.25,.9,.3,1)' });
    }
  }

  function commit() {
    value = FILES.filter(f => selected.has(f.id)).map(f => f.id);
    render(true);
    if (typeof changed === 'function') changed();
  }

  function wave(checking) {
    if (reduced) return;
    rows.forEach((row, i) => {
      const order = checking ? i : rows.length - 1 - i;
      row.style.setProperty('--d', order * 50 + 'ms');
    });
    clearTimeout(waveTimer);
    waveTimer = setTimeout(() => rows.forEach(r => r.style.removeProperty('--d')), 700);
  }

  head.addEventListener('click', () => {
    const checking = selected.size < FILES.length;
    wave(checking);
    selected = checking ? new Set(FILES.map(f => f.id)) : new Set();
    commit();
  });
  rows.forEach(row => row.addEventListener('click', () => {
    const id = row.dataset.id;
    selected.has(id) ? selected.delete(id) : selected.add(id);
    commit();
  }));

  wrap.addEventListener('keydown', e => {
    const i = allRows.indexOf(root.activeElement);
    if (i < 0) return;
    let next = null;
    if (e.key === 'ArrowDown') next = allRows[(i + 1) % allRows.length];
    else if (e.key === 'ArrowUp') next = allRows[(i - 1 + allRows.length) % allRows.length];
    else if (e.key === 'Home') next = allRows[0];
    else if (e.key === 'End') next = allRows[allRows.length - 1];
    if (next) { e.preventDefault(); next.focus(); }
  });

  render(false);

  return {
    get value() { return value.slice(); },
    setTheme(next) {
      host.dataset.theme = next;
      wrap.classList.toggle('dark', next === 'dark');
    }
  };
}
