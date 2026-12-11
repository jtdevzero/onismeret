import { describe, expect, it } from 'vitest';
import { OBJECTIVES, blurPx, clampFocus, clampStage, depthOfFieldUm, fovWidthM, isEmptyMagnification, isResolvable, resolutionLimitM, totalMag } from '../core/optics';
import { autofocusZ, buildSpecimens, slides } from '../scope/slides';
import {
  diffusionInit, diffusionStep, leftFraction, lvEquilibrium, lvSeries, osmosisEquilibrium, osmosisSeries, osmosisState,
  photoCurve, photoRate, punnett, sampleOffspring,
} from '../lab/sims';
import { SIM_TEXTS } from '../lab/texts';

describe('optics', () => {
  it('computes field of view and total magnification', () => {
    expect(fovWidthM(OBJECTIVES[0]!)).toBeCloseTo(4.5e-3);
    expect(fovWidthM(OBJECTIVES[3]!)).toBeCloseTo(1.8e-4);
    expect(totalMag(OBJECTIVES[2]!)).toBe(400);
  });
  it('resolution improves with NA and has a physical floor for light microscopy', () => {
    const limits = OBJECTIVES.map((o) => resolutionLimitM(o.na));
    expect([...limits].sort((a, b) => b - a)).toEqual(limits);
    expect(limits[3]!).toBeGreaterThan(2e-7); // ~270 nm: a 100 nm virus is never resolved
    expect(isResolvable(1e-7, OBJECTIVES[3]!)).toBe(false);
    expect(isResolvable(2e-6, OBJECTIVES[3]!)).toBe(true);
    expect(isResolvable(2e-6, OBJECTIVES[0]!)).toBe(false);
    expect(resolutionLimitM(0)).toBe(Infinity);
  });
  it('depth of field shrinks and blur grows with NA', () => {
    expect(depthOfFieldUm(1.25)).toBeLessThan(depthOfFieldUm(0.1));
    expect(blurPx(0, 1.25)).toBe(0);
    expect(blurPx(5, 1.25)).toBeGreaterThan(blurPx(5, 0.1));
    expect(blurPx(1e6, 1.25)).toBe(14);
    expect(depthOfFieldUm(0)).toBe(Infinity);
  });
  it('flags empty magnification only above 1000 x NA', () => {
    expect(OBJECTIVES.map(isEmptyMagnification)).toEqual([false, false, false, false]);
    expect(isEmptyMagnification({ id: 'x', mag: 100, na: 0.5 })).toBe(true);
  });
  it('clamps focus and stage inputs', () => {
    expect(clampFocus(999)).toBe(40);
    expect(clampFocus(-999)).toBe(-40);
    expect(clampFocus(NaN)).toBe(0);
    expect(clampStage(-1, 1)).toBe(0);
    expect(clampStage(5, 1)).toBe(1);
    expect(clampStage(NaN, 2)).toBe(1);
  });
});

describe('slides', () => {
  it('builds the same specimens for the same slide (deterministic)', () => {
    for (const s of slides) {
      const a = buildSpecimens(s);
      expect(a).toEqual(buildSpecimens(s));
      expect(a.length).toBe(s.items.reduce((n, i) => n + i.count, 0));
      for (const sp of a) {
        expect(sp.x).toBeGreaterThanOrEqual(0);
        expect(sp.x).toBeLessThanOrEqual(s.areaMeters);
        expect(Math.abs(sp.z)).toBeLessThanOrEqual(s.depthUm / 2);
      }
    }
  });
  it('autofocus finds a specimen near the centre or reports none', () => {
    const s = slides[0]!;
    const sp = buildSpecimens(s);
    expect(autofocusZ(sp, s.areaMeters / 2, s.areaMeters / 2, s.areaMeters)).not.toBeNull();
    expect(autofocusZ([], 0, 0, 1)).toBeNull();
  });
});

describe('diffusion', () => {
  it('is deterministic, conserves particles and equalises', () => {
    let s = diffusionInit(400, 5);
    expect(leftFraction(s)).toBe(1);
    for (let i = 0; i < 1500; i++) s = diffusionStep(s, 0.05, 5);
    expect(s.particles).toHaveLength(400);
    expect(leftFraction(s)).toBeGreaterThan(0.4);
    expect(leftFraction(s)).toBeLessThan(0.6);
    expect(diffusionStep(diffusionInit(50, 1), 0.05, 1)).toEqual(diffusionStep(diffusionInit(50, 1), 0.05, 1));
    for (const p of s.particles) { expect(p.x).toBeGreaterThanOrEqual(0); expect(p.x).toBeLessThanOrEqual(1); }
  });
  it('clamps absurd inputs', () => {
    expect(diffusionInit(1e9, 1).particles).toHaveLength(2000);
    expect(diffusionInit(-5, 1).particles).toHaveLength(1);
  });
});

describe('osmosis', () => {
  it('water follows concentration: dilute outside swells, concentrated shrinks', () => {
    expect(osmosisState({ outside: 0.5, inside0: 1, permeability: 0.5 })).toBe('swells');
    expect(osmosisState({ outside: 1.5, inside0: 1, permeability: 0.5 })).toBe('shrinks');
    expect(osmosisState({ outside: 1, inside0: 1, permeability: 0.5 })).toBe('stable');
    const v = osmosisSeries({ outside: 1.25, inside0: 1, permeability: 0.5 }, 400);
    expect(v[v.length - 1]).toBeCloseTo(osmosisEquilibrium({ outside: 1.25, inside0: 1, permeability: 0.5 }), 1);
    expect(Math.min(...osmosisSeries({ outside: 2, inside0: 0.1, permeability: 5 }, 200))).toBeGreaterThanOrEqual(0.3);
  });
});

describe('photosynthesis', () => {
  it('reports the limiting factor and saturates', () => {
    expect(photoRate({ light: 1, co2: 5, pmax: 8 })).toMatchObject({ limiter: 'light' });
    expect(photoRate({ light: 9, co2: 1, pmax: 8 })).toMatchObject({ limiter: 'co2', rate: 2 });
    expect(photoRate({ light: 9, co2: 6, pmax: 8 })).toMatchObject({ limiter: 'capacity', rate: 8 });
    expect(photoRate({ light: -3, co2: 2, pmax: 8 }).rate).toBe(0);
    const c = photoCurve(2, 8);
    expect(c.every((p, i) => i === 0 || p.y >= c[i - 1]!.y)).toBe(true);
  });
});

describe('predator–prey', () => {
  it('oscillates around the equilibrium and stays non-negative', () => {
    const p = { a: 1, b: 0.1, c: 0.075, d: 1.5, prey0: 10, pred0: 5 };
    const eq = lvEquilibrium(p);
    expect(eq.prey).toBeCloseTo(20);
    expect(eq.pred).toBeCloseTo(10);
    const s = lvSeries(p, 3000, 0.01);
    expect(Math.min(...s.map((x) => x.prey), ...s.map((x) => x.pred))).toBeGreaterThanOrEqual(0);
    expect(Math.max(...s.map((x) => x.prey))).toBeGreaterThan(eq.prey);
    expect(Math.min(...s.map((x) => x.prey))).toBeLessThan(eq.prey);
  });
  it('sits still at equilibrium', () => {
    const s = lvSeries({ a: 1, b: 0.1, c: 0.075, d: 1.5, prey0: 20, pred0: 10 }, 500, 0.01);
    expect(s[500]!.prey).toBeCloseTo(20, 1);
  });
});

describe('genetics', () => {
  it('gives the Mendelian ratios', () => {
    expect(punnett('Aa', 'Aa').ratios).toEqual({ AA: 0.25, Aa: 0.5, aa: 0.25 });
    expect(punnett('Aa', 'Aa').dominantShare).toBe(0.75);
    expect(punnett('AA', 'aa').ratios).toEqual({ AA: 0, Aa: 1, aa: 0 });
    expect(punnett('aa', 'aa').dominantShare).toBe(0);
    expect(punnett('Aa', 'aa').ratios).toEqual({ AA: 0, Aa: 0.5, aa: 0.5 });
  });
  it('samples deterministically and converges for large n', () => {
    expect(sampleOffspring('Aa', 'Aa', 50, 3)).toEqual(sampleOffspring('Aa', 'Aa', 50, 3));
    const big = sampleOffspring('Aa', 'Aa', 10000, 3);
    expect(big.AA + big.Aa + big.aa).toBe(10000);
    expect(big.Aa / 10000).toBeGreaterThan(0.47);
    expect(big.Aa / 10000).toBeLessThan(0.53);
    expect(sampleOffspring('AA', 'AA', 20, 1)).toEqual({ AA: 20, Aa: 0, aa: 0 });
    expect(sampleOffspring('Aa', 'Aa', -4, 1)).toEqual({ AA: 0, Aa: 0, aa: 0 });
  });
});

describe('lab texts', () => {
  it('are complete in both languages with valid quizzes', () => {
    expect(SIM_TEXTS).toHaveLength(13);
    for (const s of SIM_TEXTS) {
      for (const f of [s.title, s.goal, s.intro, s.explain, s.limits]) { expect(f.hu.length).toBeGreaterThan(3); expect(f.en.length).toBeGreaterThan(3); }
      for (const q of s.quiz) { expect(q.correct).toBeLessThan(q.options.length); expect(q.why.hu).not.toBe(''); expect(q.why.en).not.toBe(''); }
    }
  });
});
