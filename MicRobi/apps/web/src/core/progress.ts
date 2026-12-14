export const RANKS = [
  { id: 'curious-explorer', minXp: 0, hu: 'Kíváncsi Felfedező', en: 'Curious Explorer' },
  { id: 'micro-scout', minXp: 40, hu: 'Mikro Felderítő', en: 'Micro Scout' },
  { id: 'junior-researcher', minXp: 100, hu: 'Ifjú Kutató', en: 'Junior Researcher' },
  { id: 'microbiologist', minXp: 200, hu: 'Mikrobiológus', en: 'Microbiologist' },
] as const;

export type Rank = (typeof RANKS)[number];

export const XP_PER_DISCOVERY = 5;

export function rankForXp(xp: number): Rank {
  const safe = Number.isFinite(xp) && xp > 0 ? xp : 0;
  let best: Rank = RANKS[0];
  for (const r of RANKS) if (safe >= r.minXp) best = r;
  return best;
}

export function levelForXp(xp: number): number {
  const safe = Number.isFinite(xp) && xp > 0 ? xp : 0;
  return Math.floor(Math.sqrt(safe / 10)) + 1;
}

export function nextRank(xp: number): Rank | null {
  const current = rankForXp(xp);
  const idx = RANKS.findIndex((r) => r.id === current.id);
  return RANKS[idx + 1] ?? null;
}
