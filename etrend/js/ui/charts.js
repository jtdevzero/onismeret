// Infografikus elemek SVG-ben (beágyazott stílus nélkül, a szigorú CSP miatt).
import { energySplit } from '../core/nutrition.js';
import { esc, num } from './dom.js';

/** Fánkdiagram a kalóriák megoszlásáról: fehérje, szénhidrát, zsír. */
export function donut(m, size = 132) {
  const s = energySplit(m), r = 42, c = 2 * Math.PI * r;
  let off = 0;
  const arcs = [['p', s.p], ['c', s.c], ['f', s.f]].map(([k, pct]) => {
    const len = (pct / 100) * c;
    const a = `<circle class="arc arc-${k}" cx="50" cy="50" r="${r}" stroke-dasharray="${len.toFixed(2)} ${(c - len).toFixed(2)}" stroke-dashoffset="${(-off).toFixed(2)}"/>`;
    off += len;
    return a;
  }).join('');
  return `<svg class="donut" width="${size}" height="${size}" viewBox="0 0 100 100" role="img" aria-label="Energiamegoszlás: fehérje ${num(s.p)}%, szénhidrát ${num(s.c)}%, zsír ${num(s.f)}%">
    <circle class="arc-bg" cx="50" cy="50" r="${r}"/><g transform="rotate(-90 50 50)">${arcs}</g>
    <text x="50" y="49" class="donut-n">${num(m.kcal)}</text><text x="50" y="62" class="donut-u">kcal</text></svg>`;
}

/** Vízszintes sáv: érték a célhoz mérve. A „max” típusnál a túllépés pirosra vált. */
export function bar(label, value, target, kind, unit = 'g', mode = 'min') {
  const pct = target ? Math.min(100, (value / target) * 100) : 0;
  const over = mode === 'max' && value > target * 1.001;
  const state = over ? ' is-over' : '';
  const tgt = target ? `<span class="bar-t">/ ${num(target)} ${unit}</span>` : '';
  return `<div class="bar bar-${kind}${state}"><div class="bar-h"><span>${esc(label)}</span><span><b>${num(value)}</b> ${target ? '' : unit}${tgt}</span></div>
    <svg viewBox="0 0 100 4" preserveAspectRatio="none" aria-hidden="true"><rect class="bar-bg" width="100" height="4" rx="2"/><rect class="bar-fg" width="${pct.toFixed(1)}" height="4" rx="2"/></svg></div>`;
}

export function legend(m) {
  const s = energySplit(m);
  return `<dl class="legend">
    <div class="lg lg-p"><dt>Fehérje</dt><dd><b>${num(m.p)} g</b><span>${num(s.p)}%</span></dd></div>
    <div class="lg lg-c"><dt>Szénhidrát</dt><dd><b>${num(m.c)} g</b><span>${num(s.c)}%</span></dd></div>
    <div class="lg lg-f"><dt>Zsír</dt><dd><b>${num(m.f)} g</b><span>${num(s.f)}%</span></dd></div>
    <div class="lg lg-r"><dt>Rost</dt><dd><b>${num(m.fiber)} g</b><span></span></dd></div></dl>`;
}

/** Napi kalóriák oszlopdiagramja célvonallal. days: [{label, kcal, on}] */
export function weekBars(days, target) {
  const max = Math.max(target * 1.25, ...days.map((d) => d.kcal), 1), w = 300, h = 120, bw = 26, gap = (w - days.length * bw) / days.length;
  const y = (v) => h - (v / max) * h;
  const bars = days.map((d, i) => { const x = gap / 2 + i * (bw + gap), over = d.kcal > target * 1.05;
    return `<rect class="wb${over ? ' wb-over' : ''}${d.on ? ' wb-on' : ''}" x="${x.toFixed(1)}" y="${y(d.kcal).toFixed(1)}" width="${bw}" height="${(h - y(d.kcal)).toFixed(1)}" rx="5"/>${d.kcal ? `<text class="wb-v" x="${(x + bw / 2).toFixed(1)}" y="${(y(d.kcal) - 4).toFixed(1)}">${num(d.kcal)}</text>` : ''}<text class="wb-l${d.on ? ' wb-lon' : ''}" x="${(x + bw / 2).toFixed(1)}" y="${h + 14}">${esc(d.label)}</text>`; }).join('');
  return `<svg class="weekbars" viewBox="0 -14 ${w} ${h + 32}" role="img" aria-label="Napi kalóriabevitel az utolsó ${days.length} napban: ${days.map((d) => `${d.label} ${num(d.kcal)}`).join(', ')} kcal. Cél: ${num(target)} kcal.">
    <line class="wb-t" x1="0" x2="${w}" y1="${y(target).toFixed(1)}" y2="${y(target).toFixed(1)}"/>${bars}</svg>`;
}

/** Tápanyaggyűrű: érték a célhoz mérve (pathLength=100, így nincs kerületszámolás). kind: k, p, c, f, w. */
export function ring(value, target, { size = 72, kind = 'k', label = '', unit = '', center = true } = {}) {
  const pct = target ? Math.min(100, (value / target) * 100) : 0, over = kind === 'k' || kind === 'c' ? value > target * 1.001 : false;
  const r = 42;
  return `<svg class="donut ring" width="${size}" height="${size}" viewBox="0 0 100 100" role="img" aria-label="${esc(label)}: ${num(value)} / ${num(target)} ${esc(unit)}">
    <circle class="arc-bg" cx="50" cy="50" r="${r}"/><circle class="arc arc-${over ? 'over' : kind}" cx="50" cy="50" r="${r}" pathLength="100" stroke-dasharray="${pct.toFixed(1)} 100" transform="rotate(-90 50 50)" stroke-linecap="round"/>
    ${center ? `<text x="50" y="${unit ? 53 : 58}" class="donut-n">${num(value)}</text>${unit ? `<text x="50" y="68" class="donut-u">${esc(unit)}</text>` : ''}` : ''}</svg>`;
}

/** Trendvonal (napi értékek) célvonallal. points: [{label, v}] */
export function trend(points, target, { unit = '' } = {}) {
  const w = 320, h = 110, pad = 14, max = Math.max(target * 1.2, ...points.map((p) => p.v), 1);
  const x = (i) => pad + (points.length > 1 ? (i * (w - pad * 2)) / (points.length - 1) : (w - pad * 2) / 2), y = (v) => h - 18 - (v / max) * (h - 34);
  const pts = points.map((p, i) => [x(i), y(p.v)]);
  const line = pts.map(([px, py], i) => `${i ? 'L' : 'M'}${px.toFixed(1)} ${py.toFixed(1)}`).join('');
  const area = `${line}L${pts[pts.length - 1][0].toFixed(1)} ${h - 18}L${pts[0][0].toFixed(1)} ${h - 18}Z`;
  return `<svg class="trend" viewBox="0 0 ${w} ${h}" role="img" aria-label="Alakulás ${points.length} napon át: ${points.map((p) => `${esc(p.label)} ${num(p.v)}`).join(', ')} ${esc(unit)}. Cél: ${num(target)} ${esc(unit)}.">
    <line class="trend-goal" x1="${pad}" x2="${w - pad}" y1="${y(target).toFixed(1)}" y2="${y(target).toFixed(1)}"/><path class="trend-area" d="${area}"/><path class="trend-line" d="${line}"/>
    ${pts.map(([px, py], i) => `<circle class="trend-dot" cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="${points[i].v ? 3.5 : 0}"/><text class="trend-txt" x="${px.toFixed(1)}" y="${h - 4}" text-anchor="middle">${esc(points[i].label)}</text>`).join('')}</svg>`;
}
