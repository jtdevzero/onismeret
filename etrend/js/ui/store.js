// Állapot a böngészőben (localStorage). Semmi nem hagyja el a készüléket.
import { emptyPlan, DAYS, SLOTS, mondayOf, isWeekKey, isEmptyWeek, weekPlanOf } from '../core/plan.js';
import { dayKey } from '../core/log.js';
import { emptyProfile, ALLERGENS, DIETS, CONDITIONS } from '../core/filters.js';
import { ACTIVITY, GOALS } from '../core/nutrition.js';
import { validCountryMenu, validGuestCount, guestMenuTitle, MAX_MENU_GUESTS } from '../core/menus.js';
// Az adatmegőrzés felső korlátai: a teljes napló és a saját recepttár visszatölthető marad, de egy hibás import nem nőhet végtelenre.
const MAX_DAYS = 3650, MAX_DAY_ENTRIES = 200, MAX_CUSTOM = 2000, MAX_WEEKS = 520;

const KEY = 'etrend.v1';
export const SCHEMA = 3;
export const STORAGE_KEY = KEY;
/** Az utolsó betöltés állapota: a felület ebből jelzi, ha sérült mentést kellett félretenni. */
export const loadStatus = { corrupt: false, newer: false, backupKey: '' };
const BACKUP_KEY = 'etrend.v1.backup';
const legacyStudioKeys = {
  cookbooks: 'etrend-premium-cookbooks-v1', passport: 'etrend-studio-passport', barStock: 'etrend-studio-bar',
};
export const THEMES = { light: 'SPARHELT Light', dark: 'SPARHELT Noir', system: 'Rendszer szerint' };
export const emptyPlateDraft = () => ({ items: [], name: '', meals: ['ebed', 'vacsora'] });
export const validExpiry = (value) => {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith('0000')) return false;
  const date = new Date(value);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
};

export function defaults() {
  return {
    v: SCHEMA, rev: 0, orphans: {}, onboarded: false,
    people: [{ name: 'Én', share: 1.25 }, { name: 'Társam', share: 1 }],
    weight: 80, kcal: 2000, proteinPerKg: 2, carbMax: 100,
    sex: 'ferfi', age: 35, height: 178, activity: 'konnyu', goal: 'szinten',
    profile: emptyProfile(),
    pantry: [], pantryDetails: {}, plans: {}, custom: [], checked: [], seed: 1, log: {}, water: {}, weights: {}, ratings: {}, favoriteRecipes: [], favoriteDrinks: [],
    theme: 'system', focus: 'gasztro', listExtras: [], manualList: [], academy: [], cookbooks: [], passport: [], barStock: [], countryMenus: {}, guestSettings: {}, plateDraft: emptyPlateDraft(), cookDraft: null,
  };
}

/** Bármilyen bemenetből (mentés, importált fájl) érvényes állapotot készít; az ismeretlen részeket eldobja. */
// Átnevezett azonosítók (SPH-0091): a régi mentések és exportok hivatkozásai automatikusan az újra mutatnak.
const ID_ALIASES = { 'babérlevel': 'baberlevel' };
const applyAliases = (raw) => {
  let text = JSON.stringify(raw);
  for (const [from, to] of Object.entries(ID_ALIASES)) text = text.replaceAll(JSON.stringify(from), JSON.stringify(to));
  return JSON.parse(text);
};

export function sanitize(raw, ingIds, recipeIds, drinkIds = new Set(), countryRecipes = new Map()) {
  const d = defaults();
  if (!raw || typeof raw !== 'object') return d;
  raw = applyAliases(raw);
  const numIn = (v, lo, hi, def) => (Number.isFinite(+v) && +v >= lo && +v <= hi ? +v : def);
  const strs = (a, ok) => (Array.isArray(a) ? [...new Set(a.filter((x) => typeof x === 'string' && ok(x)))] : []);
  // Ismeretlen azonosítók (pl. kivezetett katalóguselem) nem vesznek el: árva-gyűjtőbe kerülnek, és visszaállnak, ha újra érvényesek.
  const idLike = (x) => typeof x === 'string' && /^[\w-]{1,80}$/.test(x);
  const prevOrphans = raw.orphans && typeof raw.orphans === 'object' ? raw.orphans : {};
  const keep = (field, list, ok) => {
    const all = [...(Array.isArray(list) ? list : []), ...(Array.isArray(prevOrphans[field]) ? prevOrphans[field] : [])];
    const accepted = strs(all, ok);
    const lost = [...new Set(all.filter((x) => idLike(x) && !accepted.includes(x) && !ok(x)))].slice(0, 100);
    if (lost.length) d.orphans[field] = lost;
    return accepted;
  };
  d.rev = Math.trunc(numIn(raw.rev, 0, 1e12, 0));
  d.onboarded = raw.onboarded === true;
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
    conditions: strs(p.conditions, (x) => Object.hasOwn(CONDITIONS, x)), banned: keep('banned', p.banned, (x) => ingIds.has(x)),
  };
  d.pantry = keep('pantry', raw.pantry, (x) => ingIds.has(x));
  for (const id of d.pantry) {
    const item = raw.pantryDetails?.[id];
    if (!item || typeof item !== 'object') continue;
    const grams = typeof item.grams === 'number' ? item.grams : NaN;
    const expiry = validExpiry(item.expiry) ? item.expiry : '';
    d.pantryDetails[id] = { grams: Number.isFinite(grams) && grams > 0 && grams <= 100000 ? grams : null, expiry };
  }
  d.checked = strs(raw.checked, (x) => ingIds.has(x));
  d.seed = numIn(raw.seed, 1, 1e9, 1);
  if (Array.isArray(raw.custom)) {
    const ids = new Set();
    for (const recipe of raw.custom.slice(0, MAX_CUSTOM)) {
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
      pausedLeft: !endsAt && Number.isFinite(+cook.pausedLeft) && +cook.pausedLeft >= 1 && +cook.pausedLeft <= 10800 ? Math.trunc(+cook.pausedLeft) : null,
    };
  }
  d.ratings = {};
  if (raw.ratings && typeof raw.ratings === 'object') for (const [id, v] of Object.entries(raw.ratings).slice(0, 2000)) if (ok.has(id) && (v === 1 || v === -1)) d.ratings[id] = v;
  d.favoriteRecipes = keep('favoriteRecipes', raw.favoriteRecipes, (id) => ok.has(id));
  d.academy = strs(raw.academy, (id) => /^[a-z]{2,12}$/.test(id)).slice(0, 40);
  d.manualList = (Array.isArray(raw.manualList) ? raw.manualList : []).slice(0, 100).map((x) => ({ n: String(x?.n ?? '').trim().slice(0, 60), done: x?.done === true })).filter((x) => x.n);
  d.listExtras = keep('listExtras', raw.listExtras, (id) => ok.has(id)).slice(0, 30);
  d.favoriteDrinks = keep('favoriteDrinks', raw.favoriteDrinks, (id) => drinkIds.has(id));
  if (typeof raw.theme === 'string' && Object.hasOwn(THEMES, raw.theme)) d.theme = raw.theme;
  if (['gasztro', 'fitnesz', 'haztartas', 'pro'].includes(raw.focus)) d.focus = raw.focus;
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
  // Naptári hetek; a régi (v1–v2) egyetlen `plan` sablont a migrate() teszi át ide.
  if (raw.plans && typeof raw.plans === 'object' && !Array.isArray(raw.plans)) {
    for (const k of Object.keys(raw.plans).filter(isWeekKey).sort().slice(-MAX_WEEKS)) {
      const week = raw.plans[k];
      if (!Array.isArray(week) || week.length !== DAYS.length) continue;
      const clean = week.map((day) => Object.fromEntries(SLOTS.map((s) => [s, ok.has(day?.[s]) ? day[s] : null])));
      if (!isEmptyWeek(clean)) d.plans[k] = clean;
    }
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
    for (const k of Object.keys(raw.log).filter(isDay).sort().slice(-MAX_DAYS)) {
      const list = (Array.isArray(raw.log[k]) ? raw.log[k] : []).slice(0, MAX_DAY_ENTRIES).map(entry).filter(Boolean);
      if (list.length) d.log[k] = list;
    }
  }
  if (raw.water && typeof raw.water === 'object') {
    for (const k of Object.keys(raw.water).filter(isDay).sort().slice(-MAX_DAYS)) { const n = numIn(raw.water[k], 1, 30, 0); if (n) d.water[k] = Math.round(n); }
  }
  if (raw.weights && typeof raw.weights === 'object') {
    for (const k of Object.keys(raw.weights).filter(isDay).sort().slice(-400)) { const n = numIn(raw.weights[k], 20, 400, 0); if (n) d.weights[k] = Math.round(n * 10) / 10; }
  }
  return d;
}

/** Séma-migrációk: minden lépés egy verziót emel; a régi mentés tartalma nem vész el. */
const MIGRATIONS = {
  1: (raw) => ({ ...raw, v: 2 }), // 1→2: verziószám, revízió és árva-gyűjtő bevezetése
  // 2→3: a heti sablon (`plan`) az aktuális naptári hétre kerül (`plans[hétfő]`).
  2: ({ plan, ...raw }, today) => ({ ...raw, v: 3, plans: raw.plans ?? (Array.isArray(plan) ? { [mondayOf(today)]: plan } : {}) }),
};
export function migrate(raw, today = dayKey(new Date())) {
  let cur = raw && typeof raw === 'object' ? raw : {};
  let v = Number.isInteger(cur.v) && cur.v >= 1 ? cur.v : 1;
  while (v < SCHEMA && MIGRATIONS[v]) { cur = MIGRATIONS[v](cur, today); v = cur.v; }
  return cur;
}

export function load(ingIds, recipeIds, drinkIds, countryRecipes) {
  loadStatus.corrupt = false; loadStatus.newer = false; loadStatus.backupKey = '';
  let text = null;
  try {
    text = localStorage.getItem(KEY);
    const parsed = text === null ? {} : JSON.parse(text);
    if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('nem objektum');
    let raw = parsed;
    // Egy régi, még nyitva lévő lap visszaírhatja a v2 formátumot (és közben félreteszi a v3 mentést).
    // Ilyenkor a hetek a másolatból állnak vissza; betöltéskor nem írunk, hogy a két lap ne írja egymást végtelenül.
    const recovered = text === null ? null : recoverDowngrade(raw);
    if (recovered) raw = recovered;
    if (Number.isInteger(raw.v) && raw.v > SCHEMA) {
      // Újabb verzióval mentett adat: másolat készül, hogy egy régi lap ne rontsa el.
      loadStatus.newer = true;
      try { localStorage.setItem(BACKUP_KEY + '.v' + raw.v, text); loadStatus.backupKey = BACKUP_KEY + '.v' + raw.v; } catch { /* nincs hely */ }
    }
    const before = raw.v;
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
    let backedUp = true;
    if (text !== null && before !== SCHEMA && !loadStatus.newer) {
      // A migráció előtti állapot megmarad; egy meglévő másolatot nem írunk felül.
      const key = BACKUP_KEY + '.v' + (Number.isInteger(before) ? before : 1);
      try { if (localStorage.getItem(key) === null) localStorage.setItem(key, text); } catch { backedUp = false; }
    }
    const state = sanitize(migrate(raw), ingIds, recipeIds, drinkIds, countryRecipes);
    // Ha a másolat nem fért el, a betöltés nem írja felül az eredetit.
    if ((migrated.length || before !== SCHEMA) && backedUp && save(state)) {
      for (const key of migrated) localStorage.removeItem(key);
    }
    return state;
  } catch {
    // Sérült mentés: nem írjuk felül, előbb félretesszük.
    if (text) {
      loadStatus.corrupt = true;
      const key = BACKUP_KEY + '.corrupt';
      try { localStorage.setItem(key, text); loadStatus.backupKey = key; } catch { /* nincs hely */ }
    }
    return defaults();
  }
}

function recoverDowngrade(raw) {
  if (Number.isInteger(raw.v) && raw.v >= SCHEMA) return null;
  try {
    const last = JSON.parse(localStorage.getItem(BACKUP_KEY + '.v' + SCHEMA));
    if (!last?.plans || !isWeekKey(last.planWeek)) return null;
    const { plan, ...rest } = raw;
    return { ...rest, v: SCHEMA, plans: Array.isArray(plan) ? { ...last.plans, [last.planWeek]: plan } : last.plans };
  } catch { return null; }
}

/**
 * A tárolt és exportált alak. A `plan` / `planWeek` a mentés heti tervének tükre: ezt egy régi,
 * még gyorsítótárazott verzió is megérti, a betöltés pedig a `plans` térképet használja.
 */
export function serialize(state, indent, today = dayKey(new Date())) {
  const planWeek = mondayOf(today);
  const plans = Object.fromEntries(Object.entries(state.plans || {}).filter(([, week]) => !isEmptyWeek(week)));
  return JSON.stringify({ ...state, plans, plan: weekPlanOf(plans, planWeek), planWeek }, null, indent);
}

const SNAP_KEY = 'etrend.snapshots', SNAP_MAX = 3, SNAP_BYTES = 900_000;

/** Napi forgó pillanatkép: az új nap első mentésekor a mentés ELŐTTI állapotot őrzi meg (SPH-0058). */
function rotateSnapshot(previousRaw, day) {
  if (!previousRaw || previousRaw.length > SNAP_BYTES) return;
  try {
    const list = JSON.parse(localStorage.getItem(SNAP_KEY) || '[]');
    const snaps = Array.isArray(list) ? list.filter((x) => typeof x?.at === 'string' && typeof x?.data === 'string') : [];
    if (snaps.at(-1)?.at === day) return;
    snaps.push({ at: day, data: previousRaw });
    localStorage.setItem(SNAP_KEY, JSON.stringify(snaps.slice(-SNAP_MAX)));
  } catch { /* nincs hely: a pillanatkép kimarad, a mentés nem */ }
}

export function listSnapshots() {
  try {
    const list = JSON.parse(localStorage.getItem(SNAP_KEY) || '[]');
    return (Array.isArray(list) ? list : []).map((x, i) => ({ i, at: String(x?.at || ''), kb: Math.round(String(x?.data || '').length / 1024) })).filter((x) => x.at).reverse();
  } catch { return []; }
}

export function readSnapshot(i) {
  try { return JSON.parse(JSON.parse(localStorage.getItem(SNAP_KEY) || '[]')[i].data); } catch { return null; }
}

export function save(state) {
  try {
    state.rev = (Number.isSafeInteger(state.rev) ? state.rev : 0) + 1;
    rotateSnapshot(localStorage.getItem(KEY), new Date().toISOString().slice(0, 10));
    localStorage.setItem(KEY, serialize(state));
    return true;
  } catch {
    return false;
  }
}
