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

  const pad = () => {
    const pads = typeof navigator !== 'undefined' && navigator.getGamepads ? navigator.getGamepads() : [];
    let fallback = null;
    for (const p of pads) {
      if (!p || p.connected === false) continue;
      if (p.mapping === 'standard') return p;
      fallback = fallback || p;
    }
    return fallback;
  };
  const btn = (p, i) => (p && p.buttons[i] ? (typeof p.buttons[i].value === 'number' ? Math.max(p.buttons[i].value, p.buttons[i].pressed ? 1 : 0) : (p.buttons[i].pressed ? 1 : 0)) : 0);

  let prevPad = {}, hadPad = false, padName = '', repeat = { dir: '', t: 0 };

  function drive() {
    let throttle = any(KEYS.up) ? 1 : 0, brake = any(KEYS.down) ? 1 : 0;
    let steer = (any(KEYS.right) ? 1 : 0) - (any(KEYS.left) ? 1 : 0);
    let drift = any(KEYS.drift), item = any(KEYS.item);
    const p = pad();
    if (p) {
      const dz = getDeadzone(), tz = cfg.INPUT.triggerDeadzone;
      const ax = applyDeadzone(p.axes[0] || 0, dz);
      const dpad = btn(p, 15) - btn(p, 14);
      if (ax) steer = ax; else if (dpad) steer = dpad;
      const trig = i => { const v = btn(p, i); return v > tz ? v : 0; };
      throttle = Math.max(throttle, trig(7), btn(p, 0) > 0.5 ? 1 : 0);
      brake = Math.max(brake, trig(6), btn(p, 1) > 0.5 ? 1 : 0);
      if (btn(p, 5) > 0.5) drift = true;
      if (btn(p, 2) > 0.5 || btn(p, 4) > 0.5) item = true;
    }
    return { throttle, brake, steer, drift, item };
  }

  // Képkockánként egyszer hívandó. dt a menü-ismétléshez kell.
  function poll(dt) {
    const p = pad();
    const now = {};
    if (p) {
      const dz = Math.max(0.35, getDeadzone());
      const ax = p.axes[0] || 0, ay = p.axes[1] || 0;
      now.up = btn(p, 12) > 0.5 || ay < -dz; now.down = btn(p, 13) > 0.5 || ay > dz;
      now.left = btn(p, 14) > 0.5 || ax < -dz; now.right = btn(p, 15) > 0.5 || ax > dz;
      now.accept = btn(p, 0) > 0.5; now.back = btn(p, 1) > 0.5;
      now.pause = btn(p, 9) > 0.5; now.restart = btn(p, 8) > 0.5; now.reset = btn(p, 3) > 0.5;
      now.item = btn(p, 2) > 0.5 || btn(p, 4) > 0.5;
    }
    const edge = k => !!now[k] && !prevPad[k];
    const out = {
      up: hit(KEYS.up) || edge('up'), down: hit(KEYS.down) || edge('down'),
      left: hit(KEYS.left) || edge('left'), right: hit(KEYS.right) || edge('right'),
      accept: hit(KEYS.accept) || edge('accept'), back: hit(KEYS.back) || edge('back'),
      pause: hit(KEYS.pause) || edge('pause'), restart: hit(KEYS.restart) || edge('restart'),
      reset: hit(KEYS.reset) || edge('reset'), item: hit(KEYS.item) || edge('item'),
      anyKey: pressed.size > 0, padConnected: !!p, padLost: hadPad && !p, padFound: !hadPad && !!p,
      padName: p ? String(p.id || 'kontroller').slice(0, 40) : padName,
      source: pressed.size > 0 ? 'keyboard' : (p && Object.keys(now).some(k => edge(k))) ? 'gamepad' : null,
    };
    // tartott irány ismétlése a menüben (gamepad és billentyűzet)
    const held = now.up || any(KEYS.up) ? 'up' : now.down || any(KEYS.down) ? 'down' : now.left || any(KEYS.left) ? 'left' : now.right || any(KEYS.right) ? 'right' : '';
    if (held && held === repeat.dir) {
      repeat.t += dt;
      if (repeat.t > cfg.INPUT.menuRepeat * 2) { repeat.t -= cfg.INPUT.menuRepeat * 0.5; out[held] = true; }
    } else { repeat.dir = held; repeat.t = 0; }
    prevPad = now;
    hadPad = !!p;
    if (p) padName = out.padName;
    pressed.clear();
    return out;
  }

  return { drive, poll, bindTouch, clear: () => { down.clear(); pressed.clear(); } };
}
