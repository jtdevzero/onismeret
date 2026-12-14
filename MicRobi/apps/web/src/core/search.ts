import type { Entity, Lang } from './types';

const fold = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

/** Edit distance with early exit; used for typo tolerance. */
export function levenshtein(a: string, b: string, max = 2): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      const v = Math.min(prev[j]! + 1, cur[j - 1]! + 1, prev[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1));
      cur[j] = v;
      if (v < rowMin) rowMin = v;
    }
    if (rowMin > max) return max + 1;
    prev = cur;
  }
  return prev[b.length]!;
}

export function searchEntities(list: Entity[], query: string, lang: Lang): Entity[] {
  const q = fold(query);
  if (!q) return list;
  return list.filter((e) => {
    const names = [
      e.name.hu, e.name.en, e.scientificName, ...e.synonyms.hu, ...e.synonyms.en,
    ].map(fold);
    if (names.some((n) => n.includes(q))) return true;
    if (q.length < 4) return false;
    return names.some((n) => n.split(/[\s()]+/).some((w) => w && levenshtein(w, q) <= 1));
  }).sort((a, b) => a.name[lang].localeCompare(b.name[lang], lang));
}
