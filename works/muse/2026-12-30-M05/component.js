function mkM05(host, theme, changed, initialValue) {
  // @name 邀请成员分配角色
  // @keyboard Tab 聚焦角色按钮，回车或空格展开，上下键移动高亮，Home/End 跳首尾，回车确认，Esc 关闭
  // initialValue 可为角色 id 字符串，或 { role, member: { name, email }, options: [{ id, label, desc }] }
  // value 为当前角色 id 字符串，可直接作为初值恢复
  const init = (initialValue && typeof initialValue === 'object') ? initialValue : {};
  const member = {
    name: (init.member && typeof init.member.name === 'string' && init.member.name) || '林小满',
    email: (init.member && typeof init.member.email === 'string' && init.member.email) || 'xiaoman@example.com'
  };
  const fallback = [
    { id: 'admin', label: '管理员', desc: '可管理成员与全部设置' },
    { id: 'editor', label: '编辑者', desc: '可创建和编辑内容' },
    { id: 'commenter', label: '评论者', desc: '可查看并发表评论' },
    { id: 'viewer', label: '查看者', desc: '仅可查看内容' }
  ];
  const supplied = Array.isArray(init.options)
    ? init.options.filter(o => o && typeof o.id === 'string' && typeof o.label === 'string')
        .map(o => ({ id: o.id, label: o.label, desc: typeof o.desc === 'string' ? o.desc : '' }))
    : [];
  const options = supplied.length ? supplied : fallback;
  const wanted = typeof initialValue === 'string' ? initialValue : (init.role || init.value);
  let value = options.some(o => o.id === wanted) ? wanted
    : (options.some(o => o.id === 'editor') ? 'editor' : options[0].id);
  let open = false;
  let active = options.findIndex(o => o.id === value);
  const ROW = 54;
  const reduced = typeof matchMedia === 'function' &&
    matchMedia('(prefers-reduced-motion: reduce)').matches;

  host.dataset.theme = theme;
  const root = host.shadowRoot || host.attachShadow({ mode: 'open' });
  const esc = s => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const checkSvg = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.5 6.5 12 13 4.5"/></svg>';
  const rowInner = o =>
    '<span class="opt-main"><span class="opt-label">' + esc(o.label) + '</span>' +
    (o.desc ? '<span class="opt-desc">' + esc(o.desc) + '</span>' : '') + '</span>' +
    '<span class="opt-check">' + checkSvg + '</span>';

  root.innerHTML = `
  <style>
    :host { display: block; font: inherit; }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    .wrap {
      --ink: #17181d; --muted: #6b7078; --line: #e6e8ed;
      --card: #ffffff; --panel: rgba(23,24,29,.028);
      --iris: #505fe6; --iris-soft: rgba(80,95,230,.10);
      --thumb: #17181d; --thumb-ink: #ffffff; --thumb-muted: rgba(255,255,255,.62);
      --shadow: 0 1px 3px rgba(23,24,29,.08), 0 14px 34px rgba(23,24,29,.12);
      width: 100%; max-width: 380px; color: var(--ink);
      font-family: inherit; -webkit-tap-highlight-color: transparent;
    }
    .wrap.dark {
      --ink: #f2f3f7; --muted: #9aa0ae; --line: rgba(255,255,255,.10);
      --card: rgba(255,255,255,.04); --panel: rgba(255,255,255,.035);
      --iris: #94a4ff; --iris-soft: rgba(148,164,255,.14);
      --thumb: #f2f3f7; --thumb-ink: #17181d; --thumb-muted: rgba(23,24,29,.58);
      --shadow: 0 14px 34px rgba(0,0,0,.45);
    }
    .head { margin-bottom: 12px; }
    .wrap { container-type: inline-size; }
    .title { font-size: 16px; font-weight: 650; letter-spacing: .01em; }
    .card {
      border: 1px solid var(--line); border-radius: 18px; background: var(--card);
      padding: 14px; transition: border-color .25s ease, box-shadow .3s ease;
    }
    .wrap.open .card { border-color: transparent; box-shadow: var(--shadow), 0 0 0 1px var(--line); }
    .member { display: flex; align-items: center; gap: 11px; min-width: 0; }
    .avatar {
      flex: none; width: 40px; height: 40px; border-radius: 50%;
      display: grid; place-items: center; font-size: 15px; font-weight: 600;
      color: var(--iris); background: var(--iris-soft);
    }
    .who { flex: 1 1 110px; min-width: 96px; }
    .name { font-size: 15px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .email { font-size: 12.5px; color: var(--muted); margin-top: 1px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .trigger {
      flex: 0 1 auto; min-width: 0; max-width: min(58%, 100%);
      display: inline-flex; align-items: center; gap: 7px;
      padding: 8px 12px 8px 14px; border: 1px solid var(--line); border-radius: 999px;
      background: transparent; color: var(--ink); font: inherit; font-size: 13.5px; font-weight: 600;
      cursor: pointer; transition: background .2s ease, border-color .2s ease, transform .12s ease;
    }
    .trigger:hover { background: var(--iris-soft); border-color: transparent; }
    .trigger:active { transform: scale(.96); }
    .trigger:focus-visible { outline: 2px solid var(--iris); outline-offset: 2px; }
    .trigger-label { display: inline-block; min-width: 0; white-space: nowrap;
      overflow: hidden; text-overflow: ellipsis; }
    .chev { width: 14px; height: 14px; flex: none; color: var(--muted);
      transition: transform .32s cubic-bezier(.3,.9,.3,1), color .2s ease; }
    .chev path { fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
    .wrap.open .chev { transform: rotate(180deg); color: var(--iris); }
    .panel-clip {
      display: grid; grid-template-rows: 0fr; opacity: 0;
      transition: grid-template-rows .36s cubic-bezier(.32,.9,.28,1), opacity .18s ease-out;
    }
    .wrap.open .panel-clip { grid-template-rows: 1fr; opacity: 1; }
    .panel-inner { overflow: hidden; min-height: 0; }
    .panel {
      position: relative; margin-top: 12px; padding: 5px;
      border-radius: 15px; background: var(--panel);
      transform: translateY(-3px); transform-origin: 50% 0;
      transition: transform .36s cubic-bezier(.32,.9,.28,1);
    }
    .wrap.open .panel { transform: translateY(0); }
    .thumb {
      position: absolute; left: 5px; right: 5px; top: 5px; height: ${ROW}px;
      border-radius: 11px; background: var(--thumb); pointer-events: none;
      will-change: transform;
    }
    .opt {
      position: relative; height: ${ROW}px; border-radius: 11px; cursor: pointer;
      -webkit-user-select: none; user-select: none;
    }
    .opt-layer {
      position: absolute; inset: 0; display: flex; align-items: center; gap: 10px;
      padding: 0 14px; pointer-events: none;
    }
    .opt-main { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 1px; }
    .opt-label { font-size: 14.5px; font-weight: 600; line-height: 1.25;
      white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .opt-desc { font-size: 12.5px; line-height: 1.3; color: var(--muted);
      white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .opt-check { flex: none; width: 18px; height: 18px; color: var(--iris); }
    .opt-check svg { width: 100%; height: 100%; display: block; }
    .opt-check path {
      fill: none; stroke: currentColor; stroke-width: 2.2; stroke-linecap: round; stroke-linejoin: round;
      stroke-dasharray: 16; stroke-dashoffset: 16;
      transition: stroke-dashoffset .34s cubic-bezier(.4,.8,.3,1) .04s;
    }
    .opt[aria-selected="true"] .opt-check path { stroke-dashoffset: 0; }
    .opt-top { color: var(--thumb-ink); }
    .opt-top .opt-desc { color: var(--thumb-muted); }
    .opt-top .opt-check { color: var(--thumb-ink); }
    .foot {
      display: flex; align-items: center; gap: 7px; margin-top: 12px;
      font-size: 12.5px; color: var(--muted); min-height: 18px;
    }
    .foot svg { flex: none; width: 15px; height: 15px; color: var(--iris); }
    .foot svg path { fill: none; stroke: currentColor; stroke-width: 1.7; stroke-linecap: round; stroke-linejoin: round; }
    .foot-text { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    @container (max-width: 340px) {
      .card { padding: 12px; }
      .member { gap: 9px; }
      .avatar { width: 32px; height: 32px; font-size: 12.5px; }
      .name { font-size: 14px; }
      .email { font-size: 11px; letter-spacing: -.01em; }
      .trigger { padding: 6px 9px 6px 11px; font-size: 12.5px; gap: 4px; }
      .chev { width: 12px; height: 12px; }
    }
    @container (max-width: 300px) {
      .member { flex-wrap: wrap; }
      .who { flex: 1 1 calc(100% - 50px); }
      .trigger { margin-left: auto; }
    }
    @media (prefers-reduced-motion: reduce) {
      .panel-clip, .panel, .chev, .trigger, .card, .opt-check path { transition: none !important; }
    }
  </style>
  <div class="wrap">
    <div class="head">
      <div class="title">邀请成员</div>
    </div>
    <div class="card">
      <div class="member">
        <div class="avatar" aria-hidden="true">${esc(member.name.slice(0, 1))}</div>
        <div class="who">
          <div class="name">${esc(member.name)}</div>
          <div class="email">${esc(member.email)}</div>
        </div>
        <button class="trigger" type="button" aria-haspopup="listbox" aria-expanded="false"
          aria-label="选择角色">
          <span class="trigger-label"></span>
          <svg class="chev" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 6.5 8 10.5 12 6.5"/></svg>
        </button>
      </div>
      <div class="panel-clip"><div class="panel-inner">
        <div class="panel" role="listbox" aria-label="角色">
          <div class="thumb" aria-hidden="true"></div>
          ${options.map((o, i) => `
          <div class="opt" role="option" id="mk-m05-opt-${i}" data-i="${i}" aria-selected="false">
            <div class="opt-layer">${rowInner(o)}</div>
            <div class="opt-layer opt-top" aria-hidden="true">${rowInner(o)}</div>
          </div>`).join('')}
        </div>
      </div></div>
    </div>
    <div class="foot" aria-live="polite">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5 5 6v5.5c0 4.4 2.9 7.6 7 9 4.1-1.4 7-4.6 7-9V6l-7-2.5Z"/><path d="m9 11.8 2.2 2.2L15.4 9.8"/></svg>
      <span class="foot-text"></span>
    </div>
  </div>`;

  const wrap = root.querySelector('.wrap');
  const trigger = root.querySelector('.trigger');
  const triggerLabel = root.querySelector('.trigger-label');
  const panel = root.querySelector('.panel');
  const thumb = root.querySelector('.thumb');
  const footText = root.querySelector('.foot-text');
  const opts = [...root.querySelectorAll('.opt')];
  const tops = opts.map(el => el.querySelector('.opt-top'));

  // 高亮底片位置由 JS 驱动，前景反色层按覆盖范围裁剪，扫过中间项时文字在底片边缘干净分界
  let thumbY = active * ROW;
  let thumbFrom = thumbY, thumbTo = thumbY, thumbStart = 0, raf = 0;
  function paintThumb() {
    thumb.style.transform = 'translateY(' + thumbY + 'px)';
    tops.forEach((top, i) => {
      const topEdge = thumbY - i * ROW;          // 底片上缘相对本行
      const bottomEdge = topEdge + ROW;          // 底片下缘相对本行
      const fromTop = Math.max(0, Math.min(ROW, topEdge));
      const fromBottom = Math.max(0, Math.min(ROW, ROW - bottomEdge));
      top.style.clipPath = (fromTop >= ROW || fromBottom >= ROW)
        ? 'inset(100% 0 0 0)'
        : 'inset(' + fromTop + 'px 0 ' + fromBottom + 'px 0)';
    });
  }
  function moveThumb(i, instant) {
    const target = i * ROW;
    if (instant || reduced || thumbY === target) {
      cancelAnimationFrame(raf); raf = 0; thumbY = target; paintThumb(); return;
    }
    thumbFrom = thumbY; thumbTo = target; thumbStart = performance.now();
    if (raf) return;
    const step = now => {
      const t = Math.min(1, (now - thumbStart) / 300);
      const e = 1 - Math.pow(1 - t, 3);
      thumbY = thumbFrom + (thumbTo - thumbFrom) * e;
      paintThumb();
      if (t < 1) { raf = requestAnimationFrame(step); }
      else { raf = 0; thumbY = thumbTo; paintThumb(); }
    };
    raf = requestAnimationFrame(step);
  }

  function render() {
    const sel = options.find(o => o.id === value);
    triggerLabel.textContent = sel.label;
    trigger.setAttribute('aria-label', '选择角色，当前为' + sel.label);
    trigger.setAttribute('aria-expanded', String(open));
    if (open) trigger.setAttribute('aria-activedescendant', 'mk-m05-opt-' + active);
    else trigger.removeAttribute('aria-activedescendant');
    wrap.classList.toggle('open', open);
    panel.setAttribute('aria-hidden', String(!open));
    opts.forEach((el, i) => el.setAttribute('aria-selected', String(options[i].id === value)));
    const shown = open ? options[active] : sel;
    footText.textContent = shown.desc ? shown.label + ' · ' + shown.desc : shown.label;
  }
  function setOpen(next) {
    if (open === next) return;
    open = next;
    if (open) { active = options.findIndex(o => o.id === value); moveThumb(active, true); }
    render();
  }
  function setActive(i) {
    active = Math.max(0, Math.min(options.length - 1, i));
    moveThumb(active, false);
    render();
  }
  function select(i) {
    const prevIndex = options.findIndex(o => o.id === value);
    const next = options[i];
    setOpen(false);
    if (next.id === value) return;
    value = next.id;
    render();
    if (!reduced && triggerLabel.animate) {
      const dir = i > prevIndex ? 1 : -1;
      triggerLabel.animate([
        { transform: 'translateY(' + (7 * dir) + 'px)', opacity: 0 },
        { transform: 'translateY(0)', opacity: 1 }
      ], { duration: 260, easing: 'cubic-bezier(.3,.9,.3,1)' });
      footText.animate([
        { transform: 'translateY(' + (5 * dir) + 'px)', opacity: 0 },
        { transform: 'translateY(0)', opacity: 1 }
      ], { duration: 280, easing: 'cubic-bezier(.3,.9,.3,1)' });
    }
    if (typeof changed === 'function') changed();
  }

  trigger.addEventListener('click', () => { trigger.focus(); setOpen(!open); });
  opts.forEach((el, i) => {
    el.addEventListener('pointerenter', e => { if (e.pointerType !== 'touch' && open) setActive(i); });
    el.addEventListener('click', () => { if (open) { select(i); trigger.focus(); } });
  });
  trigger.addEventListener('keydown', e => {
    const k = e.key;
    if (!open) {
      if (k === 'ArrowDown' || k === 'ArrowUp') { e.preventDefault(); setOpen(true); }
      return; // 回车/空格走原生按钮点击展开
    }
    if (k === 'ArrowDown') { e.preventDefault(); setActive(active + 1); }
    else if (k === 'ArrowUp') { e.preventDefault(); setActive(active - 1); }
    else if (k === 'Home') { e.preventDefault(); setActive(0); }
    else if (k === 'End') { e.preventDefault(); setActive(options.length - 1); }
    else if (k === 'Enter' || k === ' ') { e.preventDefault(); select(active); }
    else if (k === 'Escape') { e.preventDefault(); setOpen(false); }
    else if (k === 'Tab') { setOpen(false); }
    else if (k.length === 1) {
      const hit = options.findIndex(o => o.label.startsWith(k));
      if (hit >= 0) setActive(hit);
    }
  });
  document.addEventListener('pointerdown', e => {
    if (open && !e.composedPath().includes(host)) setOpen(false);
  });

  function setTheme(next) {
    host.dataset.theme = next;
    wrap.classList.toggle('dark', next === 'dark');
  }
  setTheme(theme);
  paintThumb();
  render();

  return {
    get value() { return value; },
    setTheme
  };
}
