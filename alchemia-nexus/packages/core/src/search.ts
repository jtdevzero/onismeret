import type { ActiveIngredient, Plant } from "./knowledge";
import type { Entity } from "./model";

export type Domain = "plant" | "ingredient" | "entity";

export interface SearchHit {
  domain: Domain;
  id: string;
  title: string;
  subtitle?: string;
  /** Miért találat (keresési eredmény magyarázata). */
  matchedOn: string;
  match: "exact" | "prefix" | "contains" | "fuzzy";
  score: number;
}

const fold = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " ").trim();

/** Levenshtein-távolság (kis szavakra). */
export function distance(a: string, b: string): number {
  if (a === b) return 0;
  const m = a.length, n = b.length;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) {
      cur[j] = Math.min(prev[j]! + 1, cur[j - 1]! + 1, prev[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[n]!;
}

interface Indexed { domain: Domain; id: string; title: string; subtitle?: string; terms: { label: string; text: string }[] }

function index(plants: Plant[], ings: ActiveIngredient[], ents: Entity[]): Indexed[] {
  const out: Indexed[] = [];
  for (const p of plants) {
    out.push({
      domain: "plant", id: p.id, title: p.scientificName, subtitle: p.names.hu[0],
      terms: [
        { label: "tudományos név", text: p.scientificName },
        ...p.synonyms.map((t) => ({ label: "szinonima", text: t })),
        ...p.names.hu.map((t) => ({ label: "magyar név", text: t })),
        ...p.names.en.map((t) => ({ label: "angol név", text: t })),
        ...p.compounds.map((t) => ({ label: "hatóanyag", text: t })),
      ],
    });
  }
  for (const i of ings) {
    out.push({
      domain: "ingredient", id: i.id, title: i.names.hu, subtitle: i.atc.join(", "),
      terms: [
        { label: "magyar név", text: i.names.hu }, { label: "angol név", text: i.names.en }, { label: "INN", text: i.names.inn },
        ...i.atc.map((t) => ({ label: "ATC kód", text: t })),
      ],
    });
  }
  for (const e of ents) {
    out.push({
      domain: "entity", id: e.id, title: e.names.hu, subtitle: e.kind,
      terms: [{ label: "magyar név", text: e.names.hu }, { label: "angol név", text: e.names.en }, { label: "azonosító", text: e.id }],
    });
  }
  return out;
}

/**
 * Egyesített keresés (58. szakasz). Pontos azonosító/név > előtag > tartalmaz > elgépelés-tűrő.
 * A fuzzy találat külön jelölt, és NEM keveredik össze pontos találattal (hasonló nevű gyógyszerek/fajok miatt).
 */
export function searchAll(
  query: string,
  data: { plants: Plant[]; ingredients: ActiveIngredient[]; entities: Entity[] },
  opts: { domains?: Domain[]; maxTypos?: number } = {},
): SearchHit[] {
  const q = fold(query);
  if (!q) return [];
  const maxTypos = opts.maxTypos ?? (q.length >= 8 ? 2 : q.length >= 5 ? 1 : 0);
  const hits = new Map<string, SearchHit>();
  for (const d of index(data.plants, data.ingredients, data.entities)) {
    if (opts.domains && !opts.domains.includes(d.domain)) continue;
    let best: SearchHit | undefined;
    for (const t of d.terms) {
      const text = fold(t.text);
      let match: SearchHit["match"] | undefined;
      let score = 0;
      if (text === q) { match = "exact"; score = 100; }
      else if (text.startsWith(q)) { match = "prefix"; score = 80; }
      else if (text.includes(q)) { match = "contains"; score = 60; }
      else if (maxTypos > 0) {
        for (const w of text.split(/[\s,()-]+/).filter((x) => x.length >= 4)) {
          const dd = Math.min(distance(q, w), distance(q, w.slice(0, q.length)));
          if (dd <= maxTypos) { match = "fuzzy"; score = 40 - dd * 5; break; }
        }
      }
      if (match && (!best || score > best.score)) {
        best = { domain: d.domain, id: d.id, title: d.title, subtitle: d.subtitle, matchedOn: `${t.label}: ${t.text}`, match, score };
      }
    }
    if (best) hits.set(`${d.domain}:${d.id}`, best);
  }
  return [...hits.values()].sort((a, b) => b.score - a.score || a.title.localeCompare(b.title));
}
