// Katalógusszűkítés: a rejtett receptek nem listázódnak, de a felhasználó adatai tovább működnek.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { listedRecipes } from '../js/core/catalog.js';
import { violations, emptyProfile } from '../js/core/filters.js';
import { CUISINES } from '../js/core/cuisines.js';
import { suggestCountryMenu, validCountryMenu, readGuestMenu, writeGuestMenu } from '../js/core/menus.js';
import { SLOTS } from '../js/core/plan.js';

const load = (f) => JSON.parse(readFileSync(new URL(`../${f}`, import.meta.url), 'utf8'));
const base = load('data/recipes.json'), extra = load('data/recipes-extra.json'), ingredients = load('data/ingredients.json');
const recipes = [...base, ...extra.filter((r) => !base.some((b) => b.id === r.id))];
const hidden = new Set(load('data/hidden-recipes.json'));
const ids = new Set(recipes.map((r) => r.id));
const visible = listedRecipes(recipes, hidden);
const countries = Object.keys(CUISINES).filter((c) => CUISINES[c].country);

test('a rejtett lista létező recepteket jelöl, a látható katalógus 200–300 elemű', () => {
  for (const id of hidden) assert.ok(ids.has(id), id);
  assert.equal(visible.length, recipes.length - hidden.size);
  assert.ok(visible.length >= 200 && visible.length <= 300, String(visible.length));
});

test('minden étkezésre és konyhára marad elég recept, országonként teljes menü', () => {
  for (const s of SLOTS) assert.ok(visible.filter((r) => r.meals.includes(s)).length >= 30, s);
  for (const c of Object.keys(CUISINES)) assert.ok(visible.filter((r) => r.cuisine === c).length >= 8, c);
  for (const c of countries) {
    const own = visible.filter((r) => r.cuisine === c);
    assert.ok(validCountryMenu(suggestCountryMenu(own), new Set(own.map((r) => r.id))), c);
  }
});

test('a felhasználó által hivatkozott rejtett recept megmarad a saját listáiban és menülinkjében', () => {
  const country = countries.find((c) => recipes.filter((r) => r.cuisine === c && hidden.has(r.id)).length >= 3);
  const mine = recipes.filter((r) => r.cuisine === country && hidden.has(r.id)).slice(0, 3).map((r) => r.id);
  const kept = listedRecipes(recipes, hidden, mine);
  assert.equal(kept.length, visible.length + 3);
  const eligible = new Set(kept.filter((r) => r.cuisine === country).map((r) => r.id));
  assert.ok(validCountryMenu(mine, eligible));
  assert.deepEqual(readGuestMenu(new URLSearchParams(writeGuestMenu({ ids: mine, guests: 4, title: '' })), eligible).ids, mine);
});

test('mentett állapot betöltése nem dobja el a rejtett receptekre mutató adatokat', async () => {
  const { sanitize, migrate } = await import('../js/ui/store.js');
  const [a] = [...hidden];
  const recipe = recipes.find((r) => r.id === a);
  const state = sanitize(migrate({ v: 2, plan: Array.from({ length: 7 }, () => ({ ebed: a })), favoriteRecipes: [a], ratings: { [a]: 1 }, log: { '2026-01-01': [{ t: 'r', id: a, n: 1, s: 'ebed' }] },
    cookbooks: [{ name: 'Régi', ids: [a] }], listExtras: [a] }), new Set(ingredients.map((i) => i.id)), ids, new Set(), new Map());
  assert.ok(recipe);
  assert.equal(Object.values(state.plans)[0][0].ebed, a);
  assert.deepEqual(state.favoriteRecipes, [a]);
  assert.equal(state.ratings[a], 1);
  assert.equal(state.log['2026-01-01'][0].id, a);
  assert.deepEqual(state.cookbooks[0].ids, [a]);
  assert.deepEqual(state.listExtras, [a]);
});

test('az alkalmazás a teljes katalógussal tölti be a mentett adatokat', () => {
  const app = readFileSync(new URL('../js/ui/app.js', import.meta.url), 'utf8');
  assert.match(app, /load\(new Set\(INGS\.map\(\(i\) => i\.id\)\), new Set\(RECIPES\.map/);
  assert.match(app, /const byId = \(\) => Object\.fromEntries\(all\(\)/);
});

test('legalább 40 vegán recept látszik, és a húsból vagy halból készült alapanyag mind állati eredetű', () => {
  const ing = Object.fromEntries(ingredients.map((i) => [i.id, i]));
  for (const i of ingredients) if (i.flags.some((f) => f === 'meat' || f === 'fish')) assert.ok(i.flags.includes('animal'), i.id);
  const vegan = visible.filter((r) => !violations(r, { ...emptyProfile(), diets: ['vegan'] }, ing).length);
  assert.ok(vegan.length >= 40, String(vegan.length));
});
