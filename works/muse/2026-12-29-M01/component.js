function mkM01(host, theme, changed, initialValue) {
  // @name 收藏一首歌
  // @keyboard Tab 聚焦爱心按钮，空格或回车切换收藏
  let value = initialValue === true;
  const BASE = 1284;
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
      --hover: #f4f5f8; --tint: rgba(233,89,28,.08);
      --accent: #e9591c; --accent-soft: rgba(233,89,28,.16);
      --disc: linear-gradient(135deg, #246de3, #854be2);
      --btn-line: #d8dbe2; --btn-bg: #ffffff;
      --shadow: 0 1px 3px rgba(23,24,29,.10), inset 0 1px 0 rgba(255,255,255,.6);
      width: 100%; max-width: 380px; color: var(--ink);
      font-family: inherit; -webkit-tap-highlight-color: transparent;
    }
    .wrap.dark {
      --ink: #f2f3f7; --muted: #9aa0ae; --line: rgba(255,255,255,.09);
      --hover: rgba(255,255,255,.05); --tint: rgba(255,150,92,.12);
      --accent: #ff965c; --accent-soft: rgba(255,150,92,.20);
      --disc: linear-gradient(135deg, #78ceff, #bd9aff);
      --btn-line: rgba(255,255,255,.16); --btn-bg: rgba(255,255,255,.04);
      --shadow: none;
    }
    .row {
      display: flex; align-items: center; gap: 14px; width: 100%;
      padding: 14px; border: 1px solid var(--line); border-radius: 18px;
      transition: background .3s ease, border-color .3s ease;
    }
    .row.on { background: var(--tint); border-color: transparent; }
    .disc {
      position: relative; flex: none; width: 52px; height: 52px;
      border-radius: 50%; background: var(--disc);
      transition: transform .6s cubic-bezier(.2,.8,.25,1);
    }
    .disc::after {
      content: ""; position: absolute; inset: 19px; border-radius: 50%;
      background: var(--btn-bg); opacity: .92;
    }
    .disc::before {
      content: ""; position: absolute; inset: 0; border-radius: 50%;
      background: conic-gradient(from 210deg, transparent 0 40deg,
        rgba(255,255,255,.35) 55deg, transparent 80deg);
    }
    .row.on .disc { transform: rotate(120deg); }
    .meta { flex: 1; min-width: 0; }
    .title {
      font-size: 16px; font-weight: 600; line-height: 1.35;
      white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
    }
    .sub { font-size: 13px; color: var(--muted); margin-top: 2px;
      white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .fav {
      position: relative; flex: none; display: flex; flex-direction: column;
      align-items: center; gap: 3px; padding: 8px 10px 6px;
      border: 1px solid var(--btn-line); border-radius: 14px;
      background: var(--btn-bg); box-shadow: var(--shadow);
      color: var(--muted); font: inherit; cursor: pointer;
      transition: border-color .25s ease, color .25s ease, background .25s ease;
    }
    .fav:hover { border-color: var(--accent); color: var(--accent); }
    .fav:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
    .fav[aria-pressed="true"] { color: var(--accent); border-color: transparent;
      background: var(--accent-soft); box-shadow: none; }
    .heart { width: 24px; height: 24px; display: block; overflow: visible; }
    .heart path {
      fill: transparent; stroke: currentColor; stroke-width: 1.8;
      stroke-linejoin: round; transform-origin: 12px 12px;
      transition: fill .28s ease;
    }
    .fav[aria-pressed="true"] .heart path { fill: var(--accent); stroke: var(--accent); }
    .fav.pop .heart path { animation: pop .45s cubic-bezier(.2,1.6,.35,1); }
    .fav.unpop .heart path { animation: unpop .3s ease; }
    @keyframes pop {
      0% { transform: scale(.72); }
      55% { transform: scale(1.22); }
      100% { transform: scale(1); }
    }
    @keyframes unpop {
      0% { transform: scale(1.12); }
      100% { transform: scale(1); }
    }
    .ring {
      position: absolute; top: 8px; left: 50%; width: 24px; height: 24px;
      margin-left: -12px; border-radius: 50%; pointer-events: none;
      border: 2px solid var(--accent); opacity: 0;
    }
    .fav.pop .ring { animation: ring .5s ease-out; }
    @keyframes ring {
      0% { transform: scale(.55); opacity: .75; }
      100% { transform: scale(1.9); opacity: 0; }
    }
    .spark {
      position: absolute; top: 18px; left: 50%; width: 4px; height: 4px;
      margin-left: -2px; border-radius: 50%; background: var(--accent);
      opacity: 0; pointer-events: none;
    }
    .fav.pop .spark { animation: spark .5s ease-out forwards; }
    .spark:nth-child(3) { --dx: -20px; --dy: -14px; }
    .spark:nth-child(4) { --dx: 20px; --dy: -14px; }
    .spark:nth-child(5) { --dx: -24px; --dy: 6px; }
    .spark:nth-child(6) { --dx: 24px; --dy: 6px; }
    @keyframes spark {
      0% { transform: translate(0,0) scale(1); opacity: 1; }
      100% { transform: translate(var(--dx), var(--dy)) scale(.3); opacity: 0; }
    }
    .count {
      font-size: 12px; font-variant-numeric: tabular-nums; line-height: 1.2;
      min-width: 4ch; text-align: center;
    }
    .count.flip { animation: flip .3s ease; }
    @keyframes flip {
      0% { transform: translateY(var(--fy, 4px)); opacity: .2; }
      100% { transform: translateY(0); opacity: 1; }
    }
    .state { font-size: 12px; color: var(--muted); margin-top: 10px; min-height: 1.4em; }
    .state b { color: var(--accent); font-weight: 600; }
    @media (prefers-reduced-motion: reduce) {
      .row, .disc, .fav, .heart path { transition: none; }
      .fav.pop .heart path, .fav.unpop .heart path,
      .fav.pop .ring, .fav.pop .spark, .count.flip { animation: none; }
    }
  </style>
  <div class="wrap${theme === 'dark' ? ' dark' : ''}">
    <div class="row">
      <div class="disc" aria-hidden="true"></div>
      <div class="meta">
        <div class="title">夜航西飞</div>
        <div class="sub">林晚晴 · 城市夜行</div>
      </div>
      <button class="fav" type="button" aria-pressed="false" aria-label="收藏《夜航西飞》">
        <svg class="heart" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.3 4.7 13a4.9 4.9 0 0 1 0-6.9 5 5 0 0 1 7.3 0L12 6.1l.9-1a5 5 0 0 1 7.3 0 4.9 4.9 0 0 1 0 6.9Z"/></svg>
        <span class="ring" aria-hidden="true"></span>
        <span class="spark" aria-hidden="true"></span>
        <span class="spark" aria-hidden="true"></span>
        <span class="spark" aria-hidden="true"></span>
        <span class="spark" aria-hidden="true"></span>
        <span class="count"></span>
      </button>
    </div>
    <p class="state" aria-live="polite"></p>
  </div>`;

  const wrap = root.querySelector('.wrap');
  const row = root.querySelector('.row');
  const btn = root.querySelector('.fav');
  const count = root.querySelector('.count');
  const state = root.querySelector('.state');

  function render(animate) {
    btn.setAttribute('aria-pressed', String(value));
    row.classList.toggle('on', value);
    count.textContent = (BASE + (value ? 1 : 0)).toLocaleString('en-US');
    state.innerHTML = value
      ? '已加入<b>我的收藏</b>，再按一次取消。'
      : '尚未收藏，点爱心把它收进歌单。';
    if (animate && !reduced) {
      btn.classList.remove('pop', 'unpop');
      void btn.offsetWidth;
      btn.classList.add(value ? 'pop' : 'unpop');
      count.style.setProperty('--fy', value ? '4px' : '-4px');
      count.classList.remove('flip');
      void count.offsetWidth;
      count.classList.add('flip');
    }
  }

  btn.addEventListener('click', () => {
    value = !value;
    render(true);
    if (typeof changed === 'function') changed();
  });

  render(false);

  return {
    get value() { return value; },
    setTheme(next) {
      host.dataset.theme = next;
      wrap.classList.toggle('dark', next === 'dark');
    }
  };
}
