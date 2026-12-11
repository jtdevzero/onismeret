// Felfedezés (kezdőlap): hero, gyorsműveletek, kompakt napi egyenleg és változatos felfedező szekciók.
import { esc, num, icon } from '../dom.js';
import { recipeCard, cuisineCard, sectionHead, media, recipeUrl, difficulty } from '../cards.js';
import { CUISINES, cuisineList } from '../../core/cuisines.js';
import { seasonalIngredients } from '../../core/offers.js';
import { ALLERGENS, DIETS } from '../../core/filters.js';
import { GOALS } from '../../core/nutrition.js';
import { pantryMatch } from '../../core/filters.js';
import { dayTotal, keyDate, weeklySummary } from '../../core/log.js';
import { SLOTS, SLOT_NAMES } from '../../core/plan.js';
import { shoppingList, splitList } from '../../core/shopping.js';
import { ring, bar } from '../charts.js';
import { EXPERIENCES } from '../experiences.js';
import { suggestCountryMenu } from '../../core/menus.js';

export const FOCUS = {
  gasztro: ['Gasztro', 'konyha', 'Ételek, konyhák és élmények'],
  fitnesz: ['Fitnesz', 'villam', 'Makrók, fehérje és napi cél'],
  haztartas: ['Háztartás', 'haz', 'Készlet, bevásárlás és költség'],
  pro: ['Profi', 'pro', 'Költség, allergén és menü'],
};

const hourSlot = (h) => (h < 10 ? 'reggeli' : h < 16 ? 'ebed' : 'vacsora');
const greeting = (h) => (h < 10 ? 'Jó reggelt' : h < 18 ? 'Szép napot' : 'Jó estét');

/** A kiemelt ajánló: a napszaknak megfelelő, fotós, a kizárásoknak megfelelő recept; kamra, szezon és kedvenc szerint rangsorolva. */
export function heroPicks(c) {
  const date = c.today(), stock = c.pantry(), seasonal = seasonalIngredients(date), slot = hourSlot(new Date().getHours());
  const photos = c.okRecipes().filter((r) => r.img);
  const pool = photos.filter((r) => r.meals.includes(slot));
  const base = pool.length >= 6 ? pool : photos;
  return base.map((r) => ({ r, s: pantryMatch(r, stock, c.ING).ratio * 2 + r.items.filter(([id]) => seasonal.has(id)).length * .5 + (c.S.favoriteRecipes.includes(r.id) ? 2 : 0) }))
    .sort((a, b) => b.s - a.s || a.r.id.localeCompare(b.r.id)).slice(0, 12).map((x) => x.r);
}

function hero(c) {
  const picks = heroPicks(c);
  if (!picks.length) return '';
  const day = Math.floor(Date.parse(c.today()) / 86400000);
  const r = picks[(day + c.ui.offerIndex) % picks.length];
  const m = c.mac(r), { missing } = pantryMatch(r, c.pantry(), c.ING);
  const slot = hourSlot(new Date().getHours()), planned = Object.values(c.S.plan[c.weekday()]).includes(r.id);
  return `<section class="hero" aria-labelledby="hero-title">
    <a class="hero-media" href="${recipeUrl(r.id)}" tabindex="-1" aria-hidden="true">${media(r, { cls: 'ph', eager: true, w: 960, h: 640 })}</a>
    <div class="hero-copy"><p class="kicker">Ma ${SLOT_NAMES[slot] === 'Ebéd' ? 'ebédre' : SLOT_NAMES[slot] === 'Reggeli' ? 'reggelire' : 'vacsorára'} · ${esc(CUISINES[r.cuisine]?.name || 'Válogatás')}</p>
      <h1 id="hero-title"><a class="offer-link" href="${recipeUrl(r.id)}">${esc(r.name)}</a></h1>
      <ul class="hero-facts">${r.time ? `<li>${icon('ido', 'ic-sm')} ${r.time} perc</li>` : ''}<li>${difficulty(r)}</li><li>${num(m.kcal)} kcal</li><li>${num(m.p)} g fehérje</li></ul>
      <p class="hero-note">${missing.length ? `${missing.length} alapanyag kerülne a bevásárlólistára.` : 'Minden hozzávaló megvan a kamrában.'}</p>
      <div class="acts">${r.steps.length ? `<button class="btn btn-accent btn-lg" data-act="cook" data-id="${esc(r.id)}">${icon('lejatsz')} Főzés indítása</button>` : `<a class="btn btn-primary btn-lg" href="${recipeUrl(r.id)}">Recept megnyitása</a>`}
        <button id="add-offer" class="btn btn-lg" data-act="addhero" data-id="${esc(r.id)}" data-s="${slot}"${planned ? ' disabled' : ''}>${planned ? 'Tervben' : 'Tervbe teszem'}</button>
        <button id="next-offer" class="btn btn-quiet btn-lg" data-act="offernext" aria-label="Másik ajánlat">${icon('ujra')} <span class="hide-sm">Másik</span></button></div></div></section>`;
}

const QUICK = [
  ['Mit főzzek ma?', 'konyha', '#/ai?q=mit-fozzek'], ['Recept-asszisztens', 'ai', '#/ai'], ['Heti terv', 'terv', '#/terv'], ['Hűtőm', 'kamra', '#/kamra'], ['Bevásárlás', 'kosar', '#/lista'],
];
const quick = () => `<nav class="quick" aria-label="Gyorsműveletek">${QUICK.map(([n, i, h]) => `<a class="quick-a" href="${h}"><span class="quick-i">${icon(i)}</span><span>${n}</span></a>`).join('')}</nav>`;


/** Konyhai státusz: valós kamra-, lista- és időzítőadatok, link a megfelelő oldalra. Nincs kitalált szám. */
export function kitchenStatus(c) {
  const map = c.byId(), today = c.today(), stock = c.pantry();
  const buy = splitList(shoppingList(c.weekPlan(), map, c.ING, c.nPortions(), stock, c.S.pantryDetails, today)).buy.length + (c.S.manualList || []).length;
  const soon = c.S.pantry.filter((id) => { const d = c.S.pantryDetails[id]?.expiry; return d && Math.round((keyDate(d) - keyDate(today)) / 864e5) <= 5; }).length;
  const timers = c.timers.list().length;
  const rows = [['Lejáró alapanyag', soon, '#/kamra', 'kamra', soon ? 'warn' : ''], ['Bevásárlólista', buy, '#/lista', 'kosar', ''], ['Kamra', stock.size, '#/kamra', 'kamra', ''], ['Aktív időzítő', timers, '#/idozitok', 'idozito', '']];
  return `<section class="widget ks" aria-labelledby="ks-t"><div class="widget-h"><h2 id="ks-t">Konyhai státusz</h2></div><ul class="ks-list">${rows.map(([n, v, h, i, k]) => `<li><a href="${h}">${icon(i, 'ic-sm')}<span>${n}</span><b class="ks-n${k ? ' is-warn' : ''} num">${num(v)}</b></a></li>`).join('')}</ul></section>`;
}

/** Kompakt napi egyenleg. A részletek a Táplálkozás oldalon vannak. */
export function balanceWidget(c, { large = false } = {}) {
  const date = c.today(), t = c.targets(), entries = c.S.log[date] || [], tot = dayTotal(entries, c.byId(), c.ING), water = c.S.water[date] || 0;
  const left = Math.round(t.kcal - tot.kcal);
  return `<section class="widget balance${large ? ' balance-lg' : ''}" aria-labelledby="bal-t"><div class="widget-h"><h2 id="bal-t">Mai egyenleg</h2><a class="sec-more" href="#/naplo">Részletek ${icon('jobbra', 'ic-sm')}</a></div>
    <div class="balance-main">${ring(tot.kcal, t.kcal, { size: large ? 104 : 84, kind: 'k', label: 'Napi energia', unit: 'kcal' })}
      <div class="balance-side"><p class="balance-left"><b class="num">${num(Math.abs(left))}</b> kcal ${left < 0 ? 'a cél felett' : 'maradt'}</p><p class="muted num">${num(t.kcal)} kcal napi cél</p>
        <button id="today-water" class="btn btn-sm" data-act="water" data-v="1" data-today="true" aria-label="${num(water * .25, 2)} l · +1 pohár – egy pohár víz hozzáadása ma"${water >= 30 ? ' disabled' : ''}>${icon('viz', 'ic-sm')} ${num(water * .25, 2)} l · +1 pohár</button></div></div>
    <div class="goal-chips" role="group" aria-label="Napi cél">${Object.entries(GOALS).map(([k, g]) => `<button class="chip" data-act="goalchip" data-v="${k}" aria-pressed="${c.S.goal === k}">${esc(g.name)}</button>`).join('')}</div>
    <div class="balance-bars">${bar('Fehérje', tot.p, t.p, 'p')}${bar('Szénhidrát', tot.c, t.c, 'c', 'g', 'max')}${bar('Zsír', tot.f, t.f, 'f')}</div></section>`;
}

const rail = (c, title, list, opts = {}) => list.length ? `<section class="sec" aria-labelledby="${opts.id}">${sectionHead(title, { ...opts, kicker: opts.kicker }).replace('<h2>', `<h2 id="${opts.id}">`)}<ul class="rail">${list.map((r) => recipeCard(c, r, { variant: opts.variant || 'rail' })).join('')}</ul></section>` : '';

function forYou(c) {
  const stock = c.pantry(), fav = new Set(c.S.favoriteRecipes), seasonal = seasonalIngredients(c.today());
  const hero = new Set(heroPicks(c).slice(0, 1).map((r) => r.id));
  return c.okRecipes().filter((r) => r.img && !hero.has(r.id)).map((r) => ({ r, s: pantryMatch(r, stock, c.ING).ratio * 2 + (fav.has(r.id) ? 3 : 0) + r.items.filter(([id]) => seasonal.has(id)).length * .4 }))
    .sort((a, b) => b.s - a.s || a.r.id.localeCompare(b.r.id)).slice(0, 10).map((x) => x.r);
}

function quickDinners(c) {
  const list = c.okRecipes().filter((r) => r.img && r.time && r.time <= 20 && r.meals.some((s) => s === 'vacsora' || s === 'ebed')).sort((a, b) => a.time - b.time || a.name.localeCompare(b.name, 'hu')).slice(0, 6);
  if (!list.length) return '';
  return `<section class="sec" aria-labelledby="sec-quick">${sectionHead('Gyors vacsorák', { href: '#/receptek', label: '20 perc alatt' }).replace('<h2>', '<h2 id="sec-quick">')}
    <ol class="ranked">${list.map((r, i) => `<li><a href="${recipeUrl(r.id)}"><span class="ranked-n num">${i + 1}</span><span class="ranked-t"><b>${esc(r.name)}</b><small>${r.time} perc · ${esc(CUISINES[r.cuisine]?.name || '')} · ${num(c.mac(r).p)} g fehérje</small></span><span class="ranked-p">${media(r, { cls: 'ph', w: 160, h: 160 })}</span></a></li>`).join('')}</ol></section>`;
}

function worldKitchens(c) {
  const list = cuisineList(c.RECIPES).filter((x) => x.country && x.cover).slice(0, 14);
  return `<section class="sec" aria-labelledby="sec-world">${sectionHead('Világkonyhák', { href: '#/receptek', label: 'Minden konyha', kicker: `${cuisineList(c.RECIPES).filter((x) => x.country).length} ország` }).replace('<h2>', '<h2 id="sec-world">')}
    <div class="rail rail-cuisines">${list.map((cu) => cuisineCard(cu, { href: `#/receptek/${cu.id}` })).join('')}</div></section>`;
}

function seasonal(c) {
  const seasonalIds = seasonalIngredients(c.today());
  const list = c.okRecipes().filter((r) => r.img && r.items.some(([id]) => seasonalIds.has(id))).slice(0, 5);
  if (list.length < 3) return '';
  const [lead, ...rest] = list, names = [...seasonalIds].slice(0, 5).map((id) => c.ING[id]?.name).filter(Boolean);
  return `<section class="sec feature" aria-labelledby="sec-season"><a class="feature-lead" href="${recipeUrl(lead.id)}" aria-label="${esc(lead.name)}"><div class="feature-media">${media(lead, { w: 640, h: 853 })}</div></a>
    <div class="feature-copy"><p class="kicker">Szezonális kedvencek</p><h2 id="sec-season"><a href="${recipeUrl(lead.id)}">${esc(lead.name)}</a></h2>
      <p class="muted">Most: ${esc(names.join(', '))}. A piaci alapanyagokra épülő fogások.</p>
      <ul class="feature-list">${rest.slice(0, 3).map((r) => `<li><a href="${recipeUrl(r.id)}"><span class="feature-thumb">${media(r, { w: 160, h: 160 })}</span><span><b>${esc(r.name)}</b><small>${r.time ? `${r.time} perc · ` : ''}${esc(CUISINES[r.cuisine]?.name || '')}</small></span></a></li>`).join('')}</ul>
      <a class="btn" href="#/szezon">Szezonális konyha ${icon('nyil', 'ic-sm')}</a></div></section>`;
}

export function experienceTiles(c, list = EXPERIENCES) {
  return list.map((e) => {
    const r = c.byId()[e.cover];
    return `<li class="xc"><a href="${e.href}"><div class="xc-media">${media(r, { w: 640, h: 800 })}</div><div class="xc-body"><p class="kicker">${esc(e.tag)}</p><h3>${esc(e.title)}</h3><p>${esc(e.text)}</p></div></a></li>`;
  }).join('');
}

function weekend(c) {
  return `<section class="sec" aria-labelledby="sec-weekend">${sectionHead('Hétvégi gasztronómiai élmények', { href: '#/elmeny', label: 'Élménystúdió' }).replace('<h2>', '<h2 id="sec-weekend">')}<ul class="rail rail-xc">${experienceTiles(c, EXPERIENCES.slice(0, 5))}</ul></section>`;
}

function fresh(c) {
  const list = [...c.RECIPES].reverse().filter((r) => r.img && !c.why(r).length).slice(0, 4);
  return list.length ? `<section class="sec" aria-labelledby="sec-new">${sectionHead('Új receptek', { href: '#/receptek', label: 'Legújabb' }).replace('<h2>', '<h2 id="sec-new">')}<ul class="grid-cards">${list.map((r) => recipeCard(c, r, { variant: 'grid' })).join('')}</ul></section>` : '';
}

function menus(c) {
  const options = cuisineList(c.RECIPES).filter((x) => x.country && x.count >= 6).slice(0, 3);
  const cards = options.map((cu) => {
    const ids = suggestCountryMenu(c.RECIPES.filter((r) => r.cuisine === cu.id && !c.why(r).length)) || [], rs = (Array.isArray(ids) ? ids : []).map((id) => c.byId()[id]).filter(Boolean);
    if (!rs.length) return '';
    return `<li class="mc"><a href="#/menuk/${cu.id}"><div class="mc-photos">${rs.slice(0, 3).map((r) => `<span>${media(r, { w: 240, h: 320 })}</span>`).join('')}</div><div class="mc-body"><p class="kicker">${esc(cu.country)}</p><h3>${esc(cu.name)} háromfogásos</h3><p class="muted">${rs.map((r) => esc(r.name)).join(' · ')}</p></div></a></li>`;
  }).join('');
  return cards ? `<section class="sec" aria-labelledby="sec-menus">${sectionHead('Prémium menüsorok', { href: '#/menuk', label: 'Országmenük' }).replace('<h2>', '<h2 id="sec-menus">')}<ul class="menus">${cards}</ul></section>` : '';
}

function householdWidgets(c) {
  const map = c.byId(), portions = c.nPortions(), today = c.today();
  const buy = splitList(shoppingList(c.S.plan, map, c.ING, portions, c.pantry(), c.S.pantryDetails, today)).buy;
  const soon = c.S.pantry.filter((id) => { const e = c.S.pantryDetails[id]?.expiry; return e && (keyDate(e) - keyDate(today)) / 864e5 <= 3; });
  const weekly = c.S.plan.reduce((sum, d) => sum + SLOTS.reduce((x, s) => x + (d[s] && map[d[s]] ? c.cost(map[d[s]]) : 0), 0), 0) * portions;
  return `<section class="kpis home-kpis" aria-label="Háztartási áttekintés"><a class="kpi" href="#/lista"><dt>Beszerzendő</dt><dd>${buy.length}</dd><small>tétel a heti tervből</small></a><a class="kpi" href="#/kamra"><dt>Hamarosan lejár</dt><dd>${soon.length}</dd><small>${soon.length ? 'alapanyag a kamrában' : 'nincs lejáró tétel'}</small></a><a class="kpi" href="#/budgetchef"><dt>Heti költség</dt><dd>${weekly ? `≈ ${num(Math.round(weekly / 100) * 100)} Ft` : '–'}</dd><small>becsült alapanyagár</small></a></section>`;
}

function proWidgets(c) {
  const rs = c.okRecipes(), costs = rs.map((r) => c.cost(r)).filter(Boolean).sort((a, b) => a - b);
  const med = costs.length ? costs[Math.floor(costs.length / 2)] : 0;
  return `<section class="kpis home-kpis" aria-label="Professional áttekintés"><a class="kpi" href="#/pro"><dt>Recept</dt><dd>${num(rs.length)}</dd><small>élelmiszerköltséggel</small></a><a class="kpi" href="#/pro"><dt>Medián költség</dt><dd>${num(Math.round(med / 10) * 10)} Ft</dd><small>adagonként, becsült</small></a><a class="kpi" href="#/pro"><dt>Allergénmátrix</dt><dd>14</dd><small>allergén szűrése</small></a></section>`;
}

const highProtein = (c) => c.okRecipes().filter((r) => r.img).map((r) => ({ r, k: c.mac(r) })).filter((x) => x.k.kcal > 0).sort((a, b) => b.k.p / b.k.kcal - a.k.p / a.k.kcal).slice(0, 8).map((x) => x.r);
const cheap = (c) => c.okRecipes().filter((r) => r.img && r.meals.some((s) => s === 'ebed' || s === 'vacsora')).sort((a, b) => c.cost(a) - c.cost(b)).slice(0, 8);

/** Háromkérdéses indulás: cél, étrend/allergia, háztartás. Kihagyható; később a Profilban módosítható. */
function onboardCard(c) {
  if (c.S.onboarded) return '';
  const goals = Object.entries(GOALS).map(([k, g]) => `<option value="${k}"${k === c.S.goal ? ' selected' : ''}>${esc(g.name)}</option>`).join('');
  const diets = ['vegetarianus', 'vegan', 'peszketarianus', 'sertesmentes'].map((k) => `<option value="${k}">${esc(DIETS[k].name)}</option>`).join('');
  const allergens = Object.entries(ALLERGENS).map(([k, n]) => `<label class="chip"><input type="checkbox" name="allergens" value="${k}"> ${esc(n)}</label>`).join('');
  return `<section class="panel onboard" aria-labelledby="onboard-t"><h2 id="onboard-t">Három kérdés, hogy az ajánlások rád szóljanak</h2>
    <form data-form="onboard"><div class="grid2">
      <label class="field"><span>1. Mi a célod?</span><select name="goal">${goals}</select></label>
      <label class="field"><span>2. Étrend</span><select name="diet"><option value="">Mindent eszem</option>${diets}</select></label>
      <label class="field"><span>3. Hány főre főzöl?</span><select name="people">${[1, 2, 3, 4].map((n) => `<option value="${n}"${n === c.S.people.length ? ' selected' : ''}>${n} fő</option>`).join('')}</select></label></div>
      <details class="onboard-allergy"><summary>Allergia, érzékenység megadása (nem kötelező)</summary><fieldset class="chips"><legend class="sr">Allergia, érzékenység</legend>${allergens}</fieldset></details>
      <div class="acts"><button class="btn btn-primary">Mentés</button><button type="button" class="btn btn-quiet" data-act="onboardSkip">Most kihagyom</button></div>
      <p class="muted">Ezek csak ezen a készüléken tárolódnak, és később a Profilban módosíthatók. A szűrés tájékoztató, nem orvosi tanács.</p></form></section>`;
}

const SLOT_LABEL = { reggeli: 'Reggeli', ebed: 'Ebéd', vacsora: 'Vacsora', snack: 'Snack' };
/** „Mai terv”: a mai nap tervezett étkezései, vagy felhívás a terv kitöltésére. */
/** Heti összefoglaló kártya: a naplóból számolt átlagok, ha legalább 3 napon van bejegyzés. */
function weeklyCard(c) {
  const t = c.targets(), w = weeklySummary(c.S.log, c.today(), c.byId(), c.ING, t.kcal);
  if (!w) return '';
  return `<section class="panel weekly" aria-labelledby="wk-t"><h2 id="wk-t">Az elmúlt 7 nap</h2><dl class="kpis"><div class="kpi"><dt>Naplózott nap</dt><dd>${w.days}<small> / 7</small></dd></div><div class="kpi"><dt>Átlag energia</dt><dd>${num(w.kcal)}<small> kcal</small></dd><small>cél: ${num(t.kcal)} kcal</small></div><div class="kpi"><dt>Átlag fehérje</dt><dd>${num(w.p)}<small> g</small></dd><small>cél: ${num(t.p)} g</small></div><div class="kpi"><dt>A cél ±10%-ában</dt><dd>${w.near}<small> nap</small></dd></div></dl><p class="muted">Csak a bejegyzéssel rendelkező napok átlaga; a ki nem töltött napokat nem számolja. <a href="#/naplo">Napló</a></p></section>`;
}

function todayPlanCard(c) {
  const day = c.S.plan[c.weekday()], map = c.byId();
  const items = Object.entries(SLOT_LABEL).filter(([k]) => day[k] && map[day[k]]);
  const goal = GOALS[c.S.goal]?.name || '';
  if (!items.length) return `<section class="panel today-plan" aria-labelledby="tp-t"><div><h2 id="tp-t">Mai terv</h2><p class="muted">Még nincs mára tervezett étkezés. Cél: ${esc(goal)}.</p></div><a class="btn btn-primary" href="#/terv">Töltsd ki a hetet</a></section>`;
  return `<section class="panel today-plan" aria-labelledby="tp-t"><div class="panel-h"><h2 id="tp-t">Mai terv</h2><a class="sec-more" href="#/terv">Heti terv ${icon('jobbra', 'ic-sm')}</a></div><ul class="tp-list">${items.map(([k, label]) => `<li><span class="muted">${label}</span><a href="${recipeUrl(day[k])}">${esc(map[day[k]].name)}</a></li>`).join('')}</ul></section>`;
}

/** „Folytatás”: megkezdett főzés és a mai terv, ha van. */
function resumeCard(c) {
  const d = c.S.cookDraft, r = d && c.byId()[d.id];
  if (!r) return '';
  return `<section class="panel resume" aria-label="Folytatás"><div><p class="kicker">Folytatás</p><h2>${esc(r.name)}</h2><p class="muted">${d.index + 1}. lépés / ${r.steps.length}</p></div><button class="btn btn-primary" data-act="cook" data-id="${esc(r.id)}">Főzés folytatása</button></section>`;
}

export function viewHome(c) {
  const h = new Date().getHours(), focus = FOCUS[c.S.focus] ? c.S.focus : 'gasztro', name = c.S.people[0]?.name;
  const who = name && name !== 'Én' ? `, ${esc(name)}` : '';
  const seg = `<div class="seg focus-seg" role="group" aria-label="Fókusz">${Object.entries(FOCUS).map(([k, [n, ic]]) => `<button data-act="focus" data-v="${k}" aria-pressed="${k === focus}">${icon(ic, 'ic-sm')}<span>${n}</span></button>`).join('')}</div>`;
  const side = focus === 'fitnesz' ? balanceWidget(c, { large: true }) : focus === 'haztartas' ? householdWidgets(c) : focus === 'pro' ? proWidgets(c) : kitchenStatus(c) + balanceWidget(c);
  const rails = {
    gasztro: [rail(c, 'Neked ajánljuk', forYou(c), { id: 'sec-foryou', href: '#/receptek', label: 'Katalógus', kicker: 'Személyre szabva' }), quickDinners(c), worldKitchens(c), seasonal(c), weekend(c), fresh(c), menus(c)],
    fitnesz: [rail(c, 'Magas fehérjetartalom', highProtein(c), { id: 'sec-protein', href: '#/receptek', label: 'Szűrés', kicker: 'Fehérje / kcal szerint' }), quickDinners(c), rail(c, 'Neked ajánljuk', forYou(c), { id: 'sec-foryou' }), seasonal(c), worldKitchens(c), fresh(c)],
    haztartas: [rail(c, 'Olcsó és laktató', cheap(c), { id: 'sec-cheap', href: '#/budgetchef', label: 'Költségkeret', kicker: 'Alapanyagár szerint' }), quickDinners(c), seasonal(c), rail(c, 'Neked ajánljuk', forYou(c), { id: 'sec-foryou' }), fresh(c), menus(c)],
    pro: [rail(c, 'Költséghatékony fogások', cheap(c), { id: 'sec-cheap', href: '#/pro', label: 'Food cost', kicker: 'Adagonkénti önköltség' }), menus(c), worldKitchens(c), seasonal(c), fresh(c)],
  }[focus];
  return `<div class="home">
    <header class="home-head"><div><p class="kicker">${esc(keyDate(c.today()).toLocaleDateString('hu-HU', { weekday: 'long', month: 'long', day: 'numeric' }))}</p><p class="home-hello">${greeting(h)}${who}!</p></div>${seg}</header>
    <div class="home-top">${hero(c)}<div class="home-side">${quick()}${side}</div></div>
    ${resumeCard(c)}${onboardCard(c)}${c.S.onboarded ? todayPlanCard(c) : ''}${weeklyCard(c)}${c.backupDue() ? '<p class="alert" role="note">Már több mint 30 napja nem mentettél fájlba. Az adataid csak ezen a készüléken vannak. <a href="#/profil/mentes">Mentés fájlba</a></p>' : ''}
    ${rails.join('')}</div>`;
}
