import type { Entity, InteractionRule } from "./model";

const SEVERITIES = ["contraindicated", "major", "moderate", "minor", "unknown"];
const EVIDENCE = ["high", "moderate", "low", "very_low", "theoretical"];

/** Adatvalidáció: hibák listáját adja, üres lista = érvényes. */
export function validateRules(rules: InteractionRule[], entities: Entity[]): string[] {
  const errors: string[] = [];
  const ids = new Set<string>();
  const known = new Set(entities.map((e) => e.id));
  const classes = new Set(entities.flatMap((e) => e.classes.map((c) => `class:${c}`)));
  for (const r of rules) {
    if (ids.has(r.id)) errors.push(`${r.id}: duplikált szabály-azonosító`);
    ids.add(r.id);
    if (!SEVERITIES.includes(r.severity)) errors.push(`${r.id}: ismeretlen súlyosság`);
    if (!EVIDENCE.includes(r.evidence)) errors.push(`${r.id}: ismeretlen evidenciaszint`);
    for (const side of [r.a, r.b]) {
      if (!known.has(side) && !classes.has(side)) errors.push(`${r.id}: ismeretlen entitás/osztály: ${side}`);
    }
    if (r.sources.length === 0) errors.push(`${r.id}: forrás nélküli szabály nem engedélyezett`);
    for (const s of r.sources) {
      if (s.verified && !s.url) errors.push(`${r.id}: "verified" forráshoz kell url`);
    }
    if (r.reviewStatus === "reviewed" && (!r.reviewedBy || !r.reviewedAt)) {
      errors.push(`${r.id}: "reviewed" állapothoz kell reviewedBy és reviewedAt`);
    }
  }
  return errors;
}
