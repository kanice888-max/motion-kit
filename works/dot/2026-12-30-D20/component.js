function mkD20(host, theme, changed, initialValue) {
  // @name 区间拾码
  // @keyboard 行号：↑↓定位，Shift + ↑↓连续选行，Home/End 到首尾；Tab 至复制按钮，Enter 或空格复制。
  const example = "const motion = {\n  duration: 280,\n  easing: [0.2, 0, 0, 1],\n  distance: 16,\n  stagger: 36,\n  reducedMotion: 'instant',\n};\n\nexport default motion;";
  const data = initialValue && typeof initialValue === 'object' ? initialValue : {};
  const source = typeof data.source === 'string' ? data.source : example;
  const filename = typeof data.filename === 'string' && data.filename.trim() ? data.filename : 'motion.config.js';
  const lines = source.split(/\r\n|\r|\n/);
  const cuts = [0];
  for (const br of source.matchAll(/\r\n|\r|\n/g)) cuts.push(br.index + br[0].length);
  const limit = n => Math.max(1, Math.min(lines.length, Math.round(Number(n) || 1)));
  let anchor = limit(data.anchor ?? (source === example ? 2 : 1));
  let focus = limit(data.focus ?? (source === example ? 4 : anchor));
  let active = null, statusToken = 0, raf = 0, statusTimer = 0;
  const root = document.createElement('div');
  const shadow = root.attachShadow({mode:'open'});
  host.append(root);
  shadow.innerHTML = `
  <style>
  :host {display:block;min-width:0;width:100%;font-family:inherit}
  *,*::before,*::after{box-sizing:border-box}
  .box{--ink:#17181c;--muted:#62636d;--surface:#f7f7f9;--head:#fff;--border:#dedfe6;--track:#e1e2e8;--accent:#505FE6;--mark:#eaebff;--number:#53566c;--focus:#505FE6;--code:#17181c;--kw:#505FE6;--string:#087d70;--num:#b94a1c;--button:#17181c;--buttonText:#fff;--row:30px;color:var(--ink);background:var(--surface);border:1px solid var(--border);border-radius:16px;overflow:hidden;min-width:0;font:13px/1.45 system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}
  .box[data-theme=dark]{--ink:#f5f5f7;--muted:#a9aab6;--surface:#17181d;--head:#202126;--border:#34353c;--track:#303139;--accent:#94A4FF;--mark:#292d47;--number:#a4a6b8;--focus:#94A4FF;--code:#e9e9ef;--kw:#94A4FF;--string:#63D8C2;--num:#FF965C;--button:#f4f4f6;--buttonText:#16171b}
  .top{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 13px;background:var(--head);border-bottom:1px solid var(--border);min-width:0}
  .file{display:flex;align-items:center;gap:8px;min-width:0;font-weight:600;white-space:nowrap}.file svg{flex:0 0 auto;color:var(--muted)}.file span{min-width:0;overflow:hidden;text-overflow:ellipsis}
  button{font:inherit;color:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent}
  button:focus-visible{outline:2px solid var(--focus);outline-offset:-3px}
  .copy{display:flex;align-items:center;justify-content:center;gap:6px;background:var(--button);color:var(--buttonText);border:none;min-height:36px;min-width:102px;max-width:145px;border-radius:10px;padding:0 11px;font-weight:600;white-space:nowrap;flex:0 0 auto;transition:transform 140ms ease,box-shadow 140ms ease}
  .copy:active{transform:scale(.96)}
  .copy svg{flex:none}.copy .check{display:none}.copy[data-result=ok] .check{display:block}.copy[data-result=ok] .copyicon{display:none}.copy[data-result=ok]{background:var(--accent);color:var(--head)}
  .scroll{overflow:auto;max-height:310px;position:relative;scrollbar-width:thin;scrollbar-color:var(--track) transparent;overscroll-behavior:contain}
  .code{min-width:100%;width:max-content;position:relative;padding:9px 0;isolation:isolate}
  .row{display:grid;grid-template-columns:48px minmax(0,1fr);height:var(--row);align-items:center;position:relative;min-width:100%}
  .row[aria-selected=true]{background:var(--mark)}
  .gutter{border:0;background:var(--surface);position:sticky;left:0;z-index:2;height:100%;width:48px;display:grid;place-items:center;color:var(--number);padding:0 4px 0 8px;font:12px/1 ui-monospace,SFMono-Regular,Consolas,monospace;font-variant-numeric:tabular-nums;touch-action:none;user-select:none}
  .row[aria-selected=true] .gutter{background:var(--mark);color:var(--accent);font-weight:700}
  .row[aria-selected=true] .gutter::before{content:"";position:absolute;left:3px;top:0;bottom:0;width:2px;background:var(--accent)}
  .row.first .gutter::before{top:3px;border-radius:2px 2px 0 0}.row.last .gutter::before{bottom:3px;border-radius:0 0 2px 2px}
  .row.first.last .gutter::before{border-radius:2px}
  .gutter:hover{color:var(--accent)}
  .row .gutter::after{content:"";position:absolute;left:0;top:0;height:100%;width:8px;pointer-events:none;background:radial-gradient(ellipse at center,var(--accent),transparent 70%);opacity:0;transform:scaleY(.45);transition:opacity 140ms ease,transform 140ms ease}
  .code[data-dragging=true] .row.endpoint .gutter::after{opacity:.57;transform:scaleY(1)}
  .box[data-theme=dark] .code[data-dragging=true] .row.endpoint .gutter::after{opacity:.84;filter:blur(1px)}
  .code[data-dragging=true] .row.endpoint .gutter{font-weight:800}
  .codeText{padding:0 20px 0 7px;font:13px/30px ui-monospace,SFMono-Regular,Consolas,"Liberation Mono",monospace;white-space:pre;tab-size:2;color:var(--code);user-select:text}
  .kw{color:var(--kw)}.str{color:var(--string)}.num{color:var(--num)}.range{color:var(--accent);font-weight:650;font-variant-numeric:tabular-nums;white-space:nowrap}
  .foot{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;border-top:1px solid var(--border);padding:10px 13px;background:var(--head);color:var(--muted);font-size:11px;min-height:39px}
  .hint{min-width:0}.manual{display:none;padding:12px;border-top:1px solid var(--border);background:var(--head)}.manual[data-open=true]{display:block}
  .manual label{display:block;color:var(--muted);font-size:12px;margin-bottom:6px}.manual textarea{width:100%;resize:vertical;min-height:64px;max-height:150px;background:var(--surface);color:var(--ink);border:1px solid var(--border);border-radius:8px;padding:8px;font:12px/1.4 ui-monospace,monospace}
  @media(prefers-reduced-motion:reduce){*,*::before,*::after{transition:none!important;animation:none!important}}
  </style>
  <section class="box" aria-label="代码片段">
    <div class="top">
      <div class="file"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2H7a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7zM14 2v5h5M10 11l-2 2 2 2m4-4 2 2-2 2"/></svg><span></span></div>
      <button class="copy" type="button"><svg class="copyicon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></svg><svg class="check" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12 4 4L19 6"/></svg><span></span></button>
    </div>
    <div class="scroll"><div class="code" role="grid" aria-label="通过行号选择代码" aria-multiselectable="true"></div></div>
    <div class="foot"><span class="range" aria-live="polite"></span><span class="hint">拖动行号，选择代码区间</span></div>
    <div class="manual"><label>无法自动复制，请按 Ctrl/Cmd+C</label><textarea readonly aria-label="待复制代码"></textarea></div>
  </section>`;
  const box=shadow.querySelector('.box'), scroller=shadow.querySelector('.scroll'), code=shadow.querySelector('.code');
  const copy=shadow.querySelector('.copy'), copyText=copy.querySelector('span'), rangeLabel=shadow.querySelector('.range');
  const manual=shadow.querySelector('.manual'), textarea=manual.querySelector('textarea'), title=shadow.querySelector('.file span');
  let rows=[], buttons=[];
  const selected = () => [Math.min(anchor,focus),Math.max(anchor,focus)];
  const selectionText = () => {
    const [a,b]=selected();
    return source.slice(cuts[a-1],cuts[b-1]+lines[b-1].length);
  };
  title.textContent=filename;title.title=filename;
  const syntax = /\.(?:js|mjs|ts|tsx|jsx|json)$/i.test(filename);
  function paintLine(span,line){
    if(!syntax){span.textContent=line;return;}
    const tokens=/'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|\b(?:const|let|var|export|default|return|function|import|from|true|false|null)\b|\b\d+(?:\.\d+)?\b/g;
    let last=0;
    for(const m of line.matchAll(tokens)){
      span.append(document.createTextNode(line.slice(last,m.index)));
      const token=document.createElement('span');
      token.className=/^['"]/.test(m[0])?'str':/^\d/.test(m[0])?'num':'kw';token.textContent=m[0];span.append(token);
      last=m.index+m[0].length;
    }
    span.append(document.createTextNode(line.slice(last)));
  }
  function resetCopy(){
    statusToken++;clearTimeout(statusTimer);copy.dataset.result='';manual.dataset.open='false';
  }
  function render(notify=false){
    const [a,b]=selected(),count=b-a+1;
    rows.forEach((row,i)=>{
      const n=i+1, included=n>=a&&n<=b;
      row.setAttribute('aria-selected',String(included));row.classList.toggle('first',n===a);row.classList.toggle('last',n===b);row.classList.toggle('endpoint',n===focus);
      buttons[i].tabIndex=n===focus?0:-1;
    });
    rangeLabel.textContent=a===b?'第 '+a+' 行':'第 '+a+'–'+b+' 行 · '+count+' 行';
    copyText.textContent='复制 '+count+' 行';
    if(notify)changed?.();
  }
  function setRange(a,b,shouldFocus=false){
    a=limit(a);b=limit(b);
    if(a!==anchor||b!==focus){anchor=a;focus=b;resetCopy();render(true);}
    if(shouldFocus){buttons[focus-1].focus({preventScroll:true});buttons[focus-1].scrollIntoView({block:'nearest',inline:'nearest'});}
  }
  function lineAt(y){
    const bounds=code.getBoundingClientRect();
    return limit(Math.floor((y-bounds.top-9)/rows[0].getBoundingClientRect().height)+1);
  }
  function scrollDrag(){
    if(!active)return;
    const r=scroller.getBoundingClientRect();
    const v=active.y<r.top+12?-Math.min(13,Math.max(3,(r.top+12-active.y)/3)):active.y>r.bottom-12?Math.min(13,Math.max(3,(active.y-r.bottom+12)/3)):0;
    if(v){scroller.scrollTop+=v;setRange(active.anchor,lineAt(active.y));}
    raf=requestAnimationFrame(scrollDrag);
  }
  function stop(e){
    if(!active||e&&e.pointerId!==active.id)return;
    const g=active.target, id=active.id;active=null;code.dataset.dragging='false';cancelAnimationFrame(raf);
    if(g.hasPointerCapture(id))g.releasePointerCapture(id);
  }
  lines.forEach((line,i)=>{
    const n=i+1,row=document.createElement('div');row.className='row';row.setAttribute('role','row');
    const gutter=document.createElement('button');gutter.className='gutter';gutter.type='button';gutter.textContent=String(n).padStart(2,'0');gutter.setAttribute('aria-label','第 '+n+' 行');
    const cell=document.createElement('span');cell.className='codeText';cell.setAttribute('role','gridcell');paintLine(cell,line);
    const header=document.createElement('div');header.setAttribute('role','rowheader');header.style.display='contents';header.append(gutter);
    // The sticky control must remain a direct grid item through display:contents.
    row.append(header,cell);code.append(row);rows.push(row);buttons.push(gutter);
    gutter.addEventListener('pointerdown',e=>{
      if(e.button!==0||active)return;
      e.preventDefault();resetCopy();render();
      const start=e.shiftKey?anchor:n;
      setRange(start,n);gutter.focus({preventScroll:true});
      active={id:e.pointerId,target:gutter,anchor:start,y:e.clientY};code.dataset.dragging='true';gutter.setPointerCapture(e.pointerId);
      raf=requestAnimationFrame(scrollDrag);
    });
    gutter.addEventListener('pointermove',e=>{if(active?.id===e.pointerId){active.y=e.clientY;setRange(active.anchor,lineAt(e.clientY));}});
    gutter.addEventListener('pointerup',e=>{if(active?.id===e.pointerId){setRange(active.anchor,lineAt(e.clientY));stop(e);buttons[focus-1].focus({preventScroll:true});}});
    gutter.addEventListener('pointercancel',stop);gutter.addEventListener('lostpointercapture',stop);
    gutter.addEventListener('blur',()=>{if(active?.target===gutter)stop();});
    gutter.addEventListener('click',e=>{if(e.detail===0)setRange(e.shiftKey?anchor:n,n,true);});
    gutter.addEventListener('keydown',e=>{
      let pos=n;
      if(e.key==='ArrowDown')pos++;
      else if(e.key==='ArrowUp')pos--;
      else if(e.key==='Home')pos=1;
      else if(e.key==='End')pos=lines.length;
      else return;
      e.preventDefault();setRange(e.shiftKey?anchor:pos,pos,true);
    });
  });
  function showManual(text,token){
    if(token!==statusToken)return;
    manual.dataset.open='true';textarea.value=text;
    if(shadow.activeElement===copy){textarea.focus({preventScroll:true});textarea.select();}
    copy.dataset.result='';copyText.textContent='手动复制';
  }
  copy.addEventListener('click',async()=>{
    const text=selectionText(),token=++statusToken;
    clearTimeout(statusTimer);manual.dataset.open='false';
    try{
      if(!navigator.clipboard?.writeText)throw Error('clipboard unavailable');
      await navigator.clipboard.writeText(text);
    }catch{
      if(token!==statusToken)return;
      if(shadow.activeElement!==copy){showManual(text,token);return;}
      manual.dataset.open='true';textarea.value=text;textarea.focus({preventScroll:true});textarea.select();
      let success=false;
      try{success=document.execCommand('copy');}catch{}
      if(!success){showManual(text,token);return;}
      manual.dataset.open='false';copy.focus({preventScroll:true});
    }
    if(token!==statusToken)return;
    copy.dataset.result='ok';copyText.textContent='已复制';
    statusTimer=setTimeout(()=>{if(token===statusToken){copy.dataset.result='';render();}},1500);
  });
  function setTheme(next){host.dataset.theme=next;box.dataset.theme=next==='dark'?'dark':'light';}
  setTheme(theme);render();
  return {get value(){return {filename,source,anchor,focus};},setTheme};
}
