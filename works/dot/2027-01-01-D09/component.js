function mkD09(host, theme, changed, initialValue) {
  // @name 页码接力
  // @keyboard Tab 浏览按钮，Enter 或空格翻页；方向键、Home、End 在页码组中定位；点击省略号可输入页码，Esc 关闭。
  const model=initialValue&&typeof initialValue==='object'?initialValue:{};
  const integer=(n,d,min,max)=>{const candidate=typeof n==='number'||typeof n==='string'&&n.trim()!==''?Number(n):NaN;return Math.min(max,Math.max(min,Number.isFinite(candidate)?Math.trunc(candidate):d));};
  const total=integer(model.totalPages,24,1,999999);
  let page=integer(model.page,7,1,total);
  const shell=document.createElement('div'), shadow=shell.attachShadow({mode:'open'});
  host.append(shell);
  shadow.innerHTML=`
  <style>
  :host{display:block;width:100%;min-width:0;font-family:inherit}
  *{box-sizing:border-box}
  .pager{container-type:inline-size;--ink:#17181c;--muted:#62646d;--rail:#ededf1;--line:#dadbe2;--paper:#fff;--active:#505FE6;--on:#fff;--start:#246DE3;--end:#854BE2;--soft:#e8eaff;--shade:0 2px 5px #17181c18;display:block;width:100%;max-width:510px;margin:auto;color:var(--ink);font:14px/1.4 system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}
  .pager[data-theme=dark]{--ink:#f5f5f7;--muted:#a5a6af;--rail:#212227;--line:#373941;--paper:#16171a;--active:#94A4FF;--on:#14151b;--start:#78CEFF;--end:#BD9AFF;--soft:#30354a;--shade:0 2px 5px #0004}
  button,input{font:inherit;color:inherit;min-width:0}
  button{border:0;background:none;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
  button:focus-visible,input:focus-visible{outline:2px solid var(--active);outline-offset:2px}
  button:disabled{opacity:.35;cursor:default}
  .meta{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:4px 10px;margin:0 0 11px;padding:0 2px;font-size:12px;color:var(--muted);font-variant-numeric:tabular-nums}
  .meta strong{font-size:16px;letter-spacing:-.03em;color:var(--ink);font-weight:620}
  .jump-open{color:var(--muted);display:flex;align-items:center;gap:5px;padding:5px 0 5px 7px;border-radius:6px;font-size:12px;white-space:nowrap}
  .jump-open:hover{color:var(--active)}
  svg{width:17px;height:17px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round;display:block;flex-shrink:0}
  .jump-open svg{width:12px;height:12px}
  .rail{position:relative;display:flex;align-items:center;gap:2px;padding:3px;background:var(--rail);border:1px solid var(--line);border-radius:12px;isolation:isolate}
  .arrow{width:clamp(28px,10%,42px);height:38px;flex:none;display:grid;place-items:center;border-radius:9px;color:var(--muted)}
  .arrow:not(:disabled):hover,.index:not([aria-current]):hover{background:var(--soft);color:var(--ink)}
  .pages{position:relative;display:flex;flex:1;min-width:0;align-items:center;justify-content:space-evenly}
  .index[hidden]{display:none!important}.index{position:relative;flex:1;min-width:0;height:38px;border-radius:9px;display:grid;place-items:center;padding:0 1px;color:var(--muted);font-size:clamp(10px,2.6vw,13px);font-weight:560;letter-spacing:-.045em;font-variant-numeric:tabular-nums;z-index:1}
  .index[aria-current=page]{color:var(--on);font-weight:680}
  .index.gap{letter-spacing:.04em;font-weight:700}
  .index:active:not(:disabled),.arrow:active:not(:disabled){transform:scale(.94)}
  .ticket{position:absolute;top:0;left:0;height:38px;width:0;background:var(--active);border-radius:9px;box-shadow:var(--shade);pointer-events:none;transition:transform 210ms cubic-bezier(.2,.8,.25,1),width 210ms cubic-bezier(.2,.8,.25,1);overflow:hidden}
  .ticket:after{content:"";position:absolute;inset:0;border-radius:inherit;background:linear-gradient(120deg,var(--start),var(--end));opacity:0;transition:opacity 250ms;box-shadow:inset 0 1px 0 #ffffff44}
  .rail[data-travel=true] .ticket:after{opacity:1}
  .form{display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:6px;align-items:center;margin-top:8px;padding:7px;border:1px solid var(--line);border-radius:11px;background:var(--paper)}
  .form[hidden]{display:none}
  .field{min-width:0;white-space:nowrap;display:flex;align-items:center;gap:5px;padding:0 7px;color:var(--muted);font-size:12px}
  input{width:100%;min-width:0;height:36px;border:1px solid var(--line);background:var(--rail);border-radius:7px;padding:0 7px;font-variant-numeric:tabular-nums;text-align:center}
  .form button{height:36px;padding:0 10px;border-radius:8px;font-size:12px;white-space:nowrap}
  .go{background:var(--active);color:var(--on);font-weight:650}.cancel{color:var(--muted)}
  .error{grid-column:1/-1;font-size:12px;color:var(--ink);margin:0 6px}
  .error[hidden]{display:none}
  .sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
  @media(prefers-reduced-motion:reduce){*,*::before,*::after{transition:none!important;animation:none!important}}
  </style>
  <nav class="pager" aria-label="分页">
    <div class="meta"><span><strong class="current"></strong><span class="total"></span></span><button type="button" class="jump-open" aria-expanded="false">跳至页码<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg></button></div>
    <div class="rail"><button type="button" class="arrow prev" aria-label="上一页"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14 6-6 6 6 6"/></svg></button><div class="pages"><span aria-hidden="true" class="ticket"></span></div><button type="button" class="arrow next" aria-label="下一页"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m10 6 6 6-6 6"/></svg></button></div>
    <form class="form" hidden novalidate><label class="field">页码<input type="text" inputmode="numeric" autocomplete="off" aria-label="跳至页码" aria-describedby="jump-error" maxlength="6"></label><button type="submit" class="go">前往</button><button type="button" class="cancel">取消</button><p id="jump-error" class="error" role="status" hidden></p></form>
    <span class="sr" aria-live="polite" role="status"></span>
  </nav>`;
  const q=s=>shadow.querySelector(s), root=q('.pager'), rail=q('.rail'), pages=q('.pages'), ticket=q('.ticket'), prev=q('.prev'), next=q('.next'), current=q('.current'), totalLabel=q('.total'), trigger=q('.jump-open'), form=q('.form'), input=q('input'), error=q('.error'), status=q('.sr');
  root.dataset.theme=theme==='dark'?'dark':'light'; host.dataset.theme=root.dataset.theme;
  const slots=Array.from({length:Math.min(total,7)},()=>{const b=document.createElement('button');b.type='button';b.className='index';pages.append(b);return b;});
  let timer=0, opener=null;
  function items(){
    const width=root.clientWidth;
    if(total>=10000 && width<430 || width<235){
      if(total<=3)return Array.from({length:total},(_,i)=>i+1);
      const start=Math.max(1,Math.min(total-2,page-1));return [start,start+1,start+2];
    }
    if(width<330 && total>5){
      if(page<=2)return [1,2,3,{min:4,max:total-1},total];
      if(page>=total-1)return [1,{min:2,max:total-3},total-2,total-1,total];
      return [1,{min:2,max:page-1},page,{min:page+1,max:total-1},total];
    }
    if(total<=7)return Array.from({length:total},(_,i)=>i+1);
    if(page<=4)return [1,2,3,4,5,{min:6,max:total-1},total];
    if(page>=total-3)return [1,{min:2,max:total-5},total-4,total-3,total-2,total-1,total];
    return [1,{min:2,max:page-2},page-1,page,page+1,{min:page+2,max:total-1},total];
  }
  function position(){const selected=pages.querySelector('[aria-current=page]');if(!selected)return;ticket.style.width=selected.offsetWidth+'px';ticket.style.transform='translateX('+selected.offsetLeft+'px)';}
  function render(){
    const list=items();
    slots.forEach((b,i)=>{
      let v=list[i];if(v&&typeof v==='object'&&v.min===v.max)v=v.min;b.hidden=v===undefined;b.removeAttribute('aria-current');if(b.hidden)return;
      if(typeof v==='number'){b.className='index';b.textContent=v;b.dataset.page=String(v);delete b.dataset.min;delete b.dataset.max;b.setAttribute('aria-label','第 '+v+' 页');if(v===page)b.setAttribute('aria-current','page');}
      else {b.className='index gap';b.textContent='⋯';delete b.dataset.page;b.dataset.min=v.min;b.dataset.max=v.max;b.setAttribute('aria-label','跳转至第 '+v.min+' 至 '+v.max+' 页');}
    });
    current.textContent=page;totalLabel.textContent=' / '+total+' 页';prev.disabled=page===1;next.disabled=page===total;trigger.disabled=total===1;position();
  }
  function open(source){
    opener=source;form.hidden=false;trigger.setAttribute('aria-expanded','true');input.value=source.dataset.min??String(page);error.hidden=true;input.removeAttribute('aria-invalid');input.focus();input.select();
  }
  function close(returnFocus=true){if(form.hidden)return;form.hidden=true;trigger.setAttribute('aria-expanded','false');error.hidden=true;input.removeAttribute('aria-invalid');if(returnFocus)(opener?.isConnected&&!opener.disabled&&!(opener.dataset.page)?opener:trigger).focus({preventScroll:true});opener=null;}
  function select(n, source){
    const target=integer(n,page,1,total), old=page;
    close(false);
    if(target===old){if(source==='jump')slots.find(b=>!b.hidden&&+b.dataset.page===page)?.focus({preventScroll:true});return;}
    page=target;rail.dataset.travel='true';clearTimeout(timer);timer=setTimeout(()=>rail.dataset.travel='false',250);render();
    if(source==='slot'||source==='jump'||source==='key'||(source===prev&&prev.disabled)||(source===next&&next.disabled))slots.find(b=>!b.hidden&&+b.dataset.page===page)?.focus({preventScroll:true});
    status.textContent='第 '+page+' 页，共 '+total+' 页';if(typeof changed==='function')changed();
  }
  slots.forEach(b=>b.addEventListener('click',()=>b.dataset.page?select(+b.dataset.page,'slot'):open(b)));
  prev.addEventListener('click',()=>select(page-1,prev));next.addEventListener('click',()=>select(page+1,next));trigger.addEventListener('click',()=>form.hidden?open(trigger):close());
  form.addEventListener('submit',e=>{e.preventDefault();const text=input.value.trim(),n=Number(text);if(!/^\d+$/.test(text)||n<1||n>total){error.textContent='请输入 1–'+total+' 之间的整数';error.hidden=false;input.setAttribute('aria-invalid','true');input.focus();return;}select(n,'jump');});
  input.addEventListener('input',()=>{error.hidden=true;input.removeAttribute('aria-invalid')});q('.cancel').addEventListener('click',()=>close());
  root.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&!form.hidden){e.preventDefault();close();return}
    if(!pages.contains(e.target)&&e.target!==prev&&e.target!==next)return;
    const n=e.key==='ArrowRight'?page+1:e.key==='ArrowLeft'?page-1:e.key==='Home'?1:e.key==='End'?total:null;
    if(n!==null){e.preventDefault();select(n,'key')}
  });
  render();const observer=new ResizeObserver(render);observer.observe(root);
  return {get value(){return {page,totalPages:total}},setTheme(next){root.dataset.theme=next==='dark'?'dark':'light';host.dataset.theme=root.dataset.theme;}};
}
