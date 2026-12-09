// Állapot a böngészőben (localStorage). Semmi nem hagyja el a készüléket.
import { emptyPlan, DAYS, SLOTS } from '../core/plan.js';
import { emptyProfile, ALLERGENS, DIETS, CONDITIONS } from '../core/filters.js';
import { ACTIVITY, GOALS } from '../core/nutrition.js';
import { defaultPersonal, sanitizePersonal } from '../core/personal.js';
import { validCountryMenu, validGuestCount, guestMenuTitle, MAX_MENU_GUESTS } from '../core/menus.js';

const KEY = 'etrend.v1';
const legacyStudioKeys = {
  cookbooks: 'etrend-premium-cookbooks-v1', passport: 'etrend-studio-passport', barStock: 'etrend-studio-bar',
};
export const THEMES = { light: 'Mediterranean Atelier', dark: 'Midnight Bistro', system: 'Rendszer szerint' };
export const emptyPlateDraft = () => ({ items: [], name: '', meals: ['ebed', 'vacsora'] });
export const validExpiry = (value) => {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith('0000')) return false;
  const date = new Date(value);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
};

export function defaults() {
  return {
    v: 1,
    people: [{ name: 'Én', share: 1.25 }, { name: 'Társam', share: 1 }],
    weight: 80, kcal: 2000, proteinPerKg: 2, carbMax: 100,
    sex: 'ferfi', age: 35, height: 178, activity: 'konnyu', goal: 'szinten',
    profile: emptyProfile(),
    pantry: [], pantryDetails: {}, plan: emptyPlan(), custom: [], checked: [], seed: 1, log: {}, water: {}, favoriteRecipes: [], favoriteDrinks: [],
    theme: 'light', academy: [], personal: defaultPersonal(), foodWaste: [], cookbooks: [], passport: [], barStock: [], countryMenus: {}, guestSettings: {}, plateDraft: emptyPlateDraft(), cookDraft: null,
  };
}

/** Bármilyen bemenetből (mentés, importált fájl) érvényes állapotot készít; az ismeretlen részeket eldobja. */
export function sanitize(raw, ingIds, recipeIds, drinkIds = new Set(), countryRecipes = new Map()) {
  const d = defaults();
  if (!raw || typeof raw !== 'object') return d;
  const numIn = (v, lo, hi, def) => {
    const number = typeof v === 'number' || (typeof v === 'string' && v.trim()) ? Number(v) : NaN;
    return Number.isFinite(number) && number >= lo && number <= hi ? number : def;
  };
  const strs = (a, ok) => (Array.isArray(a) ? [...new Set(a.filter((x) => typeof x === 'string' && ok(x)))] : []);
  if (Array.isArray(raw.people) && raw.people.length) {
    d.people = raw.people.slice(0, 8).map((p, i) => ({ name: String(p?.name ?? `${i + 1}. fő`).slice(0, 30), share: numIn(p?.share, 0.25, 3, 1) }));
  }
  d.weight = numIn(raw.weight, 30, 250, d.weight);
  d.kcal = numIn(raw.kcal, 1000, 5000, d.kcal);
  d.proteinPerKg = numIn(raw.proteinPerKg, 0.8, 3, d.proteinPerKg);
  d.carbMax = numIn(raw.carbMax, 20, 300, d.carbMax);
  d.age = numIn(raw.age, 14, 100, d.age);
  d.height = numIn(raw.height, 120, 230, d.height);
  if (raw.sex === 'no' || raw.sex === 'ferfi') d.sex = raw.sex;
  if (Object.hasOwn(ACTIVITY, raw.activity)) d.activity = raw.activity;
  if (Object.hasOwn(GOALS, raw.goal)) d.goal = raw.goal;
  const p = raw.profile || {};
  d.profile = {
    allergens: strs(p.allergens, (x) => Object.hasOwn(ALLERGENS, x)), diets: strs(p.diets, (x) => Object.hasOwn(DIETS, x)),
    conditions: strs(p.conditions, (x) => Object.hasOwn(CONDITIONS, x)), banned: strs(p.banned, (x) => ingIds.has(x)),
  };
  const wasteIds = new Set();
  for (const entry of Array.isArray(raw.foodWaste) ? raw.foodWaste.slice(0, 1000) : []) {
    if (typeof entry?.id !== 'string' || !/^[0-9a-f-]{36}$/.test(entry.id) || wasteIds.has(entry.id)
        || !validExpiry(entry.date) || !ingIds.has(entry.ingredient)
        || !Number.isFinite(entry.grams) || entry.grams <= 0 || entry.grams > 100_000) continue;
    wasteIds.add(entry.id);
    d.foodWaste.push({ id: entry.id, date: entry.date, ingredient: entry.ingredient, grams: entry.grams });
  }
  d.pantry = strs(raw.pantry, (x) => ingIds.has(x));
  for (const id of d.pantry) {
    const item = raw.pantryDetails?.[id];
    if (!item || typeof item !== 'object') continue;
    const grams = typeof item.grams === 'number' ? item.grams : NaN;
    const expiry = validExpiry(item.expiry) ? item.expiry : '';
    d.pantryDetails[id] = { grams: Number.isFinite(grams) && grams > 0 && grams <= 100000 ? grams : null, expiry };
  }
  d.checked = strs(raw.checked, (x) => ingIds.has(x));
  d.academy = strs(raw.academy, (x) => /^[a-z0-9-]{1,60}$/.test(x)).slice(0, 100);
  d.seed = numIn(raw.seed, 1, 1e9, 1);
  if (Array.isArray(raw.custom)) {
    const ids = new Set();
    for (const recipe of raw.custom.slice(0, 100)) {
      if (!recipe || typeof recipe !== 'object' || !/^sajat-\d{1,15}$/.test(recipe.id) || ids.has(recipe.id)) continue;
      const meals = strs(recipe.meals, (slot) => SLOTS.includes(slot));
      const items = new Map();
      for (const item of Array.isArray(recipe.items) ? recipe.items.slice(0, 100) : []) {
        if (!Array.isArray(item) || !ingIds.has(item[0])) continue;
        const grams = numIn(item[1], 1, 5000, 0);
        if (grams) items.set(item[0], Math.min(5000, (items.get(item[0]) || 0) + grams));
      }
      if (!items.size || !meals.length) continue;
      const steps = strs(recipe.steps, (line) => line.trim().length > 0).slice(0, 50).map((line) => line.trim().slice(0, 480));
      let source;
      try {
        const url = new URL(recipe.source);
        if (url.protocol === 'https:' && !url.username && !url.password && url.href.length <= 2048) source = url.href;
      } catch { /* a forrás opcionális */ }
      d.custom.push({
        id: recipe.id, name: String(recipe.name ?? 'Saját étel').trim().slice(0, 60) || 'Saját étel',
        custom: true, time: numIn(recipe.time, 0, 1440, 0), steps, meals, items: [...items],
        ...(source ? { source } : {}),
      });
      ids.add(recipe.id);
    }
  }
  const ok = new Set([...recipeIds, ...d.custom.map((c) => c.id)]);
  d.personal = sanitizePersonal(raw.personal, ingIds, ok, validExpiry);
  d.cookbooks = (Array.isArray(raw.cookbooks) ? raw.cookbooks : []).slice(0, 50)
    .filter((book) => typeof book?.name === 'string' && book.name.trim())
    .map((book) => ({ name: book.name.trim().slice(0, 60), ids: strs(book.ids, (id) => ok.has(id)) }));
  d.passport = strs(raw.passport, (id) => countryRecipes.has(id));
  d.barStock = strs(raw.barStock, (base) => base.length > 0 && base.length <= 60).slice(0, 100);
  const cook = raw.cookDraft;
  if (recipeIds.has(cook?.id) || d.custom.some((recipe) => recipe.id === cook?.id && recipe.steps.length)) {
    const time = Date.now();
    const endsAt = Number.isSafeInteger(cook.endsAt) && cook.endsAt > 0 && cook.endsAt <= time + 180 * 60_000 ? cook.endsAt : null;
    d.cookDraft = {
      id: cook.id, index: Math.trunc(numIn(cook.index, 0, 100, 0)),
      servings: numIn(cook.servings, 0.25, MAX_MENU_GUESTS, 1),
      checked: strs(cook.checked, (id) => ingIds.has(id)),
      endsAt, timerStep: Math.trunc(numIn(cook.timerStep, 0, 100, 0)),
    };
  }
  d.favoriteRecipes = strs(raw.favoriteRecipes, (id) => ok.has(id));
  d.favoriteDrinks = strs(raw.favoriteDrinks, (id) => drinkIds.has(id));
  if (typeof raw.theme === 'string' && Object.hasOwn(THEMES, raw.theme)) d.theme = raw.theme;
  for (const [country, eligible] of countryRecipes) {
    const ids = raw.countryMenus?.[country];
    if (validCountryMenu(ids, eligible)) {
      d.countryMenus[country] = [...ids];
      const settings = raw.guestSettings?.[country];
      if (settings && validGuestCount(settings.guests)) d.guestSettings[country] = { guests: settings.guests, title: guestMenuTitle(settings.title) };
    }
  }
  if (raw.plateDraft && typeof raw.plateDraft === 'object') {
    const draft = raw.plateDraft;
    const items = new Map();
    for (const row of Array.isArray(draft.items) ? draft.items : []) {
      if (!Array.isArray(row) || !ingIds.has(row[0])) continue;
      const grams = numIn(row[1], 1, 2000, 0);
      if (grams) items.set(row[0], Math.min(2000, (items.get(row[0]) || 0) + grams));
    }
    d.plateDraft = { items: [...items], name: typeof draft.name === 'string' ? draft.name.slice(0, 60) : '', meals: Array.isArray(draft.meals) ? strs(draft.meals, (slot) => SLOTS.includes(slot)) : d.plateDraft.meals };
  }
  if (Array.isArray(raw.plan) && raw.plan.length === DAYS.length) {
    d.plan = raw.plan.map((day) => Object.fromEntries(SLOTS.map((s) => [s, ok.has(day?.[s]) ? day[s] : null])));
  }
  const isDay = (k) => /^\d{4}-\d\d-\d\d$/.test(k);
  const entry = (e) => {
    const s = SLOTS.includes(e?.s) ? e.s : 'snack';
    if (e?.t === 'r' && ok.has(e.id)) return { t: 'r', id: e.id, n: numIn(e.n, 0.25, 10, 1), s };
    if (e?.t === 'i' && ingIds.has(e.id)) return { t: 'i', id: e.id, g: numIn(e.g, 1, 5000, 100), s };
    if (e?.t === 'q') return { t: 'q', name: String(e.name ?? 'Egyéb').slice(0, 40) || 'Egyéb', kcal: numIn(e.kcal, 0, 5000, 0), p: numIn(e.p, 0, 500, 0), c: numIn(e.c, 0, 500, 0), f: numIn(e.f, 0, 500, 0), s };
    return null;
  };
  if (raw.log && typeof raw.log === 'object') {
    for (const k of Object.keys(raw.log).filter(isDay).sort().slice(-120)) {
      const list = (Array.isArray(raw.log[k]) ? raw.log[k] : []).slice(0, 40).map(entry).filter(Boolean);
      if (list.length) d.log[k] = list;
    }
  }
  if (raw.water && typeof raw.water === 'object') {
    for (const k of Object.keys(raw.water).filter(isDay).sort().slice(-120)) { const n = numIn(raw.water[k], 1, 30, 0); if (n) d.water[k] = Math.round(n); }
  }
  return d;
}

export function load(ingIds, recipeIds, drinkIds, countryRecipes) {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY)) || {};
    const migrated = [];
    for (const [field, key] of Object.entries(legacyStudioKeys)) {
      if (Object.hasOwn(raw, field)) continue;
      const saved = localStorage.getItem(key);
      if (saved === null) continue;
      try {
        raw[field] = JSON.parse(saved);
        migrated.push(key);
      } catch { /* csak a sérült régi mező marad ki */ }
    }
    const state = sanitize(raw, ingIds, recipeIds, drinkIds, countryRecipes);
    if (migrated.length && save(state)) {
      for (const key of migrated) localStorage.removeItem(key);
    }
    return state;
  } catch {
    return defaults();
  }
}

export function save(state) {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}
