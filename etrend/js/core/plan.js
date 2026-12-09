// Heti terv: 7 nap × 4 étkezés. Tiszta függvények.
import { macrosOf, zero, add, costOf } from './nutrition.js';

export const DAYS = ['Hétfő', 'Kedd', 'Szerda', 'Csütörtök', 'Péntek', 'Szombat', 'Vasárnap'];
export const SLOTS = ['reggeli', 'ebed', 'vacsora', 'snack'];
export const SLOT_NAMES = { reggeli: 'Reggeli', ebed: 'Ebéd', vacsora: 'Vacsora', snack: 'Snack' };

export function emptyPlan() {
  return DAYS.map(() => ({ reggeli: null, ebed: null, vacsora: null, snack: null }));
}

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

/** Fitness-ajánláshoz egy adag tápértékét vizsgálja, étkezésenként. */
export function fitnessMeal(macros, slot) {
  return Number.isFinite(macros.c) && Number.isFinite(macros.p)
    && macros.c <= 45 && (slot === 'snack' || macros.p >= 17);
}

/**
 * Automatikus kitöltés: naponként sok véletlen kombinációból azt választja, amelyik a legközelebb van a célhoz.
 * A már kitöltött helyeket meghagyja (keep), és egy héten belül kerüli az ismétlést.
 * Ha egy étkezéshez nincs megengedett recept, az a hely üresen marad.
 */
export function autoPlan({ recipes, ing, targets, plan = emptyPlan(), keep = true, seed = 1, tries = 400, dailyBudget = null, pantry = new Set(), pantryWeight = 0, varietyWeight = 0 }) {
  const rand = rng(seed);
  const out = plan.map((d) => ({ ...d }));
  const pool = {};
  const nutrition = new Map(recipes.map((r) => [r.id, macrosOf(r.items, ing)]));
  for (const s of SLOTS) {
    pool[s] = recipes.filter((r) => r.meals.includes(s) && fitnessMeal(nutrition.get(r.id), s));
  }
  const prices = new Map(recipes.map(r => [r.id, costOf(r.items, ing)]));
  const coverage = new Map(recipes.map(r => [r.id, r.items.length ? r.items.filter(([id]) => pantry.has(id)).length / r.items.length : 0]));
  const byId = Object.fromEntries(recipes.map((r) => [r.id, r]));
  const used = new Map();
  for (const d of out) for (const s of SLOTS) if (keep && d[s]) used.set(d[s], (used.get(d[s]) || 0) + 1);
  out.forEach((day, di) => {
    const free = SLOTS.filter((s) => !(keep && day[s]) && pool[s].length);
    if (!free.length) return;
    let best = null, bestScore = Infinity;
    for (let i = 0; i < Math.max(1, Math.floor(tries) || 1); i++) {
      const cand = { ...day };
      for (const s of free) cand[s] = pool[s][Math.floor(rand() * pool[s].length)].id;
      const ids = SLOTS.map((s) => cand[s]).filter(Boolean);
      const dup = ids.length - new Set(ids).size;
      const prev = di > 0 ? SLOTS.filter((s) => cand[s] && Object.values(out[di - 1]).includes(cand[s])).length : 0;
      const rep = free.reduce((n, s) => n + (used.get(cand[s]) || 0), 0);
      const total = ids.reduce((n,id)=>n+(prices.get(id)||0),0);
      const budgetPenalty = Number.isFinite(dailyBudget) && dailyBudget > 0 ? 3*Math.max(0,total-dailyBudget)/dailyBudget : 0;
      const pantryBonus = free.reduce((n,s)=>n+(coverage.get(cand[s])||0),0)*Math.max(0,pantryWeight);
      const cuisines = ids.map(id=>byId[id]?.cuisine).filter(Boolean);
      const varietyPenalty = (cuisines.length-new Set(cuisines).size)*Math.max(0,varietyWeight);
      const score = dayScore(ids.reduce((sum,id)=>nutrition.has(id)?add(sum,nutrition.get(id)):sum,zero()), targets) + dup * 5 + prev * 1.5 + rep * 0.6 + budgetPenalty - pantryBonus + varietyPenalty;
      if (score < bestScore) { bestScore = score; best = cand; }
    }
    for (const s of free) used.set(best[s], (used.get(best[s]) || 0) + 1);
    out[di] = best;
  });
  return out;
}
