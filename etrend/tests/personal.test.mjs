import test from 'node:test';
import assert from 'node:assert/strict';
import { cookingStats, personalRecommendation, sanitizePersonal } from '../js/core/personal.js';
import { sanitize, validExpiry } from '../js/ui/store.js';

const lemonSoup = { id: 'soup', cuisine: 'olasz', items: [['citromle', 10], ['hagyma', 25]] };
const onions = { id: 'onions', cuisine: 'francia', items: [['hagyma', 60]] };
const recipes = { soup: lemonSoup, onions };
const favoriteIngredients = new Set(['hagyma', 'citromle']);
const recipeIds = new Set(['soup', 'onions']);

test('personal preferences and reviews drive ranking, while an old save gets empty personal state', () => {
  assert.deepEqual(sanitize({}, favoriteIngredients, recipeIds).personal, { flavors: [], ingredients: [], reviews: {}, cooking: [] });
  const preferences = sanitizePersonal({ flavors: ['friss', 'constructor'], ingredients: ['citromle', 'foreign'],
    reviews: { soup: { rating: 5, note: 'Próba' }, onions: { rating: 42, note: '' } } }, favoriteIngredients, recipeIds, validExpiry);
  assert.deepEqual(preferences.flavors, ['friss']);
  assert.deepEqual(preferences.ingredients, ['citromle']);
  assert.deepEqual(preferences.reviews, { soup: { rating: 5, note: 'Próba' } });
  const score = personalRecommendation(preferences, recipes);
  assert.ok(score(lemonSoup) > score(onions));
});

test('Wrapped groups actual cooking records by year, distinct recipe and cuisine', () => {
  const stat = cookingStats([{ date: '2026-03-10', recipe: 'soup' }, { date: '2026-03-20', recipe: 'soup' },
    { date: '2025-03-20', recipe: 'onions' }], recipes, '2026');
  assert.equal(stat.months[2], 2);
  assert.equal(stat.count, 2);
  assert.equal(stat.dishes, 1);
  assert.deepEqual(stat.cuisines, [['olasz', 2]]);
});
