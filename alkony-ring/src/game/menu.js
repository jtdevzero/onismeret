// Menük: billentyűzettel (nyilak, Enter, Esc), gamepaddel (D-pad/bal kar, A, B) és egérrel/érintéssel is kezelhetők.
// Egy panel sorokból áll: gomb, kapcsoló, választó vagy csúszka. A fókusz mindig látható.

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function createMenus(root, { onChange, sound }) {
  const panels = new Map();
  let active = null, focus = 0;

  // def: { id, title, note, rows: [{ kind: 'button'|'toggle'|'option'|'range', key, label, ... }] }
  function define(def) {
    const el = document.createElement('section');
    el.className = 'panel';
    el.id = 'panel-' + def.id;
    el.hidden = true;
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-label', def.title);
    el.innerHTML = `<h2>${esc(def.title)}</h2><div class="panel-note"></div><div class="panel-extra"></div><div class="rows"></div><div class="panel-hint">↑↓ választás · ←→ érték · Enter / Ⓐ rendben · Esc / Ⓑ vissza</div>`;
    const rowsEl = el.querySelector('.rows');
    def.rows.forEach((row, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'row row-' + row.kind;
      b.dataset.index = String(i);
      b.innerHTML = `<span class="row-label"></span><span class="row-value"></span>`;
      b.addEventListener('click', e => {
        setFocus(i);
        if (row.kind === 'button') activate();
        else if (row.kind === 'toggle') change(1);
        else { const r = b.getBoundingClientRect(); change(e.clientX < r.left + r.width * 0.6 ? -1 : 1); }
      });
      b.addEventListener('pointerenter', () => { if (active === def.id) setFocus(i, true); });
      rowsEl.appendChild(b);
      row.el = b;
    });
    root.appendChild(el);
    panels.set(def.id, { def, el });
    return el;
  }

  const cur = () => (active ? panels.get(active) : null);
  const visibleRows = p => p.def.rows.filter(r => !r.hidden || !r.hidden());

  function render() {
    const p = cur();
    if (!p) return;
    p.el.querySelector('.panel-note').textContent = typeof p.def.note === 'function' ? p.def.note() : (p.def.note || '');
    p.def.rows.forEach((row, i) => {
      const hidden = row.hidden ? row.hidden() : false;
      row.el.hidden = hidden;
      row.el.querySelector('.row-label').textContent = typeof row.label === 'function' ? row.label() : row.label;
      const v = row.el.querySelector('.row-value');
      if (row.kind === 'button') v.textContent = row.value ? row.value() : '';
      else if (row.kind === 'toggle') v.textContent = row.get() ? 'Be' : 'Ki';
      else if (row.kind === 'option') { const o = row.options.find(x => x.value === row.get()) || row.options[0]; v.textContent = o ? `◀ ${o.label} ▶` : ''; }
      else if (row.kind === 'range') { const val = row.get(); v.innerHTML = `<span class="bar"><span style="width:${Math.round((val - row.min) / (row.max - row.min) * 100)}%"></span></span> ${esc(row.format ? row.format(val) : Math.round(val * 100) + '%')}`; }
      row.el.classList.toggle('focus', i === focus);
      row.el.setAttribute('aria-current', i === focus ? 'true' : 'false');
    });
    if (p.def.extra) p.def.extra(p.el.querySelector('.panel-extra'));
  }

  function setFocus(i, silent = false) {
    if (i === focus) return;
    focus = i;
    if (!silent && sound) sound('menu');
    render();
    const p = cur();
    if (p && !silent) p.def.rows[i].el.scrollIntoView({ block: 'nearest' });
  }

  function move(d) {
    const p = cur();
    if (!p) return;
    const rows = p.def.rows, n = rows.length;
    let i = focus;
    for (let k = 0; k < n; k++) {
      i = (i + d + n) % n;
      if (!rows[i].hidden || !rows[i].hidden()) break;
    }
    setFocus(i);
  }

  function change(d) {
    const p = cur();
    if (!p) return;
    const row = p.def.rows[focus];
    if (row.kind === 'toggle') row.set(!row.get());
    else if (row.kind === 'option') {
      if (!row.options.length) return;
      const i = Math.max(0, row.options.findIndex(x => x.value === row.get()));
      row.set(row.options[(i + d + row.options.length) % row.options.length].value);
    } else if (row.kind === 'range') {
      const v = Math.min(row.max, Math.max(row.min, Math.round((row.get() + d * row.step) / row.step) * row.step));
      row.set(Math.round(v * 1000) / 1000);
    } else return;
    if (sound) sound('menu');
    if (onChange) onChange(row.key);
    render();
  }

  function activate() {
    const p = cur();
    if (!p) return;
    const row = p.def.rows[focus];
    if (row.kind === 'button') { if (sound) sound('ok'); row.action(); }
    else change(1);
  }

  function show(id, focusKey = null) {
    for (const p of panels.values()) p.el.hidden = p.def.id !== id;
    active = id;
    const p = cur();
    const rows = p.def.rows;
    let i = focusKey ? rows.findIndex(r => r.key === focusKey) : 0;
    if (i < 0 || (rows[i].hidden && rows[i].hidden())) i = rows.findIndex(r => !r.hidden || !r.hidden());
    focus = Math.max(0, i);
    render();
  }
  function hide() {
    for (const p of panels.values()) p.el.hidden = true;
    active = null;
  }

  // in: az input.poll() eredménye. Visszaadja, hogy a „vissza” gombot megnyomták-e (a hívó dönti el, hová lép).
  function handle(inp) {
    if (!active) return false;
    if (inp.up) move(-1);
    if (inp.down) move(1);
    if (inp.left) change(-1);
    if (inp.right) change(1);
    if (inp.accept) activate();
    return !!inp.back;
  }

  return { define, show, hide, handle, render, get active() { return active; }, get focusKey() { const p = cur(); return p ? p.def.rows[focus].key : null; } };
}
