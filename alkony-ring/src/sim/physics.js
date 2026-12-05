// Arcade autófizika, tiszta függvényekkel (Three.js nélkül), fix lépésközzel hívva.
// Állapot: x, z (sík), y (magasság), h (irány, előre = (sin h, cos h)), vx, vz (világsebesség), vy (függőleges).

import { queryTrack, surfaceAt, alongDelta } from './trackmath.js';

export function createKartState(track, startIndex = 0, lateral = 0, stats = null) {
  const idx = ((startIndex % track.count) + track.count) % track.count;
  const s = track.samples[idx];
  return {
    x: s.x - s.tz * lateral, z: s.z + s.tx * lateral, y: s.y, h: Math.atan2(s.tx, s.tz),
    vx: 0, vz: 0, vy: 0, steer: 0,
    hint: idx, surface: 'asphalt', speed: 0, wallHits: 0,
    pitch: 0, roll: 0, along: s.s, forwardOnTrack: 0,
    airborne: false, airTime: 0, maxAir: 0,
    drifting: 0, driftTime: 0, driftTier: 0,
    boostTime: 0, boostMult: 1, boostOverride: false, padCooldown: 0,
    spin: 0, spinAngle: 0, shield: 0, hold: 0,
    stats: stats || { speed: 1, accel: 1, grip: 1, weight: 1 },
    events: [],          // effekteknek és hangoknak; a megjelenítés üríti
  };
}

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export function startBoost(st, time, mult, kind, override = false) {
  const stronger = mult >= st.boostMult || st.boostTime <= 0;
  st.boostTime = Math.max(st.boostTime, time);
  if (stronger) st.boostMult = mult;
  st.boostOverride = st.boostOverride || override;
  st.events.push({ type: kind, time });
}

// Megpördülés (tárgytalálat): rövid ideig irányíthatatlan, erősen lassul.
export function spinOut(st, time) {
  if (st.spin > 0) return false;
  if (st.shield > 0) { st.shield = 0; st.events.push({ type: 'shieldBreak' }); return false; } // a pajzs egy találatot elnyel
  st.spin = time;
  st.drifting = 0; st.driftTime = 0; st.driftTier = 0;
  st.boostTime = 0; st.boostMult = 1; st.boostOverride = false;
  st.events.push({ type: 'spin', time });
  return true;
}

// input: { throttle: 0..1, brake: 0..1, steer: -1..1 (pozitív = jobbra), drift: bool }
export function stepKart(st, input, track, cfg, dt) {
  const P = cfg.PHYSICS, D = cfg.DRIFT, B = cfg.BOOST, A = cfg.AIR, K = st.stats;
  const spinning = st.spin > 0;
  if (st.shield > 0) st.shield = Math.max(0, st.shield - dt);
  if (st.hold > 0) { // visszahelyezés utáni rövid állás
    st.hold = Math.max(0, st.hold - dt);
    input = { throttle: 0, brake: 0, steer: input.steer, drift: false };
  }
  if (spinning) {
    st.spin = Math.max(0, st.spin - dt);
    st.spinAngle += 13 * dt;
    if (st.spin === 0) st.spinAngle = 0;
    input = { throttle: 0, brake: 0, steer: 0, drift: false };
  }
  const fx = Math.sin(st.h), fz = Math.cos(st.h);
  const rx = -fz, rz = fx; // jobbra mutató vektor

  const q0 = queryTrack(track, st.x, st.z, st.hint);
  st.surface = surfaceAt(q0, cfg.TRACK);
  const surf = cfg.SURFACES[st.surface];

  // Boost: a végsebességet és a gyorsulást is megemeli; a nitro a terep lassítását is felülírja
  if (st.boostTime > 0) st.boostTime = Math.max(0, st.boostTime - dt);
  if (st.boostTime === 0) { st.boostMult = 1; st.boostOverride = false; }
  const boosting = st.boostTime > 0;
  const terrain = boosting && st.boostOverride ? Math.max(1, surf.speedMult) : surf.speedMult;
  const maxSp = P.maxSpeed * K.speed * terrain * (boosting ? st.boostMult : 1);

  let vF = st.vx * fx + st.vz * fz;
  let vL = st.vx * rx + st.vz * rz;

  st.steer += (clamp(input.steer, -1, 1) - st.steer) * (1 - Math.exp(-P.steerSmoothing * dt));

  // Drift indítása, töltése és elengedése
  const wantDrift = !!input.drift;
  if (!st.drifting && wantDrift && !st.airborne && Math.abs(input.steer) >= D.minSteer && vF > D.minSpeed) {
    st.drifting = Math.sign(input.steer);
    st.driftTime = 0;
    st.driftTier = 0;
    st.vy = D.hop;
    st.airborne = true;
    st.events.push({ type: 'drift' });
  }
  if (st.drifting) {
    if (st.surface !== 'grass') st.driftTime += dt;
    const tier = st.driftTime >= D.tier2 ? 2 : st.driftTime >= D.tier1 ? 1 : 0;
    if (tier > st.driftTier) { st.driftTier = tier; st.events.push({ type: 'tier', tier }); }
    if (!wantDrift || vF < D.keepSpeed) {
      if (!wantDrift && st.driftTier === 2) startBoost(st, D.boost2, B.mult, 'boost');
      else if (!wantDrift && st.driftTier === 1) startBoost(st, D.boost1, B.mult, 'boost');
      st.drifting = 0;
      st.driftTime = 0;
      st.driftTier = 0;
    }
  }

  // Gáz, fék, tolatás (a levegőben nincs tapadás, így nincs gyorsítás sem)
  const thr = clamp(input.throttle, 0, 1), brk = clamp(input.brake, 0, 1);
  if (!st.airborne) {
    if (spinning) {
      vF *= Math.exp(-2.2 * dt);
    } else if (boosting && vF < maxSp) {
      vF = Math.min(maxSp, vF + B.accel * dt);
    } else if (thr > 0 && vF >= -0.5) {
      const ratio = clamp(vF / maxSp, 0, 1.5);
      const tail = ratio < P.accelTailStart ? 1 : Math.max(P.accelTailMin, (1 - ratio) / (1 - P.accelTailStart));
      if (vF < maxSp) vF = Math.min(maxSp, vF + P.accel * K.accel * tail * thr * dt);
    } else if (thr > 0 && brk === 0) {
      vF = Math.min(0, vF + P.brake * thr * dt); // tolatásból gázra: előbb megáll, aztán előre indul
    }
    if (brk > 0) {
      if (vF > 0.5) vF = Math.max(0, vF - P.brake * brk * dt);
      else vF = Math.max(-P.maxSpeed * P.reverseMax, vF - P.accel * 0.5 * brk * dt);
    }
    if (thr === 0 && brk === 0 && !boosting && !spinning) {
      const d = P.coastDrag * dt;
      vF = Math.abs(vF) <= d ? 0 : vF - Math.sign(vF) * d;
    }
    if (vF > maxSp) vF -= (vF - maxSp) * (1 - Math.exp(-P.overSpeedDrag * dt));
    const grip = (st.drifting ? D.grip : P.grip * K.grip) * surf.gripMult;
    vL *= Math.exp(-grip * dt);
  }

  // Kormányzás: állva nem fordul, nagy sebességnél kevésbé; drift közben a kormány csak az ívet állítja
  const absF = Math.abs(vF);
  const lowSpeed = clamp(absF / P.turnFullAt, 0, 1);
  const highCut = 1 - P.turnHighSpeedCut * clamp(absF / P.maxSpeed, 0, 1);
  const dir = vF >= 0 ? 1 : -1;
  const air = st.airborne && !st.drifting ? A.steer : 1;
  let turn;
  if (st.drifting) {
    const inward = (st.steer * st.drifting + 1) / 2; // 0 = kifelé, 1 = befelé
    turn = st.drifting * (D.turnMin + (D.turnMax - D.turnMin) * inward);
  } else {
    turn = st.steer;
  }
  st.h -= turn * P.turnRate * lowSpeed * highCut * dir * air * dt;

  const nfx = Math.sin(st.h), nfz = Math.cos(st.h);
  st.vx = nfx * vF - nfz * vL;
  st.vz = nfz * vF + nfx * vL;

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
    const nx = q.rx * side, nz = q.rz * side;
    const vOut = st.vx * nx + st.vz * nz;
    if (vOut > 0) {
      st.vx -= (1 + cfg.KART.wallRestitution) * vOut * nx;
      st.vz -= (1 + cfg.KART.wallRestitution) * vOut * nz;
      if (vOut > cfg.KART.impactSpeed) {
        st.vx *= cfg.KART.wallFriction;
        st.vz *= cfg.KART.wallFriction;
        st.events.push({ type: 'wall', speed: vOut });
      }
      st.wallHits++;
    }
    const travel = (Math.sin(st.h) * q.fx + Math.cos(st.h) * q.fz) >= 0 ? 1 : -1;
    const target = Math.atan2(q.fx * travel, q.fz * travel);
    let dh = target - st.h;
    dh = Math.atan2(Math.sin(dh), Math.cos(dh));
    st.h += dh * (1 - Math.exp(-cfg.KART.wallAlign * dt));
    q = queryTrack(track, st.x, st.z, q.index);
  }
  st.hint = q.index;

  // Függőleges mozgás: a talajt követi, de ha a talaj gyorsabban süllyed, mint a szabadesés (ugrató éle), levegőbe kerül
  const ground = q.y;
  if (st.airborne) {
    st.vy -= A.gravity * dt;
    st.y += st.vy * dt;
    st.airTime += dt;
    if (st.y <= ground) {
      const impact = -st.vy;
      st.y = ground;
      st.vy = 0;
      st.airborne = false;
      st.maxAir = Math.max(st.maxAir, st.airTime);
      if (st.airTime > 0.35) st.events.push({ type: 'land', impact, airTime: st.airTime });
      st.airTime = 0;
    }
  } else {
    const vyGround = (ground - st.y) / dt;
    if (vyGround < st.vy - A.gravity * dt - 0.5) {
      st.airborne = true;          // lerepült a talajról, megtartja a függőleges sebességét
      st.vy -= A.gravity * dt;
      st.y += st.vy * dt;
      st.airTime = dt;
    } else {
      st.vy = clamp(vyGround, -20, 20);
      st.y = ground;
    }
  }

  // Boostmező
  if (st.padCooldown > 0) st.padCooldown -= dt;
  if (!st.airborne && st.padCooldown <= 0 && !spinning) {
    for (const pad of track.boostPads || []) {
      if (Math.abs(alongDelta(track, q.along, pad.along)) < B.padLength / 2 && Math.abs(q.lateral) < B.padHalfWidth) {
        startBoost(st, B.padTime, B.padMult, 'pad');
        st.padCooldown = 0.5;
        break;
      }
    }
  }

  const facing = Math.sin(st.h) * q.fx + Math.cos(st.h) * q.fz;
  if (!st.airborne) {
    st.pitch = Math.atan(q.slope) * facing;
    st.roll = Math.atan(q.bank) * facing;
  } else {
    st.pitch *= Math.exp(-2 * dt);
  }
  st.speed = Math.hypot(st.vx, st.vz);
  st.along = q.along;
  st.lateral = q.lateral;
  st.forwardOnTrack = st.vx * q.fx + st.vz * q.fz;
  return st;
}

// Két kart ütközése: kör alakú hitboxok, a könnyebb jobban lepattan.
export function collideKarts(a, b, cfg) {
  const dx = b.x - a.x, dz = b.z - a.z;
  const d = Math.hypot(dx, dz), min = cfg.KART.radius * 2;
  if (d >= min || d < 1e-6 || Math.abs(a.y - b.y) > 1.5) return false;
  const nx = dx / d, nz = dz / d, over = min - d;
  const wa = a.stats.weight, wb = b.stats.weight, sum = wa + wb;
  a.x -= nx * over * (wb / sum); a.z -= nz * over * (wb / sum);
  b.x += nx * over * (wa / sum); b.z += nz * over * (wa / sum);
  const rel = (b.vx - a.vx) * nx + (b.vz - a.vz) * nz;
  if (rel < 0) {
    const j = -(1 + 0.4) * rel / (1 / wa + 1 / wb);
    a.vx -= (j / wa) * nx; a.vz -= (j / wa) * nz;
    b.vx += (j / wb) * nx; b.vz += (j / wb) * nz;
    if (-rel > 3) { a.events.push({ type: 'bump' }); b.events.push({ type: 'bump' }); }
  }
  return true;
}

// Visszahelyezés a legközelebbi pályaközépre, menetirányba fordítva.
export function resetToTrack(st, track) {
  const q = queryTrack(track, st.x, st.z, st.hint);
  const s = track.samples[q.index];
  Object.assign(st, {
    x: s.x, z: s.z, y: s.y, h: Math.atan2(s.tx, s.tz), vx: 0, vz: 0, vy: 0, steer: 0, hint: q.index,
    airborne: false, drifting: 0, driftTime: 0, driftTier: 0, boostTime: 0, boostMult: 1, boostOverride: false,
    spin: 0, spinAngle: 0,
  });
  return st;
}
