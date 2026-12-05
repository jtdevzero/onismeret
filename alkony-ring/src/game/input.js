// Billentyűzet, szabványos gamepad és érintőgombok egy helyen.
// drive(): { throttle, brake, steer (pozitív = jobbra), drift, reset, item } – a szimulációnak.
// poll(): élek (egyszeri lenyomások) a menükhöz és a játékvezérléshez + kontroller-állapot.

const KEYS = {
  up: ['ArrowUp', 'KeyW'], down: ['ArrowDown', 'KeyS'], left: ['ArrowLeft', 'KeyA'], right: ['ArrowRight', 'KeyD'],
  drift: ['Space', 'ShiftLeft', 'ShiftRight'], item: ['KeyE', 'KeyX', 'ControlLeft'], reset: ['KeyR'],
  pause: ['Escape', 'KeyP'], restart: ['KeyT'], accept: ['Enter', 'NumpadEnter'], back: ['Escape', 'Backspace'],
};
const ALL = new Set(Object.values(KEYS).flat());

// Holtzóna: a zóna alatt 0, fölötte 0-tól indulva újraskálázva (nincs ugrás a zóna szélén).
export function applyDeadzone(v, dz) {
  const a = Math.abs(v);
  if (!(a > dz)) return 0;
  return Math.sign(v) * Math.min(1, (a - dz) / (1 - dz));
}

export function createInput(target, cfg, getDeadzone = () => cfg.INPUT.deadzone) {
  const down = new Set(), pressed = new Set();
  const typing = e => e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) && e.target.type !== 'range';
  target.addEventListener('keydown', e => {
    if (e.ctrlKey && e.code !== 'ControlLeft' || e.metaKey || e.altKey || typing(e)) return;
    if (ALL.has(e.code)) e.preventDefault();
    if (!e.repeat) pressed.add(e.code);
    down.add(e.code);
  });
  target.addEventListener('keyup', e => down.delete(e.code));
  target.addEventListener('blur', () => down.clear());
  const any = list => list.some(k => down.has(k));
  const hit = list => list.some(k => pressed.has(k));

  // Érintőgombok: data-key="ArrowLeft" stb. – ugyanúgy viselkednek, mint a billentyűk
  function bindTouch(root) {
    root.querySelectorAll('[data-key]').forEach(b => {
      const code = b.dataset.key;
      b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture(e.pointerId); down.add(code); pressed.add(code); });
      const up = () => down.delete(code);
      b.addEventListener('pointerup', up);
      b.addEventListener('pointercancel', up);
      b.addEventListener('lostpointercapture', up);
    });
  }

  const allPads = () => {
    const pads = typeof navigator !== 'undefined' && navigator.getGamepads ? navigator.getGamepads() : [];
    const out = [];
    for (let i = 0; i < pads.length; i++) { const p = pads[i]; if (p && p.connected !== false) out.push(p); }
    out.sort((a, b) => (b.mapping === 'standard') - (a.mapping === 'standard'));
    return out;
  };
  const padIndex = p => (typeof p.index === 'number' ? p.index : 0);
  const btn = (p, i) => (p && p.buttons[i] ? (typeof p.buttons[i].value === 'number' ? Math.max(p.buttons[i].value, p.buttons[i].pressed ? 1 : 0) : (p.buttons[i].pressed ? 1 : 0)) : 0);

  function padDriveOf(p) {
    const dz = getDeadzone(), tz = cfg.INPUT.triggerDeadzone;
    const ax = applyDeadzone(p.axes[0] || 0, dz);
    const dpad = btn(p, 15) - btn(p, 14);
    const trig = i => { const v = btn(p, i); return v > tz ? v : 0; };
    return {
      steer: ax || dpad, throttle: Math.max(trig(7), btn(p, 0) > 0.5 ? 1 : 0), brake: Math.max(trig(6), btn(p, 1) > 0.5 ? 1 : 0),
      drift: btn(p, 5) > 0.5, item: btn(p, 2) > 0.5 || btn(p, 4) > 0.5,
    };
  }

  // A helyi játékos: billentyűzet + érintőgombok + az első olyan kontroller, amelyet nem foglalt le külön játékos.
  function drive(claimed = null) {
    let throttle = any(KEYS.up) ? 1 : 0, brake = any(KEYS.down) ? 1 : 0;
    let steer = (any(KEYS.right) ? 1 : 0) - (any(KEYS.left) ? 1 : 0);
    let drift = any(KEYS.drift), item = any(KEYS.item);
    const p = allPads().find(x => !claimed || !claimed.has(padIndex(x)));
    if (p) {
      const d = padDriveOf(p);
      if (d.steer) steer = d.steer;
      throttle = Math.max(throttle, d.throttle); brake = Math.max(brake, d.brake);
      drift = drift || d.drift; item = item || d.item;
    }
    return { throttle, brake, steer, drift, item };
  }
  // Egy külön játékosként csatlakozott kontroller bemenete (null, ha levált).
  function padDrive(index) {
    const p = allPads().find(x => padIndex(x) === index);
    return p ? padDriveOf(p) : null;
  }

  let prevPads = new Map(), padName = '', repeat = { dir: '', t: 0 };

  // Képkockánként egyszer hívandó. dt a menü-ismétléshez kell; claimed: külön játékosként foglalt kontrollerek.
  function poll(dt, claimed = null) {
    const pads = allPads();
    const nowAll = new Map(), now = {};
    const padEdges = [];
    for (const p of pads) {
      const idx = padIndex(p);
      const dz = Math.max(0.35, getDeadzone());
      const ax = p.axes[0] || 0, ay = p.axes[1] || 0;
      const st = {
        up: btn(p, 12) > 0.5 || ay < -dz, down: btn(p, 13) > 0.5 || ay > dz, left: btn(p, 14) > 0.5 || ax < -dz, right: btn(p, 15) > 0.5 || ax > dz,
        accept: btn(p, 0) > 0.5, back: btn(p, 1) > 0.5, pause: btn(p, 9) > 0.5, restart: btn(p, 8) > 0.5, reset: btn(p, 3) > 0.5, join: btn(p, 2) > 0.5,
      };
      nowAll.set(idx, st);
      const prev = prevPads.get(idx) || {};
      const e = { index: idx, name: String(p.id || 'kontroller').slice(0, 40), claimed: !!(claimed && claimed.has(idx)) };
      for (const k of Object.keys(st)) { e[k] = st[k] && !prev[k]; if (e[k] && !(k === 'reset' && e.claimed)) now[k] = true; }
      padEdges.push(e);
    }
    const lostPads = [...prevPads.keys()].filter(i => !nowAll.has(i));
    const foundPads = padEdges.filter(e => !prevPads.has(e.index));
    const heldPad = k => [...nowAll.values()].some(st => st[k]);
    const out = {
      up: hit(KEYS.up) || !!now.up, down: hit(KEYS.down) || !!now.down,
      left: hit(KEYS.left) || !!now.left, right: hit(KEYS.right) || !!now.right,
      accept: hit(KEYS.accept) || !!now.accept, back: hit(KEYS.back) || !!now.back,
      pause: hit(KEYS.pause) || !!now.pause, restart: hit(KEYS.restart) || !!now.restart,
      reset: hit(KEYS.reset) || !!now.reset,      // a helyi játékos visszahelyezése (billentyű vagy nem foglalt kontroller)
      anyKey: pressed.size > 0, padConnected: pads.length > 0,
      pads: padEdges, lostPads, foundPads,
      padLost: lostPads.length > 0, padFound: foundPads.length > 0,
      padName: foundPads.length ? foundPads[0].name : padName,
    };
    // tartott irány ismétlése a menüben (gamepad és billentyűzet)
    const held = heldPad('up') || any(KEYS.up) ? 'up' : heldPad('down') || any(KEYS.down) ? 'down' : heldPad('left') || any(KEYS.left) ? 'left' : heldPad('right') || any(KEYS.right) ? 'right' : '';
    if (held && held === repeat.dir) {
      repeat.t += dt;
      if (repeat.t > cfg.INPUT.menuRepeat * 2) { repeat.t -= cfg.INPUT.menuRepeat * 0.5; out[held] = true; }
    } else { repeat.dir = held; repeat.t = 0; }
    prevPads = nowAll;
    if (pads.length) padName = String(pads[0].id || 'kontroller').slice(0, 40);
    pressed.clear();
    return out;
  }

  return { drive, padDrive, poll, bindTouch, clear: () => { down.clear(); pressed.clear(); } };
}
