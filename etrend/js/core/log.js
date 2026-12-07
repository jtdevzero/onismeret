// Étkezési napló (kalóriaszámláló): tiszta függvények.
import { macrosOf, zero, add } from './nutrition.js';

const pad = (n) => String(n).padStart(2, '0');
export const dayKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const keyDate = (key) => new Date(`${key}T12:00:00`);
export const shiftDay = (key, n) => { const d = keyDate(key); d.setDate(d.getDate() + n); return dayKey(d); };
export const weekdayOf = (key) => (keyDate(key).getDay() + 6) % 7;

/** Egy bejegyzés tápértéke. Típusok: r = recept × adag, i = alapanyag grammban, q = gyors bevitel kézzel. */
export function entryMacros(e, byId, ing) {
  if (e.t === 'r' && byId[e.id]) return add(zero(), macrosOf(byId[e.id].items, ing), e.n);
  if (e.t === 'i' && ing[e.id]) return macrosOf([[e.id, e.g]], ing);
  if (e.t === 'q') return { ...zero(), kcal: e.kcal, p: e.p, c: e.c, f: e.f };
  return zero();
}

export function entryName(e, byId, ing) {
  if (e.t === 'r') return byId[e.id]?.name || 'Törölt étel';
  if (e.t === 'i') return ing[e.id]?.name || 'Ismeretlen alapanyag';
  return e.name;
}

export const dayTotal = (entries, byId, ing) => (entries || []).reduce((m, e) => add(m, entryMacros(e, byId, ing)), zero());

/** Az utolsó n nap összesítése a megadott nappal bezárólag. */
export function lastDays(log, key, n, byId, ing) {
  return Array.from({ length: n }, (_, i) => { const k = shiftDay(key, i - n + 1); return { key: k, n: (log[k] || []).length, ...dayTotal(log[k], byId, ing) }; });
}

/** Hány egymást követő napon van bejegyzés a megadott nappal bezárólag. */
export function streak(log, key) {
  let n = 0;
  for (let k = key; (log[k] || []).length; k = shiftDay(k, -1)) n++;
  return n;
}

/** Napszak szerinti alapértelmezett étkezés. */
export const slotByHour = (h) => (h < 10 ? 'reggeli' : h < 15 ? 'ebed' : h < 21 ? 'vacsora' : 'snack');
