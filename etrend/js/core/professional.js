import { costOf } from './nutrition.js';

export const PROFESSIONAL_ALLERGENS = {
  gluten: 'Glutént tartalmazó gabonafélék', rak: 'Rákfélék', tojas: 'Tojás', hal: 'Hal',
  foldimogyoro: 'Földimogyoró', szoja: 'Szója', tej: 'Tej, laktózzal együtt', dio: 'Diófélék',
  zeller: 'Zeller', mustar: 'Mustár', szezam: 'Szezámmag',
  szulfit: 'Kén-dioxid és szulfitok', csillagfurt: 'Csillagfürt', puhatestu: 'Puhatestűek',
};

export function professionalCost({
  ingredientCost, portions = 1, yieldRate = 1, overhead = 0, labor = 0, foodCostRate = 0.3, vatRate = 0,
}) {
  const values = [ingredientCost, portions, yieldRate, overhead, labor, foodCostRate, vatRate];
  if (!values.every(Number.isFinite) || ingredientCost < 0 || portions <= 0 || yieldRate <= 0 || yieldRate > 1
      || overhead < 0 || labor < 0 || foodCostRate <= 0 || foodCostRate > 1 || vatRate < 0 || vatRate > 1) {
    throw new RangeError('Érvénytelen kalkulációs adat');
  }
  const ingredients = ingredientCost * portions / yieldRate;
  const total = ingredients + overhead + labor;
  const ingredientPerServing = ingredients / portions;
  const costPerServing = total / portions;
  const netPrice = Math.max(costPerServing, ingredientPerServing / foodCostRate);
  const grossPrice = netPrice * (1 + vatRate);
  if (!Number.isFinite(grossPrice)) throw new RangeError('A kalkuláció túllépi a számolási tartományt');
  const contribution = netPrice - costPerServing;
  return { ingredients, total, ingredientPerServing, costPerServing, netPrice, grossPrice, contribution,
    margin: netPrice ? contribution / netPrice : 0, actualFoodCostRate: netPrice ? ingredientPerServing / netPrice : 0 };
}

export function readSupplierPrices(raw, ingredients, validDate) {
  const unique = new Map();
  for (const [index, row] of (Array.isArray(raw) ? raw.slice(-2000) : []).entries()) {
    if (typeof row?.supplier !== 'string' || !row.supplier.trim() || !Object.hasOwn(ingredients, row.ingredient)
        || !validDate(row.date) || !Number.isFinite(row.grams) || row.grams < 1 || row.grams > 1_000_000
        || !Number.isFinite(row.price) || row.price < 0 || row.price > 100_000_000) continue;
    const id = typeof row.id === 'string' && /^[a-z0-9-]{1,48}$/.test(row.id) ? row.id : `legacy-${index}`;
    const gross = row.basis === 'gross' && Number.isFinite(row.vat) && row.vat >= 0 && row.vat <= 1;
    unique.set(id, { id, supplier: row.supplier.trim().slice(0, 120), ingredient: row.ingredient, date: row.date,
      grams: row.grams, price: row.price, basis: gross ? 'gross' : row.basis === 'net' ? 'net' : 'unknown',
      vat: gross ? row.vat : null });
  }
  return [...unique.values()];
}

export function netPricePerKg(row) {
  if (!row || row.basis === 'unknown') return null;
  const net = row.basis === 'gross' ? row.price / (1 + row.vat) : row.price;
  return net / row.grams * 1000;
}

/** Missing or unclassified supplier amounts use a disclosed price estimate only when requested. */
export function recipePrice(recipe, ingredients, records, { date, source, catalogueVat, supplier = '' }) {
  const latest = new Map();
  for (const row of records) {
    if (row.date > date || row.basis === 'unknown' || (supplier && row.supplier !== supplier)) continue;
    if (!latest.has(row.ingredient) || row.date >= latest.get(row.ingredient).date) latest.set(row.ingredient, row);
  }
  const lines = recipe.items.map(([id, grams]) => {
    const quote = source === 'catalog' ? null : latest.get(id);
    if (quote) return { id, cost: grams / 1000 * netPricePerKg(quote), supplier: quote.supplier, date: quote.date };
    const cataloguePrice = source === 'supplier-only' ? null : costOf([[id, grams]], ingredients) / (1 + catalogueVat);
    return { id, cost: cataloguePrice, supplier: null, date: null };
  });
  return { lines, total: lines.some((line) => line.cost === null) ? null : lines.reduce((sum, line) => sum + line.cost, 0) };
}

export function professionalAllergens(recipe, ingredients) {
  const result = Object.fromEntries(Object.keys(PROFESSIONAL_ALLERGENS).map((id) => [id, 'unknown']));
  for (const [id] of recipe.items) {
    const ingredient = Object.hasOwn(ingredients, id) ? ingredients[id] : undefined;
    for (const tag of ingredient?.allergens || []) {
      const allergen = tag === 'laktoz' ? 'tej' : tag;
      if (Object.hasOwn(result, allergen)) result[allergen] = 'present';
    }
    for (const [allergen, evidence] of Object.entries(ingredient?.allergenEvidence || {})) {
      if (!Object.hasOwn(result, allergen) || typeof evidence?.source !== 'string' || !evidence.source.trim()) continue;
      if (evidence.status === 'present') result[allergen] = 'present';
      if (evidence.status === 'cross-contact' && result[allergen] !== 'present') result[allergen] = 'cross-contact';
    }
  }
  return result;
}
