import { costOf, macrosOf } from './nutrition.js';
import { fitnessMeal, SLOTS } from './plan.js';
import { seasonalIngredients } from './offers.js';
import { shoppingList } from './shopping.js';

/** Reprice a whole basket when replacing one meal, including the same packs purchased for other meals. */
export function optimizeShopping(plan, recipes, allowedRecipes, ingredients, { portions, pantry, stock, date }) {
  const seasonal = seasonalIngredients(date);
  const shortlist = allowedRecipes.filter((recipe) => recipe.items.some(([id]) => seasonal.has(id)))
    .map((recipe) => ({ recipe, cost: costOf(recipe.items, ingredients), macros: macrosOf(recipe.items, ingredients) }))
    .sort((a, b) => a.cost - b.cost || a.recipe.id.localeCompare(b.recipe.id));
  const options = Object.fromEntries(SLOTS.map((slot) => [slot, shortlist
    .filter(({ recipe, macros }) => recipe.meals.includes(slot) && fitnessMeal(macros, slot)).slice(0, 15)]));
  const basket = (week) => shoppingList(week, recipes, ingredients, portions, pantry, stock, date,
    { assumeUnmeasuredStock: false }).reduce((sum, item) => sum + item.ft, 0);
  const originalTotal = basket(plan);
  const chosen = new Set(plan.flatMap((day) => SLOTS.map((slot) => day[slot]).filter(Boolean)));
  const recommendations = [];
  for (const [day, entry] of plan.entries()) {
    for (const slot of SLOTS) {
      const current = entry[slot];
      if (!current || !Object.hasOwn(recipes, current)) continue;
      const before = macrosOf(recipes[current].items, ingredients);
      let best;
      for (const { recipe, macros } of options[slot]) {
        if (chosen.has(recipe.id) || Math.abs(macros.kcal - before.kcal) > 160 || macros.p < before.p * 0.8) continue;
        const next = plan.slice();
        next[day] = { ...entry, [slot]: recipe.id };
        const proposedTotal = basket(next);
        if (proposedTotal < originalTotal && (!best || proposedTotal < best.proposedTotal)) {
          best = { day, slot, current, replacement: recipe.id, proposedTotal, savings: originalTotal - proposedTotal };
        }
      }
      if (best) recommendations.push(best);
    }
  }
  return { originalTotal, recommendations: recommendations.sort((a, b) => b.savings - a.savings).slice(0, 6) };
}
