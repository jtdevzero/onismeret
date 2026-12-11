import slideData from '../../../../content/slides/slides.json';
import { mulberry32 } from '../core/quiz';
import type { Bilingual } from '../core/types';

export type SpecimenKind = 'ciliate' | 'euglena' | 'diatom' | 'volvox' | 'yeast' | 'rod' | 'rbc' | 'round' | 'pollen';

export interface SlideItem {
  entityId: string;
  kind: SpecimenKind;
  count: number;
  sizeMeters: number;
  fluoresces: boolean;
  color?: string;
}
export interface SlideDef {
  id: string;
  name: Bilingual;
  note: Bilingual;
  seed: number;
  areaMeters: number;
  depthUm: number;
  stain: boolean;
  items: SlideItem[];
}
export interface Specimen {
  entityId: string;
  kind: SpecimenKind;
  x: number; // metres on the slide
  y: number;
  z: number; // micrometres: height in the sample
  size: number; // metres
  angle: number;
  fluoresces: boolean;
  color: string;
}

export const slides = slideData as unknown as SlideDef[];

/** Deterministic specimen layout for a slide (same seed, same slide). */
export function buildSpecimens(slide: SlideDef): Specimen[] {
  const rnd = mulberry32(slide.seed);
  const out: Specimen[] = [];
  for (const it of slide.items) {
    for (let i = 0; i < it.count; i++) {
      out.push({
        entityId: it.entityId,
        kind: it.kind,
        x: rnd() * slide.areaMeters,
        y: rnd() * slide.areaMeters,
        z: (rnd() - 0.5) * slide.depthUm,
        size: it.sizeMeters * (0.8 + rnd() * 0.4),
        angle: rnd() * Math.PI * 2,
        fluoresces: it.fluoresces,
        color: it.color ?? '#4bd36b',
      });
    }
  }
  return out;
}

/** Focus position that puts the specimen nearest to the view centre in focus. */
export function autofocusZ(specimens: Specimen[], cx: number, cy: number, halfView: number): number | null {
  let best: Specimen | null = null;
  let bestD = Infinity;
  for (const s of specimens) {
    const d = Math.hypot(s.x - cx, s.y - cy);
    if (d <= halfView && d < bestD) {
      best = s;
      bestD = d;
    }
  }
  return best ? best.z : null;
}
