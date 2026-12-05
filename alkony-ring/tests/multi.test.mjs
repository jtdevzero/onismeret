// Több emberi játékos egy futamban + a telefonos kontrollerek gép oldali kezelése (helyi teszt-átvitellel).
import test from 'node:test';
import assert from 'node:assert/strict';
import { cfg, DT, track, newSession } from './helpers.mjs';
import { steerToward } from '../src/sim/ai.js';
import { createPhoneHost } from '../src/net/phones.js';
import { createClientNet } from '../src/net/net.js';

const IDLE = { throttle: 0, brake: 0, steer: 0, drift: false, item: false, reset: false };
const drive = r => {
  const st = r.state, s = steerToward(st, track, 9 + st.speed * 0.45, 0), target = track.aiLimit[s.idx] * 0.9, v = st.forwardOnTrack;
  return { throttle: v > target ? 0 : 1, brake: v > target + 4 ? 1 : 0, steer: s.steer, drift: false, item: false, reset: false };
};
const people = n => Array.from({ length: n }, (_, i) => ({ id: 'h' + (i + 1), name: 'Ember ' + (i + 1), char: 'nyx' }));

test('több játékos: mindenki a saját bemenetét kapja, a gépi ellenfelek kitöltik a mezőnyt', () => {
  const s = newSession('race', { players: people(2), opponents: [1, 2].map(i => ({ id: 'ai' + i, name: 'Gép ' + i, char: 'byte' })) });
  assert.equal(s.humans.length, 2);
  assert.equal(s.race.racers.length, 4);
  const [a, b] = s.humans;
  const b0 = { x: b.state.x, z: b.state.z };
  for (let n = 0; n < Math.round(20 / DT); n++) {
    s.step(new Map([[a.id, drive(a)]])); // a második játékos nem nyom semmit
    for (const r of s.race.racers) r.state.events.length = 0;
  }
  assert.ok(a.state.speed > 10 && a.lap === 1, 'az első játékos halad');
  assert.ok(Math.hypot(b.state.x - b0.x, b.state.z - b0.z) < 3, 'a bemenet nélküli játékos a rajtnál marad (legfeljebb meglökik)');
  assert.ok(a.place < b.place, 'a haladó játékos előrébb áll');
  assert.deepEqual(s.race.racers.map(r => r.place).sort(), [1, 2, 3, 4]);
});

test('több játékos: négy ember gépi ellenfél nélkül is végigmegy egy 1 körös futamon', () => {
  const s = newSession('race', { players: people(4), opponents: [], laps: 1 });
  assert.equal(s.race.racers.length, 4);
  assert.ok(s.race.racers.every(r => r.human));
  let done = false;
  for (let n = 0; n < Math.round(120 / DT) && !done; n++) {
    s.step(new Map(s.humans.map(r => [r.id, drive(r)])));
    for (const r of s.race.racers) r.state.events.length = 0;
    done = s.race.phase === 'results';
  }
  assert.ok(done, 'a futam eredménnyel zárul');
  assert.deepEqual(s.race.racers.map(r => r.place).sort(), [1, 2, 3, 4]);
});

test('több játékos: nyolc ember elfér a rajtrácson, és végigmegy egy 1 körös futamon', () => {
  const s = newSession('race', { players: people(8), opponents: [], laps: 1 });
  assert.equal(s.humans.length, 8);
  const pos = s.race.racers.map(r => r.state);
  for (let i = 0; i < 8; i++) for (let j = i + 1; j < 8; j++) assert.ok(Math.hypot(pos[i].x - pos[j].x, pos[i].z - pos[j].z) > 2.5, 'a rajtnál nem állnak egymásban');
  let done = false;
  for (let n = 0; n < Math.round(150 / DT) && !done; n++) {
    s.step(new Map(s.humans.map(r => [r.id, drive(r)])));
    for (const r of s.race.racers) r.state.events.length = 0;
    done = s.race.phase === 'results';
  }
  assert.ok(done, 'a futam eredménnyel zárul');
  assert.deepEqual(s.race.racers.map(r => r.place).sort(), [1, 2, 3, 4, 5, 6, 7, 8]);
});

test('több játékos: a visszahelyezés csak azt érinti, aki kérte', () => {
  const s = newSession('race', { players: people(2), opponents: [] });
  const [a, b] = s.humans;
  for (let n = 0; n < Math.round(12 / DT); n++) s.step(new Map([[a.id, drive(a)], [b.id, drive(b)]]));
  const resetsB = b.resets;
  s.step(new Map([[a.id, { ...IDLE, reset: true }], [b.id, drive(b)]]));
  assert.equal(a.resets, 1);
  assert.equal(b.resets, resetsB);
});

test('telefonok: csatlakozás, ellenőrzött bemenet, műveletek, megtelt szoba, csend esetén nulla bemenet', async () => {
  let t = 100;
  const acts = [];
  const host = createPhoneHost({ cfg, transport: 'local', characters: ['nyx', 'byte', 'capa'], onAction: (cid, a) => acts.push(a), now: () => t });
  await host.start();
  const wait = ms => new Promise(r => setTimeout(r, ms));
  await wait(20);
  assert.equal(host.status, 'ready');
  assert.match(host.code, /^[A-Z]{4}$/);
  const clients = [];
  const join = (cid, name) => new Promise(resolve => {
    const c = createClientNet({ code: host.code, transport: 'local', prefix: cfg.NET.peerPrefix });
    clients.push(c);
    c.on('status', st => { if (st === 'open') c.send({ t: 'hello', cid, name, char: 'capa' }); });
    c.on('message', m => { if (m.t === 'welcome' || m.t === 'full') resolve({ c, m }); });
  });
  const one = await join('aaaaaaaa', '<b>Anna</b> nagyon hosszú név');
  assert.equal(one.m.t, 'welcome');
  assert.equal(one.m.slot, 1);
  assert.ok(!/[<>]/.test(host.list[0].name) && host.list[0].name.length <= 14, 'a név megtisztítva és rövidítve');
  one.c.send({ t: 'in', s: 7, th: 'x', br: -3, d: 1, it: 0 });
  one.c.send({ t: 'act', a: 'pause' });
  one.c.send({ t: 'act', a: 'formatDisk' });
  await wait(30);
  assert.deepEqual(host.inputFor('aaaaaaaa'), { steer: 1, throttle: 0, brake: 0, drift: true, item: false });
  assert.deepEqual(acts, ['pause'], 'csak az ismert műveletek mennek át');
  t += cfg.NET.inputTimeout + 0.1;
  assert.equal(host.inputFor('aaaaaaaa').steer, 0, 'csend esetén nulla bemenet');
  assert.equal(host.isLost('aaaaaaaa'), false);
  t += cfg.NET.lostTimeout;
  assert.equal(host.isLost('aaaaaaaa'), true);
  for (let i = 1; i < cfg.NET.maxPlayers; i++) assert.equal((await join('telefon' + i, 'T' + i)).m.t, 'welcome');
  assert.equal((await join('tulsokadik', 'sok')).m.t, 'full');
  assert.equal(host.list.length, cfg.NET.maxPlayers);
  for (const c of clients) c.close();
  host.stop();
});
