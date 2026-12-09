/** A régi, mennyiség nélküli jelöléshez nem becsülünk készletet. */
export function stockGrams(pantry, id, needed) {
  return pantry instanceof Map ? Math.min(needed, pantry.get(id) ?? 0) : pantry.has(id) ? needed : 0;
}

export const validStock = (grams) => Number.isInteger(grams) && grams > 0 && grams <= 100000;
