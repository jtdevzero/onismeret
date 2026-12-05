// Mentés és bemenet tesztjei (böngésző nélkül).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createStore, sanitizeSettings, sanitizeRecords, DEFAULT_SETTINGS } from '../src/game/storage.js';
import { applyDeadzone } from '../src/game/input.js';

const mem = (init = {}) => { const m = new Map(Object.entries(init)); return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k), m }; };

test('mentés: beállítások és rekord megmaradnak újratöltés után', () => {
  const st = mem();
  const a = createStore(st);
  a.saveSettings({ ...DEFAULT_SETTINGS, volMusic: 0.2, shake: false, gfx: 'light', difficulty: 'nehez' });
  a.saveRecords({ lap: 24.513, race: { 3: 80.2 } });
  a.saveGhost({ v: 1, time: 24.513, hz: 20, n: 2, data: [0, 0, 0, 0, 1, 0, 1, 0.1] });
  const b = createStore(st); // „újratöltés”: új példány ugyanazon a tárolón
  const s = b.loadSettings();
  assert.equal(s.volMusic, 0.2); assert.equal(s.shake, false); assert.equal(s.gfx, 'light'); assert.equal(s.difficulty, 'nehez');
  assert.deepEqual(b.loadRecords(), { lap: 24.513, race: { 3: 80.2 } });
  assert.equal(b.loadGhost().time, 24.513);
  b.clearRecords();
  assert.deepEqual(b.loadRecords(), { lap: null, race: {} });
  assert.equal(b.loadGhost(), null);
});

test('mentés: sérült vagy hamis adat nem töri el az indítást, alapértékek jönnek', () => {
  const st = mem({ 'alkony.v1.settings': '{nem json', 'alkony.v1.records': '"szöveg"', 'alkony.v1.ghost': '{"v":1,"data":"x"}' });
  const s = createStore(st);
  assert.deepEqual(s.loadSettings(), DEFAULT_SETTINGS);
  assert.deepEqual(s.loadRecords(), { lap: null, race: {} });
  assert.equal(s.loadGhost(), null);
  const odd = sanitizeSettings({ volMaster: 9, volSfx: 'hangos', shake: 'igen', gfx: 'ultra', difficulty: null, laps: 2.6, deadzone: -1, character: 'nincs-ilyen', extra: 1 }, ['nyx', 'byte']);
  assert.equal(odd.volMaster, 1); assert.equal(odd.volSfx, DEFAULT_SETTINGS.volSfx); assert.equal(odd.shake, true);
  assert.equal(odd.gfx, 'normal'); assert.equal(odd.difficulty, 'normal'); assert.equal(odd.laps, 3); assert.equal(odd.deadzone, 0);
  assert.equal(odd.character, 'nyx'); assert.equal('extra' in odd, false);
  assert.deepEqual(sanitizeRecords({ lap: -3, race: { 3: 'x', 5: 100, abc: 4 } }), { lap: null, race: { 5: 100 } });
  assert.deepEqual(sanitizeRecords({ lap: Infinity }), { lap: null, race: {} });
});

test('mentés: tiltott vagy megtelt tároló mellett is működik', () => {
  const broken = { getItem() { throw new Error('tiltva'); }, setItem() { throw new Error('megtelt'); }, removeItem() { throw new Error('tiltva'); } };
  const s = createStore(broken);
  assert.deepEqual(s.loadSettings(), DEFAULT_SETTINGS);
  assert.equal(s.saveSettings(DEFAULT_SETTINGS), false);
  assert.equal(s.saveRecords({ lap: 20, race: {} }), false);
  assert.doesNotThrow(() => s.clearRecords());
});

test('holtzóna: a zónán belül nulla, fölötte ugrás nélkül skálázódik', () => {
  assert.equal(applyDeadzone(0.1, 0.15), 0);
  assert.equal(applyDeadzone(-0.149, 0.15), 0);
  assert.ok(applyDeadzone(0.16, 0.15) < 0.02);
  assert.equal(applyDeadzone(1, 0.15), 1);
  assert.equal(applyDeadzone(-1, 0.15), -1);
  assert.ok(Math.abs(applyDeadzone(0.575, 0.15) - 0.5) < 1e-9);
  assert.equal(applyDeadzone(NaN, 0.15), 0);
});
