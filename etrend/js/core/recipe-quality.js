import { KEYS, macrosOf } from './nutrition.js';

/** Check recipe structure and nutrition data separately so a missing step does not erase a valid calculation. */
export function recipeQuality(recipe, ingredients) {
  const issues = [];
  const missing = new Set();
  const incompleteNutrition = new Set();
  const items = Array.isArray(recipe?.items) ? recipe.items : [];
  const seen = new Set();
  let validAmounts = items.length > 0;
  if (typeof recipe?.name !== 'string' || !recipe.name.trim()) issues.push('Hiányzó receptnév');
  if (!items.length) issues.push('Hiányzó alapanyaglista');
  for (const row of items) {
    if (!Array.isArray(row) || row.length !== 2 || typeof row[0] !== 'string' || !row[0].trim()) {
      issues.push('Hibás alapanyagsor');
      validAmounts = false;
      continue;
    }
    const [id, grams] = row;
    if (!Object.hasOwn(ingredients, id)) missing.add(id);
    else if (!KEYS.every((key) => Number.isFinite(ingredients[id]?.[key]) && ingredients[id][key] >= 0)) {
      incompleteNutrition.add(id);
    }
    if (!Number.isFinite(grams) || grams <= 0) {
      issues.push('Érvénytelen mennyiség: ' + id);
      validAmounts = false;
    }
    if (seen.has(id)) {
      issues.push('Ismétlődő alapanyag: ' + id);
      validAmounts = false;
    }
    seen.add(id);
  }
  const steps = Array.isArray(recipe?.steps) ? recipe.steps : [];
  if (steps.length < 2 || steps.some((step) => typeof step !== 'string' || !step.trim())) {
    issues.push('Hiányos elkészítési útmutató');
  }
  if (!Number.isFinite(recipe?.time) || recipe.time <= 0) issues.push('Hiányzó elkészítési idő');
  const nutrition = validAmounts && !missing.size && !incompleteNutrition.size ? macrosOf(items, ingredients) : null;
  return { issues, missing: [...missing], incompleteNutrition: [...incompleteNutrition],
    complete: issues.length === 0 && nutrition !== null, nutrition };
}
