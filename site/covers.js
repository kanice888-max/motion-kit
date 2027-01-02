// Self-contained so that the same example can run in a downloaded document.
function mountCovers(host, theme, carousel, rename, changed, initial = {}) {
  const series = [
    { label: '回旋', name: 'Orbit', colors: ['#111642', '#070a21', '#493bbf', '#918bff', '#ccefff'] },
    { label: '落日', name: 'Dusk', colors: ['#742347', '#240e27', '#fc5336', '#ffa643', '#ffead0'] },
    { label: '潮汐', name: 'Tide', colors: ['#08445a', '#031c29', '#148f9f', '#55dbb5', '#d7fff5'] }
  ];

  // Use the same vectors for the preview and download. No user input goes into SVG markup.
  function draw({ colors: [sky, base, deep, mid, light] }, index) {
    const layers = (count, drawLayer) => Array.from({ length: count }, (_, i) => drawLayer(i / (count - 1))).join('');
    const gradient = (id, stops, angle) => `<linearGradient id="${id}" gradientTransform="rotate(${angle} .5 .5)">${stops.map((s, i) =>
      `<stop offset="${i / (stops.length - 1)}" stop-color="${s}"/>`).join('')}</linearGradient>`;
    const defs = gradient('sky', [sky, base], 58) +
      gradient('foil', [deep, mid, light, mid, deep, sky, base], 56) +
      gradient('edge', [light, mid, deep, sky, mid], 112) +
      gradient('sun', [light, mid, deep], 90) +
      '<linearGradient id="shade" x2="0" y2="1"><stop offset=".58" stop-color="' + base +
      '" stop-opacity="0"/><stop offset="1" stop-color="' + base + '" stop-opacity=".9"/></linearGradient>';
    let art;
    if (index === 0) {
      art = layers(66, t => {
        const angle = t * Math.PI * 2;
        const x = 398 + 184 * Math.cos(angle);
        const y = 295 + 138 * Math.sin(angle);
        return `<ellipse cx="${x}" cy="${y}" rx="119" ry="60" transform="rotate(${t * 540 - 25} ${x} ${y})" fill="url(#foil)" stroke="url(#edge)" stroke-width="1.6"/>`;
      });
      art = '<g transform="rotate(-24 400 300)">' + art + '</g>';
    } else if (index === 1) {
      art = '<circle cx="456" cy="252" r="166" fill="url(#sun)"/>' +
        layers(18, t => {
          const y = 328 + 210 * t;
          return `<path d="M-20 ${y - 120} C 170 ${y - 85} 295 ${y + 220 - 240*t} 550 ${y - 15} S 845 ${y - 42} 880 ${y - 100} V660 H-20Z" fill="url(#foil)" stroke="url(#edge)" stroke-width="2"/>`;
        }) + '<rect width="800" height="600" fill="url(#shade)"/>';
    } else {
      art = layers(52, t => {
        const y = 175 + 246 * t;
        return `<path d="M-40 ${y - 100 * Math.sin(t * 5)} C 190 ${y - 370 + t*450} 212 ${y + 480 - t*760} 408 ${y - 40} S 635 ${y - 80 + t*300} 850 ${y - 80}" fill="none" stroke="url(#edge)" stroke-width="4.5" />`;
      });
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1200" viewBox="0 0 800 600">
      <defs>${defs}</defs><rect width="800" height="600" fill="url(#sky)"/>${art}</svg>`;
  }

  const slides = series.map((art, i) => ({
    label: art.label, image: 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(draw(art, i))
  }));
  const box = document.createElement('div');
  host.append(box);
  const root = box.attachShadow({ mode: 'open' });
  root.innerHTML = `
    <style>
      :host{display:block;min-width:0;color:var(--ink);font:inherit}
      .caption{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:22px 0 9px;font-size:13px}
      .caption span{font-size:12px;color:var(--muted);font-variant-numeric:tabular-nums}
      [hidden]{display:none!important}
      a{box-sizing:border-box;display:flex;gap:8px;align-items:center;justify-content:center;margin-top:16px;
        border-radius:13px;background:var(--ink);color:var(--paper);text-decoration:none;
        height:46px;padding:0 18px;font-size:14px;font-weight:600;transition:transform .14s}
      a:active{transform:scale(.985)}
      a:focus-visible{outline:2px solid var(--accent);outline-offset:3px}
      svg{width:17px;flex:none}
      .message{font-size:13px;line-height:1.5;color:var(--muted);overflow-wrap:anywhere}
      .message:not(:empty){margin:8px 0 0}
      @media(prefers-reduced-motion:reduce){a{transition:none}a:active{transform:none}}
    </style>
    <div id="art"></div>
    <div class="caption"><b>文件名</b><span>1600 × 1200 · SVG</span></div>
    <div id="names"></div>
    <div class="message" role="status"></div>
    <a download>
      <svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none" aria-hidden="true">
        <path d="M12 3v12m-5-5 5 5 5-5M3 16v3a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-3"/>
      </svg>下载 SVG
    </a>`;
  const link = root.querySelector('a');
  const message = root.querySelector('.message');
  const gallery = carousel(root.querySelector('#art'), theme, update, {
    title: '几何封面', slides, index: initial.index
  });
  const fields = series.map((art, i) => {
    const node = document.createElement('div');
    root.querySelector('#names').append(node);
    const field = rename(node, theme, update, { text: initial.names?.[i] || art.name, maxLength: 48 });
    return { node, field };
  });

  function filename() {
    const name = fields[gallery.value].field.value.text.replace(/\.svg$/i, '').trim();
    if (!name || /[\\/:*?"<>|\x00-\x1f]|[. ]$/.test(name) || /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\.|$)/i.test(name)) return '';
    return name + '.svg';
  }

  function validate() {
    message.textContent = link.download ? '' : '文件名无效，请检查是否包含斜杠、冒号等特殊字符。';
  }

  function update() {
    const i = gallery.value;
    fields.forEach(({ node }, j) => { node.hidden = i !== j; });
    link.href = slides[i].image;
    link.download = filename();
    link.title = link.download;
    validate();
    changed();
  }

  // The rename control commits on Enter or on its checkmark. Never export an unfinished edit.
  const drafts = new WeakMap();
  root.addEventListener('focusin', event => {
    const input = event.composedPath()[0];
    if (input instanceof HTMLInputElement) drafts.set(fields[gallery.value].node, input);
    else if (drafts.get(fields[gallery.value].node)?.hidden) validate();
  });
  link.onclick = event => {
    const draft = drafts.get(fields[gallery.value].node);
    if (draft && !draft.hidden) {
      event.preventDefault();
      message.textContent = '请先确认或取消改名。';
      draft.focus();
    } else if (!link.download) {
      event.preventDefault();
    }
  };
  update();
  return {
    get value() { return { index: gallery.value, names: fields.map(({ field }) => field.value.text) }; },
    setTheme(next) {
      gallery.setTheme(next);
      for (const { field } of fields) field.setTheme(next);
    }
  };
}

function coverDocument(mounts, theme, state) {
  const settings = JSON.stringify(state).replaceAll('<', '\\u003c');
  return `<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>封面导出 · Motion Kit</title>
<style>
  body { margin:0; min-height:100svh; display:grid; place-items:center; font:15px/1.55 system-ui,sans-serif;
    --ink:#17171b; --paper:#fff; --muted:#656670; --accent:#505fe6; background:var(--paper); color:var(--ink) }
  .dark { --ink:#f7f7f9; --paper:#101013; --muted:#acacb6; --accent:#94a4ff; color-scheme:dark }
  main { width:min(380px,100% - 40px); padding:24px 0 }
</style></head><body class="${theme}"><main></main>
<script>
${mounts.join('\n')}
${mountCovers}
mountCovers(document.querySelector('main'), '${theme}', mkM17, mkD06, () => {}, ${settings});
</script></body></html>`;
}
