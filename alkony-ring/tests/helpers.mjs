// Közös segédek a Node-tesztekhez: pálya betöltése, futam létrehozása, egyszerű „tesztpilóta”.
import fs from 'node:fs';
import * as CFG from '../src/config.js';
import { buildTrack } from '../src/sim/trackmath.js';
import { prepareAiLine, steerToward } from '../src/sim/ai.js';
import { createSession } from '../src/sim/session.js';

export const cfg = JSON.parse(JSON.stringify({ ...CFG }));
export const DT = 1 / cfg.SIM_HZ;
export const def = JSON.parse(fs.readFileSync(new URL('../assets/track/alkony-ring.json', import.meta.url), 'utf8'));
export const track = buildTrack(def, cfg.TRACK.sampleSpacing);
prepareAiLine(track, cfg);

export const newSession = (mode, extra = {}) => createSession({
  mode, track, def, cfg, laps: 3, difficulty: 'normal', items: false, seed: 1,
  player: { id: 'p1', name: 'Teszt', char: 'nyx' },
  opponents: [1, 2, 3].map(i => ({ id: 'ai' + i, name: 'Gép ' + i, char: 'byte' })),
  ...extra,
});

// Tesztpilóta: a pálya közepét követi, a kanyartempóhoz igazítja a gázt (drift nélkül).
export function pilot(session, speedFactor = 0.9) {
  const st = session.player.state;
  const s = steerToward(st, track, 9 + st.speed * 0.45, 0);
  const target = track.aiLimit[s.idx] * speedFactor;
  const v = st.forwardOnTrack;
  return { throttle: v > target ? 0 : 1, brake: v > target + 4 ? 1 : 0, steer: s.steer, drift: false, item: false, reset: false };
}

// Lépteti a futamot, amíg a feltétel nem teljesül (vagy el nem fogy az idő). Visszaadja a lépések számát.
export function runUntil(session, cond, { seconds = 120, input = s => pilot(s), onStep = null } = {}) {
  const max = Math.round(seconds / DT);
  for (let n = 0; n < max; n++) {
    session.step(input(session, n));
    for (const r of session.race.racers) r.state.events.length = 0;
    if (onStep) onStep(session, n);
    if (cond(session)) return n + 1;
  }
  return -1;
}

export const skipCountdown = session => runUntil(session, s => s.race.phase === 'race', { seconds: 5, input: () => ({ throttle: 0, brake: 0, steer: 0, drift: false }) });
