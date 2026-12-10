// Konyhai vezérlőpult: moduláris bento rács valós készlet-, terv- és időzítő-adatokkal.
import { esc, num, icon } from '../dom.js';
import { recipeUrl, media } from '../cards.js';
import { pantryMatch } from '../../core/filters.js';
import { SLOTS, SLOT_NAMES } from '../../core/plan.js';
import { shoppingList, splitList } from '../../core/shopping.js';
import { fmtAmount } from '../../core/nutrition.js';
import { keyDate, slotByHour } from '../../core/log.js';

const daysTo = (key, today) => Math.round((keyDate(key) - keyDate(today)) / 864e5);

export function timerRows(c) {
  const list = c.timers.list();
  return list.length ? `<ul class="kd-timers">${list.map(([id, t]) => `<li><span>${esc(t.name)}</span><strong class="num" data-kt-time="${id}" role="timer"></strong><button class="icon-btn" data-kt-remove="${id}" aria-label="${esc(t.name)} törlése">${icon('x', 'ic-sm')}</button></li>`).join('')}</ul>` : '<p class="muted">Nincs futó időzítő.</p>';
}

export function viewKitchen(c) {
  const map = c.byId(), today = c.today(), day = c.S.plan[c.weekday()], stock = c.pantry();
  const hour = new Date().getHours(), current = SLOTS.indexOf(slotByHour(hour));
  const nextKey = [...SLOTS.slice(current), ...SLOTS.slice(0, current)].find((s) => day[s] && map[day[s]]);
  const next = nextKey && map[day[nextKey]], draft = c.S.cookDraft && map[c.S.cookDraft.id];
  const buy = splitList(shoppingList(c.weekPlan(), map, c.ING, c.nPortions(), stock, c.S.pantryDetails, today)).buy;
  const expiring = c.S.pantry.map((id) => ({ id, d: c.S.pantryDetails[id]?.expiry })).filter((x) => x.d).map((x) => ({ ...x, left: daysTo(x.d, today) })).filter((x) => x.left <= 5).sort((a, b) => a.left - b.left);
  const weekly = c.weekPlan().reduce((sum, d) => sum + SLOTS.reduce((x, s) => x + (d[s] && map[d[s]] ? c.cost(map[d[s]]) : 0), 0), 0) * c.nPortions();
  const leftovers = stock.size ? c.okRecipes().map((r) => ({ r, m: pantryMatch(r, stock, c.ING) })).filter((x) => x.m.have.length >= 2).sort((a, b) => a.m.missing.length - b.m.missing.length || b.m.have.length - a.m.have.length).slice(0, 3) : [];
  return `<header class="head"><div><p class="kicker">Mai főzés</p><h1>Konyha</h1></div><div class="acts"><a class="btn btn-sm" href="#/kamra">${icon('kamra', 'ic-sm')} Kamra és hűtő</a><a class="btn btn-sm" href="#/idozitok">${icon('idozito', 'ic-sm')} Időzítők</a><a class="btn btn-sm" href="#/tanyer">${icon('tanyer', 'ic-sm')} Saját tányér</a></div></header>
  <div class="bento">
    <section class="widget bento-wide kd-now" aria-labelledby="kd-now-t"><div class="widget-h"><h2 id="kd-now-t">${draft ? 'Aktív főzés' : 'Következő étkezés'}</h2>${nextKey && !draft ? `<span class="tag">${SLOT_NAMES[nextKey]}</span>` : ''}</div>
      ${draft ? `<div class="kd-meal"><span class="kd-thumb">${media(draft, { w: 240, h: 240 })}</span><div><h3>${esc(draft.name)}</h3><p class="muted num">${c.S.cookDraft.index + 1}. lépés / ${draft.steps.length}</p></div></div><button class="btn btn-accent" data-act="cook" data-id="${esc(draft.id)}">${icon('lejatsz')} Főzés folytatása</button>`
      : next ? `<div class="kd-meal"><span class="kd-thumb">${media(next, { w: 240, h: 240 })}</span><div><h3><a href="${recipeUrl(next.id)}">${esc(next.name)}</a></h3><p class="muted num">${next.time ? `${next.time} perc · ` : ''}${num(c.mac(next).kcal)} kcal</p></div></div>${next.steps.length ? `<button class="btn btn-accent" data-act="cook" data-id="${esc(next.id)}">${icon('lejatsz')} Főzés indítása</button>` : ''}`
      : `<p class="muted">A mai terv üres.</p><a class="btn" href="#/terv">Mai étkezés tervezése</a>`}</section>
    <section class="widget" aria-labelledby="kd-timers-t"><div class="widget-h"><h2 id="kd-timers-t">Futó időzítők</h2></div><div id="kd-timers">${timerRows(c)}</div><div class="acts">${[5, 10, 15].map((m) => `<button class="btn btn-sm" data-act="quicktimer" data-min="${m}">${icon('idozito', 'ic-sm')} ${m} perc</button>`).join('')}</div></section>
    <section class="widget" aria-labelledby="kd-stock-t"><div class="widget-h"><h2 id="kd-stock-t">Hűtőkészlet</h2><a class="sec-more" href="#/kamra">Kezelés ${icon('jobbra', 'ic-sm')}</a></div><p class="kd-big num">${stock.size}<small> alapanyag</small></p>
      ${expiring.length ? `<ul class="kd-list">${expiring.slice(0, 4).map((x) => `<li><span>${esc(c.ING[x.id].name)}</span><span class="tag ${x.left < 0 ? 'tag-err' : 'tag-warn'}">${x.left < 0 ? 'lejárt' : x.left === 0 ? 'ma jár le' : `${x.left} nap`}</span></li>`).join('')}</ul>` : '<p class="muted">Nincs lejáró tétel a megadott dátumok alapján.</p>'}</section>
    <section class="widget" aria-labelledby="kd-shop-t"><div class="widget-h"><h2 id="kd-shop-t">Bevásárlás</h2><a class="sec-more" href="#/lista">Lista ${icon('jobbra', 'ic-sm')}</a></div><p class="kd-big num">${buy.length}<small> beszerzendő tétel</small></p>${buy.length ? `<ul class="kd-list">${buy.slice(0, 4).map((i) => `<li><span>${esc(i.name)}</span><b class="num">${esc(fmtAmount(i.grams, c.ING[i.id]))}</b></li>`).join('')}</ul>` : (c.weekPlan().some((d) => Object.values(d).some(Boolean)) ? '<p class="muted">A heti tervhez minden megvan.</p>' : '<p class="muted">Még nincs heti terved.</p><a class="btn btn-sm btn-primary" href="#/terv">Töltsd ki a hetet</a>')}</section>
    <section class="widget" aria-labelledby="kd-cost-t"><div class="widget-h"><h2 id="kd-cost-t">Heti költség</h2><a class="sec-more" href="#/budgetchef">Költségkeret ${icon('jobbra', 'ic-sm')}</a></div><p class="kd-big num">${weekly ? `≈ ${c.ft(weekly)}` : '–'}</p><p class="muted">A heti tervből és a listára tett receptekből, ${num(c.nPortions(), 2)} adaggal. Becsült alapanyagár.</p></section>
    <section class="widget bento-wide" aria-labelledby="kd-left-t"><div class="widget-h"><h2 id="kd-left-t">Ajánlott maradékfelhasználás</h2><a class="sec-more" href="#/leftover">Mind ${icon('jobbra', 'ic-sm')}</a></div>
      ${leftovers.length ? `<ul class="ai-list">${leftovers.map(({ r, m }) => `<li class="ai-recipe"><a href="${recipeUrl(r.id)}"><span class="ai-thumb">${media(r, { w: 160, h: 160 })}</span><span><b>${esc(r.name)}</b><small>${m.have.length} alapanyag megvan${m.missing.length ? ` · ${m.missing.length} hiányzik` : ''}</small></span></a></li>`).join('')}</ul>` : '<p class="muted">Jelölj be alapanyagokat a Kamrában, és receptet ajánlunk hozzájuk.</p>'}</section>
  </div>`;
}
