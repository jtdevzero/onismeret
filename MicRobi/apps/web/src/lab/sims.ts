/** Pure, deterministic cores of the MicroLab simulations. All models are abstract teaching models. */
import { mulberry32 } from '../core/quiz';

// ---------- Diffusion ----------
export interface Particle { x: number; y: number }
export interface DiffusionState { particles: Particle[]; step: number }

/** All particles start in the left half of a unit box; random walk with reflecting walls. */
export function diffusionInit(n: number, seed: number): DiffusionState {
  const r = mulberry32(seed);
  const count = Math.max(1, Math.min(2000, Math.floor(n)));
  return { particles: Array.from({ length: count }, () => ({ x: r() * 0.5, y: r() })), step: 0 };
}
export function diffusionStep(s: DiffusionState, speed: number, seed: number): DiffusionState {
  const r = mulberry32(seed + s.step * 7919);
  const sp = Math.max(0, Math.min(0.1, speed));
  const reflect = (v: number) => { let x = v; if (x < 0) x = -x; if (x > 1) x = 2 - x; return Math.min(1, Math.max(0, x)); };
  return {
    step: s.step + 1,
    particles: s.particles.map((p) => ({ x: reflect(p.x + (r() - 0.5) * 2 * sp), y: reflect(p.y + (r() - 0.5) * 2 * sp) })),
  };
}
export const leftFraction = (s: DiffusionState): number =>
  s.particles.length === 0 ? 0 : s.particles.filter((p) => p.x < 0.5).length / s.particles.length;

// ---------- Osmosis (model cell without a wall) ----------
export interface OsmosisParams { outside: number; inside0: number; permeability: number }
/** Relative volume V: solute amount n = inside0 (at V = 1) stays constant; water moves toward higher concentration. */
export function osmosisSeries(p: OsmosisParams, steps: number, dt = 0.1): number[] {
  const out = Math.max(0.01, p.outside);
  const n = Math.max(0.01, p.inside0);
  const k = Math.max(0, p.permeability);
  const vs: number[] = [1];
  let v = 1;
  for (let i = 0; i < steps; i++) {
    const cin = n / v;
    v = Math.min(2, Math.max(0.3, v + k * (cin - out) * dt)); // dV/dt = k (cin - cout)
    vs.push(v);
  }
  return vs;
}
export const osmosisEquilibrium = (p: OsmosisParams): number => Math.min(2, Math.max(0.3, Math.max(0.01, p.inside0) / Math.max(0.01, p.outside)));
export type OsmosisState = 'shrinks' | 'stable' | 'swells';
export function osmosisState(p: OsmosisParams): OsmosisState {
  const eq = osmosisEquilibrium(p);
  return eq < 0.97 ? 'shrinks' : eq > 1.03 ? 'swells' : 'stable';
}

// ---------- Photosynthesis (Blackman limiting factors) ----------
export interface PhotoParams { light: number; co2: number; pmax: number }
export type Limiter = 'light' | 'co2' | 'capacity';
export function photoRate(p: PhotoParams): { rate: number; limiter: Limiter } {
  const byLight = 1.2 * Math.max(0, p.light);
  const byCo2 = 2.0 * Math.max(0, p.co2);
  const cap = Math.max(0, p.pmax);
  const rate = Math.min(byLight, byCo2, cap);
  const limiter: Limiter = rate === byLight && byLight <= byCo2 && byLight <= cap ? 'light' : rate === byCo2 && byCo2 <= cap ? 'co2' : 'capacity';
  return { rate, limiter };
}
export function photoCurve(co2: number, pmax: number, maxLight = 10, n = 40): { x: number; y: number }[] {
  return Array.from({ length: n + 1 }, (_, i) => {
    const light = (i / n) * maxLight;
    return { x: light, y: photoRate({ light, co2, pmax }).rate };
  });
}

// ---------- Predator–prey (Lotka–Volterra, abstract) ----------
export interface LVParams { a: number; b: number; c: number; d: number; prey0: number; pred0: number }
export const lvEquilibrium = (p: LVParams) => ({ prey: p.d / p.c, pred: p.a / p.b });
export function lvSeries(p: LVParams, steps: number, dt = 0.01): { t: number; prey: number; pred: number }[] {
  const f = (x: number, y: number): [number, number] => [p.a * x - p.b * x * y, p.c * x * y - p.d * y];
  let x = Math.max(0, p.prey0);
  let y = Math.max(0, p.pred0);
  const out = [{ t: 0, prey: x, pred: y }];
  for (let i = 1; i <= steps; i++) {
    const k1 = f(x, y);
    const k2 = f(x + (dt / 2) * k1[0], y + (dt / 2) * k1[1]);
    const k3 = f(x + (dt / 2) * k2[0], y + (dt / 2) * k2[1]);
    const k4 = f(x + dt * k3[0], y + dt * k3[1]);
    x = Math.max(0, x + (dt / 6) * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]));
    y = Math.max(0, y + (dt / 6) * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]));
    out.push({ t: i * dt, prey: x, pred: y });
  }
  return out;
}

// ---------- Genetics (single-gene cross) ----------
export type Genotype = 'AA' | 'Aa' | 'aa';
export const GENOTYPES: Genotype[] = ['AA', 'Aa', 'aa'];
const gametes = (g: Genotype): string[] => g.split('');
export function punnett(p1: Genotype, p2: Genotype): { cells: string[][]; ratios: Record<Genotype, number>; dominantShare: number } {
  const cells = gametes(p1).map((a) => gametes(p2).map((b) => (a < b ? a + b : b + a)));
  const flat = cells.flat();
  const ratios: Record<Genotype, number> = { AA: 0, Aa: 0, aa: 0 };
  for (const c of flat) ratios[c === 'aA' ? 'Aa' : (c as Genotype)] += 1 / 4;
  // `a < b` orders 'A' before 'a' in ASCII, so heterozygotes come out as 'Aa'.
  return { cells, ratios, dominantShare: ratios.AA + ratios.Aa };
}
export function sampleOffspring(p1: Genotype, p2: Genotype, n: number, seed: number): Record<Genotype, number> {
  const r = mulberry32(seed);
  const cnt: Record<Genotype, number> = { AA: 0, Aa: 0, aa: 0 };
  const total = Math.max(0, Math.min(10000, Math.floor(n)));
  for (let i = 0; i < total; i++) {
    const a = gametes(p1)[r() < 0.5 ? 0 : 1]!;
    const b = gametes(p2)[r() < 0.5 ? 0 : 1]!;
    const g = (a < b ? a + b : b + a) as Genotype;
    cnt[g]++;
  }
  return cnt;
}
