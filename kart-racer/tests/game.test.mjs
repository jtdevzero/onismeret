// M3–M6 tesztek: szenzorok és gesztusok, verseny (körök, levágás, helyezés), AI, tárgyak.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildTrack } from '../src/host/trackmath.js';
import { createKartState, stepKart } from '../src/host/physics.js';
import { prepareAiLine, createAiBrain, aiInput } from '../src/host/ai.js';
import { gridSlots, createRace, updateRace, results } from '../src/host/race.js';
import { createItems, updateItems, useItem, rollItem } from '../src/host/items.js';
import { MotionCore } from '../src/controller/sensors.js';
import { makeRoomCode, normalizeCode } from '../src/shared/net.js';
import { CHARACTERS } from '../src/shared/characters.js';
import * as cfg from '../src/shared/config.js';

const def = JSON.parse(readFileSync(new URL('../assets/tracks/track01.json', import.meta.url), 'utf8'));
const track = buildTrack(def, cfg.TRACK.sampleSpacing);
prepareAiLine(track, cfg);
const DT = 1 / cfg.SIM_HZ;

// ---------- Szenzorok ----------
const G = 9.81;
const feedSteady = (core, x, y, z, t0, secs = 0.5) => { let t = t0; for (let i = 0; i < secs * 60; i++) { core.feed({ x, y, z }, t); t += 1 / 60; } return t; };
const tilt = deg => [G * Math.cos(deg * Math.PI / 180), G * Math.sin(deg * Math.PI / 180), 0];

test('szenzor: a telefon jobbra döntése jobbra kormányoz, a teljes kitérés ±1', () => {
  const core = new MotionCore(cfg.SENSORS);
  let t = feedSteady(core, ...tilt(0), 0);
  core.calibrate();
  t = feedSteady(core, ...tilt(20), t, 1);
  assert.ok(core.steer > 0.4 && core.steer < 0.7, `20°: ${core.steer.toFixed(2)}`);
  t = feedSteady(core, ...tilt(60), t, 1);
  assert.ok(core.steer > 0.97, `60°: ${core.steer.toFixed(2)}`);
  t = feedSteady(core, ...tilt(-20), t, 1);
  assert.ok(core.steer < -0.4, `-20°: ${core.steer.toFixed(2)}`);
  feedSteady(core, ...tilt(2), t, 1);
  assert.ok(Math.abs(core.steer) < 0.02, `holtjáték: ${core.steer.toFixed(3)}`);
});

test('szenzor: iOS-en fordított előjelű adatokkal is ugyanúgy kormányoz', () => {
  const a = new MotionCore(cfg.SENSORS), b = new MotionCore(cfg.SENSORS);
  let t = feedSteady(a, ...tilt(0), 0); feedSteady(b, ...tilt(0).map(v => -v), 0);
  a.calibrate(); b.calibrate();
  t = feedSteady(a, ...tilt(15), t, 1); feedSteady(b, ...tilt(15).map(v => -v), t - 1, 1);
  assert.ok(Math.abs(a.steer - b.steer) < 1e-6, `${a.steer} vs ${b.steer}`);
});

test('szenzor: felrántás = up, előre lökés = forward, hátra rántás = back, közben szünet', () => {
  const core = new MotionCore(cfg.SENSORS, { pushSign: -1 });
  let t = feedSteady(core, ...tilt(0), 0);
  core.calibrate();
  // felrántás: gyorsulás a gravitáció (felfelé mutató reakció) irányában
  assert.equal(core.feed({ x: G + 16, y: 0, z: 0 }, t), 'up');
  t = feedSteady(core, ...tilt(0), t + 0.01, 0.6);
  assert.equal(core.feed({ x: G, y: 0, z: -16 }, t), 'forward');
  assert.equal(core.feed({ x: G, y: 0, z: 16 }, t + 0.05), null, 'a szünetben nem süthet el újra');
  t = feedSteady(core, ...tilt(0), t + 0.01, 0.6);
  assert.equal(core.feed({ x: G, y: 0, z: 16 }, t), 'back');
  t = feedSteady(core, ...tilt(0), t + 0.01, 0.6);
  assert.equal(core.feed({ x: G + 3, y: 0, z: 2 }, t), null, 'kis mozgás nem gesztus');
});

test('szenzor: gesztus után rövid ideig nem változik a kormány', () => {
  const core = new MotionCore(cfg.SENSORS, { pushSign: -1 });
  let t = feedSteady(core, ...tilt(0), 0);
  core.calibrate();
  const before = core.steer;
  core.feed({ x: G, y: 0, z: -18 }, t);
  core.feed({ x: G * Math.cos(0.6), y: G * Math.sin(0.6), z: 0 }, t + 0.05);
  assert.equal(core.steer, before);
});

// ---------- Hálózat segédfüggvényei ----------
test('szobakód: 4 betű, kétértelmű betűk nélkül; normalizálás', () => {
  for (let i = 0; i < 50; i++) assert.match(makeRoomCode(), /^[A-HJ-NP-Z]{4}$/);
  assert.equal(normalizeCode(' ab-c d9 '), 'ABCD');
});

// ---------- Verseny ----------
function setupRace(n = 8) {
  const grid = gridSlots(track, n, cfg);
  const racers = grid.map((g, i) => ({ id: `r${i}`, name: `R${i}`, char: CHARACTERS[i].id, human: i === n - 1, state: createKartState(track, g.index, g.lateral, CHARACTERS[i].stats), brain: createAiBrain(i + 1, 'nehez', cfg) }));
  const race = createRace(track, racers.map(r => ({ id: r.id, name: r.name, char: r.char, human: r.human, state: r.state })), cfg);
  return { racers, race };
}

test('rajtrács: mindenki a rajtvonal mögött, a pályán, átfedés nélkül', () => {
  const grid = gridSlots(track, 8, cfg);
  const pos = grid.map(g => createKartState(track, g.index, g.lateral));
  for (const p of pos) assert.ok(p.along > track.length - 40, `along ${p.along}`);
  for (let i = 0; i < pos.length; i++) for (let j = i + 1; j < pos.length; j++) assert.ok(Math.hypot(pos[i].x - pos[j].x, pos[i].z - pos[j].z) > 2.5);
});

test('rajt: a „2” és „1” között nyomott gáz rajtboostot ad, a korai gáz lefullaszt', () => {
  const { race } = setupRace(3);
  const inputs = new Map();
  for (let t = 0; t < cfg.RACE.countdown + DT; t += DT) {
    inputs.set('r0', { throttle: t > 0.2 ? 1 : 0 });
    inputs.set('r1', { throttle: t > 1.4 ? 1 : 0 });
    inputs.set('r2', { throttle: 0 });
    updateRace(race, track, cfg, DT, inputs);
  }
  assert.equal(race.phase, 'race');
  assert.ok(race.events.some(e => e.type === 'startBoost' && e.id === 'r1'));
  assert.ok(race.events.some(e => e.type === 'stall' && e.id === 'r0'));
  assert.ok(!race.events.some(e => e.id === 'r2'));
});

test('AI: a nehéz AI 3 kört megtesz, a helyezések egyediek, az eredménylista teljes', () => {
  const { racers, race } = setupRace(4);
  race.phase = 'race';
  race.racers.forEach(r => { r.human = false; });
  const inputs = new Map();
  for (let i = 0; i < 260 * cfg.SIM_HZ && race.phase === 'race'; i++) {
    for (const r of racers) { const inp = aiInput(r.state, r.brain, track, cfg, DT); inputs.set(r.id, inp); stepKart(r.state, inp, track, cfg, DT); }
    updateRace(race, track, cfg, DT, inputs);
  }
  assert.equal(race.phase, 'results', 'nem ért véget a futam');
  const finished = race.racers.filter(r => r.finished);
  assert.ok(finished.length >= 1, 'senki nem ért célba');
  const places = race.racers.map(r => r.place).sort();
  assert.deepEqual(places, [1, 2, 3, 4]);
  const best = Math.min(...finished.map(r => r.finishTime));
  assert.ok(best > 100 && best < 220, `győztes idő: ${best.toFixed(1)} mp`);
  assert.equal(results(race).length, 4);
});

test('levágás: ha kihagy ellenőrzőpontokat, nem kap kört', () => {
  const { racers, race } = setupRace(1);
  race.phase = 'race';
  const r = race.racers[0];
  const jump = along => { const s = track.samples[Math.round(along / track.step) % track.count]; r.state.along = s.s; updateRace(race, track, cfg, DT, new Map()); };
  jump(5);                   // átlépi a rajtvonalat: 1. kör
  assert.equal(r.lap, 1);
  jump(track.length * 0.5);  // „teleportál” a pálya felére (kihagyott pontok)
  jump(track.length - 3);
  jump(4);
  assert.equal(r.lap, 1, 'levágással nem járhat kör');
});

// ---------- Tárgyak ----------
test('tárgyak: kiosztási tábla – az első helyen többnyire olaj, az utolsón többnyire nitro', () => {
  const count = (place, type) => { let n = 0; for (let i = 0; i < 1000; i++) if (rollItem(place, cfg, i / 1000) === type) n++; return n; };
  assert.ok(count(1, 'oil') > 600);
  assert.ok(count(8, 'nitro') > 500);
});

test('tárgyak: a dobozt felvéve rulett után tárgyat kap, a doboz 3 mp múlva visszajön', () => {
  const items = createItems(track, def, cfg);
  const b = items.boxes[0];
  const st = createKartState(track, 0);
  st.x = b.x; st.z = b.z; st.y = b.y - 1;
  const r = { id: 'a', state: st, item: null, rolling: 0, place: 8 };
  updateItems(items, [r], track, cfg, DT, () => 0.99);
  assert.ok(r.rolling > 0 && !b.active);
  for (let i = 0; i < 70; i++) updateItems(items, [r], track, cfg, DT);
  assert.equal(r.item, 'nitro');
  for (let i = 0; i < 3 * 60; i++) updateItems(items, [{ ...r, state: createKartState(track, 400), item: 'x' }], track, cfg, DT);
  assert.ok(b.active, 'a doboz nem jött vissza');
});

test('tárgyak: a bomba eltalálja az előtte lévőt, aki megpördül; a nitro boostot ad', () => {
  const items = createItems(track, def, cfg);
  const a = { id: 'a', state: createKartState(track, 300), item: 'bomb', rolling: 0 };
  const b = { id: 'b', state: createKartState(track, 330), item: null, rolling: 0 };
  assert.ok(useItem(items, a, 'forward', track, cfg));
  let hit = false;
  for (let i = 0; i < 120 && !hit; i++) { updateItems(items, [a, b], track, cfg, DT); hit = b.state.spin > 0; }
  assert.ok(hit, 'a bomba nem talált');
  assert.ok(items.events.some(e => e.type === 'hit' && e.id === 'b' && e.by === 'a'));
  a.item = 'nitro';
  useItem(items, a, 'forward', track, cfg);
  assert.ok(a.state.boostTime > 0 && a.state.boostOverride);
});

test('tárgyak: a hátra dobott olajfolton a mögötte jövő megcsúszik, a dobó nem', () => {
  const items = createItems(track, def, cfg);
  const a = { id: 'a', state: createKartState(track, 300), item: 'oil', rolling: 0 };
  useItem(items, a, 'back', track, cfg);
  updateItems(items, [a], track, cfg, DT);
  assert.equal(a.state.spin, 0, 'a saját olaján nem csúszhat meg azonnal');
  const b = { id: 'b', state: createKartState(track, 290), item: null, rolling: 0 };
  b.state.vx = Math.sin(b.state.h) * 20; b.state.vz = Math.cos(b.state.h) * 20;
  let hit = false;
  for (let i = 0; i < 120 && !hit; i++) { stepKart(b.state, { throttle: 1, brake: 0, steer: 0 }, track, cfg, DT); updateItems(items, [b], track, cfg, DT); hit = b.state.spin > 0; }
  assert.ok(hit, 'nem csúszott meg az olajon');
});

// ---------- Minden pálya ----------
const index = JSON.parse(readFileSync(new URL('../assets/tracks/index.json', import.meta.url), 'utf8'));
for (const t of index) {
  test(`pálya: ${t.name} – zárt, nem fedi önmagát, az AI végigmegy rajta`, () => {
    const d = JSON.parse(readFileSync(new URL(`../assets/tracks/${t.file}`, import.meta.url), 'utf8'));
    const tr = buildTrack(d, cfg.TRACK.sampleSpacing);
    prepareAiLine(tr, cfg);
    assert.equal(tr.theme, t.theme);
    assert.ok(tr.length > 800 && tr.length < 1500, `hossz ${tr.length}`);
    const S = tr.samples, n = tr.count, corridor = 2 * (8 + cfg.TRACK.shoulder) + 4;
    for (let i = 0; i < n; i += 3) for (let j = i + 1; j < n; j += 3) {
      if (Math.min(j - i, n - (j - i)) < 90) continue;
      assert.ok(Math.hypot(S[i].x - S[j].x, S[i].z - S[j].z) > corridor, `átfedés (${i}, ${j})`);
    }
    const grid = gridSlots(tr, 1, cfg);
    const st = createKartState(tr, grid[0].index, 0);
    const brain = createAiBrain(1, 'nehez', cfg);
    const race = createRace(tr, [{ id: 'a', name: 'A', char: 'rezi', human: false, state: st }], cfg);
    race.phase = 'race';
    race.laps = 1;
    let t0 = 0;
    for (let i = 0; i < 120 * cfg.SIM_HZ && race.phase === 'race'; i++) {
      stepKart(st, aiInput(st, brain, tr, cfg, DT), tr, cfg, DT);
      updateRace(race, tr, cfg, DT, new Map());
      t0 += DT;
    }
    assert.equal(race.racers[0].finished, true, `nem ért körbe 120 mp alatt (${t0.toFixed(0)} mp)`);
    assert.ok(st.maxAir > 0.3 || !(d.jumps || []).length, 'az ugratón nem repült');
  });
}
