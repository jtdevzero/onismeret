// Elemzések (Insight Studio): kizárólag a saját, helyi adatokból számolt, determinisztikus mutatók. Nincs kitalált AI-meglátás; ahol kevés az adat, ezt kimondjuk.
import { esc, num, icon } from '../dom.js';
import { keyDate, weeklySummary, weightSummary } from '../../core/log.js';
import { SLOTS } from '../../core/plan.js';
import { bar } from '../charts.js';

const daysTo = (key, today) => Math.round((keyDate(key) - keyDate(today)) / 864e5);

export function viewInsights(c) {
  const { S } = c, today = c.today(), t = c.targets(), map = c.byId();
  const w = weeklySummary(S.log, today, map, c.ING, t.kcal), ws = weightSummary(S.weights);
  const planned = c.weekPlan().reduce((n, d) => n + SLOTS.filter((s) => d[s] && map[d[s]]).length, 0);
  const weekly = c.weekPlan().reduce((sum, d) => sum + SLOTS.reduce((x, s) => x + (d[s] && map[d[s]] ? c.cost(map[d[s]]) : 0), 0), 0) * c.nPortions();
  const expiring = S.pantry.map((id) => ({ id, left: S.pantryDetails[id]?.expiry ? daysTo(S.pantryDetails[id].expiry, today) : null })).filter((x) => x.left !== null && x.left <= 5).sort((a, b) => a.left - b.left);
  const lessons = S.academy.length, favs = S.favoriteRecipes.length;
  const kpi = (label, value, sub = '') => `<div class="kpi"><dt>${label}</dt><dd>${value}</dd>${sub ? `<dd class="kpi-s">${sub}</dd>` : ''}</div>`;
  return `<header class="head"><div><p class="kicker">Elemzések</p><h1>A saját számaid</h1><p class="lead">Csak az ezen az eszközön tárolt adatokból számolt mutatók. Becslések, nem orvosi vagy pénzügyi tanács.</p></div></header>
    <section class="panel" aria-labelledby="in-w"><h2 id="in-w">Elmúlt 7 nap étkezései</h2>
      ${w ? `<dl class="kpis">${kpi('Naplózott nap', `${w.days}<small> / 7</small>`)}${kpi('Átlag energia', `${num(w.kcal)}<small> kcal</small>`, `cél: ${num(t.kcal)} kcal`)}${kpi('Átlag fehérje', `${num(w.p)}<small> g</small>`)}${kpi('Célhoz közeli nap', `${w.near}<small> / ${w.days}</small>`, '±10% a célhoz képest')}</dl>
        <p class="muted">Az átlag csak a naplózott napokból számolódik; kihagyott napok nem számítanak nullának.</p>` : '<p class="muted">Legalább 3 naplózott nap kell az összegzéshez. Naplózz az étkezésekről a Táplálkozás oldalon.</p>'}</section>
    <section class="panel" aria-labelledby="in-p"><h2 id="in-p">A heti terv</h2>
      <dl class="kpis">${kpi('Betervezett étkezés', num(planned), 'a hétre')}${kpi('Becsült költség', planned ? `${num(Math.round(weekly / 10) * 10)}<small> Ft</small>` : '–', 'alapanyagár-becslés, nem bolti ár')}</dl></section>
    <section class="panel" aria-labelledby="in-k"><h2 id="in-k">Kamra és lejárat</h2>
      <p>${num(S.pantry.length)} megjelölt alapanyag, ebből <b>${expiring.length}</b> jár le 5 napon belül.</p>
      ${expiring.length ? `<ul class="ks-list">${expiring.slice(0, 8).map((x) => `<li><a href="#/kamra"><span></span><span>${esc(c.ING[x.id]?.name || x.id)}</span><b class="ks-n is-warn num">${x.left < 0 ? 'lejárt' : x.left === 0 ? 'ma' : `${x.left} nap`}</b></a></li>`).join('')}</ul>` : '<p class="muted">Nincs közelgő lejárat a megadott dátumok alapján. A dátum nélküli tételekről nincs adat.</p>'}</section>
    <section class="panel" aria-labelledby="in-b"><h2 id="in-b">Testsúly</h2>
      ${ws ? `<p>Utolsó: <b>${num(ws.last, 1)} kg</b> · 7 bejegyzés átlaga: <b>${num(ws.avg7, 1)} kg</b> · változás: <b>${ws.delta > 0 ? '+' : ''}${num(ws.delta, 1)} kg</b></p><p class="muted">Egy-egy mérés ingadozhat; a trendet érdemes nézni.</p>` : '<p class="muted">Még nincs rögzített mérés.</p>'}</section>
    <section class="panel" aria-labelledby="in-a"><h2 id="in-a">Tanulás és gyűjtemény</h2><dl class="kpis">${kpi('Kész lecke', `${lessons}<small> / 16</small>`)}${kpi('Kedvenc recept', num(favs))}</dl></section>`;
}
