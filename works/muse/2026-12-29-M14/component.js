function mkM14(host, theme, changed, initialValue) {
  // @name 归档邮件后撤销
  // @keyboard Tab 聚焦归档或撤销按钮，空格或回车执行；撤销按钮出现后自动获焦
  // value: 'inbox' | 'archived'（撤销窗口内仍可恢复，超时确认）
  let value = initialValue === 'archived' ? 'archived' : 'inbox';
  let phase = value === 'archived' ? 'done' : 'idle'; // idle | pending | done
  let timer = null;
  const WINDOW_MS = 5000;
  const reduced = typeof matchMedia === 'function' &&
    matchMedia('(prefers-reduced-motion: reduce)').matches;

  host.dataset.theme = theme;
  const root = host.shadowRoot || host.attachShadow({ mode: 'open' });
  root.innerHTML = `
  <style>
    :host { display: block; font: inherit; }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    .wrap {
      --ink: #17181d; --muted: #6b7078; --line: #e6e8ed;
      --card: #ffffff; --hover: #f4f5f8;
      --iris: #505fe6; --iris-soft: rgba(80,95,230,.10);
      --mint: #009583;
      --toast-bg: #17181d; --toast-ink: #f5f5f7; --toast-muted: #a8adb8;
      --shadow: 0 1px 3px rgba(23,24,29,.08), 0 10px 28px rgba(23,24,29,.10);
      width: 100%; max-width: 380px; color: var(--ink);
      font-family: inherit; -webkit-tap-highlight-color: transparent;
    }
    .wrap.dark {
      --ink: #f2f3f7; --muted: #9aa0ae; --line: rgba(255,255,255,.10);
      --card: rgba(255,255,255,.04); --hover: rgba(255,255,255,.06);
      --iris: #94a4ff; --iris-soft: rgba(148,164,255,.14);
      --mint: #63d8c2;
      --toast-bg: #f2f3f7; --toast-ink: #17181d; --toast-muted: #5c616c;
      --shadow: 0 10px 30px rgba(0,0,0,.45);
    }
    .mail-clip {
      overflow: hidden; border-radius: 16px;
      transition: height .45s cubic-bezier(.3,.8,.3,1), opacity .3s ease;
    }
    .mail {
      display: flex; align-items: center; gap: 12px;
      padding: 14px; border: 1px solid var(--line); border-radius: 16px;
      background: var(--card);
      transition: transform .45s cubic-bezier(.3,.8,.3,1), opacity .35s ease;
    }
    .wrap.pending .mail, .wrap.done .mail { transform: translateX(56px); opacity: 0; }
    .avatar {
      flex: none; width: 40px; height: 40px; border-radius: 50%;
      display: grid; place-items: center; font-size: 15px; font-weight: 600;
      color: #fff; background: linear-gradient(135deg, #246de3, #854be2);
    }
    .wrap.dark .avatar { background: linear-gradient(135deg, #78ceff, #bd9aff); color: #14151c; }
    .meta { flex: 1; min-width: 0; }
    .from { font-size: 15px; font-weight: 600; display: flex; gap: 8px; align-items: baseline; }
    .from time { font-size: 12px; font-weight: 400; color: var(--muted); margin-left: auto; flex: none; }
    .subject { font-size: 13px; color: var(--muted); margin-top: 2px;
      white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .archive {
      flex: none; display: inline-flex; align-items: center; gap: 6px;
      padding: 8px 12px; border: 1px solid var(--line); border-radius: 999px;
      background: transparent; color: var(--ink); font: inherit; font-size: 13px;
      cursor: pointer; transition: background .2s ease, border-color .2s ease, transform .12s ease;
    }
    .archive:hover { background: var(--iris-soft); border-color: transparent; color: var(--iris); }
    .archive:active { transform: scale(.94); }
    .archive:focus-visible, .undo:focus-visible, .again:focus-visible {
      outline: 2px solid var(--iris); outline-offset: 2px;
    }
    .archive svg { width: 15px; height: 15px; }
    .slot { position: relative; margin-top: 12px; min-height: 54px; }
    .toast {
      position: absolute; inset: 0 0 auto 0;
      display: flex; align-items: center; gap: 10px;
      padding: 12px 14px; border-radius: 14px; overflow: hidden;
      background: var(--toast-bg); color: var(--toast-ink);
      box-shadow: var(--shadow);
      opacity: 0; transform: translateY(14px) scale(.97); pointer-events: none;
      transition: opacity .32s ease, transform .38s cubic-bezier(.2,1.25,.35,1);
    }
    .wrap.pending .toast { opacity: 1; transform: none; pointer-events: auto; }
    .toast .check {
      flex: none; width: 22px; height: 22px; border-radius: 50%;
      display: grid; place-items: center; background: var(--mint); color: #fff;
    }
    .wrap.dark .toast .check { color: #0d1512; }
    .toast .check svg { width: 12px; height: 12px; }
    .toast .check path {
      stroke-dasharray: 14; stroke-dashoffset: 14;
      transition: stroke-dashoffset .4s ease .12s;
    }
    .wrap.pending .toast .check path { stroke-dashoffset: 0; }
    .toast .msg { flex: 1; min-width: 0; font-size: 14px; }
    .toast .msg small { display: block; font-size: 12px; color: var(--toast-muted); margin-top: 1px;
      white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .undo {
      flex: none; padding: 7px 13px; border: 0; border-radius: 999px;
      background: var(--iris-soft); color: var(--iris);
      font: inherit; font-size: 13px; font-weight: 600; cursor: pointer;
      transition: transform .12s ease, background .2s ease;
    }
    .wrap.dark .undo { background: rgba(80,95,230,.14); color: #505fe6; }
    .undo:hover { background: var(--iris); color: #fff; }
    .undo:active { transform: scale(.93); }
    .bar {
      position: absolute; left: 0; bottom: 0; height: 3px; width: 100%;
      background: linear-gradient(90deg, #246de3, #854be2);
      transform-origin: left; transform: scaleX(1);
    }
    .wrap.dark .bar { background: linear-gradient(90deg, #78ceff, #bd9aff); }
    .wrap.pending .bar { animation: drain ${WINDOW_MS}ms linear forwards; }
    .toast:hover .bar, .toast:focus-within .bar { animation-play-state: paused; }
    @keyframes drain { from { transform: scaleX(1); } to { transform: scaleX(0); } }
    .done-note {
      position: absolute; inset: 0 0 auto 0;
      display: flex; align-items: center; gap: 10px;
      padding: 13px 14px; border: 1px dashed var(--line); border-radius: 14px;
      color: var(--muted); font-size: 14px;
      opacity: 0; transform: translateY(8px); pointer-events: none;
      transition: opacity .32s ease, transform .32s ease;
    }
    .wrap.done .done-note { opacity: 1; transform: none; pointer-events: auto; }
    .done-note .msg { flex: 1; }
    .again {
      flex: none; padding: 7px 13px; border: 1px solid var(--line); border-radius: 999px;
      background: transparent; color: var(--ink); font: inherit; font-size: 13px; cursor: pointer;
    }
    .again:hover { background: var(--hover); }
    @media (prefers-reduced-motion: reduce) {
      .mail-clip, .mail, .toast, .done-note, .toast .check path { transition: none; }
      .wrap.pending .bar { animation: none; transform: scaleX(1); }
    }
  </style>
  <div class="wrap">
    <div class="mail-clip"><div class="mail">
      <div class="avatar" aria-hidden="true">周</div>
      <div class="meta">
        <div class="from">周子航<time>09:41</time></div>
        <div class="subject">Q3 复盘纪要与下周排期确认</div>
      </div>
      <button class="archive" type="button">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 9h18M5 9v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9M3 5a1 1 0 0 1 1-1h16a1 1 0 0 1 1 1v3a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1Z"/><path d="m10 14 2 2 2-2"/></svg>
        归档
      </button>
    </div></div>
    <div class="slot">
      <div class="toast" role="status">
        <span class="check" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="m4.5 12.5 5 5 10-11"/></svg></span>
        <span class="msg">已归档 1 封邮件<small>「Q3 复盘纪要与下周排期确认」</small></span>
        <button class="undo" type="button">撤销</button>
        <span class="bar" aria-hidden="true"></span>
      </div>
      <div class="done-note">
        <span class="msg">邮件已归档，收件箱清爽了。</span>
        <button class="again" type="button">再来一封</button>
      </div>
    </div>
  </div>`;

  const wrap = root.querySelector('.wrap');
  const clip = root.querySelector('.mail-clip');
  const mail = root.querySelector('.mail');
  const archiveBtn = root.querySelector('.archive');
  const undoBtn = root.querySelector('.undo');
  const againBtn = root.querySelector('.again');
  const toast = root.querySelector('.toast');

  function paint() {
    wrap.classList.toggle('dark', host.dataset.theme === 'dark');
    wrap.classList.toggle('pending', phase === 'pending');
    wrap.classList.toggle('done', phase === 'done');
    clip.style.height = phase === 'idle' ? mail.offsetHeight + 'px' : '0px';
    clip.style.opacity = phase === 'idle' ? '1' : '0';
  }

  function setValue(next) {
    if (value !== next) {
      value = next;
      if (typeof changed === 'function') changed();
    }
  }

  function confirmArchive() {
    timer = null;
    phase = 'done';
    setValue('archived');
    paint();
  }

  archiveBtn.addEventListener('click', () => {
    if (phase !== 'idle') return;
    phase = 'pending';
    paint();
    undoBtn.focus({ preventScroll: true });
    clearTimeout(timer);
    let remain = WINDOW_MS, startedAt = Date.now();
    timer = setTimeout(confirmArchive, remain);
    // 悬停 Toast 时暂停倒计时（进度条同步暂停），移开按剩余时间续跑
    const pause = () => {
      if (timer) { clearTimeout(timer); timer = null; remain -= Date.now() - startedAt; }
    };
    const resume = () => {
      if (phase === 'pending' && !timer) {
        startedAt = Date.now();
        timer = setTimeout(confirmArchive, Math.max(remain, 0));
      }
    };
    toast.onmouseenter = pause;
    toast.onmouseleave = resume;
  });

  undoBtn.addEventListener('click', () => {
    if (phase !== 'pending') return;
    clearTimeout(timer); timer = null;
    phase = 'idle';
    setValue('inbox');
    paint();
    archiveBtn.focus({ preventScroll: true });
  });

  againBtn.addEventListener('click', () => {
    phase = 'idle';
    setValue('inbox');
    paint();
    archiveBtn.focus({ preventScroll: true });
  });

  paint();
  requestAnimationFrame(paint);

  return {
    get value() { return value; },
    setTheme(next) {
      host.dataset.theme = next;
      paint();
    }
  };
}
