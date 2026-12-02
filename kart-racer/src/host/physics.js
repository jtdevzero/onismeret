// Arcade autófizika, tiszta függvényekkel (Three.js nélkül), fix lépésközzel hívva.
// Állapot: x, z (sík), y (magasság), h (irány, előre = (sin h, cos h)), vx, vz (világsebesség), steer.

import { queryTrack, surfaceAt } from './trackmath.js';

export function createKartState(track, startIndex = 0) {
  const s = track.samples[startIndex];
  return {
    x: s.x, z: s.z, y: s.y, h: Math.atan2(s.tx, s.tz),
    vx: 0, vz: 0, steer: 0,
    hint: startIndex, surface: 'asphalt', speed: 0, wallHits: 0,
    pitch: 0, roll: 0,
  };
}

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// input: { throttle: 0..1, brake: 0..1, steer: -1..1 (pozitív = jobbra) }
export function stepKart(st, input, track, cfg, dt) {
  const P = cfg.PHYSICS;
  const fx = Math.sin(st.h), fz = Math.cos(st.h);
  const rx = -fz, rz = fx; // jobbra mutató vektor

  // Felület az aktuális helyen
  const q0 = queryTrack(track, st.x, st.z, st.hint);
  const surf = cfg.SURFACES[surfaceAt(q0, cfg.TRACK)];
  st.surface = surfaceAt(q0, cfg.TRACK);
  const maxSp = P.maxSpeed * surf.speedMult;

  // Sebesség felbontása előre és oldalirányú részre
  let vF = st.vx * fx + st.vz * fz;
  let vL = st.vx * rx + st.vz * rz;

  // Kormány simítása (billentyűzetnél ne rántson)
  st.steer += (clamp(input.steer, -1, 1) - st.steer) * (1 - Math.exp(-P.steerSmoothing * dt));

  // Gáz, fék, tolatás
  const thr = clamp(input.throttle, 0, 1), brk = clamp(input.brake, 0, 1);
  if (thr > 0 && vF >= -0.5) {
    const ratio = clamp(vF / maxSp, 0, 1.5);
    const tail = ratio < P.accelTailStart
      ? 1
      : Math.max(P.accelTailMin, (1 - ratio) / (1 - P.accelTailStart));
    if (vF < maxSp) vF = Math.min(maxSp, vF + P.accel * tail * thr * dt);
  }
  if (brk > 0) {
    if (vF > 0.5) vF = Math.max(0, vF - P.brake * brk * dt);
    else vF = Math.max(-P.maxSpeed * P.reverseMax, vF - P.accel * 0.5 * brk * dt);
  }
  if (thr === 0 && brk === 0) {
    const d = P.coastDrag * dt;
    vF = Math.abs(vF) <= d ? 0 : vF - Math.sign(vF) * d;
  }
  // Ha a felület lassabb (fűre hajtott), gyorsan visszaesik a határra
  if (vF > maxSp) vF -= (vF - maxSp) * (1 - Math.exp(-P.overSpeedDrag * dt));

  // Tapadás: az oldalirányú sebesség csillapodik
  vL *= Math.exp(-P.grip * surf.gripMult * dt);

  // Kormányzás: állva nem fordul, nagy sebességnél kevésbé
  const absF = Math.abs(vF);
  const lowSpeed = clamp(absF / P.turnFullAt, 0, 1);
  const highCut = 1 - P.turnHighSpeedCut * clamp(absF / P.maxSpeed, 0, 1);
  const dir = vF >= 0 ? 1 : -1;
  st.h -= st.steer * P.turnRate * lowSpeed * highCut * dir * dt;

  // Új irány szerint vissza világsebességbe
  const nfx = Math.sin(st.h), nfz = Math.cos(st.h);
  const nrx = -nfz, nrz = nfx;
  st.vx = nfx * vF + nrx * vL;
  st.vz = nfz * vF + nrz * vL;

  // Mozgás
  st.x += st.vx * dt;
  st.z += st.vz * dt;

  // Falak: a pályagörbétől mért távolság korlátja
  let q = queryTrack(track, st.x, st.z, q0.index);
  const limit = q.halfWidth + cfg.TRACK.shoulder - cfg.KART.radius;
  if (Math.abs(q.lateral) > limit) {
    const side = Math.sign(q.lateral);
    const over = Math.abs(q.lateral) - limit;
    st.x -= q.rx * side * over;
    st.z -= q.rz * side * over;
    const nx = q.rx * side, nz = q.rz * side; // kifelé mutató normális
    const vOut = st.vx * nx + st.vz * nz;
    if (vOut > 0) {
      st.vx -= (1 + cfg.KART.wallRestitution) * vOut * nx;
      st.vz -= (1 + cfg.KART.wallRestitution) * vOut * nz;
      // Csak valódi ütközés lassít; a fal mentén csúszás nem fékez le
      if (vOut > cfg.KART.impactSpeed) {
        st.vx *= cfg.KART.wallFriction;
        st.vz *= cfg.KART.wallFriction;
      }
      st.wallHits++;
    }
    // A kart a fal irányába fordul, hogy végig tudjon csúszni rajta (nem akad be)
    const travel = (Math.sin(st.h) * q.fx + Math.cos(st.h) * q.fz) >= 0 ? 1 : -1;
    const target = Math.atan2(q.fx * travel, q.fz * travel);
    let dh = target - st.h;
    dh = Math.atan2(Math.sin(dh), Math.cos(dh));
    st.h += dh * (1 - Math.exp(-cfg.KART.wallAlign * dt));
    q = queryTrack(track, st.x, st.z, q.index);
  }

  // Talajkövetés: magasság és dőlés a pályából
  st.hint = q.index;
  st.y = q.y;
  const along = st.vx * q.fx + st.vz * q.fz;
  const facing = Math.sin(st.h) * q.fx + Math.cos(st.h) * q.fz;
  st.pitch = Math.atan(q.slope) * facing;
  st.roll = Math.atan(q.bank) * facing;
  st.speed = Math.hypot(st.vx, st.vz);
  st.along = q.along;
  st.forwardOnTrack = along;
  return st;
}

// Visszahelyezés a legközelebbi pályaközépre, menetirányba fordítva.
export function resetToTrack(st, track) {
  const q = queryTrack(track, st.x, st.z, st.hint);
  const s = track.samples[q.index];
  Object.assign(st, { x: s.x, z: s.z, y: s.y, h: Math.atan2(s.tx, s.tz), vx: 0, vz: 0, steer: 0, hint: q.index });
  return st;
}
