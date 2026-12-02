// M1 tesztek: pályageometria és arcade fizika (Node, böngésző nélkül).
// Futtatás: node --test kart-racer/tests/*.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildTrack, queryTrack, surfaceAt } from '../src/host/trackmath.js';
import { createKartState, stepKart } from '../src/host/physics.js';
import * as cfg from '../src/shared/config.js';

const def = JSON.parse(readFileSync(new URL('../assets/tracks/track01.json', import.meta.url), 'utf8'));
const track = buildTrack(def, cfg.TRACK.sampleSpacing);
const DT = 1 / cfg.SIM_HZ;
const run = (st, input, seconds) => { for (let i = 0; i < seconds * cfg.SIM_HZ; i++) stepKart(st, input, track, cfg, DT); return st; };

test('a pálya zárt, ésszerű hosszú, és nem fedi önmagát', () => {
  assert.ok(track.length > 800 && track.length < 1400, `hossz: ${track.length}`);
  const S = track.samples, n = track.count;
  const corridor = 2 * (8 + cfg.TRACK.shoulder) + 4;
  for (let i = 0; i < n; i += 3) {
    for (let j = i + 1; j < n; j += 3) {
      if (Math.min(j - i, n - (j - i)) < 90) continue;
      const d = Math.hypot(S[i].x - S[j].x, S[i].z - S[j].z);
      assert.ok(d > corridor, `túl közel kerül két pályarész (${i}, ${j}): ${d.toFixed(1)} m`);
    }
  }
  const first = S[0], last = S[n - 1];
  assert.ok(Math.hypot(first.x - last.x, first.z - last.z) < 2 * track.step + 0.01, 'a kör nem zárt');
});

test('a pályaközépen az oldaltávolság nulla, a felület aszfalt', () => {
  for (const i of [0, 100, 400, 777]) {
    const s = track.samples[i];
    const q = queryTrack(track, s.x, s.z, -1);
    assert.ok(Math.abs(q.lateral) < 0.05, `lateral ${q.lateral}`);
    assert.equal(surfaceAt(q, cfg.TRACK), 'asphalt');
  }
});

test('aszfalton gyorsan eléri a végsebesség 80%-át, de nem lépi túl', () => {
  const st = createKartState(track, 0);
  run(st, { throttle: 1, brake: 0, steer: 0 }, 2.0);
  assert.ok(st.speed > 0.6 * cfg.PHYSICS.maxSpeed, `2 mp után: ${st.speed.toFixed(1)}`);
  run(st, { throttle: 1, brake: 0, steer: 0 }, 3.0);
  assert.ok(st.speed <= cfg.PHYSICS.maxSpeed + 0.01, `túllépte: ${st.speed}`);
});

test('a fű érezhetően lassít', () => {
  const st = createKartState(track, 20);
  const s = track.samples[20];
  // a kartot a füves sávba tesszük, a pályával párhuzamosan
  st.x += -s.tz * (s.w / 2 + 5);
  st.z += s.tx * (s.w / 2 + 5);
  st.vx = s.tx * cfg.PHYSICS.maxSpeed;
  st.vz = s.tz * cfg.PHYSICS.maxSpeed;
  run(st, { throttle: 1, brake: 0, steer: 0 }, 1.5);
  assert.equal(st.surface, 'grass');
  assert.ok(st.speed < 0.6 * cfg.PHYSICS.maxSpeed, `fűn: ${st.speed.toFixed(1)}`);
});

test('a jobbra kormányzás a jobb oldal felé viszi a kartot', () => {
  const st = createKartState(track, 0);
  const s = track.samples[0];
  run(st, { throttle: 1, brake: 0, steer: 0 }, 1);
  run(st, { throttle: 1, brake: 0, steer: 1 }, 0.5);
  const lateral = (st.x - s.x) * -s.tz + (st.z - s.z) * s.tx;
  assert.ok(lateral > 0.5, `oldaltávolság: ${lateral.toFixed(2)}`);
});

test('a falnak hajtva nem akad be, és tovább lehet menni', () => {
  const st = createKartState(track, 30);
  st.h -= 0.5; // kb. 30°-kal jobbra, a fal felé fordítva
  const start = st.along ?? 30;
  run(st, { throttle: 1, brake: 0, steer: 0 }, 3.0); // egyenesen a falnak, gázt nyomva
  assert.ok(st.wallHits > 0, 'nem érte el a falat');
  const q = queryTrack(track, st.x, st.z, st.hint);
  assert.ok(Math.abs(q.lateral) <= q.halfWidth + cfg.TRACK.shoulder, 'átment a falon');
  assert.ok(st.speed > 5, `a fal mentén megállt: ${st.speed.toFixed(1)}`);
  const slid = (st.along - start + track.length) % track.length;
  assert.ok(slid > 15, `nem csúszik a fal mentén: ${slid.toFixed(1)} m`);
  const latAtWall = q.lateral;
  run(st, { throttle: 1, brake: 0, steer: -1 }, 0.6); // elkormányoz a faltól
  run(st, { throttle: 1, brake: 0, steer: 0 }, 1.5);
  const q2 = queryTrack(track, st.x, st.z, st.hint);
  assert.ok(q2.lateral < latAtWall - 3, `nem jön el a faltól: ${latAtWall.toFixed(1)} → ${q2.lateral.toFixed(1)}`);
});

test('állva nem fordul a kart', () => {
  const st = createKartState(track, 0);
  const h0 = st.h;
  run(st, { throttle: 0, brake: 0, steer: 1 }, 1);
  assert.ok(Math.abs(st.h - h0) < 1e-6);
});
