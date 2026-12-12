/** More abstract teaching models for MicroLab. Arbitrary units unless stated; deterministic. */

// ---- Cell division / population growth (logistic) ----
export function logistic(n0: number, k: number, doublingTime: number, t: number): number {
  if (!(n0 > 0) || !(k > 0) || !(doublingTime > 0)) return 0;
  const r = Math.LN2 / doublingTime;
  return k / (1 + ((k - n0) / n0) * Math.exp(-r * t));
}
export const logisticSeries = (n0: number, k: number, td: number, tmax: number, n = 60) =>
  Array.from({ length: n + 1 }, (_, i) => ({ x: (i / n) * tmax, y: logistic(n0, k, td, (i / n) * tmax) }));

// ---- Cell structure ----
export type CellKind = 'animal' | 'plant';
export interface Organelle { id: string; plant: boolean; animal: boolean; x: number; y: number; r: number; color: string }
export const ORGANELLES: Organelle[] = [
  { id: 'membrane', plant: true, animal: true, x: 0, y: 0, r: 0, color: '#c58b3a' },
  { id: 'wall', plant: true, animal: false, x: 0, y: 0, r: 0, color: '#2a7a55' },
  { id: 'nucleus', plant: true, animal: true, x: 110, y: 70, r: 22, color: '#7d4fd0' },
  { id: 'mitochondrion', plant: true, animal: true, x: 60, y: 110, r: 10, color: '#d8742a' },
  { id: 'chloroplast', plant: true, animal: false, x: 160, y: 110, r: 11, color: '#46b06b' },
  { id: 'vacuole', plant: true, animal: false, x: 85, y: 65, r: 26, color: '#9cc9e6' },
  { id: 'lysosome', plant: false, animal: true, x: 150, y: 100, r: 8, color: '#c0392b' },
  { id: 'golgi', plant: true, animal: true, x: 160, y: 60, r: 9, color: '#d8b72f' },
];
export const organellesFor = (kind: CellKind): Organelle[] => ORGANELLES.filter((o) => (kind === 'plant' ? o.plant : o.animal));

// ---- Fermentation (enzyme temperature curve) ----
export function enzymeRate(tempC: number, optimum = 38): number {
  if (!Number.isFinite(tempC)) return 0;
  const w = tempC <= optimum ? 14 : 4.5; // slow rise, sharp fall once the enzymes are damaged
  return Math.exp(-(((tempC - optimum) / w) ** 2));
}
export function gasSeries(tempC: number, sugar: number, minutes = 60): { x: number; y: number }[] {
  const cap = Math.max(0, sugar) * 10;
  const rate = enzymeRate(tempC) * 0.6;
  return Array.from({ length: minutes + 1 }, (_, t) => ({ x: t, y: Math.min(cap, rate * t) }));
}

// ---- Hand hygiene (abstract mechanical removal) ----
export function remainingFraction(seconds: number, coverage: number, soap: boolean): number {
  const k = 0.05 * (soap ? 3 : 1) * Math.min(1, Math.max(0, coverage));
  return Math.exp(-k * Math.max(0, seconds));
}

// ---- Selection on existing variation ----
export function selectionSeries(p0: number, pressure: number, cost: number, generations: number): { x: number; y: number }[] {
  const wt = Math.max(0, 1 - cost);
  const ws = Math.max(0, 1 - pressure);
  let p = Math.min(1, Math.max(0, p0));
  const out = [{ x: 0, y: p * 100 }];
  for (let g = 1; g <= generations; g++) {
    const d = p * wt + (1 - p) * ws;
    p = d > 0 ? (p * wt) / d : p;
    out.push({ x: g, y: p * 100 });
  }
  return out;
}

// ---- Community diversity ----
export function diversity(counts: number[]): { shannon: number; simpson: number; evenness: number; richness: number } {
  const c = counts.map((x) => Math.max(0, x));
  const total = c.reduce((a, b) => a + b, 0);
  const present = c.filter((x) => x > 0);
  if (total === 0) return { shannon: 0, simpson: 0, evenness: 0, richness: 0 };
  const ps = present.map((x) => x / total);
  const shannon = 0 - ps.reduce((a, p) => a + p * Math.log(p), 0);
  const simpson = 1 - ps.reduce((a, p) => a + p * p, 0);
  const evenness = present.length > 1 ? shannon / Math.log(present.length) : 0;
  return { shannon, simpson, evenness, richness: present.length };
}

// ---- Nutrient cycling (closed box model) ----
export interface Pools { soil: number; producers: number; consumers: number; decomposers: number }
export interface CycleParams { uptake: number; feeding: number; death: number; consumerDeath: number; mineralise: number }
export const poolTotal = (p: Pools) => p.soil + p.producers + p.consumers + p.decomposers;
export function cycleSeries(start: Pools, k: CycleParams, steps: number, dt = 0.05): { t: number; pools: Pools }[] {
  let s = { ...start };
  const out = [{ t: 0, pools: { ...s } }];
  for (let i = 1; i <= steps; i++) {
    const up = k.uptake * s.soil * dt;
    const feed = k.feeding * s.producers * dt;
    const dP = k.death * s.producers * dt;
    const dC = k.consumerDeath * s.consumers * dt;
    const min = k.mineralise * s.decomposers * dt;
    s = {
      soil: s.soil - up + min,
      producers: s.producers + up - feed - dP,
      consumers: s.consumers + feed - dC,
      decomposers: s.decomposers + dP + dC - min,
    };
    out.push({ t: i * dt, pools: { ...s } });
  }
  return out;
}

// ---- Crystallisation from a cooling solution ----
export const solubility = (tempC: number) => 20 + 0.8 * tempC; // grams per 100 g water, abstract salt-like curve
export function crystalYield(dissolved: number, finalTempC: number): number {
  return Math.max(0, dissolved - solubility(finalTempC));
}
/** Slower cooling gives fewer, larger crystals (qualitative size index). */
export const crystalSizeIndex = (coolingRate: number): number => (coolingRate > 0 ? 10 / coolingRate : 0);
