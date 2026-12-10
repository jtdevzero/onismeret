// Kizárások: allergének, étrendek, egészségi állapotok. Tiszta függvények.
import { macrosOf } from './nutrition.js';
import { normalizeText } from './text.js';

export const ALLERGENS = {
  gluten: 'Glutén', tej: 'Tejfehérje', laktoz: 'Laktóz', tojas: 'Tojás', hal: 'Hal', rak: 'Rákfélék', puhatestu: 'Puhatestűek',
  dio: 'Diófélék', foldimogyoro: 'Földimogyoró', szoja: 'Szója', szezam: 'Szezám', mustar: 'Mustár', zeller: 'Zeller',
};

export const DIETS = {
  vegetarianus: { name: 'Vegetáriánus', note: 'hús és hal nélkül', banFlags: ['meat', 'fish'] },
  vegan: { name: 'Vegán', note: 'állati eredetű alapanyag nélkül', banFlags: ['animal'] },
  peszketarianus: { name: 'Peszketáriánus', note: 'hús nélkül, hallal', banFlags: ['meat'] },
  sertesmentes: { name: 'Sertéshús nélkül', note: '', banFlags: ['pork'] },
  keto: { name: 'Ketogén', note: 'legfeljebb 15 g szénhidrát adagonként', maxCarb: 15 },
};

// Tájékoztató jellegű szabályok; egyik sem helyettesíti az orvos vagy dietetikus tanácsát.
export const CONDITIONS = {
  cukor: { name: 'Cukorbetegség, inzulinrezisztencia', note: 'legfeljebb 30 g szénhidrát adagonként', maxCarb: 30 },
  vernyomas: { name: 'Magas vérnyomás', note: 'sós, füstölt, pácolt alapanyagok nélkül', banFlags: ['sodium'] },
  koszveny: { name: 'Köszvény', note: 'magas purintartalmú alapanyagok (belsőség, tonhal, makréla, rák) nélkül', banFlags: ['purine'] },
  reflux: { name: 'Reflux, epebántalom', note: 'csípős nélkül, legfeljebb 25 g zsír adagonként', banFlags: ['spicy'], maxFat: 25 },
  sziv: { name: 'Szív- és érrendszeri kockázat', note: 'feldolgozott húsok nélkül, legfeljebb 30 g zsír adagonként', banFlags: ['processed'], maxFat: 30 },
};

export function emptyProfile() {
  return { allergens: [], diets: [], conditions: [], banned: [] };
}

/** Egy alapanyag miért nem fér bele a profilba? (allergén, kizárt alapanyag, étrendi/állapot jelzők). */
export function ingredientViolations(i, profile) {
  const why = [];
  const rules = [...profile.diets.map((d) => DIETS[d]), ...profile.conditions.map((c) => CONDITIONS[c])].filter(Boolean);
  for (const a of i.allergens) if (profile.allergens.includes(a)) why.push(`${ALLERGENS[a]}: ${i.name}`);
  if (profile.banned.includes(i.id)) why.push(`Kizárt alapanyag: ${i.name}`);
  for (const r of rules) for (const fl of r.banFlags || []) if (i.flags.includes(fl)) why.push(`${r.name}: ${i.name}`);
  return why;
}

/** Miért nem fér bele a recept a profilba? Üres tömb, ha belefér. */
export function violations(recipe, profile, ing) {
  const why = new Set();
  const rules = [...profile.diets.map((d) => DIETS[d]), ...profile.conditions.map((c) => CONDITIONS[c])].filter(Boolean);
  for (const [id] of recipe.items) {
    const i = ing[id];
    if (!i) throw new Error('Ismeretlen alapanyag: ' + id);
    for (const w of ingredientViolations(i, profile)) why.add(w);
  }
  const m = macrosOf(recipe.items, ing);
  for (const r of rules) {
    if (r.maxCarb != null && m.c > r.maxCarb) why.add(`${r.name}: ${Math.round(m.c)} g szénhidrát adagonként`);
    if (r.maxFat != null && m.f > r.maxFat) why.add(`${r.name}: ${Math.round(m.f)} g zsír adagonként`);
  }
  return [...why];
}

export function allowed(recipes, profile, ing) {
  return recipes.filter((r) => violations(r, profile, ing).length === 0);
}

/** Mi van meg otthon a recepthez? Az alapkészlet (fűszer, olaj) nem számít hiánynak. */
/** Kamra-rangsor (SPH-0045): magasabb lefedettség előre, azonos arány esetén kevesebb hiányzó hozzávaló. A pantryMatch() eredményein működik. */
export const byPantryRank = (a, b) => b.ratio - a.ratio || a.missing.length - b.missing.length;

export function pantryMatch(recipe, pantry, ing) {
  const have = [], missing = [];
  for (const [id] of recipe.items) {
    if (ing[id].staple) continue;
    (pantry.has(id) ? have : missing).push(id);
  }
  const total = have.length + missing.length;
  return { have, missing, ratio: total ? have.length / total : 1 };
}

/** Étrendi jelvények az alapanyag-adatok alapján (tájékoztató, nem orvosi vagy allergén-garancia). */
export function dietBadges(recipe, ing) {
  const items = recipe.items.map(([id]) => ing[id]).filter(Boolean);
  if (!items.length) return [];
  const flags = new Set(items.flatMap((i) => i.flags || [])), allergens = new Set(items.flatMap((i) => i.allergens || []));
  const out = [];
  if (!flags.has('animal')) out.push('Vegán');
  else if (!flags.has('meat') && !flags.has('fish')) out.push('Vegetáriánus');
  if (!allergens.has('gluten')) out.push('Gluténmentes');
  if (!allergens.has('laktoz') && !allergens.has('tej')) out.push('Laktózmentes');
  return out;
}

/**
 * Szabad szövegű (pl. AI-generált) hozzávalólista determinisztikus ellenőrzése a profil ellen (SPH-0069).
 * Az alapanyag-katalógus profilba nem férő tételeit keresi a szövegben; tájékoztató, nem teljes körű.
 * Visszatér: [{ name, why }] – legfeljebb egy találat alapanyagonként.
 */
export function textViolations(texts, profile, ingredients) {
  const haystack = ' ' + normalizeText(texts.join(' ; ')) + ' ';
  const out = [];
  for (const i of ingredients) {
    const why = ingredientViolations(i, profile);
    if (!why.length) continue;
    const word = normalizeText(i.name).split(/[^a-z0-9]+/).find((w) => w.length >= 4);
    if (!word) continue;
    const stem = word.slice(0, Math.max(3, Math.min(5, word.length - 3)));
    if (new RegExp(`[^a-z0-9]${stem}`).test(haystack)) out.push({ name: i.name, why: why[0] });
  }
  return out;
}
