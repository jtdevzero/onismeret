import test from 'node:test';
import assert from 'node:assert/strict';
import { recipeQuality } from '../js/core/recipe-quality.js';
import { weeklyInsights } from '../js/core/weekly-insights.js';
import { shoppingList } from '../js/core/shopping.js';
import { SLOTS } from '../js/core/plan.js';

const ing = {
  potato: { name: 'Burgonya', cat: 'zoldseg', kcal: 80, p: 2, c: 16, f: 0, fiber: 2,
    pack: { g: 250, ft: 100, label: '250 g' } },
};
const soup = { name: 'Leves', time: 40, items: [['potato', 200]], steps: ['Hámozd meg.', 'Főzd puhára.'] };

test('recipe quality estimates only from sound ingredient records and amounts', () => {
  const good = recipeQuality(soup, ing);
  assert.equal(good.complete, true);
  assert.deepEqual(good.nutrition, { kcal: 160, p: 4, c: 32, f: 0, fiber: 4 });
  const sparse = recipeQuality({ ...soup, steps: [] }, ing);
  assert.equal(sparse.complete, false);
  assert.equal(sparse.nutrition.kcal, 160);
  const missing = recipeQuality({ ...soup, items: [['toString', 100], ['unknown', -1], ['unknown', 1]] }, ing);
  assert.deepEqual(missing.missing, ['toString', 'unknown']);
  assert.equal(missing.nutrition, null);
  const corrupt = recipeQuality(soup, { potato: { ...ing.potato, p: null } });
  assert.deepEqual(corrupt.incompleteNutrition, ['potato']);
  assert.equal(corrupt.nutrition, null);
});

test('weekly report keeps unknown times and measured stock separate from an estimated parallel schedule', () => {
  const plan = [{ ebed: 'soup', vacsora: 'salad', snack: 'snack' }, {}];
  const recipes = { soup, salad: { ...soup, name: 'Saláta', time: 20 }, snack: { ...soup, time: 0 } };
  const rows = shoppingList(plan, recipes, ing, 1, new Set(['potato']), { potato: { grams: 100 } });
  assert.equal(rows[0].requiredGrams, 600);
  assert.equal(rows[0].grams, 500);
  assert.equal(rows[0].packs, 2);
  assert.equal(weeklyInsights(plan, recipes, SLOTS, rows).totalMinutes, 60);
  const report = weeklyInsights(plan, recipes, SLOTS, rows, 2);
  assert.deepEqual(report.days, [
    { index: 0, count: 3, minutes: 60, parallelMinutes: 40, unknownTimes: 1 },
    { index: 1, count: 0, minutes: 0, parallelMinutes: 0, unknownTimes: 0 },
  ]);
  assert.equal(report.plannedMeals, 3);
  assert.equal(report.missingStock, 1);
  assert.equal(report.unknownStock, 0);
  assert.equal(report.surplusGrams, 0);
});

test('forecast counts unmeasured stock as a purchasing item while leaving the existing shopping list policy intact', () => {
  const plan = [{ ebed: 'soup' }];
  const stock = new Set(['potato']);
  assert.equal(shoppingList(plan, { soup }, ing, 1, stock)[0].packs, 0);
  const [forecast] = shoppingList(plan, { soup }, ing, 1, stock, {}, '', { assumeUnmeasuredStock: false });
  assert.equal(forecast.availableGrams, null);
  assert.equal(forecast.remainingGrams, null);
  assert.equal(forecast.stockQuantityUnknown, true);
  assert.equal(forecast.missingGrams, 200);
  assert.equal(forecast.surplusGrams, 50);
});
