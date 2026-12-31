function mkM17(host, theme, changed, initialValue) {
  // @name 逐张查看商品细节
  // @keyboard Tab 聚焦画廊，左右键逐张切换，Home/End 跳首尾，也可拖动或点圆点
  // initialValue 可为序号数字，或 { index, title, slides: [{ label, note, image }] }；image 仅接受宿主传入的 data:image/ 或 blob: 地址，缺省用内置线稿
  // value 为当前序号数字，可直接作为初值恢复
  const init = (initialValue && typeof initialValue === 'object') ? initialValue : {};
  const fallback = [
    { label: '正面', note: '雾面灯罩与细杆' },
    { label: '侧面', note: '可调倾角的灯臂' },
    { label: '细节', note: '旋钮刻度与阻尼' },
    { label: '包装', note: '纸浆托与线材收纳' }
  ];
  const supplied = Array.isArray(init.slides)
    ? init.slides.filter(s => s && typeof s.label === 'string' && s.label.trim())
        .map(s => ({ label: s.label, note: typeof s.note === 'string' ? s.note : '',
          image: (typeof s.image === 'string' && /^(data:image\/|blob:)/.test(s.image)) ? s.image : '' }))
    : [];
  const slides = supplied.length ? supplied.slice(0, 8) : fallback.map(s => ({ ...s, image: '' }));
  const title = (typeof init.title === 'string' && init.title.trim()) ? init.title : '雾面台灯';
  const clampIdx = n => Math.max(0, Math.min(slides.length - 1, n));
  let value = clampIdx(Math.round(
    typeof initialValue === 'number' && isFinite(initialValue) ? initialValue
      : (typeof init.index === 'number' && isFinite(init.index) ? init.index : 0)));
  let pos = value;          // continuous position, in slide units
  let vel = 0;              // slides per second
  let raf = 0, lastT = 0, target = value, animating = false;
  let drag = null;
  const reduced = typeof matchMedia === 'function' &&
    matchMedia('(prefers-reduced-motion: reduce)').matches;

  host.dataset.theme = theme;
  const root = host.shadowRoot || host.attachShadow({ mode: 'open' });
  const esc = s => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // one quiet motif per slide, drawn with strokes so both themes share the scene
  const motifs = [
    '<circle cx="100" cy="62" r="34"/><path d="M100 96v44M72 148h56"/>',
    '<path d="M64 140 118 52"/><circle cx="126" cy="44" r="17"/><path d="M44 148h72"/>',
    '<circle cx="100" cy="84" r="38"/><path d="M100 58v14M78 68l8 10M122 68l-8 10"/><circle cx="100" cy="84" r="5"/>',
    '<rect x="56" y="52" width="88" height="88" rx="10"/><path d="M56 84h88M100 52v32"/>'
  ];
  const tones = ['iris', 'apricot', 'mint', 'iris'];

  root.innerHTML = `
  <style>
    :host { display: block; font: inherit; }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    .wrap {
      --ink: #17181d; --muted: #6b7078; --line: #e6e8ed;
      --iris: #505fe6; --apricot: #e9591c; --mint: #009583;
      --dot: rgba(23,24,29,.18); --btn: #ffffff;
      --shadow: 0 1px 3px rgba(23,24,29,.08), 0 14px 34px rgba(23,24,29,.10);
      width: 100%; max-width: 380px; margin: 0 auto; color: var(--ink);
      font-family: inherit; -webkit-tap-highlight-color: transparent;
    }
    .wrap.dark {
      --ink: #f2f3f7; --muted: #9aa0ae; --line: rgba(255,255,255,.10);
      --iris: #94a4ff; --apricot: #ff965c; --mint: #63d8c2;
      --dot: rgba(255,255,255,.22); --btn: rgba(255,255,255,.06);
      --shadow: 0 14px 34px rgba(0,0,0,.45);
    }
    .wrap.dark .view { background: rgba(255,255,255,.04); }
    .wrap.dark .chip { background: rgba(255,255,255,.10); border: 1px solid rgba(255,255,255,.14); }
    .head { display: flex; align-items: baseline; gap: 12px; margin-bottom: 12px; }
    .title { flex: 1 1 auto; min-width: 72px; font-size: 15px; font-weight: 600;
      white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .count { flex: 0 0 auto; font-size: 13px; color: var(--muted);
      font-variant-numeric: tabular-nums; }
    .count b { color: var(--ink); font-weight: 600; }
    .view { background: #eef0f4; position: relative; border-radius: 20px; overflow: hidden;
      border: 1px solid var(--line); box-shadow: var(--shadow);
      aspect-ratio: 4 / 3; cursor: grab; touch-action: pan-y; outline: none;
      user-select: none; -webkit-user-select: none; }
    .view:focus-visible { box-shadow: 0 0 0 2px var(--iris), var(--shadow); }
    .view.dragging { cursor: grabbing; }
    .track { display: flex; height: 100%; will-change: transform; }
    .slide { flex: 0 0 100%; position: relative; overflow: hidden; }
    .scene { position: absolute; inset: 0; will-change: transform, opacity; }
    .scene svg { position: absolute; inset: 0; width: 100%; height: 100%; }
    .scene img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; display: block; }
    .scene svg * { fill: none; stroke-width: 2.1; stroke-linecap: round; stroke-linejoin: round; }
    .tone-iris .scene { background: linear-gradient(150deg, rgba(80,95,230,.16), rgba(80,95,230,.03) 62%); }
    .tone-apricot .scene { background: linear-gradient(150deg, rgba(233,89,28,.15), rgba(233,89,28,.02) 62%); }
    .tone-mint .scene { background: linear-gradient(150deg, rgba(0,149,131,.15), rgba(0,149,131,.02) 62%); }
    .wrap.dark .tone-iris .scene { background: linear-gradient(150deg, rgba(148,164,255,.22), rgba(148,164,255,.04) 62%); }
    .wrap.dark .tone-apricot .scene { background: linear-gradient(150deg, rgba(255,150,92,.20), rgba(255,150,92,.03) 62%); }
    .wrap.dark .tone-mint .scene { background: linear-gradient(150deg, rgba(99,216,194,.18), rgba(99,216,194,.03) 62%); }
    .scene .halo { stroke: none; }
    .tone-iris .halo { fill: rgba(80,95,230,.08); }
    .tone-apricot .halo { fill: rgba(233,89,28,.07); }
    .tone-mint .halo { fill: rgba(0,149,131,.07); }
    .wrap.dark .tone-iris .halo { fill: rgba(148,164,255,.09); }
    .wrap.dark .tone-apricot .halo { fill: rgba(255,150,92,.08); }
    .wrap.dark .tone-mint .halo { fill: rgba(99,216,194,.08); }
    .tone-iris svg * { stroke: var(--iris); }
    .tone-apricot svg * { stroke: var(--apricot); }
    .tone-mint svg * { stroke: var(--mint); }
    .chip { position: absolute; left: 14px; bottom: 14px; max-width: calc(100% - 28px);
      display: flex; align-items: baseline; gap: 8px; padding: 7px 12px; border-radius: 999px;
      background: rgba(18,19,24,.72); color: #fff; backdrop-filter: blur(6px);
      font-size: 13px; white-space: nowrap; overflow: hidden; }
    .chip b { font-weight: 600; flex: 0 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; }
    .chip span { color: rgba(255,255,255,.68); min-width: 3em; overflow: hidden; text-overflow: ellipsis; }
    .bar { display: flex; align-items: center; gap: 10px; margin-top: 14px; }
    .nav { flex: 0 0 auto; width: 38px; height: 38px; border-radius: 50%;
      border: 1px solid var(--line); background: var(--btn); color: var(--ink);
      display: grid; place-items: center; cursor: pointer; outline: none;
      transition: opacity .18s ease, transform .12s ease; }
    .nav:active { transform: scale(.92); }
    .nav:focus-visible { box-shadow: 0 0 0 2px var(--iris); }
    .nav svg { width: 16px; height: 16px; fill: none; stroke: currentColor;
      stroke-width: 2.2; stroke-linecap: round; stroke-linejoin: round; }
    .nav[aria-disabled="true"] { opacity: .32; cursor: default; }
    .dots { flex: 1 1 auto; display: flex; align-items: center; justify-content: center; gap: 6px; }
    .dot { height: 6px; border: 0; padding: 0; border-radius: 999px; cursor: pointer;
      background: var(--dot); outline: none; position: relative; }
    .dot::after { content: ""; position: absolute; inset: -12px -3px; }
    .dot:focus-visible { box-shadow: 0 0 0 2px var(--iris); }
    .sr { position: absolute; width: 1px; height: 1px; overflow: hidden;
      clip: rect(0 0 0 0); white-space: nowrap; }
    @media (prefers-reduced-motion: reduce) {
      .nav { transition: none; }
    }
  </style>
  <div class="wrap${theme === 'dark' ? ' dark' : ''}">
    <div class="head">
      <div class="title">${esc(title)}</div>
      <div class="count"><b class="cur">${value + 1}</b> / ${slides.length}</div>
    </div>
    <div class="view" tabindex="0" role="region" aria-roledescription="轮播"
      aria-label="${esc(title)}，共 ${slides.length} 张，左右键切换">
      <div class="track">${slides.map((s, i) => `
        <div class="slide tone-${tones[i % tones.length]}" role="group"
          aria-roledescription="幻灯片" aria-label="第 ${i + 1} 张：${esc(s.label)}">
          <div class="scene">${s.image ? `<img src="${esc(s.image)}" alt="${esc(s.label)}" draggable="false">` : `<svg viewBox="0 0 200 160" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><circle class="halo" cx="100" cy="70" r="46"/><g transform="translate(100 66) scale(.82) translate(-100 -82)">${motifs[i % motifs.length]}</g></svg>`}</div>
          <div class="chip"><b>${esc(s.label)}</b>${s.note ? `<span>${esc(s.note)}</span>` : ''}</div>
        </div>`).join('')}
      </div>
    </div>
    <div class="bar">
      <button class="nav prev" type="button" aria-label="上一张">
        <svg viewBox="0 0 16 16"><path d="M10 3 5 8l5 5"/></svg></button>
      <div class="dots">${slides.map((s, i) =>
        `<button class="dot" type="button" aria-label="第 ${i + 1} 张：${esc(s.label)}"></button>`).join('')}
      </div>
      <button class="nav next" type="button" aria-label="下一张">
        <svg viewBox="0 0 16 16"><path d="M6 3l5 5-5 5"/></svg></button>
    </div>
    <div class="sr" role="status" aria-live="polite"></div>
  </div>`;

  const wrap = root.querySelector('.wrap');
  const view = root.querySelector('.view');
  const track = root.querySelector('.track');
  const cur = root.querySelector('.cur');
  const status = root.querySelector('.sr');
  const prevBtn = root.querySelector('.prev');
  const nextBtn = root.querySelector('.next');
  const dotEls = [...root.querySelectorAll('.dot')];
  const slideEls = [...root.querySelectorAll('.slide')];
  const sceneEls = slideEls.map(el => el.querySelector('.scene'));
  const chipEls = slideEls.map(el => el.querySelector('.chip'));
  sceneEls.forEach((el, i) => {
    const img = el.querySelector('img');
    if (img) img.addEventListener('error', () => {
      el.innerHTML = '<svg viewBox="0 0 200 160" preserveAspectRatio="xMidYMid meet" aria-hidden="true">' +
        '<circle class="halo" cx="100" cy="70" r="46"/><g transform="translate(100 66) scale(.82) translate(-100 -82)">' +
        motifs[i % motifs.length] + '</g></svg>';
    });
  });

  function render() {
    track.style.transform = 'translateX(' + (-pos * 100) + '%)';
    slideEls.forEach((el, i) => {
      const d = i - pos, ad = Math.abs(d);
      // gentle parallax: the scene lags the frame, the chip arrives last
      sceneEls[i].style.transform = 'translateX(' + (d * 26) + 'px) scale(' + (1 - Math.min(ad, 1) * 0.04) + ')';
      sceneEls[i].style.opacity = String(1 - Math.min(ad, 1) * 0.35);
      const near = Math.max(0, 1 - ad);
      chipEls[i].style.opacity = String(0.55 + near * 0.45);
      chipEls[i].style.transform = 'translateY(' + ((1 - near) * 8) + 'px)';
    });
    dotEls.forEach((el, i) => {
      const near = Math.max(0, 1 - Math.abs(i - pos));
      el.style.width = (6 + near * 16) + 'px';
      el.style.background = near > 0.02
        ? 'linear-gradient(90deg, var(--iris), var(--iris))' : '';
      el.style.opacity = String(0.55 + near * 0.45);
      el.setAttribute('aria-current', i === value ? 'true' : 'false');
    });
    prevBtn.setAttribute('aria-disabled', String(value <= 0));
    nextBtn.setAttribute('aria-disabled', String(value >= slides.length - 1));
  }

  function announce() {
    cur.textContent = String(value + 1);
    status.textContent = '第 ' + (value + 1) + ' 张，共 ' + slides.length + ' 张：' + slides[value].label;
    slideEls.forEach((el, i) => el.setAttribute('aria-hidden', String(i !== value)));
  }

  function commit(next) {
    next = clampIdx(next);
    target = next;
    if (next !== value) {
      value = next;
      announce();
      if (typeof changed === 'function') changed();
    }
    render();
  }

  function springTo(next, initialVel) {
    commit(next);
    if (reduced) { pos = target; vel = 0; render(); return; }
    if (typeof initialVel === 'number') vel = initialVel;
    if (!animating) {
      animating = true; lastT = performance.now();
      raf = requestAnimationFrame(step);
    }
  }

  function step(now) {
    const dt = Math.min((now - lastT) / 1000, 0.05); lastT = now;
    const stiff = 270, damp = 32;
    vel += ((target - pos) * stiff - vel * damp) * dt;
    pos += vel * dt;
    if (Math.abs(target - pos) < 0.0016 && Math.abs(vel) < 0.02) {
      pos = target; vel = 0; animating = false; render(); return;
    }
    render();
    raf = requestAnimationFrame(step);
  }

  function nudge(dir) {
    // boundary feedback: lean past the end and settle back, value unchanged
    if (reduced) return;
    target = value + dir * 0.07;
    if (!animating) { animating = true; lastT = performance.now(); raf = requestAnimationFrame(step); }
    setTimeout(() => { if (!drag) springTo(value); }, 130);
  }

  function go(dir) {
    const next = value + dir;
    if (next < 0 || next > slides.length - 1) { nudge(dir); return; }
    springTo(next);
  }

  prevBtn.addEventListener('click', () => go(-1));
  nextBtn.addEventListener('click', () => go(1));
  dotEls.forEach((el, i) => el.addEventListener('click', () => springTo(i)));

  view.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
    else if (e.key === 'Home') { e.preventDefault(); springTo(0); }
    else if (e.key === 'End') { e.preventDefault(); springTo(slides.length - 1); }
  });

  view.addEventListener('pointerdown', e => {
    if (e.button !== undefined && e.button !== 0) return;
    cancelAnimationFrame(raf); animating = false; vel = 0;
    drag = { id: e.pointerId, x: e.clientX, startPos: pos, t: performance.now(),
      samples: [{ x: e.clientX, t: performance.now() }] };
    view.setPointerCapture(e.pointerId);
    view.classList.add('dragging');
  });
  view.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    const w = view.clientWidth || 1;
    let next = drag.startPos - (e.clientX - drag.x) / w;
    const max = slides.length - 1;
    if (next < 0) next *= 0.35;                       // rubber band
    if (next > max) next = max + (next - max) * 0.35;
    pos = next;
    drag.samples.push({ x: e.clientX, t: performance.now() });
    if (drag.samples.length > 6) drag.samples.shift();
    render();
  });
  function endDrag(e) {
    if (!drag || e.pointerId !== drag.id) return;
    const w = view.clientWidth || 1;
    const now = performance.now();
    // only motion from the last 100ms counts; a held-still drag has no flick
    const recent = drag.samples.filter(p => now - p.t <= 100);
    let slideVel = 0;
    if (recent.length >= 2) {
      const first = recent[0], last = recent[recent.length - 1];
      const dt = Math.max((last.t - first.t) / 1000, 0.016);
      slideVel = -((last.x - first.x) / dt) / w;
    }
    drag = null;
    view.classList.remove('dragging');
    // project a short way with the flick, then snap to the nearest slide
    const projected = pos + slideVel * 0.14;
    springTo(clampIdx(Math.round(projected)), slideVel);
  }
  function cancelDrag(e) {
    // system interruption (touch cancel, capture lost): restore the
    // committed slide, never select a new one or fire changed
    if (!drag || (e && e.pointerId !== undefined && e.pointerId !== drag.id)) return;
    drag = null;
    view.classList.remove('dragging');
    springTo(value, 0);
  }
  view.addEventListener('pointerup', endDrag);
  view.addEventListener('pointercancel', cancelDrag);
  view.addEventListener('lostpointercapture', cancelDrag);

  announce();
  render();

  return {
    get value() { return value; },
    setTheme(next) {
      host.dataset.theme = next;
      wrap.classList.toggle('dark', next === 'dark');
    }
  };
}
