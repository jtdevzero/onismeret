import type { Lang } from './types';

export const MIN_EXP = -10.5; // log10 of the visible width in metres (about 30 pm)
export const MAX_EXP = 0.5; // about 3 m

const UNITS: { name: string; factor: number }[] = [
  { name: 'm', factor: 1 },
  { name: 'cm', factor: 1e-2 },
  { name: 'mm', factor: 1e-3 },
  { name: 'µm', factor: 1e-6 },
  { name: 'nm', factor: 1e-9 },
  { name: 'pm', factor: 1e-12 },
];

export function clampExp(exp: number): number {
  if (!Number.isFinite(exp)) return MAX_EXP;
  return Math.min(MAX_EXP, Math.max(MIN_EXP, exp));
}

/** Pick the unit in which the value is >= 1 and as small a number as possible. */
export function pickUnit(meters: number): { name: string; factor: number } {
  const v = Math.abs(meters);
  if (!Number.isFinite(v) || v === 0) return UNITS[0]!;
  for (const u of UNITS) {
    if (v >= u.factor * 0.9999) return u;
  }
  return UNITS[UNITS.length - 1]!;
}

export function formatLength(meters: number, lang: Lang = 'en'): string {
  const unit = pickUnit(meters);
  const value = meters / unit.factor;
  const digits = value >= 100 ? 0 : value >= 10 ? 1 : 2;
  const text = Number(value.toFixed(digits)).toLocaleString(lang === 'hu' ? 'hu-HU' : 'en-US');
  return `${text} ${unit.name}`;
}

/** Nice ruler length (1, 2 or 5 x 10^n metres) that is no wider than maxMeters. */
export function niceRuler(maxMeters: number): number {
  if (!(maxMeters > 0) || !Number.isFinite(maxMeters)) return 1;
  const exp = Math.floor(Math.log10(maxMeters));
  const base = 10 ** exp;
  for (const m of [5, 2, 1]) if (m * base <= maxMeters) return m * base;
  return base;
}

/** Pixel diameter of an object of sizeMeters when canvasPx represents viewWidthMeters. */
export function pixelSize(sizeMeters: number, viewWidthMeters: number, canvasPx: number): number {
  if (!(viewWidthMeters > 0) || !(canvasPx > 0)) return 0;
  return (sizeMeters / viewWidthMeters) * canvasPx;
}

export function isVisible(px: number, canvasPx: number): boolean {
  return px >= 3 && px <= canvasPx * 4;
}

/** How many times larger a is than b (>= 1 means a is larger). */
export function sizeRatio(a: number, b: number): number {
  if (!(a > 0) || !(b > 0)) return NaN;
  return a / b;
}

export function describeRatio(a: number, b: number, lang: Lang): string {
  const r = sizeRatio(a, b);
  if (!Number.isFinite(r)) return '';
  const big = r >= 1 ? r : 1 / r;
  const mag = Math.round(Math.log10(big));
  const n = big >= 10 ? Math.round(big).toLocaleString(lang === 'hu' ? 'hu-HU' : 'en-US') : big.toFixed(1);
  const dir = r >= 1 ? (lang === 'hu' ? 'nagyobb' : 'larger') : lang === 'hu' ? 'kisebb' : 'smaller';
  return lang === 'hu'
    ? `kb. ${n}-szor ${dir} (≈ 10^${mag})`
    : `about ${n}× ${dir} (≈ 10^${mag})`;
}
