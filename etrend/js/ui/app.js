// Étrend – belépési pont: adatbetöltés, útválasztás, nézetek, eseménykezelés.
import { recipeQuality } from '../core/recipe-quality.js';
import { professionalCost } from '../core/professional.js';
import { macrosOf, targetsFor, fmtAmount, zero, add, energyNeed, costOf, ACTIVITY, GOALS } from '../core/nutrition.js';
import { violations, pantryMatch, ALLERGENS, DIETS, CONDITIONS } from '../core/filters.js';
import { DAYS, SLOTS, SLOT_NAMES, emptyPlan, portions, dayMacros, autoPlan } from '../core/plan.js';
import { shoppingList, splitList, sources, listText, costSummary, CATS } from '../core/shopping.js';
import { $, $$, esc, num, toast, icon } from './dom.js';
import { load, save, sanitize, defaults, THEMES, emptyPlateDraft, validExpiry } from './store.js';
import { donut, bar, legend, weekBars } from './charts.js';
import { CUISINES, cuisineList } from '../core/cuisines.js';
import { drinkFor, catalogPairings } from '../core/drinks.js';
import { dailyOffers, seasonalIngredients } from '../core/offers.js';
import { COURSES, validCountryMenu, suggestCountryMenu, validGuestCount, guestMenuTitle, readGuestMenu, writeGuestMenu, MAX_MENU_GUESTS } from '../core/menus.js';
import { DRINK_KINDS, filterDrinks, partyPlan } from '../core/party.js';
import { dayKey, keyDate, shiftDay, weekdayOf, entryMacros, entryName, dayTotal, lastDays, streak, slotByHour, frequentEntries } from '../core/log.js';
import { combineHouseholdRecipes, newRecipeId } from '../core/cloud.js';
import { configureCloud, forgetCloudHousehold, initCloudStudio, viewCloudStudio } from './cloud-studio.js';
import { loadDrinkPhotos, saveDrinkPhoto, removeDrinkPhoto, clearDrinkPhotos, recipePhotoId } from './drink-photos.js';

let ING = {}, INGS = [], RECIPES = [], DRINKS = [], S;
let drinkPhotos = new Map();
const pendingPhotos = new Set();
const PAGE_SIZE = 24;
const ui = { q: '', meal: '', time: 0, sort: 'featured', showBanned: false, onlyPantry: false, pq: '', person: 0, servings: null, cuisine: '', logDate: null, logTab: 'r', tag: '', barKind: '', barQuery: '', barSort: '', tasting: 'citrus', guests: 6, hours: 4, cocktailShare: .5, recipeFavorites: false, drinkFavorites: false, offerIndex: 0, menuDraft: null, collection: '', recipeLimit: PAGE_SIZE };
const systemDark = matchMedia('(prefers-color-scheme: dark)');

const main = $('#main');
main.addEventListener('error', ({ target }) => {
  if (!target.matches?.('img.recipe-masthead-photo')) return;
  target.closest('.recipe-cover')?.classList.remove('recipe-cover-photo');
  target.remove();
}, true);

const all = () => [...RECIPES, ...S.custom];
const byId = () => Object.fromEntries(all().map((r) => [r.id, r]));
const mac = (r) => macrosOf(r.items, ING);
const why = (r) => violations(r, S.profile, ING);
const okRecipes = () => all().filter((r) => !why(r).length);
const pantry = () => new Set(S.pantry);
const targets = () => targetsFor(S);
const nPortions = () => portions(S.people);
const commit = () => { const saved = save(S); if (!saved) toast('A mentés nem sikerült: a böngésző tárhelye nem érhető el.'); return saved; };
const ft = (n) => `${num(Math.round(n / 10) * 10)} Ft`;
const cost = (r) => costOf(r.items, ING);
const favoriteKey = { recipe: 'favoriteRecipes', drink: 'favoriteDrinks' };
const favoriteButton = (kind, id, label = '') => `<button class="${label ? 'tile-favorite' : 'btn'} favorite"${label ? ` aria-label="${esc(label)}"` : ` id="${kind}-favorite"`} data-act="favorite" data-kind="${kind}" data-id="${esc(id)}" aria-pressed="${S[favoriteKey[kind]].includes(id)}">${icon('sziv')}${label ? '' : ' Kedvenc'}</button>`;
const favoriteFilter = (kind) => `<button class="catalog-choice favorite" id="${kind}-favorites" data-act="favoritefilter" data-kind="${kind}" aria-pressed="${ui[`${kind}Favorites`]}">${icon('sziv')} Kedvencek</button>`;
const SLOT_EMOJI = { reggeli: '🌅', ebed: '🍽️', vacsora: '🌙', snack: '🍎' };
const CAT_EMOJI = { hus: '🥩', hal: '🐟', tej: '🥚', novenyi: '🌱', zoldseg: '🥦', gyumolcs: '🍓', mag: '🥜', zsir: '🫒', kamra: '🥫', fuszer: '🧂' };
const em = (e) => `<span class="em" aria-hidden="true">${e}</span>`;
const slotName = (s) => `${em(SLOT_EMOJI[s])} ${SLOT_NAMES[s]}`;
const catName = (c) => `${em(CAT_EMOJI[c])} ${CATS[c]}`;
const today = () => dayKey(new Date());
const listFor = (plan, map, servings) => shoppingList(plan, map, ING, servings, pantry(), S.pantryDetails, today());
const scale = (m, k) => { const o = zero(); return add(o, m, k); };
const catalogUrl = (id = '') => `#/receptek${id ? `/${id}` : ''}`;
const menuUrl = (id = '') => `#/menuk${id ? `/${id}` : ''}`;
const guestUrl = (country) => `#/vendegmenu/${country}`;
const recipeUrl = (id) => `#/recept/${encodeURIComponent(id)}`;
const searchText = (value) => value.toLocaleLowerCase('hu').normalize('NFD').replace(/\p{M}/gu, '').replaceAll('ı', 'i');
const countryRecipes = new Map();

function applyTheme() {
  const dark = S.theme === 'dark' || (S.theme === 'system' && systemDark.matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  $('meta[name="theme-color"]').content = dark ? '#171a18' : '#faf9f5';
  const toggle = $('#theme-switch');
  toggle.setAttribute('aria-pressed', dark);
}

function recipeImageAttrs(image, sizes) {
  if (!image?.small) return 'width="640" height="427"';
  return `width="${image.width}" height="${image.height}" srcset="assets/img/${esc(image.small)} 480w, assets/img/${esc(image.file)} ${image.width}w" sizes="${sizes}"`;
}

function thumb(r, cls = 'ph') {
  if (r.img) return `<img class="${cls}" src="assets/img/${esc(r.img.file)}" alt="" loading="lazy" decoding="async" ${recipeImageAttrs(r.img, cls === 'slot-ph' ? '72px' : '(max-width: 560px) 100vw, 460px')}>`;
  return `<div class="${cls} ph-none" aria-hidden="true"><span>${esc(r.name[0])}</span></div>`;
}

// Fejléc-képsáv: ételfotó a háttérben, világos átmenettel a szöveg alatt.
const BANNERS = { naplo: 'steak-rukkola', receptek: 'shakshuka', menuk: 'shakshuka', kamra: 'csicseri-salata', tanyer: 'gorog-csirkesalata', lista: 'tojasos-lecso', profil: 'joghurtos-tal' };
function banner(view, prefer) {
  const map = byId(), r = [prefer, BANNERS[view]].map((id) => map[id]).find((x) => x && x.img);
  return r ? `<img class="head-bg" src="assets/img/${esc(r.img.file)}" alt="" width="1280" height="853">` : '';
}

// ---------- Heti terv ----------
function viewDinner(date, planned, eligible) {
  const stock = pantry();
  const dinners = eligible.filter((r) => r.meals.includes('vacsora'));
  const offers = planned ? [] : dailyOffers(dinners, { date, pantry: stock, ingredients: ING, favorites: S.favoriteRecipes });
  const dayNumber = Math.floor(Date.parse(date) / 86400000);
  const r = planned || offers[(dayNumber + ui.offerIndex) % offers.length]?.recipe;
  if (!r) return '<section class="panel today-dinner"><h2>Mai vacsora</h2><p class="muted">A jelenlegi kizárások mellett nincs választható vacsora.</p><a href="#/profil">Profil és kizárások</a></section>';
  const { missing } = pantryMatch(r, stock, ING);
  const state = !missing.length ? 'Minden alapanyag megvan' : `${missing.length} alapanyag a bevásárlólistára`;
  return `<section class="today-hero" aria-labelledby="dinner-name">
    ${r.img ? `<a class="today-hero-media" href="${recipeUrl(r.id)}" tabindex="-1" aria-hidden="true"><img src="assets/img/${esc(r.img.file)}" alt="" width="1280" height="853" fetchpriority="high"></a>` : ''}
    <div class="today-hero-copy">
      <div class="today-dinner-kicker"><p class="today-dinner-label">${planned ? 'Mai vacsora' : 'Vacsoraötlet'}</p>${r.time ? `<span>${icon('ido')} ${r.time} perc</span>` : ''}</div>
      <h2 id="dinner-name"><a class="offer-link" href="${recipeUrl(r.id)}"><span>${esc(r.name)}</span><span class="offer-arrow" aria-hidden="true">${icon('nyil')}</span></a></h2>
      <p class="today-dinner-meta">${esc(state)}</p>
      <div class="today-dinner-actions">${planned
        ? `<button id="dinner-picker" class="btn btn-primary" data-act="dinnerpick">${dinners.some((recipe) => recipe.id !== r.id) ? 'Csere a kamrából' : 'Vacsora hozzávalói'}</button>`
        : `<button id="add-offer" class="btn btn-primary" data-act="addoffer" data-date="${date}" data-id="${esc(r.id)}">Tervbe teszem</button>${offers.length > 1 ? '<button id="next-offer" class="btn btn-quiet" data-act="offernext">Másik ajánlat</button>' : ''}`}
      </div>
    </div></section>`;
}

function viewToday(date, day, map, t) {
  const entries = S.log[date] || [], total = dayTotal(entries, map, ING), water = S.water[date] || 0;
  const left = Math.round(t.kcal - total.kcal);
  const formattedDate = keyDate(date).toLocaleDateString('hu-HU', { month: 'long', day: 'numeric', weekday: 'long' });
  const meals = SLOTS.filter((slot) => day[slot] && map[day[slot]]);
  const firstSlot = SLOTS.indexOf(slotByHour(new Date().getHours()));
  const nextSlot = [...SLOTS.slice(firstSlot), ...SLOTS.slice(0, firstSlot)].find((key) => !day[key]);
  return `<header class="today-heading"><div><p class="today-date"><time datetime="${date}">${esc(formattedDate)}</time></p><h1>Ma</h1></div>
    <a class="btn today-log-link" href="#/naplo/ma">${icon('plusz')} Naplózás</a></header>
    <div class="today-grid">
      <section class="today-progress" aria-labelledby="today-progress-title">
        <h2 id="today-progress-title">Napi egyenleg</h2>
        <div class="today-energy">
          <p class="today-budget"><b>${num(Math.abs(left))}</b> <span>kcal ${left < 0 ? 'a cél felett' : 'maradt'}</span></p>
          <div class="today-tracking">
            <progress class="today-meter${left < 0 ? ' is-over' : ''}" max="${t.kcal}" value="${Math.min(total.kcal, t.kcal)}" aria-label="Napi energiabevitel"></progress>
            <p><span><b id="today-kcal-logged">${num(total.kcal)}</b> kcal naplózva</span><span>${num(t.kcal)} kcal a cél</span></p>
          </div>
        </div>
        <div class="today-macros">${bar('Fehérje', total.p, t.p, 'p')}${bar('Szénhidrát', total.c, t.c, 'c', 'g', 'max')}${bar('Zsír', total.f, t.f, 'f')}</div>
        <div class="today-water"><span>${icon('viz')} <b>${num(water * .25, 2)} l</b> <span>víz</span></span><button id="today-water" class="btn" data-act="water" data-v="1" data-today="true" aria-label="Egy pohár víz hozzáadása ma"${water >= 30 ? ' disabled' : ''}>${icon('plusz')} 1 pohár</button></div>
      </section>
      ${viewDinner(date, map[day.vacsora], okRecipes())}
    <section class="today-meals" aria-labelledby="today-meals-title"><div class="today-progress-title"><h2 id="today-meals-title">Mai étkezések</h2><span>${meals.length} / ${SLOTS.length} tervezve</span></div>
      ${meals.length ? `<ul>${meals.map((slot) => {
        const recipe = map[day[slot]], logged = entries.some((e) => e.t === 'r' && e.id === recipe.id && e.s === slot);
        return `<li><a href="${recipeUrl(recipe.id)}">${thumb(recipe, 'slot-ph')}<span><small>${SLOT_NAMES[slot]}</small><b>${esc(recipe.name)}</b></span></a>
          ${logged ? `<span id="today-log-${slot}" class="today-done" tabindex="-1">✓ Naplózva</span>` : `<button id="today-log-${slot}" class="btn" data-act="logplan" data-s="${slot}" data-today="true" aria-label="${esc(recipe.name)} naplózása">Naplózom</button>`}</li>`;
      }).join('')}</ul>` : '<p class="muted">A mai terv még üres.</p>'}
      ${nextSlot ? `<button class="btn today-pick" data-act="todaypick" data-s="${nextSlot}">${icon('plusz')} ${SLOT_NAMES[nextSlot]} tervezése</button>` : ''}
    </section>
    </div>`;
}

let plannerBudget = 0;
function plannerOptions() {
  const input = document.getElementById('sparhelt-daily-budget');
  if (input) plannerBudget = Math.max(0, Math.min(1000000, Number(input.value) || 0));
  return { dailyBudget: plannerBudget > 0 ? plannerBudget / Math.max(0.25, nPortions()) : null, pantry: pantry(), pantryWeight: 0.15, varietyWeight: 0.1 };
}
function viewPlan() {
  const map = byId(), t = targets(), me = S.people[ui.person] || S.people[0], k = me.share;
  const days = S.plan.map((d) => scale(dayMacros(d, map, ING), k));
  const filled = S.plan.filter((d) => SLOTS.some((s) => d[s])).length;
  const avg = filled ? scale(days.reduce((a, b) => add(a, b), zero()), 1 / filled) : zero();
  const first = ui.person === 0;
  const tg = (key) => (first ? t[key] : 0);
  const who = S.people.length > 1 ? `<div class="seg" role="group" aria-label="Kinek a bevitele">${S.people.map((p, i) => `<button data-act="person" data-i="${i}" aria-pressed="${i === ui.person}">${esc(p.name)}</button>`).join('')}</div>` : '';
  const date = today(), todayIndex = weekdayOf(date), meal = S.plan[todayIndex];
  const editorial = okRecipes().filter(r=>r.img && r.meals.includes('vacsora'));
  const featured = editorial.length ? editorial[(Math.floor(Date.parse(date+'T00:00:00Z')/86400000)%editorial.length+editorial.length)%editorial.length] : null;
  return `<section class="sparhelt-cover"><div class="sparhelt-cover-copy"><p class="eyebrow">Sparhelt · Az ízek művészete</p><h1>Jó étel.<br>Jó élet.</h1><p>Fedezd fel a világ konyháit, tervezz tudatosan, és főzz örömmel.</p><div class="acts"><a class="btn btn-primary" href="#/receptek">Felfedezés</a><a class="btn" href="#/premium">Konyhai stúdiók</a></div></div>${featured ? `<a class="sparhelt-cover-photo" href="${recipeUrl(featured.id)}">${thumb(featured)}<span><small>A nap inspirációja</small><strong>${esc(featured.name)}</strong></span></a>` : ''}</section><nav class="sparhelt-quick" aria-label="Konyhai gyorsműveletek"><a href="#/online">AI-konyha</a><a href="#/mealprep">Heti előkészítés</a><a href="#/menuk">Világkonyha</a><a href="#/bar">Bár</a></nav>${viewToday(date, meal, map, t)}<section class="sparhelt-planner-intro"><p class="eyebrow">Sparhelt · Meal Planner</p><h2>A heted, megtervezve.</h2><p>Állítsd össze a heti menüt a saját céljaid és a háztartásod igényei szerint.</p><div class="acts"><a class="btn" href="#/mealprep">Előkészítés</a><a class="btn" href="#/lista">Bevásárlás</a></div></section><header class="weekly-heading" id="heti-menu"><div><h2>Heti menü</h2>
      <p class="lead">${S.people.length} fő · ${num(nPortions(), 2)} adag étkezésenként</p></div>
      <div class="acts plan-actions"><label class="field"><span>Napi háztartási ételkeret (Ft, opcionális)</span><input id="sparhelt-daily-budget" type="number" min="0" max="1000000" step="100" value="${plannerBudget || ''}" placeholder="Nincs megadva"><small>Becsült felhasznált alapanyagár, nem garantált kosárár.</small></label><button class="btn btn-primary" data-act="auto">Töltsd ki a hetet</button><button class="btn" data-act="today" aria-controls="week-day-${todayIndex}">Mai nap</button>
        <details class="plan-options"><summary>Tervműveletek</summary><div class="plan-options-actions"><button class="btn" data-act="reroll">Új hét tervezése</button><button class="btn btn-quiet" data-act="clear">Hét ürítése</button></div></details></div></header>
    ${filled ? `<section class="panel summary plan-summary" aria-label="Heti átlag">
      <div class="summary-d">${donut(avg, 112)}<div><h2>Napi átlag</h2><p class="muted">${esc(me.name)} · ${num(k, 2)}× adag · ${filled} megtervezett nap</p><p class="muted">A hét ételei kb. <b>${ft(S.plan.reduce((sum, d) => sum + SLOTS.reduce((x, sl) => x + (d[sl] && map[d[sl]] ? cost(map[d[sl]]) : 0), 0), 0) * nPortions())}</b></p>${who}</div></div>
      <div class="summary-b">${bar('Energia', avg.kcal, tg('kcal'), 'k', 'kcal')}${bar('Fehérje', avg.p, tg('p'), 'p')}${bar('Szénhidrát', avg.c, tg('c'), 'c', 'g', 'max')}${bar('Zsír', avg.f, tg('f'), 'f')}</div>
    </section>` : ''}
    <div class="week">${S.plan.map((d, di) => `<section class="day" id="week-day-${di}" tabindex="-1" aria-labelledby="d${di}"><header><h2 id="d${di}">${DAYS[di]}</h2>${di === todayIndex ? '<span class="day-today">Ma</span>' : ''}${days[di].kcal ? `<span class="day-k">${num(days[di].kcal)} kcal</span>` : ''}</header>
      ${days[di].kcal ? `<div class="day-b">${bar('Fehérje', days[di].p, tg('p'), 'p')}${bar('Szénhidrát', days[di].c, tg('c'), 'c', 'g', 'max')}</div>` : ''}
      <ul class="slots">${SLOTS.map((s) => slot(d[s] && map[d[s]], di, s)).join('')}</ul></section>`).join('')}</div>`;
}

function slot(r, di, s) {
  if (!r) return `<li class="slot slot-empty"><button data-act="pick" data-d="${di}" data-s="${s}"><span class="slot-l">${slotName(s)}</span><span class="slot-add">${icon('plusz')} Választás</span></button></li>`;
  const m = mac(r);
  return `<li class="slot"><a href="#/recept/${esc(r.id)}">${thumb(r, 'slot-ph')}<span class="slot-t"><span class="slot-l">${slotName(s)}</span><span class="slot-n">${esc(r.name)}</span><span class="slot-m">${num(m.kcal)} kcal · ${num(m.p)} g fehérje</span></span></a>
    <button class="icon-btn" data-act="unpick" data-d="${di}" data-s="${s}" aria-label="${esc(r.name)} törlése: ${DAYS[di]}, ${SLOT_NAMES[s]}">${icon('x')}</button></li>`;
}

function openPicker(di, s) {
  const p = pantry();
  const list = okRecipes().filter((r) => r.meals.includes(s)).map((r) => ({ r, m: mac(r), pm: pantryMatch(r, p, ING) })).sort((a, b) => b.pm.ratio - a.pm.ratio || b.m.p - a.m.p);
  const dlg = $('#dlg');
  dlg.innerHTML = `<form method="dialog" class="dlg-h"><h2 id="dlg-title">${DAYS[di]} · ${SLOT_NAMES[s]}</h2><button class="icon-btn" aria-label="Bezárás">${icon('x')}</button></form>
    <div class="dlg-b">${list.length ? `<ul class="picklist">${list.map(({ r, m, pm }) => `<li><button data-act="choose" data-d="${di}" data-s="${s}" data-id="${esc(r.id)}">${thumb(r, 'slot-ph')}<span class="slot-t"><span class="slot-n">${esc(r.name)}</span><span class="slot-m">${num(m.kcal)} kcal · ${num(m.p)} g fehérje · ${num(m.c)} g szénh.${S.pantry.length ? ` · otthon ${pm.have.length}/${pm.have.length + pm.missing.length}` : ''}</span></span></button></li>`).join('')}</ul>` : '<p class="empty">Ehhez az étkezéshez a mostani kizárások mellett nincs választható recept. Lazíts a szűrőkön a Profil oldalon.</p>'}</div>`;
  dlg.showModal();
}

function openDinnerPicker() {
  const date = today(), current = S.plan[weekdayOf(date)].vacsora, stock = pantry();
  const recipes = byId(), servings = nPortions();
  const needs = (id) => splitList(listFor([{ vacsora: id }], recipes, servings)).buy;
  const missingText = (buy) => buy.length
    ? `Bevásárlólistára: ${buy.map(({ id, name, grams }) => `${name} (${fmtAmount(grams, ING[id])})`).join(', ')}`
    : 'A kamra alapján minden megvan.';
  const options = okRecipes().filter((r) => r.id !== current && r.meals.includes('vacsora'))
    .map((r) => ({ r, match: pantryMatch(r, stock, ING) }))
    .sort((a, b) => a.match.missing.length - b.match.missing.length || b.match.ratio - a.match.ratio
      || (a.r.time || Infinity) - (b.r.time || Infinity) || a.r.name.localeCompare(b.r.name, 'hu'));
  const list = (items) => `<ul class="picklist dinner-picklist">${items.map(({ r, match }) => `<li><button data-act="dinnerchoose" data-date="${date}" data-id="${esc(r.id)}">
    ${thumb(r, 'slot-ph')}<span class="slot-t"><strong class="slot-n">${esc(r.name)}</strong>
      <span class="slot-m">${r.time ? `${r.time} perc · ` : ''}${match.have.length} alapanyag megvan</span>
      <span class="${match.missing.length ? 'dinner-buy' : 'have'}">${esc(missingText(needs(r.id)))}</span></span></button></li>`).join('')}</ul>`;
  const dlg = $('#dlg');
  dlg.innerHTML = `<form method="dialog" class="dlg-h"><h2 id="dlg-title">Vacsora a kamrából</h2><button class="icon-btn" aria-label="Bezárás">${icon('x')}</button></form>
    <div class="dlg-b dinner-picker"><p class="muted">${stock.size ? 'Elöl vannak azok a fogások, amelyekhez a legkevesebb hozzávaló hiányzik.' : 'A Kamrában bejelölheted, mi van otthon. Addig az alapkészleten felüli hozzávalókat mutatjuk.'} A mennyiségek a háztartásod ${num(servings, 2)} adagjára szólnak.</p>
    ${current && recipes[current] ? `<p class="dinner-current"><b>${esc(recipes[current].name)}</b><span>${esc(missingText(needs(current)))}</span></p>` : ''}
    ${options.length ? list(options.slice(0, 6)) : '<p class="muted">A profilodhoz jelenleg nincs másik választható vacsora.</p>'}
    ${options.length > 6 ? `<details class="dinner-more"><summary>További fogások (${options.length - 6})</summary>${list(options.slice(6))}</details>` : ''}</div>`;
  dlg.showModal();
}

function setDinner(id, date, message) {
  if (date !== today()) { toast('Már új nap van. Válassz a mai vacsorák közül.'); return false; }
  const recipe = byId()[id];
  if (!recipe?.meals?.includes('vacsora') || why(recipe).length) return false;
  S.plan[weekdayOf(date)].vacsora = id;
  if ($('#dlg').open) $('#dlg').close();
  if (commit()) toast(message);
  render({ keepPosition: true });
  $('#dinner-picker')?.focus({ preventScroll: true });
  return false;
}

// ---------- Napló (kalóriaszámláló) ----------
function logShortcuts(key, recipes) {
  const eligible = (entry) => {
    if (entry.t === 'r') return Object.hasOwn(recipes, entry.id) && !why(recipes[entry.id]).length;
    if (entry.t === 'i') return Object.hasOwn(ING, entry.id) && !why({ items: [[entry.id, entry.g]] }).length;
    return entry.t === 'q';
  };
  const entries = S.log[key] || [];
  const previousBreakfast = (S.log[shiftDay(key, -1)] || []).filter((entry) => entry.s === 'reggeli');
  const breakfast = !entries.some((entry) => entry.s === 'reggeli') && previousBreakfast.every(eligible) ? previousBreakfast : [];
  return { breakfast, frequent: frequentEntries(S.log, key, eligible) };
}

function viewLogShortcuts(key, recipes) {
  const { breakfast, frequent } = logShortcuts(key, recipes);
  if (!breakfast.length && !frequent.length) return '';
  return `<section class="panel log-shortcuts" aria-labelledby="log-shortcuts-title"><h2 id="log-shortcuts-title">Gyors naplózás</h2>
    ${breakfast.length ? `<div class="log-repeat"><div><h3>Előző napi reggeli</h3><p class="muted">${esc(breakfast.map((entry) => entryName(entry, recipes, ING)).join(', '))} · ${num(dayTotal(breakfast, recipes, ING).kcal)} kcal</p></div><button id="log-repeat-breakfast" class="btn btn-primary" data-act="logrepeat" data-k="breakfast" data-date="${key}">Reggeli ismétlése</button></div>` : ''}
    ${frequent.length ? `<div class="log-frequent"><h3>Gyakran naplózott</h3><ul>${frequent.map(({ entry }, index) => {
      const amount = entry.t === 'r' ? `${num(entry.n, 2)} adag · ` : entry.t === 'i' ? `${num(entry.g)} g · ` : '';
      return `<li><button class="btn" id="log-frequent-${index}" data-act="logrepeat" data-k="${index}" data-date="${key}"><strong>${esc(entryName(entry, recipes, ING))}</strong><small>${SLOT_NAMES[entry.s]} · ${amount}${num(entryMacros(entry, recipes, ING).kcal)} kcal</small></button></li>`;
    }).join('')}</ul></div>` : ''}</section>`;
}

function viewLog() {
  const key = ui.logDate || today(), map = byId(), t = targets(), me = S.people[0];
  const entries = S.log[key] || [], tot = dayTotal(entries, map, ING), left = Math.round(t.kcal - tot.kcal);
  const date = keyDate(key), plan = S.plan[weekdayOf(key)], isToday = key === today();
  const label = `${DAYS[weekdayOf(key)]}, ${date.toLocaleDateString('hu-HU', { month: 'long', day: 'numeric' })}`;
  const planned = SLOTS.filter((s) => plan[s] && map[plan[s]]).map((s) => { const r = map[plan[s]], m = scale(mac(r), me.share), done = entries.some((e) => e.t === 'r' && e.id === r.id && e.s === s);
    return `<li>${thumb(r, 'slot-ph')}<span class="slot-t"><span class="slot-l">${slotName(s)}</span><span class="slot-n">${esc(r.name)}</span><span class="slot-m">${num(m.kcal)} kcal · ${num(m.p)} g fehérje</span></span>${done ? '<span class="have">✓ Naplózva</span>' : `<button class="btn" data-act="logplan" data-s="${s}">Megettem</button>`}</li>`; }).join('');
  const mealSel = `<label class="field"><span>Étkezés</span><select name="s">${SLOTS.map((s) => `<option value="${s}"${s === slotByHour(new Date().getHours()) ? ' selected' : ''}>${SLOT_NAMES[s]}</option>`).join('')}</select></label>`;
  const forms = {
    r: `<form class="addrow" data-form="logrec"><label class="field grow"><span>Recept</span><select name="id">${okRecipes().sort((a, b) => a.name.localeCompare(b.name, 'hu')).map((r) => `<option value="${esc(r.id)}">${esc(r.name)} (${num(mac(r).kcal)} kcal)</option>`).join('')}</select></label><label class="field"><span>Adag</span><input name="n" type="number" min="0.25" max="10" step="0.25" value="${me.share}" inputmode="decimal" required></label>${mealSel}<button class="btn btn-primary">Naplózom</button></form>`,
    i: `<form class="addrow" data-form="loging"><label class="field grow"><span>Alapanyag</span><select name="id">${Object.keys(CATS).filter((c) => c !== 'fuszer').map((c) => `<optgroup label="${CATS[c]}">${INGS.filter((i) => i.cat === c).map((i) => `<option value="${i.id}">${i.emoji} ${esc(i.name)} (${num(i.kcal)} kcal / 100 g)</option>`).join('')}</optgroup>`).join('')}</select></label><label class="field"><span>Gramm</span><input name="g" type="number" min="1" max="5000" value="100" inputmode="numeric" required></label>${mealSel}<button class="btn btn-primary">Naplózom</button></form>`,
    q: `<form class="addrow" data-form="logquick"><label class="field grow"><span>Mit ettél?</span><input name="name" maxlength="40" placeholder="például éttermi ebéd" required></label><label class="field num"><span>Kalória</span><input name="kcal" type="number" min="0" max="5000" inputmode="numeric" required></label><label class="field num"><span>Fehérje (g)</span><input name="p" type="number" min="0" max="500" inputmode="numeric"></label><label class="field num"><span>Szénh. (g)</span><input name="c" type="number" min="0" max="500" inputmode="numeric"></label><label class="field num"><span>Zsír (g)</span><input name="f" type="number" min="0" max="500" inputmode="numeric"></label>${mealSel}<button class="btn btn-primary">Naplózom</button></form>`,
  };
  const groups = SLOTS.map((s) => { const own = entries.map((e, i) => ({ e, i })).filter((x) => x.e.s === s); if (!own.length) return '';
    return `<section class="lgroup"><h3>${slotName(s)}<span class="sub">${num(dayTotal(own.map((x) => x.e), map, ING).kcal)} kcal</span></h3><ul class="shop">${own.map(({ e, i }) => { const m = entryMacros(e, map, ING), name = entryName(e, map, ING);
      return `<li><span class="li-n">${e.t === 'r' && map[e.id] ? `<a href="#/recept/${esc(e.id)}">${esc(name)}</a>` : esc(name)}<small>${e.t === 'r' ? `${num(e.n, 2)} adag` : e.t === 'i' ? `${num(e.g)} g` : 'kézzel beírva'} · ${num(m.p)} g fehérje · ${num(m.c)} g szénh. · ${num(m.f)} g zsír</small></span><span class="li-a"><b>${num(m.kcal)} kcal</b></span><button class="icon-btn" data-act="logdel" data-i="${i}" aria-label="${esc(name)} törlése a naplóból">${icon('x')}</button></li>`; }).join('')}</ul></section>`; }).join('');
  const days = lastDays(S.log, key, 7, map, ING), logged = days.filter((d) => d.n), w = S.water[key] || 0, st = streak(S.log, key);
  return `<header class="head">${banner('naplo', entries.find((e) => e.t === 'r' && map[e.id]?.img)?.id)}<div><p class="eyebrow">Napló · kalóriaszámláló</p><h1>${isToday ? 'Mit ettél ma?' : esc(label)}</h1>
      <p class="lead">${entries.length ? (left >= 0 ? `Még ${num(left)} kalória fér a napba.` : `${num(-left)} kalóriával a napi cél fölött jársz.`) : 'Egy koppintással naplózhatod, amit a tervből megettél, vagy beírhatsz bármi mást.'}</p></div>
      <div class="acts"><button class="btn" data-act="logday" data-v="-1" aria-label="Előző nap">←</button><span class="datel">${isToday ? 'Ma' : esc(label)}</span><button class="btn" data-act="logday" data-v="1" aria-label="Következő nap"${isToday ? ' disabled' : ''}>→</button>${isToday ? '' : '<button class="btn btn-primary" data-act="logday" data-v="0">Ma</button>'}</div></header>
    <section class="panel summary" aria-label="Napi összesítő">
      <div class="summary-d">${donut(tot, 148)}<div><h2>${esc(me.name)} napja</h2><p class="muted">Cél: ${num(t.kcal)} kcal${st > 1 ? ` · ${em('🔥')} ${st} napja vezeted` : ''}</p>
        <div class="water"><span>${em('💧')} Víz: <b>${num(w * 0.25, 2)} l</b> <span class="muted">(${w} pohár)</span></span><div class="stepper" role="group" aria-label="Megivott pohár víz"><button data-act="water" data-v="-1" aria-label="Egy pohárral kevesebb">−</button><output>${w} / 8</output><button data-act="water" data-v="1" aria-label="Egy pohárral több">+</button></div></div></div></div>
      <div class="summary-b">${bar('Energia', tot.kcal, t.kcal, 'k', 'kcal', 'max')}${bar('Fehérje', tot.p, t.p, 'p')}${bar('Szénhidrát', tot.c, t.c, 'c', 'g', 'max')}${bar('Zsír', tot.f, t.f, 'f')}</div>
    </section>
    ${viewLogShortcuts(key, map)}
    ${planned ? `<section class="panel"><h2>A terv erre a napra</h2><ul class="cooklist planlog">${planned}</ul></section>` : ''}
    <section class="panel"><div class="panel-h"><h2>Új bejegyzés</h2><div class="seg" role="group" aria-label="Bejegyzés típusa">${[['r', 'Recept'], ['i', 'Alapanyag'], ['q', 'Gyors bevitel']].map(([v, l]) => `<button data-act="set" data-k="logTab" data-v="${v}" aria-pressed="${ui.logTab === v}">${l}</button>`).join('')}</div></div>${forms[ui.logTab] || forms.r}</section>
    ${groups ? `<div class="lgroups" id="log-entries" tabindex="-1">${groups}</div>` : '<p class="empty">Erre a napra még nincs bejegyzés.</p>'}
    <section class="panel"><h2>Az utolsó 7 nap</h2>${weekBars(days.map((d) => ({ label: DAYS[weekdayOf(d.key)].slice(0, 2), kcal: d.kcal, on: d.key === key })), t.kcal)}
      <p class="muted">${logged.length ? `Átlag a naplózott napokon: <b>${num(logged.reduce((a, d) => a + d.kcal, 0) / logged.length)} kcal</b> és <b>${num(logged.reduce((a, d) => a + d.p, 0) / logged.length)} g fehérje</b>. A szaggatott vonal a napi célod.` : 'Itt látod majd a heti alakulást.'}</p></section>`;
}

// ---------- Receptek ----------
function cuisineOptions(cuisines, selected) {
  const sorted = [...cuisines].sort((a, b) => (a.country || a.name).localeCompare(b.country || b.name, 'hu'));
  return ['Európa', 'Ázsia', 'Közel-Kelet', 'Afrika', 'Amerika', 'Egyéb válogatás'].map((region) => {
    const group = sorted.filter((c) => c.region === region);
    return group.length ? `<optgroup label="${region}">${group.map((c) => `<option value="${c.id}"${selected === c.id ? ' selected' : ''}>${c.country || c.name} (${c.count})</option>`).join('')}</optgroup>` : '';
  }).join('');
}

const COLLECTIONS = [
  ['', 'Összes recept', () => true],
  ['gyors', '20 percen belül', ({ r }) => r.time > 0 && r.time <= 20],
  ['feherje', '30 g+ fehérje', ({ m }) => m.p >= 30],
  ['novenyi', 'Növényi', ({ r }) => !violations(r, { allergens: [], diets: ['vegan'], conditions: [], banned: [] }, ING).length],
  ['szezon', 'Piaci válogatás', ({ r }, seasonal) => r.items.some(([id]) => seasonal.has(id))],
  ['fotos', 'Fotós receptek', ({ r }) => Boolean(r.img)],
];
const FEATURED_RECIPES = ['kinai-fokhagymas-uborka', 'bo-luc-lac', 'pisto-tojassal', 'nizzai-salata', 'libanoni-baba-ganoush', 'hiyayakko-hideg-tofu', 'csirke-tazsin', 'nemet-savanyu-kaposztaleves', 'salmorejo-kenyer-nelkul', 'fokhagymas-spanyol-gomba', 'bibimbap', 'cilbir-tojas', 'cukkini-bolognai', 'lomo-saltado-tal', 'pico-de-gallo', 'kachumber-salata', 'brazil-feketebabos-salata'];
const featuredOrder = new Map(FEATURED_RECIPES.map((id, rank) => [id, rank]));

const recipeSearch = new WeakMap();
function recipeMatches(recipe, terms) {
  let index = recipeSearch.get(recipe);
  if (!index) {
    const text = searchText([recipe.name, CUISINES[recipe.cuisine]?.name, ...recipe.items.map(([id]) => ING[id]?.name || id)].join(' '));
    index = { text, words: [...new Set(text.match(/[a-z0-9]+/g) || [])] };
    recipeSearch.set(recipe, index);
  }
  return terms.every((term) => index.text.includes(term) || index.words.some((word) => nearRecipeWord(term, word)));
}

function nearRecipeWord(term, word) {
  if (term.length < 5 || Math.abs(term.length - word.length) > 1) return false;
  const shorter = term.length <= word.length ? term : word;
  const longer = term.length <= word.length ? word : term;
  let index = 0;
  while (index < shorter.length && shorter[index] === longer[index]) index++;
  if (shorter.length !== longer.length) return shorter.slice(index) === longer.slice(index + 1);
  if (shorter.slice(index + 1) === longer.slice(index + 1)) return true;
  return shorter[index] === longer[index + 1] && shorter[index + 1] === longer[index]
    && shorter.slice(index + 2) === longer.slice(index + 2);
}

function viewRecipes() {
  const p = pantry();
  let list = all().map((r) => ({ r, m: mac(r), w: why(r), pm: pantryMatch(r, p, ING) }));
  const banned = list.filter((x) => x.w.length).length;
  if (ui.recipeFavorites) list = list.filter(({ r }) => S.favoriteRecipes.includes(r.id));
  if (!ui.showBanned) list = list.filter((x) => !x.w.length);
  if (ui.meal) list = list.filter((x) => x.r.meals.includes(ui.meal));
  if (ui.tag) list = list.filter((x) => x.r.tags?.includes(ui.tag));
  if (ui.time) list = list.filter((x) => x.r.time && x.r.time <= ui.time);
  if (ui.onlyPantry) list = list.filter((x) => x.pm.missing.length <= 2);
  const terms = searchText(ui.q.trim()).split(/\s+/).filter(Boolean);
  if (terms.length) list = list.filter(({ r }) => recipeMatches(r, terms));
  const seasonal = seasonalIngredients(today());
  const collection = COLLECTIONS.find(([id]) => id === ui.collection) || COLLECTIONS[0];
  if (collection[0]) list = list.filter((entry) => collection[2](entry, seasonal));
  const featured = (id) => featuredOrder.get(id) ?? FEATURED_RECIPES.length;
  const recommended = (a, b) => featured(a.r.id) - featured(b.r.id) || Number(Boolean(b.r.img)) - Number(Boolean(a.r.img)) || a.r.name.localeCompare(b.r.name, 'hu');
  const sorts = { featured: recommended, ft: (a, b) => cost(a.r) - cost(b.r), p: (a, b) => b.m.p - a.m.p, ratio: (a, b) => b.m.p / b.m.kcal - a.m.p / a.m.kcal, c: (a, b) => a.m.c - b.m.c, time: (a, b) => (a.r.time || Infinity) - (b.r.time || Infinity), pantry: (a, b) => b.pm.ratio - a.pm.ratio, kcal: (a, b) => a.m.kcal - b.m.kcal };
  if (ui.sort === 'new') list.reverse();
  else list.sort(sorts[ui.sort] || recommended);
  const cl = cuisineList(RECIPES), cur = cl.find((c) => c.id === ui.cuisine);
  if (cur) list = list.filter((x) => x.r.cuisine === cur.id);
  const countries = cl.filter((c) => c.country).length;
  const strip = `<section class="cuisine-shelf" aria-labelledby="cuisine-shelf-title"><h2 id="cuisine-shelf-title">Konyhák</h2><div class="cuis" role="group" aria-label="Konyha">
    <button id="cuisine-all" data-act="set" data-k="cuisine" data-v="" aria-pressed="${!cur}"><span class="cuis-symbol">${icon('receptek')}</span><span>Minden konyha</span></button>
    ${cl.map((c) => `<button id="cuisine-${c.id}" data-act="set" data-k="cuisine" data-v="${c.id}" aria-pressed="${c.id === ui.cuisine}">${c.cover ? thumb(c.cover, 'cuis-ph') : ''}<span>${c.name}</span></button>`).join('')}</div></section>`;
  const seg = (name, label, val, opts) => `<div class="seg" role="group" aria-label="${label}">${opts.map(([v, l]) => `<button id="recipe-${name}-${v || 'all'}" data-act="set" data-k="${name}" data-v="${v}" aria-pressed="${String(val) === String(v)}">${l}</button>`).join('')}</div>`;
  const filterCount = [ui.meal, ui.tag, ui.time, ui.onlyPantry, ui.showBanned].filter(Boolean).length;
  const title = cur ? (cur.country ? `${cur.name} konyha` : cur.name) : 'Recepttár';
  return `<header class="library-hero"><div><p>${cur ? `${cur.count} recept` : `${all().length} recept · ${countries} ország`}</p><h1>${title}</h1><div class="library-actions"><a class="btn" href="${menuUrl(cur?.country ? cur.id : '')}">Országmenük ${icon('nyil')}</a><a class="btn" href="#/tanyer">Saját étel</a></div></div>
    ${banner('receptek', cur?.cover?.id || 'csicseri-salata')}</header>
    <section class="filters recipe-tools" aria-label="Receptszűrők">
      <div class="bar-fields world-fields"><label class="field world-search"><span class="sr">Keresés névre, konyhára vagy alapanyagra</span>${icon('kereses')}<input type="search" id="q" value="${esc(ui.q)}" placeholder="Étel, konyha vagy alapanyag" autocomplete="off"></label>
      <label class="field"><span class="sr">Ország vagy konyha</span><select id="recipe-country"><option value="">Minden ország</option>${cuisineOptions(cl, cur?.id)}</select></label>
      <label class="field"><span class="sr">Rendezés</span><select id="sort">${[['featured', 'Ajánlott'], ['new', 'Legújabb'], ['p', 'Fehérjedús'], ['ratio', 'Fehérje / kcal'], ['c', 'Kevesebb szénh.'], ['kcal', 'Kevesebb kcal'], ['ft', 'Alacsonyabb ár'], ['time', 'Gyorsabb'], ['pantry', 'Kamra szerint']].map(([v, l]) => `<option value="${v}"${ui.sort === v ? ' selected' : ''}>${l}</option>`).join('')}</select></label></div>
      <details class="recipe-refine"${$('.recipe-refine')?.open ? ' open' : ''}><summary>Szűrők${filterCount ? ` (${filterCount})` : ''}</summary>
      <div class="recipe-tools-groups">
        ${seg('meal', 'Étkezés', ui.meal, [['', 'Minden étkezés'], ...SLOTS.map((s) => [s, SLOT_NAMES[s]])])}
        ${seg('tag', 'Fogás', ui.tag, [['', 'Minden fogás'], ['desszert', 'Desszert'], ['buli', 'Bulisnack']])}
        ${seg('time', 'Elkészítési idő', ui.time, [[0, 'Bármennyi idő'], [15, '≤ 15 perc'], [30, '≤ 30 perc']])}
      </div>
      <div class="recipe-tools-checks"><label class="check"><input id="recipe-pantry" type="checkbox" data-act="toggle" data-k="onlyPantry"${ui.onlyPantry ? ' checked' : ''}> Legfeljebb 2 alapanyag hiányzik</label>
      ${banned ? `<label class="check"><input id="recipe-banned" type="checkbox" data-act="toggle" data-k="showBanned"${ui.showBanned ? ' checked' : ''}> Kizártak mutatása (${banned})</label>` : ''}</div></details>
    </section>
    ${strip}
    <div class="collection-strip" role="group" aria-label="Válogatások">${COLLECTIONS.map(([id, name]) => `<button class="btn" data-act="collection" data-v="${id}" id="collection-${id || 'all'}" aria-pressed="${ui.collection === id}">${name}</button>`).join('')}</div>
    <div class="library-results"><h2>${collection[0] ? collection[1] : 'Receptek'}</h2><p class="count" role="status">${list.length} találat</p>${favoriteFilter('recipe')}</div>
    ${list.length ? `<ul class="cards catalog-cards">${list.slice(0, ui.recipeLimit).map(card).join('')}</ul>
    ${list.length > ui.recipeLimit ? `<div class="library-more"><button id="recipes-more" class="btn" data-act="moreRecipes">További receptek</button><small>${ui.recipeLimit} / ${list.length} recept</small></div>` : ''}` : `<p class="empty">${ui.recipeFavorites && !S.favoriteRecipes.length ? 'A receptek adatlapjáról mentheted a kedvenceidet.' : 'Nincs a szűrőknek megfelelő recept.'}</p>`}`;
}

function card({ r, m, w }) {
  const cuisine = CUISINES[r.cuisine];
  const ingredients = !r.img ? [...r.items].sort((a, b) => b[1] - a[1]).slice(0, 2).map(([id]) => ING[id].name).join(' · ') : '';
  return `<li class="card recipe-tile${r.img ? '' : ' recipe-tile-text'}${w.length ? ' is-banned' : ''}"><a href="${recipeUrl(r.id)}">${r.img ? `<div class="card-ph">${thumb(r)}</div>` : ''}
    <div class="card-b"><p class="recipe-tile-origin">${esc(cuisine?.name || 'Saját recept')}${r.time ? ` <span aria-hidden="true">·</span> ${r.time} perc` : ''}</p><h3>${esc(r.name)}</h3>${ingredients ? `<p class="recipe-tile-ingredients">${esc(ingredients)}</p>` : ''}<p class="tile-meta"><span>${num(m.kcal)} kcal</span><span>${num(m.p)} g fehérje</span></p>${w.length ? `<p class="warn">Kizárva: ${esc(w[0])}</p>` : ''}</div></a>${favoriteButton('recipe', r.id, `${r.name} · kedvenc`)}</li>`;
}

function pairingTiles(drinks) {
  return drinks.length ? `<ul class="pairing-tiles">${drinks.map((item) => `<li><button data-act="drinkopen" data-id="${esc(item.id)}"><span class="pairing-kind">${item.kind === 'mentes' ? 'Alkoholmentes' : 'Koktél'}</span><strong>${esc(item.name)}</strong><small>${num(item.kcal)} kcal · ${num(item.c)} g szénh.</small></button></li>`).join('')}</ul>` : '';
}

const eligibleMenuRecipes = (country) => all().filter((recipe) => recipe.cuisine === country && !why(recipe).length);

function viewMenus(country) {
  const countries = cuisineList(RECIPES).filter((cuisine) => cuisine.country);
  const selected = countries.find((cuisine) => cuisine.id === country) || countries[0];
  if (!selected) return '<h1>Országmenük</h1><p class="empty">Nincs választható ország.</p>';
  const eligible = eligibleMenuRecipes(selected.id);
  const byRecipe = new Map(eligible.map((recipe) => [recipe.id, recipe]));
  const saved = S.countryMenus[selected.id];
  if (ui.menuDraft?.country !== selected.id || !validCountryMenu(ui.menuDraft.ids, byRecipe)) {
    ui.menuDraft = { country: selected.id, ids: validCountryMenu(saved, byRecipe) ? [...saved] : suggestCountryMenu(eligible) };
  }
  const ids = ui.menuDraft.ids;
  const matchesSaved = ids.length && saved?.every((id, i) => ids[i] === id);
  const options = [...eligible].sort((a, b) => a.name.localeCompare(b.name, 'hu'));
  const meals = ids.length ? COURSES.map(({ name, id }, index) => {
    const recipe = byRecipe.get(ids[index]);
    return `<section class="menu-course"><a href="${recipeUrl(recipe.id)}">${thumb(recipe, 'menu-course-photo')}<strong>${esc(recipe.name)}</strong></a>
      <label class="field"><span>${name}</span><select name="${id}" id="menu-${id}" data-menu-index="${index}">${options.map((r) => `<option value="${esc(r.id)}"${r.id === recipe.id ? ' selected' : ''}>${esc(r.name)}</option>`).join('')}</select></label></section>`;
  }).join('') : '';
  const savedMenus = countries.filter((cuisine) => S.countryMenus[cuisine.id]);
  return `<header class="library-hero menu-index-hero"><div><p>Három fogás egy konyhából</p><h1>Országmenük</h1><div class="library-actions"><a class="btn" href="${catalogUrl(selected.id)}">${selected.name} receptek ${icon('nyil')}</a></div></div>${banner('menuk', selected.cover?.id)}</header>
    <section class="panel menu-panel"><div class="panel-h"><h2>${selected.name} menü</h2><label class="field"><span class="sr">Ország az étlaphoz</span><select id="menu-country">${cuisineOptions(countries, selected.id)}</select></label></div>
      ${ids.length ? `<form data-form="countrymenu" data-country="${selected.id}"><div class="menu-courses">${meals}</div><div class="acts"><button class="btn btn-primary"${matchesSaved ? ' disabled' : ''}>Menü mentése</button>${matchesSaved ? '<span class="menu-saved">Mentett menü</span>' : ''}</div></form>
      <section class="menu-pairings" aria-label="Ital a főfogáshoz"><h3>Ital a főfogáshoz</h3>${pairingTiles(catalogPairings(byRecipe.get(ids[1]), ING, DRINKS))}</section>
      ${matchesSaved ? `<div class="guest-invitation"><div><h3>Vendégeket vársz?</h3><p class="muted">Készíts menükártyát és bevásárlólistát ehhez a menühöz.</p></div><a class="btn btn-primary" href="${guestUrl(selected.id)}">Vendégmenü ${icon('nyil')}</a></div>` : ''}` : '<p class="empty">A háromfogásos menühöz legalább három, a beállításaidnak megfelelő recept kell. Próbálj másik országot.</p>'}</section>
    ${savedMenus.length ? `<section class="panel"><h2>Mentett menüid</h2><div class="acts">${savedMenus.map((cuisine) => `<a class="btn" href="${menuUrl(cuisine.id)}">${cuisine.name} menü</a>`).join('')}</div></section>` : ''}`;
}

function getGuestMenu(country, query = '') {
  const cuisine = Object.hasOwn(CUISINES, country) ? CUISINES[country] : null;
  const available = countryRecipes.get(country);
  if (!cuisine?.country || !available) return null;
  if (query) {
    const shared = readGuestMenu(new URLSearchParams(query), available);
    return shared ? { ...shared, country, cuisine, shared: true } : null;
  }
  const ids = S.countryMenus[country];
  if (!validCountryMenu(ids, new Set(eligibleMenuRecipes(country).map((recipe) => recipe.id)))) return null;
  const settings = S.guestSettings[country] || { title: '', guests: 4 };
  return { ...settings, ids, country, cuisine, shared: false };
}

function guestMenuCard(menu) {
  const recipes = byId(), mainRecipe = recipes[menu.ids[1]], title = menu.title || `${menu.cuisine.name} vendégmenü`;
  const drinks = catalogPairings(mainRecipe, ING, DRINKS);
  return `${mainRecipe.img ? thumb(mainRecipe, 'guest-cover') : ''}
    <div class="guest-paper"><header><p class="guest-note">${esc(menu.cuisine.country)} · ${menu.guests} fő</p><h1>${esc(title)}</h1></header>
      <ol class="guest-courses">${COURSES.map(({ name }, index) => {
        const recipe = recipes[menu.ids[index]];
        return `<li><span>${name}</span><a href="${recipeUrl(recipe.id)}?adag=${menu.guests}">${esc(recipe.name)}</a></li>`;
      }).join('')}</ol>
      ${drinks.length ? `<section class="guest-drinks" aria-label="Ital a főfogáshoz"><h2>Ital a főfogáshoz</h2><ul>${drinks.map((drink) => `<li><span>${drink.kind === 'mentes' ? 'Alkoholmentes' : 'Koktél'}</span><button data-act="drinkopen" data-id="${esc(drink.id)}">${esc(drink.name)}</button><strong class="guest-print-drink">${esc(drink.name)}</strong></li>`).join('')}</ul></section>` : ''}
    </div>`;
}

function guestIngredients(menu) {
  const [reggeli, ebed, vacsora] = menu.ids;
  return listFor([{ reggeli, ebed, vacsora }], byId(), menu.guests);
}

function guestShopping(items) {
  const { buy, check, home } = splitList(items);
  const rows = (items) => `<ul class="guest-ingredients">${items.map(({ id, name, grams }) => `<li data-guest-ingredient="${esc(id)}"><span>${esc(name)}</span><b>${esc(fmtAmount(grams, ING[id]))}</b></li>`).join('')}</ul>`;
  return `<p class="muted">${buy.length ? `${buy.length} bevásárolandó alapanyag` : 'A kamra alapján minden vásárolandó alapanyag megvan.'}</p>
    ${buy.length ? rows(buy) : ''}${check.length ? `<details><summary>Alapkészlet ellenőrzése (${check.length})</summary>${rows(check)}</details>` : ''}
    ${home.length ? `<details><summary>Otthon megvan (${home.length})</summary>${rows(home)}</details>` : ''}`;
}

function viewGuestMenu(country, query) {
  const menu = getGuestMenu(country, query);
  if (!menu) return `<section class="panel"><h1>Vendégmenü</h1><p class="muted">${query ? 'Ez a menülink hiányos vagy érvénytelen.' : 'Állíts össze és ments el egy háromfogásos országmenüt.'}</p><a href="${menuUrl(Object.hasOwn(CUISINES, country) ? country : '')}">Országmenük</a></section>`;
  return `<div class="guest-heading no-print"><a href="${menuUrl(country)}">← Országmenük</a>${menu.shared ? '<button class="btn" data-act="print">Menükártya nyomtatása</button>' : ''}</div>
    <div class="guest-layout${menu.shared ? ' guest-layout-shared' : ''}"><article class="guest-card" id="guest-menu-card">${guestMenuCard(menu)}</article>
    ${menu.shared ? '' : `<aside class="guest-sidebar no-print" data-guest-country="${country}"><section class="panel guest-controls">
      <h2>Vendégmenü beállításai</h2>
      <label class="field"><span>Menü címe</span><input id="guest-title" type="text" maxlength="70" value="${esc(menu.title)}" placeholder="${esc(menu.cuisine.name)} vendégmenü"></label>
      <label class="field"><span>Vendégek száma</span><input id="guest-count" type="number" min="1" max="${MAX_MENU_GUESTS}" step="1" inputmode="numeric" value="${menu.guests}"></label>
      <div class="acts"><button class="btn btn-primary" data-act="shareGuest">Menülink másolása</button><button class="btn" data-act="print">Nyomtatás</button></div>
      <label class="field" id="guest-link-field" hidden><span>Másolható menülink</span><input type="url" id="guest-link" readonly></label></section>
      <section class="panel guest-shopping"><div class="panel-h"><h2>Bevásárlólista</h2><button class="btn" data-act="copyGuestList" id="guest-list-copy">Lista másolása</button></div>
        <div id="guest-shopping-content">${guestShopping(guestIngredients(menu))}</div>
        <label class="field" id="guest-list-field" hidden><span>Másolható bevásárlólista</span><textarea id="guest-list-text" rows="7" readonly></textarea></label>
      </section></aside>`}</div>`;
}

function viewRecipe(id) {
  const recipes = byId(), r = Object.hasOwn(recipes, id) ? recipes[id] : undefined;
  if (!r) return `<header class="head"><div><h1>Nincs ilyen recept</h1><p class="lead"><a href="#/receptek">Vissza a receptekhez</a></p></div></header>`;
  const m = mac(r), w = why(r), p = pantry(), n = ui.servings ?? nPortions();
  const rows = r.items.map(([iid, g]) => {
    const i = ING[iid], src = sources(i);
    return `<li class="${p.has(iid) ? 'is-home' : ''}"><div class="ing-r"><span class="ing-n">${em(i.emoji)} ${esc(i.name)}${p.has(iid) ? ' <span class="tag">otthon van</span>' : ''}</span><span class="ing-a">${i.cat === 'fuszer' && g <= 3 ? 'ízlés szerint' : esc(fmtAmount(g * n, i))}</span></div>
      <details><summary>Hol kapható?</summary><p class="src">${src.online.map((o) => `<a href="${esc(o.url)}" target="_blank" rel="noopener noreferrer">${esc(o.name)} ${icon('kulso')}</a>`).join('')}</p><p class="muted">Személyesen: ${esc(src.offline.join(', '))}.</p></details></li>`;
  }).join('');
  const photoId = recipePhotoId(r.id);
  const ownPhoto = drinkPhotos.get(photoId);
  const photo = ownPhoto || (r.img && `assets/img/${r.img.file}`);
  const dr = r.custom ? null : drinkFor(r, ING);
  const pairings = r.custom ? [] : catalogPairings(r, ING, DRINKS);
  const drink = dr ? `<details class="drink"><summary>Mit igyunk hozzá?</summary>
    ${pairingTiles(pairings)}
    <dl><dt>Alkoholmentes alternatíva</dt><dd>${esc(dr.na)}</dd>${dr.alc ? `<dt>Másik ital</dt><dd>${esc(dr.alc)}</dd>` : ''}</dl><p class="muted">${esc(dr.note)}</p></details>` : '';
  const video = r.video ? `<a class="btn" href="${esc(r.video.url)}" target="_blank" rel="noopener noreferrer">${icon('video')} ${r.video.title ? 'Elkészítési videó a YouTube-on' : 'Videók keresése a YouTube-on'}</a><p class="src insp"><span class="muted">Inspiráció:</span> <a href="https://www.tiktok.com/search?q=${encodeURIComponent(r.name)}" target="_blank" rel="noopener noreferrer">TikTok ${icon('kulso')}</a><a href="https://www.pinterest.com/search/pins/?q=${encodeURIComponent(r.name)}" target="_blank" rel="noopener noreferrer">Pinterest ${icon('kulso')}</a></p>${r.video.title ? `<p class="muted vid">„${esc(r.video.title)}” – ${esc(r.video.channel)}</p>` : ''}` : '';
  return `<article class="recipe"><p class="back"><a href="${catalogUrl(ui.cuisine)}">← Receptek</a></p>
    <header class="recipe-cover${photo ? ' recipe-cover-photo' : ''}">${photo ? `<img class="recipe-masthead-photo" src="${esc(photo)}" alt="${esc(ownPhoto ? r.name : r.img.alt || r.name)}" ${recipeImageAttrs(ownPhoto ? null : r.img, '(max-width: 950px) 100vw, 960px')} fetchpriority="high">` : ''}<div class="recipe-cover-copy"><p class="recipe-cover-note">${CUISINES[r.cuisine]?.country ? `${CUISINES[r.cuisine].name} konyha · ` : ''}${r.meals.map((s) => SLOT_NAMES[s]).join(' · ')}</p><h1>${esc(r.name)}</h1>
      <ul class="recipe-facts">${r.time ? `<li>${icon('ido')} ${r.time} perc</li>` : ''}<li>${num(m.kcal)} kcal / adag</li><li>${num(m.p)} g fehérje / adag</li></ul>
      <div class="acts recipe-actions no-print">${r.steps.length ? `<button id="recipe-cook" class="btn btn-primary" data-act="cook" data-id="${esc(r.id)}">${S.cookDraft?.id === r.id ? 'Főzés folytatása' : 'Főzőmód'}</button>` : ''}${favoriteButton('recipe', r.id)}<label class="btn photo-upload">Saját ételfotó<input class="sr" id="recipe-photo-file" data-id="${esc(r.id)}" type="file" accept="image/jpeg,image/png,image/webp,image/avif"${pendingPhotos.has(photoId) ? ' disabled' : ''}></label>${ownPhoto ? `<button class="btn btn-quiet" data-act="recipephotoremove" data-id="${esc(r.id)}">Saját fotó eltávolítása</button>` : ''}${r.custom ? '' : `<button class="btn btn-quiet" data-act="shareRecipe" data-id="${esc(r.id)}">Link másolása</button>`}<button class="btn btn-quiet" data-act="print">Nyomtatás</button></div>
      ${r.custom ? '' : '<label class="field recipe-link-field no-print" id="recipe-link-field" hidden><span>Másolható receptlink</span><input id="recipe-link" type="url" readonly></label>'}</div></header>
    ${w.length ? `<div class="alert no-print" role="note"><strong>Nem fér bele a profilodba.</strong><ul>${w.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>` : ''}
    <section class="panel recipe-overview" aria-label="Tápérték és heti terv">
      <div class="recipe-nutrition"><h2>Tápérték egy adagra</h2><div class="macro">${donut(m, 104)}${legend(m)}</div></div>
      <div class="recipe-planning"><h2>Heti terv</h2>
      <p class="price">${em('🛒')} Becsült alapanyagár: <b>≈ ${ft(cost(r))}</b> adagonként, <b>≈ ${ft(cost(r) * n)}</b> ${num(n, 2)} adagra</p>
      <form class="addplan" data-form="addplan" data-id="${esc(r.id)}"><label class="field"><span>Nap</span><select name="d">${DAYS.map((d, i) => `<option value="${i}">${d}</option>`).join('')}</select></label>
        <label class="field"><span>Étkezés</span><select name="s">${r.meals.map((s) => `<option value="${s}">${SLOT_NAMES[s]}</option>`).join('')}</select></label><button class="btn btn-primary">Hozzáadás a heti tervhez</button><button type="button" class="btn" data-act="eat" data-id="${esc(r.id)}">Megettem ma</button></form></div></section>
    <div class="cols"><section class="panel"><div class="panel-h"><h2>Hozzávalók</h2>
        <div class="stepper" role="group" aria-label="Adagok száma"><button data-act="serv" data-v="-0.25" aria-label="Kevesebb adag">−</button><output>${num(n, 2)} adag</output><button data-act="serv" data-v="0.25" aria-label="Több adag">+</button></div></div>
        <ul class="ings">${rows}</ul>${r.custom ? `<button class="btn btn-quiet" data-act="delcustom" data-id="${esc(r.id)}">Saját étel törlése</button>` : ''}</section>
      <section class="panel"><h2>Elkészítés</h2>${r.steps.length ? `<ol class="steps">${r.steps.map((s) => `<li>${esc(s)}</li>`).join('')}</ol>` : '<p class="muted">Saját összeállítás, elkészítési leírás nélkül.</p>'}${video}${drink}${r.source ? `<p><a href="${esc(r.source)}" target="_blank" rel="noopener noreferrer">Importált recept forrása</a></p>` : ''}
        ${ownPhoto ? '<p class="credit">Saját fotó · ezen az eszközön tárolva</p>' : r.img?.origin === 'ai' ? '<p class="credit">AI-generált ételillusztráció · OpenAI</p>' : r.img ? `<p class="credit">Fotó: ${esc(r.img.author)}, ${esc(r.img.license)}, <a href="${esc(r.img.source)}" target="_blank" rel="noopener noreferrer">Wikimedia Commons</a>. A kép illusztráció, az étel ettől eltérhet.</p>` : ''}</section></div></article>`;
}

let cookTicker;
const timeLeft = (endsAt) => Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));

function refreshCookTimer() {
  const endsAt = S.cookDraft?.endsAt;
  if (!endsAt) return;
  const seconds = timeLeft(endsAt), output = $('#cook-timer-display');
  if (output) {
    output.textContent = seconds ? `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}` : 'Lejárt';
    output.classList.toggle('is-done', !seconds);
    if (!seconds) $('[data-act=cookTimerClear]').textContent = 'Törlés';
  }
  if (!seconds && cookTicker !== undefined) {
    clearInterval(cookTicker);
    cookTicker = undefined;
    toast('Lejárt a konyhai időzítő.');
  }
}

function scheduleCookTimer() {
  clearInterval(cookTicker);
  cookTicker = undefined;
  if (S.cookDraft?.endsAt && timeLeft(S.cookDraft.endsAt)) cookTicker = setInterval(refreshCookTimer, 1000);
}

function showCookStep(recipe, index) {
  const dlg = $('#dlg');
  const draft = S.cookDraft;
  if (draft?.id !== recipe?.id || !recipe?.steps[index]) return;
  const ingredientsOpen = dlg.open && $('.cook-ingredients', dlg)?.open;
  const active = dlg.open ? document.activeElement?.id : null;
  const first = index === 0, last = index === recipe.steps.length - 1;
  chefRecognition?.abort();
  window.speechSynthesis?.cancel();
  const step = recipe.steps[index];
  const minutes = Number(step.match(/(?<![\d,.])(\d{1,3})(?:\s*[-–]\s*\d{1,3})?\s*perc(?:ig|et)?\b/iu)?.[1]);
  const suggested = minutes >= 1 && minutes <= 180 ? minutes : 5;
  const button = (step, text, cls = '') => `<button class="btn ${cls}" data-act="cook" data-id="${esc(recipe.id)}" data-step="${step}" data-cook-direction="${step < index ? 'previous' : 'next'}">${text}</button>`;
  dlg.innerHTML = `<form method="dialog" class="dlg-h"><h2 id="dlg-title">${esc(recipe.name)}</h2><button class="icon-btn" aria-label="Bezárás">${icon('x')}</button></form>
    <div class="dlg-b cook-mode">
      <div class="cook-mode-progress"><span>${index + 1} / ${recipe.steps.length}. lépés</span><progress max="${recipe.steps.length}" value="${index + 1}" aria-label="Elkészítési lépés"></progress></div>
      <p class="cook-mode-step" id="cook-mode-step" tabindex="-1">${esc(step)}</p><div class="acts no-print"><button class="btn" id="chef-read" type="button">Lépés felolvasása</button><button class="btn" id="chef-stop" type="button">Felolvasás leállítása</button><button class="btn" id="chef-voice" type="button">Hangparancs</button></div><p class="muted">Hangparancsok: következő, előző, felolvasás. A beszédfelismerés böngészőfüggő, és külső beszédfelismerő szolgáltatást használhat.</p><p id="chef-status" class="muted" role="status"></p>
      <div class="cook-timer">${draft.endsAt
        ? `<span><small>Időzítő · ${draft.timerStep + 1}. lépés</small><strong id="cook-timer-display" role="timer" aria-label="Hátralévő idő"></strong></span><button class="btn" data-act="cookTimerClear">${timeLeft(draft.endsAt) ? 'Leállítás' : 'Törlés'}</button>`
        : `<form data-form="cookTimer"><label class="field"><span>Időzítő (perc)</span><input id="cook-minutes" name="minutes" type="number" min="1" max="180" inputmode="numeric" step="1" value="${suggested}" required></label><button class="btn">Indítás</button></form>`}</div>
      <details class="cook-ingredients"${ingredientsOpen ? ' open' : ''}><summary>Hozzávalók · ${num(draft.servings, 2)} adag</summary><ul>${recipe.items.map(([id, grams]) => {
        const ingredient = ING[id];
        const amount = ingredient.cat === 'fuszer' && grams <= 3 ? 'ízlés szerint' : fmtAmount(grams * draft.servings, ingredient);
        return `<li><label><input type="checkbox" data-cook-check="${esc(id)}"${draft.checked.includes(id) ? ' checked' : ''}><span>${esc(ingredient.name)}</span><b>${esc(amount)}</b></label></li>`;
      }).join('')}</ul></details>
      <div class="cook-mode-actions">${first ? '' : button(index - 1, 'Előző lépés')}
        ${last ? '<button class="btn btn-primary" data-act="cookDone">Kész</button>' : button(index + 1, 'Következő lépés', 'btn-primary')}</div>
    </div>`;
  if (!dlg.open) dlg.showModal();
  refreshCookTimer();
  (active && document.getElementById(active) || $('#cook-mode-step')).focus();
}

// ---------- Bár és buli ----------
const BAR_SORTS = { '': 'Menüsorrend', name: 'Név szerint', kcal: 'Kalória ↑', c: 'Szénhidrát ↑' };
const FIRST_DRINKS = ['espresso-martini', 'hibiszkuszos-fizz', 'aperol-spritz', 'gin-tonic', 'sotet-gyomberes-rum', 'tom-collins'];
const TASTINGS = {
  citrus: ['Mentás', 'mojito', 'virgin-mojito'],
  gyomber: ['Gyömbéres', 'moscow-mule', 'gyomberes-szoda'],
  tropusi: ['Trópusi', 'pina-colada', 'ananaszos-kokuszos-husito'],
  kesernyes: ['Kesernyés', 'americano', 'rozmaringos-grepfrut-szoda'],
  gyumolcsos: ['Gyümölcsös', 'garibaldi', 'feketeribizlis-citromos-szoda'],
};
const barMatches = () => filterDrinks(ui.drinkFavorites ? DRINKS.filter(({ id }) => S.favoriteDrinks.includes(id)) : DRINKS, ui.barKind, ui.barQuery);
const drinkById = (id) => DRINKS.find((drink) => drink.id === id);
const drinkPhotoSrc = (d) => drinkPhotos.get(d.id) || (d.img ? `assets/img/${d.img.file}` : '');

function drinkImg(d, eager = false) {
  const src = drinkPhotoSrc(d);
  return `<span class="drink-visual drink-visual-${esc(d.kind)}" data-drink-photo="${esc(d.id)}"><img alt="" loading="${eager ? 'eager' : 'lazy'}" width="960" height="768"${src ? ` src="${esc(src)}"` : ' hidden'}><span class="drink-placeholder" aria-hidden="true"${src ? ' hidden' : ''}>${icon('kep')}</span></span>`;
}

const photoButton = (d) => `<button class="btn" data-act="drinkphoto" data-id="${esc(d.id)}" aria-label="Új kép ehhez: ${esc(d.name)}">${icon('kep')} Új kép</button>`;

function drinkCard(d, index) {
  return `<li class="drinkc drinkc-${esc(d.kind)}"><button class="drink-tile" data-act="drinkopen" data-id="${esc(d.id)}">${drinkImg(d, index < FIRST_DRINKS.length)}
    <span class="drink-label"><span class="drink-tile-kind">${d.kind === 'mentes' ? 'Alkoholmentes' : 'Koktél'}</span><strong class="drink-title">${esc(d.name)}</strong><span class="tile-meta drink-tile-meta">${num(d.kcal)} kcal · ${num(d.c)} g szénh.</span></span></button></li>`;
}

function viewTasting() {
  const [, ...ids] = TASTINGS[ui.tasting];
  const drinks = ids.map(drinkById);
  if (drinks.some((drink) => !drink)) return '';
  return `<section class="bar-tasting" aria-labelledby="bar-tasting-title">
    <div><h2 id="bar-tasting-title">Bárkóstoló</h2><p>Két ital hasonló ízvilággal. Az értékek egy pohárra szólnak.</p>
    <div class="tasting-flavors" role="group" aria-label="Ízvilág">${Object.entries(TASTINGS).map(([id, [label]]) => `<button id="tasting-${id}" class="btn" data-act="set" data-k="tasting" data-v="${id}" aria-pressed="${ui.tasting === id}">${label}</button>`).join('')}</div></div>
    <div class="tasting-pair">${drinks.map((drink) => `<button class="tasting-drink" data-act="drinkopen" data-id="${drink.id}">
      ${drinkImg(drink)}<span class="tasting-drink-copy"><small>${drink.kind === 'mentes' ? 'Alkoholmentes' : 'Koktél'}</small><strong>${esc(drink.name)}</strong><span>${num(drink.kcal)} kcal · ${num(drink.c, 1)} g szénh.</span></span></button>`).join('')}</div>
    </section>`;
}

function showDrink(d, random = false) {
  if (!d) return;
  const dlg = $('#dlg');
  const lighter = d.light.kcal < d.kcal || d.light.c < d.c;
  dlg.innerHTML = `<form method="dialog" class="dlg-h"><h2 id="dlg-title">${random ? 'Italajánló' : esc(d.name)}</h2><button class="icon-btn" aria-label="Bezárás">${icon('x')}</button></form>
    <div class="dlg-b drink-detail">${drinkImg(d, true)}${random ? `<h3 class="drink-title">${esc(d.name)}</h3>` : ''}
      <p class="card-meta">${esc(d.base)} · ${esc(d.vibe)}</p>
      <dl class="drink-nutrition"><div><dt>Energia</dt><dd>${num(d.kcal)} <small>kcal</small></dd></div><div><dt>Szénhidrát</dt><dd>${num(d.c)} <small>g</small></dd></div></dl>
      <div class="acts"><button class="btn btn-primary" data-act="drank" data-id="${esc(d.id)}">${icon('plusz')} Naplózom</button>${favoriteButton('drink', d.id)}${photoButton(d)}</div>
      <details><summary>Hozzávalók és elkészítés</summary><ul class="dr-items">${d.items.map((x) => `<li>${esc(x)}</li>`).join('')}</ul><ol class="dr-steps">${d.steps.map((x) => `<li>${esc(x)}</li>`).join('')}</ol>
        ${lighter ? `<div class="drink-light"><strong>Könnyített változat</strong><p>${esc(d.light.tip)}.</p><p>Kb. <b>${num(d.light.kcal)} kcal</b> és ${num(d.light.c)} g szénhidrát</p></div><button class="btn btn-quiet" data-act="drank" data-id="${esc(d.id)}" data-light="1">Könnyített változat a naplóba</button>` : ''}</details>
      ${d.img ? `<p class="credit">Katalógusfotó: ${esc(d.img.author)}, ${esc(d.img.license)}, <a href="${esc(d.img.source)}" target="_blank" rel="noopener noreferrer">Wikimedia Commons</a>.</p>` : ''}</div>`;
  dlg.showModal();
}

async function changeRecipePhoto(id, operation) {
  const key = recipePhotoId(id);
  if (!Object.hasOwn(byId(), id) || pendingPhotos.has(key)) return;
  pendingPhotos.add(key);
  const input = $('#recipe-photo-file');
  if (input?.dataset.id === id) input.disabled = true;
  try {
    const source = await operation(key);
    if (source) drinkPhotos.set(key, source);
    else drinkPhotos.delete(key);
    toast(source ? 'A saját ételfotó mentve.' : 'A saját ételfotó eltávolítva.');
  } catch (error) {
    toast(error instanceof Error ? error.message : 'A képet nem sikerült menteni.');
  } finally {
    pendingPhotos.delete(key);
    if ($('#recipe-photo-file')?.dataset.id === id) {
      render();
      $('#recipe-photo-file').focus({ preventScroll: true });
    }
  }
}

function showDrinkPhoto(d) {
  if (!d) return;
  const dlg = $('#photo-dlg');
  const prompt = `Készíts fotórealisztikus, prémium étlapfotót erről az italról: ${d.name}. Összetevők: ${d.items.join(', ')}. Egyetlen pohár legyen a főtéma, természetes oldalvilágítással, meleg, semleges háttérrel. A pohár férjen bele a középre vágott 5:4-es kompozícióba. Ne legyen szöveg vagy logó.`;
  dlg.dataset.drinkId = d.id;
  dlg.innerHTML = `<form method="dialog" class="dlg-h"><h2 id="photo-title">Új kép</h2><button class="icon-btn" aria-label="Bezárás">${icon('x')}</button></form>
    <div class="dlg-b photo-body"><h3>${esc(d.name)}</h3>${drinkImg(d, true)}
      <a class="btn btn-primary" href="https://chatgpt.com/?q=${esc(encodeURIComponent(prompt))}" target="_blank" rel="noopener noreferrer">Kép kérése a ChatGPT-ben ${icon('kulso')}</a>
      <div class="photo-options"><label class="btn photo-upload">Saját kép feltöltése<input class="sr" id="drink-photo-file" type="file" accept="image/jpeg,image/png,image/webp,image/avif"${pendingPhotos.has(d.id) ? ' disabled' : ''}></label>
        <button class="btn btn-quiet" data-act="photocopy">Képleírás másolása</button></div>
      <textarea id="photo-prompt" aria-label="Képleírás" rows="4" readonly hidden>${esc(prompt)}</textarea>
      <p class="muted">A feltöltött kép ezen az eszközön marad.</p>
      <button class="btn btn-quiet" data-act="photorestore" data-id="${esc(d.id)}"${drinkPhotos.has(d.id) ? '' : ' hidden'}${pendingPhotos.has(d.id) ? ' disabled' : ''}>${d.img ? 'Katalóguskép visszaállítása' : 'Saját kép eltávolítása'}</button><p class="muted" id="photo-status" role="status"></p></div>`;
  dlg.showModal();
}

async function changeDrinkPhoto(id, operation) {
  const drink = drinkById(id), dlg = $('#photo-dlg');
  if (!drink || pendingPhotos.has(id)) return;
  pendingPhotos.add(id);
  const currentDialog = () => dlg.open && dlg.dataset.drinkId === id;
  const setBusy = (busy) => {
    if (!currentDialog()) return;
    $('#drink-photo-file').disabled = busy;
    $('[data-act=photorestore]', dlg).disabled = busy;
  };
  setBusy(true);
  if (currentDialog()) $('#photo-status').textContent = 'Kép feldolgozása…';
  try {
    const src = await operation();
    if (src) drinkPhotos.set(id, src);
    else drinkPhotos.delete(id);
    const url = drinkPhotoSrc(drink);
    for (const media of $$('[data-drink-photo]')) {
      if (media.dataset.drinkPhoto !== id) continue;
      const img = $('img', media);
      if (url) img.src = url;
      else img.removeAttribute('src');
      img.hidden = !url;
      $('.drink-placeholder', media).hidden = Boolean(url);
    }
    if (currentDialog()) {
      $('[data-act=photorestore]', dlg).hidden = !src;
      $('#photo-status').textContent = src ? 'A kép mentve.' : (drink.img ? 'A katalóguskép visszaállt.' : 'A saját kép eltávolítva.');
    }
  } catch (error) {
    if (currentDialog()) $('#photo-status').textContent = error instanceof Error ? error.message : 'A képet nem sikerült menteni.';
  } finally {
    pendingPhotos.delete(id);
    setBusy(false);
  }
}
function viewBar() {
  const list = barMatches(), cover = DRINKS.find((d) => d.id === 'negroni' && d.img);
  const sort = ui.barSort;
  if (sort) list.sort((a, b) => (sort === 'name' ? 0 : a[sort] - b[sort]) || a.name.localeCompare(b.name, 'hu'));
  const pp = partyPlan(ui.guests, ui.hours, ui.cocktailShare);
  const snacks = okRecipes().filter((r) => r.tags?.includes('buli'));
  const stat = (label, value, note) => `<div class="stat"><dt>${label}</dt><dd>${value}<small>${note}</small></dd></div>`;
  const step = (k, label, v, unit) => `<div class="pp-s"><span>${label}</span><div class="stepper" role="group" aria-label="${label}"><button id="party-${k}-less" data-act="party" data-k="${k}" data-v="-1" aria-label="${label} csökkentése">−</button><output>${v} ${unit}</output><button id="party-${k}-more" data-act="party" data-k="${k}" data-v="1" aria-label="${label} növelése">+</button></div></div>`;
  return `<header class="bar-hero"><div class="bar-hero-copy"><p class="bar-hero-count">${DRINKS.length} koktél és alkoholmentes ital</p><h1>Itallap</h1><button class="btn bar-surprise" data-act="randdrink"${list.length ? '' : ' disabled'}>Lepj meg</button></div>
      ${cover ? `<button class="bar-hero-media" data-act="drinkopen" data-id="${esc(cover.id)}">${drinkImg(cover, true)}<span class="bar-hero-recipe">${esc(cover.name)} ${icon('nyil')}</span></button>` : ''}</header>
    ${viewTasting()}
    <section class="drink-menu" aria-label="Koktélok és alkoholmentes italok">
      <div class="drink-tools"><div class="bar-fields"><label class="field"><span class="sr">Keresés az itallapon</span><input id="bar-query" type="search" value="${esc(ui.barQuery)}" placeholder="Ital vagy hozzávaló" autocomplete="off"></label>
      <label class="field"><span class="sr">Rendezés</span><select id="bar-sort">${Object.entries(BAR_SORTS).map(([v, l]) => `<option value="${v}"${sort === v ? ' selected' : ''}>${l}</option>`).join('')}</select></label></div>
      <div class="seg drink-types" role="group" aria-label="Italfajta">${Object.entries(DRINK_KINDS).map(([v, l]) => `<button id="drink-kind-${v || 'all'}" data-act="set" data-k="barKind" data-v="${v}"${v === 'light' ? ' aria-label="Legfeljebb 3 g szénhidrát"' : ''} aria-pressed="${ui.barKind === v}">${l}</button>`).join('')}</div>
      ${ui.barKind === 'light' ? '<p class="muted">Akkor is itt találod az italt, ha a könnyített változata fér bele a 3 g-os határba.</p>' : ''}</div>
      <div class="bar-index"><p class="count" role="status">${list.length} ital</p><div class="bar-links">${favoriteFilter('drink')}<button data-act="partyjump" aria-controls="bar-party">Bulikalkulátor ↓</button></div></div>
      ${list.length ? `<ul class="cards drink-cards">${list.map(drinkCard).join('')}</ul>` : `<p class="empty">${ui.drinkFavorites && !S.favoriteDrinks.length ? 'Az italok adatlapjáról mentheted a kedvenceidet.' : 'Nincs találat. Próbálj másik hozzávalót vagy italfajtát.'}</p>`}</section>
    <section class="panel party" id="bar-party" tabindex="-1" aria-labelledby="bar-party-title"><h2 id="bar-party-title">Bulikalkulátor</h2><p class="muted">Becsült mennyiség a vendégek száma, az időtartam és az italok megoszlása alapján.</p>
      <div class="pp">${step('guests', 'Vendégek', ui.guests, 'fő')}${step('hours', 'Időtartam', ui.hours, 'óra')}
        <label class="field"><span>Alkoholmentes italok aránya</span><select id="party-share">${[1, .75, .5, .25, 0].map((share) => `<option value="${share}"${share === ui.cocktailShare ? ' selected' : ''}>${num((1 - share) * 100)}%</option>`).join('')}</select></label></div>
      <dl class="stats">${stat('Ital összesen', `${pp.drinks} pohár`, 'Az első órában fejenként 2, utána óránként 1.')}${stat('Koktél és alkoholmentes', `${pp.cocktails} + ${pp.alcoholFree} pohár`, `${pp.bottles} üveg töményital, ha koktélonként 5 cl fogy.`)}${stat('Jég', `${pp.iceKg} kg`, 'Hűtéshez és a poharakba.')}${stat('Lime vagy citrom', `${pp.limes} db`, 'Négy italonként egy.')}${stat('Víz', `${pp.waterL} liter`, 'Fejenként óránként egy pohár.')}${stat('Falatok', `${pp.bites} db`, `${pp.snackKinds} féle snackből.`)}</dl></section>
    <section class="panel"><div class="panel-h"><h2>${em('🥨')} Bulisnackek a recepttárból</h2><button class="btn" data-act="partytag">Mind megnézem</button></div>
      ${snacks.length ? `<ul class="cooklist">${snacks.map((r) => { const m = mac(r); return `<li><a href="#/recept/${esc(r.id)}">${thumb(r, 'slot-ph')}<span class="slot-t"><span class="slot-n">${esc(r.name)}</span><span class="slot-m">${num(m.kcal)} kcal · ${num(m.p)} g fehérje · ${num(m.c)} g szénh.</span></span></a></li>`; }).join('')}</ul>` : '<p class="muted">A mostani kizárásaid mellett nincs választható bulisnack.</p>'}</section>
    <div class="alert" role="note"><strong>Fogyaszd felelősséggel.</strong> Az alkoholos italok 18 éven felülieknek valók; vezetés előtt, várandósan és gyógyszer mellett ne igyál. A kalória- és szénhidrátértékek hozzávetőlegesek, az adagtól és a márkától függnek.</div>`;
}

// ---------- Kamra ----------
function viewPantry() {
  const p = pantry(), q = ui.pq.trim().toLocaleLowerCase('hu');
  const stockCheck = (r) => {
    const required = new Map();
    for (const [id, grams] of r.items) required.set(id, (required.get(id) || 0) + grams * nPortions());
    const short = [], unknown = [], dated = [];
    for (const [id, grams] of required) {
      if (!p.has(id)) continue;
      const item = S.pantryDetails?.[id];
      if (item?.expiry && item.expiry <= today()) dated.push(id);
      if (item?.grams == null) unknown.push(id);
      else if (item.grams < grams) short.push(id);
    }
    return { short, unknown, dated };
  };
  const cook = S.pantry.length ? okRecipes().map((r) => ({ r, m: mac(r), pm: pantryMatch(r, p, ING), stock: stockCheck(r) })).filter((x) => x.pm.have.length).sort((a, b) => a.stock.dated.length - b.stock.dated.length || (a.pm.missing.length + a.stock.short.length) - (b.pm.missing.length + b.stock.short.length) || a.stock.unknown.length - b.stock.unknown.length || b.pm.ratio - a.pm.ratio).slice(0, 8) : [];
  const cats = Object.keys(CATS).map((c) => {
    const items = INGS.filter((i) => i.cat === c && (!q || i.name.toLocaleLowerCase('hu').includes(q)));
    if (!items.length) return '';
    return `<fieldset class="cat"><legend>${catName(c)}</legend><ul>${items.map((i) => `<li><label class="check"><input type="checkbox" data-act="pantry" data-id="${i.id}"${p.has(i.id) ? ' checked' : ''}> ${em(i.emoji)} ${esc(i.name)}</label></li>`).join('')}</ul></fieldset>`;
  }).join('');
  return `<header class="head">${banner('kamra')}<div><p class="eyebrow">Kamra</p><h1>Mi van otthon?</h1><p class="lead">Jelöld be, ami megvan. A receptek ehhez igazodva rangsorolódnak, a bevásárlólistáról pedig lekerül, amit nem kell megvenni. A fűszerek és az olívaolaj alapkészletnek számítanak.</p></div>
      <div class="acts"><button class="btn btn-quiet" data-act="clearpantry">Kamra ürítése</button></div></header>
    <section class="panel"><h2>Smart Fridge · Készletáttekintés</h2><p class="lead">${p.size} megjelölt alapanyag</p><p class="muted">A megadott mennyiségeket az ajánló a háztartás adagjaihoz igazítja. A hiányzó mennyiségadat nem jelent elegendő készletet.</p><div class="acts"><a class="btn" href="#/receptek">Összes recept</a><a class="btn" href="#/mealprep">Meal Prep Studio</a><a class="btn" href="#/premium">Konyhai stúdiók</a><a class="btn btn-quiet" href="#/lista">Bevásárlólista</a></div>${p.size ? `<ul class="stock-list">${[...p].filter(id => ING[id]).map(id => `<li><strong>${esc(ING[id].name)}</strong><label class="field"><span>Mennyiség (g)</span><input type="number" min="1" max="100000" step="any" data-act="stockgrams" data-id="${esc(id)}" value="${esc(String(S.pantryDetails?.[id]?.grams ?? ''))}"></label><label class="field"><span>Lejárati dátum</span><input type="date" data-act="stockexpiry" data-id="${esc(id)}" value="${esc(S.pantryDetails?.[id]?.expiry || '')}"></label><p class="miss stock-expiry-warning"${S.pantryDetails?.[id]?.expiry && S.pantryDetails[id].expiry <= today() ? '' : ' hidden'}>A megadott dátum elérkezett vagy elmúlt. Ellenőrizd a csomagolást.</p></li>`).join('')}</ul>` : '<p class="muted">Még nincs megjelölt alapanyag.</p>'}</section>
    <section class="panel" id="pantry-recommendations"><h2>Ebből főzhetsz</h2>${cook.length ? `<ul class="cooklist">${cook.map(({ r, m, pm, stock }) => `<li><a href="#/recept/${esc(r.id)}">${thumb(r, 'slot-ph')}<span class="slot-t"><span class="slot-n">${esc(r.name)}</span>
        <span class="slot-m">${num(m.kcal)} kcal · ${num(m.p)} g fehérje</span><span class="${pm.missing.length ? 'miss' : 'have'}">${pm.missing.length ? `Hiányzik: ${esc(pm.missing.map((x) => ING[x].name).join(', '))}` : 'Minden szükséges alapanyag meg van jelölve'}</span>${stock.short.length ? `<span class="miss">Kevés: ${esc(stock.short.map(id => ING[id].name).join(', '))}</span>` : ''}${stock.unknown.length ? `<span class="muted">Mennyiség nincs megadva: ${esc(stock.unknown.map(id => ING[id].name).join(', '))}</span>` : ''}${stock.dated.length ? `<span class="miss">Dátum ellenőrizendő: ${esc(stock.dated.map(id => ING[id].name).join(', '))}</span>` : ''}</span></a></li>`).join('')}</ul>` : '<p class="muted">Jelölj be néhány alapanyagot, és itt megjelennek a belőlük elkészíthető ételek.</p>'}</section>
    <label class="field"><span>Alapanyag keresése</span><input type="search" id="pq" value="${esc(ui.pq)}" autocomplete="off"></label>
    <div class="cats">${cats || '<p class="empty">Nincs ilyen alapanyag.</p>'}</div>`;
}

// ---------- Tányér (saját kombináció) ----------
function viewPlate() {
  const m = S.plateDraft.items.length ? macrosOf(S.plateDraft.items, ING) : zero();
  const opts = Object.keys(CATS).filter((c) => c !== 'fuszer').map((c) => `<optgroup label="${CATS[c]}">${INGS.filter((i) => i.cat === c).map((i) => `<option value="${i.id}">${i.emoji} ${esc(i.name)}</option>`).join('')}</optgroup>`).join('');
  const t = targets(), meal = { kcal: t.kcal / 3.5, p: t.p / 3.5, c: t.c / 3.5, f: t.f / 3.5 };
  return `<header class="head">${banner('tanyer')}<div><p class="eyebrow">Tányér</p><h1>Rakd össze a saját ételed</h1><p class="lead">Válassz alapanyagokat és mennyiséget; a makrók menet közben frissülnek. A mentett étel bekerül a receptek közé, és a heti tervbe is betehető.</p></div></header>
    <div class="cols"><section class="panel"><h2>Alapanyagok</h2>
        <form class="addrow" data-form="plateadd"><label class="field grow"><span>Alapanyag</span><select name="id">${opts}</select></label><label class="field"><span>Gramm</span><input name="g" type="number" min="1" max="2000" step="1" value="100" inputmode="numeric" required></label><button class="btn">Hozzáadás</button></form>
        ${S.plateDraft.items.length ? `<ul class="ings plate">${S.plateDraft.items.map(([id, g], i) => { const x = macrosOf([[id, g]], ING); return `<li><div class="ing-r"><span class="ing-n">${em(ING[id].emoji)} ${esc(ING[id].name)}<small>${num(x.kcal)} kcal · ${num(x.p)} g fehérje · ${num(x.c)} g szénh. · ≈ ${ft(costOf([[id, g]], ING))}</small></span>
          <span class="ing-e"><input type="number" min="1" max="2000" value="${g}" data-act="plateg" data-i="${i}" aria-label="${esc(ING[id].name)} mennyisége grammban" inputmode="numeric"> g <button class="icon-btn" data-act="platedel" data-i="${i}" aria-label="${esc(ING[id].name)} eltávolítása">${icon('x')}</button></span></div></li>`; }).join('')}</ul>` : '<p class="muted">Még üres a tányér. Jó kiindulás: egy fehérjeforrás, két marék zöldség és egy kevés jó minőségű zsiradék.</p>'}</section>
      <section class="panel"><h2>Tápérték</h2><div class="macro">${donut(m)}${legend(m)}</div>${S.plateDraft.items.length ? `<p class="price">${em('🛒')} Becsült alapanyagár: <b>≈ ${ft(costOf(S.plateDraft.items, ING))}</b></p>` : ''}
        <div class="summary-b">${bar('Energia egy étkezés céljához', m.kcal, meal.kcal, 'k', 'kcal')}${bar('Fehérje', m.p, meal.p, 'p')}${bar('Szénhidrát', m.c, meal.c, 'c', 'g', 'max')}</div>
        <form class="saveplate" data-form="platesave"><label class="field"><span>Az étel neve</span><input name="name" maxlength="60" value="${esc(S.plateDraft.name)}" required></label>
          <fieldset class="inline"><legend>Mikor ennéd?</legend>${SLOTS.map((s) => `<label class="check"><input type="checkbox" name="meals" value="${s}"${S.plateDraft.meals.includes(s) ? ' checked' : ''}> ${SLOT_NAMES[s]}</label>`).join('')}</fieldset>
          <button class="btn btn-primary"${S.plateDraft.items.length ? '' : ' disabled'}>Mentés saját ételként</button><p class="muted">A piszkozat újratöltés után is folytatható.</p></form></section></div>`;
}

// ---------- Bevásárlólista ----------
function viewList() {
  const items = listFor(S.plan, byId(), nPortions());
  const { buy, check, home } = splitList(items), done = new Set(S.checked);
  const meals = S.plan.reduce((n, d) => n + SLOTS.filter((s) => d[s]).length, 0);
  const row = (i) => { const src = sources(ING[i.id]); return `<li class="${done.has(i.id) ? 'is-done' : ''}"><label class="check"><input type="checkbox" data-act="check" data-id="${i.id}"${done.has(i.id) ? ' checked' : ''}><span class="li-n">${em(i.emoji)} ${esc(i.name)}</span></label>
    <span class="li-a"><b>${esc(fmtAmount(i.grams, ING[i.id]))}</b><small>${i.packs} × ${esc(i.packLabel)} · ≈ ${ft(i.ft)}</small></span>
    <details><summary>Mihez kell, hol kapható?</summary><p class="muted">${esc(i.uses.join(', '))}</p>${i.surplusGrams > 0 ? `<p class="muted">Várható csomagmaradék: ${esc(fmtAmount(i.surplusGrams, ING[i.id]))} · ≈ ${ft(i.surplusFt)}</p>` : ''}<p class="src">${src.online.map((o) => `<a href="${esc(o.url)}" target="_blank" rel="noopener noreferrer">${esc(o.name)} ${icon('kulso')}</a>`).join('')}</p><p class="muted">Személyesen: ${esc(src.offline.join(', '))}.</p></details></li>`; };
  const groups = Object.keys(CATS).map((c) => { const g = buy.filter((i) => i.cat === c); return g.length ? `<section class="lgroup"><h3>${catName(c)}<span class="sub">≈ ${ft(g.reduce((x, i) => x + i.ft, 0))}</span></h3><ul class="shop">${g.map(row).join('')}</ul></section>` : ''; }).join('');
  return `<header class="head">${banner('lista')}<div><p class="eyebrow">Bevásárlólista</p><h1>Amit erre a hétre venni kell</h1>
      <p class="lead">${meals} étkezés, ${num(nPortions(), 2)} adaggal számolva (${esc(S.people.map((p) => `${p.name} ${num(p.share, 2)}×`).join(', '))}). A mennyiségek a bolti kiszerelésre felfelé kerekítve is láthatók.</p></div>
      <div class="acts no-print"><button class="btn btn-primary" data-act="share">Megosztás</button><button class="btn" data-act="copy">Másolás</button><button class="btn" data-act="print">Nyomtatás</button><button class="btn btn-quiet" data-act="uncheck">Pipák törlése</button></div></header>
    ${items.length ? `${costPanel(costSummary(items, meals, nPortions()))}<p class="count" role="status">${buy.filter((i) => done.has(i.id)).length} / ${buy.length} tétel a kosárban</p><div class="lgroups">${groups}</div>
      ${check.length ? `<section class="panel"><h2>Alapkészlet</h2><p class="muted">Ezekből kevés kell, és általában van otthon. Vásárlás előtt nézd meg: ${esc(check.map((i) => i.name).join(', '))}.</p></section>` : ''}
      ${home.length ? `<section class="panel"><h2>Otthon megvan</h2><p class="muted">A kamrád szerint nem kell megvenni; a szükséges mennyiséget azért ellenőrizd.</p><ul class="homelist">${home.map((i) => `<li>${esc(i.name)} <b>${esc(fmtAmount(i.grams, ING[i.id]))}</b></li>`).join('')}</ul></section>` : ''}`
      : '<p class="empty">A heti terv még üres. Tervezd meg a hetet, és a lista magától összeáll. <a href="#/">Ugrás a heti tervhez</a></p>'}`;
}

function costPanel(c) {
  const stat = (e, label, value, note) => `<div class="stat"><span class="stat-e" aria-hidden="true">${e}</span><dt>${label}</dt><dd>${value}</dd><p>${note}</p></div>`;
  return `<section class="panel costs" aria-label="Becsült költségek"><dl class="stats">
    ${stat('🛒', 'Becsült kosárérték', `≈ ${ft(c.basket)}`, 'egész csomagokkal számolva, a kamrád levonásával')}
    ${stat('🍽️', 'Átlagos adagár', `≈ ${ft(c.perServing)}`, 'egy étkezés egy alapadagja')}
    ${stat('👤', 'Egy fő egy hétre', `≈ ${ft(c.perPortionWeek)}`, `naponta kb. ${ft(c.perPortionWeek / 7)}`)}
    ${stat('♻️', 'Megmarad a csomagokból', `≈ ${ft(c.surplusFt)}`, 'a megvásárolandó csomagok fel nem használt része, az alapkészlettel együtt')}</dl>
    ${c.unknownStockCount ? `<p class="muted" role="status">${c.unknownStockCount} kamratétel mennyisége ismeretlen. Ellenőrizd a készletet vásárlás előtt.</p>` : ''}<p class="muted">Az árak hozzávetőleges bolti átlagárak, nem élő adatok; bolttól, márkától és akciótól függően jelentősen eltérhetnek.</p></section>`;
}

// ---------- Profil ----------
function viewProfile() {
  const t = targets(), pr = S.profile, need = energyNeed(S);
  const group = (key, defs, note) => `<fieldset class="chipset"><legend>${note}</legend>${Object.entries(defs).map(([k, v]) => { const name = typeof v === 'string' ? v : v.name; return `<label class="chip"><input type="checkbox" data-act="prof" data-k="${key}" data-v="${k}"${pr[key].includes(k) ? ' checked' : ''}><span>${esc(name)}${v.note ? `<small>${esc(v.note)}</small>` : ''}</span></label>`; }).join('')}</fieldset>`;
  const left = okRecipes().length;
  return `<header class="head">${banner('profil')}<div><p class="eyebrow">Profil</p><h1>Háztartás, célok, kizárások</h1><p class="lead">Minden adat ezen a készüléken marad, a böngésző tárhelyén.</p></div><div class="acts"><a class="btn btn-primary" href="#/profil/izles">Amit nem szeretek</a></div></header>
    <section class="panel appearance" aria-labelledby="appearance-title"><h2 id="appearance-title">Megjelenés</h2><label class="field"><span>Téma</span><select id="appearance-theme">${Object.entries(THEMES).map(([id, name]) => `<option value="${id}"${S.theme === id ? ' selected' : ''}>${name}</option>`).join('')}</select></label></section>
    <div class="cols"><section class="panel"><h2>Kik esznek?</h2><p class="muted">Az adagszorzó mutatja, ki mennyit eszik egy alapadaghoz képest (például gyerek 0,5×, nagy étvágy 1,5×). A bevásárlólista ezek összegével számol.</p>
        <ul class="people">${S.people.map((p, i) => `<li><label class="field grow"><span>Név</span><input value="${esc(p.name)}" maxlength="30" data-act="pname" data-i="${i}"></label>
          <div class="stepper" role="group" aria-label="${esc(p.name)} adagszorzója"><button data-act="pshare" data-i="${i}" data-v="-0.25" aria-label="Kisebb adag">−</button><output>${num(p.share, 2)}×</output><button data-act="pshare" data-i="${i}" data-v="0.25" aria-label="Nagyobb adag">+</button></div>
          ${S.people.length > 1 ? `<button class="icon-btn" data-act="pdel" data-i="${i}" aria-label="${esc(p.name)} törlése">${icon('x')}</button>` : ''}</li>`).join('')}</ul>
        ${S.people.length < 8 ? '<button class="btn" data-act="padd">Új fő hozzáadása</button>' : ''}<p class="total">Összesen <b>${num(nPortions(), 2)} adag</b> étkezésenként</p></section>
      <section class="panel"><h2>${em('🧮')} Makrókalkulátor – ${esc(S.people[0].name)}</h2>
        <div class="grid2"><label class="field"><span>Nem</span><select data-act="goalsel" data-k="sex"><option value="ferfi"${S.sex === 'ferfi' ? ' selected' : ''}>Férfi</option><option value="no"${S.sex === 'no' ? ' selected' : ''}>Nő</option></select></label>
          <label class="field"><span>Életkor (év)</span><input type="number" data-act="goal" data-k="age" min="14" max="100" value="${S.age}" inputmode="numeric"></label>
          <label class="field"><span>Magasság (cm)</span><input type="number" data-act="goal" data-k="height" min="120" max="230" value="${S.height}" inputmode="numeric"></label>
          <label class="field"><span>Testsúly (kg)</span><input type="number" data-act="goal" data-k="weight" min="30" max="250" value="${S.weight}" inputmode="numeric"></label>
          <label class="field"><span>Aktivitás</span><select data-act="goalsel" data-k="activity">${Object.entries(ACTIVITY).map(([k, v]) => `<option value="${k}"${S.activity === k ? ' selected' : ''}>${v.name}</option>`).join('')}</select></label>
          <label class="field"><span>Cél</span><select data-act="goalsel" data-k="goal">${Object.entries(GOALS).map(([k, v]) => `<option value="${k}"${S.goal === k ? ' selected' : ''}>${v.name}${v.note ? ` (${v.note})` : ''}</option>`).join('')}</select></label></div>
        <div class="calc"><dl class="stats"><div class="stat"><dt>Alapanyagcsere</dt><dd>${num(need.bmr)} kcal</dd></div><div class="stat"><dt>Napi felhasználás</dt><dd>${num(need.tdee)} kcal</dd></div><div class="stat stat-hi"><dt>Javasolt bevitel</dt><dd>${num(need.kcal)} kcal</dd></div></dl>
          ${need.kcal === S.kcal ? '<p class="have">Ez a mostani napi célod.</p>' : `<button class="btn btn-primary" data-act="usecalc">Beállítom napi célnak (${num(need.kcal)} kcal)</button>`}</div>
        <h3>Napi cél</h3>
        <div class="grid2"><label class="field"><span>Napi energia (kcal)</span><input type="number" data-act="goal" data-k="kcal" min="1000" max="5000" step="50" value="${S.kcal}" inputmode="numeric"></label>
          <label class="field"><span>Fehérje (g / testsúlykg)</span><input type="number" data-act="goal" data-k="proteinPerKg" min="0.8" max="3" step="0.1" value="${S.proteinPerKg}" inputmode="decimal"></label>
          <label class="field"><span>Szénhidrát legfeljebb (g)</span><input type="number" data-act="goal" data-k="carbMax" min="20" max="300" step="5" value="${S.carbMax}" inputmode="numeric"></label></div>
        <div class="macro">${donut({ kcal: t.kcal, p: t.p, c: t.c, f: t.f, fiber: 0 })}<div class="summary-b grow">${bar('Fehérje', t.p, 0, 'p')}${bar('Szénhidrát legfeljebb', t.c, 0, 'c')}${bar('Zsír (a maradék energia)', t.f, 0, 'f')}</div></div>
        <p class="muted">A becslés a Mifflin–St Jeor képlettel készül; egyéni eltérés előfordul. Kiindulásnak jó, a mérleg és a közérzeted alapján finomítsd.</p>
        <button class="btn" data-act="fitshare">Adagom igazítása a kalóriacélhoz</button><p class="muted">A megtervezett napok átlagából számolja ki, mekkora adagszorzóval éred el a napi energiacélt.</p></section></div>
    <section class="panel"><h2>Kizárások</h2><p class="muted">A bejelölt szempontoknak nem megfelelő receptek eltűnnek a recepttárból és az automatikus tervezésből. Jelenleg <b>${left}</b> recept választható a ${all().length}-ből.</p>
      ${group('allergens', ALLERGENS, 'Allergia, intolerancia')}${group('diets', DIETS, 'Étrend')}${group('conditions', CONDITIONS, 'Egészségi állapot')}
      <p class="muted">Az egyes alapanyagokat lejjebb, az „Amit nem szeretek” listán zárhatod ki.</p>
      <div class="alert" role="note"><strong>Tájékoztató jellegű szűrés, nem orvosi tanács.</strong> Az allergénadatok az alapanyagok jellemző összetételén alapulnak; a konkrét termék címkéjét mindig olvasd el, mert nyomokban mást is tartalmazhat. Betegség, gyógyszerszedés, várandósság esetén az étrendet egyeztesd orvossal vagy dietetikussal.</div></section>
    <section class="panel" id="izles"><div class="panel-h"><div><h2>Amit nem szeretek</h2><p class="muted">Jelöld be, amit nem eszel meg. Az ilyen alapanyagot tartalmazó receptek kimaradnak a recepttárból és a heti tervből. ${pr.banned.length ? `<b>${pr.banned.length}</b> alapanyag kizárva, <b>${left}</b> recept maradt.` : 'Még semmit nem zártál ki.'}</p></div>
        ${pr.banned.length ? '<button class="btn btn-quiet" data-act="banclear">Mindent visszaengedek</button>' : ''}</div>
      ${Object.keys(CATS).map((c) => { const items = INGS.filter((i) => i.cat === c), n = items.filter((i) => pr.banned.includes(i.id)).length, allOff = n === items.length;
        return `<fieldset class="dislike"><legend>${catName(c)}${n ? ` <span class="tag tag-no">${n} kizárva</span>` : ''}</legend>
          <button class="ban" data-act="bancat" data-c="${c}" aria-pressed="${allOff}">${allOff ? 'Az egész kategória visszaengedése' : 'Az egész kategória kizárása'}</button>
          <div class="chipset">${items.map((i) => `<label class="chip chip-no"><input type="checkbox" id="ban-${i.id}" data-act="dislike" data-id="${i.id}"${pr.banned.includes(i.id) ? ' checked' : ''}><span>${em(i.emoji)} ${esc(i.name)}</span></label>`).join('')}</div></fieldset>`; }).join('')}</section>
    <section class="panel"><h2>Mentés és visszaállítás</h2><p class="muted">A terved, a kamrád és a saját ételeid fájlba menthetők, és másik készüléken visszatölthetők.</p>
      <div class="acts"><button class="btn" data-act="export">Mentés fájlba</button><label class="btn">Visszatöltés fájlból<input type="file" id="import" accept="application/json,.json" class="sr"></label><button class="btn btn-quiet" data-act="reset">Minden adat törlése</button></div></section>`;
}

// ---------- Útválasztás ----------
function viewMealPrep() {
  const map = byId(), batches = new Map(), needs = new Map(), portions = nPortions();
  for (const day of S.plan) for (const slot of SLOTS) {
    const r = map[day[slot]];
    if (!r) continue;
    const batch = batches.get(r.id) || { r, count: 0 };
    batch.count++; batches.set(r.id, batch);
    for (const [id, grams] of r.items) needs.set(id, (needs.get(id) || 0) + grams * portions);
  }
  const rows = [...needs].filter(([id]) => ING[id]).map(([id, grams]) => {
    const item = S.pantry.includes(id) ? S.pantryDetails?.[id] : null;
    const flagged = item?.expiry && item.expiry <= today();
    const available = !flagged && item?.grams != null ? item.grams : 0;
    return { id, grams, missing: Math.max(0, grams - available), flagged };
  });
  return `<header class="head"><div><p class="eyebrow">Meal Prep Studio</p><h1>Heti főzési előkészületek</h1><p class="lead">A heti terv összesített adagjai és alapanyagigénye.</p></div><div class="acts"><a class="btn" href="#/">Heti terv</a><a class="btn btn-quiet" href="#/kamra">Smart Fridge</a></div></header>
  <section class="panel"><h2>Főzési adagok</h2>${batches.size ? `<ul>${[...batches.values()].map(({r,count}) => `<li><a href="#/recept/${esc(r.id)}">${esc(r.name)}</a> · ${num(count * portions, 2)} adag</li>`).join('')}</ul>` : '<p class="muted">Először tervezz be ételeket a heti tervbe.</p>'}</section>
  <section class="panel"><h2>Összesített alapanyagigény</h2><p class="muted">Csak a megadott, dátum alapján nem jelzett készletmennyiséget vonjuk le. A tényleges fogyaszthatóságot mindig ellenőrizd.</p>${rows.length ? `<ul>${rows.map(({id,grams,missing,flagged}) => `<li><strong>${esc(ING[id].name)}</strong> · szükséges: ${num(grams)} g · beszerzendő: ${num(missing)} g${flagged ? ' · dátum ellenőrizendő' : ''}</li>`).join('')}</ul>` : '<p class="muted">Nincs tervezett alapanyag.</p>'}</section>`;
}
function viewPremiumLab() {
  const map = byId(), portions = nPortions();
  const planned = S.plan.flatMap(d => SLOTS.map(slot => map[d[slot]]).filter(Boolean));
  const weekly = planned.reduce((sum,r) => sum + cost(r)*portions,0);
  const links = (rs) => rs.length ? '<ul>'+rs.map(r=>`<li><a href="#/recept/${esc(r.id)}">${esc(r.name)}</a> · ${ft(cost(r))}/adag · ${num(mac(r).p)} g fehérje</li>`).join('')+'</ul>' : '<p class="muted">Nincs megfelelő találat.</p>';
  const safe = okRecipes();
  const fitness = safe.filter(r=>mac(r).p>=25).sort((a,b)=>mac(b).p-mac(a).p).slice(0,12);
  const budget = safe.filter(r=>r.meals.includes('ebed')||r.meals.includes('vacsora')).sort((a,b)=>cost(a)-cost(b)).slice(0,12);
  const countries = Object.entries(CUISINES).map(([id,c])=>({id,name:c.name,count:safe.filter(r=>r.cuisine===id).length})).filter(c=>c.count);
  const groups = [['csirkemell','pulykamell'],['tokehal','lazac'],['skyr','gorogjoghurt'],['brokkoli','karfiol'],['cukkini','padlizsan'],['feherbab','csicseri','feketebab']];
  const swaps = groups.map(group=>group.filter(id=>ING[id])).filter(g=>g.length>1);
  return `<header class="head"><div><p class="eyebrow">Sparhelt · Konyhai stúdió</p><h1>Konyhai stúdiók</h1></div><div class="acts"><a class="btn" href="#/online">Szerveres stúdió</a></div></header><section class="panel"><h2>Tervezés és gazdálkodás</h2><div class="studio-nav"><a class="btn" href="#/mealprep">Meal Prep Studio</a><a class="btn" href="#/kamra">Smart Fridge</a><a class="btn" href="#/professional">Sparhelt Professional</a><a class="btn" href="#/social">Sparhelt Social</a><a class="btn" href="#/intelligence">Sparhelt Intelligence</a><a class="btn" href="#/budgetchef">Budget Chef</a><a class="btn" href="#/leftover">Leftover Chef</a><a class="btn" href="#/shoppingoptimizer">Shopping Optimizer</a><a class="btn" href="#/family">Family Kitchen</a></div></section><section class="panel"><h2>Főzés és inspiráció</h2><div class="studio-nav"><a class="btn" href="#/idozitok">Főzési időzítők</a><a class="btn" href="#/szakacskonyvek">Saját szakácskönyvek</a><a class="btn" href="#/szezon">Szezonális konyha</a><a class="btn" href="#/magazin">Sparhelt Journal</a><a class="btn" href="#/remix">Recipe Remix</a><a class="btn" href="#/academy">Kitchen Academy</a></div></section><section class="panel"><h2>Élmények</h2><div class="studio-nav"><a class="btn" href="#/etterem">Restaurant at Home</a><a class="btn" href="#/foodmatch">Food Match</a><a class="btn" href="#/datenight">Date Night</a><a class="btn" href="#/gasztro">Gasztroútlevél</a><a class="btn" href="#/vendegmenu">Vendégmenü</a></div></section><section class="panel"><h2>Tematikus konyhák</h2><div class="studio-nav"><a class="btn" href="#/bbq">BBQ Master</a><a class="btn" href="#/breakfast">Breakfast Club</a><a class="btn" href="#/street">Street Food</a><a class="btn" href="#/dessert">Dessert Studio</a><a class="btn" href="#/sauces">Sauce Library</a><a class="btn" href="#/coffee">Coffee Lab</a><a class="btn" href="#/homebar">Home Bar</a><a class="btn" href="#/bar">Cocktail Lab</a></div></section>
  <section class="panel"><h2>Cocktail Lab</h2><p>${DRINKS.length} ital a katalógusban, ebből ${DRINKS.filter(d=>d.kind==='mentes').length} alkoholmentes.</p><a class="btn" href="#/bar">Italkatalógus és bártervező</a></section>
  <section class="panel"><h2>Party &amp; Hosting</h2><p>Vendégmenük és vendégszámhoz igazított tervezés.</p><a class="btn" href="#/menuk">Országmenük</a> ${links(safe.filter(r=>r.tags?.includes('buli')).slice(0,8))}</section>
  <section class="panel"><h2>Fitness Kitchen</h2><p>Legalább 25 g fehérje adagonként, számított érték.</p>${links(fitness)}</section>
  <section class="panel"><h2>Gasztronómiai világatlasz</h2><p>Az étrendi szűrőknek megfelelő receptek országonként.</p><ul>${countries.map(c=>`<li>${esc(c.name)} · ${c.count} recept</li>`).join('')}</ul><a class="btn" href="#/menuk">Konyhák felfedezése</a></section>
  <section class="panel"><h2>Heti költségtervezés</h2><p>Tervezett ételek becsült alapanyagköltsége: <strong>${ft(weekly)}</strong></p><p class="muted">Olcsóbb főételötletek; a teljes étrend tápértékét külön ellenőrizd.</p>${links(budget)}</section>
  <section class="panel"><h2>Alapanyag-helyettesítési ötletek</h2><p class="muted">Nem automatikus cserék. Ellenőrizd az allergéneket, étrendi korlátozásokat, főzési időt és tápértéket.</p><ul>${swaps.map(g=>`<li>${g.map(id=>esc(ING[id].name)).join(' ↔ ')}</li>`).join('')}</ul></section>
  <section class="panel"><h2>Adagkalkulátor</h2><p>Háztartási adagszorzó: ${num(portions,2)}. A receptnézetben módosíthatod az adagokat, a Meal Prep Studio összesíti a heti igényt.</p><a class="btn" href="#/profil">Háztartás beállítása</a> <a class="btn" href="#/mealprep">Heti adagok</a></section>`;
}
const kitchenTimers = new Map();
let kitchenTimerId = 0;
function viewKitchenTimers() {
  return `<header class="head"><div><p class="eyebrow">Chef Mode</p><h1>Főzési időzítők</h1><p class="lead">Indíts több időzítőt egymás mellett. A lap bezárásakor az időzítők elvesznek.</p></div></header>
  <section class="panel"><h2>Új időzítő</h2><label class="field"><span>Megnevezés</span><input id="kt-name" maxlength="60" placeholder="Például: sütő"></label><label class="field"><span>Perc</span><input id="kt-min" type="number" min="1" max="720" value="10"></label><button class="btn" id="kt-add">Indítás</button><ul id="kt-list" aria-live="off"></ul></section>`;
}
function refreshKitchenTimers({ rebuild = false } = {}) {
  const list = $('#kt-list');
  if (!list) return;
  if (rebuild) {
    list.innerHTML = [...kitchenTimers].map(([id, timer]) =>
      `<li><strong>${esc(timer.name)}</strong> · <span id="kt-time-${id}" role="timer" aria-label="Hátralévő idő"></span> <button class="btn btn-quiet" data-kt-remove="${id}" aria-label="${esc(timer.name)} törlése">Törlés</button></li>`).join('');
  }
  for (const [id, timer] of kitchenTimers) {
    const seconds = timeLeft(timer.end);
    const display = seconds ? Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0') : 'Lejárt';
    const target = document.getElementById(`kt-time-${id}`);
    if (target.textContent !== display) target.textContent = display;
  }
}
document.addEventListener('click', (event) => {
  if (event.target.closest('#kt-add')) {
    const minutes = Number($('#kt-min').value);
    if (!Number.isInteger(minutes) || minutes < 1 || minutes > 720) return toast('Adj meg 1–720 egész percet.');
    const input = $('#kt-name');
    kitchenTimers.set(++kitchenTimerId, { name: input.value.trim().slice(0, 60) || 'Időzítő', end: Date.now() + minutes * 60_000 });
    input.value = '';
    refreshKitchenTimers({ rebuild: true });
    input.focus();
  }
  const remove = event.target.closest('[data-kt-remove]');
  if (remove) {
    const next = remove.closest('li').nextElementSibling?.querySelector('button')?.dataset.ktRemove;
    kitchenTimers.delete(Number(remove.dataset.ktRemove));
    refreshKitchenTimers({ rebuild: true });
    ($(`[data-kt-remove="${next}"]`) || $('#kt-add')).focus();
  }
});
setInterval(() => {
  for (const timer of kitchenTimers.values()) {
    if (!timer.notified && timer.end <= Date.now()) {
      timer.notified = true;
      toast(timer.name + ' – lejárt az idő!');
    }
  }
  refreshKitchenTimers();
}, 1000);
function viewCookbooks() {
  const books = S.cookbooks, map = byId(), recipes = okRecipes();
  return `<header class="head"><div><h1>Saját szakácskönyvek</h1><p class="lead">Gyűjtsd össze kedvenc receptjeidet tematikus könyvekbe.</p></div></header><section class="panel"><label class="field"><span>Új könyv neve</span><input id="cb-name" maxlength="60"></label><button class="btn" id="cb-create">Létrehozás</button></section>${books.map((b,i)=>`<section class="panel"><h2>${esc(b.name)}</h2><ul>${b.ids.filter(id=>map[id]).map(id=>`<li><a href="#/recept/${esc(id)}">${esc(map[id].name)}</a> <button class="btn btn-quiet" data-cb-remove="${i}" data-cb-id="${esc(id)}">Eltávolítás</button></li>`).join('')}</ul><label class="field"><span>Recept hozzáadása</span><select id="cb-select-${i}">${recipes.filter(r=>!b.ids.includes(r.id)).map(r=>`<option value="${esc(r.id)}">${esc(r.name)}</option>`).join('')}</select></label><button class="btn" data-cb-add="${i}">Hozzáadás</button> <button class="btn btn-quiet" data-cb-delete="${i}">Könyv törlése</button></section>`).join('')}`;
}
document.addEventListener('click',e=>{
  const btn=e.target.closest('#cb-create,[data-cb-add],[data-cb-remove],[data-cb-delete]');
  if(!btn)return;
  const books = S.cookbooks.map((book) => ({ ...book })), d = btn.dataset;
  if(btn.id==='cb-create'){const name=document.getElementById('cb-name')?.value.trim().slice(0,60);if(!name||books.length>=50)return toast('Adj meg nevet; legfeljebb 50 könyv menthető.');books.push({name,ids:[]});}
  else if(d.cbAdd!==undefined){const b=books[Number(d.cbAdd)],id=document.getElementById('cb-select-'+d.cbAdd)?.value;if(!b||!id||!okRecipes().some(r=>r.id===id)||b.ids.includes(id))return;b.ids = [...b.ids, id];}
  else if(d.cbRemove!==undefined){const b=books[Number(d.cbRemove)];if(!b)return;b.ids=b.ids.filter(id=>id!==d.cbId);}
  else if(d.cbDelete!==undefined){if(!confirm('Törlöd a szakácskönyvet?'))return;books.splice(Number(d.cbDelete),1);}
  const previous = S.cookbooks;
  S.cookbooks = books;
  if (!commit()) { S.cookbooks = previous; return; }
  render();
  $('#cb-name').focus({ preventScroll: true });
});
function viewSeasonalStudio() {
  const season=seasonalIngredients(today());
  const recipes=okRecipes().map(r=>({r,ids:[...new Set(r.items.map(([id])=>id).filter(id=>season.has(id)))]})).filter(x=>x.ids.length).sort((a,b)=>b.ids.length-a.ids.length||a.r.name.localeCompare(b.r.name,'hu')).slice(0,30);
  return `<header class="head"><div><h1>Szezonális konyha</h1><p class="lead">Közép-európai szezonális és tárolható alapanyagok, havi válogatás.</p></div></header><section class="panel"><h2>Aktuális alapanyagok</h2><p>${[...season].filter(id=>ING[id]).map(id=>esc(ING[id].name)).join(', ')}</p></section><section class="panel"><h2>Receptötletek és italpárosítás</h2>${recipes.map(({r,ids})=>`<article><h3><a href="#/recept/${esc(r.id)}">${esc(r.name)}</a></h3><p>${ids.map(id=>esc(ING[id].name)).join(', ')}</p>${pairingTiles(catalogPairings(r,ING,DRINKS))}</article>`).join('')||'<p>Nincs találat.</p>'}</section>`;
}
function viewMagazine() {
  const recipes=okRecipes();
  const groups=[['Gyors hétköznapok',r=>r.time>0&&r.time<=20],['Fehérjedús fogások',r=>mac(r).p>=25],['Édes pillanatok',r=>r.tags?.includes('desszert')],['Vendégváró falatok',r=>r.tags?.includes('buli')]];
  return `<header class="head"><div><h1>Sparhelt Journal</h1><p class="lead">Tematikus válogatások a recepttárból, a profilodhoz igazítva.</p></div></header>${groups.map(([name,filter])=>`<section class="panel"><h2>${esc(name)}</h2><ul class="magazine-grid">${recipes.filter(filter).slice(0,8).map(r=>`<li><a href="#/recept/${esc(r.id)}">${r.img?`<img loading="lazy" src="assets/img/${esc(r.img.file)}" alt="" width="320" height="200">`:''}<strong>${esc(r.name)}</strong><span>${r.time?esc(String(r.time))+' perc · ':''}${num(mac(r).p)} g fehérje/adag</span></a></li>`).join('')||'<li>Nincs megfelelő recept.</li>'}</ul></section>`).join('')}`;
}
function viewRestaurantHome() {
 const recipes=okRecipes();
 const groups=[['Előétel',r=>r.meals.includes('snack')&&!r.tags?.includes('desszert')],['Főfogás',r=>r.meals.some(m=>m==='ebed'||m==='vacsora')&&!r.tags?.includes('desszert')],['Desszert',r=>r.tags?.includes('desszert')]];
 const options=groups.map(([label,filter],i)=>`<label class="field"><span>${label}</span><select id="rh-course-${i}"><option value="">Válassz receptet</option>${recipes.filter(filter).map(r=>`<option value="${esc(r.id)}">${esc(r.name)}</option>`).join('')}</select></label>`).join('');
 return `<header class="head"><div><h1>Restaurant at Home</h1><p class="lead">Állíts össze háromfogásos otthoni menüt.</p></div></header><section class="panel">${options}<label class="field"><span>Vendégek száma</span><input id="rh-guests" type="number" min="1" max="30" value="2"></label><button class="btn" id="rh-build">Menü összeállítása</button><div id="rh-result" aria-live="polite"></div></section>`;
}
document.addEventListener('click',e=>{
 if(!e.target.closest('#rh-build'))return;
 const n=Number(document.getElementById('rh-guests')?.value),map=byId(),allowed=new Set(okRecipes().map(r=>r.id));
 const ids=[0,1,2].map(i=>document.getElementById('rh-course-'+i)?.value);
 if(!Number.isInteger(n)||n<1||n>30||ids.some(id=>!allowed.has(id))||new Set(ids).size!==3)return toast('Válassz három különböző fogást és 1–30 vendéget.');
 const rs=ids.map(id=>map[id]),out=document.getElementById('rh-result'),items=new Map();
 for(const r of rs)for(const [id,g] of r.items)items.set(id,(items.get(id)||0)+g*n);
 out.innerHTML=`<h2>Háromfogásos menü</h2><ol>${rs.map(r=>`<li><a href="#/recept/${esc(r.id)}">${esc(r.name)}</a></li>`).join('')}</ol><p>Becsült alapanyagköltség: ${ft(rs.reduce((sum,r)=>sum+cost(r),0)*n)}</p><h3>Ital a főfogáshoz</h3>${pairingTiles(catalogPairings(rs[1],ING,DRINKS))}<h3>Összesített hozzávalók</h3><ul>${[...items].map(([id,g])=>`<li>${esc(ING[id].name)} – ${esc(fmtAmount(g,ING[id]))}</li>`).join('')}</ul><button class="btn" data-act="print">Nyomtatás</button>`;
});
function studioList(rs){return rs.length ? '<ul>'+rs.map(r=>`<li><a href="#/recept/${esc(r.id)}">${esc(r.name)}</a> · ${ft(cost(r))}/adag</li>`).join('')+'</ul>' : '<p>Nincs megfelelő találat.</p>';}
function viewBudgetChef(){const rs=okRecipes().filter(r=>r.meals.some(m=>m==='ebed'||m==='vacsora')).sort((a,b)=>cost(a)-cost(b));return `<header class="head"><h1>Budget Chef</h1></header><section class="panel"><label class="field"><span>Maximum Ft/adag</span><input id="bc-limit" type="number" min="1" value="1000"></label><button class="btn" id="bc-filter">Szűrés</button><div id="bc-results">${studioList(rs.filter(r=>cost(r)<=1000).slice(0,30))}</div><p class="muted">Becsült alapanyagárak, nem aktuális bolti ajánlatok.</p></section>`;}
function viewPassport(){const visited=new Set(S.passport);return `<header class="head"><h1>Gasztroútlevél</h1></header><section class="panel"><h2>${visited.size} megjelölt konyha</h2>${Object.entries(CUISINES).filter(([id])=>id!=='fitnesz').map(([id,c])=>`<p><label><input type="checkbox" id="passport-${esc(id)}" data-passport="${esc(id)}" ${visited.has(id)?'checked':''}> ${esc(c.name)}</label></p>`).join('')}</section>`;}
function viewHomeBarStudio(){const stock=new Set(S.barStock);const bases=[...new Set(DRINKS.map(d=>d.base).filter(Boolean))].sort();return `<header class="head"><h1>Home Bar</h1></header><section class="panel"><h2>Italalapok otthon</h2>${bases.map((b, index)=>`<p><label><input type="checkbox" id="bar-stock-${index}" data-bar-stock="${esc(b)}" ${stock.has(b)?'checked':''}> ${esc(b)}</label></p>`).join('')}<h2>Elérhető alapú italok</h2><ul>${DRINKS.filter(d=>stock.has(d.base)).map(d=>`<li>${esc(d.name)}</li>`).join('')}</ul><p class="muted">Csak az italalapot ellenőrzi, a többi hozzávalót külön ellenőrizd.</p><a href="#/bar">Teljes italkatalógus</a></section>`;}
let matchFirst=[],matchPool=[];
function viewFoodMatch(){matchFirst=[];matchPool=okRecipes().filter(r=>r.meals.includes('vacsora')).slice(0,30);return `<header class="head"><h1>Food Match</h1></header><section class="panel" id="fm-panel"><h2>Első játékos</h2><p>Jelöld a szívesen választott ételeket, majd add át az eszközt.</p>${matchPool.map(r=>`<p><label><input type="checkbox" data-fm="${esc(r.id)}"> ${esc(r.name)}</label></p>`).join('')}<button class="btn" id="fm-next">Átadás</button></section>`;}
document.addEventListener('change', (event) => {
  const input = event.target;
  const { passport, barStock } = input.dataset;
  if (passport === undefined && barStock === undefined) return;
  const key = passport === undefined ? 'barStock' : 'passport';
  const previous = S[key];
  S[key] = toggleIn(S[key], input.dataset[key]);
  if (!commit()) {
    S[key] = previous;
    input.checked = !input.checked;
    return;
  }
  render({ keepFocus: true });
});
document.addEventListener('click',e=>{
 if(e.target.closest('#bc-filter')){const limit=Number(document.getElementById('bc-limit')?.value);if(!Number.isFinite(limit)||limit<=0)return toast('Adj meg pozitív keretet.');document.getElementById('bc-results').innerHTML=studioList(okRecipes().filter(r=>r.meals.some(m=>m==='ebed'||m==='vacsora')&&cost(r)<=limit).sort((a,b)=>cost(a)-cost(b)).slice(0,30));}
 if(e.target.closest('#fm-next')){matchFirst=[...document.querySelectorAll('[data-fm]:checked')].map(x=>x.dataset.fm);document.getElementById('fm-panel').innerHTML='<h2>Második játékos</h2>'+matchPool.map(r=>`<p><label><input type="checkbox" data-fm="${esc(r.id)}"> ${esc(r.name)}</label></p>`).join('')+'<button class="btn" id="fm-result">Közös találatok</button>';}
 if(e.target.closest('#fm-result')){const second=new Set([...document.querySelectorAll('[data-fm]:checked')].map(x=>x.dataset.fm));const rs=matchPool.filter(r=>matchFirst.includes(r.id)&&second.has(r.id));document.getElementById('fm-panel').innerHTML='<h2>Közös találatok</h2>'+(rs.length?studioList(rs):'<p>Nincs közös választás.</p>')+'<button class="btn" id="fm-restart">Új kör</button>';matchFirst=[];}
 if(e.target.closest('#fm-restart'))render();
});
const studioThemes = [
 ['bbq','BBQ Master',r=>/grill|bbq|barbecue/i.test(r.name+' '+r.steps.join(' '))],
 ['breakfast','Breakfast Club',r=>r.meals.includes('reggeli')],
 ['street','Street Food',r=>r.id.startsWith('street-') || /burger|taco|wrap|gyros|fajita|quesadilla|hot dog/i.test(r.name)],
 ['dessert','Dessert Studio',r=>r.tags?.includes('desszert')],
 ['family','Family Kitchen',r=>r.meals.some(m=>m==='ebed'||m==='vacsora')&&r.time>0&&r.time<=35]
];
function viewThemeStudio(key){const entry=studioThemes.find(x=>x[0]===key);if(!entry)return '';const [,title,filter]=entry;const rs=okRecipes().filter(filter);return `<header class="head"><h1>${esc(title)}</h1></header><section class="panel"><p>${rs.length} profilodhoz illő recept. ${key==='family'?'Gyors családi fogások; az egyéni családtagok allergiáit külön ellenőrizd.':''}</p>${rs.length?studioList(rs.slice(0,60)):'<p>Nincs találat.</p>'}</section>`;}
function viewLeftover(){const stock=pantry();const rs=okRecipes().map(r=>({r,have:r.items.filter(([id])=>stock.has(id)).length,missing:r.items.filter(([id])=>!stock.has(id)).length})).filter(x=>x.have>0).sort((a,b)=>a.missing-b.missing||b.have-a.have).slice(0,30);return `<header class="head"><h1>Leftover Chef</h1></header><section class="panel"><p>A kamrában megjelölt alapanyagok alapján. Mennyiséget és fogyaszthatóságot ellenőrizd.</p><a href="#/kamra">Készlet szerkesztése</a><ul>${rs.map(x=>`<li><a href="#/recept/${esc(x.r.id)}">${esc(x.r.name)}</a> · ${x.missing} hiányzó összetevő</li>`).join('')||'<li>Jelölj meg alapanyagokat a kamrában.</li>'}</ul></section>`;}
function viewSauces(){const rs=okRecipes().filter(r=>/szósz|mártás|öntet|pesto|dresszing/i.test(r.name));return `<header class="head"><h1>Sauce Library</h1></header><section class="panel"><p>Szószos, mártásos fogások a recepttárból.</p>${studioList(rs.slice(0,60))}</section>`;}
function viewCoffee(){const ds=DRINKS.filter(d=>/kávé|espresso|coffee|latte|cappuccino/i.test(d.name+' '+d.items.join(' ')));return `<header class="head"><h1>Coffee Lab</h1></header><section class="panel">${ds.map(d=>`<article><h2>${esc(d.name)}</h2><p>${d.kind==='koktel'?'Alkoholos':'Alkoholmentes'}</p><ul>${d.items.map(x=>'<li>'+esc(x)+'</li>').join('')}</ul><ol>${d.steps.map(x=>'<li>'+esc(x)+'</li>').join('')}</ol></article>`).join('')||'<p>Nincs kávés ital a katalógusban.</p>'}</section>`;}
function viewAcademy(){return `<header class="head"><h1>Kitchen Academy</h1></header><section class="panel"><h2>Főzési alapok</h2><details><summary>Mise en place</summary><p>Olvasd végig a receptet, mérd ki a hozzávalókat, készítsd elő az eszközöket.</p></details><details><summary>Ízesítés</summary><p>Fokozatosan ízesíts, kóstolj, és igazítsd az ízeket az ételhez.</p></details><details><summary>Időzítés</summary><p>A hosszabb elkészítési idejű fogással kezdj, használj külön időzítőket.</p></details><a href="#/idozitok">Időzítők</a></section>`;}
function viewShoppingOptimizer(){return `<header class="head"><h1>Shopping Optimizer</h1></header><section class="panel"><p>Heti terv, készlet és becsült költségek összehangolása.</p><a class="btn" href="#/mealprep">Heti alapanyagigény</a><a class="btn" href="#/lista">Bevásárlólista</a><a class="btn" href="#/budgetchef">Olcsóbb fogások</a></section>`;}
function viewRemix(){const rs=okRecipes();return `<header class="head"><h1>Recipe Remix</h1></header><section class="panel"><label class="field"><span>Kiinduló recept</span><select id="remix-base">${rs.map(r=>`<option value="${esc(r.id)}">${esc(r.name)}</option>`).join('')}</select></label><button class="btn" id="remix-find">Hasonló receptek</button><div id="remix-results"></div></section>`;}
document.addEventListener('click',e=>{if(!e.target.closest('#remix-find'))return;const id=document.getElementById('remix-base')?.value,r=byId()[id];if(!r)return;const base=new Set(r.items.map(([i])=>i));const rs=okRecipes().filter(x=>x.id!==id).map(x=>({r:x,score:x.items.filter(([i])=>base.has(i)).length/new Set([...base,...x.items.map(([i])=>i)]).size})).filter(x=>x.score>0).sort((a,b)=>b.score-a.score).slice(0,12).map(x=>x.r);document.getElementById('remix-results').innerHTML=studioList(rs);});
function viewDateNight(){return `<header class="head"><h1>Date Night</h1></header><section class="panel"><h2>Vacsora kettesben</h2><p>Válasszatok közösen fogást, majd állítsatok össze háromfogásos menüt két vendégre.</p><a class="btn" href="#/foodmatch">Közös választás</a><a class="btn" href="#/etterem">Menütervezés</a></section>`;}
const ROUTES = { intelligence: viewIntelligence, social: viewSocial, professional: viewProfessional, online: viewCloudStudio, '': viewPlan, leftover:viewLeftover, datenight:viewDateNight, bbq:()=>viewThemeStudio('bbq'), breakfast:()=>viewThemeStudio('breakfast'), street:()=>viewThemeStudio('street'), dessert:()=>viewThemeStudio('dessert'), sauces:viewSauces, coffee:viewCoffee, academy:viewAcademy, shoppingoptimizer:viewShoppingOptimizer, remix:viewRemix, family:()=>viewThemeStudio('family'), foodmatch: viewFoodMatch, homebar: viewHomeBarStudio, gasztro: viewPassport, budgetchef: viewBudgetChef, etterem: viewRestaurantHome, magazin: viewMagazine, szezon: viewSeasonalStudio, szakacskonyvek: viewCookbooks, idozitok: viewKitchenTimers, premium: viewPremiumLab, mealprep: viewMealPrep, naplo: viewLog, bar: viewBar, receptek: viewRecipes, menuk: viewMenus, vendegmenu: viewGuestMenu, kamra: viewPantry, tanyer: viewPlate, lista: viewList, profil: viewProfile };
const TITLES = { intelligence: 'Intelligence', professional: 'Professional', social: 'Social', online: 'Szerveres stúdió', '': 'Ma',budgetchef: "Budget Chef", leftover: "Leftover Chef", shoppingoptimizer: "Shopping Optimizer", family: "Family Kitchen", magazin: "Sparhelt Journal", remix: "Recipe Remix", academy: "Kitchen Academy", etterem: "Restaurant at Home", foodmatch: "Food Match", datenight: "Date Night", gasztro: "Gasztroútlevél", bbq: "BBQ Master", breakfast: "Breakfast Club", street: "Street Food", dessert: "Dessert Studio", sauces: "Sauce Library", coffee: "Coffee Lab", homebar: "Home Bar", szezon: 'Szezonális konyha', szakacskonyvek: 'Szakácskönyvek', idozitok: 'Főzési időzítők', premium: 'Konyhai stúdiók', mealprep: 'Meal Prep Studio', naplo: 'Napló', bar: 'Bár', receptek: 'Receptek', menuk: 'Országmenük', vendegmenu: 'Vendégmenü', kamra: 'Kamra', tanyer: 'Tányér', lista: 'Bevásárlólista', profil: 'Profil', recept: 'Recept' };
let lastRoute = null;

function render({ keepFocus = false, keepPosition = false } = {}) {
  const route = location.hash;
  const queryAt = route.indexOf('?');
  const path = queryAt < 0 ? route : route.slice(0, queryAt);
  const query = queryAt < 0 ? '' : route.slice(queryAt + 1);
  const [, tab = '', arg] = path.replace(/^#/, '').split('/');
  if (tab === 'receptek') {
    const cuisine = Object.hasOwn(CUISINES, arg) ? arg : '';
    if (ui.cuisine !== cuisine) ui.recipeLimit = PAGE_SIZE;
    ui.cuisine = cuisine;
  }
  if (tab === 'naplo' && arg === 'ma' && location.hash !== lastRoute) ui.logDate = null;
  let recipeId = '';
  if (tab === 'recept') {
    try { recipeId = decodeURIComponent(arg || ''); } catch { /* érvénytelen receptazonosító */ }
    if (route !== lastRoute) {
      const portions = Number(new URLSearchParams(query).get('adag'));
      ui.servings = validGuestCount(portions) ? portions : null;
    }
  }
  const active = keepFocus && document.activeElement?.id ? { id: document.activeElement.id, pos: document.activeElement.selectionStart } : null;
  const cuisines = $('.cuis')?.scrollLeft;
  const y = scrollY;
  applyTheme();
  document.body.dataset.view = tab || 'terv';
  const view = Object.hasOwn(ROUTES, tab) ? ROUTES[tab] : viewPlan;
  main.innerHTML = `<div class="page">${tab === 'recept' ? viewRecipe(recipeId) : view(arg, query)}</div>`;
  const navTab = ['recept', 'tanyer', 'menuk', 'vendegmenu'].includes(tab) ? 'receptek' : tab;
  const studioRoute = !['', 'bar', 'kamra', 'lista', 'naplo', 'profil', 'receptek'].includes(navTab) && Object.hasOwn(ROUTES, tab);
  if (tab === 'idozitok') refreshKitchenTimers({ rebuild: true });
  $$('#nav a').forEach((a) => {
    if (a.dataset.tab === navTab) a.setAttribute('aria-current', 'page');
    else if (a.dataset.tab === 'premium' && studioRoute) a.setAttribute('aria-current', 'location');
    else a.removeAttribute('aria-current');
  });
  document.title = `${tab === 'recept' ? byId()[recipeId]?.name || 'Recept' : TITLES[tab] || 'Heti terv'} – Sparhelt`;
  if (route !== lastRoute) {
    $('#nav-more').open = false;
    if (keepPosition) scrollTo(0, y);
    else if (lastRoute !== null) { scrollTo(0, 0); main.focus({ preventScroll: true }); }
    if (tab === 'profil' && arg === 'izles') document.getElementById('izles')?.scrollIntoView();
    if (tab !== 'recept') ui.servings = null;
    lastRoute = route;
  } else scrollTo(0, y);
  if (cuisines && $('.cuis')) $('.cuis').scrollLeft = cuisines;
  if (active) { const el = document.getElementById(active.id); if (el) { el.focus({ preventScroll: true }); try { el.setSelectionRange(active.pos, active.pos); } catch { /* nem szöveges mező */ } } }
}

$('.skip').addEventListener('click', (event) => {
  event.preventDefault();
  main.focus();
});

function selectCuisine(id, url = catalogUrl) {
  const hash = url(Object.hasOwn(CUISINES, id) ? id : '');
  if (hash !== location.hash) history.pushState(null, '', hash);
  render({ keepFocus: true, keepPosition: true });
}

// ---------- Események ----------
const toggleIn = (arr, v) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);
const prunePlan = () => { const ok = new Set(okRecipes().map((r) => r.id)); let n = 0; for (const d of S.plan) for (const s of SLOTS) if (d[s] && !ok.has(d[s])) { d[s] = null; n++; } return n; };

const pruned = () => { const n = prunePlan(); if (n) toast(`${n} étel kikerült a heti tervből, mert már nem fér bele a profilodba.`); };

async function copyTextField(text, fieldId, inputId, message) {
  const field = $(fieldId), input = $(inputId);
  if (!field || !input) return false;
  try { await navigator.clipboard.writeText(text); toast(message); }
  catch { if (field.isConnected) { field.hidden = false; input.value = text; input.focus(); input.select(); } }
  return false;
}

const ACTIONS = {
  person: (d) => { ui.person = +d.i; },
  theme: () => { S.theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'; },
  cook: ({ id, step }) => {
    const recipe = byId()[id];
    if (!recipe?.steps?.length) return false;
    if (S.cookDraft?.id !== id) {
      S.cookDraft = { id, index: 0, servings: ui.servings ?? nPortions(), checked: [], endsAt: null, timerStep: 0 };
      scheduleCookTimer();
    }
    const draft = S.cookDraft, index = step === undefined ? draft.index : Number(step);
    draft.index = recipe.steps[index] ? index : 0;
    draft.timerStep = recipe.steps[draft.timerStep] ? draft.timerStep : 0;
    commit();
    showCookStep(recipe, draft.index);
    return false;
  },
  cookTimerClear: () => {
    const draft = S.cookDraft;
    if (!draft) return false;
    draft.endsAt = null;
    scheduleCookTimer();
    commit();
    showCookStep(byId()[draft.id], draft.index);
    $('#cook-minutes')?.focus();
    return false;
  },
  cookDone: () => {
    S.cookDraft = null;
    scheduleCookTimer();
    commit();
    $('#dlg').close();
    return false;
  },
  todaypick: ({ s }) => { openPicker(weekdayOf(today()), s); return false; },
  dinnerpick: () => { openDinnerPicker(); return false; },
  dinnerchoose: ({ id, date }) => setDinner(id, date, 'A vacsora és a bevásárlólista frissült.'),
  today: () => { const day = $(`#week-day-${weekdayOf(today())}`); day.scrollIntoView(); day.focus({ preventScroll: true }); return false; },
  offernext: () => { ui.offerIndex += 1; },
  addoffer: ({ id, date }) => {
    if (date === today() && S.plan[weekdayOf(date)].vacsora) return false;
    return setDinner(id, date, 'A vacsora bekerült a mai tervbe.');
  },
  auto: () => {
    S.plan = autoPlan({ recipes: okRecipes(), ing: ING, targets: scaled(), plan: S.plan, seed: S.seed, ...plannerOptions() });
    const empty = S.plan.reduce((count, day) => count + SLOTS.filter((slot) => !day[slot]).length, 0);
    toast(empty ? `${empty} hely üres maradt. Ezekhez nincs olyan recept, amely megfelel a tápanyaghatároknak és a kizárásaidnak.` : 'A heti terv minden helye ki van töltve.');
  },
  reroll: () => { if (S.plan.some((d) => SLOTS.some((s) => d[s])) && !confirm('Az egész hét újratervezése felülírja a mostani tervet. Mehet?')) return false; S.seed = (S.seed * 31 + 7) % 1e9; S.plan = autoPlan({ recipes: okRecipes(), ing: ING, targets: scaled(), keep: false, seed: S.seed, ...plannerOptions() }); },
  clear: () => { if (!confirm('Biztosan kiüríted az egész hetet?')) return false; S.plan = emptyPlan(); },
  pick: (d) => { openPicker(+d.d, d.s); return false; },
  choose: (d) => { S.plan[+d.d][d.s] = d.id; $('#dlg').close(); },
  unpick: (d) => { S.plan[+d.d][d.s] = null; },
  set: (d) => {
    if (d.k === 'cuisine') { selectCuisine(d.v); return false; }
    ui[d.k] = d.k === 'time' ? +d.v : d.v;
    if (['meal', 'tag', 'time'].includes(d.k)) ui.recipeLimit = PAGE_SIZE;
  },
  favoritefilter: (d) => { const key = `${d.kind}Favorites`; ui[key] = !ui[key]; if (d.kind === 'recipe') ui.recipeLimit = PAGE_SIZE; render({ keepFocus: true }); return false; },
  collection: ({ v }) => {
    ui.collection = v;
    ui.recipeLimit = PAGE_SIZE;
    render({ keepFocus: true });
    return false;
  },
  moreRecipes: () => {
    const previous = ui.recipeLimit;
    ui.recipeLimit += PAGE_SIZE;
    render();
    const first = $$('.catalog-cards .recipe-tile a')[previous];
    first?.focus({ preventScroll: true });
    first?.scrollIntoView({ block: 'center' });
    return false;
  },
  favorite: ({ kind, id }) => {
    const key = favoriteKey[kind];
    if (kind === 'recipe' ? !all().some((recipe) => recipe.id === id) : kind !== 'drink' || !drinkById(id)) return false;
    const previous = S[key];
    S[key] = toggleIn(previous, id);
    if (!commit()) { S[key] = previous; return false; }
    const starred = S[key].includes(id);
    $$('[data-act=favorite]').filter((button) => button.dataset.kind === kind && button.dataset.id === id)
      .forEach((button) => button.setAttribute('aria-pressed', starred));
    if (kind === 'drink' && document.body.dataset.view === 'bar' && ui.drinkFavorites && !starred) {
      $('#dlg').close();
      render();
      $('#drink-favorites').focus({ preventScroll: true });
    }
    if (kind === 'recipe' && document.body.dataset.view === 'receptek' && ui.recipeFavorites && !starred) {
      render();
      $('#recipe-favorites').focus({ preventScroll: true });
    }
    return false;
  },
  serv: (d) => { ui.servings = Math.min(MAX_MENU_GUESTS, Math.max(0.25, (ui.servings ?? nPortions()) + +d.v)); },
  delcustom: (d) => { if (!confirm('Törlöd ezt a saját ételt? A heti tervből is kikerül.')) return false; S.custom = S.custom.filter((c) => c.id !== d.id); S.favoriteRecipes = S.favoriteRecipes.filter((id) => id !== d.id); for (const day of S.plan) for (const s of SLOTS) if (day[s] === d.id) day[s] = null; for (const k of Object.keys(S.log)) { S.log[k] = S.log[k].filter((e) => e.id !== d.id); if (!S.log[k].length) delete S.log[k]; } location.hash = '#/receptek'; },
  clearpantry: () => { S.pantry = []; S.pantryDetails = {}; },
  usecalc: () => { S.kcal = energyNeed(S).kcal; toast(`A napi célod mostantól ${num(S.kcal)} kcal.`); },
  banclear: () => { S.profile.banned = []; },
  bancat: (d) => { const ids = INGS.filter((i) => i.cat === d.c).map((i) => i.id), all = ids.every((id) => S.profile.banned.includes(id)); S.profile.banned = all ? S.profile.banned.filter((id) => !ids.includes(id)) : [...new Set([...S.profile.banned, ...ids])]; pruned(); },
  platedel: (d) => { S.plateDraft.items.splice(+d.i, 1); },
  share: async () => { const text = listText(listFor(S.plan, byId(), nPortions())); if (!text) return toast('A lista üres.'), false; try { if (navigator.share) await navigator.share({ title: 'Bevásárlólista', text }); else { await navigator.clipboard.writeText(text); toast('A lista a vágólapra került.'); } } catch { /* a megosztást megszakították */ } return false; },
  copy: async () => { const text = listText(listFor(S.plan, byId(), nPortions())); try { await navigator.clipboard.writeText(text); toast(text ? 'A lista a vágólapra került.' : 'A lista üres.'); } catch { toast('A másolás nem sikerült; próbáld a nyomtatást.'); } return false; },
  shareRecipe: ({ id }) => copyTextField(new URL(recipeUrl(id), new URL(location.pathname, location.origin)).href, '#recipe-link-field', '#recipe-link', 'A receptlink a vágólapra került.'),
  shareGuest: () => {
    const menu = getGuestMenu($('[data-guest-country]')?.dataset.guestCountry);
    if (!menu) return false;
    const link = new URL(`${guestUrl(menu.country)}?${writeGuestMenu(menu)}`, new URL(location.pathname, location.origin)).href;
    return copyTextField(link, '#guest-link-field', '#guest-link', 'A menülink a vágólapra került.');
  },
  copyGuestList: () => {
    const menu = getGuestMenu($('[data-guest-country]')?.dataset.guestCountry);
    if (!menu) return false;
    const text = listText(guestIngredients(menu));
    if (!text) { toast('Minden megvan ehhez a menühöz.'); return false; }
    return copyTextField(`${menu.title || `${menu.cuisine.name} vendégmenü`} · ${menu.guests} fő\n\n${text}`, '#guest-list-field', '#guest-list-text', 'A vendégmenü bevásárlólistája a vágólapra került.');
  },
  print: () => { print(); return false; },
  uncheck: () => { S.checked = []; },
  party: (d) => { const lim = d.k === 'guests' ? [1, 60] : [1, 12]; ui[d.k] = Math.min(lim[1], Math.max(lim[0], ui[d.k] + +d.v)); },
  partyjump: () => { const panel = $('#bar-party'); panel.scrollIntoView(); panel.focus({ preventScroll: true }); return false; },
  partytag: () => { ui.tag = 'buli'; ui.cuisine = ''; ui.meal = ''; ui.collection = ''; ui.recipeLimit = PAGE_SIZE; ui.recipeFavorites = false; location.hash = '#/receptek'; },
  drinkopen: (d) => { showDrink(drinkById(d.id)); return false; },
  drinkphoto: (d) => { showDrinkPhoto(drinkById(d.id)); return false; },
  photocopy: async () => {
    const prompt = $('#photo-prompt');
    try { await navigator.clipboard.writeText(prompt.value); $('#photo-status').textContent = 'A képleírás a vágólapra került.'; }
    catch { prompt.hidden = false; prompt.focus(); prompt.select(); }
    return false;
  },
  photorestore: async (d) => { await changeDrinkPhoto(d.id, () => removeDrinkPhoto(d.id)); return false; },
  drank: (d) => {
    const drink = drinkById(d.id);
    if (!drink) return false;
    const serving = d.light ? drink.light : drink;
    const name = `${drink.name}${d.light ? ' (könnyített)' : ''}`;
    logAdd(today(), { t: 'q', name: name.slice(0, 40), kcal: serving.kcal, p: 0, c: serving.c, f: 0, s: 'snack' });
    if ($('#dlg').open) $('#dlg').close();
    toast(`${name}: ${num(serving.kcal)} kcal a mai naplóban.`);
    commit();
    return false;
  },
  randdrink: () => { const list = barMatches(); showDrink(list[Math.floor(Math.random() * list.length)], true); return false; },
  logday: (d) => { ui.logDate = +d.v ? shiftDay(ui.logDate || today(), +d.v) : null; if (ui.logDate >= today()) ui.logDate = null; },
  logrepeat: ({ date, k }) => {
    if (date !== (ui.logDate || today())) return false;
    const { breakfast, frequent } = logShortcuts(date, byId());
    const items = k === 'breakfast' ? breakfast : [frequent[Number(k)]?.entry].filter(Boolean);
    if (!items.length) return false;
    const entries = S.log[date] || [];
    if (items.length + entries.length > 40) { toast('Megtelt a napló erre a napra.'); return false; }
    S.log[date] = [...entries, ...items.map((entry) => ({ ...entry }))];
    if (!commit()) { S.log[date] = entries; return false; }
    render({ keepFocus: k !== 'breakfast' });
    if (k === 'breakfast') $('#log-entries')?.focus({ preventScroll: true });
    toast(k === 'breakfast' ? 'A reggeli bekerült a naplóba.' : 'A tétel bekerült a naplóba.');
    return false;
  },
  logplan: (d) => {
    const key = d.today ? today() : ui.logDate || today(), id = S.plan[weekdayOf(key)][d.s];
    if (!id || S.log[key]?.some((e) => e.t === 'r' && e.id === id && e.s === d.s)) return false;
    logAdd(key, { t: 'r', id, n: S.people[0].share, s: d.s });
  },
  logdel: (d) => { const key = ui.logDate || today(); S.log[key].splice(+d.i, 1); if (!S.log[key].length) delete S.log[key]; },
  water: (d) => { const key = d.today ? today() : ui.logDate || today(), n = Math.min(30, Math.max(0, (S.water[key] || 0) + +d.v)); if (n) S.water[key] = n; else delete S.water[key]; },
  eat: (d) => { const r = byId()[d.id], h = slotByHour(new Date().getHours()); logAdd(today(), { t: 'r', id: d.id, n: S.people[0].share, s: r.meals.includes(h) ? h : r.meals[0] }); toast('Bekerült a mai naplóba.'); },
  pshare: (d) => { const p = S.people[+d.i]; p.share = Math.min(3, Math.max(0.25, p.share + +d.v)); },
  pdel: (d) => { S.people.splice(+d.i, 1); ui.person = 0; },
  padd: () => { S.people.push({ name: `${S.people.length + 1}. fő`, share: 1 }); },
  fitshare: () => { const map = byId(); const days = S.plan.filter((d) => SLOTS.filter((s) => d[s]).length >= 3).map((d) => dayMacros(d, map, ING).kcal); if (!days.length) return toast('Ehhez legalább egy nap kell, amelyen három étkezés be van tervezve.'), false; const avg = days.reduce((a, b) => a + b, 0) / days.length; S.people[0].share = Math.min(3, Math.max(0.25, Math.round((S.kcal / avg) * 20) / 20)); toast(`Az adagszorzód mostantól ${num(S.people[0].share, 2)}×.`); },
  recipephotoremove: ({ id }) => { void changeRecipePhoto(id, removeDrinkPhoto); return false; },
  export: () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(S, null, 1)], { type: 'application/json' })); a.download = 'etrend-mentes.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); return false; },
  reset: async () => {
    if (pendingPhotos.size) { toast('A kép mentése még folyamatban van.'); return false; }
    if (!confirm('Minden helyi adat törlődik, a feltöltött képekkel együtt. Biztosan?')) return false;
    try { await clearDrinkPhotos(); }
    catch { if (drinkPhotos.size) { toast('A saját képek törlése nem sikerült.'); return false; } }
    drinkPhotos.clear();
    forgetCloudHousehold();
    kitchenTimers.clear();
    S = defaults();
    scheduleCookTimer();
    ui.menuDraft = null;
  },
};
const logAdd = (key, e) => { (S.log[key] ||= []).push(e); if (S.log[key].length > 40) S.log[key].shift(); };
// A terv egy alapadagra készül, ezért a tervező a célt az első fő adagszorzójával osztva kapja meg.
function scaled() { const t = targets(), k = S.people[0].share || 1; return { kcal: t.kcal / k, p: t.p / k, c: t.c / k, f: t.f / k }; }

document.addEventListener('click', async (e) => {
  const menu = $('#nav-more');
  if (!menu.contains(e.target) || e.target.closest('#nav-more a')) menu.open = false;
  const b = e.target.closest('button[data-act]');
  if (!b) return;
  const fn = ACTIONS[b.dataset.act];
  if (!fn) return;
  if ((await fn(b.dataset)) === false) return;
  commit();
  render({ keepFocus: Boolean(b.id) });
});

document.addEventListener('keydown', (e) => {
  const menu = $('#nav-more');
  if (e.key === 'Escape' && menu.open) { menu.open = false; $('summary', menu).focus(); }
});

$('#dlg').addEventListener('close', () => {
  const button = $('#recipe-cook');
  if (button) button.textContent = S.cookDraft?.id === button.dataset.id ? 'Főzés folytatása' : 'Főzőmód';
});

document.addEventListener('change', (e) => {
  const el = e.target, d = el.dataset;
  if (el.id === 'guest-count') {
    const menu = getGuestMenu(el.closest('[data-guest-country]')?.dataset.guestCountry);
    if (menu && !validGuestCount(Number(el.value))) el.value = menu.guests;
    return;
  }
  if (d.cookCheck && S.cookDraft) {
    S.cookDraft.checked = toggleIn(S.cookDraft.checked, d.cookCheck);
    return commit();
  }
  if (el.id === 'sort') { ui.sort = el.value; ui.recipeLimit = PAGE_SIZE; }
  else if (el.id === 'recipe-country') return selectCuisine(el.value);
  else if (el.id === 'menu-country') return selectCuisine(el.value, menuUrl);
  else if (d.menuIndex !== undefined) {
    const ids = ui.menuDraft.ids, index = +d.menuIndex, other = ids.indexOf(el.value);
    if (other !== -1) ids[other] = ids[index];
    ids[index] = el.value;
    return render({ keepFocus: true });
  }
  else if (el.id === 'appearance-theme' && Object.hasOwn(THEMES, el.value)) S.theme = el.value;
  else if (el.name === 'meals' && el.form?.dataset.form === 'platesave') {
    S.plateDraft.meals = new FormData(el.form).getAll('meals');
    return commit();
  }
  else if (el.id === 'bar-sort') ui.barSort = el.value;
  else if (el.id === 'party-share') ui.cocktailShare = +el.value;
  else if (el.id === 'drink-photo-file') {
    const file = el.files[0], id = $('#photo-dlg').dataset.drinkId;
    el.value = '';
    if (file) void changeDrinkPhoto(id, () => saveDrinkPhoto(id, file));
    return;
  }
  else if (el.id === 'recipe-photo-file') {
    const file = el.files[0];
    el.value = '';
    if (file) void changeRecipePhoto(d.id, (key) => saveDrinkPhoto(key, file));
    return;
  }
  else if (el.id === 'import') return importFile(el.files[0]);
  else if (d.act === 'toggle') { ui[d.k] = el.checked; ui.recipeLimit = PAGE_SIZE; }
  else if (d.act === 'pantry') { S.pantry = toggleIn(S.pantry, d.id); if (!S.pantry.includes(d.id)) delete S.pantryDetails[d.id]; }
  else if (['stockgrams', 'stockexpiry'].includes(d.act) && S.pantry.includes(d.id)) {
    const item = S.pantryDetails[d.id] || { grams: null, expiry: '' };
    if (d.act === 'stockgrams') {
      const v = Number(el.value);
      if (el.validity.badInput || (el.value && (!Number.isFinite(v) || v < 1 || v > 100000))) {
        el.value = item.grams ?? '';
        return toast('Adj meg 1 és 100 000 gramm közötti mennyiséget.');
      }
      item.grams = el.value ? v : null;
    } else {
      if (el.value && !validExpiry(el.value)) {
        el.value = item.expiry;
        return toast('Érvénytelen dátum.');
      }
      item.expiry = el.value;
    }
    S.pantryDetails[d.id] = item;
    commit();
    // Keep the stock fields and the next click target mounted while an edited field loses focus.
    const updated = new DOMParser().parseFromString(viewPantry(), 'text/html');
    $('#pantry-recommendations').replaceWith(updated.querySelector('#pantry-recommendations'));
    const warning = el.closest('li').querySelector('.stock-expiry-warning');
    warning.hidden = !item.expiry || item.expiry > today();
    return;
  }
  else if (d.act === 'check') S.checked = toggleIn(S.checked, d.id);
  else if (d.act === 'prof') { S.profile[d.k] = toggleIn(S.profile[d.k], d.v); pruned(); }
  else if (d.act === 'dislike') { S.profile.banned = toggleIn(S.profile.banned, d.id); pruned(); }
  else if (d.act === 'goalsel') { if ((d.k === 'sex' && ['ferfi', 'no'].includes(el.value)) || (d.k === 'activity' && el.value in ACTIVITY) || (d.k === 'goal' && el.value in GOALS)) S[d.k] = el.value; }
  else if (d.act === 'goal') { const v = +el.value; if (!(v >= +el.min && v <= +el.max)) return toast(`Ide ${el.min} és ${el.max} közötti szám írható.`), render(); S[d.k] = v; }
  else if (d.act === 'pname') S.people[+d.i].name = el.value.trim().slice(0, 30) || `${+d.i + 1}. fő`;
  else if (d.act === 'plateg') { const v = +el.value; if (v >= 1 && v <= 2000) S.plateDraft.items[+d.i][1] = v; }
  else return;
  commit();
  render({ keepFocus: true });
});

document.addEventListener('input', (e) => {
  if (e.target.id === 'guest-title' || e.target.id === 'guest-count') {
    const country = e.target.closest('[data-guest-country]')?.dataset.guestCountry;
    const menu = getGuestMenu(country);
    if (!menu) return;
    const guests = Number($('#guest-count').value);
    if (e.target.id === 'guest-count' && !validGuestCount(guests)) return;
    const next = { ...menu, title: guestMenuTitle($('#guest-title').value), guests: validGuestCount(guests) ? guests : menu.guests };
    const previous = S.guestSettings[country];
    S.guestSettings[country] = { title: next.title, guests: next.guests };
    if (!commit()) {
      if (previous) S.guestSettings[country] = previous;
      else delete S.guestSettings[country];
      return;
    }
    $('#guest-menu-card').innerHTML = guestMenuCard(next);
    const shopping = $('#guest-shopping-content');
    const details = $$('details', shopping).map((el) => el.open);
    shopping.innerHTML = guestShopping(guestIngredients(next));
    $$('details', shopping).forEach((el, index) => { el.open = Boolean(details[index]); });
    $('#guest-link-field').hidden = true;
    $('#guest-list-field').hidden = true;
    return;
  }
  if (e.target.id === 'q') { ui.q = e.target.value; ui.recipeLimit = PAGE_SIZE; render({ keepFocus: true }); }
  if (e.target.id === 'bar-query') { ui.barQuery = e.target.value; render({ keepFocus: true }); }
  if (e.target.id === 'pq') { ui.pq = e.target.value; render({ keepFocus: true }); }
  if (e.target.name === 'name' && e.target.form?.dataset.form === 'platesave') {
    S.plateDraft.name = e.target.value.slice(0, 60);
    commit();
  }
});

document.addEventListener('submit', (e) => {
  const f = e.target, kind = f.dataset.form;
  if (!kind) return;
  e.preventDefault();
  const fd = new FormData(f);
  if (kind === 'cookTimer') {
    const draft = S.cookDraft, minutes = Number(fd.get('minutes'));
    if (!draft || draft.endsAt || !Number.isInteger(minutes) || minutes < 1 || minutes > 180) return;
    draft.endsAt = Date.now() + minutes * 60_000;
    draft.timerStep = draft.index;
    commit();
    scheduleCookTimer();
    showCookStep(byId()[draft.id], draft.index);
    return;
  }
  if (kind === 'countrymenu') {
    const country = f.dataset.country, eligible = new Set(eligibleMenuRecipes(country).map((recipe) => recipe.id));
    const ids = COURSES.map(({ id }) => fd.get(id));
    if (!validCountryMenu(ids, eligible)) return toast('Válassz három különböző fogást.');
    const previous = S.countryMenus[country];
    S.countryMenus[country] = ids;
    if (!commit()) {
      if (previous) S.countryMenus[country] = previous;
      else delete S.countryMenus[country];
      return;
    }
    render();
    return toast('A menüt elmentettem.');
  }
  if (kind === 'addplan') { const di = +fd.get('d'), s = fd.get('s'); S.plan[di][s] = f.dataset.id; toast(`Bekerült a tervbe: ${DAYS[di]}, ${SLOT_NAMES[s]}.`); }
  const key = ui.logDate || today(), sl = SLOTS.includes(fd.get('s')) ? fd.get('s') : 'snack', inr = (v, lo, hi) => Math.min(hi, Math.max(lo, +v || 0));
  if (kind === 'logrec' && byId()[fd.get('id')]) logAdd(key, { t: 'r', id: fd.get('id'), n: inr(fd.get('n'), 0.25, 10), s: sl });
  if (kind === 'loging' && ING[fd.get('id')]) logAdd(key, { t: 'i', id: fd.get('id'), g: inr(fd.get('g'), 1, 5000), s: sl });
  if (kind === 'logquick') logAdd(key, { t: 'q', name: String(fd.get('name')).trim().slice(0, 40) || 'Egyéb', kcal: inr(fd.get('kcal'), 0, 5000), p: inr(fd.get('p'), 0, 500), c: inr(fd.get('c'), 0, 500), f: inr(fd.get('f'), 0, 500), s: sl });
  if (kind === 'plateadd') {
    const id = fd.get('id'), g = +fd.get('g');
    if (!Object.hasOwn(ING, id) || !(g >= 1 && g <= 2000)) return;
    const ex = S.plateDraft.items.find((x) => x[0] === id);
    if (ex) ex[1] = Math.min(2000, ex[1] + g);
    else S.plateDraft.items.push([id, g]);
  }
  if (kind === 'platesave') {
    if (!S.plateDraft.items.length) return;
    const meals = fd.getAll('meals').filter((meal) => SLOTS.includes(meal));
    if (!meals.length) return toast('Jelöld be, melyik étkezéshez való.');
    if (S.custom.length >= 100) return toast('Legfeljebb 100 saját recept menthető.');
    const id = newRecipeId(new Set(S.custom.map((recipe) => recipe.id)));
    S.custom.push({ id, name: String(fd.get('name')).trim().slice(0, 60) || 'Saját étel', custom: true, time: 0, steps: [], meals, items: S.plateDraft.items.map((x) => [...x]) });
    S.plateDraft = emptyPlateDraft();
    commit();
    location.hash = recipeUrl(id);
    return toast('Elmentve a saját ételeid közé.');
  }
  commit();
  render();
});

function readState(raw) {
  return sanitize(raw, new Set(INGS.map((ingredient) => ingredient.id)), new Set(RECIPES.map((recipe) => recipe.id)), new Set(DRINKS.map((drink) => drink.id)), countryRecipes);
}

function storeState(next) {
  const previous = S;
  S = next;
  if (!commit()) { S = previous; return false; }
  return true;
}

initCloudStudio({
  getState: () => S,
  getIngredients: () => INGS,
  applyHousehold(snapshot) {
    if (!snapshot || !Array.isArray(snapshot.people) || !Array.isArray(snapshot.plan) || snapshot.plan.length !== DAYS.length ||
        !Array.isArray(snapshot.pantry) || !Array.isArray(snapshot.custom)) throw new Error('A háztartási mentés hiányos.');
    const incoming = readState(snapshot);
    const { people, plan, pantry, pantryDetails, checked } = incoming;
    const { redirects, ...recipes } = combineHouseholdRecipes(S, incoming.custom);
    const next = readState({ ...S, ...recipes, people, plan, pantry, pantryDetails, checked });
    if (redirects.size) toast('Az azonos azonosítójú helyi receptek külön receptként megmaradtak.');
    if (!storeState(next)) throw new Error('A mentést nem sikerült visszatölteni.');
    scheduleCookTimer();
    ui.menuDraft = null;
    render();
    toast('A közös háztartás adatai visszatöltve.');
  },
  saveRecipe(recipe) {
    if (S.custom.length >= 100) throw new Error('Legfeljebb 100 saját recept menthető.');
    const id = newRecipeId(new Set(S.custom.map((entry) => entry.id)));
    const next = readState({ ...S, custom: [...S.custom, { ...recipe, id }] });
    if (!next.custom.some((entry) => entry.id === id && entry.steps.length) || !storeState(next)) {
      throw new Error('Az importált recept mentése nem sikerült.');
    }
    location.hash = recipeUrl(id);
    toast('Az importált recept mentve.');
  },
});

async function importFile(file) {
  if (!file) return;
  try {
    const raw = JSON.parse(await file.text());
    if (!raw || typeof raw !== 'object' || raw.v !== 1) throw new Error('nem Étrend-mentés');
    if (!storeState(readState(raw))) return;
    forgetCloudHousehold();
    scheduleCookTimer();
    ui.menuDraft = null;
    prunePlan();
    commit();
    toast('A mentés visszatöltve.');
  } catch {
    toast('Ez a fájl nem olvasható Étrend-mentésként; az adataid nem változtak.');
  }
  render();
}

// ---------- Indulás ----------
async function start() {
  try {
    const get = async (f) => { const r = await fetch(f); if (!r.ok) throw new Error(f); return r.json(); };
    const opt = (f) => get(f).then((x) => (Array.isArray(x) ? x : [])).catch(() => []);
    const [ings, base, extra, drinks, drinksExtra, photos, backend] = await Promise.all([
      get('data/ingredients.json'), get('data/recipes.json'), opt('data/recipes-extra.json'), opt('data/drinks.json'),
      opt('data/drinks-extra.json'), loadDrinkPhotos().catch(() => new Map()), get('data/backend.json').catch(() => null),
    ]);
    configureCloud(backend?.origin);
    INGS = ings; RECIPES = [...base, ...extra.filter((r) => !base.some((b) => b.id === r.id))];
    const catalogue = [...drinksExtra, ...drinks];
    DRINKS = [...FIRST_DRINKS.map((id) => catalogue.find((drink) => drink.id === id)).filter(Boolean), ...catalogue.filter((drink) => !FIRST_DRINKS.includes(drink.id))];
    drinkPhotos = photos;
  } catch {
    main.innerHTML = '<div class="page"><h1>Sparhelt</h1><p class="empty">Az adatokat nem sikerült betölteni. Ellenőrizd a kapcsolatot, és töltsd újra az oldalt.</p></div>';
    return;
  }
  INGS.sort((a, b) => a.name.localeCompare(b.name, 'hu'));
  ING = Object.fromEntries(INGS.map((i) => [i.id, i]));
  for (const recipe of RECIPES) {
    if (!CUISINES[recipe.cuisine]?.country) continue;
    if (!countryRecipes.has(recipe.cuisine)) countryRecipes.set(recipe.cuisine, new Set());
    countryRecipes.get(recipe.cuisine).add(recipe.id);
  }
  S = load(new Set(INGS.map((i) => i.id)), new Set(RECIPES.map((r) => r.id)), new Set(DRINKS.map((d) => d.id)), countryRecipes);
  scheduleCookTimer();
  $('#nav').hidden = false;
  addEventListener('hashchange', () => render());
  systemDark.addEventListener('change', applyTheme);
  render();
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
}
start();

// A mikrofon csak kifejezett kérésre, egyetlen parancs erejéig indul el.
let chefRecognition;
function chefSpeak() {
  const step = $('#cook-mode-step');
  if (!step) return;
  if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) return cookVoiceStatus('A felolvasás nem támogatott.');
  chefRecognition?.abort();
  speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(step.textContent);
  utterance.lang = 'hu-HU';
  utterance.onerror = (event) => {
    if (event.error !== 'interrupted' && event.error !== 'canceled' && step.isConnected) cookVoiceStatus('A felolvasás nem sikerült.');
  };
  speechSynthesis.speak(utterance);
}

function cookVoiceStatus(message) {
  const feedback = $('#chef-status');
  if (feedback) feedback.textContent = message;
}

document.addEventListener('click', (event) => {
  if (event.target.closest('#chef-read')) chefSpeak();
  if (event.target.closest('#chef-stop')) window.speechSynthesis?.cancel();
  const button = event.target.closest('#chef-voice');
  if (!button || chefRecognition) return;
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Recognition) return cookVoiceStatus('A hangparancs ezen a böngészőn nem támogatott.');
  window.speechSynthesis?.cancel();
  const recognition = new Recognition();
  chefRecognition = recognition;
  recognition.lang = 'hu-HU';
  recognition.onresult = (result) => {
    if (!button.isConnected || !$('#dlg').open) return;
    const command = result.results[0][0].transcript.toLocaleLowerCase('hu').trim().replace(/[.!?]+$/, '');
    if (command === 'felolvasás') return chefSpeak();
    const direction = { előző: 'previous', következő: 'next' };
    if (!Object.hasOwn(direction, command)) return cookVoiceStatus('Nem ismert hangparancs.');
    const step = $(`[data-cook-direction="${direction[command]}"]`);
    if (step) step.click();
    else cookVoiceStatus('Nincs további lépés ebben az irányban.');
  };
  recognition.onerror = (event) => {
    if (button.isConnected && event.error !== 'aborted') cookVoiceStatus('A beszédfelismerés nem sikerült.');
  };
  recognition.onend = () => {
    if (chefRecognition === recognition) chefRecognition = undefined;
    if (button.isConnected) {
      button.disabled = false;
      if ($('#chef-status').textContent === 'Mondd a hangparancsot.') cookVoiceStatus('');
    }
  };
  try {
    recognition.start();
    button.disabled = true;
    cookVoiceStatus('Mondd a hangparancsot.');
  } catch {
    chefRecognition = undefined;
    cookVoiceStatus('A mikrofon nem indítható.');
  }
});

$('#dlg').addEventListener('close', () => {
  window.speechSynthesis?.cancel();
  chefRecognition?.abort();
});

function viewProfessional() {
  const recipes=all();
  return `<header class="head"><div><p class="eyebrow">Sparhelt · Professional</p><h1>Receptönköltség és árazás</h1><p class="lead">Becsült alapanyagárak, kihozatal és teljes adagonkénti költség.</p></div></header>
  <form id="professional-form" class="panel"><div class="grid2"><label class="field"><span>Recept</span><select name="recipe" required>${recipes.map(r=>`<option value="${esc(r.id)}">${esc(r.name)}</option>`).join('')}</select></label>
  ${[['portions','Adagok',10,1,10000,1],['loss','Alapanyagveszteség (%)',0,0,99,0.1],['overhead','Rezsi összesen (Ft)',0,0,100000000,1],['labor','Munkaköltség összesen (Ft)',0,0,100000000,1],['rate','Cél food cost (%)',30,1,100,0.1],['vat','Megadott áfakulcs (%)',0,0,100,0.1]].map(([name,label,value,min,max,step])=>`<label class="field"><span>${label}</span><input name="${name}" type="number" required value="${value}" min="${min}" max="${max}" step="${step}"></label>`).join('')}</div>
  <label class="field"><span>Árforrás</span><select name="priceSource"><option value="catalog">Adatbázis becsült árai</option><option value="supplier">Legutóbbi rögzített beszállítói árak (hiány esetén becslés)</option></select></label><button class="btn btn-primary" type="submit">Kalkuláció</button><p class="muted">Az árak becslések. Az áfakulcsot és a költségek nettó/bruttó alapját ellenőrizd; ez nem adótanácsadás.</p></form><section id="professional-result" class="panel" aria-live="polite"></section><section class="panel"><h2>Étlap összeállítása</h2><form id="professional-menu"><label class="field"><span>Étlap címe</span><input name="title" maxlength="100" value="Sparhelt étlap"></label><label class="field"><span>Ételek (több is választható)</span><select name="recipes" multiple size="8" required>${recipes.map(r=>`<option value="${esc(r.id)}">${esc(r.name)}</option>`).join('')}</select></label><button class="btn" type="submit">Étlap készítése</button></form><div id="professional-menu-result"></div></section>${professionalSuppliers()}`;
}
document.addEventListener('submit',e=>{
  if(e.target.id!=='professional-form')return;
  e.preventDefault();
  const data=new FormData(e.target), n=k=>Number(data.get(k)), r=byId()[data.get('recipe')], out=document.getElementById('professional-result');
  if(!r||!out)return;
  try {
    const priced=professionalIngredientCost(r,data.get('priceSource')); const c=professionalCost({ingredientCost:priced.total,portions:n('portions'),yieldRate:1-n('loss')/100,overhead:n('overhead'),labor:n('labor'),foodCostRate:n('rate')/100,vatRate:n('vat')/100});
    out.innerHTML=`<h2>${esc(r.name)}</h2><p class="muted">${esc(priced.note)}</p><dl class="stats">${[['Teljes költség',ft(c.total)],['Adagköltség',ft(c.costPerServing)],['Nettó eladási ár / adag',ft(c.netPrice)],['Bruttó eladási ár / adag',ft(c.grossPrice)],['Fedezet / adag',ft(c.contribution)],['Fedezeti hányad',num(c.margin*100,1)+'%'],['Food cost',num(c.actualFoodCostRate*100,1)+'%']].map(([label,value])=>`<div class="stat"><dt>${label}</dt><dd>${value}</dd></div>`).join('')}</dl>`;
  } catch {out.textContent='Ellenőrizd a megadott adatokat.';}
});

function professionalAllergens(r) {
  return [...new Set(r.items.flatMap(([id])=>ING[id]?.allergens || []))].map(a=>ALLERGENS[a]||a);
}
document.addEventListener('submit',e=>{
  if(e.target.id==='professional-form'){
    const d=new FormData(e.target),r=byId()[d.get('recipe')],n=Number(d.get('portions')),out=document.getElementById('professional-result');
    if(!r||!out||!Number.isFinite(n)||n<=0)return;
    out.insertAdjacentHTML('beforeend',`<section><h2>Technológiai lap · ${num(n)} adag</h2><ul>${r.items.map(([id,g])=>`<li>${esc(ING[id]?.name||id)}: ${esc(fmtAmount(g*n,ING[id]))}</li>`).join('')}</ul><h3>Munkafolyamat</h3><ol>${(r.steps||[]).map(step=>`<li>${esc(step)}</li>`).join('')}</ol><h3>Rögzített allergének</h3><p>${esc(professionalAllergens(r).join(', ')||'Nincs jelölés az adatbázisban')}</p><p class="muted">Nem teljes körű allergénnyilatkozat. Ellenőrizd a termékcímkéket és a keresztszennyeződést.</p></section>`);
  }
  if(e.target.id==='professional-menu'){
    e.preventDefault();const d=new FormData(e.target),map=byId(),rs=d.getAll('recipes').map(id=>map[id]).filter(Boolean),out=document.getElementById('professional-menu-result');
    if(!out)return;
    out.innerHTML=`<article id="professional-print-menu"><h2>${esc(d.get('title')||'Étlap')}</h2>${rs.map(r=>`<section><h3>${esc(r.name)}</h3><p>Rögzített allergének: ${esc(professionalAllergens(r).join(', ')||'Nincs jelölés')}</p></section>`).join('')}<p>Az allergénadatok ellenőrzendők.</p></article><div class="professional-matrix table-scroll" tabindex="0" aria-label="Allergénmátrix"><h3>Allergénmátrix – rögzített adatok</h3><table><thead><tr><th>Étel</th>${Object.values(ALLERGENS).map(a=>`<th>${esc(a)}</th>`).join('')}</tr></thead><tbody>${rs.map(r=>`<tr><th>${esc(r.name)}</th>${Object.values(ALLERGENS).map(a=>`<td>${professionalAllergens(r).includes(a)?'Jelölt':'Nincs adat'}</td>`).join('')}</tr>`).join('')}</tbody></table><p>Nem teljes körű allergénnyilatkozat; a jelölés hiánya nem igazolja az allergénmentességet.</p></div><button type="button" class="btn" id="professional-print">Étlap nyomtatása</button>`;
  }
});
document.addEventListener('click',e=>{if(e.target.closest('#professional-print'))window.print();});

const SUPPLIER_KEY='sparhelt.professional.prices.v1';
function supplierRecords(){try{const a=JSON.parse(localStorage.getItem(SUPPLIER_KEY)||'[]');return Array.isArray(a)?a:[];}catch{return [];}}
function professionalSuppliers(){
 const records=supplierRecords();
 return `<section class="panel"><h2>Beszállítók és ártörténet</h2><form id="professional-supplier"><div class="grid2"><label class="field"><span>Beszállító</span><input name="supplier" required maxlength="120"></label><label class="field"><span>Alapanyag</span><select name="ingredient">${Object.entries(ING).map(([id,i])=>`<option value="${esc(id)}">${esc(i.name)}</option>`).join('')}</select></label><label class="field"><span>Dátum</span><input type="date" name="date" required value="${today()}"></label><label class="field"><span>Kiszerelés (g)</span><input type="number" name="grams" min="1" max="1000000" required></label><label class="field"><span>Ár (Ft, azonos nettó vagy bruttó alapon)</span><input type="number" name="price" min="0" max="100000000" required></label></div><button class="btn" type="submit">Ár rögzítése</button></form><p class="muted">Kézi árnapló, ezen az eszközön. A kalkulátor alapárait nem írja felül.</p><div class="table-scroll" tabindex="0" aria-label="Beszállítói árak"><table><thead><tr><th>Dátum</th><th>Beszállító</th><th>Alapanyag</th><th>Ft/kg</th><th>Változás</th></tr></thead><tbody>${records.slice().sort((a,b)=>b.date.localeCompare(a.date)).map(r=>{const prev=records.filter(p=>p.supplier===r.supplier&&p.ingredient===r.ingredient&&p.date<r.date).sort((a,b)=>b.date.localeCompare(a.date))[0];const unit=r.price/r.grams*1000,old=prev?prev.price/prev.grams*1000:0;return `<tr><td>${esc(r.date)}</td><td>${esc(r.supplier)}</td><td>${esc(ING[r.ingredient]?.name||r.ingredient)}</td><td>${ft(unit)}</td><td>${old?num((unit/old-1)*100,1)+'%':'—'}</td></tr>`;}).join('')}</tbody></table></div></section>`;
}
document.addEventListener('submit',e=>{
 if(e.target.id!=='professional-supplier')return;
 e.preventDefault();const d=new FormData(e.target),supplier=String(d.get('supplier')||'').trim(),ingredient=String(d.get('ingredient')),date=String(d.get('date')),grams=Number(d.get('grams')),price=Number(d.get('price'));
 if(!supplier||!ING[ingredient]||!validExpiry(date)||!Number.isFinite(grams)||grams<=0||!Number.isFinite(price)||price<0)return;
 try{const a=supplierRecords();a.push({supplier,ingredient,date,grams,price});localStorage.setItem(SUPPLIER_KEY,JSON.stringify(a));render();}catch{toast('Az árnapló mentése nem sikerült.');}
});

function professionalIngredientCost(r,source){
 if(source!=='supplier')return {total:cost(r),note:'Adatbázis becsült alapanyagárai.'};
 const records=supplierRecords().filter(p=>p.date<=today()&&Number.isFinite(p.price)&&Number.isFinite(p.grams)&&p.grams>0&&p.price>=0).sort((a,b)=>b.date.localeCompare(a.date));
 let total=0,matched=0;
 for(const [id,g] of r.items){const p=records.find(x=>x.ingredient===id);if(p){total+=g*p.price/p.grams;matched++;}else total+=costOf([[id,g]],ING);}
 return {total,note:'Beszállítói árral számolt tételek: '+matched+'/'+r.items.length+'. A többi tétel becsült adatbázisár. Azonos nettó/bruttó áralapot használj.'};
}

function viewSocial(){
 return `<header class="head"><div><p class="eyebrow">Sparhelt · Social</p><h1>Főzzünk együtt</h1></div></header><section class="panel"><h2>Közös konyha</h2><div class="acts"><a class="btn" href="#/online">Háztartási felhő</a><a class="btn" href="#/szakacskonyvek">Szakácskönyvek</a><a class="btn" href="#/foodmatch">Ételválasztás</a><a class="btn" href="#/lista">Bevásárlólista</a></div></section><section class="panel"><h2>Vendégmeghívó és digitális menükártya</h2><form id="social-invite"><div class="grid2"><label class="field"><span>Esemény</span><input name="title" required maxlength="100"></label><label class="field"><span>Időpont</span><input type="datetime-local" name="when" required></label><label class="field"><span>Helyszín</span><input name="where" maxlength="200"></label><label class="field"><span>Menü</span><select name="recipes" multiple size="8">${all().map(r=>`<option value="${esc(r.id)}">${esc(r.name)}</option>`).join('')}</select></label></div><label class="field"><span>Üzenet</span><textarea name="note" maxlength="1000"></textarea></label><button class="btn btn-primary" type="submit">Meghívó készítése</button></form><div id="social-invite-result" aria-live="polite"></div></section>${socialEvents()}${socialChallenges()}${socialShare()}<section class="panel"><a class="btn" href="#/intelligence">Sparhelt Intelligence</a></section>`;
}
document.addEventListener('submit',e=>{
 if(e.target.id!=='social-invite')return;
 e.preventDefault();const d=new FormData(e.target),map=byId(),names=d.getAll('recipes').map(id=>map[id]?.name).filter(Boolean);
 const lines=[String(d.get('title')),String(d.get('when')).replace('T',' '),String(d.get('where')||''),String(d.get('note')||''),names.length?'Menü:\\n'+names.join('\\n'):''].filter(Boolean);
 const out=document.getElementById('social-invite-result');try{const events=readSocialEvents();events.push({id:crypto.randomUUID(),title:String(d.get('title')),when:String(d.get('when')),where:String(d.get('where')||''),note:String(d.get('note')||''),names,done:false});localStorage.setItem('sparhelt.social.events',JSON.stringify(events));document.getElementById('social-events').outerHTML=socialEvents();}catch{toast('A meghívó helyi mentése nem sikerült.');}out.innerHTML=`<article id="social-menu-card"><h2>${esc(lines[0])}</h2><p>${esc(lines[1])}</p><p>${esc(d.get('where')||'')}</p><p>${esc(d.get('note')||'')}</p><ul>${names.map(n=>`<li>${esc(n)}</li>`).join('')}</ul></article><label class="field"><span>Megosztható meghívószöveg</span><textarea readonly id="social-invite-text">${esc(lines.join('\\n'))}</textarea></label><button type="button" class="btn" id="social-copy">Másolás</button> <button type="button" class="btn" id="social-print">Nyomtatás</button>`;
});
document.addEventListener('click',async e=>{
 if(e.target.closest('#social-print'))window.print();
 if(e.target.closest('#social-copy')){try{await navigator.clipboard.writeText(document.getElementById('social-invite-text').value);toast('Meghívó másolva.');}catch{toast('Jelöld ki és másold a meghívószöveget.');}}
});

function readSocialEvents(){try{const v=JSON.parse(localStorage.getItem('sparhelt.social.events')||'[]');return Array.isArray(v)?v:[];}catch{return [];}}
function socialEvents(){return `<section class="panel" id="social-events"><h2>Vacsoraestek</h2><p class="muted">Helyi eseménynaptár, nem közös online naptár.</p>${readSocialEvents().map(x=>`<article class="card"><h3>${esc(x.title)}</h3><p>${esc(x.when.replace('T',' '))} · ${esc(x.where)}</p><p>${esc(x.names.join(' · '))}</p><button type="button" class="btn" data-social-event="${esc(x.id)}" data-social-command="toggle">${x.done?'Újranyitás':'Megtartva'}</button> <button type="button" class="btn" data-social-event="${esc(x.id)}" data-social-command="delete">Törlés</button></article>`).join('')||'<p>Még nincs mentett esemény.</p>'}</section>`;}
document.addEventListener('click',e=>{const b=e.target.closest('[data-social-event]');if(!b)return;let a=readSocialEvents();if(b.dataset.socialCommand==='delete'){if(!confirm('Törlöd az eseményt?'))return;a=a.filter(x=>x.id!==b.dataset.socialEvent);}else a=a.map(x=>x.id===b.dataset.socialEvent?{...x,done:!x.done}:x);try{localStorage.setItem('sparhelt.social.events',JSON.stringify(a));document.getElementById('social-events').outerHTML=socialEvents();}catch{toast('A mentés nem sikerült.');}});

const SOCIAL_CHALLENGES=[['world','Három ország ízei','Főzz három különböző ország konyhájából.'],['pantry','Kamrakihívás','Készíts három ételt meglévő alapanyagokból.'],['veg','Zöld hét','Készíts öt növényi fogást.']];
function socialChallengeState(){try{return JSON.parse(localStorage.getItem('sparhelt.social.challenges')||'{}')||{};}catch{return {};}}
function socialChallenges(){const state=socialChallengeState();return `<section class="panel" id="social-challenges"><h2>Gasztronómiai kihívások</h2><p class="muted">Saját, kézzel vezetett teljesítés.</p>${SOCIAL_CHALLENGES.map(([id,title,desc])=>`<article class="card"><h3>${title}</h3><p>${desc}</p><label><input type="checkbox" data-social-challenge="${id}" ${state[id]?'checked':''}> Teljesítve</label></article>`).join('')}</section>`;}
document.addEventListener('change',e=>{const id=e.target.dataset.socialChallenge;if(!SOCIAL_CHALLENGES.some(x=>x[0]===id))return;try{const state=socialChallengeState();state[id]=e.target.checked;localStorage.setItem('sparhelt.social.challenges',JSON.stringify(state));}catch{e.target.checked=!e.target.checked;toast('A mentés nem sikerült.');}});

function socialShare(){return `<section class="panel"><h2>Recept megosztása</h2><form id="social-share"><label class="field"><span>Recept</span><select name="recipe">${RECIPES.map(r=>`<option value="${esc(r.id)}">${esc(r.name)}</option>`).join('')}</select></label><button class="btn" type="submit">Megosztható link</button></form><div id="social-share-result" aria-live="polite"></div></section>`;}
document.addEventListener('submit',async e=>{if(e.target.id!=='social-share')return;e.preventDefault();const id=new FormData(e.target).get('recipe'),r=RECIPES.find(x=>x.id===id);if(!r)return;const url=new URL(location.href);url.hash='/recept/'+encodeURIComponent(r.id);const out=document.getElementById('social-share-result');out.innerHTML=`<label class="field"><span>Receptlink</span><input readonly value="${esc(url.href)}"></label>`;try{await navigator.clipboard.writeText(url.href);toast('Receptlink másolva.');}catch{toast('A link kézzel másolható.');}});

function viewIntelligence(){
 const recipes=all(), rows=listFor(S.plan,byId(),nPortions()), summary=costSummary(rows);
 return `<header class="head"><h1>Sparhelt Intelligence</h1><p>Helyi, szabályalapú elemzés; nem AI-jelentés.</p></header><section class="panel"><h2>Receptellenőrzés és tápérték</h2><form id="intelligence-check"><label class="field"><span>Recept</span><select name="recipe">${recipes.map(r=>`<option value="${esc(r.id)}">${esc(r.name)}</option>`).join('')}</select></label><button class="btn" type="submit">Elemzés</button></form><div id="intelligence-result" aria-live="polite"></div></section><section class="panel"><h2>Heti bevásárlási előrejelzés</h2><p>Becsült kosár: ${ft(summary.basket)}</p><p>Kiszerelési többlet becsült értéke: ${ft(summary.surplusFt||0)}. Ez nem mért élelmiszerpazarlás.</p><a class="btn" href="#/lista">Részletes lista</a><a class="btn" href="#/online">AI-séf és ételfotó-becslés</a></section>`;
}
document.addEventListener('submit',e=>{
 if(e.target.id!=='intelligence-check')return;
 e.preventDefault();const r=byId()[new FormData(e.target).get('recipe')],out=document.getElementById('intelligence-result');if(!r||!out)return;
 const q=recipeQuality(r,ING);
 out.innerHTML=`<h3>${esc(r.name)}</h3><p>${q.complete?'Szerkezeti ellenőrzés rendben.':'Ellenőrzendő recept.'}</p><ul>${[...q.issues,...q.missing.map(id=>'Ismeretlen alapanyag: '+id)].map(x=>`<li>${esc(x)}</li>`).join('')}</ul><p>${q.complete?'Becsült tápérték adagonként: '+esc(num(mac(r).kcal))+' kcal.':'A hiányos recepthez nem közlünk tápértékbecslést.'}</p><p>Megadott elkészítési idő: ${esc(String(r.time))} perc.</p>`;
});
