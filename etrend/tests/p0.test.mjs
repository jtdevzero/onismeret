// Az audit 0. hullámának (P0) regressziós tesztjei.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ingredientViolations, emptyProfile, violations } from '../js/core/filters.js';
import { sanitize, migrate, defaults, SCHEMA } from '../js/ui/store.js';

const load = (f) => JSON.parse(readFileSync(new URL('../' + f, import.meta.url), 'utf8'));
const ingredients = load('data/ingredients.json');
const ing = Object.fromEntries(ingredients.map((i) => [i.id, i]));

test('SPH-0009: tejet/tojást/laktózt tartalmazó alapanyag nem átjárható a vegán szűrőn', () => {
  const vegan = { ...emptyProfile(), diets: ['vegan'] };
  for (const i of ingredients) {
    if (i.allergens.some((a) => ['tej', 'laktoz', 'tojas'].includes(a))) {
      assert.ok(ingredientViolations(i, vegan).length > 0, `${i.id} átmegy a vegán szűrőn`);
    }
  }
});

test('SPH-0001: az alapanyag-szűrő az étrendi jelzőket is érvényesíti', () => {
  const pork = ingredients.find((i) => i.flags.includes('pork'));
  const veg = ingredients.find((i) => i.flags.includes('meat'));
  assert.ok(pork && veg);
  assert.ok(ingredientViolations(pork, { ...emptyProfile(), diets: ['sertesmentes'] }).length);
  assert.ok(ingredientViolations(veg, { ...emptyProfile(), diets: ['vegetarianus'] }).length);
  assert.equal(ingredientViolations(veg, emptyProfile()).length, 0);
  const r = { items: [[veg.id, 100]] };
  assert.ok(violations(r, { ...emptyProfile(), diets: ['vegetarianus'] }, ing).length);
});

const ids = (arr) => new Set(arr);
test('SPH-0003: a séma-verzió és a migráció', () => {
  assert.equal(defaults().v, SCHEMA);
  assert.equal(migrate({ weight: 70 }).v, SCHEMA);
  const s = sanitize({ weight: 70 }, ids(['a']), ids([]));
  assert.equal(s.v, SCHEMA);
});

test('SPH-0004: az ismeretlen azonosítók árva-gyűjtőbe kerülnek, és visszaállnak', () => {
  const s1 = sanitize({ pantry: ['a', 'regi-elem'], favoriteRecipes: ['r9'] }, ids(['a']), ids([]));
  assert.deepEqual(s1.pantry, ['a']);
  assert.deepEqual(s1.orphans.pantry, ['regi-elem']);
  assert.deepEqual(s1.orphans.favoriteRecipes, ['r9']);
  const s2 = sanitize(JSON.parse(JSON.stringify(s1)), ids(['a', 'regi-elem']), ids(['r9']));
  assert.deepEqual(s2.pantry.sort(), ['a', 'regi-elem']);
  assert.deepEqual(s2.favoriteRecipes, ['r9']);
  assert.equal(s2.orphans.pantry, undefined);
});

test('SPH-0014: az onboarding jelző megmarad, alapértelmezetten hamis', () => {
  assert.equal(defaults().onboarded, false);
  assert.equal(sanitize({ onboarded: true }, ids([]), ids([])).onboarded, true);
  assert.equal(sanitize({ onboarded: 'igen' }, ids([]), ids([])).onboarded, false);
});

import { normalizeText, parseMinutes } from '../js/core/text.js';
test('SPH-0045: közös szövegnormalizáló és percértelmező', () => {
  assert.equal(normalizeText('Őzgerinc ÉS Istenem'), 'ozgerinc es istenem');
  assert.equal(parseMinutes('Süsd 12 percig.'), 12);
  assert.equal(parseMinutes('Süsd 10–12 perc alatt.'), 10);
  assert.equal(parseMinutes('Pihentesd 2,5 percet'), 0);
  assert.equal(parseMinutes('Sütés 240 percig'), 0);
  assert.equal(parseMinutes('Keverd össze'), 0);
});

import { aggregateNeeds, shoppingList } from '../js/core/shopping.js';
test('SPH-0045: az aggregáció egyetlen motorból jön, a lista és az előfőzés ugyanazt számolja', () => {
  const [a, b] = ingredients.slice(0, 2);
  const byId = { r1: { id: 'r1', name: 'R1', items: [[a.id, 100], [b.id, 50]] }, r2: { id: 'r2', name: 'R2', items: [[a.id, 40]] } };
  const plan = [{ reggeli: 'r1' }, { ebed: 'r2' }];
  const need = aggregateNeeds(plan, byId, 2);
  assert.equal(need.get(a.id).grams, 280);
  assert.deepEqual([...need.get(a.id).uses].sort(), ['R1', 'R2']);
  const list = shoppingList(plan, byId, ing, 2);
  assert.equal(list.find((x) => x.id === a.id).requiredGrams, 280);
});
