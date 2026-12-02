// AI-sofőrök: egy előrébb lévő pont követése a pálya mentén, a görbületből számolt sebességkorláttal.
// Tiszta függvények (Three.js nélkül), így Node-ban is tesztelhetők.
import { queryTrack } from './trackmath.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

// Előre kiszámolt sebességkorlát minden pályamintára a görbület alapján.
export function prepareAiLine(track, cfg) {
  const { samples, count } = track;
  const W = 12;
  const limit = new Float32Array(count);
  const bend = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const a = samples[(i - W + count) % count], b = samples[(i + W) % count];
    const ang = wrap(Math.atan2(b.tx, b.tz) - Math.atan2(a.tx, a.tz));
    bend[i] = ang; // előjeles: negatív = jobbkanyar
    const radius = (2 * W * track.step) / Math.max(Math.abs(ang), 1e-3);
    limit[i] = Math.min(cfg.PHYSICS.maxSpeed * 1.2, Math.sqrt(radius * cfg.AI.cornerGrip));
  }
  // Fékezési távolság: a korlátot visszafelé simítjuk, hogy a kanyar előtt lassítson
  for (let pass = 0; pass < 2; pass++) {
    for (let k = count * 2; k >= 0; k--) {
      const i = k % count, n = (i + 1) % count;
      const v = Math.sqrt(limit[n] ** 2 + 2 * cfg.AI.brakeDecel * track.step);
      if (v < limit[i]) limit[i] = v;
    }
  }
  track.aiLimit = limit;
  track.aiBend = bend;
}

// Kormányérték egy előrébb lévő pont felé (pozitív = jobbra). offset: oldaleltolás méterben.
export function steerToward(st, track, lookahead, offset = 0) {
  const q = queryTrack(track, st.x, st.z, st.hint);
  const idx = (q.index + Math.round(lookahead / track.step)) % track.count;
  const s = track.samples[idx];
  const tx = s.x - s.tz * offset, tz = s.z + s.tx * offset;
  const desired = Math.atan2(tx - st.x, tz - st.z);
  const err = wrap(st.h - desired);
  return { steer: clamp(err * 2.4, -1, 1), err, q, idx };
}

export function createAiBrain(seed, difficulty, cfg) {
  const d = cfg.AI.difficulty[difficulty] || cfg.AI.difficulty.normal;
  let r = seed * 9301 + 49297;
  const rand = () => { r = (r * 9301 + 49297) % 233280; return r / 233280; };
  return {
    offset: (rand() - 0.5) * 6,       // egyéni versenyvonal-eltolás
    wobble: rand() * 6.28,
    speedFactor: d.speed * (0.97 + rand() * 0.05),
    noise: d.noise,
    reaction: d.reaction,
    itemTimer: 0,
    rand,
  };
}

// Egy AI-kart bemenete. rubber: rubber banding szorzó (pl. 1.04 hátul, 0.97 elöl).
export function aiInput(st, brain, track, cfg, dt, rubber = 1) {
  brain.wobble += dt * 0.7;
  const offset = brain.offset + Math.sin(brain.wobble) * brain.noise * 2;
  const look = 9 + st.speed * 0.45;
  const { steer, q, idx } = steerToward(st, track, look, offset);
  const target = track.aiLimit[idx] * brain.speedFactor * rubber;
  const current = st.forwardOnTrack;
  let throttle = 1, brake = 0;
  if (current > target + 2) { throttle = 0; brake = current > target + 6 ? 1 : 0.4; }
  else if (current > target) throttle = 0.3;
  // Drift hosszú kanyarban, ha elég gyors (boostot gyűjt)
  const bend = track.aiBend[q.index];
  const wantDrift = cfg.AI.drift && Math.abs(bend) > 0.35 && st.speed > cfg.DRIFT.minSpeed + 4;
  return { throttle, brake, steer, drift: wantDrift && (st.drifting !== 0 || Math.abs(steer) > 0.4) };
}
