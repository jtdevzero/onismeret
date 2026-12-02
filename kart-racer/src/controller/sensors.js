// Telefon mint mozgásvezérlő: kormányzás döntéssel és gesztusfelismerés a gyorsulásmérőből.
// A mag (MotionCore) tiszta logika, Node-ban is tesztelhető; a bindMotion() köti a böngésző eseményeire.
//
// Elv: az accelerationIncludingGravity aluláteresztő szűrésével becsüljük a gravitációt (g), a maradék a
// lineáris gyorsulás (a). A kormány a g vektor szöge a kijelző síkjában a kalibrált nullponthoz képest.
// Mivel iOS-en az egész vektor előjele fordított, a szögkülönbség és az a·g szorzat platformtól független;
// csak a kijelzőre merőleges (előre/hátra) tengely előjele függ a platformtól, ezt a pushSign adja.

const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const DEG = Math.PI / 180;

export class MotionCore {
  constructor(cfg, { pushSign = -1, invert = false } = {}) {
    this.cfg = cfg;
    this.g = null;
    this.neutral = null;
    this.steer = 0;
    this.rawSteer = 0;
    this.pushSign = pushSign;   // Android: előre lökésnél negatív z; iOS: pozitív
    this.invert = invert;
    this.lastGesture = -1e9;
    this.freezeUntil = -1e9;
    this.sensitivity = 1;
  }
  angle() { return this.g ? Math.atan2(this.g[1], this.g[0]) : 0; }
  calibrate() { if (this.g) this.neutral = this.angle(); return this.neutral !== null; }

  // sample: accelerationIncludingGravity {x,y,z} m/s², t: másodperc. Visszatér: gesztus neve vagy null.
  feed(sample, t) {
    const C = this.cfg, k = C.gravityFilter;
    const v = [sample.x || 0, sample.y || 0, sample.z || 0];
    if (!this.g) this.g = v.slice();
    else for (let i = 0; i < 3; i++) this.g[i] = this.g[i] * k + v[i] * (1 - k);
    const a = [v[0] - this.g[0], v[1] - this.g[1], v[2] - this.g[2]];
    if (this.neutral === null) this.neutral = this.angle();

    // Kormány: a döntés szöge a nullponthoz képest, holtjátékkal és simítással
    if (t >= this.freezeUntil) {
      let d = wrap(this.angle() - this.neutral) / DEG;
      if (this.invert) d = -d;
      const sign = Math.sign(d), mag = Math.max(0, Math.abs(d) - C.deadzone);
      const target = clamp(sign * mag / (C.maxTilt / this.sensitivity - C.deadzone), -1, 1);
      this.rawSteer = target;
      this.steer += (target - this.steer) * C.smoothing;
    }

    // Gesztusok: hirtelen gyorsulás a gravitációval ellentétes irányba (rántás fel) vagy a kijelzőre merőlegesen
    if (t - this.lastGesture < C.gestureCooldown) return null;
    const gl = Math.hypot(...this.g) || 1;
    const lift = (a[0] * this.g[0] + a[1] * this.g[1] + a[2] * this.g[2]) / gl;
    const push = a[2] * this.pushSign;
    let gesture = null;
    if (lift > C.liftThreshold && Math.abs(lift) >= Math.abs(a[2])) gesture = 'up';
    else if (push > C.pushThreshold) gesture = 'forward';
    else if (-push > C.pushThreshold) gesture = 'back';
    if (gesture) {
      this.lastGesture = t;
      this.freezeUntil = t + C.steerFreeze; // a rántás ne rántsa félre a kormányt
    }
    return gesture;
  }
}

export const isIOS = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

// iOS 13+: a mozgásérzékelőhöz gombnyomásra kért engedély kell (HTTPS-en).
export async function requestMotionPermission() {
  const DM = globalThis.DeviceMotionEvent;
  if (DM && typeof DM.requestPermission === 'function') {
    try { return (await DM.requestPermission()) === 'granted'; } catch { return false; }
  }
  return 'DeviceMotionEvent' in globalThis;
}

// Böngészőesemények bekötése. onGesture(gesture) hívódik gesztusnál. Visszaad: leállító függvény.
export function bindMotion(core, onGesture, onFirstSample) {
  let seen = false;
  const handler = e => {
    const g = e.accelerationIncludingGravity;
    if (!g || g.x === null) return;
    if (!seen) { seen = true; onFirstSample && onFirstSample(); }
    const gesture = core.feed(g, performance.now() / 1000);
    if (gesture) onGesture(gesture);
  };
  window.addEventListener('devicemotion', handler);
  return () => window.removeEventListener('devicemotion', handler);
}
