// Tápérték-számítás: tiszta függvények, böngésző és DOM nélkül.
export const KEYS = ['kcal', 'p', 'c', 'f', 'fiber'];

export function zero() {
  return { kcal: 0, p: 0, c: 0, f: 0, fiber: 0 };
}

export function add(a, b, mul = 1) {
  const o = zero();
  for (const k of KEYS) o[k] = a[k] + b[k] * mul;
  return o;
}

/** Tételek ([alapanyag-azonosító, gramm]) összesített tápértéke. Ismeretlen alapanyag hibát dob, nem nulláz csendben. */
export function macrosOf(items, ing) {
  let sum = zero();
  for (const [id, g] of items) {
    const i = ing[id];
    if (!i) throw new Error('Ismeretlen alapanyag: ' + id);
    sum = add(sum, i, g / 100);
  }
  return sum;
}

/** A kalóriák megoszlása a három makró között, százalékban (4/4/9 kcal grammonként). */
export function energySplit(m) {
  const p = m.p * 4, c = m.c * 4, f = m.f * 9, t = p + c + f;
  if (!t) return { p: 0, c: 0, f: 0 };
  return { p: (p / t) * 100, c: (c / t) * 100, f: (f / t) * 100 };
}

/** Napi cél testsúlyból: fehérje g/ttkg, szénhidrátplafon, a maradék kalória zsírból. */
export function targetsFor({ weight, kcal, proteinPerKg = 2, carbMax = 100 }) {
  const p = Math.round(weight * proteinPerKg);
  const c = Math.round(carbMax);
  const f = Math.max(0, Math.round((kcal - p * 4 - c * 4) / 9));
  return { kcal: Math.round(kcal), p, c, f };
}

/** Mennyiség emberi formában: darabos alapanyagnál darabszám is. */
export function fmtAmount(g, ingr) {
  const grams = g >= 1000 ? (g / 1000).toFixed(g % 1000 ? 2 : 0).replace('.', ',') + ' kg' : Math.round(g) + ' g';
  if (ingr && ingr.piece) {
    const n = g / ingr.piece;
    const r = n < 1 ? Math.round(n * 4) / 4 : Math.round(n * 2) / 2;
    if (r > 0) return `${String(r).replace('.', ',')} db (${grams})`;
  }
  return grams;
}

export const ACTIVITY = {
  ulo: { name: 'Ülőmunka, kevés mozgás', k: 1.2 },
  konnyu: { name: 'Heti 1–3 edzés', k: 1.375 },
  kozepes: { name: 'Heti 3–5 edzés', k: 1.55 },
  aktiv: { name: 'Heti 6–7 edzés vagy fizikai munka', k: 1.725 },
};
export const GOALS = {
  fogyas: { name: 'Fogyás', k: 0.8, note: '20% hiány' },
  szinten: { name: 'Szinten tartás', k: 1, note: '' },
  tomeg: { name: 'Izomépítés', k: 1.1, note: '10% többlet' },
};

/** Napi energiaszükséglet becslése a Mifflin–St Jeor képlettel: alapanyagcsere × aktivitás × cél. */
export function energyNeed({ sex, age, height, weight, activity, goal }) {
  const bmr = 10 * weight + 6.25 * height - 5 * age + (sex === 'no' ? -161 : 5);
  const tdee = bmr * (ACTIVITY[activity] || ACTIVITY.ulo).k;
  const kcal = Math.round((tdee * (GOALS[goal] || GOALS.szinten).k) / 50) * 50;
  return { bmr: Math.round(bmr), tdee: Math.round(tdee), kcal };
}

/** Tételek becsült ára forintban: a felhasznált mennyiség arányos része a kiszerelés árából. */
export function costOf(items, ing) {
  let ft = 0;
  for (const [id, g] of items) {
    const i = ing[id];
    if (!i) throw new Error('Ismeretlen alapanyag: ' + id);
    ft += (g / i.pack.g) * i.pack.ft;
  }
  return ft;
}
