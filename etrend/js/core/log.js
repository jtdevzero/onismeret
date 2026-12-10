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

/** Az utolsó 30 napban több külön napon rögzített tételek, az utolsó adaggal. */
export function frequentEntries(log, key, eligible, limit = 5) {
  const first = shiftDay(key, -30), counts = new Map();
  for (const date of Object.keys(log).filter((d) => d >= first && d < key).sort()) {
    for (const entry of log[date]) {
      if (!eligible(entry)) continue;
      const id = JSON.stringify([entry.t, entry.t === 'q' ? entry.name.trim().toLocaleLowerCase('hu') : entry.id]);
      const previous = counts.get(id);
      counts.set(id, { entry, date, days: (previous?.days || 0) + Number(previous?.date !== date) });
    }
  }
  return [...counts.values()].filter((item) => item.days > 1)
    .sort((a, b) => b.days - a.days || b.date.localeCompare(a.date)).slice(0, limit);
}

/** Súlykövetés (SPH-0085): rendezett bejegyzések, utolsó érték, változás az első látható értékhez és 7 bejegyzéses átlag. */
export function weightSummary(weights, limit = 14) {
  const rows = Object.entries(weights || {}).filter(([, v]) => Number.isFinite(v)).sort(([a], [b]) => a.localeCompare(b)).slice(-limit);
  if (!rows.length) return null;
  const last = rows.at(-1)[1], first = rows[0][1], tail = rows.slice(-7);
  return { rows, last, delta: Math.round((last - first) * 10) / 10, avg7: Math.round(tail.reduce((s, [, v]) => s + v, 0) / tail.length * 10) / 10 };
}

/** Heti összegzés (SPH-0057): a naplózott napok átlaga az elmúlt 7 napból; gamifikáció nélkül. Kevesebb mint 3 naplózott napnál null. */
export function weeklySummary(log, key, byId, ing, targetKcal) {
  const days = lastDays(log, key, 7, byId, ing).filter((d) => d.n > 0);
  if (days.length < 3) return null;
  const avg = (f) => days.reduce((s, d) => s + d[f], 0) / days.length;
  const near = targetKcal > 0 ? days.filter((d) => Math.abs(d.kcal - targetKcal) <= targetKcal * 0.1).length : 0;
  return { days: days.length, kcal: Math.round(avg('kcal')), p: Math.round(avg('p')), near };
}
