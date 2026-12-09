import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { macrosOf } from '../js/core/nutrition.js';

test('standalone sauce recipes use measured quantities from the ingredient catalogue', () => {
  const load = (name) => JSON.parse(readFileSync(new URL('../data/' + name + '.json', import.meta.url), 'utf8'));
  const ingredients = Object.fromEntries(load('ingredients').map((item) => [item.id, item]));
  const sauces = load('sauces');
  assert.equal(new Set(sauces.map((sauce) => sauce.id)).size, sauces.length);
  assert.ok(sauces.length >= 6);
  for (const sauce of sauces) {
    assert.ok(sauce.servings > 0 && sauce.time > 0 && sauce.steps.length > 1);
    assert.ok(sauce.items.every(([id, grams]) => Object.hasOwn(ingredients, id) && grams > 0));
    assert.ok(macrosOf(sauce.items, ingredients).kcal > 0);
  }
});
