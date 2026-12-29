function mkD19(host, theme, changed, initialValue) {
  // @name 顺序追踪表
  // @keyboard Tab 聚焦表头或行；Enter / 空格切换排序或跟踪选中行；方向键在各行之间移动。
  const sample = [
    {id:'a',name:'样品打样',amount:268,date:'2026-12-26'},
    {id:'b',name:'字体授权',amount:180,date:'2026-12-25'},
    {id:'c',name:'印刷物料',amount:432,date:'2026-12-24'},
    {id:'d',name:'快递运费',amount:36,date:'2026-12-23'},
    {id:'e',name:'摄影道具',amount:124,date:'2026-12-22'}
  ];
  const seen = new Set();
  const input = Array.isArray(initialValue?.rows) ? initialValue.rows : sample;
  const rows = input.filter(r=>r && typeof r.id==='string' && !seen.has(r.id) &&
    typeof r.name==='string' && typeof r.amount==='number' && Number.isFinite(r.amount) &&
    typeof r.date==='string' && /^\d{4}-\d{2}-\d{2}$/.test(r.date) &&
    (seen.add(r.id),true)).map(r=>({id:r.id,name:r.name,amount:r.amount,date:r.date}));
  let key=initialValue?.key==='amount'?'amount':'date';
  let direction=initialValue?.direction==='asc'?'asc':'desc';
  let selected=initialValue && typeof initialValue==='object' && 'selectedId' in initialValue ? (rows.some(r=>r.id===initialValue.selectedId)?initialValue.selectedId:null) : (rows[1]?.id??rows[0]?.id??null);
  const root=host.shadowRoot||host.attachShadow({mode:'open'});
  host.dataset.theme=theme==='dark'?'dark':'light';
  root.innerHTML=`<style>
    :host{display:block;min-width:0;max-width:100%} *{box-sizing:border-box}
    .sheet{--ink:#17181c;--mute:#666873;--line:#dfe0e6;--hover:#ededf4;--sel:#eef0ff;--accent:#505FE6;--edge:#246DE3;--ribbon:#e0e3f0;--shadow:0 1px 0 #fff;max-width:460px;width:100%;margin:auto;font:500 13px/1.35 system-ui,-apple-system,"Segoe UI","Microsoft YaHei",sans-serif;color:var(--ink);container-type:inline-size}
    :host([data-theme="dark"]) .sheet{--ink:#f2f2f5;--mute:#a2a4af;--line:#303139;--hover:#23252c;--sel:#242943;--accent:#94A4FF;--edge:#78CEFF;--ribbon:#30344d;--shadow:inset 0 1px 0 #ffffff09}
    .header{display:flex;align-items:baseline;justify-content:space-between;gap:8px;padding:0 3px 10px}
    .heading{font-size:14px;font-weight:650}.summary{font-size:11px;color:var(--mute);font-variant-numeric:tabular-nums;white-space:nowrap}
    .viewport{overflow:auto;max-height:300px;padding:0 2px;scrollbar-width:thin}
    .viewport:focus-visible{outline:2px solid var(--accent);outline-offset:-2px;border-radius:8px}
    table{border-collapse:separate;border-spacing:0 3px;table-layout:fixed;width:100%;min-width:250px;color:inherit}
    col:first-child{width:41%}col:nth-child(2){width:33%}col:nth-child(3){width:26%}
    th{text-align:left;font-size:11px;font-weight:500;color:var(--mute);height:32px;padding:0 10px;white-space:nowrap;border-bottom:1px solid var(--line)}
    th:nth-child(2),th:nth-child(3){text-align:right;padding:0 5px}
    .sort{height:32px;color:inherit;display:inline-flex;align-items:center;justify-content:flex-end;gap:4px;background:transparent;border:0;padding:0 4px;font:inherit;border-radius:6px;cursor:pointer;-webkit-tap-highlight-color:transparent}
    .sort svg{width:11px;height:11px;stroke:currentColor;opacity:.8}
    .sort svg .up,.sort svg .down{transition:opacity 120ms,transform 150ms;transform-origin:center}
    th[aria-sort="ascending"] .sort,th[aria-sort="descending"] .sort{color:var(--accent);font-weight:650}
    th[aria-sort="ascending"] .down,th[aria-sort="descending"] .up{opacity:.15}
    .sort:active{background:var(--hover)}.sort:focus-visible,.pick:focus-visible{outline:2px solid var(--accent);outline-offset:-2px}
    tbody tr{height:42px;cursor:pointer;position:relative;isolation:isolate;-webkit-tap-highlight-color:transparent} tr[data-selected]{z-index:2}
    td{padding:0 10px;vertical-align:middle;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;border-bottom:1px solid var(--line);background:transparent;transition:background 150ms,color 150ms;border-radius:0}
    td:first-child{border-radius:8px 0 0 8px;padding:0 0 0 5px;position:relative}
    td:last-child{border-radius:0 8px 8px 0}
    td:first-child::before{content:"";position:absolute;left:0;top:9px;bottom:9px;width:2px;background:var(--accent);border-radius:2px;opacity:0;transition:opacity 120ms}
    td:nth-child(2),td:last-child{text-align:right;font-variant-numeric:tabular-nums;font-feature-settings:"tnum";padding:0 9px}
    td:last-child{color:var(--mute);font-size:12px}
    .money{font-weight:600;letter-spacing:-.025em}
    .pick{border:0;padding:0 5px;margin:0;width:100%;height:40px;background:transparent;color:inherit;text-align:left;font:inherit;font-weight:600;border-radius:7px;display:flex;align-items:center;gap:6px;cursor:pointer;min-width:0;-webkit-tap-highlight-color:transparent}
    .pick .label{white-space:nowrap;text-overflow:ellipsis;overflow:hidden;min-width:0}
    .pick svg{width:13px;height:13px;stroke:currentColor;color:var(--accent);flex:none;opacity:0;transform:scale(.8);transition:opacity .12s,transform .16s}
    tr[data-selected] td{background:var(--sel);border-color:transparent;box-shadow:var(--shadow)}
    tr[data-selected] td:first-child::before{opacity:1}
    tr[data-selected] .pick svg{opacity:1;transform:scale(1)}
    tr[data-selected] .money{color:var(--accent)}
    @media(hover:hover){tr:not([data-selected]):hover td{background:var(--hover)}}
    tr[data-moving][data-selected] td:first-child::before{box-shadow:0 0 7px color-mix(in srgb,var(--edge) 56%,transparent)}
    .sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
    .empty{text-align:center;color:var(--mute);padding:18px;font-size:12px}
    @container(max-width:310px){th{padding-left:7px}.pick{padding-left:2px;gap:3px;font-size:12px}.pick svg{width:10px;height:10px}td:nth-child(2),td:last-child{padding:0 5px}td:last-child{font-size:11px}.money{font-size:12px}}
    @media(prefers-reduced-motion:reduce){td,td:first-child::before,.pick svg,.sort svg .up,.sort svg .down{transition:none}}
  </style><div class="sheet"><div class="header"><span class="heading">交易记录</span><span class="summary"></span></div>
    <div class="viewport" tabindex="0" aria-label="交易记录表区域"><table aria-label="交易记录"><colgroup><col><col><col></colgroup>
    <thead><tr><th scope="col">项目</th><th scope="col"><button type="button" class="sort" data-sort="amount">金额<svg viewBox="0 0 12 12" fill="none" aria-hidden="true"><path class="up" d="m3 5 3-3 3 3" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/><path class="down" d="m3 7 3 3 3-3" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg></button></th>
    <th scope="col"><button type="button" class="sort" data-sort="date">日期<svg viewBox="0 0 12 12" fill="none" aria-hidden="true"><path class="up" d="m3 5 3-3 3 3" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/><path class="down" d="m3 7 3 3 3-3" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg></button></th></tr></thead><tbody></tbody></table></div><div role="status" class="sr"></div></div>`;
  const body=root.querySelector('tbody'), table=root.querySelector('table'), summary=root.querySelector('.summary'), status=root.querySelector('.sr');
  const moves=new Map(), rowEls=new Map(), motion=matchMedia('(prefers-reduced-motion: reduce)');
  const amount=new Intl.NumberFormat('zh-CN',{style:'currency',currency:'CNY',minimumFractionDigits:2,maximumFractionDigits:2});
  const sameYear=rows.every(r=>r.date.slice(0,4)===rows[0]?.date.slice(0,4));
  // Keep precise long amounts visible; only the table, not its host, may scroll.
  const longest=rows.reduce((n,r)=>Math.max(n,amount.format(r.amount).length),0);
  if(longest>10 || !sameYear) table.style.minWidth=Math.max(250,Math.ceil((longest*8+20)/.33),sameYear?0:342)+'px';
  function emit(){if(typeof changed==='function')changed();}
  function ordered(){return rows.slice().sort((a,b)=>{
    const diff=key==='amount'?(a.amount>b.amount?1:a.amount<b.amount?-1:0):a.date.localeCompare(b.date);
    return (direction==='asc'?diff:-diff)||rows.indexOf(a)-rows.indexOf(b);
  });}
  for(const row of rows){
    const tr=document.createElement('tr');tr.dataset.id=row.id;
    const name=document.createElement('td'), money=document.createElement('td'), date=document.createElement('td');
    const pick=document.createElement('button');pick.type='button';pick.className='pick';
    pick.innerHTML='<svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="m3 8 3 3 7-7" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg><span class="label"></span>';
    pick.querySelector('.label').textContent=row.name;pick.title=row.name;pick.setAttribute('aria-label','跟踪 '+row.name);
    money.className='money';money.textContent=amount.format(row.amount);money.title=money.textContent;
    date.textContent=sameYear?row.date.slice(5).replace('-','.') : row.date.replaceAll('-','.');date.title=row.date;
    name.append(pick);tr.append(name,money,date);rowEls.set(row.id,tr);
    tr.addEventListener('click',()=>{const next=selected===row.id?null:row.id;if(next===selected)return;selected=next;paint();emit();});
    pick.addEventListener('keydown',e=>{if(!['ArrowUp','ArrowDown','Home','End'].includes(e.key))return;
      e.preventDefault();const list=ordered(),i=list.findIndex(r=>r.id===row.id);
      const n=e.key==='Home'?0:e.key==='End'?list.length-1:Math.max(0,Math.min(list.length-1,i+(e.key==='ArrowUp'?-1:1)));
      rowEls.get(list[n].id).querySelector('button').focus();});
  }
  function paint(){for(const [id,tr] of rowEls){tr.toggleAttribute('data-selected',id===selected);tr.querySelector('button').setAttribute('aria-pressed',String(id===selected));}
    summary.textContent=rows.length+' 项';for(const b of root.querySelectorAll('.sort')){b.parentElement.setAttribute('aria-sort',b.dataset.sort===key?(direction==='asc'?'ascending':'descending'):'none');}
  }
  function reorder(animate){
    const focus=root.activeElement, old=new Map();
    if(animate&&!motion.matches)for(const [id,tr] of rowEls)old.set(id,tr.getBoundingClientRect().top);
    for(const a of moves.values())a.cancel();moves.clear();
    for(const tr of rowEls.values())tr.removeAttribute('data-moving');
    // Move stable DOM rows, not copies; the selected identity and focus survive reorders.
    for(const row of ordered())body.append(rowEls.get(row.id));
    if(focus && focus.isConnected && root.activeElement!==focus)focus.focus({preventScroll:true});
    paint();
    if(animate&&!motion.matches)for(const [id,tr] of rowEls){const dy=old.get(id)-tr.getBoundingClientRect().top;if(!dy)continue;
      tr.setAttribute('data-moving','');const a=tr.animate([{transform:'translateY('+dy+'px)'},{transform:'translateY(0)'}],{duration:340,easing:'cubic-bezier(.22,.8,.24,1)'});
      moves.set(id,a);a.finished.then(()=>{if(moves.get(id)===a){moves.delete(id);tr.removeAttribute('data-moving');}},()=>{});}
  }
  if(!rows.length){const tr=document.createElement('tr'),td=document.createElement('td');td.colSpan=3;td.className='empty';td.textContent='暂无记录';tr.append(td);body.append(tr);}
  for(const b of root.querySelectorAll('.sort')) b.addEventListener('click',()=>{const next=b.dataset.sort;
    direction=key===next?(direction==='asc'?'desc':'asc'):'desc';key=next;reorder(true);
    status.textContent=(key==='amount'?'金额':'日期')+' '+(direction==='asc'?'升序':'降序');emit();});
  reorder(false);
  return{get value(){return{rows:rows.map(r=>({...r})),key,direction,selectedId:selected}},setTheme(next){host.dataset.theme=next==='dark'?'dark':'light'}};
}
