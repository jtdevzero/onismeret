// Tárgyak (tiszta logika): tárgydobozok, rulett, kiosztás helyezés szerint, bomba, olajfolt, nitrokanna.
import { queryTrack } from './trackmath.js';
import { spinOut, startBoost } from './physics.js';

export const ITEM_TYPES = ['bomb', 'oil', 'nitro', 'shield'];
export const ITEM_LABELS = { bomb: 'Szikragömb', oil: 'Olajfolt', nitro: 'Turbó', shield: 'Pajzs' };
export const ITEM_ICONS = { bomb: '☄', oil: '◉', nitro: '⚡', shield: '⬡' };

export function createItems(track, def, cfg) {
  const boxes = [];
  for (const f of def.itemRows || []) {
    const idx = Math.round(f * track.count) % track.count;
    const s = track.samples[idx];
    for (const lat of [-0.33, -0.11, 0.11, 0.33]) {
      const l = lat * s.w;
      boxes.push({ x: s.x - s.tz * l, z: s.z + s.tx * l, y: s.y + 1.1, active: true, timer: 0 });
    }
  }
  return { boxes, projectiles: [], hazards: [], events: [], nextId: 1 };
}

// Kiosztás a helyezés és egy 0..1 véletlenszám alapján.
export function rollItem(place, cfg, r = Math.random()) {
  const row = cfg.ITEMS.table[Math.min(cfg.ITEMS.table.length - 1, Math.max(0, place - 1))];
  let acc = 0;
  const total = row.reduce((a, b) => a + b, 0);
  for (let i = 0; i < row.length; i++) {
    acc += row[i] / total;
    if (r < acc) return ITEM_TYPES[i];
  }
  return ITEM_TYPES[ITEM_TYPES.length - 1];
}

// racer: { id, state, item, rolling, place }
export function useItem(sys, racer, dir, track, cfg) {
  if (!racer.item || racer.rolling > 0) return false;
  const st = racer.state, I = cfg.ITEMS;
  const fx = Math.sin(st.h), fz = Math.cos(st.h);
  const type = racer.item;
  racer.item = null;
  if (type === 'nitro') {
    startBoost(st, I.nitroTime, I.nitroMult, 'nitro', true);
  } else if (type === 'shield') {
    st.shield = I.shieldTime;
  } else if (type === 'bomb') {
    const back = dir === 'back' ? -1 : 1;
    const speed = I.bombSpeed * back + st.forwardOnTrack * 0.3;
    sys.projectiles.push({
      id: sys.nextId++, type: 'bomb', owner: racer.id, x: st.x + fx * 2.5 * back, z: st.z + fz * 2.5 * back, y: st.y + 0.6,
      vx: fx * speed, vz: fz * speed, bounces: 0, life: I.bombLife, hint: st.hint, armed: 0.15,
    });
  } else if (type === 'oil') {
    const forward = dir === 'forward';
    const d = forward ? I.oilThrow : -2.6;
    const x = st.x + fx * d, z = st.z + fz * d;
    const q = queryTrack(track, x, z, st.hint);
    sys.hazards.push({ id: sys.nextId++, type: 'oil', owner: racer.id, x, z, y: q.y + 0.03, life: I.oilLife, armed: forward ? 0 : 0.6 });
  }
  sys.events.push({ type: 'use', item: type, id: racer.id, dir });
  return true;
}

export function updateItems(sys, racers, track, cfg, dt, rand = Math.random) {
  const I = cfg.ITEMS;
  // Dobozok újratöltése és felvétel
  for (const b of sys.boxes) {
    if (!b.active) { b.timer -= dt; if (b.timer <= 0) b.active = true; continue; }
    for (const r of racers) {
      if (r.item || r.rolling > 0) continue;
      const st = r.state;
      if ((st.x - b.x) ** 2 + (st.z - b.z) ** 2 < I.boxRadius ** 2 && Math.abs(st.y + 0.6 - b.y) < 2.5) {
        b.active = false;
        b.timer = I.boxRespawn;
        r.rolling = I.roulette;
        r.pending = rollItem(r.place || 1, cfg, rand());
        sys.events.push({ type: 'pickup', id: r.id });
        break;
      }
    }
  }
  for (const r of racers) {
    if (r.rolling > 0) {
      r.rolling -= dt;
      if (r.rolling <= 0) { r.rolling = 0; r.item = r.pending; r.pending = null; sys.events.push({ type: 'got', id: r.id, item: r.item }); }
    }
  }

  // Bombák: a pálya mentén repülnek, a falról visszapattannak
  for (const p of sys.projectiles) {
    p.life -= dt;
    p.armed -= dt;
    p.x += p.vx * dt;
    p.z += p.vz * dt;
    const q = queryTrack(track, p.x, p.z, p.hint);
    p.hint = q.index;
    p.y = q.y + 0.6;
    // Követi a pálya ívét a kilövéskori oldaltávolságon (különben minden kanyarban a falnak menne)
    if (p.lat === undefined) p.lat = q.lateral;
    const sp = Math.hypot(p.vx, p.vz) || 1, dirSign = (p.vx * q.fx + p.vz * q.fz) >= 0 ? 1 : -1;
    const ti = ((q.index + dirSign * Math.round(10 / track.step)) % track.count + track.count) % track.count;
    const ts = track.samples[ti];
    const tx = ts.x - ts.tz * p.lat - p.x, tz = ts.z + ts.tx * p.lat - p.z, tl = Math.hypot(tx, tz) || 1;
    const k = 1 - Math.exp(-I.bombFollow * dt);
    p.vx += (tx / tl * sp - p.vx) * k;
    p.vz += (tz / tl * sp - p.vz) * k;
    const limit = q.halfWidth + cfg.TRACK.shoulder - 0.5;
    if (Math.abs(q.lateral) > limit) {
      const side = Math.sign(q.lateral), nx = q.rx * side, nz = q.rz * side;
      p.x -= nx * (Math.abs(q.lateral) - limit);
      p.z -= nz * (Math.abs(q.lateral) - limit);
      const vOut = p.vx * nx + p.vz * nz;
      if (vOut > 0) { p.vx -= 2 * vOut * nx; p.vz -= 2 * vOut * nz; p.bounces++; sys.events.push({ type: 'bounce', x: p.x, z: p.z }); }
      if (p.bounces > I.bombBounces) p.life = 0;
    }
    for (const r of racers) {
      if (p.life <= 0) break;
      if (r.id === p.owner && p.armed > 0) continue;
      const st = r.state;
      if ((st.x - p.x) ** 2 + (st.z - p.z) ** 2 < I.hitRadius ** 2) {
        if (spinOut(st, I.bombSpin)) sys.events.push({ type: 'hit', id: r.id, by: p.owner, item: 'bomb', x: p.x, y: p.y, z: p.z });
        p.life = 0;
      }
    }
    if (p.life <= 0) sys.events.push({ type: 'explode', x: p.x, y: p.y, z: p.z });
  }
  sys.projectiles = sys.projectiles.filter(p => p.life > 0);

  // Olajfoltok
  for (const h of sys.hazards) {
    h.life -= dt;
    h.armed -= dt;
    for (const r of racers) {
      if (h.life <= 0) break;
      if (r.id === h.owner && h.armed > 0) continue;
      const st = r.state;
      if (st.airborne) continue;
      if ((st.x - h.x) ** 2 + (st.z - h.z) ** 2 < (I.hitRadius * 1.1) ** 2) {
        if (spinOut(st, I.oilSpin)) sys.events.push({ type: 'hit', id: r.id, by: h.owner, item: 'oil', x: h.x, y: h.y, z: h.z });
        h.life = 0;
      }
    }
  }
  sys.hazards = sys.hazards.filter(h => h.life > 0);
}

// Egyszerű AI-tárgyhasználat: bomba, ha van előtte valaki; olaj, ha van mögötte; nitro egyenesben.
export function aiItemDecision(racer, racers, track) {
  if (!racer.item || racer.rolling > 0) return null;
  const st = racer.state, fx = Math.sin(st.h), fz = Math.cos(st.h);
  let ahead = false, behind = false;
  for (const o of racers) {
    if (o === racer) continue;
    const dx = o.state.x - st.x, dz = o.state.z - st.z, d = Math.hypot(dx, dz);
    if (d > 45 || d < 0.1) continue;
    const dot = (dx * fx + dz * fz) / d;
    if (dot > 0.95 && d < 40) ahead = true;
    if (dot < -0.8 && d < 15) behind = true;
  }
  if (racer.item === 'bomb' && ahead) return 'forward';
  if (racer.item === 'oil' && behind) return 'back';
  if (racer.item === 'shield') return 'forward';
  if (racer.item === 'nitro' && Math.abs(track.aiBend ? track.aiBend[st.hint] : 0) < 0.12 && st.speed > 15) return 'forward';
  return null;
}
