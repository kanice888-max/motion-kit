function mkD16(host, theme, changed, initialValue) {
  // @name 双栏伸缩
  // @keyboard 分隔线获焦后，左右方向键调整比例；Shift 加速；Home / End 到达边界；Enter 恢复等分。
  const clamp = v => Math.min(76, Math.max(24, Math.round(v)));
  const initial = typeof initialValue === 'number' ? initialValue : initialValue?.ratio;
  let ratio = Number.isFinite(initial) ? clamp(initial) : 54;
  const root = host.shadowRoot || host.attachShadow({mode:'open'});
  host.dataset.theme = theme === 'dark' ? 'dark' : 'light';
  root.innerHTML = `<style>
    :host{display:block;min-width:0;max-width:100%}
    *{box-sizing:border-box}
    .split{--ink:#17181d;--mute:#62656f;--base:#ededf1;--pane:#f9f9fb;--surface:#fff;--rule:#d8dae2;--line:#b9bdca;--accent:#505FE6;--light:#246DE3;--sheen:#fff;--track:#e2e4ec;--shadow:0 2px 5px #181c3b19;--ratio:54;max-width:480px;margin:auto;width:100%;font:500 13px/1.35 system-ui,-apple-system,"Segoe UI","Microsoft YaHei",sans-serif;color:var(--ink);container-type:inline-size}
    :host([data-theme="dark"]) .split{--ink:#f2f3f7;--mute:#a5a8b4;--base:#1b1c21;--pane:#22242a;--surface:#2b2d34;--rule:#343740;--line:#4c505e;--accent:#94A4FF;--light:#78CEFF;--sheen:#ffffff1c;--track:#333640;--shadow:0 2px 5px #0005}
    .bar{display:flex;justify-content:space-between;align-items:center;margin:0 1px 12px;gap:8px;font-weight:600}
    .measure{font-variant-numeric:tabular-nums;font-size:12px;font-weight:500;color:var(--mute);white-space:nowrap}
    .layout{height:clamp(122px,38cqi,174px);position:relative;display:grid;grid-template-columns:minmax(0,calc((100% - 12px)*var(--ratio)/100)) 12px minmax(0,1fr);align-items:stretch;padding:5px;background:var(--base);border:1px solid var(--rule);border-radius:15px;overflow:hidden;min-width:0}
    .pane{min-width:0;overflow:hidden;display:flex;flex-direction:column;gap:10px;padding:clamp(7px,3cqi,13px);border-radius:10px;background:var(--pane);border:1px solid var(--rule)}
    .pane-head{display:flex;align-items:center;gap:6px;white-space:nowrap;overflow:hidden;font-size:12px;font-weight:600}
    .pane-head svg{width:14px;height:14px;flex:0 0 auto;stroke:var(--mute)}
    .pane-head span{overflow:hidden;text-overflow:ellipsis;min-width:0}
    slot{display:contents}::slotted(*){min-width:0;max-width:100%;overflow:auto} .lines{min-width:0;display:grid;gap:7px;align-content:start;margin-top:3px}
    .lines i{height:6px;border-radius:10px;background:var(--rule);display:block;width:var(--w);max-width:100%}
    .lines i:first-child{background:var(--line);height:7px}
    .right{display:grid;grid-template-rows:auto minmax(0,1fr);gap:8px}
    .tiles{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;grid-template-rows:minmax(0,1.35fr) minmax(0,1fr);height:100%;min-width:0;overflow:hidden}
    .tile{min-height:0;border-radius:5px;background:var(--rule);position:relative;overflow:hidden}
    .tile:first-child{grid-column:1/-1;background:var(--track);display:grid;place-items:center}
    .tile:first-child::after{content:"";display:block;width:34%;height:30%;border:1px solid var(--line);border-radius:3px}
    .divider{position:relative;cursor:col-resize;touch-action:none;outline:none;min-width:0;z-index:2;margin-inline:-14px;display:grid;place-items:center}
    .divider::before{content:"";position:absolute;inset:4px auto 4px calc(50% - 1px);width:2px;background:var(--line);border-radius:8px;opacity:.7;transition:background .14s,opacity .14s}
    .handle{display:grid;place-items:center;position:relative;width:14px;height:38px;border:1px solid var(--rule);border-radius:9px;background:var(--surface);box-shadow:var(--shadow);transition:height .18s ease,background .14s,border-color .14s,box-shadow .14s;pointer-events:none}
    .handle i{height:15px;width:5px;border-left:1px solid var(--mute);border-right:1px solid var(--mute);border-radius:2px;transition:border-color .14s}
    .divider:focus-visible .handle{outline:2px solid var(--accent);outline-offset:2px}
    .split[data-drag] .handle{height:48px;background:var(--surface);border-color:var(--accent);box-shadow:0 0 0 2px color-mix(in srgb,var(--accent) 14%,transparent),var(--shadow)}
    :host([data-theme="dark"]) .split[data-drag] .handle{box-shadow:0 0 10px color-mix(in srgb,var(--light) 55%,transparent)}
    .split[data-drag] .handle i{border-color:var(--accent)}
    .split[data-drag] .divider::before{background:var(--accent);opacity:1}
    .split[data-edge] .handle{height:36px}
    .foot{margin:9px 1px 0;display:flex;align-items:center;justify-content:space-between;gap:8px;color:var(--mute);font-size:11px}
    .foot span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .reset{border:0;background:transparent;padding:6px 8px;margin:-6px -8px -6px 0;min-height:30px;color:var(--ink);font:inherit;cursor:pointer;border-radius:7px;white-space:nowrap}
    .reset:hover{background:var(--base)}.reset:focus-visible{outline:2px solid var(--accent);outline-offset:1px}
    .reset:active{transform:scale(.96)} .reset:disabled{color:var(--mute);opacity:.65;cursor:default;transform:none}
    .sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
    @container(max-width:310px){.pane-head svg{display:none}.pane{padding:7px;gap:7px}.lines{gap:6px}.tiles{gap:4px}.pane-head{font-size:11px}}
    @media(prefers-reduced-motion:reduce){.handle,.divider::before,.handle i,.reset{transition:none}}
  </style>
  <div class="split">
    <div class="bar"><span>面板比例</span><span class="measure"></span></div>
    <div class="layout">
      <section class="pane left" aria-label="编辑面板">
        <div class="pane-head"><svg viewBox="0 0 16 16" fill="none" stroke-width="1.4" aria-hidden="true"><path d="M3.5 2.5h7l2 2v9h-9zM6 7h4M6 10h4" stroke-linecap="round" stroke-linejoin="round"/></svg><span>编辑</span></div>
        <slot name="editor"><div class="lines" aria-hidden="true"><i style="--w:60%"></i><i style="--w:93%"></i><i style="--w:82%"></i><i style="--w:90%"></i><i style="--w:52%"></i></div></slot>
      </section>
      <div class="divider" tabindex="0" role="separator" aria-label="调整编辑与预览面板比例" aria-orientation="vertical" aria-valuemin="24" aria-valuemax="76"><span class="handle"><i></i></span></div>
      <section class="pane right" aria-label="预览面板">
        <div class="pane-head"><svg viewBox="0 0 16 16" fill="none" stroke-width="1.4" aria-hidden="true"><rect x="2.5" y="3.5" width="11" height="9" rx="1.5"/><path d="M3.5 10 6.5 7l2 2 2-3 2 3" stroke-linecap="round" stroke-linejoin="round"/></svg><span>预览</span></div>
        <slot name="preview"><div class="tiles" aria-hidden="true"><i class="tile"></i><i class="tile"></i><i class="tile"></i></div></slot>
      </section>
    </div>
    <div class="foot"><span class="hint">拖动分隔线调整宽度</span><button class="reset" type="button">恢复等分</button></div>
  </div>`;
  const box = root.querySelector('.split'), layout = root.querySelector('.layout');
  const divider = root.querySelector('.divider'), measure = root.querySelector('.measure'), reset = root.querySelector('.reset');
  const hint = root.querySelector('.hint');
  let drag = null;
  function render() {
    box.style.setProperty('--ratio', String(ratio));
    measure.textContent = ratio + '% / ' + (100-ratio) + '%';
    divider.setAttribute('aria-valuenow', String(ratio));
    divider.setAttribute('aria-valuetext', '编辑 ' + ratio + '%，预览 ' + (100-ratio) + '%');
    reset.disabled = ratio === 50;
    box.toggleAttribute('data-edge', ratio===24 || ratio===76);
    hint.textContent = ratio === 24 || ratio === 76 ? '已到达最小面板宽度' : '拖动分隔线调整宽度';
  }
  function set(v) { const next=clamp(v); if(next===ratio)return; ratio=next;render(); if(typeof changed==='function') changed(); }
  function stop(id) {
    if(!drag || (id!=null && drag.id!==id))return;
    const pointer=drag.id;drag=null;box.removeAttribute('data-drag');
    if(divider.hasPointerCapture(pointer)) divider.releasePointerCapture(pointer);
  }
  divider.addEventListener('pointerdown', e=>{
    if(drag || !e.isPrimary || e.button!==0)return;
    e.preventDefault();divider.focus({preventScroll:true});
    drag={id:e.pointerId,x:e.clientX,ratio};
    box.setAttribute('data-drag','');divider.setPointerCapture(e.pointerId);
  });
  divider.addEventListener('pointermove',e=>{
    if(!drag || e.pointerId!==drag.id)return;
    const w=layout.clientWidth-10-12;
    if(w>0)set(drag.ratio+(e.clientX-drag.x)*100/w);
  });
  divider.addEventListener('pointerup',e=>stop(e.pointerId));
  divider.addEventListener('pointercancel',e=>stop(e.pointerId));
  divider.addEventListener('lostpointercapture',e=>stop(e.pointerId));
  divider.addEventListener('blur',()=>stop());
  divider.addEventListener('keydown',e=>{
    const step=e.shiftKey?10:2;
    const next={ArrowLeft:ratio-step,ArrowRight:ratio+step,Home:24,End:76,Enter:50}[e.key];
    if(next===undefined)return;e.preventDefault();stop();set(next);
  });
  divider.addEventListener('dblclick',()=>{stop();set(50)});
  reset.addEventListener('click',()=>{stop();set(50);divider.focus({preventScroll:true})});
  render();
  return {get value(){return {ratio}},setTheme(next){host.dataset.theme=next==='dark'?'dark':'light'}};
}
