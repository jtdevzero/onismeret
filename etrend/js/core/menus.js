export const COURSES = [
  { id: 'starter', name: 'Kezdőfogás' },
  { id: 'main', name: 'Főfogás' },
  { id: 'finish', name: 'Zárófogás' },
];
export const MAX_MENU_GUESTS = 40;
export const validGuestCount = (value) => Number.isInteger(value) && value >= 1 && value <= MAX_MENU_GUESTS;
export const guestMenuTitle = (value) => typeof value === 'string' ? value.trim().slice(0, 70) : '';

export function readGuestMenu(params, eligible) {
  const ids = params.getAll('etel'), guests = Number(params.get('fo'));
  return validCountryMenu(ids, eligible) && validGuestCount(guests)
    ? { ids, guests, title: guestMenuTitle(params.get('cim')) }
    : null;
}

export function writeGuestMenu({ ids, guests, title }) {
  const params = new URLSearchParams({ fo: String(guests) });
  if (title) params.set('cim', title);
  for (const id of ids) params.append('etel', id);
  return params.toString();
}

export function validCountryMenu(ids, eligible) {
  return Array.isArray(ids) && ids.length === COURSES.length && new Set(ids).size === COURSES.length && [...ids].every((id) => eligible.has(id));
}

export function suggestCountryMenu(recipes) {
  if (recipes.length < COURSES.length) return [];
  const isDessert = (r) => r.tags?.includes('desszert');
  const isMain = (r) => !isDessert(r) && r.meals.some((meal) => meal === 'ebed' || meal === 'vacsora');
  const isStarter = (r) => !isDessert(r) && (r.meals.includes('snack') || /leves|saláta/i.test(r.name));
  const main = recipes.find(isMain) || recipes[0];
  const sweet = recipes.find((r) => r !== main && isDessert(r));
  const available = recipes.filter((r) => r !== main && r !== sweet);
  const starter = available.find(isStarter) || available[0];
  const finish = sweet || available.find((r) => r !== starter);
  return [starter.id, main.id, finish.id];
}
