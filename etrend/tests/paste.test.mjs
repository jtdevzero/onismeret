// SPH-0084: receptimport beillesztett szövegből.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseRecipeText, suggestIngredient } from '../js/core/recipe-text.js';

const ingredients = JSON.parse(readFileSync(new URL('../data/ingredients.json', import.meta.url), 'utf8'));
const TEXT = `Csirkés tészta
Hozzávalók:
- 200 g csirkemell
- 150 g tészta
- 1 db paradicsom
- 2 gerezd fokhagyma
- 1 ek olívaolaj
- 50 g parmezán
- 100 ml tejszín
- 1 csipet só
Elkészítés:
1. Főzd meg a tésztát 10 perc alatt.
2. Süsd meg a csirkét.
3. Keverd össze.`;

test('a beillesztett szöveg név, hozzávalók és lépések szerint tagolódik', () => {
  const r = parseRecipeText(TEXT);
  assert.equal(r.name, 'Csirkés tészta');
  assert.equal(r.ingredients.length, 8);
  assert.equal(r.steps.length, 3);
  assert.equal(r.minutes, 10);
});

test('legalább 6 a 8 hozzávaló-sorból alapanyaghoz párosul, a grammok a sorból jönnek', () => {
  const r = parseRecipeText(TEXT);
  const found = r.ingredients.map((row) => suggestIngredient(row, ingredients));
  const matched = found.filter(Boolean);
  assert.ok(matched.length >= 6, `felismert: ${matched.length}`);
  assert.equal(found[0].grams, 200);
  assert.match(ingredients.find((i) => i.id === found[0].id).name.toLowerCase(), /csirke/);
  for (const f of matched) assert.ok(ingredients.some((i) => i.id === f.id), 'létező alapanyag-azonosító');
});

test('értelmetlen sor nem párosul', () => {
  assert.equal(suggestIngredient('xyzzy qwerty', ingredients), null);
});
