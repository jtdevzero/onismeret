/* Kezdő mód: tiszta segédfüggvények (pályaválasztás, napi haladás, tippek). */

/* Melyik pályaszín való a szinthez. → { ok: [szín], stretch: szín | null } */
export function pisteAdvice(level) {
  const l = Number.isInteger(level) ? Math.min(5, Math.max(1, level)) : 1;
  return [
    { ok: ['learn'], stretch: 'blue' },
    { ok: ['learn', 'blue'], stretch: null },
    { ok: ['blue'], stretch: 'red' },
    { ok: ['blue', 'red'], stretch: null },
    { ok: ['blue', 'red', 'black'], stretch: null },
  ][l - 1];
}

/* state: { 1: true, 2: true, ... } a kész napok → { done, next, all } */
export function dayProgress(state, days) {
  const done = days.filter(d => state && state[d.day]).length;
  const next = days.find(d => !(state && state[d.day])) || null;
  return { done, next: next ? next.day : null, all: done === days.length };
}

/* Mind az öt nap kész és a szint még kezdő: javasolt szintlépés. → új szint vagy null */
export const levelUpSuggestion = (prog, level) =>
  prog.all && Number.isInteger(level) && level <= 2 ? level + 1 : null;

/* A tippkártya sorrendje: ha van friss elemzés, annak a tippje az első. */
export function tipDeck(tips, lastCue) {
  const list = Array.isArray(tips) ? tips.filter(t => typeof t === 'string' && t) : [];
  return lastCue && typeof lastCue === 'string' ? [lastCue, ...list.filter(t => t !== lastCue)] : list;
}

/* Kezdőnek számít-e (a kezdőlapon kiemeljük a Kezdő módot). */
export const isBeginner = level => !Number.isInteger(level) || level <= 2;
