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

/** Tömör makrósor kártyákra. */
export function chips(m) {
  return `<span class="mc mc-k"><b>${num(m.kcal)}</b> kcal</span><span class="mc mc-p"><b>${num(m.p)}</b> g fehérje</span><span class="mc mc-c"><b>${num(m.c)}</b> g szénh.</span><span class="mc mc-f"><b>${num(m.f)}</b> g zsír</span>`;
}

export function legend(m) {
  const s = energySplit(m);
  return `<dl class="legend">
    <div class="lg lg-p"><dt>Fehérje</dt><dd><b>${num(m.p)} g</b><span>${num(s.p)}%</span></dd></div>
    <div class="lg lg-c"><dt>Szénhidrát</dt><dd><b>${num(m.c)} g</b><span>${num(s.c)}%</span></dd></div>
    <div class="lg lg-f"><dt>Zsír</dt><dd><b>${num(m.f)} g</b><span>${num(s.f)}%</span></dd></div>
    <div class="lg lg-r"><dt>Rost</dt><dd><b>${num(m.fiber)} g</b><span></span></dd></div></dl>`;
}

/** Vékony, osztott sáv a kalóriák megoszlásáról (kártyákra). */
export function splitBar(m) {
  const s = energySplit(m);
  return `<svg class="split" viewBox="0 0 100 3" preserveAspectRatio="none" role="img" aria-label="Energiamegoszlás: fehérje ${num(s.p)}%, szénhidrát ${num(s.c)}%, zsír ${num(s.f)}%"><rect class="arc-pf" width="${s.p.toFixed(1)}" height="3"/><rect class="arc-cf" x="${s.p.toFixed(1)}" width="${s.c.toFixed(1)}" height="3"/><rect class="arc-ff" x="${(s.p + s.c).toFixed(1)}" width="${s.f.toFixed(1)}" height="3"/></svg>`;
}
