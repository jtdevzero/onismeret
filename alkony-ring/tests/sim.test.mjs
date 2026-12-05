// Szabály- és fizikatesztek (Three.js nélkül): node --test tests/*.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { cfg, DT, def, track, newSession, pilot, runUntil, skipCountdown } from './helpers.mjs';
import { queryTrack } from '../src/sim/trackmath.js';
import { createKartState, stepKart, spinOut } from '../src/sim/physics.js';
import { respawnAtCheckpoint, checkpointAlong } from '../src/sim/race.js';
import { createStepper } from '../src/sim/stepper.js';
import { createRecorder, sampleGhost, validGhost } from '../src/sim/ghost.js';
import { createItems, updateItems, useItem } from '../src/sim/items.js';

const idle = { throttle: 0, brake: 0, steer: 0, drift: false };
const gas = { throttle: 1, brake: 0, steer: 0, drift: false };
const boosts = st => st.events.filter(e => e.type === 'boost').length;

test('pálya: zárt, kb. 640 m, nem közelíti meg önmagát, megvannak a nevezetes szakaszok', () => {
  assert.ok(track.length > 600 && track.length < 680, `hossz: ${track.length}`);
  const a = track.samples[0], b = track.samples[track.count - 1];
  assert.ok(Math.hypot(a.x - b.x, a.z - b.z) < 2, 'a hurok zár');
  let min = Infinity;
  for (let i = 0; i < track.count; i += 3) for (let j = i + 80; j < track.count; j += 3) {
    if (track.count - (j - i) < 80) continue;
    const p = track.samples[i], q = track.samples[j];
    min = Math.min(min, Math.hypot(p.x - q.x, p.z - q.z) - (p.w + q.w) / 2 - 2 * cfg.TRACK.shoulder);
  }
  assert.ok(min > 4, `a szakaszok falai között legalább 4 m marad (mért: ${min.toFixed(1)})`);
  assert.deepEqual(def.sections.map(s => s.name), ['Célegyenes', 'Nagy Ív', 'Sikán', 'Napnyugta-kanyar']);
  // Nagy Ív: hosszú, egyirányú kanyar; Sikán: többször irányt váltó szakasz
  const sign = f => Math.sign(track.aiBend[Math.round(f * track.count) % track.count]);
  const arc = [0.24, 0.28, 0.32, 0.36].map(sign);
  assert.ok(arc.every(v => v === arc[0] && v !== 0), 'a Nagy Ív végig egy irányba fordul');
  let flips = 0, prev = 0;
  for (let f = 0.46; f < 0.68; f += 0.005) { const v = Math.abs(track.aiBend[Math.round(f * track.count)]) > 0.2 ? sign(f) : 0; if (v && prev && v !== prev) flips++; if (v) prev = v; }
  assert.ok(flips >= 2, `a sikán legalább kétszer vált irányt (${flips})`);
});

test('képkockasebesség: 30, 60, 144 fps és akadozó képkockák mellett azonos a szimuláció', () => {
  const script = n => ({ throttle: 1, brake: 0, steer: n > 200 && n < 420 ? 0.6 : n > 600 && n < 700 ? -0.8 : 0, drift: n > 230 && n < 400 });
  const run = frameTime => {
    const s = newSession('trial');
    const stepper = createStepper(DT);
    let n = 0, t = 0;
    const total = Math.round(20 / DT);
    while (n < total) {
      const ft = typeof frameTime === 'function' ? frameTime(t++) : frameTime;
      let k = stepper.advance(ft);
      while (k-- > 0 && n < total) { s.step(script(n)); s.player.state.events.length = 0; n++; }
    }
    const st = s.player.state;
    return [st.x, st.z, st.h, st.speed, s.player.lap, s.race.time].map(v => Math.round(v * 1e6) / 1e6).join(',');
  };
  const ref = run(1 / 60);
  assert.equal(run(1 / 30), ref, '30 fps');
  assert.equal(run(1 / 144), ref, '144 fps');
  assert.equal(run(i => [0.004, 0.031, 0.016, 0.09, 0.011][i % 5]), ref, 'akadozó képkockák');
  // nagy megakadás (pl. háttérbe tett lap): a lépések száma korlátos, nem „ugrik” előre a játék
  const st = createStepper(DT);
  assert.ok(st.advance(5) <= 30);
});

test('képkockasebesség: képkockánként mintavételezett vezetéssel is közel azonos a köridő', () => {
  const lapAt = fps => {
    const s = newSession('trial');
    skipCountdown(s);
    const stepper = createStepper(DT);
    for (let f = 0; f < fps * 90; f++) {
      const inp = pilot(s); // a játék is képkockánként egyszer olvas bemenetet
      let k = stepper.advance(1 / fps);
      while (k-- > 0) { s.step(inp); s.player.state.events.length = 0; }
      if (s.player.lapTimes.length) return s.player.lapTimes[0];
    }
    return NaN;
  };
  const a = lapAt(30), b = lapAt(60), c = lapAt(144);
  assert.ok(a > 15 && b > 15 && c > 15, `köridők: ${a} ${b} ${c}`);
  assert.ok(Math.abs(a - b) / b < 0.03 && Math.abs(c - b) / b < 0.03, `eltérés 3%-on belül: ${a.toFixed(2)} / ${b.toFixed(2)} / ${c.toFixed(2)}`);
});

// Kart a Nagy Ív elején, versenytempóban; a kanyar irányába driftel (így az úton marad, mint a játékban).
function kartInArc(speed = 21) {
  const idx = Math.round(track.count * 0.2);
  const st = createKartState(track, idx, 0);
  st.vx = Math.sin(st.h) * speed; st.vz = Math.cos(st.h) * speed;
  const dir = -Math.sign(track.aiBend[Math.round(track.count * 0.28)]); // pozitív kormány = jobbra
  return { st, dir };
}

test('drift: belépés → töltés → elengedés pontosan egy turbót ad', () => {
  const { st, dir } = kartInArc();
  const drift = { throttle: 1, brake: 0, steer: dir * 0.6, drift: true };
  stepKart(st, drift, track, cfg, DT);
  assert.equal(st.drifting, dir, 'a drift a kormány irányába indul');
  for (let n = 0; n < Math.round((cfg.DRIFT.tier1 + 0.3) / DT); n++) stepKart(st, drift, track, cfg, DT);
  assert.ok(st.drifting !== 0 && st.driftTier === 1, `feltöltött az első szintre (szint: ${st.driftTier}, felület: ${st.surface})`);
  assert.equal(boosts(st), 0, 'tartás közben még nincs turbó');
  const straight = { throttle: 1, brake: 0, steer: dir * 0.3, drift: false };
  for (let n = 0; n < 90; n++) stepKart(st, straight, track, cfg, DT);
  assert.equal(boosts(st), 1, 'az elengedés egyszer ad turbót');
  assert.equal(st.drifting, 0);
  // a gomb újranyomása új driftet indít, de turbót csak újabb töltés után ad
  for (let n = 0; n < 6; n++) stepKart(st, drift, track, cfg, DT);
  for (let n = 0; n < 6; n++) stepKart(st, straight, track, cfg, DT);
  assert.equal(boosts(st), 1, 'gombrángatás nem ad újabb turbót');
});

test('drift: rövid drift és puszta túlkormányzás nem ad turbót; nagyobb töltés hosszabb turbót ad', () => {
  const run = (seconds, drift, steer = 0.6) => {
    const { st, dir } = kartInArc();
    for (let n = 0; n < Math.round(seconds / DT); n++) stepKart(st, { throttle: 1, brake: 0, steer: dir * steer, drift }, track, cfg, DT);
    stepKart(st, { throttle: 1, brake: 0, steer: 0, drift: false }, track, cfg, DT);
    return { n: boosts(st), time: st.boostTime, surface: st.surface };
  };
  assert.equal(run(cfg.DRIFT.tier1 - 0.2, true).n, 0, 'túl rövid drift');
  assert.equal(run(1.5, false, 1).n, 0, 'drift gomb nélküli túlkormányzás');
  const small = run(cfg.DRIFT.tier1 + 0.15, true), big = run(cfg.DRIFT.tier2 + 0.15, true, 0.45);
  assert.equal(small.n, 1, `kis turbó (${small.surface})`);
  assert.equal(big.n, 1, `nagy turbó (${big.surface})`);
  assert.ok(big.time > small.time + 0.3, 'a második szint hosszabb turbó');
});

test('tolatás után a gáz megállítja, majd előre viszi a kartot', () => {
  const st = createKartState(track, 20, 0);
  for (let n = 0; n < 120; n++) stepKart(st, { throttle: 0, brake: 1, steer: 0, drift: false }, track, cfg, DT);
  assert.ok(st.forwardOnTrack < -3, 'tolat');
  for (let n = 0; n < 120; n++) stepKart(st, gas, track, cfg, DT);
  assert.ok(st.forwardOnTrack > 8, `két másodperc gáz után előre halad (${st.forwardOnTrack.toFixed(1)} m/s)`);
});

test('pályaszél: a fű lassít, de nem állít meg; a fal nem enged át', () => {
  const st = createKartState(track, 20, 0);
  for (let n = 0; n < 200; n++) stepKart(st, gas, track, cfg, DT);
  const onRoad = st.speed;
  const g = createKartState(track, 20, track.samples[20].w / 2 + cfg.TRACK.curbWidth + 3);
  for (let n = 0; n < 240; n++) stepKart(g, gas, track, cfg, DT);
  assert.equal(g.surface, 'grass');
  assert.ok(g.speed < onRoad * 0.7 && g.speed > onRoad * 0.35, `fű: ${g.speed.toFixed(1)} / út: ${onRoad.toFixed(1)}`);
  const w = createKartState(track, 20, 0);
  for (let n = 0; n < 600; n++) stepKart(w, { throttle: 1, brake: 0, steer: 1, drift: false }, track, cfg, DT);
  const q = queryTrack(track, w.x, w.z, w.hint);
  assert.ok(Math.abs(q.lateral) <= q.halfWidth + cfg.TRACK.shoulder + 0.01, 'a fal megtartja');
});

test('időfutam: szabályos kör számít, rekordot és szellemet ad', () => {
  const s = newSession('trial');
  const events = [];
  const steps = runUntil(s, x => x.player.lapTimes.length >= 2, { seconds: 150, onStep: x => events.push(...x.drain()) });
  assert.ok(steps > 0, 'két kör lement');
  assert.equal(s.player.lap, 3);
  const best = events.filter(e => e.type === 'bestLap');
  assert.ok(best.length >= 1);
  assert.ok(validGhost(best.at(-1).ghost), 'a legjobb körhöz érvényes szellem tartozik');
  assert.ok(Math.abs(best.at(-1).ghost.time - Math.min(...s.player.lapTimes)) < 1e-3);
  assert.ok(s.player.lapTimes.every(t => t > 15 && t < 60), `köridők: ${s.player.lapTimes.map(t => t.toFixed(2))}`);
  assert.ok(s.player.state.wallHits === 0, 'a tesztpilóta nem ért falhoz');
});

test('körszámlálás: a célvonalon oda-vissza tolatás nem ad kört', () => {
  const s = newSession('trial');
  skipCountdown(s);
  runUntil(s, x => x.player.lap === 1 && x.player.state.along > 20 && x.player.state.along < 60, { seconds: 20 });
  assert.equal(s.player.lap, 1);
  // megfordul, visszamegy a vonal mögé, majd újra átlépi – háromszor
  const st = s.player.state;
  for (let k = 0; k < 3; k++) {
    for (const a of [track.length - 12, 12]) {
      const smp = track.samples[Math.round(a) % track.count];
      Object.assign(st, { x: smp.x, z: smp.z, y: smp.y, hint: Math.round(a) % track.count, vx: 0, vz: 0 });
      for (let n = 0; n < 5; n++) { s.step(idle); st.events.length = 0; }
    }
  }
  assert.ok(s.player.lap <= 1, `a kör nem nőtt: ${s.player.lap}`);
  assert.equal(s.player.lapTimes.length, 0, 'nem keletkezett köridő');
  assert.equal(s.best, null, 'nem keletkezett rekord');
});

test('körszámlálás: pályavágás (kihagyott ellenőrzőpontok) nem ad kört és rekordot', () => {
  const s = newSession('trial');
  skipCountdown(s);
  runUntil(s, x => x.player.lap === 1 && x.player.state.along > 30, { seconds: 20 });
  const st = s.player.state;
  // „átvág” a pálya túlsó felére, onnan szabályosan beér a célba
  const idx = Math.round(track.count * 0.9);
  const smp = track.samples[idx];
  Object.assign(st, { x: smp.x, z: smp.z, y: smp.y, h: Math.atan2(smp.tx, smp.tz), hint: idx, vx: 0, vz: 0 });
  runUntil(s, x => x.player.state.along > 30 && x.player.state.along < 80, { seconds: 30 });
  assert.equal(s.player.lap, 1, 'a kihagyott kapuk miatt nincs új kör');
  assert.equal(s.player.lapTimes.length, 0);
  assert.equal(s.best, null);
  // innen egy teljes, szabályos kör már számít
  runUntil(s, x => x.player.lap === 2, { seconds: 80 });
  assert.equal(s.player.lap, 2);
});

test('visszahelyezés: az utolsó kapuhoz tesz, nem ad előnyt, és az a kör nem lehet rekord', () => {
  const s = newSession('trial');
  skipCountdown(s);
  runUntil(s, x => x.player.lap === 1 && x.player.cp === 3 && x.player.state.along > checkpointAlong(x.race, track, 3) + 25, { seconds: 40 });
  const before = s.player.state.along, lap = s.player.lap, cp = s.player.cp;
  s.step({ ...idle, reset: true });
  const st = s.player.state;
  assert.ok(st.along <= before, 'nem került előrébb');
  assert.ok(Math.abs(st.along - checkpointAlong(s.race, track, cp)) < 3, 'az utolsó érintett kapunál áll');
  assert.ok(st.speed < 0.5, 'álló helyzetből indul');
  assert.equal(s.player.lap, lap); assert.equal(s.player.cp, cp);
  assert.equal(s.player.lapClean, false);
  s.drain();
  const events = [];
  runUntil(s, x => x.player.lapTimes.length >= 1, { seconds: 80, onStep: x => events.push(...x.drain()) });
  assert.equal(s.player.lapTimes.length, 1, 'a kör körnek számít');
  assert.equal(events.filter(e => e.type === 'lapDone')[0].clean, false);
  assert.equal(events.filter(e => e.type === 'bestLap').length, 0, 'de rekord és szellem nem lesz belőle');
  // a következő, tiszta kör viszont rekord
  runUntil(s, x => x.player.lapTimes.length >= 2, { seconds: 80, onStep: x => events.push(...x.drain()) });
  assert.equal(events.filter(e => e.type === 'bestLap').length, 1);
  // sorozatos visszahelyezés sem léptet előre
  const a0 = s.player.state.along;
  for (let k = 0; k < 5; k++) s.step({ ...idle, reset: true });
  // a kart a kapu utáni első pályamintára kerül (≤ 1 m a kapu után), így legfeljebb ennyit „nyerhet”
  assert.ok(s.player.state.along <= Math.max(a0, checkpointAlong(s.race, track, s.player.cp) + 2 * track.step) + 0.01);
  assert.equal(s.player.lap, 3);
});

test('gyors verseny: 3 kör 3 gépi ellenféllel, helyezés és eredmény', () => {
  for (const difficulty of ['konnyu', 'normal', 'nehez']) {
    const s = newSession('race', { difficulty, items: true });
    assert.equal(s.race.racers.length, 4);
    assert.equal(s.race.phase, 'countdown');
    let orderOk = true;
    const steps = runUntil(s, x => x.race.phase === 'results', {
      seconds: 400,
      onStep: (x, n) => {
        if (n % 30 || x.race.phase !== 'race' || x.race.time < 0.5) return;
        // a helyezés a kör + pályán mért előrehaladás sorrendje
        const L = track.length;
        const prog = r => (r.finished ? 1e9 - r.finishTime : r.lap * L + (r.lap === 0 && r.state.along > L / 2 ? r.state.along - L : r.state.along));
        const sorted = [...x.race.racers].sort((a, b) => prog(b) - prog(a));
        sorted.forEach((r, i) => { if (r.place !== i + 1) orderOk = false; });
      },
    });
    assert.ok(steps > 0, `${difficulty}: a futam véget ért`);
    assert.ok(orderOk, 'a helyezés mindig az előrehaladást követte');
    assert.ok(s.player.finished && s.player.lap === 4, 'a játékos 3 kört teljesített');
    assert.deepEqual([...s.race.racers].map(r => r.place).sort(), [1, 2, 3, 4]);
    for (const r of s.race.racers) assert.ok(r.lap >= 1, `${r.id} elindult`);
  }
});

test('gépi ellenfelek: mindhárom fokozaton célba érnek; a könnyebb lassabb, gumiszalag nélkül', () => {
  const avg = {};
  for (const difficulty of ['konnyu', 'normal', 'nehez']) {
    const s = newSession('race', { difficulty, seed: 3 });
    // a játékos nem indul el: az ellenfeleknek így is be kell fejezniük, és nem lassíthatnak be hozzá
    runUntil(s, x => x.race.racers.slice(1).every(r => r.finished), { seconds: 400, input: () => idle });
    const ai = s.race.racers.slice(1);
    assert.ok(ai.every(r => r.finished), `${difficulty}: minden gépi ellenfél célba ért`);
    avg[difficulty] = ai.reduce((t, r) => t + r.finishTime, 0) / ai.length;
  }
  assert.ok(avg.konnyu > avg.normal + 3 && avg.normal > avg.nehez + 1, `átlagidők: ${JSON.stringify(avg)}`);
});

test('gépi ellenfelek: fékeznek a kanyar előtt', () => {
  const s = newSession('race', { difficulty: 'nehez' });
  skipCountdown(s);
  const ai = s.race.racers[1];
  let straight = 0, corner = Infinity, braked = false;
  runUntil(s, () => ai.lap >= 3, {
    seconds: 120, input: () => idle,
    onStep: () => {
      if (ai.lap !== 2) return;
      const f = ai.state.along / track.length;
      if (f > 0.02 && f < 0.15) straight = Math.max(straight, ai.state.speed);
      if (f > 0.5 && f < 0.62) corner = Math.min(corner, ai.state.speed);
    },
  });
  assert.ok(corner < straight - 6, `a sikánban lassabb (${corner.toFixed(1)}), mint az egyenesben (${straight.toFixed(1)})`);
});

test('gépi ellenfelek: elakadásból kiszabadulnak (tolatás, végső esetben látható visszahelyezés)', () => {
  const s = newSession('race');
  skipCountdown(s);
  const ai = s.race.racers[1], st = ai.state;
  runUntil(s, () => ai.lap === 1 && st.along > 150, { seconds: 40, input: () => idle });
  // a falnak fordítva, állva
  const q = queryTrack(track, st.x, st.z, st.hint);
  const lat = q.halfWidth + cfg.TRACK.shoulder - cfg.KART.radius - 0.05;
  st.x += q.rx * (lat - q.lateral); st.z += q.rz * (lat - q.lateral);
  st.h = Math.atan2(q.rx, q.rz); st.vx = 0; st.vz = 0;
  const start = st.along;
  const ok = runUntil(s, () => { let d = st.along - start; if (d < 0) d += track.length; return d > 60 && d < 300 && st.speed > 12; }, { seconds: 20, input: () => idle });
  assert.ok(ok > 0, 'húsz másodpercen belül újra versenytempóban halad');
});

test('gépi ellenfelek: előzéskor kitérnek a lassabb kart mellé', async () => {
  const { aiInput, createAiBrain } = await import('../src/sim/ai.js');
  const brain = createAiBrain(5, 'nehez', cfg);
  brain.offset = 0; brain.noise = 0; brain.mistakeIn = Infinity; brain.reaction = 0;
  const me = createKartState(track, 10, 0), slow = createKartState(track, 20, 0);
  for (let n = 0; n < 120; n++) stepKart(me, gas, track, cfg, DT);
  const q = queryTrack(track, me.x, me.z, me.hint);
  Object.assign(slow, { along: q.along + 8, lateral: q.lateral, speed: 8 });
  for (let n = 0; n < 60; n++) aiInput(me, brain, track, cfg, DT, [me, slow]);
  assert.ok(Math.abs(brain.pass) > 2, `kitér: ${brain.pass.toFixed(2)} m`);
  for (let n = 0; n < 180; n++) aiInput(me, brain, track, cfg, DT, [me]);
  assert.ok(Math.abs(brain.pass) < 0.5, 'szabad pályán visszatér az ívére');
});

test('rajt: jól időzített gáz rajtturbót ad, a túl korai lefullaszt', () => {
  const run = from => {
    const s = newSession('trial');
    const ev = [];
    runUntil(s, x => x.race.phase === 'race' && x.race.time > 1, { seconds: 6, input: x => (x.race.phase === 'race' || x.race.time >= from ? gas : idle), onStep: x => ev.push(...x.drain()) });
    return { boost: ev.some(e => e.type === 'startBoost'), stall: ev.some(e => e.type === 'stall'), speed: s.player.state.speed };
  };
  const good = run(1.5), early = run(0.2), late = run(2.6);
  assert.ok(good.boost && !good.stall);
  assert.ok(early.stall && !early.boost);
  assert.ok(!late.boost && !late.stall);
  assert.ok(good.speed > late.speed && late.speed > early.speed);
});

test('szellemgokart: a felvétel hűen visszajátszható, a hibás adat elutasítva', () => {
  const rec = createRecorder(20);
  const pos = t => ({ x: Math.cos(t) * 50, y: 0, z: Math.sin(t) * 50, h: t * 2 });
  for (let n = 0; n <= 600; n++) rec.add(n * DT, pos(n * DT));
  const g = rec.finish(10, pos(10));
  assert.ok(validGhost(g));
  const round = JSON.parse(JSON.stringify(g)); // mentés és visszatöltés
  assert.ok(validGhost(round));
  for (const t of [0, 0.37, 4.2, 9.99]) {
    const a = sampleGhost(round, t), b = pos(t);
    assert.ok(Math.hypot(a.x - b.x, a.z - b.z) < 0.5, `hely t=${t}`);
    assert.ok(Math.abs(Math.atan2(Math.sin(a.h - b.h), Math.cos(a.h - b.h))) < 0.05, `irány t=${t}`);
  }
  assert.equal(sampleGhost(round, 99).done, true);
  for (const bad of [null, {}, { v: 1, time: 5, hz: 20, n: 2, data: [1, 2, 3] }, { v: 2, time: 5, hz: 20, n: 2, data: [0, 0, 0, 0, 1, 1, 1, 1] }, { v: 1, time: 'x', hz: 20, n: 2, data: [0, 0, 0, 0, 1, 1, 1, 1] }, { v: 1, time: 5, hz: 20, n: 2, data: [0, 0, 0, 0, 1, 1, 1, null] }]) {
    assert.equal(validGhost(bad), false);
  }
});

test('tárgyak: doboz felvétele tárgyat ad; a pajzs egy találatot elnyel', () => {
  const sys = createItems(track, def, cfg);
  assert.equal(sys.boxes.length, 8);
  const st = createKartState(track, 0, 0);
  const r = { id: 'a', state: st, item: null, rolling: 0, place: 2 };
  Object.assign(st, { x: sys.boxes[0].x, z: sys.boxes[0].z, y: sys.boxes[0].y - 1.1 });
  for (let n = 0; n < 90; n++) updateItems(sys, [r], track, cfg, DT, () => 0.5);
  assert.ok(['bomb', 'oil', 'nitro', 'shield'].includes(r.item));
  r.item = 'shield';
  assert.ok(useItem(sys, r, 'forward', track, cfg));
  assert.ok(st.shield > 0);
  assert.equal(spinOut(st, 1), false, 'a pajzs elnyelte');
  assert.equal(st.shield, 0);
  assert.equal(spinOut(st, 1), true, 'a második találat már megpörget');
});
