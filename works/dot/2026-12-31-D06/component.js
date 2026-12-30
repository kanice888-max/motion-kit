function mkD06(host, theme, changed, initialValue) {
  // @name 原位重命名
  // @keyboard Tab 到标题，Enter 编辑；输入后 Enter 保存，Escape 取消；也可用 Tab 到确认、取消按钮。
  const model = initialValue && typeof initialValue === 'object' ? initialValue : {};
  const limit = Number.isInteger(model.maxLength) ? Math.max(1, Math.min(240, model.maxLength)) : 80;
  const clean = value => String(value ?? '').replace(/[\r\n\t]+/g, ' ').trim().slice(0, limit);
  let committed = clean(typeof initialValue === 'string' ? initialValue : model.text) || clean('设计资源库');
  const reserved = Array.isArray(model.reserved) ? model.reserved.filter(x => typeof x === 'string').map(clean).filter(Boolean) : [];
  const root = document.createElement('div');
  const shadow = root.attachShadow({mode:'open'});
  host.append(root);
  shadow.innerHTML = `
  <style>
    :host{display:block;width:100%;min-width:0;font-family:inherit}
    *,*::before,*::after{box-sizing:border-box}
    .rename{--ink:#191a1e;--muted:#686971;--line:#d9dae0;--field:#f5f5f7;--focus:#505fe6;--edge:#246de3;--edge2:#854be2;--action:#505fe6;--confirm:#fff;--error:#b74919;--hover:#ececf1;--soft:#e9ebff;display:block;width:100%;min-width:0;color:var(--ink);font:15px/1.4 system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}
    .rename[data-theme=dark]{--ink:#f5f5f7;--muted:#aaaab4;--line:#36373f;--field:#23242a;--focus:#94a4ff;--edge:#78ceff;--edge2:#bd9aff;--action:#94a4ff;--confirm:#171922;--error:#ff965c;--hover:#35363e;--soft:#32364e}
    button,input{font:inherit;color:inherit;min-width:0}
    button{cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
    button:focus-visible,input:focus-visible{outline:2px solid var(--focus);outline-offset:2px}
    .bar{display:grid;grid-template-columns:minmax(0,1fr) 86px;align-items:center;gap:8px;min-height:50px;position:relative;border:1px solid var(--line);border-radius:13px;background:var(--field);padding:4px 5px 4px 13px;isolation:isolate;transition:border-color 150ms ease,background-color 150ms ease}
    .bar::after{content:"";position:absolute;left:12px;right:97px;bottom:0;height:2px;border-radius:2px;background:linear-gradient(90deg,var(--edge),var(--edge2));transform:scaleX(0);transform-origin:left center;opacity:0;transition:transform 210ms cubic-bezier(.2,.8,.2,1),opacity 120ms ease;pointer-events:none}
    .bar[data-editing=true]{border-color:var(--focus)}
    .bar[data-editing=true]::after{transform:scaleX(1);opacity:1}
    .bar[data-invalid=true]{border-color:var(--error)}
    .bar[data-invalid=true]::after{background:var(--error)}
    .textslot{min-width:0;position:relative;display:grid;align-items:center;min-height:40px}
    .title,.input{grid-area:1/1;display:block;width:100%;height:40px;padding:0;border:0;background:transparent;text-align:left;letter-spacing:-.015em;font-weight:600;line-height:40px;min-width:0}
    .title{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;border-radius:4px}
    .title:hover{color:var(--focus)}
    .input{border-radius:4px;outline:none;caret-color:var(--focus)}
    .input:focus-visible{outline:none}
    .input::selection{background:var(--soft);color:var(--ink)}
    .actions{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px;align-items:center;min-width:0}
    .icon{width:100%;height:40px;display:grid;place-items:center;border:0;border-radius:9px;background:transparent;color:var(--muted);transition:background-color 140ms ease,color 140ms,transform 140ms;min-width:0}
    .icon:hover{background:var(--hover);color:var(--ink)}.icon:active{transform:scale(.94)}
    .edit{grid-column:2}.save{grid-column:2;background:var(--action);color:var(--confirm)}.save:hover{background:var(--action);color:var(--confirm);filter:brightness(1.06)}
    .save:disabled{background:var(--hover);color:var(--muted);cursor:default;filter:none}.save:disabled:active{transform:none}
    .cancel{grid-column:1;grid-row:1}
    svg{width:18px;height:18px;display:block;fill:none;stroke:currentColor;stroke-width:1.75;stroke-linecap:round;stroke-linejoin:round}
    .save svg{stroke-width:2.2}
    [hidden]{display:none!important}
    .error{margin:7px 0 0 13px;color:var(--error);font-size:12px;overflow-wrap:anywhere}
    .status{position:absolute;left:0;top:0;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
    .bar[data-saved=true] .edit{color:var(--focus)}
    @media(max-width:340px){.bar{padding-left:10px;gap:5px}.bar::after{left:9px;right:94px}}
    @media(prefers-reduced-motion:reduce){*,*::before,*::after{transition:none!important;animation:none!important}}
  </style>
  <div class="rename"><div class="bar" data-editing="false" data-invalid="false" data-saved="false">
    <div class="textslot"><button type="button" class="title" aria-label="编辑名称"></button><input type="text" class="input" aria-label="名称" aria-describedby="error" spellcheck="false" autocomplete="off" hidden></div>
    <div class="actions">
      <button type="button" class="icon edit" aria-label="重命名" title="重命名"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14.5 5.5 4 4M5 19l4.6-1.2L20 7.4a1.4 1.4 0 0 0 0-2L18.6 4a1.4 1.4 0 0 0-2 0L6.2 14.4 5 19Z"/></svg></button>
      <button type="button" class="icon cancel" aria-label="取消修改" title="取消修改" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m7 7 10 10M17 7 7 17"/></svg></button>
      <button type="button" class="icon save" aria-label="保存名称" title="保存名称" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4.5 4.5L19 7"/></svg></button>
    </div>
  </div><p class="error" id="error" hidden></p><span class="status" role="status" aria-live="polite"></span></div>`;
  const q = s => shadow.querySelector(s);
  const widget=q('.rename'), bar=q('.bar'), title=q('.title'), input=q('.input'), edit=q('.edit'), cancel=q('.cancel'), save=q('.save'), error=q('.error'), status=q('.status');
  let editing=false, composing=false, feedback=0;
  input.maxLength=limit;
  function showTitle(){ title.textContent=committed; title.title=committed; title.setAttribute('aria-label','编辑名称：'+committed); }
  function validate(){
    const next=clean(input.value);
    const reason=!next?'名称不能为空':next!==committed&&reserved.includes(next)?'名称已存在':'';
    bar.dataset.invalid=String(Boolean(reason));input.setAttribute('aria-invalid',String(Boolean(reason)));
    error.textContent=reason;error.hidden=!reason;
    save.disabled=Boolean(reason)||composing||next===committed;
    return {next,reason};
  }
  function begin(){
    if(editing)return;
    clearTimeout(feedback);bar.dataset.saved='false';status.textContent='';
    editing=true;composing=false;input.value=committed;showMode();validate();input.focus({preventScroll:true});input.select();
  }
  function showMode(){
    bar.dataset.editing=String(editing);title.hidden=edit.hidden=editing;input.hidden=cancel.hidden=save.hidden=!editing;
  }
  function finish(commit){
    if(!editing||composing&&commit)return;
    const {next,reason}=validate();
    if(commit&&reason){input.focus({preventScroll:true});return;}
    const didChange=commit&&next!==committed;
    if(didChange)committed=next;
    editing=false;composing=false;showMode();showTitle();bar.dataset.invalid='false';error.hidden=true;
    title.focus({preventScroll:true});
    if(didChange){
      bar.dataset.saved='true';status.textContent='名称已保存';clearTimeout(feedback);feedback=setTimeout(()=>bar.dataset.saved='false',480);
      if(typeof changed==='function')changed();
    }else status.textContent=commit?'名称未更改':'已取消修改';
  }
  title.addEventListener('click',begin);edit.addEventListener('click',begin);
  cancel.addEventListener('click',()=>finish(false));save.addEventListener('click',()=>finish(true));
  input.addEventListener('input',validate);
  input.addEventListener('compositionstart',()=>{composing=true;validate()});
  input.addEventListener('compositionend',()=>{composing=false;validate()});
  widget.addEventListener('keydown',e=>{
    if(!editing||e.defaultPrevented||e.isComposing||composing||e.keyCode===229)return;
    if(e.key==='Escape'){e.preventDefault();finish(false)}
    else if(e.key==='Enter'&&e.target===input){e.preventDefault();finish(true)}
  });
  function setTheme(next){const normalized=next==='dark'?'dark':'light';host.dataset.theme=normalized;widget.dataset.theme=normalized;}
  showTitle();showMode();setTheme(theme);
  return {get value(){return {text:committed,maxLength:limit,reserved:reserved.slice()}},setTheme};
}
