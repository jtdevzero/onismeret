import { blurPx, depthOfFieldUm, resolutionLimitM, type Objective, type ViewMode } from '../core/optics';
import type { SlideDef, Specimen } from './slides';

export interface ViewState {
  size: number; // canvas side in px
  centerX: number;
  centerY: number;
  focusZ: number;
  objective: Objective;
  fov: number; // metres across the field
  mode: ViewMode;
  contrast: number; // 0..1
}

const BG: Record<ViewMode, string> = {
  brightfield: '#f2efe4',
  darkfield: '#04060b',
  phase: '#8c8c88',
  fluorescence: '#020309',
};

function shape(ctx: CanvasRenderingContext2D, s: Specimen, px: number) {
  const r = px / 2;
  ctx.beginPath();
  switch (s.kind) {
    case 'ciliate':
      ctx.ellipse(0, 0, r, r * 0.38, 0, 0, Math.PI * 2);
      break;
    case 'euglena':
      ctx.ellipse(0, 0, r, r * 0.28, 0, 0, Math.PI * 2);
      break;
    case 'diatom':
      ctx.moveTo(-r, 0);
      ctx.quadraticCurveTo(0, -r * 0.45, r, 0);
      ctx.quadraticCurveTo(0, r * 0.45, -r, 0);
      break;
    case 'rod':
      ctx.roundRect(-r, -r * 0.28, px, r * 0.56, r * 0.28);
      break;
    default:
      ctx.arc(0, 0, r, 0, Math.PI * 2);
  }
}

function fillFor(mode: ViewMode, s: Specimen, stain: boolean, contrast: number): { fill: string; stroke: string } {
  const a = 0.25 + 0.6 * contrast;
  switch (mode) {
    case 'brightfield':
      if (s.kind === 'rbc') return { fill: `rgba(200,70,80,${a})`, stroke: `rgba(150,40,50,${a})` };
      return stain
        ? { fill: `rgba(110,60,150,${a})`, stroke: `rgba(70,30,110,${a})` }
        : { fill: `rgba(70,120,90,${a * 0.7})`, stroke: `rgba(40,80,60,${a})` };
    case 'darkfield':
      return { fill: `rgba(210,230,255,${0.12 + 0.2 * contrast})`, stroke: `rgba(235,245,255,${0.5 + 0.5 * contrast})` };
    case 'phase':
      return { fill: `rgba(50,50,50,${0.25 + 0.4 * contrast})`, stroke: `rgba(250,250,250,${0.4 + 0.5 * contrast})` };
    case 'fluorescence':
      return { fill: s.color + 'cc', stroke: s.color };
  }
}

function details(ctx: CanvasRenderingContext2D, s: Specimen, px: number, stroke: string) {
  ctx.strokeStyle = stroke;
  ctx.lineWidth = Math.max(0.6, px / 40);
  const r = px / 2;
  if (px < 14) return;
  if (s.kind === 'rbc') {
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.45, 0, Math.PI * 2);
    ctx.stroke();
  } else if (s.kind === 'diatom') {
    for (let i = -4; i <= 4; i++) {
      ctx.beginPath();
      ctx.moveTo((i / 5) * r, -r * 0.2 * (1 - Math.abs(i) / 5));
      ctx.lineTo((i / 5) * r, r * 0.2 * (1 - Math.abs(i) / 5));
      ctx.stroke();
    }
  } else if (s.kind === 'ciliate') {
    ctx.beginPath();
    ctx.arc(-r * 0.15, 0, r * 0.18, 0, Math.PI * 2);
    ctx.stroke();
  } else if (s.kind === 'pollen') {
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      ctx.lineTo(Math.cos(a) * r * 1.18, Math.sin(a) * r * 1.18);
      ctx.stroke();
    }
  } else if (s.kind === 'yeast') {
    ctx.beginPath();
    ctx.arc(r * 0.8, -r * 0.5, r * 0.4, 0, Math.PI * 2);
    ctx.stroke();
  } else if (s.kind === 'volvox') {
    for (let i = 0; i < 40; i++) {
      const a = i * 2.399;
      const rr = r * 0.85 * Math.sqrt((i + 1) / 40);
      ctx.beginPath();
      ctx.arc(Math.cos(a) * rr, Math.sin(a) * rr, Math.max(1, r * 0.04), 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}

const supportsFilter = (ctx: CanvasRenderingContext2D) => 'filter' in ctx;

export function drawScope(ctx: CanvasRenderingContext2D, slide: SlideDef, specimens: Specimen[], v: ViewState): number {
  const { size, objective: o } = v;
  const pxPerM = size / v.fov;
  const resPx = resolutionLimitM(o.na) * pxPerM;
  const dof = depthOfFieldUm(o.na);
  ctx.save();
  ctx.clearRect(0, 0, size, size);
  ctx.fillStyle = BG[v.mode];
  ctx.fillRect(0, 0, size, size);
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
  ctx.clip();
  const half = v.fov / 2;
  let drawn = 0;
  for (const s of specimens) {
    if (v.mode === 'fluorescence' && !s.fluoresces) continue;
    const px = s.size * pxPerM;
    const margin = s.size;
    if (Math.abs(s.x - v.centerX) > half + margin || Math.abs(s.y - v.centerY) > half + margin) continue;
    if (px < 0.6) continue;
    const dz = s.z - v.focusZ;
    const blur = Math.max(blurPx(dz, o.na), resPx * 0.5);
    const { fill, stroke } = fillFor(v.mode, s, slide.stain, v.contrast);
    ctx.save();
    ctx.translate(size / 2 + (s.x - v.centerX) * pxPerM, size / 2 + (s.y - v.centerY) * pxPerM);
    ctx.rotate(s.angle);
    if (supportsFilter(ctx)) {
      ctx.filter = blur > 0.4 ? `blur(${blur.toFixed(1)}px)` : 'none';
    } else {
      ctx.globalAlpha = 1 / (1 + blur / 2); // fallback where canvas blur is unavailable
    }
    shape(ctx, s, Math.max(px, 1.2));
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = Math.max(0.8, px / 30);
    ctx.stroke();
    if (Math.abs(dz) <= dof / 2 + 1 && px > resPx * 2) details(ctx, s, px, stroke);
    ctx.restore();
    drawn++;
  }
  ctx.restore();
  return drawn;
}
