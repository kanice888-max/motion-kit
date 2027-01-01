function mkD05(host, theme, changed, initialValue) {
  // @name 负责人快搜
  // @keyboard Tab 到负责人按钮，Enter/空格打开；输入姓名、部门或别名，上下键移动，Enter 确认，Esc 取消。
  // initialValue = { selectedId: string|null, members: [{id,name,detail?,aliases?}] }; value returns the same JSON shape.
  const defaults = [
    {id:'a01',name:'林予安',detail:'产品设计 · Design',aliases:['lin yuan','lya']},
    {id:'a02',name:'陈小满',detail:'产品设计 · Design',aliases:['chen xiaoman','cxm']},
    {id:'a03',name:'周未央',detail:'前端开发 · Engineering',aliases:['zhou weiyang','zwy']},
    {id:'a04',name:'梁以宁',detail:'后端开发 · Engineering',aliases:['liang yining','lyn']},
    {id:'a05',name:'沈夏',detail:'项目管理 · Product',aliases:['shen xia','sx']},
    {id:'a06',name:'许知秋',detail:'用户研究 · Research',aliases:['xu zhiqiu','xzq']},
    {id:'a07',name:'叶青',detail:'视觉设计 · Design',aliases:['ye qing','yq']},
    {id:'a08',name:'顾明',detail:'数据分析 · Data',aliases:['gu ming','gm']},
    {id:'a09',name:'赵云舟',detail:'前端开发 · Engineering',aliases:['zhao yunzhou','zyz']},
    {id:'a10',name:'韩知远',detail:'产品经理 · Product',aliases:['han zhiyuan','hzy']},
    {id:'a11',name:'乔屿',detail:'质量保障 · QA',aliases:['qiao yu','qy']},
    {id:'a12',name:'温晴',detail:'运营 · Operations',aliases:['wen qing','wq']}
  ];
  const config=initialValue && typeof initialValue==='object' && !Array.isArray(initialValue)?initialValue:{};
  const ids=new Set();
  const members=(Array.isArray(config.members)?config.members:defaults).flatMap(m=>{
    if(!m || typeof m.id!=='string' || !m.id || typeof m.name!=='string' || !m.name.trim() || ids.has(m.id))return [];
    ids.add(m.id);
    return [{id:m.id,name:m.name,detail:typeof m.detail==='string'?m.detail:'',aliases:Array.isArray(m.aliases)?m.aliases.filter(a=>typeof a==='string'):[]}];
  });
  let selectedId=Object.prototype.hasOwnProperty.call(config,'selectedId')?(ids.has(config.selectedId)?config.selectedId:null):(members[0]?.id??null);
  let open=false, filtered=[], active=-1, composing=false;
  const shell=document.createElement('div'), shadow=shell.attachShadow({mode:'open'});host.append(shell);
  shadow.innerHTML=`
  <style>
    :host{display:block;min-width:0;width:100%;font-family:inherit}
    *{box-sizing:border-box}
    .wrap{--ink:#17181d;--muted:#666975;--line:#dedfe5;--paper:#fff;--rail:#f1f2f5;--iris:#505FE6;--soft:#e9ebff;--on:#fff;--shine:#246DE3;--glint:#854BE2;--shade:0 8px 28px #17181d0d;container-type:inline-size;max-width:420px;margin:auto;width:100%;font:14px/1.4 system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;color:var(--ink)}
    .wrap[data-theme=dark]{--ink:#f4f4f6;--muted:#a9aab4;--line:#36383e;--paper:#1b1c21;--rail:#26272d;--iris:#94A4FF;--soft:#303650;--on:#17181d;--shine:#78CEFF;--glint:#BD9AFF;--shade:0 8px 28px #0004}
    button,input{color:inherit;font:inherit;min-width:0}
    button{border:0;cursor:pointer;background:none;padding:0;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
    button:focus-visible,input:focus-visible{outline:2px solid var(--iris);outline-offset:2px}
    .label{display:block;color:var(--muted);font-weight:550;font-size:12px;margin:0 2px 7px}
    .trigger{width:100%;display:flex;align-items:center;gap:10px;padding:10px 12px;text-align:left;background:var(--paper);border:1px solid var(--line);border-radius:13px;min-height:56px;box-shadow:0 2px 5px #00000008;transition:border-color 150ms,box-shadow 150ms}
    .trigger:hover,.trigger[aria-expanded=true]{border-color:var(--iris)}
    .avatar{display:grid;place-items:center;flex:none;width:32px;height:32px;border-radius:10px;background:var(--rail);border:1px solid var(--line);font-size:13px;font-weight:650;line-height:1;color:var(--muted)}
    .who{flex:1;min-width:0;display:grid;gap:1px}
    .name,.detail{display:block;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
    .name{font-size:14px;font-weight:620;letter-spacing:-.015em}.detail{font-size:11px;color:var(--muted)}
    svg{display:block;flex:none;width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
    .chev{color:var(--muted);transition:transform 180ms cubic-bezier(.2,.85,.25,1)}.trigger[aria-expanded=true] .chev{transform:rotate(180deg)}
    .panel{display:grid;grid-template-rows:0fr;opacity:0;visibility:hidden;transform:translateY(-4px);transition:grid-template-rows 220ms cubic-bezier(.2,.8,.25,1),opacity 160ms,transform 200ms,visibility 0s 220ms}
    .panel[data-open=true]{grid-template-rows:1fr;opacity:1;visibility:visible;transform:translateY(0);transition-delay:0s}
    .clip{overflow:hidden;min-height:0}
    .box{margin:6px 0 0;padding:8px;background:var(--paper);border:1px solid var(--line);border-radius:14px;box-shadow:var(--shade)}
    .search{display:flex;align-items:center;gap:8px;border-radius:9px;background:var(--rail);padding:0 10px;min-height:42px;position:relative;color:var(--muted)}
    .search:focus-within{box-shadow:inset 0 0 0 1px var(--iris)}
    .search svg{width:16px;height:16px}
    input{flex:1;width:0;height:42px;border:0;background:none;outline:none!important;color:var(--ink)}
    input::placeholder{color:var(--muted)}
    .clear{width:30px;height:34px;display:grid;place-items:center;color:var(--muted);border-radius:6px;flex:none}
    .clear[hidden]{display:none}
    .count{display:flex;align-items:center;justify-content:space-between;padding:9px 6px 5px;color:var(--muted);font-size:11px;gap:4px}
    .list{max-height:218px;overflow:auto;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:var(--line) transparent;touch-action:pan-y;padding:2px;outline:none}
    .option{position:relative;width:100%;min-height:46px;display:flex;align-items:center;text-align:left;gap:9px;padding:5px 8px;border-radius:9px;isolation:isolate;cursor:pointer;touch-action:pan-y}
    .option+.option{margin-top:2px}
    .option .avatar{width:30px;height:30px;border-radius:9px;font-size:12px}
    .option .name{font-size:13px}.option .detail{font-size:11px}
    .option .check{width:18px;height:18px;opacity:0;color:var(--iris)}
    .option[aria-selected=true] .check{opacity:1}
    .option[data-active=true]{background:var(--soft)}
    .option[data-active=true]:before{content:"";position:absolute;inset:7px auto 7px 0;width:2px;border-radius:2px;background:linear-gradient(var(--shine),var(--glint));animation:arrive 180ms ease-out}
    .wrap[data-theme=dark] .option[data-active=true]:before{box-shadow:0 0 8px var(--iris)}
    @keyframes arrive{from{opacity:.3;transform:scaleY(.55)}to{opacity:1;transform:scaleY(1)}}
    mark{color:var(--iris);background:none;font-weight:700}
    .empty{font-size:13px;text-align:center;padding:20px 5px;color:var(--muted)}
    .empty[hidden]{display:none}
    .foot{display:flex;justify-content:space-between;align-items:center;gap:8px;border-top:1px solid var(--line);margin:7px 0 0;padding:5px 3px 0;font-size:11px;color:var(--muted)}
    .unassign{padding:8px 5px;color:var(--muted);border-radius:6px;white-space:nowrap}
    .unassign:disabled{opacity:.45;cursor:default}.unassign:not(:disabled):hover{color:var(--iris)}
    .changed .avatar{animation:land 330ms cubic-bezier(.2,.8,.3,1)}
    @keyframes land{0%{transform:scale(.88);border-color:var(--iris);box-shadow:0 0 0 3px var(--soft)}100%{transform:scale(1);border-color:var(--line);box-shadow:none}}
    @container(max-width:240px){.trigger{padding:8px;gap:7px}.box{padding:5px}.option{gap:6px;padding-inline:5px}.option .avatar{width:25px;height:25px}.search{padding-inline:6px}.foot>span{display:none}.foot{justify-content:flex-end}}
    @media(prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;transition:none!important;transform:none!important}.trigger[aria-expanded=true] .chev{transform:rotate(180deg)!important}}
  </style>
  <section class="wrap" aria-label="负责人选择">
    <span class="label">负责人</span>
    <button type="button" class="trigger" aria-haspopup="listbox" aria-expanded="false" aria-controls="picker" aria-label="选择负责人">
      <span class="avatar"></span><span class="who"><span class="name"></span><span class="detail"></span></span>
      <svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="m7 10 5 5 5-5"/></svg>
    </button>
    <div class="panel" id="picker" inert data-open="false"><div class="clip"><div class="box">
      <div class="search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6"/><path d="m15 15 4 4"/></svg><input type="text" role="combobox" aria-label="搜索负责人" aria-controls="members" aria-expanded="false" aria-autocomplete="list" autocomplete="off" placeholder="搜索姓名、部门…"><button type="button" class="clear" aria-label="清空搜索" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m7 7 10 10M17 7 7 17"/></svg></button></div>
      <div class="count"><span role="status" aria-live="polite"></span></div>
      <div class="list" id="members" role="listbox" aria-label="候选负责人"></div>
      <div class="empty" role="status" hidden>没有匹配的成员</div>
      <div class="foot"><span>↑ ↓ 选择 · Enter 确认</span><button type="button" class="unassign">取消分配</button></div>
    </div></div></div>
  </section>`;
  const q=s=>shadow.querySelector(s),wrap=q('.wrap'),trigger=q('.trigger'),panel=q('.panel'),input=q('input'),list=q('.list'),count=q('.count span'),clear=q('.clear'),empty=q('.empty'),unassign=q('.unassign');
  const normalize=s=>String(s).normalize('NFKC').toLocaleLowerCase().trim();
  const initials=s=>Array.from(s.trim())[0]?.toUpperCase()||'—';
  const current=()=>members.find(m=>m.id===selectedId);
  function updateTrigger(){
    const m=current();q('.trigger .avatar').textContent=m?initials(m.name):'＋';q('.trigger .name').textContent=m?m.name:'未分配';q('.trigger .detail').textContent=m?m.detail||'已选负责人':'选择一位成员';
    trigger.setAttribute('aria-label','选择负责人，当前：'+(m?.name??'未分配'));unassign.disabled=selectedId===null;
  }
  function highlight(node,text,term){
    const query=term.trim(), index=query?text.toLocaleLowerCase().indexOf(query.toLocaleLowerCase()):-1;
    if(index<0){node.textContent=text;return}
    node.append(document.createTextNode(text.slice(0,index)));const mark=document.createElement('mark');mark.textContent=text.slice(index,index+query.length);node.append(mark,document.createTextNode(text.slice(index+query.length)));
  }
  function render(reset=false){
    const term=normalize(input.value),words=term.split(/\s+/).filter(Boolean),old=reset?null:filtered[active]?.id;
    filtered=members.map((m,i)=>({m,i,n:normalize(m.name),full:normalize([m.name,m.detail,...m.aliases].join(' '))})).filter(x=>words.every(w=>x.full.includes(w))).sort((a,b)=>{
      if(!term)return a.i-b.i;
      const rank=x=>x.n===term?0:x.n.startsWith(term)?1:x.n.includes(term)?2:3;
      return rank(a)-rank(b)||a.i-b.i;
    }).map(x=>x.m);
    active=filtered.findIndex(m=>m.id===old);if(active<0&&!reset)active=filtered.findIndex(m=>m.id===selectedId);if(active<0&&filtered.length)active=0;
    clear.hidden=!input.value;count.textContent=filtered.length+' / '+members.length+' 位成员';empty.hidden=filtered.length>0;empty.textContent=members.length?'没有匹配的成员':'暂无可分配成员';
    list.replaceChildren();
    filtered.forEach((m,i)=>{
      const row=document.createElement('div');row.className='option';row.id='opt-'+i;row.setAttribute('role','option');row.setAttribute('aria-selected',String(m.id===selectedId));row.dataset.index=i;
      const avatar=document.createElement('span');avatar.className='avatar';avatar.setAttribute('aria-hidden','true');avatar.textContent=initials(m.name);
      const who=document.createElement('span');who.className='who';const name=document.createElement('span'),detail=document.createElement('span');name.className='name';detail.className='detail';highlight(name,m.name,input.value);const alias=term&&!normalize(m.name+' '+m.detail).includes(term)?m.aliases.find(a=>normalize(a).includes(term)):null;highlight(detail,alias||m.detail,input.value);who.append(name,detail);
      const check=document.createElementNS('http://www.w3.org/2000/svg','svg');check.setAttribute('viewBox','0 0 24 24');check.setAttribute('class','check');check.setAttribute('aria-hidden','true');const path=document.createElementNS('http://www.w3.org/2000/svg','path');path.setAttribute('d','m5 12 4 4 10-10');check.append(path);row.append(avatar,who,check);list.append(row);
    });
    showActive(false);
    list.scrollTop=0;if(open)showActive(true);
  }
  function showActive(scroll){
    const rows=list.children;
    Array.from(rows).forEach((r,i)=>r.dataset.active=String(i===active));
    if(active>=0&&rows[active]){
      input.setAttribute('aria-activedescendant',rows[active].id);
      if(scroll){
        const row=rows[active], r=row.getBoundingClientRect(), l=list.getBoundingClientRect();
        if(r.top<l.top)list.scrollTop-=l.top-r.top;
        else if(r.bottom>l.bottom)list.scrollTop+=r.bottom-l.bottom;
      }
    }else input.removeAttribute('aria-activedescendant');
  }
  function setOpen(next,focus=true){
    if(open===next)return;open=next;trigger.setAttribute('aria-expanded',String(open));input.setAttribute('aria-expanded',String(open));panel.dataset.open=String(open);
    if(open){panel.inert=false;input.value='';active=-1;render();if(focus)input.focus({preventScroll:true});requestAnimationFrame(()=>{if(open)showActive(true)});}
    else {if(focus)trigger.focus({preventScroll:true});panel.inert=true;input.removeAttribute('aria-activedescendant');composing=false;}
  }
  function choose(id){
    const next=ids.has(id)?id:null, differs=next!==selectedId;selectedId=next;updateTrigger();setOpen(false);
    if(differs){trigger.classList.remove('changed');void trigger.offsetWidth;trigger.classList.add('changed');if(typeof changed==='function')changed();}
  }
  trigger.addEventListener('click',()=>setOpen(!open));
  trigger.addEventListener('keydown',e=>{if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();setOpen(true);}});
  input.addEventListener('input',()=>render(true));
  input.addEventListener('compositionstart',()=>composing=true);
  input.addEventListener('compositionend',()=>{composing=false;render(true)});
  input.addEventListener('keydown',e=>{
    if(e.isComposing||composing||e.keyCode===229)return;
    if(e.key==='Escape'){e.preventDefault();setOpen(false);return}
    if(e.key==='Enter'){e.preventDefault();if(active>=0)choose(filtered[active].id);return}
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();if(filtered.length){active=active<0?0:(active+(e.key==='ArrowDown'?1:-1)+filtered.length)%filtered.length;showActive(true)}}
  });
  panel.addEventListener('keydown',e=>{if(e.key==='Escape'&&!e.isComposing&&!composing){e.preventDefault();setOpen(false)}});
  list.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&e.target.closest('.option'))e.preventDefault()});
  list.addEventListener('pointermove',e=>{const row=e.target.closest('.option');if(row&&e.pointerType==='mouse'&&active!==Number(row.dataset.index)){active=Number(row.dataset.index);showActive(false)}});
  list.addEventListener('click',e=>{const row=e.target.closest('.option');if(open&&row&&filtered[Number(row.dataset.index)])choose(filtered[Number(row.dataset.index)].id)});
  clear.addEventListener('click',()=>{input.value='';render(true);input.focus({preventScroll:true})});
  unassign.addEventListener('click',()=>choose(null));
  wrap.addEventListener('focusout',e=>{if(e.relatedTarget&&!wrap.contains(e.relatedTarget))setOpen(false,false);else if(!e.relatedTarget)setTimeout(()=>{if(open&&!shadow.activeElement)setOpen(false,false)},180)});
  const apply=next=>{wrap.dataset.theme=next==='dark'?'dark':'light';host.dataset.theme=wrap.dataset.theme};
  apply(theme);updateTrigger();render();
  return {get value(){return {selectedId,members:members.map(m=>({...m,aliases:[...m.aliases]}))}},setTheme:apply};
}
