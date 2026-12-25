// SPH-0061: naptári hetek, a v2→v3 migráció és a háztartási mentés kompatibilitása.
import test from 'node:test';
import assert from 'node:assert/strict';
import { load, save, sanitize, migrate, serialize, defaults, SCHEMA } from '../js/ui/store.js';
import { DAYS, emptyPlan, mondayOf, isWeekKey, weekPlanOf, editWeek, copyWeek, planText } from '../js/core/plan.js';
import { dayKey, shiftDay } from '../js/core/log.js';
import { householdSnapshot, mergeHouseholdPlans, combineHouseholdRecipes } from '../js/core/cloud.js';

const ING = new Set(['tojas']), REC = new Set(['a', 'b']);
const today = dayKey(new Date()), monday = mondayOf(today);
const week = (day, slot, id) => { const w = emptyPlan(); w[day][slot] = id; return w; };
const loadIt = () => load(ING, REC, new Set(), new Map());

function storage(seed = {}, { quotaOn } = {}) {
  const data = new Map(Object.entries(seed));
  globalThis.localStorage = {
    getItem: (k) => (data.has(k) ? data.get(k) : null),
    setItem: (k, v) => { if (quotaOn?.(k)) throw new Error('QuotaExceededError'); data.set(k, String(v)); },
    removeItem: (k) => data.delete(k),
  };
  return data;
}

const v2 = () => ({
  v: 2, rev: 7, onboarded: true, people: [{ name: 'Éva', share: 1.5 }], weight: 71,
  plan: week(2, 'ebed', 'a'), pantry: ['tojas'], checked: ['tojas'], listExtras: ['b'], favoriteRecipes: ['b'], manualList: [{ n: 'só', done: true }],
  log: { '2026-01-05': [{ t: 'r', id: 'a', n: 1, s: 'ebed' }] }, water: { '2026-01-05': 3 }, weights: { '2026-01-05': 71 },
});

test('hétkulcsok: hétfő, év- és óraátállítás-határ', () => {
  assert.equal(mondayOf('2027-01-03'), '2026-12-28');
  assert.equal(mondayOf('2026-03-29'), '2026-03-23');
  assert.equal(mondayOf('2026-10-26'), '2026-10-26');
  assert.ok(isWeekKey('2026-12-28'));
  for (const bad of ['2026-12-29', '2026-13-01', '2026-02-30', '__proto__', 'x']) assert.equal(isWeekKey(bad), false, bad);
});

test('v2 → v3: a sablonhét az aktuális hétre kerül, minden más adat változatlan, a korábbi állapot megmarad', () => {
  const original = JSON.stringify(v2()), data = storage({ 'etrend.v1': original });
  const state = loadIt();
  assert.equal(state.v, SCHEMA);
  assert.deepEqual(Object.keys(state.plans), [monday]);
  assert.deepEqual(state.plans[monday], v2().plan);
  const before = sanitize(v2(), ING, REC);
  for (const key of Object.keys(before)) if (!['v', 'rev', 'plans'].includes(key)) assert.deepEqual(state[key], before[key], key);
  assert.equal(data.get('etrend.v1.backup.v2'), original);
  const stored = JSON.parse(data.get('etrend.v1'));
  assert.equal(stored.v, 3);
  assert.equal(stored.planWeek, monday);
  assert.deepEqual(stored.plan, v2().plan, 'a régi verziók számára a tükör');
  assert.deepEqual(loadIt().plans, state.plans, 'az újratöltés nem változtat');
  assert.equal(data.get('etrend.v1.backup.v2'), original);
});

test('v1 és hibás terv: nem keletkezik üres vagy szemét hét', () => {
  storage({ 'etrend.v1': JSON.stringify({ v: 1, plan: 'rossz', weight: 66 }) });
  const state = loadIt();
  assert.deepEqual(state.plans, {});
  assert.equal(state.weight, 66);
  assert.deepEqual(sanitize(migrate({ v: 2, plan: emptyPlan() }), ING, REC).plans, {});
  assert.deepEqual(sanitize({ v: 3, plans: { '2026-12-29': week(0, 'ebed', 'a'), 'x': 1, [monday]: 'rossz' } }, ING, REC).plans, {});
});

test('ha a biztonsági másolat nem fér el, a betöltés nem írja felül az eredetit', () => {
  const original = JSON.stringify(v2()), data = storage({ 'etrend.v1': original }, { quotaOn: (k) => k.includes('backup') });
  assert.deepEqual(loadIt().plans[monday], v2().plan);
  assert.equal(data.get('etrend.v1'), original);
});

test('egy régi lap által visszaírt v2 adatból a többi hét visszaáll, betöltéskor írás nélkül', () => {
  const next = shiftDay(monday, 7);
  const current = { ...defaults(), plans: { [monday]: week(0, 'ebed', 'a'), [next]: week(1, 'ebed', 'b') } };
  const v3 = serialize(current);
  // A régi kód: a v3 adatot félreteszi, a `plans`-t eldobja, a `plan` tükröt megtartja (és szerkesztheti).
  const downgraded = JSON.stringify({ v: 2, plan: week(3, 'vacsora', 'b') });
  const data = storage({ 'etrend.v1': downgraded, 'etrend.v1.backup.v3': v3 });
  const state = loadIt();
  assert.deepEqual(state.plans, { [monday]: week(3, 'vacsora', 'b'), [next]: week(1, 'ebed', 'b') });
  assert.equal(data.get('etrend.v1'), downgraded);
  assert.equal(save(state), true);
  assert.deepEqual(loadIt().plans, state.plans);
});

test('régi exportfájl importja és az új export visszatöltése', () => {
  const imported = sanitize(migrate(v2()), ING, REC);
  assert.deepEqual(imported.plans, { [monday]: v2().plan });
  imported.plans[shiftDay(monday, -7)] = week(6, 'snack', 'b');
  const again = sanitize(migrate(JSON.parse(serialize(imported, 1))), ING, REC);
  assert.deepEqual(again.plans, imported.plans);
});

test('hetek: olvasás nem hoz létre hetet, a másolat független és szűrt', () => {
  const plans = { [monday]: week(0, 'ebed', 'a') };
  weekPlanOf(plans, shiftDay(monday, 7));
  assert.deepEqual(Object.keys(plans), [monday]);
  const copy = copyWeek(plans[monday]);
  editWeek(plans, shiftDay(monday, 7))[0].ebed = 'b';
  copy[0].ebed = 'b';
  assert.equal(plans[monday][0].ebed, 'a');
  assert.equal(copyWeek(plans[monday], () => false)[0].ebed, null);
  assert.match(planText(plans[monday], { a: { name: 'Alma' } }, 'Heti terv · x'), /^Heti terv · x\n\nHétfő\n  Ebéd: Alma$/);
  assert.equal(plans[monday].length, DAYS.length);
});

test('háztartási mentés: a régi formátum mezői megmaradnak, a hetek korlátozott múlttal mennek', () => {
  const state = { ...defaults(), plans: { [monday]: week(0, 'ebed', 'a'), [shiftDay(monday, 7)]: week(1, 'ebed', 'b'), [shiftDay(monday, -7 * 20)]: week(2, 'ebed', 'a') } };
  const snapshot = householdSnapshot(state, today);
  assert.equal(snapshot.plan.length, 7);
  assert.equal(snapshot.plan[0].ebed, 'a');
  for (const key of ['people', 'pantry', 'pantryDetails', 'checked', 'custom']) assert.ok(key in snapshot, key);
  assert.equal(snapshot.planFrom, shiftDay(monday, -84));
  assert.deepEqual(Object.keys(snapshot.plans).sort(), [monday, shiftDay(monday, 7)]);
  assert.ok(!('log' in snapshot) && !('profile' in snapshot));
});

test('beolvasás: új mentés a planFrom-tól mérvadó, régi mentés csak az aktuális hetet cseréli', () => {
  const old = shiftDay(monday, -7 * 20), next = shiftDay(monday, 7);
  const local = { [old]: week(0, 'ebed', 'a'), [monday]: week(0, 'ebed', 'a'), [next]: week(0, 'ebed', 'a') };
  assert.deepEqual(mergeHouseholdPlans(local, { [monday]: week(1, 'ebed', 'b') }, shiftDay(monday, -84), today), { [old]: local[old], [monday]: week(1, 'ebed', 'b') });
  const legacy = mergeHouseholdPlans(local, { [monday]: week(1, 'ebed', 'b') }, undefined, today);
  assert.deepEqual(legacy, { ...local, [monday]: week(1, 'ebed', 'b') });
  assert.deepEqual(mergeHouseholdPlans(local, {}, undefined, today)[monday], emptyPlan());
});

test('azonosítóütközéskor a megtartott helyi hetek az átszámozott saját receptre mutatnak', () => {
  const local = { custom: [{ id: 'sajat-1', name: 'Enyém' }], log: {}, favoriteRecipes: [], cookbooks: [], plans: { [monday]: week(0, 'ebed', 'sajat-1') } };
  const joined = combineHouseholdRecipes(local, [{ id: 'sajat-1', name: 'Közös' }]);
  assert.equal(joined.plans[monday][0].ebed, joined.custom[1].id);
  assert.equal(joined.plans[monday][0].snack, null);
});
