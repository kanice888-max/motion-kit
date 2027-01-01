function mkM09(host, theme, changed, initialValue) {
  // @name 返回任意上级
  // @keyboard Tab 进入路径，左右键在层级间移动，Home/End 跳首尾，Enter 返回该上级，Esc 收起展开的中间层级
  // initialValue 可为层级序号，或路径数组，或 { items: [{ id, label }], index }；也可用 path / current 别名
  const FALLBACK = ['首页', '项目库', '品牌焕新', '设计资产', '导出队列'];
  const text = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
  const sanitize = (raw) => {
    if (!Array.isArray(raw)) return null;
    const seen = new Set();
    const out = [];
    for (const item of raw) {
      let label = '';
      let id = '';
      if (typeof item === 'string') label = text(item, 40);
      else if (item && typeof item === 'object') {
        label = text(item.label, 40) || text(item.name, 40) || text(item.title, 40);
        if (typeof item.id === 'string' || typeof item.id === 'number') id = String(item.id).slice(0, 64);
      }
      if (!label) continue;
      if (!id || seen.has(id)) id = 'p' + out.length;
      if (seen.has(id)) continue;
      seen.add(id);
      out.push({ id, label });
      if (out.length >= 8) break;
    }
    return out.length ? out : null;
  };
  const init = (initialValue && typeof initialValue === 'object' && !Array.isArray(initialValue)) ? initialValue : {};
  const supplied = sanitize(Array.isArray(initialValue) ? initialValue : (init.items ?? init.path));
  const items = supplied || sanitize(FALLBACK);
  const rawIndex = typeof initialValue === 'number' ? initialValue : (init.index ?? init.current);
  let index = Number.isFinite(rawIndex) ? Math.trunc(rawIndex) : items.length - 1;
  index = Math.min(items.length - 1, Math.max(0, index));
  let expanded = false;
  let narrow = false;
  let token = 0;
  let rafId = 0;
  let hlRect = null;
  let prevForward = false;

  host.dataset.theme = theme === 'dark' ? 'dark' : 'light';
  const root = host.attachShadow ? host.attachShadow({ mode: 'open' }) : host;
  root.innerHTML = `
    <style>
      :host { display: block; font-family: -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif; }
      .wrap {
        --panel: #f2f3f7; --fg: #3c4150; --muted: #878d9c; --hl: #14161c; --on: #ffffff;
        --iris: #505fe6; --hover: rgba(20,22,28,.06); --dot: #c6cad4; --chip: #ffffff;
        --chip-line: rgba(20,22,28,.1);
        background: var(--panel); border-radius: 18px; padding: 12px 12px 10px; box-sizing: border-box;
      }
      :host([data-theme="dark"]) .wrap {
        --panel: #17181e; --fg: #c9ccd6; --muted: #7d8291; --hl: #f4f5f8; --on: #14161c;
        --iris: #94a4ff; --hover: rgba(255,255,255,.08); --dot: #3a3d47; --chip: #22232b;
        --chip-line: rgba(255,255,255,.12);
      }
      .trail { position: relative; }
      .hl { position: absolute; z-index: 0; border-radius: 999px; background: var(--hl); pointer-events: none; }
      ol { position: relative; z-index: 1; display: flex; align-items: center; gap: 1px; margin: 0; padding: 0; list-style: none; }
      li { display: flex; align-items: center; min-width: 0; }
      li.cur-li, li[data-more] { flex: none; }
      .sep { flex: none; color: var(--muted); margin: 0; display: flex; transition: opacity .2s ease; }
      .wrap.gliding .sep { opacity: .18; }
      .sep svg { width: 11px; height: 11px; }
      button { font: inherit; cursor: pointer; border: 0; background: none; color: var(--fg); }
      button:focus-visible { outline: 2px solid var(--iris); outline-offset: 2px; position: relative; z-index: 3; }
      .crumb, .more {
        display: flex; align-items: center; gap: 5px; height: 32px; padding: 0 8px;
        border-radius: 999px; font-size: 13px; font-weight: 500; line-height: 1;
        white-space: nowrap; min-width: 0; transition: background .18s ease, color .18s ease;
      }
      .crumb:hover, .more:hover { background: var(--hover); }
      .crumb.cur { font-weight: 600; }
      .crumb.cur:hover { background: none; }
      .dot { flex: none; width: 6px; height: 6px; border-radius: 50%; background: var(--dot); }
      .crumb.cur .dot { background: var(--iris); box-shadow: 0 0 0 3px color-mix(in srgb, var(--iris) 22%, transparent); }
      .tx { overflow: hidden; text-overflow: ellipsis; max-width: 11em; }
      .wrap.narrow { padding: 10px 10px 8px; }
      .wrap.narrow .crumb:not(.cur) .tx { max-width: 4.2em; }
      .wrap.narrow .crumb, .wrap.narrow .more { padding: 0 5px; gap: 4px; font-size: 12.5px; }
      .wrap.narrow .inv .cell { padding: 0 5px; gap: 4px; font-size: 12.5px; }
      .wrap.narrow .sep svg { width: 9px; height: 9px; }
      .wrap.narrow.expanded ol { flex-wrap: wrap; row-gap: 4px; }
      .wrap.narrow.expanded li { flex: none; }
      .wrap.narrow .crumb:not(.cur) .dot, .wrap.narrow .inv .cell:not(.cur) .dot { display: none; }
      .wrap.narrow .crumb.cur .tx { max-width: 6.5em; }
      .more { color: var(--muted); letter-spacing: 1px; padding: 0 8px; }
      .more.collapse { letter-spacing: 0; font-size: 12px; color: var(--iris); }
      .inv { position: absolute; inset: 0; z-index: 2; pointer-events: none; overflow: hidden; }
      .inv .cell {
        position: absolute; display: flex; align-items: center; gap: 5px; height: 32px; padding: 0 8px;
        box-sizing: border-box; font-size: 13px; font-weight: 500; line-height: 1; white-space: nowrap;
        color: var(--on);
      }
      .inv .cell.cur { font-weight: 600; }
      .inv .dot { background: var(--iris); box-shadow: 0 0 0 3px color-mix(in srgb, var(--iris) 30%, transparent); }
      .foot { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-top: 10px; min-height: 28px; }
      .readout { flex: none; font-size: 12px; color: var(--muted); white-space: nowrap; }
      .slot { min-width: 0; display: flex; justify-content: flex-end; }
      .readout b { color: var(--fg); font-weight: 600; }
      .forward {
        flex: none; display: inline-flex; align-items: center; gap: 4px; height: 28px; padding: 0 12px;
        max-width: min(240px, 100%); min-width: 0; white-space: nowrap;
        border-radius: 999px; background: var(--chip); border: 1px solid var(--chip-line);
        font-size: 12.5px; font-weight: 550; color: var(--fg);
        transition: border-color .18s ease, transform .18s ease;
      }
      .forward:hover { border-color: var(--iris); }
      .forward:active { transform: scale(.97); }
      .forward .arr { flex: none; color: var(--iris); font-weight: 700; }
      .forward span:first-child { overflow: hidden; text-overflow: ellipsis; }
      .forward.enter { animation: fwd-in .32s cubic-bezier(.2,.9,.25,1.15); }
      @keyframes fwd-in { from { opacity: 0; transform: translateX(-8px) scale(.94); } to { opacity: 1; transform: none; } }
      .hint { flex: none; font-size: 12px; color: var(--muted); }
      @media (prefers-reduced-motion: reduce) {
        .crumb, .more, .forward { transition: none; }
        .forward.enter { animation: none; }
      }
    </style>
    <nav class="wrap" aria-label="面包屑">
      <div class="trail">
        <div class="hl" aria-hidden="true"></div>
        <ol></ol>
        <div class="inv" aria-hidden="true"></div>
      </div>
      <div class="foot">
        <span class="readout" aria-live="polite"></span>
        <span class="slot"></span>
      </div>
    </nav>`;
  const wrap = root.querySelector('.wrap');
  const trail = root.querySelector('.trail');
  const hl = root.querySelector('.hl');
  const list = root.querySelector('ol');
  const inv = root.querySelector('.inv');
  const readout = root.querySelector('.readout');
  const slot = root.querySelector('.slot');
  const reduced = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const chevron = '<span class="sep" aria-hidden="true"><svg viewBox="0 0 12 12" fill="none"><path d="M4.5 2.5 8 6l-3.5 3.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></span>';

  // 可见层级：窄屏且未展开时把中间层折成 …
  const visiblePlan = (upTo) => {
    const all = [];
    for (let i = 0; i <= upTo; i++) all.push(i);
    if (narrow && all.length > 4) {
      if (!expanded) return { shown: [0, 'more', upTo - 1, upTo], hidden: all.slice(1, upTo - 1) };
      return { shown: [0, 'more', ...all.slice(1)], hidden: [] };
    }
    return { shown: all, hidden: [] };
  };

  const crumbBtn = (i) => list.querySelector(`.crumb[data-i="${i}"]`);
  const applyHl = (r) => {
    hlRect = { ...r };
    hl.style.left = r.x + 'px';
    hl.style.top = r.y + 'px';
    hl.style.width = r.w + 'px';
    hl.style.height = r.h + 'px';
    const tw = trail.clientWidth;
    const th = trail.clientHeight;
    inv.style.clipPath = `inset(${r.y}px ${Math.max(0, tw - r.x - r.w)}px ${Math.max(0, th - r.y - r.h)}px ${r.x}px round 999px)`;
  };
  const btnRect = (btn) => ({ x: btn.offsetLeft, y: btn.offsetTop, w: btn.offsetWidth, h: btn.offsetHeight });
  const syncInv = () => {
    if (narrow && expanded) {
      list.querySelectorAll('li').forEach((li) => {
        const sep = li.querySelector('.sep');
        if (sep) sep.style.display = li.offsetTop > 4 ? 'none' : '';
      });
    }
    inv.innerHTML = '';
    list.querySelectorAll('.crumb').forEach((btn) => {
      const i = Number(btn.dataset.i);
      const cell = document.createElement('span');
      cell.className = 'cell' + (i === index ? ' cur' : '');
      cell.style.left = btn.offsetLeft + 'px';
      cell.style.top = btn.offsetTop + 'px';
      cell.style.width = btn.offsetWidth + 'px';
      cell.innerHTML = '<i class="dot"></i><span class="tx"></span>';
      cell.querySelector('.tx').textContent = items[i].label;
      cell.querySelector('.tx').style.maxWidth = getComputedStyle(btn.querySelector('.tx')).maxWidth;
      inv.appendChild(cell);
    });
    if (hlRect) applyHl(hlRect);
  };
  const snapHl = () => {
    const btn = crumbBtn(index);
    if (btn) applyHl(btnRect(btn));
    syncInv();
  };

  const render = (upTo = index) => {
    const focusI = root.activeElement && root.activeElement.dataset ? root.activeElement.dataset.i : undefined;
    const focusMore = root.activeElement && root.activeElement.classList && root.activeElement.classList.contains('more');
    const focusForward = root.activeElement && root.activeElement.classList && root.activeElement.classList.contains('forward');
    const plan = visiblePlan(upTo);
    list.innerHTML = plan.shown.map((entry, pos) => {
      const sep = pos > 0 ? chevron : '';
      if (entry === 'more') {
        return expanded
          ? `<li data-more="1">${sep}<button type="button" class="more collapse" aria-expanded="true" aria-label="收起中间层级" title="收起中间层级">收起</button></li>`
          : `<li data-more="1">${sep}<button type="button" class="more" aria-expanded="false" aria-label="展开中间 ${plan.hidden.length} 层" title="展开中间层级">…</button></li>`;
      }
      const cur = entry === index;
      return `<li data-i="${entry}"${cur ? ' class="cur-li"' : ''}>${sep}<button type="button" class="crumb${cur ? ' cur' : ''}" data-i="${entry}"${cur ? ' aria-current="page"' : ''} title="${items[entry].label.replace(/"/g, '&quot;')}"><i class="dot"></i><span class="tx"></span></button></li>`;
    }).join('');
    list.querySelectorAll('.crumb').forEach((btn) => { btn.querySelector('.tx').textContent = items[Number(btn.dataset.i)].label; });
    wrap.classList.toggle('narrow', narrow);
    wrap.classList.toggle('expanded', expanded);
    readout.innerHTML = `第 <b>${index + 1}</b> / ${items.length} 层`;
    const hasForward = index < items.length - 1;
    if (hasForward) {
      slot.innerHTML = `<button type="button" class="forward${prevForward ? '' : ' enter'}" aria-label="前进到${items[index + 1].label.replace(/"/g, '&quot;')}"><span></span><span class="arr">›</span></button>`;
      slot.querySelector('.forward span').textContent = items[index + 1].label;
      slot.querySelector('.forward').addEventListener('click', () => navigate(index + 1));
    } else {
      slot.innerHTML = '';
    }
    prevForward = hasForward;
    if (focusI !== undefined && focusI !== null && crumbBtn(Number(focusI))) crumbBtn(Number(focusI)).focus({ preventScroll: true });
    else if (focusMore || (focusI !== undefined && focusI !== null)) { const m = list.querySelector('.more'); if (m) m.focus({ preventScroll: true }); }
    if (focusForward) {
      const f = slot.querySelector('.forward');
      if (f) f.focus({ preventScroll: true });
      else if (crumbBtn(index)) crumbBtn(index).focus({ preventScroll: true });
    }
    requestAnimationFrame(syncInv);
  };

  const ease = (t) => 1 - Math.pow(1 - t, 3);
  const glideTo = (btn, done) => {
    const target = btnRect(btn);
    if (reduced() || !hlRect) { applyHl(target); syncInv(); if (done) done(); return; }
    wrap.classList.add('gliding');
    const from = { ...hlRect };
    const dist = Math.abs(target.x - from.x);
    const dur = Math.min(420, 240 + dist * 0.55);
    const my = ++token;
    const t0 = performance.now();
    const frame = (now) => {
      if (my !== token) return;
      const t = Math.min(1, (now - t0) / dur);
      const k = ease(t);
      applyHl({
        x: from.x + (target.x - from.x) * k,
        y: from.y + (target.y - from.y) * k,
        w: from.w + (target.w - from.w) * k,
        h: from.h + (target.h - from.h) * k
      });
      if (t < 1) rafId = requestAnimationFrame(frame);
      else { wrap.classList.remove('gliding'); if (done) done(); }
    };
    rafId = requestAnimationFrame(frame);
  };

  const animateItems = (lis, dir, done, trackI = index) => {
    if (reduced() || !lis.length) { if (done) done(); return; }
    const my = token;
    let pending = lis.length;
    const track = () => {
      if (my !== token || pending <= 0) return;
      syncInv();
      const b = crumbBtn(trackI);
      if (b) applyHl(btnRect(b));
      requestAnimationFrame(track);
    };
    requestAnimationFrame(track);
    lis.forEach((li, order) => {
      li.style.maxWidth = '';
      const natural = li.offsetWidth;
      const from = dir === 'out' ? li.offsetWidth : 0;
      const to = dir === 'out' ? 0 : natural;
      li.style.maxWidth = from + 'px';
      li.style.opacity = dir === 'out' ? '1' : '0';
      li.style.overflow = 'hidden';
      const frames = dir === 'out'
        ? [{ maxWidth: from + 'px', opacity: 1 }, { maxWidth: from + 'px', opacity: 0, offset: 0.4 }, { maxWidth: to + 'px', opacity: 0 }]
        : [{ maxWidth: from + 'px', opacity: 0 }, { opacity: 1, offset: 0.35 }, { maxWidth: to + 'px', opacity: 1 }];
      const anim = li.animate(frames,
        { duration: 300, delay: order * 45, easing: 'cubic-bezier(.25,.8,.3,1)', fill: 'forwards' }
      );
      anim.onfinish = () => {
        if (my !== token) return;
        if (--pending === 0 && done) done();
      };
    });
  };

  function navigate(to) {
    to = Math.min(items.length - 1, Math.max(0, to));
    if (to === index) return;
    token++;
    cancelAnimationFrame(rafId);
    wrap.classList.remove('gliding');
    const goingUp = to < index;
    const shownUpTo = Math.max(...[...list.querySelectorAll('li[data-i]')].map((li) => Number(li.dataset.i)), index);
    index = to;
    if (typeof changed === 'function') changed();
    if (goingUp) {
      // 路径先保持完整，高亮滑到目标上级，再收起更深层级
      render(shownUpTo);
      requestAnimationFrame(() => {
        const btn = crumbBtn(to);
        if (!btn) { render(); snapHl(); return; }
        glideTo(btn, () => {
          const leaving = [...list.querySelectorAll('li[data-i]')]
            .filter((li) => Number(li.dataset.i) > to)
            .sort((a, b) => Number(b.dataset.i) - Number(a.dataset.i));
          animateItems(leaving, 'out', () => { render(); requestAnimationFrame(snapHl); }, to);
        });
      });
    } else {
      // 先展开到目标层级，再让高亮滑过去
      const before = new Set([...list.querySelectorAll('li[data-i]')].map((li) => Number(li.dataset.i)));
      render(to);
      requestAnimationFrame(() => {
        const entering = [...list.querySelectorAll('li[data-i]')]
          .filter((li) => !before.has(Number(li.dataset.i)))
          .sort((a, b) => Number(a.dataset.i) - Number(b.dataset.i));
        entering.forEach((li) => { li.style.maxWidth = '0px'; li.style.opacity = '0'; });
        syncInv();
        animateItems(entering, 'in', () => {
          entering.forEach((li) => { li.style.maxWidth = ''; li.style.opacity = ''; li.style.overflow = ''; });
          render(to);
          requestAnimationFrame(() => {
            const btn = crumbBtn(to);
            if (btn) glideTo(btn, () => syncInv()); else snapHl();
          });
        }, Math.max(0, to - 1));
      });
    }
  }

  const toggleMore = () => {
    const hadFocus = !!(root.activeElement && root.activeElement.closest && root.activeElement.closest('.trail'));
    token++;
    cancelAnimationFrame(rafId);
    if (!expanded) {
      expanded = true;
      const before = new Set([...list.querySelectorAll('li[data-i]')].map((li) => Number(li.dataset.i)));
      render(index);
      requestAnimationFrame(() => {
        const entering = [...list.querySelectorAll('li[data-i]')]
          .filter((li) => !before.has(Number(li.dataset.i)))
          .sort((a, b) => Number(a.dataset.i) - Number(b.dataset.i));
        entering.forEach((li) => { li.style.maxWidth = '0px'; li.style.opacity = '0'; });
        animateItems(entering, 'in', () => {
          entering.forEach((li) => { li.style.maxWidth = ''; li.style.opacity = ''; li.style.overflow = ''; });
          render(index);
          requestAnimationFrame(snapHl);
          const btn = list.querySelector('.more');
          if (btn && hadFocus) btn.focus({ preventScroll: true });
        });
      });
    } else {
      expanded = false;
      render(index);
      requestAnimationFrame(snapHl);
    }
  };

  list.addEventListener('click', (e) => {
    const more = e.target.closest('.more');
    if (more) { toggleMore(); return; }
    const btn = e.target.closest('.crumb');
    if (btn) navigate(Number(btn.dataset.i));
  });
  wrap.addEventListener('keydown', (e) => {
    const btns = [...list.querySelectorAll('button')];
    const at = btns.indexOf(root.activeElement);
    if (e.key === 'Escape' && expanded) { toggleMore(); return; }
    if (at < 0) return;
    let next = null;
    if (e.key === 'ArrowRight') next = btns[Math.min(btns.length - 1, at + 1)];
    else if (e.key === 'ArrowLeft') next = btns[Math.max(0, at - 1)];
    else if (e.key === 'Home') next = btns[0];
    else if (e.key === 'End') next = btns[btns.length - 1];
    if (next) { e.preventDefault(); next.focus({ preventScroll: true }); }
  });

  let firstSize = true;
  let lastW = 0;
  if (typeof ResizeObserver === 'function') {
    new ResizeObserver((entries) => {
      const w = entries[0].contentRect.width;
      if (!firstSize && Math.abs(w - lastW) < 0.5) return;
      lastW = w;
      const nextNarrow = w > 0 && w < 400;
      if (firstSize) {
        firstSize = false;
        narrow = nextNarrow;
        render();
        requestAnimationFrame(snapHl);
        return;
      }
      if (nextNarrow !== narrow) {
        narrow = nextNarrow;
        if (!narrow) expanded = false;
        render();
        requestAnimationFrame(snapHl);
      } else {
        requestAnimationFrame(snapHl);
      }
    }).observe(host);
  }
  render();
  requestAnimationFrame(snapHl);

  return {
    get value() {
      return { items: items.map((it) => ({ id: it.id, label: it.label })), index };
    },
    setTheme(next) {
      host.dataset.theme = next === 'dark' ? 'dark' : 'light';
    }
  };
}
