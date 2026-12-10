// A 1. hullám (P1) és az adatok épségének tesztjei.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { clock } from '../js/core/text.js';
import { pantryMatch, dietBadges } from '../js/core/filters.js';
import { emptyPlan, emptySlots, emptySlotsMessage } from '../js/core/plan.js';
import { sanitize } from '../js/ui/store.js';

const load = (f) => JSON.parse(readFileSync(new URL('../' + f, import.meta.url), 'utf8'));
const recipes = load('data/recipes.json'), ingredients = load('data/ingredients.json'), drinks = load('data/drinks.json');
const ing = Object.fromEntries(ingredients.map((i) => [i.id, i]));

test('clock: p:mm kijelzés és lejárt állapot', () => {
  assert.equal(clock(0), 'Lejárt');
  assert.equal(clock(0, '–'), '–');
  assert.equal(clock(5), '0:05');
  assert.equal(clock(65), '1:05');
  assert.equal(clock(3600), '60:00');
});

test('pantryMatch: az alaphozzávalókat nem számolja, az arány a kamrából jön', () => {
  const r = { items: [['a', 100], ['b', 50], ['s', 1]] };
  const g = { a: {}, b: {}, s: { staple: true } };
  const m = pantryMatch(r, new Set(['a']), g);
  assert.deepEqual(m.have, ['a']); assert.deepEqual(m.missing, ['b']); assert.equal(m.ratio, 0.5);
  assert.equal(pantryMatch({ items: [['s', 1]] }, new Set(), g).ratio, 1);
});

test('adatépség: minden recept létező alapanyagra hivatkozik, azonosítók egyediek, van lépés', () => {
  const ids = new Set();
  for (const r of recipes) {
    assert.ok(!ids.has(r.id), `dupla recept: ${r.id}`); ids.add(r.id);
    assert.ok(r.steps?.length > 0, `lépés nélküli recept: ${r.id}`);
    for (const [id, g] of r.items) { assert.ok(ing[id], `${r.id}: ismeretlen alapanyag ${id}`); assert.ok(g > 0, `${r.id}: ${id} mennyisége`); }
  }
  const dids = new Set();
  for (const d of drinks) { assert.ok(!dids.has(d.id), `dupla ital: ${d.id}`); dids.add(d.id); }
});

test('dietBadges: vegán, vegetáriánus, gluténmentes, laktózmentes az alapanyag-adatokból', () => {
  const g = { z: { flags: [], allergens: [] }, t: { flags: ['animal'], allergens: ['tej', 'laktoz'] }, h: { flags: ['animal', 'meat'], allergens: ['gluten'] } };
  assert.deepEqual(dietBadges({ items: [['z', 1]] }, g), ['Vegán', 'Gluténmentes', 'Laktózmentes']);
  assert.deepEqual(dietBadges({ items: [['z', 1], ['t', 1]] }, g), ['Vegetáriánus', 'Gluténmentes']);
  assert.deepEqual(dietBadges({ items: [['h', 1]] }, g), ['Laktózmentes']);
  assert.deepEqual(dietBadges({ items: [] }, g), []);
});

test('SPH-0062: a kézi bevásárlótételek tisztítása (üres, hosszú, rossz típus)', () => {
  const d = sanitize({ manualList: [{ n: '  sajt ', done: true }, { n: '' }, { n: 'x'.repeat(100) }, null, { n: 5 }] }, new Set(), new Set());
  assert.deepEqual(d.manualList.map((x) => x.n.length), [4, 60, 1]);
  assert.equal(d.manualList[0].done, true);
});

test('SPH-0049: az üres tervhelyek étkezésenként megnevezve', () => {
  const plan = emptyPlan();
  assert.equal(emptySlots(plan).reggeli, 7);
  assert.match(emptySlotsMessage(plan), /reggeli: 7/);
  plan.forEach((d) => { d.reggeli = 'x'; d.ebed = 'x'; d.vacsora = 'x'; d.snack = 'x'; });
  assert.equal(emptySlotsMessage(plan), '');
});
