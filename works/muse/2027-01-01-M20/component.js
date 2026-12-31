function mkM20(host, theme, changed, initialValue) {
  // @name 查看在线协作者
  // @keyboard Tab 进入头像组，左右键逐个查看并选中，Home/End 跳首尾，Enter 展开其余成员，Esc 收起
  // initialValue 可为选中成员 id，或 { people: [{ id, name, role, status, color }], selectedId, expanded }
  // status 取 editing / viewing / commenting / away，也可直接传中文状态文案；color 只接受 #RRGGBB
  const STATUS = {
    editing: { label: '正在编辑', tone: 'mint' },
    viewing: { label: '查看中', tone: 'iris' },
    commenting: { label: '评论中', tone: 'orange' },
    away: { label: '已离开', tone: 'gray' }
  };
  const TONES = ['iris', 'mint', 'orange', 'gray'];
  const FALLBACK = [
    { id: 'lin', name: '林澈', role: '产品', status: 'editing' },
    { id: 'su', name: '苏蔓', role: '设计', status: 'viewing' },
    { id: 'gu', name: '顾遥', role: '开发', status: 'commenting' },
    { id: 'shen', name: '沈一舟', role: '开发', status: 'viewing' },
    { id: 'tang', name: '唐果', role: '运营', status: 'editing' },
    { id: 'lu', name: '陆鸣', role: '测试', status: 'viewing' },
    { id: 'ye', name: '叶青禾', role: '设计', status: 'away' },
    { id: 'cheng', name: '程野', role: '数据', status: 'viewing' }
  ];
  const text = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
  const sanitize = (raw) => {
    if (!Array.isArray(raw)) return null;
    const seen = new Set();
    const out = [];
    for (const item of raw) {
      if (!item || typeof item !== 'object') continue;
      const name = text(item.name, 40);
      if (!name) continue;
      let id = (typeof item.id === 'string' || typeof item.id === 'number') ? String(item.id).slice(0, 64) : '';
      if (!id || seen.has(id)) id = 'p' + out.length;
      if (seen.has(id)) continue;
      seen.add(id);
      const rawStatus = text(item.status, 32);
      const status = Object.prototype.hasOwnProperty.call(STATUS, rawStatus)
        ? { key: rawStatus, label: STATUS[rawStatus].label, tone: STATUS[rawStatus].tone }
        : rawStatus
          ? { key: 'custom', label: rawStatus, tone: 'iris' }
          : { key: 'viewing', label: STATUS.viewing.label, tone: 'iris' };
      const color = typeof item.color === 'string' && /^#[0-9a-fA-F]{6}$/.test(item.color) ? item.color : '';
      out.push({ id, name, role: text(item.role, 24), status, color, tone: TONES[out.length % TONES.length] });
      if (out.length >= 24) break;
    }
    return out;
  };
  const init = (initialValue && typeof initialValue === 'object') ? initialValue : {};
  const supplied = sanitize(init.people);
  const people = supplied === null ? sanitize(FALLBACK) : supplied;
  let selectedId = (typeof initialValue === 'string' || typeof initialValue === 'number')
    ? String(initialValue)
    : (typeof init.selectedId === 'string' || typeof init.selectedId === 'number') ? String(init.selectedId) : '';
  if (!people.some((p) => p.id === selectedId)) selectedId = people.length ? people[0].id : '';
  let expanded = init.expanded === true && people.length > 5;
  const visible = people.slice(0, 5);
  const rest = people.slice(5);
  const online = people.filter((p) => p.status.key !== 'away').length;

  host.dataset.theme = theme === 'dark' ? 'dark' : 'light';
  const root = host.attachShadow ? host.attachShadow({ mode: 'open' }) : host;
  const initials = (name) => {
    const parts = name.split(/\s+/).filter(Boolean);
    if (parts.length > 1 && /^[\x00-\x7F]+$/.test(name)) return (parts[0][0] + parts[1][0]).toUpperCase();
    return name[0].toUpperCase();
  };
  const esc = (s) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const avatarStyle = (p) => {
    if (!p.color) return '';
    const r = parseInt(p.color.slice(1, 3), 16), g = parseInt(p.color.slice(3, 5), 16), b = parseInt(p.color.slice(5, 7), 16);
    const fg = (0.299 * r + 0.587 * g + 0.114 * b) > 150 ? '#17181c' : '#ffffff';
    return ` style="background:${p.color};background:color-mix(in srgb,${p.color} 24%,var(--bg));color:${fg};color:color-mix(in srgb,${p.color} 62%,var(--ink))"`;
  };
  const entryId = visible.some((p) => p.id === selectedId) ? selectedId : (visible[0] && visible[0].id);
  const avatarBtn = (p) =>
    `<button type="button" class="av tone-${p.tone}${p.status.key === 'away' ? ' away' : ''}" data-id="${esc(p.id)}" tabindex="${p.id === entryId ? 0 : -1}" aria-pressed="${p.id === selectedId}" aria-label="${esc(p.name)}${p.role ? '，' + esc(p.role) : ''}，${esc(p.status.label)}"${avatarStyle(p)}><span>${esc(initials(p.name))}</span><i class="dot dot-${p.status.tone}" aria-hidden="true"></i></button>`;
  const rowBtn = (p, i) =>
    `<button type="button" class="row" data-id="${esc(p.id)}" style="--i:${i}" aria-pressed="${p.id === selectedId}" aria-label="${esc(p.name)}${p.role ? '，' + esc(p.role) : ''}，${esc(p.status.label)}"><span class="mini tone-${p.tone}${p.status.key === 'away' ? ' away' : ''}"${avatarStyle(p)}>${esc(initials(p.name))}</span><span class="row-name">${esc(p.name)}</span>${p.role ? `<span class="row-role">${esc(p.role)}</span>` : ''}<span class="row-status"><i class="dot dot-${p.status.tone}" aria-hidden="true"></i>${esc(p.status.label)}</span></button>`;

  root.innerHTML = `
  <style>
    :host{display:block;font-family:-apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei",sans-serif;
      --bg:#ffffff;--ink:#17181c;--muted:#6b6f7a;--line:#e7e8ee;--iris:#505fe6;--mint:#009583;--orange:#e9591c;--gray:#a7abb6;
      --shadow:0 6px 18px rgba(23,24,28,.10),0 1px 3px rgba(23,24,28,.08);--row-hover:#f4f5f9;--ring-bg:#ffffff;--pill-bg:#e9ebf2;--pill-ink:#2a2c33}
    :host([data-theme="dark"]){--bg:#17181d;--ink:#f4f5f8;--muted:#9ba0ad;--line:#2b2d35;--iris:#94a4ff;--mint:#63d8c2;--orange:#ff965c;--gray:#5d626e;
      --shadow:0 8px 22px rgba(0,0,0,.45),inset 0 1px 0 rgba(255,255,255,.06);--row-hover:#20222a;--ring-bg:#17181d;--pill-bg:#2e313c;--pill-ink:#f0f1f5}
    *{box-sizing:border-box}
    .wrap{container-type:inline-size;background:var(--bg);color:var(--ink);border:1px solid var(--line);border-radius:20px;padding:16px;box-shadow:var(--shadow)}
    .top{display:flex;align-items:center;gap:10px;min-height:44px}
    .stack{display:flex;align-items:center;padding:4px 2px}
    button{font:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent}
    button:focus-visible{outline:2px solid var(--iris);outline-offset:3px}
    .av{position:relative;flex:none;width:38px;height:38px;margin-left:-11px;padding:0;border:2px solid var(--bg);border-radius:50%;
      display:grid;place-items:center;font-size:14px;font-weight:600;line-height:1;
      transition:margin .42s cubic-bezier(.22,1,.36,1),transform .42s cubic-bezier(.22,1.35,.36,1),box-shadow .25s ease}
    .av:first-child{margin-left:0}
    .stack:hover .av,.stack:focus-within .av,.stack.spread .av{margin-left:3px}
    .stack:hover .av:first-child,.stack:focus-within .av:first-child,.stack.spread .av:first-child{margin-left:0}
    .stack:hover .more,.stack:focus-within .more,.stack.spread .more{margin-left:5px}
    .av:hover{transform:translateY(-4px) scale(1.07);z-index:3}
    .av[aria-pressed="true"]{transform:translateY(-2px);z-index:2;box-shadow:0 0 0 2px var(--ring-bg),0 0 0 4px var(--iris)}
    .av[aria-pressed="true"]:hover{transform:translateY(-4px) scale(1.07)}
    .tone-iris{background:#e3e6ff;color:#3f4fd0}.tone-mint{background:#d9f2ea;color:#00705f}
    .tone-orange{background:#ffe7d6;color:#c24a12}.tone-gray{background:#eceef2;color:#555a66}
    :host([data-theme="dark"]) .tone-iris{background:#2e3566;color:#c3cbff}
    :host([data-theme="dark"]) .tone-mint{background:#173f38;color:#8fe8d2}
    :host([data-theme="dark"]) .tone-orange{background:#4a2c1c;color:#ffb287}
    :host([data-theme="dark"]) .tone-gray{background:#2a2c33;color:#c9ccd4}
    .away{filter:saturate(.25);opacity:.72}
    .dot{display:inline-block;flex:none;width:8px;height:8px;border-radius:50%}
    .av .dot{position:absolute;right:-1px;bottom:-1px;width:10px;height:10px;border:2px solid var(--bg)}
    .dot-mint{background:var(--mint)}.dot-iris{background:var(--iris)}.dot-orange{background:var(--orange)}.dot-gray{background:var(--gray)}
    .more{flex:none;height:38px;min-width:48px;margin-left:-11px;padding:0 10px;border:2px solid var(--bg);border-radius:999px;
      background:var(--pill-bg);color:var(--pill-ink);font-size:13px;font-weight:600;
      transition:margin .42s cubic-bezier(.22,1,.36,1),transform .3s cubic-bezier(.22,1.35,.36,1)}
    .more:hover{transform:translateY(-3px)}
    .count{margin-left:auto;flex:none;font-size:12.5px;color:var(--muted);white-space:nowrap}
    .count b{color:var(--ink);font-weight:600}
    .readout{display:flex;align-items:center;gap:10px;margin-top:10px;padding-top:12px;border-top:1px solid var(--line);min-height:42px}
    .who{display:flex;align-items:baseline;gap:8px;min-width:0;flex:1}
    .who strong{flex:1 1 auto;min-width:64px;font-size:15px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
    .who span{font-size:12.5px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;flex:0 1 auto;max-width:26%}
    .status{display:flex;align-items:center;gap:6px;flex:none;max-width:104px;font-size:12.5px;color:var(--muted);white-space:nowrap}
    .status span{overflow:hidden;text-overflow:ellipsis}
    .swap{animation:swap .34s cubic-bezier(.22,1,.36,1)}
    @keyframes swap{from{opacity:0;transform:translateY(5px)}to{opacity:1;transform:none}}
    .panel{display:grid;grid-template-rows:0fr;opacity:0;visibility:hidden;
      transition:grid-template-rows .44s cubic-bezier(.22,1,.36,1),opacity .3s ease,visibility 0s linear .44s}
    .panel.open{grid-template-rows:1fr;opacity:1;visibility:visible;transition:grid-template-rows .44s cubic-bezier(.22,1,.36,1),opacity .3s ease}
    .panel-inner{overflow:hidden;min-height:0}
    .rows{display:flex;flex-direction:column;gap:2px;padding-top:8px}
    .row{display:flex;align-items:center;gap:10px;width:100%;padding:7px 8px;border:0;border-radius:12px;background:transparent;color:var(--ink);
      text-align:left;opacity:0;transform:translateY(7px);transition:opacity .3s ease,transform .38s cubic-bezier(.22,1,.36,1),background .2s ease}
    .panel.open .row{opacity:1;transform:none;transition-delay:calc(130ms + var(--i)*60ms),calc(130ms + var(--i)*60ms),0s}
    .row:hover{background:var(--row-hover)}
    .row[aria-pressed="true"]{background:var(--row-hover);box-shadow:inset 0 0 0 1px var(--line)}
    .mini{flex:none;width:27px;height:27px;border-radius:50%;display:grid;place-items:center;font-size:11.5px;font-weight:600}
    .row-name{flex:1 1 auto;font-size:13.5px;font-weight:550;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
    .row-role{font-size:12px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;flex:0 1 auto;max-width:24%}
    .row-status{margin-left:auto;display:flex;align-items:center;gap:6px;flex:none;max-width:96px;font-size:12px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .empty{margin:2px 0;font-size:13.5px;color:var(--muted)}
    @container (max-width:335px){
      .wrap{padding:13px}
      .av{width:34px;height:34px;margin-left:-10px;font-size:13px}
      .more{height:34px;min-width:46px;margin-left:-10px}
      .count{display:none}
    }
    @container (max-width:265px){
      .wrap{padding:10px}
      .av{width:30px;height:30px;margin-left:-14px;font-size:12px}
      .stack:hover .av,.stack:focus-within .av,.stack.spread .av{margin-left:1px}
      .stack:hover .av:first-child,.stack:focus-within .av:first-child,.stack.spread .av:first-child{margin-left:0}
      .more{height:30px;min-width:40px;margin-left:-14px;padding:0 7px;font-size:12px}
      .stack:hover .more,.stack:focus-within .more,.stack.spread .more{margin-left:3px}
      .who span,.row-role{display:none}
      .status{max-width:76px}
      .row-status{max-width:72px}
    }
    @media (prefers-reduced-motion:reduce){
      .av,.more,.panel,.row{transition:none}
      .swap{animation:none}
      .row{opacity:1;transform:none}
    }
  </style>
  ${people.length ? `
  <div class="wrap">
    <div class="top">
      <div class="stack${expanded ? ' spread' : ''}" role="group" aria-label="协作者">
        ${visible.map(avatarBtn).join('')}
        ${rest.length ? `<button type="button" class="more" aria-expanded="${expanded}" aria-label="${expanded ? '收起成员名单' : '查看其余 ' + rest.length + ' 位成员'}">${expanded ? '收起' : '+' + rest.length}</button>` : ''}
      </div>
      <div class="count"><b>${online}</b> 人在线</div>
    </div>
    <div class="readout" aria-live="polite">
      <div class="who"><strong></strong><span></span></div>
      <div class="status"><i class="dot" aria-hidden="true"></i><span></span></div>
    </div>
    ${rest.length ? `<div class="panel${expanded ? ' open' : ''}"><div class="panel-inner"><div class="rows">${rest.map(rowBtn).join('')}</div></div></div>` : ''}
  </div>` : `<div class="wrap"><p class="empty">暂无协作者</p></div>`}`;

  const stack = root.querySelector('.stack');
  const moreBtn = root.querySelector('.more');
  const panel = root.querySelector('.panel');
  const readout = root.querySelector('.readout');
  const nameEl = root.querySelector('.who strong');
  const roleEl = root.querySelector('.who span');
  const statusDot = root.querySelector('.status .dot');
  const statusEl = root.querySelector('.status span');
  const fire = () => { try { if (typeof changed === 'function') changed(); } catch (e) { /* 宿主回调异常不影响控件 */ } };

  const renderReadout = (animate) => {
    const p = people.find((x) => x.id === selectedId);
    if (!p || !nameEl) return;
    nameEl.textContent = p.name;
    roleEl.textContent = p.role;
    roleEl.style.display = p.role ? '' : 'none';
    statusEl.textContent = p.status.label;
    statusDot.className = 'dot dot-' + p.status.tone;
    if (animate && readout) {
      readout.classList.remove('swap');
      void readout.offsetWidth;
      readout.classList.add('swap');
    }
  };
  const syncPressed = () => {
    root.querySelectorAll('[data-id]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.id === selectedId)));
  };
  const select = (id, animate) => {
    if (id === selectedId) { renderReadout(false); return; }
    selectedId = id;
    syncPressed();
    renderReadout(animate);
    fire();
  };
  const setExpanded = (next, focusMore) => {
    if (next === expanded || !moreBtn) return;
    expanded = next;
    moreBtn.setAttribute('aria-expanded', String(expanded));
    moreBtn.setAttribute('aria-label', expanded ? '收起成员名单' : '查看其余 ' + rest.length + ' 位成员');
    moreBtn.textContent = expanded ? '收起' : '+' + rest.length;
    if (panel) panel.classList.toggle('open', expanded);
    if (stack) stack.classList.toggle('spread', expanded);
    if (focusMore) moreBtn.focus();
    fire();
  };

  if (stack) {
    stack.addEventListener('click', (e) => {
      const av = e.target.closest('.av');
      if (av) { select(av.dataset.id, true); return; }
      if (e.target.closest('.more')) setExpanded(!expanded, false);
    });
    stack.addEventListener('keydown', (e) => {
      const items = [...stack.querySelectorAll('.av,.more')];
      const idx = items.indexOf(e.target.closest('.av,.more'));
      if (idx < 0) return;
      if (e.key === 'Escape' && expanded) { e.preventDefault(); setExpanded(false, true); return; }
      let next = null;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = Math.min(items.length - 1, idx + 1);
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = Math.max(0, idx - 1);
      else if (e.key === 'Home') next = 0;
      else if (e.key === 'End') next = items.length - 1;
      if (next === null) return;
      e.preventDefault();
      const entry = items[next].classList.contains('av') ? next : items.length - 2;
      items.forEach((b, i) => { if (b.classList.contains('av')) b.tabIndex = i === entry ? 0 : -1; });
      items[next].focus();
      if (items[next].classList.contains('av')) select(items[next].dataset.id, true);
    });
  }
  if (panel) {
    panel.addEventListener('click', (e) => {
      const row = e.target.closest('.row');
      if (row) select(row.dataset.id, true);
    });
    panel.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && expanded) { e.preventDefault(); setExpanded(false, true); }
    });
  }
  renderReadout(false);

  return {
    get value() {
      return {
        people: people.map((p) => {
          const o = { id: p.id, name: p.name, role: p.role, status: p.status.key === 'custom' ? p.status.label : p.status.key };
          if (p.color) o.color = p.color;
          return o;
        }),
        selectedId: selectedId || null,
        expanded
      };
    },
    setTheme(next) { host.dataset.theme = next === 'dark' ? 'dark' : 'light'; }
  };
}
