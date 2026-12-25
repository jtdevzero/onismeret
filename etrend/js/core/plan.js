// Heti terv: 7 nap × 4 étkezés. Tiszta függvények.
import { macrosOf, zero, add } from './nutrition.js';
import { dayKey, keyDate, shiftDay, weekdayOf } from './log.js';

export const DAYS = ['Hétfő', 'Kedd', 'Szerda', 'Csütörtök', 'Péntek', 'Szombat', 'Vasárnap'];
export const SLOTS = ['reggeli', 'ebed', 'vacsora', 'snack'];
export const SLOT_NAMES = { reggeli: 'Reggeli', ebed: 'Ebéd', vacsora: 'Vacsora', snack: 'Snack' };

export function emptyPlan() {
  return DAYS.map(() => ({ reggeli: null, ebed: null, vacsora: null, snack: null }));
}

// Naptári hetek: a tervek a hét hétfőjének dátumával kulcsolt térképben élnek: { 'ÉÉÉÉ-HH-NN': [7 nap] }.
export const mondayOf = (key) => shiftDay(key, -weekdayOf(key));
export const isWeekKey = (key) => /^\d{4}-\d\d-\d\d$/.test(key) && dayKey(keyDate(key)) === key && weekdayOf(key) === 0;
export const isEmptyWeek = (week) => !week.some((day) => SLOTS.some((s) => day[s]));
/** A hét terve olvasásra; ha még nincs, üres (a térkép nem változik). */
export const weekPlanOf = (plans, monday) => plans[monday] || emptyPlan();
/** A hét terve módosításra: ha még nincs, létrejön a térképben. */
export const editWeek = (plans, monday) => (plans[monday] ||= emptyPlan());
/** Hét másolata; a nem engedélyezett receptek helye üres marad. */
export const copyWeek = (week, allowed = () => true) => week.map((day) => Object.fromEntries(SLOTS.map((s) => [s, day[s] && allowed(day[s]) ? day[s] : null])));
/** Rövid hétfelirat, pl. „dec. 28. – jan. 3.”. */
export const weekLabel = (monday) => [monday, shiftDay(monday, 6)].map((k) => keyDate(k).toLocaleDateString('hu-HU', { month: 'short', day: 'numeric' })).join(' – ');

/** Hány adag fogy étkezésenként: a háztartás tagjainak adagszorzói összeadva. */
export function portions(people) {
  return people.reduce((s, p) => s + (Number(p.share) || 0), 0);
}

export function dayMacros(day, byId, ing) {
  let sum = zero();
  for (const s of SLOTS) {
    const r = day[s] && byId[day[s]];
    if (r) sum = add(sum, macrosOf(r.items, ing));
  }
  return sum;
}

export function weekMacros(plan, byId, ing) {
  return plan.map((d) => dayMacros(d, byId, ing));
}

/** Eltérés a céltól: a kalória és a fehérje hiánya, valamint a szénhidráttöbblet büntet. */
export function dayScore(m, t) {
  return Math.abs(m.kcal - t.kcal) / t.kcal + (2 * Math.max(0, t.p - m.p)) / t.p + (2 * Math.max(0, m.c - t.c)) / Math.max(1, t.c);
}

/** Kis, determinisztikus véletlenszám-generátor (mulberry32), hogy a kitöltés tesztelhető legyen. */
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Egy adag tápértékének vizsgálata étkezésenként. A küszöböket a profil napi célja adja (SPH-0048):
 * szénhidrát legfeljebb a napi plafon 45%-a, fehérje legalább a napi cél ~10,7%-a (alapértelmezett célnál 45 g / 17 g).
 * Cél nélkül a régi alapértékek érvényesek.
 */
export function mealLimits(targets) {
  const c = Number.isFinite(targets?.c) && targets.c > 0 ? targets.c : 100, p = Number.isFinite(targets?.p) && targets.p > 0 ? targets.p : 160;
  return { maxCarb: Math.round(c * 0.45), minProtein: Math.min(30, Math.max(5, Math.round(p * 0.32 / 3))) };
}
export function fitnessMeal(macros, slot, targets) {
  const { maxCarb, minProtein } = mealLimits(targets);
  return Number.isFinite(macros.c) && Number.isFinite(macros.p)
    && macros.c <= maxCarb && (slot === 'snack' || macros.p >= minProtein);
}

/**
 * Automatikus kitöltés: naponként sok véletlen kombinációból azt választja, amelyik a legközelebb van a célhoz.
 * A már kitöltött helyeket meghagyja (keep), és egy héten belül kerüli az ismétlést.
 * Ha egy étkezéshez nincs megengedett recept, az a hely üresen marad.
 */
export function autoPlan({ recipes, ing, targets, plan = emptyPlan(), keep = true, seed = 1, tries = 400 }) {
  const rand = rng(seed);
  const out = plan.map((d) => ({ ...d }));
  const pool = {};
  const nutrition = new Map(recipes.map((r) => [r.id, macrosOf(r.items, ing)]));
  for (const s of SLOTS) {
    const slotRecipes = recipes.filter((r) => r.meals.includes(s));
    pool[s] = slotRecipes.filter((r) => fitnessMeal(nutrition.get(r.id), s, targets));

  }
  const byId = Object.fromEntries(recipes.map((r) => [r.id, r]));
  const used = new Map();
  for (const d of out) for (const s of SLOTS) if (keep && d[s]) used.set(d[s], (used.get(d[s]) || 0) + 1);
  out.forEach((day, di) => {
    const free = SLOTS.filter((s) => !(keep && day[s]) && pool[s].length);
    if (!free.length) return;
    let best = null, bestScore = Infinity;
    for (let i = 0; i < tries; i++) {
      const cand = { ...day };
      for (const s of free) cand[s] = pool[s][Math.floor(rand() * pool[s].length)].id;
      const ids = SLOTS.map((s) => cand[s]).filter(Boolean);
      const dup = ids.length - new Set(ids).size;
      const prev = di > 0 ? SLOTS.filter((s) => cand[s] && Object.values(out[di - 1]).includes(cand[s])).length : 0;
      const rep = free.reduce((n, s) => n + (used.get(cand[s]) || 0), 0);
      const score = dayScore(dayMacros(cand, byId, ing), targets) + dup * 5 + prev * 1.5 + rep * 0.6;
      if (score < bestScore) { bestScore = score; best = cand; }
    }
    for (const s of free) used.set(best[s], (used.get(best[s]) || 0) + 1);
    out[di] = best;
  });
  return out;
}

/** Üresen maradt helyek étkezésenként: { reggeli: 2, ... } (csak a nem nulla értékek). */
export function emptySlots(plan) {
  const out = {};
  for (const d of plan) for (const s of SLOTS) if (!d[s]) out[s] = (out[s] || 0) + 1;
  return out;
}

/** Üzenet az üres helyekről az étkezés nevével; üres szöveg, ha nincs üres hely. */
export function emptySlotsMessage(plan) {
  const e = emptySlots(plan), total = Object.values(e).reduce((a, b) => a + b, 0);
  if (!total) return '';
  return `${total} étkezéshez nem találtunk a profilodnak és a tápanyaghatároknak megfelelő receptet (${Object.entries(e).map(([s, n]) => `${SLOT_NAMES[s].toLowerCase()}: ${n}`).join(', ')}). A Profilban lazíthatsz a szűrőkön.`;
}

/** A heti terv szöveges változata megosztáshoz és másoláshoz (SPH-0083). */
export function planText(plan, byId, title = 'Heti terv') {
  const lines = [title];
  plan.forEach((day, i) => {
    const meals = SLOTS.filter((s) => day[s] && byId[day[s]]).map((s) => `  ${SLOT_NAMES[s]}: ${byId[day[s]].name}`);
    if (meals.length) lines.push('', DAYS[i], ...meals);
  });
  return lines.length > 1 ? lines.join('\n') : '';
}
