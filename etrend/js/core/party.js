// Bár és buli: italok szűrése, bulikalkulátor. Tiszta függvények.
export const DRINK_KINDS = { '': 'Mind', koktel: '🍸 Koktélok', light: '🥑 Low-carb kedvencek', mentes: '🧃 Alkoholmentes' };

export function filterDrinks(drinks, kind) {
  if (kind === 'light') return drinks.filter((d) => Math.min(d.c, d.light.c) <= 3);
  return kind ? drinks.filter((d) => d.kind === kind) : drinks;
}

/** Hozzávetőleges mennyiségek egy bulihoz: az első órában fejenként 2 ital, utána óránként 1. */
export function partyPlan(guests, hours) {
  const drinks = Math.ceil(guests * (2 + Math.max(0, hours - 1)));
  return {
    drinks,
    bottles: Math.ceil((drinks * 5) / 70), // 0,7 literes üveg, 5 cl töményital italonként
    iceKg: Math.ceil(guests * 0.5 + drinks * 0.1),
    waterL: Math.ceil(guests * 0.25 * hours),
    limes: Math.ceil(drinks / 4),
    bites: guests * (hours <= 3 ? 6 : 10),
    snackKinds: Math.min(6, Math.max(2, Math.ceil(guests / 4))),
  };
}
