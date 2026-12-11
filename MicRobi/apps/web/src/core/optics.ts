/** Simplified, textbook optics for the virtual light microscope. */
export const EYEPIECE_MAG = 10;
export const FIELD_NUMBER_M = 0.018; // typical eyepiece field number: 18 mm
export const WAVELENGTH_M = 550e-9; // green light

export interface Objective {
  id: string;
  mag: number;
  na: number;
  oil?: boolean;
}

export const OBJECTIVES: Objective[] = [
  { id: 'o4', mag: 4, na: 0.1 },
  { id: 'o10', mag: 10, na: 0.25 },
  { id: 'o40', mag: 40, na: 0.65 },
  { id: 'o100', mag: 100, na: 1.25, oil: true },
];

export type ViewMode = 'brightfield' | 'darkfield' | 'phase' | 'fluorescence';
export const VIEW_MODES: ViewMode[] = ['brightfield', 'darkfield', 'phase', 'fluorescence'];

export const fovWidthM = (o: Objective): number => FIELD_NUMBER_M / o.mag;
export const totalMag = (o: Objective): number => o.mag * EYEPIECE_MAG;

/** Rayleigh criterion: smallest separable distance. */
export function resolutionLimitM(na: number, wavelength = WAVELENGTH_M): number {
  if (!(na > 0)) return Infinity;
  return (0.61 * wavelength) / na;
}

/** Rough depth of field in micrometres (lambda / NA^2). */
export function depthOfFieldUm(na: number, wavelength = WAVELENGTH_M): number {
  if (!(na > 0)) return Infinity;
  return (wavelength * 1e6) / (na * na);
}

/** Magnification beyond ~1000 x NA adds size but no detail ("empty magnification"). */
export const maxUsefulMag = (o: Objective): number => 1000 * o.na;
export const isEmptyMagnification = (o: Objective): boolean => totalMag(o) > maxUsefulMag(o);

/** Can a structure of this size be told apart from its neighbours with this objective? */
export const isResolvable = (sizeM: number, o: Objective): boolean => sizeM >= resolutionLimitM(o.na);

/** Out-of-focus blur in screen pixels for a specimen dzUm away from the focal plane. */
export function blurPx(dzUm: number, na: number): number {
  const dof = depthOfFieldUm(na);
  const excess = Math.max(0, Math.abs(dzUm) - dof / 2);
  return Math.min(14, excess * na * 2.5);
}

export const FOCUS_MIN_UM = -40;
export const FOCUS_MAX_UM = 40;
export const clampFocus = (z: number): number =>
  !Number.isFinite(z) ? 0 : Math.min(FOCUS_MAX_UM, Math.max(FOCUS_MIN_UM, z));

export function clampStage(v: number, area: number): number {
  if (!Number.isFinite(v)) return area / 2;
  return Math.min(area, Math.max(0, v));
}
