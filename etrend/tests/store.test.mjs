import test from 'node:test';
import assert from 'node:assert/strict';
import { defaults, sanitize } from '../js/ui/store.js';

test('a hosszú napló, vízfogyasztás és a nagy saját recepttár visszatölthető', () => {
  const state = defaults();
  state.custom = Array.from({ length: 101 }, (_, n) => ({
    id: 'sajat-' + n, name: 'Saját étel', meals: ['ebed'], items: [['tojas', 55]],
  }));
  for (let day = 0; day < 130; day++) {
    const key = new Date(Date.UTC(2026, 0, day + 1)).toISOString().slice(0, 10);
    state.log[key] = Array.from({ length: 41 }, () => ({ t: 'r', id: 'sajat-100', n: 1, s: 'ebed' }));
    state.water[key] = 4;
  }
  state.activity = 'toString';
  const restored = sanitize(state, new Set(['tojas']), new Set());
  assert.equal(restored.custom.length, 101);
  assert.deepEqual(restored.log, state.log);
  assert.deepEqual(restored.water, state.water);
  assert.equal(restored.activity, defaults().activity, 'a prototípuskulcs nem érvényes tevékenység');
});
