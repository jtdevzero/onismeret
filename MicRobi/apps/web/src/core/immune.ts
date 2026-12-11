/** Qualitative, illustrative model of antibody levels after exposures (arbitrary units; not clinical). */
export interface Phase { lag: number; rise: number; peak: number; halfLife: number }
export const PRIMARY: Phase = { lag: 6, rise: 8, peak: 1, halfLife: 25 };
export const SECONDARY: Phase = { lag: 2, rise: 4, peak: 8, halfLife: 60 };

function contribution(t: number, p: Phase): number {
  if (t < p.lag) return 0;
  const x = t - p.lag;
  if (x <= p.rise) return p.peak * (x / p.rise);
  return p.peak * Math.pow(0.5, (x - p.rise) / p.halfLife);
}

/** exposures: sorted days of antigen contact; first is a primary response, later ones secondary. */
export function antibodyLevel(t: number, exposures: number[]): number {
  let sum = 0;
  exposures.forEach((d, i) => { sum += contribution(t - d, i === 0 ? PRIMARY : SECONDARY); });
  return sum;
}
export function antibodySeries(exposures: number[], days: number, step = 1): { x: number; y: number }[] {
  const out: { x: number; y: number }[] = [];
  for (let t = 0; t <= days; t += step) out.push({ x: t, y: antibodyLevel(t, exposures) });
  return out;
}
export function peakOf(series: { x: number; y: number }[], from = 0, to = Infinity): number {
  return Math.max(0, ...series.filter((p) => p.x >= from && p.x <= to).map((p) => p.y));
}
