// Billentyűzet és gamepad a hoston (fejlesztéshez és telefon nélküli teszthez).
// Kimenet: { throttle, brake, steer (pozitív = jobbra), drift, reset }

const KEYS = {
  up: ['ArrowUp', 'KeyW'],
  down: ['ArrowDown', 'KeyS'],
  left: ['ArrowLeft', 'KeyA'],
  right: ['ArrowRight', 'KeyD'],
  reset: ['KeyR'],
  drift: ['Space', 'ShiftLeft', 'ShiftRight'],
};

export function createInput(target = window) {
  const down = new Set();
  let resetPressed = false;
  const isGameKey = code => Object.values(KEYS).some(list => list.includes(code));
  target.addEventListener('keydown', e => {
    if (isGameKey(e.code)) e.preventDefault();
    if (KEYS.reset.includes(e.code) && !e.repeat) resetPressed = true;
    down.add(e.code);
  });
  target.addEventListener('keyup', e => down.delete(e.code));
  target.addEventListener('blur', () => down.clear());

  const any = list => list.some(k => down.has(k));

  function read() {
    let throttle = any(KEYS.up) ? 1 : 0;
    let brake = any(KEYS.down) ? 1 : 0;
    let steer = (any(KEYS.right) ? 1 : 0) - (any(KEYS.left) ? 1 : 0);
    let drift = any(KEYS.drift);
    let reset = resetPressed;
    resetPressed = false;

    // Első csatlakoztatott gamepad: bal kar = kormány, A/RT = gáz, B/LT = fék, RB/X = drift, Y = vissza a pályára
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    for (const p of pads) {
      if (!p) continue;
      const ax = Math.abs(p.axes[0]) > 0.12 ? p.axes[0] : 0;
      if (ax) steer = ax;
      const btn = i => (p.buttons[i] ? p.buttons[i].value : 0);
      throttle = Math.max(throttle, btn(0), btn(7));
      brake = Math.max(brake, btn(1), btn(6));
      if (btn(3) > 0.5) reset = true;
      if (btn(5) > 0.5 || btn(2) > 0.5) drift = true;
      break;
    }
    return { throttle, brake, steer, drift, reset };
  }

  return { read };
}
