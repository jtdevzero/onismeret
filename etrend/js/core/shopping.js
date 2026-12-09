// Bevásárlólista a heti tervből. Tiszta függvények.
import { SLOTS } from './plan.js';

export const CATS = {
  hus: 'Hús', hal: 'Hal, tenger gyümölcsei', tej: 'Tojás, tejtermék', novenyi: 'Növényi fehérje', zoldseg: 'Zöldség',
  gyumolcs: 'Gyümölcs', mag: 'Mag, olajos mag', zsir: 'Olaj, zsiradék', kamra: 'Tartós élelmiszer', fuszer: 'Fűszer, ízesítő',
};

/**
 * Összesíti a hét összes alapanyagát.
 * portions: hány adag fogy étkezésenként. pantry: az otthon meglévő alapanyagok halmaza.
 * Visszaad kategóriánként rendezett tételeket: { id, name, cat, grams, packs, packLabel, have, staple, uses }.
 */
export function shoppingList(plan, byId, ing, portions, pantry = new Set(), stock = {}, date = '', { assumeUnmeasuredStock = true } = {}) {
  const need = new Map();
  for (const day of plan) {
    for (const s of SLOTS) {
      const r = day[s] && byId[day[s]];
      if (!r) continue;
      for (const [id, g] of r.items) {
        const e = need.get(id) || { grams: 0, uses: new Set() };
        e.grams += g * portions;
        e.uses.add(r.name);
        need.set(id, e);
      }
    }
  }
  const items = [];
  for (const [id, e] of need) {
    const i = ing[id];
    if (!i) throw new Error('Ismeretlen alapanyag: ' + id);
    const details = pantry.has(id) ? stock[id] : null;
    const flagged = Boolean(details?.expiry && date && details.expiry <= date);
    const measured = Number.isFinite(details?.grams) && details.grams > 0;
    const stockQuantityUnknown = pantry.has(id) && !flagged && !measured;
    const available = !pantry.has(id) || flagged ? 0 : measured ? details.grams : assumeUnmeasuredStock ? e.grams : 0;
    const missing = Math.max(0, e.grams - available);
    const have = missing < 1e-8;
    const grams = have ? e.grams : missing;
    const packs = have ? 0 : Math.max(1, Math.ceil(grams / i.pack.g - 1e-9));
    items.push({
      id, name: i.name, cat: i.cat, grams, requiredGrams: e.grams, missingGrams: missing,
      availableGrams: stockQuantityUnknown ? null : available,
      remainingGrams: stockQuantityUnknown ? null : Math.max(0, available - e.grams),
      packs, packLabel: i.pack.label, emoji: i.emoji, flagged,
      purchasedGrams: packs * i.pack.g, surplusGrams: Math.max(0, packs * i.pack.g - missing),
      stockQuantityUnknown,
      surplusFt: Math.max(0, packs * i.pack.g - missing) / i.pack.g * i.pack.ft,
      ft: packs * i.pack.ft, usedFt: (e.grams / i.pack.g) * i.pack.ft,
      have, staple: !!i.staple, uses: [...e.uses],
    });
  }
  const order = Object.keys(CATS);
  items.sort((a, b) => order.indexOf(a.cat) - order.indexOf(b.cat) || a.name.localeCompare(b.name, 'hu'));
  return items;
}

/** Vásárolni kell / alapkészlet, amit ellenőrizni érdemes / megvan otthon. */
export function splitList(items) {
  return {
    buy: items.filter((i) => !i.have && !i.staple),
    check: items.filter((i) => !i.have && i.staple),
    home: items.filter((i) => i.have),
  };
}

/**
 * Becsült költség: a kosár értéke (egész csomagok ára abból, amit venni kell) és a ténylegesen elfogyasztott érték
 * (a felhasznált mennyiség arányos ára, az otthon meglévőt is beleszámítva).
 */
export function costSummary(items, meals, portions) {
  const { buy, check } = splitList(items);
  const basket = buy.reduce((s, i) => s + i.ft, 0);
  const staples = check.reduce((s, i) => s + i.ft, 0);
  const used = items.reduce((s, i) => s + i.usedFt, 0);
  const servings = meals * portions;
  return { basket, staples, used, surplusFt: items.reduce((s,i)=>s+(i.surplusFt || 0),0), unknownStockCount: items.filter(i=>i.stockQuantityUnknown).length, perServing: servings ? used / servings : 0, perPortionWeek: portions ? used / portions : 0 };
}

/** Beszerzési lehetőségek egy alapanyaghoz: online keresőlinkek és bolti opciók. */
export function sources(ingr) {
  const q = encodeURIComponent(ingr.name.replace(/\s*\(.*?\)/g, ''));
  const online = [
    { name: 'Kifli.hu', url: `https://www.kifli.hu/kereses/${q}` },
    { name: 'Tesco Online', url: `https://bevasarlas.tesco.hu/groceries/hu-HU/search?query=${q}` },
    { name: 'Auchan Online', url: `https://auchan.hu/shop/search?q%5B%5D=${q}` },
  ];
  const offline = {
    hus: ['hentes', 'piac', 'szupermarket húspultja'], hal: ['halbolt', 'piac', 'szupermarket fagyasztott pultja'],
    tej: ['szupermarket', 'diszkont', 'termelői piac'], novenyi: ['szupermarket', 'bioboltok', 'drogéria'],
    zoldseg: ['piac', 'zöldséges', 'diszkont'], gyumolcs: ['piac', 'zöldséges', 'fagyasztott pult'],
    mag: ['diszkont', 'drogéria', 'bioboltok'], zsir: ['szupermarket', 'diszkont'],
    kamra: ['szupermarket', 'diszkont', 'drogéria'], fuszer: ['szupermarket', 'fűszerbolt'],
  }[ingr.cat] || ['szupermarket'];
  if (ingr.id === 'feherjepor') return { online: [{ name: 'Keresés a weben', url: `https://www.google.com/search?q=${q}+rendelés` }], offline: ['sporttáplálék-bolt', 'drogéria'] };
  return { online, offline };
}

/** A lista egyszerű szövegként, megosztáshoz vagy másoláshoz. */
export function listText(items) {
  const { buy, check } = splitList(items);
  const lines = [];
  let cat = null;
  for (const i of buy) {
    if (i.cat !== cat) { cat = i.cat; lines.push('', CATS[cat].toUpperCase()); }
    lines.push(`- ${i.name}: ${Math.round(i.grams)} g (${i.packs} × ${i.packLabel})`);
  }
  if (buy.length) {
    lines.push('', `Becsült kosárérték: kb. ${Math.round(buy.reduce((s, i) => s + i.ft, 0) / 100) * 100} Ft`);
  }
  if (check.length) lines.push('', 'ALAPKÉSZLET (ellenőrizd)', ...check.map((i) => `- ${i.name}`));
  return lines.join('\n').trim();
}
