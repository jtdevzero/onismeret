// GENERÁLT SZÉTBONTÁS (SPH-0066): az app.js nézetei; a közös állapotot a `c` (ctx) adja.
import { dayTotal, entryMacros, entryName, keyDate, lastDays, shiftDay, slotByHour, streak, weekdayOf, weightSummary } from '../../core/log.js';
import { add, zero } from '../../core/nutrition.js';
import { DAYS, SLOTS, SLOT_NAMES, dayMacros, isEmptyWeek, weekLabel, weekPlanOf } from '../../core/plan.js';
import { CATS } from '../../core/shopping.js';
import { bar, donut, legend, ring, trend, weekBars } from '../charts.js';
import { esc, icon, num } from '../dom.js';

export function viewPlan(c) {
  const { S } = c;
  const { ING, byId, cost, dayCard, ft, monthView, nPortions, scale, targets, today, ui } = c;
  const monday = c.viewMonday(), current = monday === c.thisMonday(), plan = weekPlanOf(S.plans, monday);
  const map = byId(), t = targets(), me = S.people[ui.person] || S.people[0], k = me.share;
  const days = plan.map((d) => scale(dayMacros(d, map, ING), k));
  const filled = plan.filter((d) => SLOTS.some((s) => d[s])).length;
  const avg = filled ? scale(days.reduce((a, b) => add(a, b), zero()), 1 / filled) : zero();
  const first = ui.person === 0, tg = (key) => (first ? t[key] : 0);
  const who = S.people.length > 1 ? `<div class="seg" role="group" aria-label="Kinek a bevitele">${S.people.map((p, i) => `<button data-act="person" data-i="${i}" aria-pressed="${i === ui.person}">${esc(p.name)}</button>`).join('')}</div>` : '';
  const todayIndex = current ? weekdayOf(today()) : -1;
  const weekCost = plan.reduce((sum, d) => sum + SLOTS.reduce((x, sl) => x + (d[sl] && map[d[sl]] ? cost(map[d[sl]]) : 0), 0), 0) * nPortions();
  const view = ['day', 'week', 'month'].includes(ui.planView) ? ui.planView : 'week';
  if (ui.planDay == null) ui.planDay = weekdayOf(today());
  const previous = weekPlanOf(S.plans, shiftDay(monday, -7));
  const body = view === 'month' ? monthView(map, days)
    : view === 'day' ? `<div class="daynav"><button class="btn" data-act="planday" data-v="-1" aria-label="Előző nap">${icon('balra')}</button><b>${DAYS[ui.planDay]}${ui.planDay === todayIndex ? ' · ma' : ''}</b><button class="btn" data-act="planday" data-v="1" aria-label="Következő nap">${icon('jobbra')}</button></div>
      <div class="day-solo">${dayCard(ui.planDay, plan[ui.planDay], map, days, tg, todayIndex, { expanded: true })}<section class="panel"><h2>Napi összesítő</h2><div class="macro">${donut(days[ui.planDay], 120)}${legend(days[ui.planDay])}</div></section></div>`
    : `<div class="week" data-view="week">${plan.map((d, di) => dayCard(di, d, map, days, tg, todayIndex)).join('')}</div>`;
  return `<header class="head"><div><p class="kicker">${S.people.length} fő · ${num(nPortions(), 2)} adag étkezésenként</p><h1>Heti terv</h1></div>
      <div class="acts plan-actions"><button class="btn btn-primary" data-act="auto">${icon('ai', 'ic-sm')} Töltsd ki a hetet</button>
        <details class="plan-options"><summary class="btn">Műveletek</summary><div class="plan-options-actions"><button class="btn" data-act="reroll">Új hét tervezése</button><button class="btn" data-act="planshare">Terv megosztása</button><button class="btn" data-act="plancopy">Terv másolása</button><button class="btn" data-act="print">Terv nyomtatása</button><button class="btn" data-act="copyprev">Előző hét másolása ide</button><button class="btn" data-act="copynext">Másolás a következő hétre</button><button class="btn btn-quiet" data-act="clear">Hét ürítése</button><button class="btn btn-quiet" data-act="tolist">Bevásárlólista</button></div></details></div></header>
    <p id="offline-ready" class="muted" role="status"></p>
    <div class="plan-bar"><div class="seg" role="tablist" aria-label="Nézet">${[['day', 'Nap'], ['week', 'Hét'], ['month', 'Naptár']].map(([v, l]) => `<button role="tab" data-act="set" data-k="planView" data-v="${v}" aria-selected="${v === view}">${l}</button>`).join('')}</div>${who}</div>
    ${view === 'month' ? '' : `<div class="weeknav"><button class="btn" id="week-prev" data-act="planweek" data-v="-1" aria-label="Előző hét">${icon('balra')}</button><b class="week-label">${weekLabel(monday)}${current ? ' · ez a hét' : ''}</b><button class="btn" id="week-next" data-act="planweek" data-v="1" aria-label="Következő hét">${icon('jobbra')}</button>${current ? '' : '<button class="btn" id="week-today" data-act="planweek" data-v="0">Ez a hét</button>'}</div>`}
    ${view !== 'month' && isEmptyWeek(plan) && !isEmptyWeek(previous) ? '<div class="acts"><button class="btn" id="week-copyprev" data-act="copyprev">Előző hét másolása</button></div>' : ''}
    ${filled ? `<section class="plan-summary" aria-label="Heti összesítés"><dl class="kpis"><div class="kpi"><dt>Napi átlag</dt><dd>${num(avg.kcal)}<small> kcal</small></dd><small>${filled} megtervezett nap</small></div><div class="kpi"><dt>Fehérje / nap</dt><dd>${num(avg.p)}<small> g</small></dd><small>cél: ${tg('p') ? `${num(tg('p'))} g` : '–'}</small></div><div class="kpi"><dt>Heti költség</dt><dd>≈ ${ft(weekCost)}</dd><small>becsült, ${num(nPortions(), 2)} adaggal</small></div></dl></section>` : ''}
    ${view === 'week' && !filled ? '<p class="muted plan-hint">Még üres a hét. Koppints egy étkezésre, és válassz receptet, vagy töltsd ki az egész hetet a fenti gombbal.</p>' : ''}
    ${body}`;
}

export function viewLogShortcuts(c, key, recipes) {
  const { ING, logShortcuts } = c;
  const { breakfast, frequent } = logShortcuts(key, recipes);
  if (!breakfast.length && !frequent.length) return '';
  return `<section class="panel log-shortcuts" aria-labelledby="log-shortcuts-title"><h2 id="log-shortcuts-title">Gyors naplózás</h2>
    ${breakfast.length ? `<div class="log-repeat"><div><h3>Előző napi reggeli</h3><p class="muted">${esc(breakfast.map((entry) => entryName(entry, recipes, ING)).join(', '))} · ${num(dayTotal(breakfast, recipes, ING).kcal)} kcal</p></div><button id="log-repeat-breakfast" class="btn btn-primary" data-act="logrepeat" data-k="breakfast" data-date="${key}">Reggeli ismétlése</button></div>` : ''}
    ${frequent.length ? `<div class="log-frequent"><h3>Gyakran naplózott</h3><ul>${frequent.map(({ entry }, index) => {
      const amount = entry.t === 'r' ? `${num(entry.n, 2)} adag · ` : entry.t === 'i' ? `${num(entry.g)} g · ` : '';
      return `<li><button class="btn" id="log-frequent-${index}" data-act="logrepeat" data-k="${index}" data-date="${key}"><strong>${esc(entryName(entry, recipes, ING))}</strong><small>${SLOT_NAMES[entry.s]} · ${amount}${num(entryMacros(entry, recipes, ING).kcal)} kcal</small></button></li>`;
    }).join('')}</ul></div>` : ''}</section>`;
}

export function viewLog(c) {
  const { S, INGS } = c;
  const { ING, byId, mac, main, pickable, scale, slot, slotName, targets, thumb, today, ui } = c;
  const key = ui.logDate || today(), map = byId(), t = targets(), me = S.people[0];
  const entries = S.log[key] || [], tot = dayTotal(entries, map, ING), left = Math.round(t.kcal - tot.kcal);
  const date = keyDate(key), plan = c.dayPlan(key), isToday = key === today();
  const label = `${DAYS[weekdayOf(key)]}, ${date.toLocaleDateString('hu-HU', { month: 'long', day: 'numeric' })}`;
  const planned = SLOTS.filter((s) => plan[s] && map[plan[s]]).map((s) => { const r = map[plan[s]], m = scale(mac(r), me.share), done = entries.some((e) => e.t === 'r' && e.id === r.id && e.s === s);
    return `<li>${thumb(r, 'slot-ph')}<span class="slot-t"><span class="slot-l">${slotName(s)}</span><span class="slot-n">${esc(r.name)}</span><span class="slot-m">${num(m.kcal)} kcal · ${num(m.p)} g fehérje</span></span>${done ? '<span class="have">✓ Naplózva</span>' : `<button class="btn" data-act="logplan" data-s="${s}">Megettem</button>`}</li>`; }).join('');
  const mealSel = `<label class="field"><span>Étkezés</span><select name="s">${SLOTS.map((s) => `<option value="${s}"${s === slotByHour(new Date().getHours()) ? ' selected' : ''}>${SLOT_NAMES[s]}</option>`).join('')}</select></label>`;
  const forms = {
    r: `<form class="addrow" data-form="logrec"><label class="field grow"><span>Recept</span><select name="id">${pickable().sort((a, b) => a.name.localeCompare(b.name, 'hu')).map((r) => `<option value="${esc(r.id)}">${esc(r.name)} (${num(mac(r).kcal)} kcal)</option>`).join('')}</select></label><label class="field"><span>Adag</span><input name="n" type="number" min="0.25" max="10" step="0.25" value="${me.share}" inputmode="decimal" required></label>${mealSel}<button class="btn btn-primary">Naplózom</button></form>`,
    i: `<form class="addrow" data-form="loging"><label class="field grow"><span>Alapanyag</span><select name="id">${Object.keys(CATS).filter((c) => c !== 'fuszer').map((c) => `<optgroup label="${CATS[c]}">${INGS.filter((i) => i.cat === c).map((i) => `<option value="${i.id}">${i.emoji} ${esc(i.name)} (${num(i.kcal)} kcal / 100 g)</option>`).join('')}</optgroup>`).join('')}</select></label><label class="field"><span>Gramm</span><input name="g" type="number" min="1" max="5000" value="100" inputmode="numeric" required></label>${mealSel}<button class="btn btn-primary">Naplózom</button></form>`,
    q: `<form class="addrow" data-form="logquick"><label class="field grow"><span>Mit ettél?</span><input name="name" maxlength="40" placeholder="például éttermi ebéd" required></label><label class="field num"><span>Kalória</span><input name="kcal" type="number" min="0" max="5000" inputmode="numeric" required></label><label class="field num"><span>Fehérje (g)</span><input name="p" type="number" min="0" max="500" inputmode="numeric"></label><label class="field num"><span>Szénh. (g)</span><input name="c" type="number" min="0" max="500" inputmode="numeric"></label><label class="field num"><span>Zsír (g)</span><input name="f" type="number" min="0" max="500" inputmode="numeric"></label>${mealSel}<button class="btn btn-primary">Naplózom</button></form>`,
  };
  const groups = SLOTS.map((s) => { const own = entries.map((e, i) => ({ e, i })).filter((x) => x.e.s === s); if (!own.length) return '';
    return `<section class="lgroup"><h3>${slotName(s)}<span class="sub">${num(dayTotal(own.map((x) => x.e), map, ING).kcal)} kcal</span></h3><ul class="shop">${own.map(({ e, i }) => { const m = entryMacros(e, map, ING), name = entryName(e, map, ING);
      return `<li><span class="li-n">${e.t === 'r' && map[e.id] ? `<a href="#/recept/${esc(e.id)}">${esc(name)}</a>` : esc(name)}<small>${e.t === 'r' ? `${num(e.n, 2)} adag` : e.t === 'i' ? `${num(e.g)} g` : 'kézzel beírva'} · ${num(m.p)} g fehérje · ${num(m.c)} g szénh. · ${num(m.f)} g zsír</small></span><span class="li-a"><b>${num(m.kcal)} kcal</b></span><button class="icon-btn" data-act="logdel" data-i="${i}" aria-label="${esc(name)} törlése a naplóból">${icon('x')}</button></li>`; }).join('')}</ul></section>`; }).join('');
  const days = lastDays(S.log, key, 7, map, ING), logged = days.filter((d) => d.n), w = S.water[key] || 0, st = streak(S.log, key);
  return `<header class="head"><div><p class="kicker">Táplálkozás</p><h1>${isToday ? 'Mai napló' : esc(label)}</h1>
      <p class="lead">${entries.length ? (left >= 0 ? `Még ${num(left)} kalória fér a napba.` : `${num(-left)} kalóriával a napi cél fölött jársz.`) : 'Egy koppintással naplózhatod, amit a tervből megettél, vagy beírhatsz bármi mást.'}</p></div>
      <div class="daynav logdate"><button class="btn" data-act="logday" data-v="-1" aria-label="Előző nap">←</button><span class="datel">${isToday ? 'Ma' : esc(label)}</span><button class="btn" data-act="logday" data-v="1" aria-label="Következő nap"${isToday ? ' disabled' : ''}>→</button>${isToday ? '' : '<button class="btn btn-primary" data-act="logday" data-v="0">Ma</button>'}</div></header>
    <section class="nd" aria-label="Napi összesítő">
      <div class="nd-main widget"><div class="nd-ring">${ring(tot.kcal, t.kcal, { size: 148, kind: 'k', label: 'Napi energia', unit: 'kcal' })}<div><h2>${esc(me.name)} napja</h2><p class="muted num">Cél: ${num(t.kcal)} kcal${st > 1 ? ` · ${st} napja vezeted` : ''}</p><p class="nd-left"><b class="num">${num(Math.abs(left))}</b> kcal ${left < 0 ? 'a cél felett' : 'maradt'}</p></div></div></div>
      <div class="nd-macros widget"><h2 class="sr">Makrók</h2>${[['Fehérje', tot.p, t.p, 'p', 'max'], ['Szénhidrát', tot.c, t.c, 'c', 'max'], ['Zsír', tot.f, t.f, 'f', 'max']].map(([l, v, g, k]) => `<div class="nd-m">${ring(v, g, { size: 64, kind: k, label: l, unit: 'g' })}<div><b>${l}</b><small class="num">${num(v)} / ${num(g)} g</small></div></div>`).join('')}</div>
      <div class="nd-water widget"><h2>Folyadék</h2><div class="nd-m">${ring(w * 250, 2000, { size: 64, kind: 'w', label: 'Folyadék', unit: 'ml' })}<div><b class="num">${num(w * 0.25, 2)} l</b><small>${w} pohár · cél 2 l</small></div></div><div class="stepper" role="group" aria-label="Megivott pohár víz"><button data-act="water" data-v="-1" aria-label="Egy pohárral kevesebb">−</button><output>${w} / 8</output><button data-act="water" data-v="1" aria-label="Egy pohárral több">+</button></div></div>
    </section>
    ${viewLogShortcuts(c, key, map)}
    ${planned ? `<section class="panel"><h2>A terv erre a napra</h2><ul class="cooklist planlog">${planned}</ul></section>` : ''}
    <section class="panel"><div class="panel-h"><h2>Új bejegyzés</h2><div class="seg" role="group" aria-label="Bejegyzés típusa">${[['r', 'Recept'], ['i', 'Alapanyag'], ['q', 'Gyors bevitel']].map(([v, l]) => `<button data-act="set" data-k="logTab" data-v="${v}" aria-pressed="${ui.logTab === v}">${l}</button>`).join('')}</div></div>${forms[ui.logTab] || forms.r}</section>
    ${groups ? `<div class="lgroups" id="log-entries" tabindex="-1">${groups}</div>` : '<p class="empty">Erre a napra még nincs bejegyzés.</p>'}
    ${(() => { const ws = weightSummary(S.weights); return `<section class="panel" aria-labelledby="w-t"><h2 id="w-t">Testsúly</h2>
      <form class="addrow" data-form="weightadd"><label class="field grow"><span>Mai súly (kg)</span><input name="kg" type="number" inputmode="decimal" min="20" max="400" step="0.1" required value="${S.weights[key] ?? ''}"></label><button class="btn btn-primary">Rögzítés</button></form>
      ${ws ? `<ul class="wlist">${ws.rows.slice(-7).reverse().map(([d, v]) => `<li><span>${esc(d)}</span><b class="num">${num(v, 1)} kg</b></li>`).join('')}</ul><p class="muted">Utolsó: <b>${num(ws.last, 1)} kg</b> · 7 bejegyzés átlaga: <b>${num(ws.avg7, 1)} kg</b> · változás a látható időszakban: <b>${ws.delta > 0 ? '+' : ''}${num(ws.delta, 1)} kg</b>. Egy-egy mérés ingadozhat, a trendet érdemes nézni.</p>` : '<p class="muted">Még nincs rögzített mérés.</p>'}</section>`; })()}
    <section class="panel"><h2>Heti trend</h2>${trend(days.map((d) => ({ label: DAYS[weekdayOf(d.key)].slice(0, 2), v: d.kcal })), t.kcal, { unit: 'kcal' })}
      <p class="muted">${logged.length ? `Átlag a naplózott napokon: <b>${num(logged.reduce((a, d) => a + d.kcal, 0) / logged.length)} kcal</b> és <b>${num(logged.reduce((a, d) => a + d.p, 0) / logged.length)} g fehérje</b>. A szaggatott vonal a napi célod.` : 'Itt látod majd a heti alakulást.'}</p>
      <details class="past"><summary>Korábbi időszakok</summary>${weekBars(days.map((d) => ({ label: DAYS[weekdayOf(d.key)].slice(0, 2), kcal: d.kcal, on: d.key === key })), t.kcal)}<div class="acts">${[7, 14, 30].map((n) => `<a class="btn btn-sm" href="#/naplo/${shiftDay(key, -n)}">${n} nappal korábbi</a>`).join('')}</div></details></section>`;
}
