function mkD07(host, theme, changed, initialValue) {
  // @name 光标接力验证码
  // @keyboard 数字输入自动进位；方向键、Home、End 定位；Backspace、Delete 修改；可粘贴六位数字。
  const clean = text => String(text ?? '').normalize('NFKC').replace(/[^0-9]/g, '').slice(0, 6);
  const source = Array.isArray(initialValue) ? initialValue :
    Array.isArray(initialValue?.digits) ? initialValue.digits :
    clean(typeof initialValue === 'string' ? initialValue : initialValue?.code).split('');
  const digits = Array.from({ length: 6 }, (_, i) => clean(source[i]).slice(0, 1));
  let active = Math.min(5, digits.findIndex(x => !x) < 0 ? 5 : digits.findIndex(x => !x));
  let composing = false;
  host.dataset.theme = theme === 'dark' ? 'dark' : 'light';
  const root = host.shadowRoot || host.attachShadow({mode:'open'});
  root.innerHTML = '<style>' +
    ':host{display:block;min-width:0;max-width:100%}' +
    '.otp{--ink:#16171a;--muted:#60636e;--cell:#eceef2;--edge:#d8dbe2;--active:#505FE6;--done:#009583;--gap:clamp(4px,2cqi,8px);color:var(--ink);font:500 14px/1.4 system-ui,-apple-system,"Segoe UI","Microsoft YaHei",sans-serif;container-type:inline-size;box-sizing:border-box;max-width:380px;width:100%;margin-inline:auto;padding:2px 3px 4px}' +
    ':host([data-theme="dark"]) .otp{--ink:#f3f3f6;--muted:#a0a2ad;--cell:#202126;--edge:#34363e;--active:#94A4FF;--done:#63D8C2}' +
    '*{box-sizing:border-box}' +
    '.top{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:14px}' +
    '.title{font-size:14px;font-weight:600;letter-spacing:.01em}.count{font-size:12px;font-variant-numeric:tabular-nums;color:var(--muted);white-space:nowrap;display:flex;align-items:center;gap:5px}.count svg{width:13px;height:13px;display:none;color:var(--done)}.otp[data-full] .count svg{display:block}.otp[data-full] .count{color:var(--done)}' +
    '.slots{position:relative;display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:var(--gap);isolation:isolate}' +
    '.cell{display:grid;position:relative;min-width:0;height:clamp(42px,16cqi,56px);border:1px solid var(--edge);border-radius:11px;background:var(--cell);transition:border-color 130ms,background 130ms,box-shadow 160ms;overflow:hidden}' +
    '.cell input{appearance:none;-webkit-appearance:none;position:absolute;inset:0;width:100%;height:100%;border:0;margin:0;padding:0 0 2px;background:transparent;color:var(--ink);text-align:center;font:500 clamp(20px,7cqi,29px)/1 system-ui,-apple-system,"Segoe UI",sans-serif;font-variant-numeric:tabular-nums;border-radius:inherit;outline:0;caret-color:transparent;touch-action:manipulation;-webkit-tap-highlight-color:transparent}' +
    '.cell input::placeholder{color:var(--muted);opacity:.50;font-size:19px;font-weight:400}.cell input::selection{background:color-mix(in srgb,var(--active) 24%,transparent);color:var(--ink)}' +
    '.cell:focus-within{border-color:var(--active);background:color-mix(in srgb,var(--active) 4%,var(--cell));box-shadow:inset 0 1px 0 #ffffff70}' +
    ':host([data-theme="dark"]) .cell:focus-within{box-shadow:inset 0 1px 0 color-mix(in srgb,var(--active) 25%,transparent)}' +
    '.cell:has(input:focus-visible){outline:2px solid var(--active);outline-offset:-2px}' +
    '.mark{height:2px;position:absolute;bottom:5px;z-index:2;border-radius:2px;background:var(--active);pointer-events:none;opacity:0;width:calc((100% - 5 * var(--gap)) / 6 - 12px);transform-origin:center;transition:left 210ms cubic-bezier(.22,.8,.28,1),opacity 120ms;left:6px}' +
    '.slots:focus-within .mark{opacity:1}:host([data-theme="dark"]) .mark{box-shadow:0 0 8px 1px color-mix(in srgb,var(--active) 55%,transparent)}' +
    '.cell[data-filled] input{font-weight:600}.otp[data-full] .slots:not(:focus-within) .cell{border-color:color-mix(in srgb,var(--done) 25%,var(--edge))}' +
    '.sr{position:absolute;inline-size:1px;block-size:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}' +
    '@media(prefers-reduced-motion:reduce){.cell,.mark{transition:none}}' +
    '</style><div class="otp" role="group" aria-label="六位验证码"><div class="top"><span class="title">验证码</span><span class="count"><svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="m4 10 4 4 8-9" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg><span class="counter"></span></span></div><div class="slots"></div><span class="sr" role="status"></span></div>';
  const box = root.querySelector('.otp');
  const slots = root.querySelector('.slots');
  const counter = root.querySelector('.counter');
  const status = root.querySelector('.sr');
  const inputs = digits.map((digit, i) => {
    const cell = document.createElement('div');
    cell.className = 'cell';
    const input = document.createElement('input');
    input.type = 'text';
    input.inputMode = 'numeric';
    input.autocomplete = i === 0 ? 'one-time-code' : 'off';
    input.spellcheck = false;
    input.setAttribute('autocapitalize','off');
    input.setAttribute('aria-label','验证码第 ' + (i + 1) + ' 位，共 6 位');
    input.placeholder = '–';
    input.value = digit;
    cell.append(input);
    slots.append(cell);
    return input;
  });
  const mark = document.createElement('span');
  mark.className = 'mark';
  mark.setAttribute('aria-hidden','true');
  slots.append(mark);
  function activate(i, focus) {
    active = Math.min(5, Math.max(0, i));
    inputs.forEach((input, n) => input.tabIndex = n === active ? 0 : -1);
    mark.style.left = 'calc(6px + ' + active + ' * ((100% + var(--gap)) / 6))';
    if (focus) {
      inputs[active].focus({preventScroll:true});
      inputs[active].select();
    }
  }
  function paint() {
    inputs.forEach((input, i) => {
      if (input.value !== digits[i]) input.value = digits[i];
      input.parentElement.toggleAttribute('data-filled', !!digits[i]);
    });
    const count = digits.filter(Boolean).length;
    box.toggleAttribute('data-full', count === 6);
    counter.textContent = count === 6 ? '已填满' : count + ' / 6';
    status.textContent = count === 6 ? '六位已填满，可继续修改' : '';
  }
  function update(mutator) {
    const previous = JSON.stringify(digits);
    mutator();
    paint();
    if (previous !== JSON.stringify(digits) && typeof changed === 'function') changed();
  }
  function insert(i, raw) {
    const next = clean(raw);
    if (!next) { paint(); return; }
    const start = next.length === 6 ? 0 : i;
    update(() => {
      [...next].forEach((n, j) => { if (start + j < 6) digits[start + j] = n; });
    });
    activate(Math.min(5, start + next.length), true);
  }
  inputs.forEach((input, i) => {
    input.addEventListener('focus', () => { activate(i, false); input.select(); });
    input.addEventListener('click', () => input.select());
    input.addEventListener('beforeinput', e => {
      if (composing || e.isComposing || !e.cancelable) return;
      if (e.inputType === 'deleteContentBackward' || e.inputType === 'deleteContentForward') {
        // Mobile IMEs may issue only beforeinput, with no keyboard event.
        e.preventDefault();
        const target = e.inputType === 'deleteContentBackward' && !digits[i] ? Math.max(0, i - 1) : i;
        update(() => { digits[target] = ''; });
        activate(target, true);
        return;
      }
      if (!e.inputType.startsWith('insert') || e.data == null) return;
      e.preventDefault();
      insert(i, e.data);
    });
    input.addEventListener('input', e => {
      if (composing || e.isComposing) return;
      const raw = input.value;
      if (!raw) update(() => { digits[i] = ''; });
      else insert(i, raw);
    });
    input.addEventListener('compositionstart', () => { composing = true; });
    input.addEventListener('compositionend', () => { composing = false; insert(i, input.value); });
    input.addEventListener('paste', e => {
      e.preventDefault();
      insert(i, e.clipboardData?.getData('text') || '');
    });
    input.addEventListener('keydown', e => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.isComposing || composing) return;
      if (['ArrowLeft','ArrowRight','Home','End'].includes(e.key)) {
        e.preventDefault();
        activate(e.key === 'Home' ? 0 : e.key === 'End' ? 5 : i + (e.key === 'ArrowLeft' ? -1 : 1), true);
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        const target = digits[i] ? i : Math.max(0, i - 1);
        update(() => { digits[target] = ''; });
        activate(target, true);
      } else if (e.key === 'Delete') {
        e.preventDefault();
        update(() => { digits[i] = ''; });
        activate(i, true);
      }
    });
  });
  activate(active, false);
  paint();
  return {
    get value() { return {digits:digits.slice(), code:digits.every(Boolean) ? digits.join('') : null}; },
    setTheme(next) { host.dataset.theme = next === 'dark' ? 'dark' : 'light'; }
  };
}

