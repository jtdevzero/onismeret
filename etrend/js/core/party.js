// Bár és buli: italok szűrése, bulikalkulátor. Tiszta függvények.
export const DRINK_KINDS = { '': 'Összes', koktel: 'Koktélok', mentes: 'Alkoholmentes', light: '≤ 3 g szénh.' };

const searchText = (value) => value.toLocaleLowerCase('hu').normalize('NFD').replace(/\p{M}/gu, '');

export function filterDrinks(drinks, kind, query = '') {
  const words = searchText(query).trim().split(/\s+/).filter(Boolean);
  return drinks.filter((drink) => {
    if (kind === 'light' ? Math.min(drink.c, drink.light.c) > 3 : kind && drink.kind !== kind) return false;
    if (!words.length) return true;
    const text = searchText([drink.name, drink.base, drink.vibe, ...drink.items].join(' '));
    return words.every((word) => text.includes(word));
  });
}

/** Hozzávetőleges mennyiségek egy bulihoz: az első órában fejenként 2 ital, utána óránként 1. */
export function partyPlan(guests, hours, cocktailShare = 1) {
  const drinks = Math.ceil(guests * (2 + Math.max(0, hours - 1)));
  const cocktails = Math.round(drinks * cocktailShare);
  return {
    drinks,
    cocktails,
    alcoholFree: drinks - cocktails,
    bottles: Math.ceil((cocktails * 5) / 70), // 0,7 literes üveg, 5 cl töményital koktélonként
    iceKg: Math.ceil(guests * 0.5 + drinks * 0.1),
    waterL: Math.ceil(guests * 0.25 * hours),
    limes: Math.ceil(drinks / 4),
    bites: guests * (hours <= 3 ? 6 : 10),
    snackKinds: Math.min(6, Math.max(2, Math.ceil(guests / 4))),
  };
}
