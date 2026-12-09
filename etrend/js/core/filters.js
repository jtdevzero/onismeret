// Kizárások: allergének, étrendek, egészségi állapotok. Tiszta függvények.
import { stockGrams } from './stock.js';
import { macrosOf } from './nutrition.js';

export const ALLERGENS = {
  gluten: 'Glutén', tej: 'Tejfehérje', laktoz: 'Laktóz', tojas: 'Tojás', hal: 'Hal', rak: 'Rákfélék',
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

/** Miért nem fér bele a recept a profilba? Üres tömb, ha belefér. */
export function violations(recipe, profile, ing) {
  const why = new Set();
  const rules = [...profile.diets.map((d) => DIETS[d]), ...profile.conditions.map((c) => CONDITIONS[c])].filter(Boolean);
  for (const [id] of recipe.items) {
    const i = ing[id];
    if (!i) throw new Error('Ismeretlen alapanyag: ' + id);
    for (const a of i.allergens) if (profile.allergens.includes(a)) why.add(`${ALLERGENS[a]}: ${i.name}`);
    if (profile.banned.includes(id)) why.add(`Kizárt alapanyag: ${i.name}`);
    for (const r of rules) for (const fl of r.banFlags || []) if (i.flags.includes(fl)) why.add(`${r.name}: ${i.name}`);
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
export function pantryMatch(recipe, pantry, ing, servings = 1) {
  const have = [], missing = [], shortages = {};
  const needs = new Map();
  for (const [id, grams] of recipe.items) needs.set(id, (needs.get(id) || 0) + grams * servings);
  for (const [id, required] of needs) {
    if (ing[id].staple && !pantry.has(id)) continue;
    const short = required - stockGrams(pantry, id, required);
    if (short > 0) {
      shortages[id] = short;
      missing.push(id);
    } else have.push(id);
  }
  const total = have.length + missing.length;
  return { have, missing, shortages, ratio: total ? have.length / total : 1 };
}
