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
  const brain = {
    offset: (rand() - 0.5) * 6,       // egyéni versenyvonal-eltolás
    wobble: rand() * 6.28,
    speedFactor: d.speed * (0.98 + rand() * 0.04),
    noise: d.noise,
    reaction: d.reaction,
    mistakeRate: d.mistake,
    pass: 0,                          // előzés közbeni oldaleltolás (m), simítva
    queue: [],                        // késleltetett gáz/fék döntések (reakcióidő)
    clock: 0,
    mistake: null, mistakeIn: 0,
    slow: 0, reverse: 0, reverseDir: 1, stuckCount: 0, sinceStuck: 0, wantReset: false,
    itemTimer: 0,
    rand,
  };
  brain.mistakeIn = nextMistake(brain, cfg);
  return brain;
}

const nextMistake = (brain, cfg) => (brain.mistakeRate > 0 ? cfg.AI.mistakeEvery / brain.mistakeRate * (0.5 + brain.rand()) : Infinity);

// Előzés: ha közvetlenül előtte, a saját ívén lassabb kart halad, arra az oldalra húzódik, ahol több a hely.
function passTarget(st, q, track, cfg, others) {
  let best = null;
  for (const o of others || []) {
    if (o === st) continue;
    let gap = o.along - q.along;
    if (gap < -track.length / 2) gap += track.length;
    if (gap <= 1 || gap > cfg.AI.passDistance) continue;
    if (Math.abs((o.lateral || 0) - q.lateral) > cfg.AI.passWidth) continue;
    if (o.speed > st.speed + 1.5) continue; // gyorsabb nála: nem kell kerülni
    if (!best || gap < best.gap) best = { gap, lateral: o.lateral || 0 };
  }
  if (!best) return 0;
  const side = best.lateral > 0 ? -1 : best.lateral < 0 ? 1 : (q.lateral >= 0 ? 1 : -1);
  return side * cfg.AI.passOffset;
}

// Egy AI-kart bemenete. others: a többi kart állapota (előzéshez). Gumiszalag nincs.
export function aiInput(st, brain, track, cfg, dt, others = null) {
  brain.clock += dt;
  brain.wobble += dt * 0.7;

  // Elakadás: ha sokáig áll, tolat és ellenkormányoz; többszöri kudarc után látható visszahelyezést kér.
  brain.sinceStuck += dt;
  if (brain.reverse > 0) {
    brain.reverse -= dt;
    if (brain.reverse <= 0) brain.slow = -0.6; // tolatás után kap egy kis időt elindulni
    return { throttle: 0, brake: 1, steer: -brain.reverseDir, drift: false };
  }
  if (st.speed < cfg.AI.stuckSpeed && !(st.spin > 0) && !(st.hold > 0)) brain.slow += dt; else brain.slow = Math.min(0, brain.slow + dt);
  if (brain.slow > cfg.AI.stuckTime) {
    brain.slow = 0;
    brain.stuckCount = brain.sinceStuck < 8 ? brain.stuckCount + 1 : 1;
    brain.sinceStuck = 0;
    if (brain.stuckCount >= cfg.AI.stuckResets) { brain.stuckCount = 0; brain.wantReset = true; }
    else {
      brain.reverse = cfg.AI.reverseTime;
      const s0 = steerToward(st, track, 10, 0).steer;
      brain.reverseDir = s0 >= 0 ? 1 : -1;
      return { throttle: 0, brake: 1, steer: -brain.reverseDir, drift: false };
    }
  }

  // Hibák: néha későn fékez vagy megrándul a kormány (a könnyebb fokozaton gyakrabban)
  brain.mistakeIn -= dt;
  if (brain.mistake) {
    brain.mistake.t -= dt;
    if (brain.mistake.t <= 0) brain.mistake = null;
  } else if (brain.mistakeIn <= 0) {
    brain.mistake = brain.rand() < 0.5 ? { kind: 'late', t: 0.5 + brain.rand() * 0.6 } : { kind: 'swerve', t: 0.35 + brain.rand() * 0.4, dir: brain.rand() < 0.5 ? -1 : 1 };
    brain.mistakeIn = nextMistake(brain, cfg);
  }

  const q0 = queryTrack(track, st.x, st.z, st.hint);
  const want = passTarget(st, q0, track, cfg, others);
  brain.pass += (want - brain.pass) * (1 - Math.exp(-2.5 * dt));
  const half = q0.halfWidth - 1.6;
  const offset = clamp(brain.offset + Math.sin(brain.wobble) * brain.noise * 2 + brain.pass, -half, half);
  const look = 9 + st.speed * 0.45;
  let { steer, q, idx } = steerToward(st, track, look, offset);
  if (brain.mistake && brain.mistake.kind === 'swerve') steer = clamp(steer + brain.mistake.dir * 0.7, -1, 1);

  const target = track.aiLimit[idx] * brain.speedFactor;
  const current = st.forwardOnTrack;
  let throttle = 1, brake = 0;
  if (current > target + 2) { throttle = 0; brake = current > target + 6 ? 1 : 0.4; }
  else if (current > target) throttle = 0.3;
  if (brain.mistake && brain.mistake.kind === 'late') { throttle = 1; brake = 0; } // elnézi a féktávot

  // Reakcióidő: a gáz/fék döntés késve érvényesül (a kormány nem, különben nem találna vissza az ívre)
  if (brain.reaction > 0) {
    brain.queue.push({ at: brain.clock + brain.reaction, throttle, brake });
    let cur = null;
    while (brain.queue.length && brain.queue[0].at <= brain.clock) cur = brain.queue.shift();
    if (cur) brain.last = cur;
    if (brain.last) { throttle = brain.last.throttle; brake = brain.last.brake; }
  }

  // Drift hosszú kanyarban, ha elég gyors (boostot gyűjt)
  const bend = track.aiBend[q.index];
  const wantDrift = cfg.AI.drift && Math.abs(bend) > 0.35 && st.speed > cfg.DRIFT.minSpeed + 4;
  return { throttle, brake, steer, drift: wantDrift && (st.drifting !== 0 || Math.abs(steer) > 0.4) };
}
