import { pantryMatch } from './filters.js';

// Közép-európai szezonok. A téli listán tárolható zöldségek szerepelnek.
const SPRING = ['sparga', 'spenot', 'ujhagyma', 'salata', 'rukkola'];
const SUMMER = ['eper', 'afonya', 'malna', 'uborka', 'cukkini', 'paradicsom', 'paprika', 'zoldbab', 'padlizsan'];
const AUTUMN = ['karfiol', 'brokkoli', 'gomba', 'kaposzta', 'sargarepa', 'zeller'];
const WINTER = ['kaposzta', 'savanyukaposzta', 'sargarepa', 'zeller', 'hagyma'];
const MONTHS = [WINTER, WINTER, WINTER, SPRING, [...SPRING, 'eper'], [...SPRING, ...SUMMER], SUMMER, SUMMER, [...SUMMER, ...AUTUMN], AUTUMN, [...AUTUMN, ...WINTER], WINTER];

// SPH-0074: az alapanyagonkénti szezon-hónapok (data/seasons.json) kiegészítik a kézi havi listát.
let seasonData = {};
export const setSeasonData = (data) => { seasonData = data && typeof data === 'object' ? data : {}; };
export function seasonalIngredients(date) {
  const month = Number(date.slice(5, 7));
  const set = new Set(MONTHS[month - 1]);
  for (const [id, months] of Object.entries(seasonData)) if (Array.isArray(months) && months.includes(month)) set.add(id);
  return set;
}

export function dailyOffers(recipes, { date, pantry, ingredients, favorites }) {
  const seasonal = seasonalIngredients(date);
  const preferred = new Set(favorites);
  const meals = recipes.filter((recipe) => recipe.meals.some((slot) => slot === 'ebed' || slot === 'vacsora'));
  const candidates = meals.map((recipe) => ({
    recipe,
    match: pantryMatch(recipe, pantry, ingredients),
    seasonal: [...new Set(recipe.items.map(([id]) => id).filter((id) => seasonal.has(id)))],
    favorite: preferred.has(recipe.id),
  }));
  const inSeason = candidates.filter((offer) => offer.seasonal.length);
  const pool = inSeason.length ? inSeason : candidates;
  return pool.sort((a, b) =>
    Number(!b.match.missing.length) - Number(!a.match.missing.length)
    || Number(b.favorite) - Number(a.favorite)
    || b.match.ratio - a.match.ratio
    || b.seasonal.length - a.seasonal.length
    || a.recipe.id.localeCompare(b.recipe.id)
  ).slice(0, 3);
}
