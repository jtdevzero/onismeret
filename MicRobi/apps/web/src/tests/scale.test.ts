import { describe, expect, it } from 'vitest';
import { MAX_EXP, MIN_EXP, clampExp, describeRatio, formatLength, isVisible, niceRuler, pickUnit, pixelSize, sizeRatio } from '../core/scale';

describe('scale', () => {
  it('picks sensible units across the range', () => {
    expect(pickUnit(1.7).name).toBe('m');
    expect(pickUnit(0.004).name).toBe('mm');
    expect(pickUnit(2e-6).name).toBe('µm');
    expect(pickUnit(1e-7).name).toBe('nm');
    expect(pickUnit(3e-11).name).toBe('pm');
    expect(pickUnit(0).name).toBe('m');
    expect(pickUnit(NaN).name).toBe('m');
  });
  it('formats lengths per language', () => {
    expect(formatLength(2e-6, 'en')).toBe('2 µm');
    expect(formatLength(1.5e-3, 'hu')).toBe('1,5 mm');
    expect(formatLength(1e-10, 'en')).toBe('100 pm');
  });
  it('clamps zoom exponent, including bad input', () => {
    expect(clampExp(100)).toBe(MAX_EXP);
    expect(clampExp(-100)).toBe(MIN_EXP);
    expect(clampExp(NaN)).toBe(MAX_EXP);
    expect(clampExp(-3)).toBe(-3);
  });
  it('produces nice ruler lengths no wider than the limit', () => {
    for (const m of [3.7e-6, 1e-3, 0.9, 2.2e-9, 5]) {
      const r = niceRuler(m);
      expect(r).toBeLessThanOrEqual(m * 1.0000001);
      expect(r).toBeGreaterThan(m / 5);
    }
    expect(niceRuler(-1)).toBe(1);
    expect(niceRuler(NaN)).toBe(1);
  });
  it('computes pixel sizes and visibility', () => {
    expect(pixelSize(1e-6, 1e-5, 1000)).toBeCloseTo(100);
    expect(pixelSize(1, 0, 1000)).toBe(0);
    expect(isVisible(2, 600)).toBe(false);
    expect(isVisible(50, 600)).toBe(true);
    expect(isVisible(5000, 600)).toBe(false);
  });
  it('describes ratios in both directions', () => {
    expect(sizeRatio(4e-4, 2e-6)).toBeCloseTo(200);
    expect(describeRatio(4e-4, 2e-6, 'en')).toContain('200× larger');
    expect(describeRatio(2e-6, 4e-4, 'en')).toContain('200× smaller');
    expect(describeRatio(4e-4, 2e-6, 'hu')).toContain('nagyobb');
    expect(describeRatio(0, 1, 'en')).toBe('');
  });
});
