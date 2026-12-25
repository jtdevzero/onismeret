// A 1. hullám (P1) és az adatok épségének tesztjei.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { clock } from '../js/core/text.js';
import { byPantryRank, pantryMatch, dietBadges, textViolations, emptyProfile } from '../js/core/filters.js';
import { mealLimits, fitnessMeal, emptyPlan, emptySlots, emptySlotsMessage, planText } from '../js/core/plan.js';
import { weightSummary, weeklySummary } from '../js/core/log.js';
import { seasonalIngredients, setSeasonData } from '../js/core/offers.js';
import { isGeneratedImage, isOwnImage, licenseUrl } from '../js/core/credit.js';
import { sanitize, save, listSnapshots, readSnapshot } from '../js/ui/store.js';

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

test('SPH-0073: a CC BY / BY-SA / GFDL fotók licenc-URL-t kapnak', () => {
  const NO_URL = new Set(['Public domain', 'Attribution', 'Copyrighted free use']);
  for (const x of [...recipes, ...drinks]) {
    if (!x.img) continue;
    if (isGeneratedImage(x.img) || isOwnImage(x.img)) continue; // Eredetjelölés és fájlnév: core.test.mjs.
    const l = x.img.license;
    assert.ok(NO_URL.has(l) || licenseUrl(l).startsWith('https://'), `${x.id}: nincs licenc-URL (${l})`);
  }
});

test('SPH-0058: napi forgó pillanatkép az első mentés ELŐTTI állapotról, legfeljebb 3 nap', () => {
  const mem = new Map();
  globalThis.localStorage = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)) };
  const RealDate = Date;
  const at = (iso) => { globalThis.Date = class extends RealDate { constructor(...a) { super(...(a.length ? a : [iso])); } static now() { return new RealDate(iso).getTime(); } }; };
  try {
    at('2026-01-01T10:00:00Z'); save({ v: 2, marker: 'A' }); assert.equal(listSnapshots().length, 0, 'az első mentés előtt nincs mit őrizni');
    save({ v: 2, marker: 'B' }); assert.equal(listSnapshots().length, 1, 'a második mentés az A állapotot őrzi');
    assert.equal(readSnapshot(0).marker, 'A');
    save({ v: 2, marker: 'C' }); assert.equal(listSnapshots().length, 1, 'ugyanazon a napon nem készül újabb');
    for (const [d, m] of [['2026-01-02', 'D'], ['2026-01-03', 'E'], ['2026-01-04', 'F'], ['2026-01-05', 'G']]) { at(d + 'T10:00:00Z'); save({ v: 2, marker: m }); }
    assert.equal(listSnapshots().length, 3, 'legfeljebb 3 pillanatkép');
    assert.equal(listSnapshots()[0].at, '2026-01-05');
  } finally { globalThis.Date = RealDate; delete globalThis.localStorage; }
});

test('SPH-0085: súlyösszegzés és tisztítás', () => {
  assert.equal(weightSummary({}), null);
  const s = weightSummary({ '2026-01-01': 80, '2026-01-02': 79.5, '2026-01-03': 79 });
  assert.equal(s.last, 79); assert.equal(s.delta, -1); assert.equal(s.avg7, 79.5); assert.equal(s.rows.length, 3);
  const d = sanitize({ weights: { '2026-01-01': 80.123, 'rossz': 70, '2026-01-02': 5, '2026-01-03': 500 } }, new Set(), new Set());
  assert.deepEqual(d.weights, { '2026-01-01': 80.1 });
});

test('SPH-0054: az értékelések tisztítása (ismeretlen recept, érvénytelen érték kiesik)', () => {
  const d = sanitize({ ratings: { a: 1, b: -1, c: 2, x: 1 } }, new Set(), new Set(['a', 'b', 'c']));
  assert.deepEqual(d.ratings, { a: 1, b: -1 });
});

test('SPH-0083: a heti terv szöveges változata', () => {
  const plan = emptyPlan(); plan[0].ebed = 'a'; plan[2].vacsora = 'b';
  const text = planText(plan, { a: { name: 'Leves' }, b: { name: 'Saláta' } });
  assert.equal(text, 'Heti terv\n\nHétfő\n  Ebéd: Leves\n\nSzerda\n  Vacsora: Saláta');
  assert.equal(planText(emptyPlan(), {}), '');
});

test('SPH-0048: az étkezési küszöbök a profil céljából jönnek, alapértelmezett célnál a régi értékek', () => {
  assert.deepEqual(mealLimits({ c: 100, p: 160 }), { maxCarb: 45, minProtein: 17 });
  assert.deepEqual(mealLimits(undefined), { maxCarb: 45, minProtein: 17 });
  assert.equal(mealLimits({ c: 200, p: 100 }).maxCarb, 90);
  assert.equal(fitnessMeal({ c: 60, p: 20 }, 'ebed', { c: 100, p: 160 }), false);
  assert.equal(fitnessMeal({ c: 60, p: 20 }, 'ebed', { c: 200, p: 160 }), true, 'a magasabb szénhidrát-plafon engedi');
});

test('SPH-0069: az AI-szöveg ütközése a profil kizárásaival', () => {
  const ingredientsList = ingredients;
  const profile = { ...emptyProfile(), allergens: ['dio'], diets: ['vegan'] };
  const hits = textViolations(['Diós sütemény', '200 g tojás', '1 ek. olívaolaj'], profile, ingredientsList).map((h) => h.name.toLowerCase());
  assert.ok(hits.some((n) => n.includes('tojás')), 'a vegán profil kizárja a tojást');
  assert.ok(hits.some((n) => n.includes('dió')), 'a dióallergia jelez');
  assert.deepEqual(textViolations(['1 ek. olívaolaj', '100 g paradicsom'], profile, ingredientsList), []);
  assert.deepEqual(textViolations(['tojás'], emptyProfile(), ingredientsList), []);
});

test('SPH-0057: heti összegzés csak legalább 3 naplózott napnál, a naplózott napok átlagából', () => {
  const ing = { a: { id: 'a', kcal: 100, p: 10, c: 0, f: 0, fiber: 0 } };
  const entry = (g) => ({ t: 'i', id: 'a', g });
  const log = { '2026-03-01': [entry(1000)], '2026-03-02': [entry(2000)] };
  assert.equal(weeklySummary(log, '2026-03-07', {}, ing, 2000), null, '2 nap kevés');
  log['2026-03-03'] = [entry(3000)];
  const w = weeklySummary(log, '2026-03-07', {}, ing, 2000);
  assert.equal(w.days, 3);
  assert.equal(w.kcal, 2000);
  assert.equal(w.near, 1);
  assert.equal(weeklySummary(log, '2026-03-30', {}, ing, 2000), null, 'a régi napok nem számítanak');
});

test('SPH-0091: az ékezetes babérlevél-azonosító aliassal él tovább a régi mentésekben', () => {
  assert.ok(ingredients.some((i) => i.id === 'baberlevel'));
  assert.ok(ingredients.every((i) => i.id.isAscii?.() ?? /^[\x00-\x7f]+$/.test(i.id)), 'minden azonosító ASCII');
  const d = sanitize({ pantry: ['babérlevel'], checked: ['babérlevel'] }, new Set(['baberlevel']), new Set());
  assert.deepEqual(d.pantry, ['baberlevel']);
  assert.deepEqual(d.checked, ['baberlevel']);
});

test('SPH-0074: a szezon-adat hónapjai érvényesek, az azonosítók léteznek, és a szezonlistát bővítik', () => {
  const { seasons } = load('data/seasons.json');
  assert.ok(Object.keys(seasons).length >= 50);
  for (const [id, months] of Object.entries(seasons)) {
    assert.ok(ing[id], `ismeretlen alapanyag: ${id}`);
    assert.ok(months.length && months.every((m) => Number.isInteger(m) && m >= 1 && m <= 12), `hibás hónapok: ${id}`);
  }
  setSeasonData({ gombaxx: [7] });
  assert.ok(seasonalIngredients('2026-07-10').has('gombaxx'));
  assert.ok(!seasonalIngredients('2026-01-10').has('gombaxx'));
  setSeasonData(seasons);
  assert.ok(seasonalIngredients('2026-07-10').has('cukkini'));
  setSeasonData({});
});

test('SPH-0045: byPantryRank a nagyobb lefedettséget, azonos aránynál a kevesebb hiányt részesíti előnyben', () => {
  const a = { ratio: 1, missing: [] }, b = { ratio: 0.5, missing: ['x'] }, c = { ratio: 0.5, missing: ['x', 'y'] };
  assert.deepEqual([c, b, a].sort(byPantryRank), [a, b, c]);
});
