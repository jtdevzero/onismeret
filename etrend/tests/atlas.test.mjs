import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CUISINES } from '../js/core/cuisines.js';

test('the offline atlas contains one national marker per represented country', () => {
  const atlas = JSON.parse(readFileSync(new URL('../data/atlas.json', import.meta.url), 'utf8'));
  const represented = Object.keys(CUISINES).filter((key) => CUISINES[key].country).sort();
  assert.deepEqual(Object.keys(atlas.points).sort(), represented);
  assert.ok(atlas.shapes.length > 150);
  for (const [x, y] of Object.values(atlas.points)) assert.ok(x > 0 && x < atlas.width && y > 0 && y < atlas.height);
  assert.ok(atlas.shapes.every((shape) => /^M[\d., MZ-]+Z$/.test(shape)));
});
