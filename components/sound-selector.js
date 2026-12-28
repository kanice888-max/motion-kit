// Muse · 01 / v2. The buttons and mask share the original spring and icon timing.
const soundSelector = (() => {
const style = `<style>
.sound-selector {
  --iris-light: #505fe6;
  --iris-dark: #94a4ff;
  font-family: -apple-system,"PingFang SC","Microsoft YaHei","Noto Sans SC",sans-serif;
  box-sizing: border-box;
  container: sound / inline-size;
}
.sound-selector { --track: #1c1d20; --thumb: #f5f5f7; --ink: #e8e8ec; --ink-on: #111114; --iris: var(--iris-dark); --glow: rgba(148,164,255,.55); position: relative; display: flex; padding: 4px; border-radius: 999px; background: var(--track); -webkit-tap-highlight-color: transparent; transition: background .45s ease; }
  [data-theme="light"] .sound-selector { --track: #e3e4e8; --thumb: #ffffff; --ink: #33343b; --ink-on: #111114; --iris: var(--iris-light); --glow: rgba(80,95,230,.28); }
  .sound-selector .thumb { position: absolute; top: 4px; left: 4px; height: calc(100% - 8px); border-radius: 999px; background: var(--thumb); pointer-events: none; will-change: transform; transition: background .45s ease; }
  .sound-selector .thumb::after { content: ""; position: absolute; inset: 0; border-radius: inherit; opacity: var(--sheen, 0); background: linear-gradient(100deg, transparent 8%, var(--glow) 50%, transparent 92%); }
  [data-theme="dark"] .sound-selector .thumb { box-shadow: 0 0 calc(18px * var(--sheen, 0)) var(--glow), inset 0 1px 0 rgba(255,255,255,.9); }
  [data-theme="light"] .sound-selector .thumb { background: linear-gradient(180deg, #ffffff 0%, #fbfbfe 55%, #eef0f7 100%); box-shadow: 0 2px 8px rgba(20,22,40,.14), 0 1px 2px rgba(20,22,40,.10), inset 0 1px 0 #fff; }
  .sound-selector button { position: relative; z-index: 1; flex: 1 1 0; min-width: 0; display: flex; align-items: center; justify-content: center; gap: 8px; height: 48px; padding: 0 4px; border: 0; border-radius: 999px; background: none; cursor: pointer; font: inherit; font-size: 16px; font-weight: 500; letter-spacing: .04em; white-space: nowrap; color: var(--ink); transition: color .45s ease; }
  .sound-selector button:focus-visible { outline: none; box-shadow: inset 0 0 0 2px var(--iris); }
  .sound-selector .ink-clip { position: absolute; left: 4px; right: 4px; top: 4px; height: 48px; display: flex; z-index: 2; pointer-events: none; color: var(--ink-on); clip-path: inset(0 var(--clip-r, 100%) 0 var(--clip-l, 0px)); transition: color .45s ease; }
  .sound-selector .ink-clip .ink-item { flex: 1 1 0; min-width: 0; display: flex; align-items: center; justify-content: center; gap: 8px; font-size: 16px; font-weight: 500; letter-spacing: .04em; white-space: nowrap; }
  .sound-selector button:active .icon, .sound-selector .ink-item.is-pressed .icon { transform: scale(.9); }
  .sound-selector .icon { width: 23px; height: 23px; flex: none; display: block; transition: transform .16s ease; }
  .sound-selector button:not([aria-checked="true"]):hover .icon, .sound-selector .ink-item.is-hover .icon { transform: translateY(-1px); }
  .sound-selector .icon * { fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
  .sound-selector .is-playing .drop { animation: drop-fall .5s ease both; }
  .sound-selector .is-playing .drop.d2 { animation-delay: .07s; }
  .sound-selector .is-playing .drop.d3 { animation-delay: .14s; }
  @keyframes drop-fall { 0% { transform: translateY(-2.5px); opacity: 0; } 45% { opacity: 1; } 100% { transform: translateY(1.5px); opacity: 1; } }
  .sound-selector .is-playing .wave-line { animation: wave-swell .55s ease both; }
  .sound-selector .is-playing .wave-line.w2 { animation-delay: .08s; }
  .sound-selector .is-playing .wave-line.w3 { animation-delay: .16s; }
  @keyframes wave-swell { 0% { transform: translateX(-2.6px); } 55% { transform: translateX(1.6px); } 100% { transform: translateX(0); } }
  .sound-selector .is-playing .wind-line { animation: wind-gust .55s ease both; }
  .sound-selector .is-playing .wind-line.g2 { animation-delay: .08s; }
  .sound-selector .is-playing .wind-line.g3 { animation-delay: .16s; }
  @keyframes wind-gust { 0% { transform: translateX(-3.4px); opacity: .25; } 60% { transform: translateX(1.2px); opacity: 1; } 100% { transform: translateX(0); opacity: 1; } }
  @media (prefers-reduced-motion: reduce) {
    .sound-selector, .sound-selector .thumb, .sound-selector button, .sound-selector .icon, .sound-selector .ink-clip { transition: none; }
    .sound-selector .is-playing .drop, .sound-selector .is-playing .wave-line, .sound-selector .is-playing .wind-line { animation: none; }
  }
/* Compact hosts keep the same 48px target and aligned ink layers. */
@container sound (max-width: 265px) {
  .sound-selector button, .sound-selector .ink-clip .ink-item { font-size: 14px; gap: 5px; }
  .sound-selector .icon { width: 19px; height: 19px; }
}
@container sound (max-width: 218px) {
  .sound-selector button, .sound-selector .ink-clip .ink-item { font-size: 13px; gap: 3px; }
  .sound-selector .icon { width: 16px; height: 16px; }
}
</style>`;
const markup = `<div class="sound-selector" role="radiogroup" aria-label="音源">
  <span class="thumb" aria-hidden="true"></span>
  <button type="button" role="radio" aria-checked="false" tabindex="-1" data-value="rain" data-label="雨声">
    <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 15.5h9.5a4 4 0 0 0 .8-7.9A5.5 5.5 0 0 0 6.6 9 3.8 3.8 0 0 0 7 15.5Z"/><path class="drop d1" d="M8 18.2l-.7 2"/><path class="drop d2" d="M12 18.2l-.7 2"/><path class="drop d3" d="M16 18.2l-.7 2"/></svg><span>雨声</span>
  </button>
  <button type="button" role="radio" aria-checked="true" tabindex="0" data-value="wave" data-label="海浪">
    <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path class="wave-line w1" d="M2.5 7.5c2.4-2.2 4.8-2.2 7.2 0s4.8 2.2 7.2 0 3.2-1.7 4.6-.6"/><path class="wave-line w2" d="M2.5 12.5c2.4-2.2 4.8-2.2 7.2 0s4.8 2.2 7.2 0 3.2-1.7 4.6-.6"/><path class="wave-line w3" d="M2.5 17.5c2.4-2.2 4.8-2.2 7.2 0s4.8 2.2 7.2 0 3.2-1.7 4.6-.6"/></svg><span>海浪</span>
  </button>
  <button type="button" role="radio" aria-checked="false" tabindex="-1" data-value="wind" data-label="微风">
    <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path class="wind-line g1" d="M3 8h9.5a2.6 2.6 0 1 0-2.6-2.6"/><path class="wind-line g2" d="M2 12.5h14.5a2.6 2.6 0 1 1-2.6 2.6"/><path class="wind-line g3" d="M3.5 17h6"/></svg><span>微风</span>
  </button>
  <span class="ink-clip" aria-hidden="true">
    <span class="ink-item" data-ink="rain"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 15.5h9.5a4 4 0 0 0 .8-7.9A5.5 5.5 0 0 0 6.6 9 3.8 3.8 0 0 0 7 15.5Z"/><path class="drop d1" d="M8 18.2l-.7 2"/><path class="drop d2" d="M12 18.2l-.7 2"/><path class="drop d3" d="M16 18.2l-.7 2"/></svg><span>雨声</span></span>
    <span class="ink-item" data-ink="wave"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path class="wave-line w1" d="M2.5 7.5c2.4-2.2 4.8-2.2 7.2 0s4.8 2.2 7.2 0 3.2-1.7 4.6-.6"/><path class="wave-line w2" d="M2.5 12.5c2.4-2.2 4.8-2.2 7.2 0s4.8 2.2 7.2 0 3.2-1.7 4.6-.6"/><path class="wave-line w3" d="M2.5 17.5c2.4-2.2 4.8-2.2 7.2 0s4.8 2.2 7.2 0 3.2-1.7 4.6-.6"/></svg><span>海浪</span></span>
    <span class="ink-item" data-ink="wind"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path class="wind-line g1" d="M3 8h9.5a2.6 2.6 0 1 0-2.6-2.6"/><path class="wind-line g2" d="M2 12.5h14.5a2.6 2.6 0 1 1-2.6 2.6"/><path class="wind-line g3" d="M3.5 17h6"/></svg><span>微风</span></span>
  </span>
</div>`;

function SoundSelector(root, onChange) {
    const thumb = root.querySelector('.thumb');
    const options = [...root.querySelectorAll('[role="radio"]')];
    const inkItems = [...root.querySelectorAll('.ink-item')];
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let index = Math.max(0, options.findIndex(o => o.getAttribute('aria-checked') === 'true'));
    let x = 0, v = 0, target = 0, raf = 0, last = 0;
    const slot = () => (root.clientWidth - 8) / options.length;
    function place() {
      const stretch = Math.min(Math.abs(v) / 2400, 0.16);
      thumb.style.width = slot() + 'px';
      thumb.style.transform = `translateX(${x}px) scaleX(${1 + stretch}) scaleY(${1 - stretch * 0.32})`;
      thumb.style.setProperty('--sheen', Math.min(Math.abs(v) / 900, 1).toFixed(3));
      const w = slot(), inner = root.clientWidth - 8;
      const left = Math.max(0, x - w * stretch / 2);
      const right = Math.min(inner, x + w + w * stretch / 2);
      root.style.setProperty('--clip-l', left + 'px');
      root.style.setProperty('--clip-r', (inner - right) + 'px');
    }
    function frame(now) {
      const dt = Math.min((now - last) / 1000, 0.032); last = now;
      const stiffness = 380, damping = 30;
      v += (-stiffness * (x - target) - damping * v) * dt;
      x += v * dt;
      if (Math.abs(x - target) < 0.08 && Math.abs(v) < 4) { x = target; v = 0; place(); raf = 0; return; }
      place(); raf = requestAnimationFrame(frame);
    }
    function glide() {
      target = index * slot();
      if (reduced.matches) { x = target; v = 0; place(); return; }
      if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
    }
    function select(i, { focus = false, announce = true } = {}) {
      i = (i + options.length) % options.length;
      if (i === index && announce) { if (focus) options[i].focus(); return; }
      index = i;
      options.forEach((o, j) => { o.setAttribute('aria-checked', String(j === i)); o.tabIndex = j === i ? 0 : -1; o.classList.remove('is-playing'); inkItems[j].classList.remove('is-playing'); });
      void options[i].offsetWidth;
      options[i].classList.add('is-playing');
      inkItems[i].classList.add('is-playing');
      if (focus) options[i].focus();
      glide();
      if (announce) {
        root.dispatchEvent(new CustomEvent('change', { bubbles: true, detail: { value: options[i].dataset.value, label: options[i].dataset.label } }));
        if (onChange) onChange(options[i].dataset.value);
      }
    }
    options.forEach((o, i) => {
      o.addEventListener('click', () => select(i));
      o.addEventListener('pointerdown', () => inkItems[i].classList.add('is-pressed'));
      ['pointerup', 'pointerleave', 'pointercancel'].forEach(t => o.addEventListener(t, () => inkItems[i].classList.remove('is-pressed')));
      o.addEventListener('mouseenter', () => { if (i !== index) inkItems[i].classList.add('is-hover'); });
      o.addEventListener('mouseleave', () => inkItems[i].classList.remove('is-hover'));
    });
    root.addEventListener('keydown', e => {
      const map = { ArrowRight: index + 1, ArrowDown: index + 1, ArrowLeft: index - 1, ArrowUp: index - 1, Home: 0, End: options.length - 1 };
      if (!(e.key in map)) return;
      e.preventDefault(); select(map[e.key], { focus: true });
    });
    new ResizeObserver(() => { target = index * slot(); if (!raf) { x = target; place(); } }).observe(root);
    x = target = index * slot(); place();
    return { set: value => select(options.findIndex(o => o.dataset.value === value)), get value() { return options[index].dataset.value; } };
  }
  function usage(value) {
    return `const root = document.querySelector('.sound-selector');
const picker = SoundSelector(root);
picker.set('${value}');
root.addEventListener('change', event => {
  console.log(event.detail.value);
});`;
  }
  return {
    markup, style, register: SoundSelector,
    mount(host, theme, changed) {
      host.dataset.theme = theme;
      host.innerHTML = style + markup;
      const root = host.querySelector('.sound-selector');
      const picker = SoundSelector(root);
      root.addEventListener('change', changed);
      return {
        get value() { return picker.value; },
        setTheme(next) { host.dataset.theme = next; }
      };
    },
    source(value, theme) {
      const initial = markup.replace(/aria-checked="\w+" tabindex="-?\d" data-value="(\w+)"/g,
        (_, key) => `aria-checked="${key === value}" tabindex="${key === value ? 0 : -1}" data-value="${key}"`);
      return `${style}
<div data-theme="${theme}">
${initial}
</div>
<script>
${SoundSelector}
const picker = SoundSelector(document.querySelector('.sound-selector'));
</script>`;
    },
    usage
  };
})();
