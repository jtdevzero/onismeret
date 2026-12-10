// Receptimport beillesztett szövegből (SPH-0084): helyi, szerver nélküli felismerés; a felhasználó megerősíti.
import { normalizeText } from './text.js';

const UNITS = { g: 1, dkg: 10, kg: 1000, ml: 1, dl: 100, l: 1000, cl: 10, ek: 15, tk: 5, kk: 2 };

/** Szöveg → { name, ingredients: [sorok], steps: [sorok], minutes }. */
export function parseRecipeText(text) {
  const lines = String(text).split(/\r?\n/).map((l) => l.replace(/^[\s•*\-–·\d.)]+(?=\D)/u, (m) => (/\d[.)]\s*$/.test(m) ? '' : m)).trim()).filter(Boolean);
  let name = '', mode = 'name';
  const ingredients = [], steps = [];
  for (const raw of lines) {
    const line = raw.replace(/^[•*·\-–]\s*/, '');
    const head = normalizeText(line).replace(/[:\s]+$/, '');
    if (/^(hozzavalok|osszetevok|hozzavalok:)/.test(head)) { mode = 'ing'; continue; }
    if (/^(elkeszites|lepesek|elkeszitese|kivitelezes)/.test(head)) { mode = 'steps'; continue; }
    if (mode === 'name') { name = line.slice(0, 60); mode = 'ing'; continue; }
    (mode === 'steps' ? steps : ingredients).push(line.slice(0, 200));
  }
  const minutes = Math.min(720, Math.max(0, Number(String(text).match(/(\d{1,3})\s*perc/i)?.[1]) || 0));
  return { name: name || 'Beillesztett recept', ingredients: ingredients.slice(0, 40), steps: steps.slice(0, 40), minutes, yield: '', source: '' };
}

/** Egy hozzávaló-sor → { id, grams } javaslat vagy null. A grammot a sorban megadott mennyiségből becsüli. */
export function suggestIngredient(row, ingredients) {
  const norm = normalizeText(row);
  const q = norm.match(/(\d+(?:[.,]\d+)?)\s*(dkg|kg|ml|dl|cl|g|l|ek|tk|kk|db)?\b/);
  const body = norm.replace(/\d+(?:[.,]\d+)?\s*(dkg|kg|ml|dl|cl|g|l|ek|tk|kk|db)?\b/g, ' ').replace(/[^a-z\s]/g, ' ');
  const words = body.split(/\s+/).filter((w) => w.length >= 3);
  let best = null, bestScore = 0;
  for (const ing of ingredients) {
    const nw = normalizeText(ing.name).replace(/\(.*?\)/g, ' ').split(/[^a-z]+/).filter((w) => w.length >= 3);
    if (!nw.length) continue;
    let score = 0, unmatched = 0;
    for (const w of nw) {
      const exact = words.includes(w), hit = exact || words.some((x) => x.startsWith(w) || (x.length >= 6 && w.startsWith(x) && w.length - x.length <= 4));
      if (hit) score += w.length + (exact ? 3 : 0); else unmatched += w.length;
    }
    if (!score) continue;
    score -= unmatched * 0.6;
    if (!unmatched) score += 5; // a név minden szava megvan a sorban
    score -= nw.length * 0.05;
    if (score > bestScore) { bestScore = score; best = ing; }
  }
  if (!best) return null;
  let grams = null;
  if (q) {
    const n = Number(q[1].replace(',', '.')), unit = q[2];
    if (unit === 'db') grams = best.piece ? Math.round(n * best.piece) : null;
    else if (unit && UNITS[unit]) grams = Math.round(n * UNITS[unit]);
    else if (!unit && best.piece) grams = Math.round(n * best.piece);
  }
  return { id: best.id, grams };
}
