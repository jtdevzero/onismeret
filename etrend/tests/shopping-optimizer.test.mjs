import test from 'node:test';
import assert from 'node:assert/strict';
import { optimizeShopping } from '../js/core/shopping-optimizer.js';

const veg = { cat: 'zoldseg', kcal: 100, p: 20, c: 5, f: 1, fiber: 2 };
const ingredients = {
  sparga: { ...veg, name: 'Spárga', pack: { g: 250, ft: 1000, label: '250 g' } },
  hagyma: { ...veg, name: 'Hagyma', pack: { g: 500, ft: 500, label: '500 g' } },
  zeller: { ...veg, name: 'Zeller', pack: { g: 200, ft: 450, label: '200 g' } },
};
const recipes = {
  expensive: { id: 'expensive', name: 'Spárga', meals: ['ebed'], items: [['sparga', 150]] },
  spare: { id: 'spare', name: 'Hagymás köret', meals: ['vacsora'], items: [['hagyma', 200]] },
  replacement: { id: 'replacement', name: 'Hagymás tál', meals: ['ebed'], items: [['hagyma', 150]] },
  blocked: { id: 'blocked', name: 'Zelleres tál', meals: ['ebed'], items: [['zeller', 150]] },
};

test('seasonal swaps use whole basket pack savings and maintain dietary eligibility', () => {
  const plan = [{ ebed: 'expensive', vacsora: 'spare' }];
  const eligible = [recipes.expensive, recipes.spare, recipes.replacement];
  const options = { portions: 1, pantry: new Set(['hagyma']), stock: { hagyma: { grams: 50 } }, date: '2026-12-09' };
  const proposal = optimizeShopping(plan, recipes, eligible, ingredients, options);
  assert.equal(proposal.originalTotal, 1500);
  assert.deepEqual(proposal.recommendations, [
    { day: 0, slot: 'ebed', current: 'expensive', replacement: 'replacement', proposedTotal: 500, savings: 1000 },
  ]);
  assert.equal(plan[0].ebed, 'expensive');
  assert.equal(optimizeShopping(plan, recipes, eligible, ingredients, { ...options, date: '2026-06-09' }).recommendations.length, 0);
});
