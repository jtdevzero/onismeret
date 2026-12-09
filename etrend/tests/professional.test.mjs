import test from 'node:test';
import assert from 'node:assert/strict';
import { netPricePerKg, professionalAllergens, professionalCost, PROFESSIONAL_ALLERGENS, readSupplierPrices, recipePrice } from '../js/core/professional.js';
import { validExpiry } from '../js/ui/store.js';
test('batch costing and pricing',()=>{
 const c=professionalCost({ingredientCost:900,portions:10,yieldRate:.9,overhead:1000,labor:2000,foodCostRate:.25,vatRate:.2});
 assert.equal(c.ingredients,10000);
 assert.equal(c.total,13000);
 assert.equal(c.costPerServing,1300);
 assert.equal(c.netPrice,4000);
 assert.equal(c.grossPrice,4800);
 assert.equal(c.contribution,2700);
});
test('price covers modeled cost even if target food cost is high',()=>{
 const c=professionalCost({ingredientCost:100,portions:1,overhead:1000,foodCostRate:.5});
 assert.equal(c.netPrice,1100);
});
test('invalid input rejected',()=>{
 for(const patch of [{portions:0},{yieldRate:0},{foodCostRate:0},{labor:-1},{ingredientCost:NaN}])assert.throws(()=>professionalCost({ingredientCost:100,...patch}),RangeError);
});

const ingredients = { meat: { pack: { g: 1000, ft: 3000 }, allergens: [] },
  milk: { pack: { g: 1000, ft: 600 }, allergens: ['laktoz'],
    allergenEvidence: { szulfit: { status: 'cross-contact', source: 'Csomagolási adatlap' },
      csillagfurt: { status: 'present', source: '' } } } };
const record = { supplier: 'Piac', ingredient: 'meat', date: '2026-12-09', grams: 500, price: 1270 };

test('gross, net and unknown purchase records remain distinguishable after loading', () => {
  const [legacy, current] = readSupplierPrices([record, { ...record, basis: 'gross', vat: .27 },
    { ...record, price: 'invalid' }, null], ingredients, validExpiry);
  assert.equal(legacy.basis, 'unknown');
  assert.equal(netPricePerKg(legacy), null);
  assert.equal(netPricePerKg(current), 2000);
});

test('the calculator ignores future and unclassified prices and discloses catalogue fallback', () => {
  const rows = readSupplierPrices([
    { ...record, price: 1000, basis: 'net' },
    { ...record, price: 500 },
    { ...record, price: 1, basis: 'net', date: '2026-12-10' },
  ], ingredients, validExpiry);
  const recipe = { items: [['meat', 100], ['milk', 500]] };
  const withoutFallback = recipePrice(recipe, ingredients, rows, { date: record.date, source: 'supplier-only', catalogueVat: .25 });
  assert.equal(withoutFallback.total, null);
  assert.deepEqual(withoutFallback.lines.map((line) => line.cost), [200, null]);
  const mixed = recipePrice(recipe, ingredients, rows, { date: record.date, source: 'supplier', catalogueVat: .25 });
  assert.equal(mixed.total, 440);
  assert.deepEqual(mixed.lines.map((line) => line.supplier), ['Piac', null]);
});

test('allergen matrix covers the 14 regulated categories and treats missing evidence as unknown', () => {
  const result = professionalAllergens({ items: [['meat', 100], ['milk', 500], ['unknown', 40]] }, ingredients);
  assert.equal(Object.keys(PROFESSIONAL_ALLERGENS).length, 14);
  assert.equal(result.tej, 'present');
  assert.equal(result.szulfit, 'cross-contact');
  assert.equal(result.csillagfurt, 'unknown');
  assert.equal(result.gluten, 'unknown');
  assert.equal(Object.hasOwn(result, 'laktoz'), false);
});
