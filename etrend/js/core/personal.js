export const flavors = {
  friss: { name: 'Friss, citrusos', ingredients: ['citromle', 'limele', 'narancs', 'kapor', 'frisskoriander'] },
  csipos: { name: 'Csípős, fűszeres', ingredients: ['chilipehely', 'gochujang', 'curry', 'gyomber'] },
  umami: { name: 'Umamis, telt', ingredients: ['gomba', 'szojaszosz', 'parmezan', 'halszosz', 'passata'] },
  zold: { name: 'Zöldfűszeres', ingredients: ['bazsalikom', 'kapor', 'petrezselyem', 'oregano', 'pesto'] },
  edes: { name: 'Édeskés, gyümölcsös', ingredients: ['alma', 'datolya', 'mango', 'fahej', 'afonya'] },
};
export const defaultPersonal = () => ({ flavors: [], ingredients: [], reviews: {}, cooking: [] });

export function sanitizePersonal(raw, ingredientIds, recipeIds, validDate) {
  const personal = defaultPersonal();
  if (!raw || typeof raw !== 'object') return personal;
  const ids = (values, valid, limit) => Array.isArray(values) ? [...new Set(values.filter(valid))].slice(0, limit) : [];
  personal.flavors = ids(raw.flavors, (id) => typeof id === 'string' && Object.hasOwn(flavors, id), 5);
  personal.ingredients = ids(raw.ingredients, (id) => ingredientIds.has(id), 25);
  for (const [id, input] of Object.entries(raw.reviews || {}).slice(0, 1000)) {
    if (!recipeIds.has(id)) continue;
    const rating = Number.isInteger(input?.rating) && input.rating >= 1 && input.rating <= 5 ? input.rating : 0;
    const note = typeof input?.note === 'string' ? input.note.trim().slice(0, 1600) : '';
    if (rating || note) personal.reviews[id] = { rating, note };
  }
  personal.cooking = (Array.isArray(raw.cooking) ? raw.cooking.slice(0, 800) : []).filter((entry) =>
    entry && recipeIds.has(entry.recipe) && validDate(entry.date)
      && typeof entry.id === 'string' && /^[a-f0-9-]{36}$/.test(entry.id))
    .map(({ id, date, recipe }) => ({ id, date, recipe }));
  return personal;
}

export function personalRecommendation(personal, recipeIndex) {
  const wanted = new Set(personal.ingredients);
  const preferred = new Set(personal.flavors.flatMap((id) => flavors[id].ingredients));
  const learned = new Map();
  for (const [id, review] of Object.entries(personal.reviews)) {
    if (!Object.hasOwn(recipeIndex, id) || !review.rating) continue;
    for (const [ingredient] of recipeIndex[id].items) {
      learned.set(ingredient, (learned.get(ingredient) || 0) + (review.rating - 3));
    }
  }
  return (recipe) => {
    const matches = new Set(recipe.items.map(([id]) => id));
    const total = [...matches].reduce((sum, id) => sum + Number(wanted.has(id)) * 3 + Number(preferred.has(id)) * 2
      + Math.max(-2, Math.min(2, learned.get(id) || 0)) * 0.3, 0);
    return total / Math.max(1, matches.size);
  };
}

export function cookingStats(cooking, recipes, year) {
  const months = Array(12).fill(0);
  const dishes = new Set();
  const cuisines = new Map();
  for (const entry of cooking) {
    if (!entry.date.startsWith(year + '-') || !Object.hasOwn(recipes, entry.recipe)) continue;
    const recipe = recipes[entry.recipe];
    months[Number(entry.date.slice(5, 7)) - 1]++;
    dishes.add(entry.recipe);
    if (recipe.cuisine) cuisines.set(recipe.cuisine, (cuisines.get(recipe.cuisine) || 0) + 1);
  }
  return {
    months, count: months.reduce((total, value) => total + value, 0), dishes: dishes.size,
    cuisines: [...cuisines.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])),
  };
}
