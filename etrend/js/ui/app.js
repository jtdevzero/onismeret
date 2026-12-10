// SPARHELT – belépési pont: adatbetöltés, útválasztás, nézetek, eseménykezelés.
import { macrosOf, targetsFor, fmtAmount, zero, add, energyNeed, costOf, ACTIVITY, GOALS } from '../core/nutrition.js';
import { byPantryRank, dietBadges, ingredientViolations, violations, pantryMatch, ALLERGENS, DIETS, CONDITIONS } from '../core/filters.js';
import { DAYS, SLOTS, SLOT_NAMES, emptyPlan, portions, dayMacros, autoPlan, emptySlotsMessage, planText } from '../core/plan.js';
import { aggregateNeeds, shoppingList, splitList, sources, listText, costSummary, CATS } from '../core/shopping.js';
import { $, $$, esc, num, toast, icon } from './dom.js';
import { load, save, sanitize, defaults, loadStatus, STORAGE_KEY, SCHEMA, migrate, THEMES, emptyPlateDraft, validExpiry, listSnapshots, readSnapshot } from './store.js';
import { donut, bar, legend, weekBars, ring, trend } from './charts.js';
import { CUISINES, cuisineList } from '../core/cuisines.js';
import { drinkFor, catalogPairings } from '../core/drinks.js';
import { seasonalIngredients, setSeasonData } from '../core/offers.js';
import { COURSES, validCountryMenu, suggestCountryMenu, validGuestCount, guestMenuTitle, readGuestMenu, writeGuestMenu, MAX_MENU_GUESTS } from '../core/menus.js';
import { DRINK_KINDS, filterDrinks, partyPlan } from '../core/party.js';
import { dayKey, keyDate, shiftDay, weekdayOf, entryMacros, entryName, dayTotal, lastDays, streak, slotByHour, frequentEntries, weightSummary } from '../core/log.js';
import { combineHouseholdRecipes, newRecipeId } from '../core/cloud.js';
import { configureCloud, forgetCloudHousehold, initCloudStudio, viewCloudStudio, showImport } from './cloud-studio.js';
import { parseRecipeText, suggestIngredient } from '../core/recipe-text.js';
import { viewHome, balanceWidget } from './views/home.js';
import { viewAI, respond } from './views/ai.js';
import { viewKitchen, timerRows } from './views/kitchen.js';
import { viewExperience, viewAcademy as viewAcademyNew, viewPro, viewSocial, viewHub } from './views/studios.js';
import { recipeCard, drinkCard as drinkCardV2, sectionHead, media as mediaOf, difficulty } from './cards.js';
import { licenseUrl, MODIFIED } from '../core/credit.js';
const licenseLink = (name) => { const u = licenseUrl(name); return u ? `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer license">${esc(name)}</a>` : esc(name); };
import { normalizeText, parseMinutes, clock } from '../core/text.js';
import { AREAS, areaOf, buildTabbar, buildSidebar, buildMore } from './nav.js';
import { loadDrinkPhotos, saveDrinkPhoto, removeDrinkPhoto, clearDrinkPhotos, recipePhotoId } from './drink-photos.js';

let cloudOrigin = null;
let ING = {}, INGS = [], RECIPES = [], DRINKS = [], NOTES = {}, S;
let drinkPhotos = new Map();
const pendingPhotos = new Set();
const PAGE_SIZE = 24;
const ui = { q: '', meal: '', time: 0, sort: 'featured', showBanned: false, onlyPantry: false, pq: '', person: 0, servings: null, cuisine: '', logDate: null, logTab: 'r', tag: '', barKind: '', catOpen: {}, barLimit: 48, spiceLimit: 60, gq: '', barQuery: '', barSort: '', tasting: 'citrus', guests: 6, hours: 4, cocktailShare: .5, recipeFavorites: false, drinkFavorites: false, offerIndex: 0, menuDraft: null, collection: '', recipeLimit: PAGE_SIZE, planView: 'week', planDay: null, chat: [] };
const systemDark = matchMedia('(prefers-color-scheme: dark)');

const main = $('#main');
const all = () => [...RECIPES, ...S.custom];
const byId = () => Object.fromEntries(all().map((r) => [r.id, r]));
// Memoizált számítások (SPH-0030): a tápérték csak a receptől függ, a szűrési ok a profil tartalmától is.
const macCache = new WeakMap();
const mac = (r) => { let m = macCache.get(r); if (!m) { m = macrosOf(r.items, ING); macCache.set(r, m); } return m; };
const whyCache = new WeakMap();
let whyKey = '';
const why = (r) => {
  const key = JSON.stringify(S.profile);
  if (key !== whyKey) { whyKey = key; for (const k of whyCacheKeys) whyCache.delete(k); whyCacheKeys.length = 0; }
  let w = whyCache.get(r);
  if (!w) { w = violations(r, S.profile, ING); whyCache.set(r, w); whyCacheKeys.push(r); }
  return w;
};
const whyCacheKeys = [];
const okRecipes = () => all().filter((r) => !why(r).length);
const pantry = () => new Set(S.pantry);
const targets = () => targetsFor(S);
const nPortions = () => portions(S.people);
// Adatmentés láthatósága (SPH-0041): tartós tárolás kérése és 30 napos emlékeztető a fájlmentésre.
const BACKUP_KEY = 'etrend.backup';
const backupInfo = () => { try { return JSON.parse(localStorage.getItem(BACKUP_KEY)) || {}; } catch { return {}; } };
function markBackup() { try { localStorage.setItem(BACKUP_KEY, JSON.stringify({ ...backupInfo(), at: Date.now() })); } catch { /* nincs hely */ } }
let persistAsked = false;
function askPersist() {
  if (persistAsked) return;
  persistAsked = true;
  try { navigator.storage?.persist?.(); } catch { /* nem támogatott */ }
  const info = backupInfo();
  if (!info.since) { try { localStorage.setItem(BACKUP_KEY, JSON.stringify({ ...info, since: Date.now() })); } catch { /* nincs hely */ } }
}
function backupDue() {
  const info = backupInfo(), base = info.at || info.since;
  return Boolean(base) && Date.now() - base > 30 * 86400_000;
}
const commit = () => { const saved = save(S); if (saved) askPersist(); if (!saved) toast('A mentés nem sikerült: a böngésző tárhelye nem érhető el.'); return saved; };
const ft = (n) => `${num(Math.round(n / 10) * 10)} Ft`;
const cost = (r) => costOf(r.items, ING);
const favoriteKey = { recipe: 'favoriteRecipes', drink: 'favoriteDrinks' };
const favoriteButton = (kind, id, label = '') => `<button class="${label ? 'fav' : 'btn favorite'}"${label ? ` aria-label="${esc(label)}"` : ` id="${kind}-favorite"`} data-act="favorite" data-kind="${kind}" data-id="${esc(id)}" aria-pressed="${S[favoriteKey[kind]].includes(id)}">${icon('sziv')}${label ? '' : ' Mentés'}</button>`;
const favoriteFilter = (kind) => `<button class="catalog-choice favorite" id="${kind}-favorites" data-act="favoritefilter" data-kind="${kind}" aria-pressed="${ui[`${kind}Favorites`]}">${icon('sziv')} Kedvencek</button>`;
const SLOT_EMOJI = { reggeli: '🌅', ebed: '🍽️', vacsora: '🌙', snack: '🍎' };
const CAT_EMOJI = { hus: '🥩', hal: '🐟', tej: '🥚', novenyi: '🌱', zoldseg: '🥦', gyumolcs: '🍓', mag: '🥜', zsir: '🫒', kamra: '🥫', fuszer: '🧂' };
const em = (e) => `<span class="em" aria-hidden="true">${e}</span>`;
const slotName = (s) => `${em(SLOT_EMOJI[s])} ${SLOT_NAMES[s]}`;
const catName = (c) => `${em(CAT_EMOJI[c])} ${CATS[c]}`;
const today = () => dayKey(new Date());
const weekPlan = () => [...S.plan, ...S.listExtras.map((id) => ({ reggeli: id }))];
const listFor = (plan, map, servings) => shoppingList(plan, map, ING, servings, pantry(), S.pantryDetails, today());
const scale = (m, k) => { const o = zero(); return add(o, m, k); };
const catalogUrl = (id = '') => `#/receptek${id ? `/${id}` : ''}`;
const menuUrl = (id = '') => `#/menuk${id ? `/${id}` : ''}`;
const guestUrl = (country) => `#/vendegmenu/${country}`;
const recipeUrl = (id) => `#/recept/${encodeURIComponent(id)}`;
const searchText = normalizeText;
const countryRecipes = new Map();
// A nézetmodulok ezen az objektumon át érik el az alkalmazás állapotát és segédfüggvényeit.
const ctx = {
  get S() { return S; }, backupDue, ui, get ING() { return ING; }, get INGS() { return INGS; }, get DRINKS() { return DRINKS; }, get RECIPES() { return RECIPES; },
  all, byId, mac, why, okRecipes, pantry, targets, nPortions, cost, ft, today, scale, listFor, weekday: () => weekdayOf(today()),
  drinkPhoto: (d) => drinkPhotos.get(d.id) || '', weekPlan,
  timers: { list: () => [...kitchenTimers] }, cloudOrigin: () => cloudOrigin,
};

function applyTheme() {
  const dark = S.theme === 'dark' || (S.theme === 'system' && systemDark.matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  $('meta[name="theme-color"]').content = dark ? '#141311' : '#F3F0EA';
  $$('[data-act=theme]').forEach((toggle) => toggle.setAttribute('aria-pressed', dark));
  const end = $('#appbar-end');
  if (end && end.dataset.dark !== String(dark)) {
    end.dataset.dark = dark;
    end.innerHTML = `<a class="icon-btn" href="#/receptek?kereses" aria-label="Keresés a receptek között">${icon('kereses')}</a><button class="icon-btn" id="theme-switch" type="button" data-act="theme" aria-pressed="${dark}" aria-label="Sötét téma">${icon(dark ? 'nap' : 'hold')}</button><a class="icon-btn" href="#/profil" aria-label="Profil és beállítások">${icon('profil')}</a>`;
  }
}

function thumb(r, cls = 'ph') {
  if (r.img) return `<img class="${cls}" src="assets/img/${esc(r.img.file)}" alt="" loading="lazy" width="640" height="427">`;
  return `<div class="${cls} ph-none" aria-hidden="true">${icon('receptek')}</div>`;
}

// Fejléc-képsáv: ételfotó a háttérben, világos átmenettel a szöveg alatt.
const BANNERS = { naplo: 'steak-rukkola', receptek: 'shakshuka', menuk: 'shakshuka', kamra: 'csicseri-salata', tanyer: 'gorog-csirkesalata', lista: 'tojasos-lecso', profil: 'joghurtos-tal' };
function banner(view, prefer) {
  const map = byId(), r = [prefer, BANNERS[view]].map((id) => map[id]).find((x) => x && x.img);
  return r ? `<img class="head-bg" src="assets/img/${esc(r.img.file)}" alt="" width="1280" height="853">` : '';
}

// ---------- Heti terv ----------
const MONTHS_HU = ['január', 'február', 'március', 'április', 'május', 'június', 'július', 'augusztus', 'szeptember', 'október', 'november', 'december'];

function slot(r, di, s) {
  if (!r) return `<li class="slot slot-empty" data-d="${di}" data-s="${s}"><button data-act="pick" data-d="${di}" data-s="${s}"><span class="slot-l">${SLOT_NAMES[s]}</span><span class="slot-add">${icon('plusz', 'ic-sm')} Választás</span></button></li>`;
  const m = mac(r);
  return `<li class="slot" draggable="true" data-d="${di}" data-s="${s}"><a href="#/recept/${esc(r.id)}">${thumb(r, 'slot-ph')}<span class="slot-t"><span class="slot-l">${SLOT_NAMES[s]}</span><span class="slot-n">${esc(r.name)}</span><span class="slot-m num">${num(m.kcal)} kcal · ${num(m.p)} g fehérje</span></span></a>
    <span class="slot-acts"><button class="icon-btn" data-act="moveslot" data-d="${di}" data-s="${s}" aria-label="${esc(r.name)} áthelyezése">${icon('rendez')}</button><button class="icon-btn" data-act="pick" data-d="${di}" data-s="${s}" aria-label="${esc(r.name)} cseréje">${icon('ujra')}</button><button class="icon-btn" data-act="unpick" data-d="${di}" data-s="${s}" aria-label="${esc(r.name)} törlése: ${DAYS[di]}, ${SLOT_NAMES[s]}">${icon('x')}</button></span></li>`;
}

function dayCard(di, d, map, days, tg, todayIndex, { expanded = false } = {}) {
  return `<section class="day${di === todayIndex ? ' is-today' : ''}" id="week-day-${di}" tabindex="-1" aria-labelledby="d${di}"><header><h2 id="d${di}">${DAYS[di]}</h2>${di === todayIndex ? '<span class="tag tag-info">Ma</span>' : ''}${days[di].kcal ? `<span class="day-k num">${num(days[di].kcal)} kcal</span>` : ''}</header>
    ${days[di].kcal ? `<div class="day-b">${bar('Fehérje', days[di].p, tg('p'), 'p')}${bar('Szénhidrát', days[di].c, tg('c'), 'c', 'g', 'max')}${expanded ? bar('Zsír', days[di].f, tg('f'), 'f') : ''}</div>` : ''}
    <ul class="slots">${SLOTS.map((s) => slot(d[s] && map[d[s]], di, s)).join('')}</ul></section>`;
}

function monthView(map, days) {
  const now = keyDate(today()), y = now.getFullYear(), mo = now.getMonth(), first = new Date(y, mo, 1), count = new Date(y, mo + 1, 0).getDate(), lead = (first.getDay() + 6) % 7;
  const cells = [];
  for (let i = 0; i < lead; i++) cells.push('<li class="mcell is-blank" aria-hidden="true"></li>');
  for (let d = 1; d <= count; d++) {
    const key = dayKey(new Date(y, mo, d)), wd = weekdayOf(key), planned = SLOTS.filter((s) => S.plan[wd][s] && map[S.plan[wd][s]]).length, logged = (S.log[key] || []).length ? dayTotal(S.log[key], map, ING).kcal : 0;
    cells.push(`<li class="mcell${key === today() ? ' is-today' : ''}"><a href="#/naplo/${key}" aria-label="${d}. ${DAYS[wd]}: ${planned} tervezett étkezés${logged ? `, ${num(logged)} kcal naplózva` : ''}"><b>${d}</b><span class="mcell-dots" aria-hidden="true">${SLOTS.map((s) => `<i class="${S.plan[wd][s] ? 'on' : ''}"></i>`).join('')}</span>${logged ? `<small class="num">${num(logged)}</small>` : ''}</a></li>`);
  }
  return `<section class="panel"><div class="panel-h"><h2>${y}. ${MONTHS_HU[mo]}</h2><p class="muted">A heti terv hétről hétre ismétlődik; a pontok a tervezett étkezések, a szám a naplózott kcal.</p></div>
    <ol class="mgrid"><li class="mhead">H</li><li class="mhead">K</li><li class="mhead">Sz</li><li class="mhead">Cs</li><li class="mhead">P</li><li class="mhead">Sz</li><li class="mhead">V</li></ol><ul class="mgrid">${cells.join('')}</ul></section>`;
}

function viewPlan() {
  const map = byId(), t = targets(), me = S.people[ui.person] || S.people[0], k = me.share;
  const days = S.plan.map((d) => scale(dayMacros(d, map, ING), k));
  const filled = S.plan.filter((d) => SLOTS.some((s) => d[s])).length;
  const avg = filled ? scale(days.reduce((a, b) => add(a, b), zero()), 1 / filled) : zero();
  const first = ui.person === 0, tg = (key) => (first ? t[key] : 0);
  const who = S.people.length > 1 ? `<div class="seg" role="group" aria-label="Kinek a bevitele">${S.people.map((p, i) => `<button data-act="person" data-i="${i}" aria-pressed="${i === ui.person}">${esc(p.name)}</button>`).join('')}</div>` : '';
  const date = today(), todayIndex = weekdayOf(date);
  const weekCost = S.plan.reduce((sum, d) => sum + SLOTS.reduce((x, sl) => x + (d[sl] && map[d[sl]] ? cost(map[d[sl]]) : 0), 0), 0) * nPortions();
  const view = ['day', 'week', 'month'].includes(ui.planView) ? ui.planView : 'week';
  if (ui.planDay == null) ui.planDay = todayIndex;
  const body = view === 'month' ? monthView(map, days)
    : view === 'day' ? `<div class="daynav"><button class="btn" data-act="planday" data-v="-1" aria-label="Előző nap">${icon('balra')}</button><b>${DAYS[ui.planDay]}${ui.planDay === todayIndex ? ' · ma' : ''}</b><button class="btn" data-act="planday" data-v="1" aria-label="Következő nap">${icon('jobbra')}</button></div>
      <div class="day-solo">${dayCard(ui.planDay, S.plan[ui.planDay], map, days, tg, todayIndex, { expanded: true })}<section class="panel"><h2>Napi összesítő</h2><div class="macro">${donut(days[ui.planDay], 120)}${legend(days[ui.planDay])}</div></section></div>`
    : `<div class="week" data-view="week">${S.plan.map((d, di) => dayCard(di, d, map, days, tg, todayIndex)).join('')}</div>`;
  return `<header class="head"><div><p class="kicker">${S.people.length} fő · ${num(nPortions(), 2)} adag étkezésenként</p><h1>Heti terv</h1></div>
      <div class="acts plan-actions"><button class="btn btn-primary" data-act="auto">${icon('ai', 'ic-sm')} Töltsd ki a hetet</button>
        <details class="plan-options"><summary class="btn">Műveletek</summary><div class="plan-options-actions"><button class="btn" data-act="reroll">Új hét tervezése</button><button class="btn" data-act="planshare">Terv megosztása</button><button class="btn" data-act="plancopy">Terv másolása</button><button class="btn" data-act="print">Terv nyomtatása</button><button class="btn btn-quiet" data-act="clear">Hét ürítése</button><a class="btn btn-quiet" href="#/lista">Bevásárlólista</a></div></details></div></header>
    <p id="offline-ready" class="muted" role="status"></p>
    <div class="plan-bar"><div class="seg" role="tablist" aria-label="Nézet">${[['day', 'Nap'], ['week', 'Hét'], ['month', 'Naptár (sablon)']].map(([v, l]) => `<button role="tab" data-act="set" data-k="planView" data-v="${v}" aria-selected="${v === view}">${l}</button>`).join('')}</div>${who}</div>
    ${filled ? `<section class="plan-summary" aria-label="Heti összesítés"><dl class="kpis"><div class="kpi"><dt>Napi átlag</dt><dd>${num(avg.kcal)}<small> kcal</small></dd><small>${filled} megtervezett nap</small></div><div class="kpi"><dt>Fehérje / nap</dt><dd>${num(avg.p)}<small> g</small></dd><small>cél: ${tg('p') ? `${num(tg('p'))} g` : '–'}</small></div><div class="kpi"><dt>Heti költség</dt><dd>≈ ${ft(weekCost)}</dd><small>becsült, ${num(nPortions(), 2)} adaggal</small></div></dl></section>` : ''}
    ${body}`;
}

function askChef(intent, text) {
  ui.chat.push({ role: 'user', text });
  const slotMsg = { role: 'chef', loading: true };
  ui.chat.push(slotMsg);
  render({ keepPosition: true });
  setTimeout(() => {
    Object.assign(slotMsg, respond(ctx, intent, text), { loading: false });
    if (location.hash.startsWith('#/ai')) { render({ keepPosition: true }); $('.msg-chef:last-child')?.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }
  }, 280);
}

function openMove(di, s) {
  const dlg = $('#dlg'), r = byId()[S.plan[di][s]];
  dlg.innerHTML = `<form method="dialog" class="dlg-h"><h2 id="dlg-title">Áthelyezés</h2><button class="icon-btn" aria-label="Bezárás">${icon('x')}</button></form>
    <div class="dlg-b"><p><b>${esc(r?.name || '')}</b> · ${DAYS[di]}, ${SLOT_NAMES[s]}. Válaszd ki az új helyét; ha foglalt, a két étel helyet cserél.</p>
    <div class="movegrid">${DAYS.map((d, i) => `<div class="moverow"><span>${d.slice(0, 3)}</span>${SLOTS.map((sl) => `<button class="btn btn-sm" data-act="moveto" data-from-d="${di}" data-from-s="${s}" data-d="${i}" data-s="${sl}"${i === di && sl === s ? ' disabled' : ''} aria-label="${d}, ${SLOT_NAMES[sl]}${S.plan[i][sl] ? ' (foglalt)' : ''}">${SLOT_NAMES[sl].slice(0, 3)}${S.plan[i][sl] ? ' •' : ''}</button>`).join('')}</div>`).join('')}</div></div>`;
  dlg.showModal();
}
function swapSlots(d1, s1, d2, s2) {
  if (d1 === d2 && s1 === s2) return false;
  const a = S.plan[d1][s1], b = S.plan[d2][s2];
  S.plan[d2][s2] = a; S.plan[d1][s1] = b;
  return true;
}

function openPicker(di, s) {
  const p = pantry();
  const list = okRecipes().filter((r) => r.meals.includes(s)).map((r) => ({ r, m: mac(r), pm: pantryMatch(r, p, ING) })).sort((a, b) => byPantryRank(a.pm, b.pm) || b.m.p - a.m.p);
  const dlg = $('#dlg');
  dlg.innerHTML = `<form method="dialog" class="dlg-h"><h2 id="dlg-title">${DAYS[di]} · ${SLOT_NAMES[s]}</h2><button class="icon-btn" aria-label="Bezárás">${icon('x')}</button></form>
    <div class="dlg-b">${list.length ? `<ul class="picklist">${list.map(({ r, m, pm }) => `<li><button data-act="choose" data-d="${di}" data-s="${s}" data-id="${esc(r.id)}">${thumb(r, 'slot-ph')}<span class="slot-t"><span class="slot-n">${esc(r.name)}</span><span class="slot-m">${num(m.kcal)} kcal · ${num(m.p)} g fehérje · ${num(m.c)} g szénh.${S.pantry.length ? ` · otthon ${pm.have.length}/${pm.have.length + pm.missing.length}` : ''}</span></span></button></li>`).join('')}</ul>` : '<p class="empty">Ehhez az étkezéshez a mostani kizárások mellett nincs választható recept. Lazíts a szűrőkön a Profil oldalon.</p>'}</div>`;
  dlg.showModal();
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
  return `<header class="head"><div><p class="kicker">Táplálkozás</p><h1>${isToday ? 'Mai napló' : esc(label)}</h1>
      <p class="lead">${entries.length ? (left >= 0 ? `Még ${num(left)} kalória fér a napba.` : `${num(-left)} kalóriával a napi cél fölött jársz.`) : 'Egy koppintással naplózhatod, amit a tervből megettél, vagy beírhatsz bármi mást.'}</p></div>
      <div class="daynav logdate"><button class="btn" data-act="logday" data-v="-1" aria-label="Előző nap">←</button><span class="datel">${isToday ? 'Ma' : esc(label)}</span><button class="btn" data-act="logday" data-v="1" aria-label="Következő nap"${isToday ? ' disabled' : ''}>→</button>${isToday ? '' : '<button class="btn btn-primary" data-act="logday" data-v="0">Ma</button>'}</div></header>
    <section class="nd" aria-label="Napi összesítő">
      <div class="nd-main widget"><div class="nd-ring">${ring(tot.kcal, t.kcal, { size: 148, kind: 'k', label: 'Napi energia', unit: 'kcal' })}<div><h2>${esc(me.name)} napja</h2><p class="muted num">Cél: ${num(t.kcal)} kcal${st > 1 ? ` · ${st} napja vezeted` : ''}</p><p class="nd-left"><b class="num">${num(Math.abs(left))}</b> kcal ${left < 0 ? 'a cél felett' : 'maradt'}</p></div></div></div>
      <div class="nd-macros widget"><h2 class="sr">Makrók</h2>${[['Fehérje', tot.p, t.p, 'p', 'max'], ['Szénhidrát', tot.c, t.c, 'c', 'max'], ['Zsír', tot.f, t.f, 'f', 'max']].map(([l, v, g, k]) => `<div class="nd-m">${ring(v, g, { size: 64, kind: k, label: l, unit: 'g' })}<div><b>${l}</b><small class="num">${num(v)} / ${num(g)} g</small></div></div>`).join('')}</div>
      <div class="nd-water widget"><h2>Folyadék</h2><div class="nd-m">${ring(w * 250, 2000, { size: 64, kind: 'w', label: 'Folyadék', unit: 'ml' })}<div><b class="num">${num(w * 0.25, 2)} l</b><small>${w} pohár · cél 2 l</small></div></div><div class="stepper" role="group" aria-label="Megivott pohár víz"><button data-act="water" data-v="-1" aria-label="Egy pohárral kevesebb">−</button><output>${w} / 8</output><button data-act="water" data-v="1" aria-label="Egy pohárral több">+</button></div></div>
    </section>
    ${viewLogShortcuts(key, map)}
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
    const text = searchText([recipe.name, CUISINES[recipe.cuisine]?.name, ...(recipe.meals || []).map((m) => SLOT_NAMES[m] || m), ...(recipe.tags || []), ...recipe.items.map(([id]) => ING[id]?.name || id)].join(' '));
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
  const rated = (r) => S.ratings[r.id] || 0;
  const recommended = (a, b) => rated(b.r) - rated(a.r) || featured(a.r.id) - featured(b.r.id) || Number(Boolean(b.r.img)) - Number(Boolean(a.r.img)) || a.r.name.localeCompare(b.r.name, 'hu');
  const sorts = { featured: recommended, ft: (a, b) => cost(a.r) - cost(b.r), p: (a, b) => b.m.p - a.m.p, ratio: (a, b) => b.m.p / b.m.kcal - a.m.p / a.m.kcal, c: (a, b) => a.m.c - b.m.c, time: (a, b) => (a.r.time || Infinity) - (b.r.time || Infinity), pantry: (a, b) => byPantryRank(a.pm, b.pm), kcal: (a, b) => a.m.kcal - b.m.kcal };
  if (ui.sort === 'new') list.reverse();
  else if (terms.length && ui.sort === 'featured') {
    // Relevancia: a névben szereplő találat előzze meg az alapanyag-találatot.
    const rank = (r) => { const n = searchText(r.name); return terms.every((t) => n.startsWith(t) || n.includes(' ' + t)) ? 0 : terms.every((t) => n.includes(t)) ? 1 : 2; };
    list.sort((a, b) => rank(a.r) - rank(b.r) || recommended(a, b));
  } else list.sort(sorts[ui.sort] || recommended);
  const cl = cuisineList(RECIPES), cur = cl.find((c) => c.id === ui.cuisine);
  if (cur) list = list.filter((x) => x.r.cuisine === cur.id);
  const countries = cl.filter((c) => c.country).length;
  const strip = `<section class="cuisine-shelf" aria-labelledby="cuisine-shelf-title"><h2 id="cuisine-shelf-title" class="sr">Konyhák</h2><div class="rail rail-cuisines cuis" role="group" aria-label="Konyha">
    <button class="cc cc-all" id="cuisine-all" data-act="set" data-k="cuisine" data-v="" aria-pressed="${!cur}"><span class="cc-media cc-all-media">${icon('glob')}</span><span class="cc-name">Minden konyha</span><span class="cc-count">${cl.length} válogatás</span></button>
    ${cl.map((c) => `<button class="cc" id="cuisine-${c.id}" data-act="set" data-k="cuisine" data-v="${c.id}" aria-pressed="${c.id === ui.cuisine}"><span class="cc-media">${c.cover ? thumb(c.cover, 'ph') : ''}</span><span class="cc-name">${c.name}</span><span class="cc-count">${c.count} recept</span></button>`).join('')}</div></section>`;
  const seg = (name, label, val, opts) => `<div class="field"><span>${label}</span><div class="seg" role="group" aria-label="${label}">${opts.map(([v, l]) => `<button id="recipe-${name}-${v || 'all'}" data-act="set" data-k="${name}" data-v="${v}" aria-pressed="${String(val) === String(v)}">${l}</button>`).join('')}</div></div>`;
  const filterCount = [ui.meal, ui.tag, ui.time, ui.onlyPantry, ui.showBanned].filter(Boolean).length;
  const title = cur ? (cur.country ? `${cur.name} konyha` : cur.name) : 'Receptek';
  return `<header class="catalog-head"><div><p class="kicker">${cur ? `${cur.count} recept` : `${all().length} recept · ${countries} ország`}</p><h1>${title}</h1></div><div class="acts"><a class="btn btn-sm" href="${menuUrl(cur?.country ? cur.id : '')}">Országmenük ${icon('nyil', 'ic-sm')}</a><a class="btn btn-sm" href="#/tanyer">Saját étel</a></div></header>
    <section class="recipe-tools" aria-label="Receptkereső és szűrők">
      <label class="search world-search"><span class="sr">Keresés névre, konyhára vagy alapanyagra</span>${icon('kereses')}<input type="search" id="q" value="${esc(ui.q)}" placeholder="Étel, konyha vagy alapanyag" autocomplete="off" enterkeyhint="search"></label>
      <div class="chips collection-strip" role="group" aria-label="Válogatások">${COLLECTIONS.map(([id, name]) => `<button class="chip" data-act="collection" data-v="${id}" id="collection-${id || 'all'}" aria-pressed="${ui.collection === id}">${name}</button>`).join('')}</div>
      <details class="recipe-refine filter-panel"${$('.recipe-refine')?.open ? ' open' : ''}><summary>${icon('szuro')} Szűrők és rendezés${filterCount ? ` <span class="tag tag-info">${filterCount} aktív</span>` : ''}</summary>
      <div class="filter-body"><div class="grid2"><label class="field"><span>Ország vagy konyha</span><select id="recipe-country"><option value="">Minden ország</option>${cuisineOptions(cl, cur?.id)}</select></label>
      <label class="field"><span>Rendezés</span><select id="sort">${[['featured', 'Ajánlott'], ['new', 'Legújabb'], ['p', 'Fehérjedús'], ['ratio', 'Fehérje / kcal'], ['c', 'Kevesebb szénh.'], ['kcal', 'Kevesebb kcal'], ['ft', 'Alacsonyabb ár'], ['time', 'Gyorsabb'], ['pantry', 'Kamra szerint']].map(([v, l]) => `<option value="${v}"${ui.sort === v ? ' selected' : ''}>${l}</option>`).join('')}</select></label></div>
        ${seg('meal', 'Étkezés', ui.meal, [['', 'Mind'], ...SLOTS.map((s) => [s, SLOT_NAMES[s]])])}
        ${seg('tag', 'Fogás', ui.tag, [['', 'Mind'], ['desszert', 'Desszert'], ['buli', 'Bulisnack']])}
        ${seg('time', 'Elkészítési idő', ui.time, [[0, 'Bármennyi'], [15, '≤ 15 perc'], [30, '≤ 30 perc']])}
      <div class="recipe-tools-checks"><label class="check"><input id="recipe-pantry" type="checkbox" data-act="toggle" data-k="onlyPantry"${ui.onlyPantry ? ' checked' : ''}> Legfeljebb 2 alapanyag hiányzik</label>
      ${banned ? `<label class="check"><input id="recipe-banned" type="checkbox" data-act="toggle" data-k="showBanned"${ui.showBanned ? ' checked' : ''}> Kizártak mutatása (${banned})</label>` : ''}</div></div></details>
    </section>
    ${strip}
    <div class="library-results"><h2>${collection[0] ? collection[1] : cur ? `${cur.name} receptek` : 'Minden recept'}</h2><p class="count" role="status">${list.length} találat</p>${favoriteFilter('recipe')}</div>
    ${list.length ? `<ul class="cards catalog-cards">${list.slice(0, ui.recipeLimit).map(card).join('')}</ul>
    ${list.length > ui.recipeLimit ? `<div class="library-more"><button id="recipes-more" class="btn" data-act="moreRecipes">További receptek</button><small>${ui.recipeLimit} / ${list.length} recept</small></div>` : ''}` : `<div class="state"><span aria-hidden="true">${icon('kereses')}</span><h2>Nincs találat</h2><p>${ui.recipeFavorites && !S.favoriteRecipes.length ? 'A receptek adatlapjáról mentheted a kedvenceidet.' : 'Próbálj másik kulcsszót, vagy oldj a szűrőkön.'}</p><button class="btn" data-act="resetfilters">Szűrők törlése</button></div>`}`;
}

const card = (entry) => recipeCard(ctx, entry);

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

const stepMinutes = parseMinutes;

/** Hasonló tápértékű alapanyagok: azonos kategória, közeli energia- és fehérjetartalom, és nem hoznak be új allergént. */
function substitutes(r) {
  const out = [];
  for (const [id] of [...r.items].sort((a, b) => b[1] - a[1]).slice(0, 6)) {
    const i = ING[id];
    if (!i || i.cat === 'fuszer') continue;
    const near = INGS.filter((o) => o.id !== id && o.cat === i.cat && !r.items.some(([x]) => x === o.id)
      && Math.abs(o.kcal - i.kcal) <= i.kcal * 0.25 + 8 && Math.abs(o.p - i.p) <= i.p * 0.3 + 2 && o.allergens.every((a) => i.allergens.includes(a)) && !ingredientViolations(o, S.profile).length)
      .sort((a, b) => Math.abs(a.kcal - i.kcal) - Math.abs(b.kcal - i.kcal)).slice(0, 3);
    if (near.length) out.push({ from: i, to: near });
    if (out.length >= 4) break;
  }
  return out;
}

function relatedRecipes(r) {
  const base = new Set(r.items.map(([id]) => id));
  return okRecipes().filter((x) => x.id !== r.id && x.img).map((x) => ({ x, s: x.items.filter(([id]) => base.has(id)).length / base.size + (x.cuisine === r.cuisine ? .3 : 0) }))
    .sort((a, b) => b.s - a.s || a.x.id.localeCompare(b.x.id)).slice(0, 8).map((e) => e.x);
}

function viewRecipe(id) {
  const recipes = byId(), r = Object.hasOwn(recipes, id) ? recipes[id] : undefined;
  if (!r) return `<div class="state state-error"><span aria-hidden="true">${icon('hiba')}</span><h1>Nincs ilyen recept</h1><p>A hivatkozott recept nem található.</p><a class="btn btn-primary" href="#/receptek">Vissza a receptekhez</a></div>`;
  const m = mac(r), w = why(r), p = pantry(), n = ui.servings ?? nPortions(), cu = CUISINES[r.cuisine];
  const photoId = recipePhotoId(r.id), ownPhoto = drinkPhotos.get(photoId), photo = ownPhoto || (r.img && `assets/img/${r.img.file}`);
  const missing = r.items.filter(([iid]) => !p.has(iid));
  const main = [...r.items].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([iid]) => ING[iid].name.toLowerCase());
  const intro = `${cu ? `${cu.name} konyha` : 'Saját recept'}${r.time ? `, ${r.time} perc alatt elkészíthető` : ''}. Fő alapanyagai: ${main.length > 1 ? `${main.slice(0, -1).join(', ')} és ${main.at(-1)}` : main[0]}.`;
  const rows = r.items.map(([iid, g]) => {
    const i = ING[iid], home = p.has(iid);
    return `<li class="ing${home ? ' is-home' : ''}"><label class="ing-r"><input type="checkbox" aria-label="${esc(i.name)} előkészítve"><span class="ing-n">${esc(i.name)}${home ? ' <span class="tag tag-ok">otthon van</span>' : ''}</span><span class="ing-a num">${i.cat === 'fuszer' && g <= 3 ? 'ízlés szerint' : esc(fmtAmount(g * n, i))}</span></label><button class="ing-i" data-act="ingopen" data-id="${esc(iid)}" aria-label="${esc(i.name)}: leírás és tápérték">${icon('info', 'ic-sm')}</button></li>`;
  }).join('');
  const where = `<details class="ing-where"><summary>Hol kapható?</summary><ul>${r.items.map(([iid]) => { const src = sources(ING[iid]); return `<li><b>${esc(ING[iid].name)}</b><span class="src">${src.online.map((o) => `<a href="${esc(o.url)}" target="_blank" rel="noopener noreferrer">${esc(o.name)} ${icon('kulso', 'ic-sm')}</a>`).join('')}</span></li>`; }).join('')}</ul><p class="muted">Személyesen: piac, diszkont- és hipermarketek, szaküzletek.</p></details>`;
  const steps = r.steps.map((s, i) => { const min = stepMinutes(s); return `<li class="step"><span class="step-n num">${i + 1}</span><div><p>${esc(s)}</p>${min ? `<button class="btn btn-sm" data-act="steptimer" data-min="${min}" data-name="${esc(`${r.name} · ${i + 1}. lépés`)}">${icon('idozito', 'ic-sm')} ${min} perces időzítő</button>` : ''}</div></li>`; }).join('');
  const dr = r.custom ? null : drinkFor(r, ING), pairings = r.custom ? [] : catalogPairings(r, ING, DRINKS), subs = substitutes(r), rel = relatedRecipes(r);
  const cost1 = cost(r), inList = S.listExtras.includes(r.id);
  return `<article class="recipe">
    <header class="rp-hero">
      <div class="rp-photo">${photo ? `<img src="${esc(photo)}" alt="" width="960" height="720" fetchpriority="high" decoding="async">` : `<div class="ph ph-none" aria-hidden="true">${icon('receptek')}</div>`}
        <a class="icon-btn rp-back no-print" href="${catalogUrl(ui.cuisine)}" aria-label="Vissza a receptekhez">${icon('balra')}</a>${favoriteButton('recipe', r.id, `${r.name} · mentés`)}</div>
      <div class="rp-title"><p class="kicker">${esc(cu?.name || 'Recept')} · ${r.meals.map((s) => SLOT_NAMES[s]).join(' · ')}</p><h1>${esc(r.name)}</h1><p class="rp-intro">${esc(intro)}</p>${(() => { const b = dietBadges(r, ING); return b.length ? `<ul class="diet-badges" aria-label="Étrendi jelzések az alapanyag-adatok alapján">${b.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''; })()}
        <dl class="rp-facts"><div><dt>Idő</dt><dd>${r.time ? `${r.time} perc` : '–'}</dd></div><div><dt>Adag</dt><dd>${num(n, 2)}</dd></div><div><dt title="Becslés a lépésszámból és az időből">Nehézség</dt><dd>${difficulty(r)}</dd></div><div><dt>Költség</dt><dd>≈ ${ft(cost1)}<small>/adag</small></dd></div></dl>
        <div class="rp-actions no-print">${r.steps.length ? `<button id="recipe-cook" class="btn btn-accent btn-lg" data-act="cook" data-id="${esc(r.id)}">${icon('lejatsz')} ${S.cookDraft?.id === r.id ? 'Főzés folytatása' : 'Főzés indítása'}</button>` : ''}
          <div class="rp-secondary">${favoriteButton('recipe', r.id)}<button class="btn" data-act="rate" data-id="${esc(r.id)}" data-v="1" aria-pressed="${S.ratings[r.id] === 1}">Nagyon tetszett</button><button class="btn" data-act="rate" data-id="${esc(r.id)}" data-v="-1" aria-pressed="${S.ratings[r.id] === -1}" title="Nem kerül be az automatikus tervbe">Nem kérem többet</button><button class="btn" data-act="planadd" data-id="${esc(r.id)}">${icon('terv')} Tervhez adom</button><button class="btn" data-act="${inList ? 'listdel' : 'listadd'}" data-id="${esc(r.id)}" aria-pressed="${inList}">${icon(inList ? 'pipa' : 'kosar')} ${inList ? 'A listán van' : 'Listára'}</button></div></div>
      </div></header>
    ${w.length ? `<div class="alert no-print" role="note"><strong>Nem felel meg a beállításaidnak.</strong><ul>${w.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>` : ''}
    <div class="rp-cols">
      <section class="rp-ing" aria-labelledby="ing-t"><div class="panel-h"><h2 id="ing-t">Alapanyagok</h2><div class="stepper" role="group" aria-label="Adagok száma"><button data-act="serv" data-v="-0.25" aria-label="Kevesebb adag">−</button><output>${num(n, 2)} adag</output><button data-act="serv" data-v="0.25" aria-label="Több adag">+</button></div></div>
        <div class="chips serv-quick" role="group" aria-label="Gyors adagszám">${[1, 2, 4, 6].map((q) => `<button class="chip" data-act="servset" data-v="${q}" aria-pressed="${n === q}">${q} adag</button>`).join('')}</div>
        <p class="rp-stock ${missing.length ? '' : 'is-all'}">${missing.length ? `${icon('figyelem', 'ic-sm')} ${missing.length} hozzávaló hiányzik a kamrából` : `${icon('siker', 'ic-sm')} Minden hozzávaló megvan`}</p>
        <ul class="ings">${rows}</ul>${where}${r.custom ? `<button class="btn btn-quiet" data-act="delcustom" data-id="${esc(r.id)}">Saját étel törlése</button>` : ''}</section>
      <section class="rp-steps" aria-labelledby="steps-t"><h2 id="steps-t">Elkészítés</h2>${r.steps.length ? `<ol class="steps">${steps}</ol>` : '<p class="muted">Saját összeállítás, elkészítési leírás nélkül.</p>'}</section></div>
    <section class="rp-nutri panel" aria-labelledby="nut-t"><h2 id="nut-t">Tápérték egy adagra</h2><div class="macro">${donut(m, 120)}${legend(m)}</div>
      <form class="addplan no-print" data-form="addeat"><p class="muted">Napi cél: ${num(targets().kcal)} kcal. A számítás az alapanyagok táblázati értékeiből készül.</p><button type="button" class="btn" data-act="eat" data-id="${esc(r.id)}">Megettem ma</button></form></section>
    ${subs.length ? `<section class="panel" aria-labelledby="sub-t"><h2 id="sub-t">Helyettesítések</h2><p class="muted">Hasonló tápértékű alapanyagok, amelyek nem hoznak be új allergént. A főzési időt és az ízt ellenőrizd.</p><ul class="subs">${subs.map(({ from, to }) => `<li><b>${esc(from.name)}</b><span>${icon('jobbra', 'ic-sm')}</span><span>${to.map((o) => esc(o.name)).join(' · ')}</span></li>`).join('')}</ul></section>` : ''}
    ${dr ? `<section class="panel" aria-labelledby="dr-t"><h2 id="dr-t">Italpárosítás</h2>${pairingTiles(pairings)}<dl class="pairing-note"><dt>Alkoholmentes alternatíva</dt><dd>${esc(dr.na)}</dd>${dr.alc ? `<dt>Másik ital</dt><dd>${esc(dr.alc)}</dd>` : ''}</dl><p class="muted">${esc(dr.note)}</p></section>` : ''}
    ${rel.length ? `<section class="sec" aria-labelledby="rel-t">${sectionHead('Kapcsolódó receptek').replace('<h2>', '<h2 id="rel-t">')}<ul class="rail">${rel.map((x) => card({ r: x, m: mac(x), w: [] })).join('')}</ul></section>` : ''}
    <footer class="rp-foot no-print"><div class="acts cb-save"><label class="field"><span>Szakácskönyvbe</span><select id="cb-pick">${S.cookbooks.map((b, i) => `<option value="${i}">${esc(b.name)}${b.ids.includes(r.id) ? ' ✓' : ''}</option>`).join('')}<option value="new">Új könyv: Kedvenceim</option></select></label><button class="btn" data-act="cbsave" data-id="${esc(r.id)}">Mentés a könyvbe</button></div><div class="acts"><label class="btn btn-sm photo-upload">${icon('kamera', 'ic-sm')} Saját ételfotó<input class="sr" id="recipe-photo-file" data-id="${esc(r.id)}" type="file" accept="image/jpeg,image/png,image/webp,image/avif"${pendingPhotos.has(photoId) ? ' disabled' : ''}></label>${ownPhoto ? `<button class="btn btn-sm btn-quiet" data-act="recipephotoremove" data-id="${esc(r.id)}">Saját fotó eltávolítása</button>` : ''}${r.custom ? '' : `<button class="btn btn-sm btn-quiet" data-act="shareRecipe" data-id="${esc(r.id)}">${icon('megosztas', 'ic-sm')} Link másolása</button>`}<button class="btn btn-sm btn-quiet" data-act="print">${icon('nyomtat', 'ic-sm')} Nyomtatás</button>
      ${r.video ? `<a class="btn btn-sm btn-quiet" href="${esc(r.video.url)}" target="_blank" rel="noopener noreferrer">${icon('video', 'ic-sm')} ${r.video.title ? 'Videó a YouTube-on' : 'Videók keresése'}</a>` : ''}</div>
      ${r.custom ? '' : '<label class="field recipe-link-field" id="recipe-link-field" hidden><span>Másolható receptlink</span><input id="recipe-link" type="url" readonly></label>'}
      ${r.source ? `<p><a href="${esc(r.source)}" target="_blank" rel="noopener noreferrer">Importált recept forrása</a></p>` : ''}
      ${ownPhoto ? '<p class="credit">Saját fotó · ezen az eszközön tárolva</p>' : r.img ? `<p class="credit">Fotó: ${esc(r.img.author)}, ${licenseLink(r.img.license)}, <a href="${esc(r.img.source)}" target="_blank" rel="noopener noreferrer">Wikimedia Commons</a>. ${MODIFIED} A kép illusztráció, az étel ettől eltérhet.</p>` : ''}</footer></article>`;
}

let cookTicker;
const timeLeft = (endsAt) => Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));

function refreshCookTimer() {
  const endsAt = S.cookDraft?.endsAt;
  if (!endsAt) return;
  const seconds = timeLeft(endsAt), output = $('#cook-timer-display');
  if (output) {
    output.textContent = clock(seconds);
    output.classList.toggle('is-done', !seconds);
    if (!seconds) $('[data-act=cookTimerClear]').textContent = 'Törlés';
  }
  if (!seconds && cookTicker !== undefined) {
    clearInterval(cookTicker);
    cookTicker = undefined;
    toast('Lejárt a konyhai időzítő.');
    alertDone('Konyhai időzítő');
  }
}

function scheduleCookTimer() {
  clearInterval(cookTicker);
  cookTicker = undefined;
  if (S.cookDraft?.endsAt && timeLeft(S.cookDraft.endsAt)) cookTicker = setInterval(refreshCookTimer, 1000);
}

let finishedCook = null;
/** A főzés lezárása: naplózás és kamra-levonás kérésre (soha nem automatikusan). */
function showCookFinish(recipe) {
  const dlg = $('#dlg');
  dlg.innerHTML = `<form method="dialog" class="cook-h"><button class="icon-btn" aria-label="Bezárás">${icon('x')}</button><div class="cook-title"><h2 id="dlg-title">Elkészült: ${esc(recipe.name)}</h2><p class="num">${num(finishedCook.servings, 2)} adag</p></div></form>
    <div class="cook-body"><p class="lead">Jó étvágyat! Ha szeretnéd, rögzítsd az elkészült ételt.</p>
      <div class="cook-finish-actions"><button class="btn btn-xl btn-primary" data-act="cookLog">${icon('grafikon')}<span>Naplózom a mai napra</span></button>
      <button class="btn btn-xl" data-act="cookPantry">${icon('kamra')}<span>Levonás a kamrából</span></button>
      <button class="btn btn-xl btn-quiet" data-act="cookClose"><span>Bezárás</span></button></div>
      <p class="muted">A kamrából csak azok az alapanyagok vonódnak le, amelyeknél megadtad a mennyiséget.</p></div>`;
  $('[data-act=cookLog]', dlg)?.focus();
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
  const step = recipe.steps[index], next = recipe.steps[index + 1];
  const suggested = stepMinutes(step) || 5;
  const text = searchText(step);
  const needed = recipe.items.filter(([id]) => searchText(ING[id].name).split(/\s+/).some((word) => word.length > 3 && text.includes(word.slice(0, Math.max(4, word.length - 2)))));
  const button = (to, label, cls = '') => `<button class="btn btn-xl ${cls}" data-act="cook" data-id="${esc(recipe.id)}" data-step="${to}" data-cook-direction="${to < index ? 'previous' : 'next'}">${icon(to < index ? 'balra' : 'jobbra')}<span>${label}</span></button>`;
  const amount = (id, grams) => ING[id].cat === 'fuszer' && grams <= 3 ? 'ízlés szerint' : fmtAmount(grams * draft.servings, ING[id]);
  const timer = draft.endsAt
    ? `<div class="cook-timer is-running"><span><small>Időzítő · ${draft.timerStep + 1}. lépés</small><strong id="cook-timer-display" class="num" role="timer" aria-label="Hátralévő idő"></strong></span><div class="acts"><button class="btn" data-act="cookTimerPause">${icon('szunet')} Szünet</button><button class="btn btn-quiet" data-act="cookTimerClear">${timeLeft(draft.endsAt) ? 'Időzítő leállítása' : 'Törlés'}</button></div></div>`
    : draft.pausedLeft
      ? `<div class="cook-timer is-paused"><span><small>Szüneteltetve · ${draft.timerStep + 1}. lépés</small><strong class="num">${clock(draft.pausedLeft)}</strong></span><div class="acts"><button class="btn btn-primary" data-act="cookTimerResume">${icon('lejatsz')} Folytatás</button><button class="btn btn-quiet" data-act="cookTimerClear">Törlés</button></div></div>`
      : `<form class="cook-timer" data-form="cookTimer"><label class="field"><span>Időzítő (perc)</span><input id="cook-minutes" name="minutes" type="number" min="1" max="180" inputmode="numeric" step="1" value="${suggested}" required></label><button class="btn btn-primary">${icon('idozito')} Indítás</button></form>`;
  dlg.classList.add('cook-dlg');
  dlg.innerHTML = `<form method="dialog" class="cook-h"><button class="icon-btn" aria-label="Főzőmód bezárása">${icon('x')}</button><div class="cook-title"><h2 id="dlg-title">${esc(recipe.name)}</h2><p class="num">${index + 1} / ${recipe.steps.length}. lépés</p></div><span class="cook-spacer"></span></form>
    <div class="cook-seg" role="progressbar" aria-label="Elkészítési lépés" aria-valuemin="1" aria-valuemax="${recipe.steps.length}" aria-valuenow="${index + 1}">${recipe.steps.map((_, i) => `<span class="${i < index ? 'is-done' : i === index ? 'is-now' : ''}"></span>`).join('')}</div>
    <div class="cook-body"><p class="cook-mode-step" id="cook-mode-step" tabindex="-1">${esc(step)}</p>
      ${needed.length ? `<div class="cook-needed"><h3>Ehhez a lépéshez</h3><ul>${needed.map(([id, g]) => `<li><b>${esc(ING[id].name)}</b><span class="num">${esc(amount(id, g))}</span></li>`).join('')}</ul></div>` : ''}
      ${timer}
      <div class="cook-tools no-print"><button class="btn btn-sm" id="chef-read" type="button">${icon('hang', 'ic-sm')} Felolvasás</button><button class="btn btn-sm btn-quiet" id="chef-stop" type="button">Felolvasás leállítása</button><button class="btn btn-sm" id="chef-voice" type="button">${icon('mikrofon', 'ic-sm')} Hangparancs</button><button class="btn btn-sm btn-quiet" id="cook-wake" type="button" data-act="cookWake" aria-pressed="${Boolean(wakeLock)}">${icon('nap', 'ic-sm')} Ébren tartás</button></div>
      <p id="chef-status" class="muted cook-status" role="status">${'wakeLock' in navigator ? '' : 'A böngésző nem támogatja a kijelző ébren tartását.'}</p>
      <details class="cook-ingredients"${ingredientsOpen ? ' open' : ''}><summary>Összes hozzávaló · ${num(draft.servings, 2)} adag</summary><ul>${recipe.items.map(([id, grams]) => `<li><label><input type="checkbox" data-cook-check="${esc(id)}"${draft.checked.includes(id) ? ' checked' : ''}><span>${esc(ING[id].name)}</span><b class="num">${esc(amount(id, grams))}</b></label></li>`).join('')}</ul></details></div>
    <div class="cook-foot">${next ? `<p class="cook-next"><small>Következő</small>${esc(next.length > 90 ? `${next.slice(0, 88)}…` : next)}</p>` : '<p class="cook-next"><small>Utolsó lépés</small>Tálald, és jó étvágyat!</p>'}
      <div class="cook-mode-actions">${first ? '' : button(index - 1, 'Előző')}${last ? `<button class="btn btn-xl btn-accent" data-act="cookDone">${icon('pipa')}<span>Kész</span></button>` : button(index + 1, 'Következő', 'btn-primary')}</div></div>`;
  if (!dlg.open) { dlg.showModal(); requestWake(); }
  refreshCookTimer();
  (active && document.getElementById(active) || $('#cook-mode-step')).focus({ preventScroll: true });
}

// Főzés mód: nyílbillentyűk és vízszintes húzás a lépések között (SPH-0017). A „Kész" gombot nem váltja ki véletlenül.
function cookStepNav(dir) {
  const dlg = $('#dlg');
  if (!dlg?.open || !dlg.classList.contains('cook-dlg')) return false;
  const btn = $(`[data-cook-direction=${dir}]`, dlg);
  if (!btn) return false;
  btn.click();
  return true;
}
document.addEventListener('keydown', (e) => {
  if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || !['ArrowRight', 'ArrowLeft'].includes(e.key)) return;
  if (e.target.closest?.('input, textarea, select, summary, [contenteditable]')) return;
  if (cookStepNav(e.key === 'ArrowRight' ? 'next' : 'previous')) e.preventDefault();
});
let cookTouch = null;
document.addEventListener('touchstart', (e) => { cookTouch = e.target.closest?.('.cook-body') && e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null; }, { passive: true });
document.addEventListener('touchend', (e) => {
  if (!cookTouch) return;
  const t = e.changedTouches[0], dx = t.clientX - cookTouch.x, dy = t.clientY - cookTouch.y;
  cookTouch = null;
  if (Math.abs(dx) >= 70 && Math.abs(dy) <= 40) cookStepNav(dx < 0 ? 'next' : 'previous');
}, { passive: true });

// Ébren tartott kijelző (Screen Wake Lock): ahol nem támogatott, a gomb csak tájékoztat.
let wakeLock = null;
async function requestWake() {
  if (!('wakeLock' in navigator) || wakeLock) return;
  try {
    wakeLock = await navigator.wakeLock.request('screen');
    wakeLock.addEventListener('release', () => { wakeLock = null; });
  } catch { wakeLock = null; }
}
function releaseWake() { wakeLock?.release().catch(() => {}); wakeLock = null; }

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
  return `<li class="dc drinkc-${esc(d.kind)}"><button class="dc-link drink-tile" data-act="drinkopen" data-id="${esc(d.id)}"><span class="dc-media">${drinkImg(d, index < 4)}</span>
    <span class="dc-body"><span class="rc-origin">${d.kind === 'mentes' ? 'Alkoholmentes' : 'Koktél'}${d.vibe ? ` · ${esc(d.vibe)}` : ''}</span><strong class="drink-title">${esc(d.name)}</strong><span class="rc-meta"><span>${num(d.kcal)} kcal</span><span>${num(d.c)} g szénh.</span></span></span></button>${favoriteButton('drink', d.id, `${d.name} · mentés`)}</li>`;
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

// Az alapanyag-leírások (324 KB) csak az első megnyitáskor töltődnek be (SPH-0028).
let notesPromise;
function ensureNotes() {
  notesPromise ||= fetch('data/ingredient-notes.json').then((r) => (r.ok ? r.json() : {})).then((n) => { NOTES = n && typeof n === 'object' ? n : {}; }).catch(() => { notesPromise = undefined; });
  return notesPromise;
}

async function showIngredient(id) {
  const i = ING[id];
  if (!i) return;
  await ensureNotes();
  const n = NOTES[id] || {};
  const dlg = $('#dlg');
  const diet = i.flags.includes('animal') ? (i.flags.includes('meat') || i.flags.includes('fish') ? 'Állati eredetű (hús/hal)' : 'Állati eredetű') : 'Növényi eredetű';
  const uses = RECIPES.filter((r) => r.items.some(([x]) => x === id)).length;
  dlg.innerHTML = `<form method="dialog" class="dlg-h"><h2 id="dlg-title">${esc(i.name)}</h2><button class="icon-btn" aria-label="Bezárás">${icon('x')}</button></form>
    <div class="dlg-b ing-detail" tabindex="0" role="region" aria-labelledby="dlg-title"><p class="kicker">${esc(CATS[i.cat] || '')} · ${diet}</p>
      ${n.l ? `<p class="lead">${esc(n.l)}</p>` : '<p class="muted">Ehhez az alapanyaghoz még nincs leírás.</p>'}
      ${n.z ? `<p class="ing-taste"><b>Íz:</b> ${esc(n.z)}</p>` : ''}${n.m?.length ? `<h3>Elkészítési és felhasználási módok</h3><ul class="ing-modes">${n.m.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}${n.h ? `<h3>Tipp</h3><p>${esc(n.h)}</p>` : ''}${n.t ? `<h3>Tárolás</h3><p>${esc(n.t)}</p>` : ''}
      <h3>Tápérték 100 g-ra</h3><dl class="rp-facts"><div><dt>Energia</dt><dd>${num(i.kcal)} kcal</dd></div><div><dt>Fehérje</dt><dd>${num(i.p, 1)} g</dd></div><div><dt>Szénhidrát</dt><dd>${num(i.c, 1)} g</dd></div><div><dt>Zsír</dt><dd>${num(i.f, 1)} g</dd></div><div><dt>Rost</dt><dd>${num(i.fiber, 1)} g</dd></div></dl>
      ${i.allergens.length ? `<p><b>Allergén:</b> ${i.allergens.map((a) => esc(ALLERGENS[a] || a)).join(', ')}</p>` : ''}
      <p class="muted">Kiszerelés a költségbecsléshez: ${esc(i.pack.label)}, kb. ${num(i.pack.ft)} Ft (becsült ár).</p>
      <div class="acts">${uses ? `<button class="btn btn-accent" data-act="ingrecipes" data-id="${esc(id)}">${uses} recept ezzel</button>` : ''}</div></div>`;
  dlg.showModal();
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
      ${d.img ? `<p class="credit">Katalógusfotó: ${esc(d.img.author)}, ${licenseLink(d.img.license)}, <a href="${esc(d.img.source)}" target="_blank" rel="noopener noreferrer">Wikimedia Commons</a>. ${MODIFIED}</p>` : ''}</div>`;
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
  return `<div class="bar-stage"><header class="bar-hero"><div class="bar-hero-copy"><p class="kicker">Bár</p><h1>Itallap</h1><p class="bar-hero-count">${DRINKS.length} koktél és alkoholmentes ital · adagonkénti kalóriával és szénhidráttal</p><div class="acts"><button class="btn btn-accent" data-act="randdrink"${list.length ? '' : ' disabled'}>${icon('ujra')} Lepj meg</button><a class="btn" href="#/coffee">${icon('kave')} Kávé</a><a class="btn" href="#/homebar">${icon('ital')} Házi bár</a></div></div>
      ${cover ? `<button class="bar-hero-media" data-act="drinkopen" data-id="${esc(cover.id)}" aria-label="${esc(cover.name)} megnyitása">${drinkImg(cover, true)}<span class="bar-hero-recipe">${esc(cover.name)} ${icon('nyil', 'ic-sm')}</span></button>` : ''}</header>
    ${viewTasting()}
    <section class="drink-menu" aria-label="Koktélok és alkoholmentes italok">
      <div class="drink-tools"><div class="bar-fields"><label class="field"><span class="sr">Keresés az itallapon</span><input id="bar-query" type="search" value="${esc(ui.barQuery)}" placeholder="Ital vagy hozzávaló" autocomplete="off"></label>
      <label class="field"><span class="sr">Rendezés</span><select id="bar-sort">${Object.entries(BAR_SORTS).map(([v, l]) => `<option value="${v}"${sort === v ? ' selected' : ''}>${l}</option>`).join('')}</select></label></div>
      <div class="seg drink-types" role="group" aria-label="Italfajta">${Object.entries(DRINK_KINDS).map(([v, l]) => `<button id="drink-kind-${v || 'all'}" data-act="set" data-k="barKind" data-v="${v}"${v === 'light' ? ' aria-label="≤ 3 g szénh. – legfeljebb 3 g szénhidrát"' : ''} aria-pressed="${ui.barKind === v}">${l}</button>`).join('')}</div>
      ${ui.barKind === 'light' ? '<p class="muted">Akkor is itt találod az italt, ha a könnyített változata fér bele a 3 g-os határba.</p>' : ''}</div>
      <div class="bar-index"><p class="count" role="status">${list.length} ital</p><div class="bar-links">${favoriteFilter('drink')}<button data-act="partyjump" aria-controls="bar-party">Bulikalkulátor ↓</button></div></div>
      ${list.length ? `<ul class="drink-cards">${list.slice(0, ui.barLimit).map(drinkCard).join('')}</ul>${list.length > ui.barLimit ? `<div class="library-more"><button id="drinks-more" class="btn" data-act="moreDrinks">További italok</button><small>${ui.barLimit} / ${list.length} ital</small></div>` : ''}` : `<p class="empty">${ui.drinkFavorites && !S.favoriteDrinks.length ? 'Az italok adatlapjáról mentheted a kedvenceidet.' : 'Nincs találat. Próbálj másik hozzávalót vagy italfajtát.'}</p>`}</section>
    <section class="panel party" id="bar-party" tabindex="-1" aria-labelledby="bar-party-title"><h2 id="bar-party-title">Bulikalkulátor</h2><p class="muted">Becsült mennyiség a vendégek száma, az időtartam és az italok megoszlása alapján.</p>
      <div class="pp">${step('guests', 'Vendégek', ui.guests, 'fő')}${step('hours', 'Időtartam', ui.hours, 'óra')}
        <label class="field"><span>Alkoholmentes italok aránya</span><select id="party-share">${[1, .75, .5, .25, 0].map((share) => `<option value="${share}"${share === ui.cocktailShare ? ' selected' : ''}>${num((1 - share) * 100)}%</option>`).join('')}</select></label></div>
      <dl class="stats">${stat('Ital összesen', `${pp.drinks} pohár`, 'Az első órában fejenként 2, utána óránként 1.')}${stat('Koktél és alkoholmentes', `${pp.cocktails} + ${pp.alcoholFree} pohár`, `${pp.bottles} üveg töményital, ha koktélonként 5 cl fogy.`)}${stat('Jég', `${pp.iceKg} kg`, 'Hűtéshez és a poharakba.')}${stat('Lime vagy citrom', `${pp.limes} db`, 'Négy italonként egy.')}${stat('Víz', `${pp.waterL} liter`, 'Fejenként óránként egy pohár.')}${stat('Falatok', `${pp.bites} db`, `${pp.snackKinds} féle snackből.`)}</dl></section>
    <section class="panel"><div class="panel-h"><h2>${em('🥨')} Bulisnackek a recepttárból</h2><button class="btn" data-act="partytag">Mind megnézem</button></div>
      ${snacks.length ? `<ul class="cooklist">${snacks.map((r) => { const m = mac(r); return `<li><a href="#/recept/${esc(r.id)}">${thumb(r, 'slot-ph')}<span class="slot-t"><span class="slot-n">${esc(r.name)}</span><span class="slot-m">${num(m.kcal)} kcal · ${num(m.p)} g fehérje · ${num(m.c)} g szénh.</span></span></a></li>`; }).join('')}</ul>` : '<p class="muted">A mostani kizárásaid mellett nincs választható bulisnack.</p>'}</section>
    <div class="alert" role="note"><strong>Alkoholt csak mértékkel.</strong> Az alkoholos italok 18 éven felülieknek valók; vezetés előtt, várandósan és gyógyszer mellett ne igyál. A kalória- és szénhidrátértékek hozzávetőlegesek, az adagtól és a márkától függnek.</div></div>`;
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
    const all = INGS.filter((i) => i.cat === c && (!q || i.name.toLocaleLowerCase('hu').includes(q)));
    if (!all.length) return '';
    const open = Boolean(q) || ui.catOpen['p-' + c], items = open ? all : all.filter((i) => p.has(i.id));
    const toggle = q ? '' : `<button type="button" class="btn btn-sm btn-quiet" data-act="catopen" data-key="p-${c}" aria-expanded="${Boolean(open)}">${open ? 'Csak a kijelöltek' : `Mind megjelenítése (${all.length})`}</button>`;
    return `<fieldset class="cat"><legend>${catName(c)}</legend>${toggle}<ul>${items.map((i) => `<li><label class="check"><input type="checkbox" data-act="pantry" data-id="${i.id}"${p.has(i.id) ? ' checked' : ''}> ${em(i.emoji)} ${esc(i.name)}</label></li>`).join('')}</ul></fieldset>`;
  }).join('');
  return `<header class="head">${banner('kamra')}<div><p class="eyebrow">Kamra</p><h1>Mi van otthon?</h1><p class="lead">Jelöld be, ami megvan. A receptek ehhez igazodva rangsorolódnak, a bevásárlólistáról pedig lekerül, amit nem kell megvenni. A fűszerek és az olívaolaj alapkészletnek számítanak.</p></div>
      <div class="acts"><button class="btn btn-quiet" data-act="clearpantry">Kamra ürítése</button></div></header>
    <section class="panel"><h2>Készletáttekintés</h2><p class="lead">${p.size} megjelölt alapanyag</p><p class="muted">A megadott mennyiségeket az ajánló a háztartás adagjaihoz igazítja. A hiányzó mennyiségadat nem jelent elegendő készletet.</p><div class="acts"><a class="btn" href="#/receptek">Összes recept</a><a class="btn" href="#/mealprep">Előfőzés</a><a class="btn" href="#/premium">Konyhai stúdiók</a><a class="btn btn-quiet" href="#/lista">Bevásárlólista</a></div>${p.size ? `<ul class="stock-list">${[...p].filter(id => ING[id]).map(id => `<li><strong>${esc(ING[id].name)}</strong><label class="field"><span>Mennyiség (g)</span><input type="number" min="1" max="100000" step="any" data-act="stockgrams" data-id="${esc(id)}" value="${esc(String(S.pantryDetails?.[id]?.grams ?? ''))}"></label><label class="field"><span>Lejárati dátum</span><input type="date" data-act="stockexpiry" data-id="${esc(id)}" value="${esc(S.pantryDetails?.[id]?.expiry || '')}"></label><p class="miss stock-expiry-warning"${S.pantryDetails?.[id]?.expiry && S.pantryDetails[id].expiry <= today() ? '' : ' hidden'}>A megadott dátum elérkezett vagy elmúlt. Ellenőrizd a csomagolást.</p></li>`).join('')}</ul>` : '<p class="muted">Még nincs megjelölt alapanyag.</p>'}</section>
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
/** A heti lista szövege a kézi tételekkel együtt. */
function fullListText() {
  const base = listText(listFor(weekPlan(), byId(), nPortions())), manual = S.manualList.filter((x) => !x.done).map((x) => `- ${x.n}`);
  return manual.length ? `${base}${base ? '\n\n' : ''}SAJÁT TÉTELEK\n${manual.join('\n')}` : base;
}
function viewList() {
  const items = listFor(weekPlan(), byId(), nPortions());
  const { buy, check, home } = splitList(items), done = new Set(S.checked);
  const meals = weekPlan().reduce((n, d) => n + SLOTS.filter((s) => d[s]).length, 0);
  const row = (i) => { const src = sources(ING[i.id]); return `<li class="${done.has(i.id) ? 'is-done' : ''}"><label class="check"><input type="checkbox" data-act="check" data-id="${i.id}"${done.has(i.id) ? ' checked' : ''}><span class="li-n">${em(i.emoji)} ${esc(i.name)}</span></label>
    <span class="li-a"><b>${esc(fmtAmount(i.grams, ING[i.id]))}</b><small>${i.packs} × ${esc(i.packLabel)} · ≈ ${ft(i.ft)}</small></span>
    <details><summary>Mihez kell, hol kapható?</summary><p class="muted">${esc(i.uses.join(', '))}</p><p class="src">${src.online.map((o) => `<a href="${esc(o.url)}" target="_blank" rel="noopener noreferrer">${esc(o.name)} ${icon('kulso')}</a>`).join('')}</p><p class="muted">Személyesen: ${esc(src.offline.join(', '))}.</p></details></li>`; };
  const groups = Object.keys(CATS).map((c) => { const g = buy.filter((i) => i.cat === c); return g.length ? `<section class="lgroup"><h3>${catName(c)}<span class="sub">≈ ${ft(g.reduce((x, i) => x + i.ft, 0))}</span></h3><ul class="shop">${g.map(row).join('')}</ul></section>` : ''; }).join('');
  return `<header class="head">${banner('lista')}<div><p class="eyebrow">Bevásárlólista</p><h1>Amit erre a hétre venni kell</h1>
      <p class="lead">${meals} étkezés, ${num(nPortions(), 2)} adaggal számolva (${esc(S.people.map((p) => `${p.name} ${num(p.share, 2)}×`).join(', '))}). A mennyiségek a bolti kiszerelésre felfelé kerekítve is láthatók.</p></div>
      <div class="acts no-print"><button class="btn btn-primary" data-act="share">Megosztás</button><button class="btn" data-act="copy">Másolás</button><button class="btn" data-act="print">Nyomtatás</button><button class="btn btn-quiet" data-act="uncheck">Jelölések törlése</button></div></header>
    <section class="panel manual-list" aria-labelledby="ml-t"><h2 id="ml-t">Saját tételek</h2>
      <form class="addrow no-print" data-form="manualadd"><label class="field grow"><span>Mi hiányzik még? (pl. mosogatószer)</span><input name="n" maxlength="60" required autocomplete="off"></label><button class="btn btn-primary">Hozzáadás</button></form>
      ${S.manualList.length ? `<ul class="shop">${S.manualList.map((x, i) => `<li class="${x.done ? 'is-done' : ''}"><label class="check"><input type="checkbox" data-act="manualtoggle" data-i="${i}"${x.done ? ' checked' : ''}><span class="li-n">${esc(x.n)}</span></label><button class="btn btn-sm btn-quiet no-print" data-act="manualdel" data-i="${i}" aria-label="${esc(x.n)} törlése">${icon('x', 'ic-sm')}</button></li>`).join('')}</ul>` : ''}</section>
    ${S.listExtras.length ? `<section class="panel list-extras" aria-labelledby="le-t"><h2 id="le-t">Listára tett receptek</h2><ul>${S.listExtras.map((id) => byId()[id]).filter(Boolean).map((r) => `<li><a href="${recipeUrl(r.id)}">${esc(r.name)}</a> <button class="btn btn-sm btn-quiet" data-act="listdel" data-id="${esc(r.id)}" aria-label="${esc(r.name)} levétele a listáról">${icon('x', 'ic-sm')} Levétel</button></li>`).join('')}</ul></section>` : ''}
    ${items.length ? `${costPanel(costSummary(items, meals, nPortions()))}<p class="count" role="status">${buy.filter((i) => done.has(i.id)).length} / ${buy.length} tétel a kosárban</p>${buy.some((i) => done.has(i.id)) ? `<div class="acts no-print"><button class="btn" data-act="stockbought">${icon('pipa', 'ic-sm')} Megvettem: kamrába teszem a kipipáltakat</button></div>` : ''}<div class="lgroups">${groups}</div>
      ${check.length ? `<section class="panel"><h2>Alapkészlet</h2><p class="muted">Ezekből kevés kell, és általában van otthon. Vásárlás előtt nézd meg: ${esc(check.map((i) => i.name).join(', '))}.</p></section>` : ''}
      ${home.length ? `<section class="panel"><h2>Otthon megvan</h2><p class="muted">A kamrád szerint nem kell megvenni; a szükséges mennyiséget azért ellenőrizd.</p><ul class="homelist">${home.map((i) => `<li>${esc(i.name)} <b>${esc(fmtAmount(i.grams, ING[i.id]))}</b></li>`).join('')}</ul></section>` : ''}`
      : '<p class="empty">A heti terv még üres. Tervezd meg a hetet, és a lista magától összeáll. <a href="#/terv">Ugrás a heti tervhez</a></p>'}`;
}

function costPanel(c) {
  const stat = (e, label, value, note) => `<div class="stat"><span class="stat-e" aria-hidden="true">${e}</span><dt>${label}</dt><dd>${value}</dd><p>${note}</p></div>`;
  return `<section class="panel costs" aria-label="Becsült költségek"><dl class="stats">
    ${stat('🛒', 'Becsült kosárérték', `≈ ${ft(c.basket)}`, 'egész csomagokkal számolva, a kamrád levonásával')}
    ${stat('🍽️', 'Átlagos adagár', `≈ ${ft(c.perServing)}`, 'egy étkezés egy alapadagja')}
    ${stat('👤', 'Egy fő egy hétre', `≈ ${ft(c.perPortionWeek)}`, `naponta kb. ${ft(c.perPortionWeek / 7)}`)}
    ${stat('♻️', 'Megmarad a csomagokból', `≈ ${ft(Math.max(0, c.basket + c.staples - c.used))}`, 'a következő hetekre, ha az alapkészletet is megveszed')}</dl>
    <p class="muted">Az árak hozzávetőleges bolti átlagárak, nem élő adatok; bolttól, márkától és akciótól függően jelentősen eltérhetnek.</p></section>`;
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
      <p class="muted"><b>Tej és laktóz:</b> a „Tejfehérje” kizárás minden tejtermékre vonatkozik. A „Laktóz” kizárás csak az érdemben laktózt tartalmazó termékeket zárja ki; az érlelt kemény sajtokat és a ghít az adatok többnyire csak tejfehérjeként jelölik. Erős intolerancia vagy tejallergia esetén a „Tejfehérje” a biztonságosabb választás, és kérdezd a dietetikust.</p>
      <p class="muted">Az egyes alapanyagokat lejjebb, az „Amit nem szeretek” listán zárhatod ki.</p>
      <div class="alert" role="note"><strong>Tájékoztató jellegű szűrés, nem orvosi tanács.</strong> Az allergénadatok az alapanyagok jellemző összetételén alapulnak; a konkrét termék címkéjét mindig olvasd el, mert nyomokban mást is tartalmazhat. Betegség, gyógyszerszedés, várandósság esetén az étrendet egyeztesd orvossal vagy dietetikussal.</div></section>
    <section class="panel" id="izles"><div class="panel-h"><div><h2>Amit nem szeretek</h2><p class="muted">Jelöld be, amit nem eszel meg. Az ilyen alapanyagot tartalmazó receptek kimaradnak a recepttárból és a heti tervből. ${pr.banned.length ? `<b>${pr.banned.length}</b> alapanyag kizárva, <b>${left}</b> recept maradt.` : 'Még semmit nem zártál ki.'}</p></div>
        ${pr.banned.length ? '<button class="btn btn-quiet" data-act="banclear">Mindent visszaengedek</button>' : ''}</div>
      ${Object.keys(CATS).map((c) => { const items = INGS.filter((i) => i.cat === c), n = items.filter((i) => pr.banned.includes(i.id)).length, allOff = n === items.length;
        return `<fieldset class="dislike"><legend>${catName(c)}${n ? ` <span class="tag tag-no">${n} kizárva</span>` : ''}</legend>
          <button class="ban" data-act="bancat" data-c="${c}" aria-pressed="${allOff}">${allOff ? 'Az egész kategória visszaengedése' : 'Az egész kategória kizárása'}</button>
          <button type="button" class="btn btn-sm btn-quiet" data-act="catopen" data-key="b-${c}" aria-expanded="${Boolean(ui.catOpen['b-' + c])}">${ui.catOpen['b-' + c] ? 'Csak a kizártak' : `Mind megjelenítése (${items.length})`}</button>
          <div class="chipset">${(ui.catOpen['b-' + c] ? items : items.filter((i) => pr.banned.includes(i.id))).map((i) => `<label class="chip chip-no"><input type="checkbox" id="ban-${i.id}" data-act="dislike" data-id="${i.id}"${pr.banned.includes(i.id) ? ' checked' : ''}><span>${em(i.emoji)} ${esc(i.name)}</span></label>`).join('')}</div></fieldset>`; }).join('')}</section>
    <section class="panel" aria-labelledby="fb-t"><h2 id="fb-t">Visszajelzés</h2><p class="muted">Hibát találtál, vagy van ötleted? Írd meg a projekt nyilvános hibakövetőjében (GitHub-fiók kell hozzá). Az appból semmilyen adatod nem kerül át automatikusan.</p><a class="btn" href="https://github.com/jtdevzero/onismeret/issues/new?title=SPARHELT%20visszajelz%C3%A9s" target="_blank" rel="noopener noreferrer">Visszajelzés küldése ${icon('kulso', 'ic-sm')}</a></section>
    <section class="panel" id="mentes" tabindex="-1"><h2>Mentés és visszaállítás</h2><p class="muted">A terved, a kamrád és a saját ételeid fájlba menthetők, és másik készüléken visszatölthetők.</p>
      <div class="acts"><button class="btn" data-act="export">Mentés fájlba</button><label class="btn">Visszatöltés fájlból<input type="file" id="import" accept="application/json,.json" class="sr"></label><button class="btn btn-quiet" data-act="reset">Minden adat törlése</button></div>
      ${(() => { const snaps = listSnapshots(); return snaps.length ? `<h3>Automatikus pillanatképek</h3><p class="muted">Az eszköz naponta egyszer, az első módosítás előtt megőrzi az előző állapotot (legfeljebb 3 nap). Visszaállításkor a mostani adatok felülíródnak.</p><ul class="snaps">${snaps.map((x) => `<li><span>${esc(x.at)} · ${x.kb} KB</span> <button class="btn btn-sm" data-act="snaprestore" data-i="${x.i}">Visszaállítás</button></li>`).join('')}</ul>` : '<p class="muted">Automatikus pillanatkép az első módosítás után, naponta egyszer készül.</p>'; })()}</section>`;
}

// SPH-0063: a heti terv receptfotói előre a gyorsítótárba kerülnek (a service worker kezeli), hogy offline is látszanak.
const prefetched = new Set();
async function prefetchPlanImages() {
  if (!navigator.onLine || navigator.connection?.saveData || !('serviceWorker' in navigator) || !navigator.serviceWorker.controller) return;
  const map = byId(), files = new Set();
  for (const day of S.plan) for (const slot of SLOTS) { const f = map[day[slot]]?.img?.file; if (f) files.add(f); }
  let ready = 0;
  for (const f of files) {
    for (const url of [`assets/img/${f}`, `assets/img/t/${f}`]) {
      if (prefetched.has(url)) continue;
      try { const r = await fetch(url); if (r.ok) prefetched.add(url); } catch { /* offline: később újra */ }
    }
    if (prefetched.has(`assets/img/${f}`)) ready++;
  }
  const el = $('#offline-ready');
  if (el && files.size) el.textContent = `Offline kész: ${ready} / ${files.size} fotó a heti tervből.`;
}

// ---------- Útválasztás ----------
function viewMealPrep() {
  const map = byId(), batches = new Map(), needs = new Map(), portions = nPortions();
  const plan = weekPlan();
  for (const day of plan) for (const slot of SLOTS) {
    const r = map[day[slot]];
    if (!r) continue;
    const batch = batches.get(r.id) || { r, count: 0 };
    batch.count++; batches.set(r.id, batch);
  }
  for (const [id, e] of aggregateNeeds(plan, map, portions)) needs.set(id, e.grams);
  const rows = [...needs].filter(([id]) => ING[id]).map(([id, grams]) => {
    const item = S.pantry.includes(id) ? S.pantryDetails?.[id] : null;
    const flagged = item?.expiry && item.expiry <= today();
    const available = !flagged && item?.grams != null ? item.grams : 0;
    return { id, grams, missing: Math.max(0, grams - available), flagged };
  });
  return `<header class="head"><div><p class="eyebrow">Előfőzés</p><h1>Heti főzési előkészületek</h1><p class="lead">A heti terv összesített adagjai és alapanyagigénye.</p></div><div class="acts"><a class="btn" href="#/">Heti terv</a><a class="btn btn-quiet" href="#/kamra">Smart Fridge</a></div></header>
  <section class="panel"><h2>Főzési adagok</h2>${batches.size ? `<ul>${[...batches.values()].map(({r,count}) => `<li><a href="#/recept/${esc(r.id)}">${esc(r.name)}</a> · ${num(count * portions, 2)} adag</li>`).join('')}</ul>` : '<p class="muted">Először tervezz be ételeket a heti tervbe.</p>'}</section>
  <section class="panel"><h2>Összesített alapanyagigény</h2><p class="muted">Csak a megadott, dátum alapján nem jelzett készletmennyiséget vonjuk le. A tényleges fogyaszthatóságot mindig ellenőrizd.</p>${rows.length ? `<ul>${rows.map(({id,grams,missing,flagged}) => `<li><strong>${esc(ING[id].name)}</strong> · szükséges: ${num(grams)} g · beszerzendő: ${num(missing)} g${flagged ? ' · dátum ellenőrizendő' : ''}</li>`).join('')}</ul>` : '<p class="muted">Nincs tervezett alapanyag.</p>'}</section>`;
}

/** Közös keresés: receptek, italok és alapanyagok egy helyen (SPH-0030). */
function viewGlobalSearch() {
  const terms = searchText(ui.gq.trim()).split(/\s+/).filter(Boolean), LIMIT = 8;
  const section = (title, total, rows, more) => `<section class="panel gs-sec" aria-labelledby="gs-${esc(title)}"><div class="widget-h"><h2 id="gs-${esc(title)}">${esc(title)} <span class="muted">(${num(total)})</span></h2>${more || ''}</div>${rows.length ? `<ul class="gs-list">${rows.join('')}</ul>` : '<p class="muted">Nincs találat.</p>'}</section>`;
  let body = '<p class="muted">Írj be egy ételt, italt vagy alapanyagot.</p>';
  if (terms.length) {
    const rec = RECIPES.filter((r) => recipeMatches(r, terms));
    const dr = filterDrinks(DRINKS, '', ui.gq);
    const ig = INGS.filter((i) => terms.every((t) => searchText(i.name).includes(t)));
    body = section('Receptek', rec.length, rec.slice(0, LIMIT).map((r) => `<li><a href="${recipeUrl(r.id)}">${esc(r.name)}</a>${r.time ? ` <small class="muted">${r.time} perc</small>` : ''}</li>`), rec.length > LIMIT ? `<button class="btn btn-sm" data-act="gsrecipes">Mind a receptek között</button>` : '')
      + section('Italok', dr.length, dr.slice(0, LIMIT).map((d) => `<li><button class="linklike" data-act="drinkopen" data-id="${esc(d.id)}">${esc(d.name)}</button> <small class="muted">${d.kind === 'mentes' ? 'alkoholmentes' : 'koktél'}</small></li>`), dr.length > LIMIT ? `<button class="btn btn-sm" data-act="gsdrinks">Mind a bárban</button>` : '')
      + section('Alapanyagok', ig.length, ig.slice(0, LIMIT).map((i) => `<li><button class="linklike" data-act="ingopen" data-id="${esc(i.id)}">${esc(i.name)}</button></li>`));
  }
  return `<header class="head"><h1>Keresés</h1></header>
  <label class="search world-search"><span class="sr">Keresés receptek, italok és alapanyagok között</span>${icon('kereses')}<input type="search" id="gq" value="${esc(ui.gq)}" placeholder="Étel, ital vagy alapanyag" autocomplete="off" enterkeyhint="search" maxlength="80"></label>
  <div id="gs-results" aria-live="polite">${body}</div>`;
}

/** Receptimport beillesztett szövegből: helyi felismerés, a felhasználó megerősíti a párosítást (SPH-0084). */
function viewPasteImport() {
  return `<header class="head"><h1>Recept beillesztése</h1><p class="lead">Másolj be egy receptet szövegként (név, „Hozzávalók", „Elkészítés"). A felismerés az eszközön fut, semmi nem kerül ki. A párosítást és a grammokat te erősíted meg.</p></header>
  <section class="panel"><form data-form="pasteimport"><label class="field"><span>A recept szövege</span><textarea name="text" rows="12" maxlength="6000" required placeholder="Csirkés tészta&#10;Hozzávalók:&#10;200 g csirkemell&#10;…&#10;Elkészítés:&#10;1. …"></textarea></label><button class="btn btn-primary">Felismerés</button></form></section>
  <section id="paste-result" class="panel" aria-live="polite" hidden></section>`;
}
const kitchenTimers = new Map();
let kitchenTimerId = 0;
const TIMERS_KEY = 'etrend.timers';
/** Az időzítők lejárati időbélyeggel megmaradnak újratöltés után is. */
function persistTimers() {
  try { localStorage.setItem(TIMERS_KEY, JSON.stringify([...kitchenTimers.values()].map((t) => ({ name: t.name, end: t.end, notified: !!t.notified })))); } catch { /* nincs tárhely */ }
}
function restoreTimers() {
  try {
    const list = JSON.parse(localStorage.getItem(TIMERS_KEY) || '[]');
    for (const t of Array.isArray(list) ? list.slice(0, 20) : []) {
      if (typeof t?.name === 'string' && Number.isSafeInteger(t.end) && t.end > Date.now() - 24 * 3600_000) kitchenTimers.set(++kitchenTimerId, { name: t.name.slice(0, 60), end: t.end, notified: !!t.notified });
    }
  } catch { /* sérült érték: figyelmen kívül marad */ }
}
/** Lejárati jelzés: hang, rezgés és (ha engedélyezett) értesítés. A lap bezárása után a böngésző nem tud jelezni. */
let audioCtx;
function alertDone(name) {
  try { navigator.vibrate?.([300, 150, 300, 150, 600]); } catch { /* nem támogatott */ }
  try {
    audioCtx ||= new (window.AudioContext || window.webkitAudioContext)();
    const t0 = audioCtx.currentTime;
    for (let i = 0; i < 3; i++) {
      const o = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.frequency.value = 880; o.connect(g); g.connect(audioCtx.destination);
      g.gain.setValueAtTime(0.0001, t0 + i * 0.4); g.gain.exponentialRampToValueAtTime(0.25, t0 + i * 0.4 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + i * 0.4 + 0.3);
      o.start(t0 + i * 0.4); o.stop(t0 + i * 0.4 + 0.32);
    }
  } catch { /* hang nem elérhető */ }
  try { if ('Notification' in window && Notification.permission === 'granted' && document.hidden) new Notification('SPARHELT', { body: name + ' – lejárt az idő!' }); } catch { /* nincs értesítés */ }
}
function startTimer(name, minutes) { kitchenTimers.set(++kitchenTimerId, { name: String(name).slice(0, 60) || 'Időzítő', end: Date.now() + minutes * 60_000 }); persistTimers(); askNotifyOnce(); }
function askNotifyOnce() { try { if ('Notification' in window && Notification.permission === 'default') Notification.requestPermission(); } catch { /* nem támogatott */ } }
function viewKitchenTimers() {
  return `<header class="head"><div><p class="eyebrow">Chef Mode</p><h1>Főzési időzítők</h1><p class="lead">Indíts több időzítőt egymás mellett. Az időzítők megmaradnak újratöltés után is; hang és rezgés jelez, ha lejár az idő, de a lap bezárása után a böngésző nem tud jelezni.</p></div></header>
  <section class="panel"><h2>Új időzítő</h2><label class="field"><span>Megnevezés</span><input id="kt-name" maxlength="60" placeholder="Például: sütő"></label><label class="field"><span>Perc</span><input id="kt-min" type="number" min="1" max="720" value="10"></label><button class="btn" id="kt-add">Indítás</button><ul id="kt-list" aria-live="off"></ul></section>`;
}
function updateTimerCells() {
  for (const el of $$('[data-kt-time]')) {
    const timer = kitchenTimers.get(Number(el.dataset.ktTime));
    if (!timer) continue;
    const seconds = timeLeft(timer.end), display = clock(seconds);
    if (el.textContent !== display) el.textContent = display;
  }
}
function refreshKitchenTimers({ rebuild = false } = {}) {
  const list = $('#kt-list');
  if (!list) { updateTimerCells(); return; }
  if (rebuild) {
    list.innerHTML = [...kitchenTimers].map(([id, timer]) =>
      `<li><strong>${esc(timer.name)}</strong> · <span id="kt-time-${id}" role="timer" aria-label="Hátralévő idő"></span> <button class="btn btn-quiet" data-kt-remove="${id}" aria-label="${esc(timer.name)} törlése">Törlés</button></li>`).join('');
  }
  for (const [id, timer] of kitchenTimers) {
    const seconds = timeLeft(timer.end);
    const display = clock(seconds);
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
    persistTimers(); askNotifyOnce();
    input.value = '';
    refreshKitchenTimers({ rebuild: true });
    input.focus();
  }
  const remove = event.target.closest('[data-kt-remove]');
  if (remove) {
    const next = remove.closest('li').nextElementSibling?.querySelector('button')?.dataset.ktRemove;
    kitchenTimers.delete(Number(remove.dataset.ktRemove));
    persistTimers();
    if ($('#kd-timers')) { $('#kd-timers').innerHTML = timerRows(ctx); updateTimerCells(); return; }
    refreshKitchenTimers({ rebuild: true });
    ($(`[data-kt-remove="${next}"]`) || $('#kt-add')).focus();
  }
});
let dragFrom = null;
document.addEventListener('dragstart', (e) => { const li = e.target.closest?.('.slot[draggable]'); if (!li) return; dragFrom = { d: +li.dataset.d, s: li.dataset.s }; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', 'slot'); });
document.addEventListener('dragover', (e) => { if (dragFrom && e.target.closest?.('.slot')) e.preventDefault(); });
document.addEventListener('drop', (e) => {
  const li = e.target.closest?.('.slot');
  if (!dragFrom || !li) return;
  e.preventDefault();
  const from = dragFrom; dragFrom = null;
  if (swapSlots(from.d, from.s, +li.dataset.d, li.dataset.s)) { commit(); render({ keepPosition: true }); toast('Az étel áthelyezve.'); }
});
/** Egyetlen globális sáv: a legközelebb lejáró konyhai vagy főzési időzítő (SPH-0018). */
function updateTimerBar() {
  const bar = $('#timer-bar');
  if (!bar || !S) return;
  const running = [...kitchenTimers.values()].filter((t) => timeLeft(t.end) > 0).map((t) => ({ name: t.name, end: t.end }));
  const cook = S.cookDraft?.endsAt && timeLeft(S.cookDraft.endsAt) > 0 ? { name: 'Főzés', end: S.cookDraft.endsAt } : null;
  if (cook) running.push(cook);
  running.sort((a, b) => a.end - b.end);
  const next = running[0];
  bar.hidden = !next;
  if (!next) return;
  const sec = timeLeft(next.end);
  const label = running.length > 1 ? `${next.name} (+${running.length - 1})` : next.name;
  if ($('#timer-bar-name').textContent !== label) $('#timer-bar-name').textContent = label;
  $('#timer-bar-time').textContent = clock(sec);
}
setInterval(() => {
  updateTimerBar();
  for (const timer of kitchenTimers.values()) {
    if (!timer.notified && timer.end <= Date.now()) {
      timer.notified = true;
      persistTimers();
      toast(timer.name + ' – lejárt az idő!');
      alertDone(timer.name);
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
  return `<header class="head"><div><h1>SPARHELT Magazin</h1><p class="lead">Tematikus válogatások a recepttárból, a profilodhoz igazítva.</p></div></header>${groups.map(([name,filter])=>`<section class="sec"><div class="sec-h"><h2>${esc(name)}</h2></div><ul class="catalog-cards">${recipes.filter(filter).slice(0,8).map(r=>recipeCard(ctx,r,{meta:`<span>${r.time?esc(String(r.time))+' perc':''}</span><span>${num(mac(r).p)} g fehérje</span>`})).join('')||'<li class="muted">Nincs megfelelő recept.</li>'}</ul></section>`).join('')}`;
}
function viewRestaurantHome() {
 const recipes=okRecipes();
 const groups=[['Előétel',r=>r.meals.includes('snack')&&!r.tags?.includes('desszert')],['Főfogás',r=>r.meals.some(m=>m==='ebed'||m==='vacsora')&&!r.tags?.includes('desszert')],['Desszert',r=>r.tags?.includes('desszert')]];
 const options=groups.map(([label,filter],i)=>`<label class="field"><span>${label}</span><select id="rh-course-${i}"><option value="">Válassz receptet</option>${recipes.filter(filter).map(r=>`<option value="${esc(r.id)}">${esc(r.name)}</option>`).join('')}</select></label>`).join('');
 return `<header class="head"><div><h1>Vacsora otthon</h1><p class="lead">Állíts össze háromfogásos otthoni menüt.</p></div></header><section class="panel">${options}<label class="field"><span>Vendégek száma</span><input id="rh-guests" type="number" min="1" max="30" value="2"></label><button class="btn" id="rh-build">Menü összeállítása</button><div id="rh-result" aria-live="polite"></div></section>`;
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
function studioList(rs){return rs.length ? '<ul class="studio-list">'+rs.map(r=>`<li><a href="#/recept/${esc(r.id)}">${esc(r.name)}</a><span class="muted num">${ft(cost(r))}/adag</span></li>`).join('')+'</ul>' : '<p>Nincs megfelelő találat.</p>';}
function viewBudgetChef(){const rs=okRecipes().filter(r=>r.meals.some(m=>m==='ebed'||m==='vacsora')).sort((a,b)=>cost(a)-cost(b));return `<header class="head"><h1>Költségkeret</h1></header><section class="panel"><label class="field"><span>Maximum Ft/adag</span><input id="bc-limit" type="number" min="1" value="1000"></label><button class="btn" id="bc-filter">Szűrés</button><div id="bc-results">${studioList(rs.filter(r=>cost(r)<=1000).slice(0,30))}</div><p class="muted">Becsült alapanyagárak, nem aktuális bolti ajánlatok.</p></section>`;}
function viewPassport(){const visited=new Set(S.passport);return `<header class="head"><h1>Gasztroútlevél</h1></header><section class="panel"><h2>${visited.size} megjelölt konyha</h2>${Object.entries(CUISINES).filter(([id])=>id!=='fitnesz').map(([id,c])=>`<p><label><input type="checkbox" id="passport-${esc(id)}" data-passport="${esc(id)}" ${visited.has(id)?'checked':''}> ${esc(c.name)}</label></p>`).join('')}</section>`;}
function viewHomeBarStudio(){const stock=new Set(S.barStock);const bases=[...new Set(DRINKS.map(d=>d.base).filter(Boolean))].sort();return `<header class="head"><h1>Házi bár</h1></header><section class="panel"><h2>Italalapok otthon</h2>${bases.map((b, index)=>`<p><label><input type="checkbox" id="bar-stock-${index}" data-bar-stock="${esc(b)}" ${stock.has(b)?'checked':''}> ${esc(b)}</label></p>`).join('')}<h2>Elérhető alapú italok</h2><ul>${DRINKS.filter(d=>stock.has(d.base)).map(d=>`<li>${esc(d.name)}</li>`).join('')}</ul><p class="muted">Csak az italalapot ellenőrzi, a többi hozzávalót külön ellenőrizd.</p><a href="#/bar">Teljes italkatalógus</a></section>`;}
let matchFirst=[],matchPool=[];
function viewFoodMatch(){matchFirst=[];matchPool=okRecipes().filter(r=>r.meals.includes('vacsora')).slice(0,30);return `<header class="head"><h1>Ételpárosító</h1></header><section class="panel" id="fm-panel"><h2>Első játékos</h2><p>Jelöld a szívesen választott ételeket, majd add át az eszközt.</p>${matchPool.map(r=>`<p><label><input type="checkbox" data-fm="${esc(r.id)}"> ${esc(r.name)}</label></p>`).join('')}<button class="btn" id="fm-next">Átadás</button></section>`;}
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
 ['bbq','Grillmester',r=>/grill|bbq|barbecue/i.test(r.name+' '+r.steps.join(' '))],
 ['breakfast','Reggeliklub',r=>r.meals.includes('reggeli')],
 ['street','Street Food',r=>r.id.startsWith('street-') || /burger|taco|wrap|gyros|fajita|quesadilla|hot dog/i.test(r.name)],
 ['dessert','Dessert Studio',r=>r.tags?.includes('desszert')],
 ['family','Family Kitchen',r=>r.meals.some(m=>m==='ebed'||m==='vacsora')&&r.time>0&&r.time<=35]
];
function viewThemeStudio(key){const entry=studioThemes.find(x=>x[0]===key);if(!entry)return '';const [,title,filter]=entry;const rs=okRecipes().filter(filter);return `<header class="head"><h1>${esc(title)}</h1></header><section class="panel"><p>${rs.length} profilodhoz illő recept. ${key==='family'?'Gyors családi fogások; az egyéni családtagok allergiáit külön ellenőrizd.':''}</p>${rs.length?studioList(rs.slice(0,60)):'<p>Nincs találat.</p>'}</section>`;}
function viewLeftover(){const stock=pantry();const rs=okRecipes().map(r=>({r,have:r.items.filter(([id])=>stock.has(id)).length,missing:r.items.filter(([id])=>!stock.has(id)).length})).filter(x=>x.have>0).sort((a,b)=>a.missing-b.missing||b.have-a.have).slice(0,30);return `<header class="head"><h1>Maradékok</h1></header><section class="panel"><p>A kamrában megjelölt alapanyagok alapján. Mennyiséget és fogyaszthatóságot ellenőrizd.</p><a href="#/kamra">Készlet szerkesztése</a><ul>${rs.map(x=>`<li><a href="#/recept/${esc(x.r.id)}">${esc(x.r.name)}</a> · ${x.missing} hiányzó összetevő</li>`).join('')||'<li>Jelölj meg alapanyagokat a kamrában.</li>'}</ul></section>`;}
function viewSauces(){const rs=okRecipes().filter(r=>/szósz|mártás|öntet|pesto|dresszing/i.test(r.name));return `<header class="head"><h1>Sauce Library</h1></header><section class="panel"><p>Szószos, mártásos fogások a recepttárból.</p>${studioList(rs.slice(0,60))}</section>`;}
function viewCoffee(){const ds=DRINKS.filter(d=>/kávé|espresso|coffee|latte|cappuccino/i.test(d.name+' '+d.items.join(' ')));return `<header class="head"><h1>Coffee Lab</h1></header><section class="panel">${ds.map(d=>`<article><h2>${esc(d.name)}</h2><p>${d.kind==='koktel'?'Alkoholos':'Alkoholmentes'}</p><ul>${d.items.map(x=>'<li>'+esc(x)+'</li>').join('')}</ul><ol>${d.steps.map(x=>'<li>'+esc(x)+'</li>').join('')}</ol></article>`).join('')||'<p>Nincs kávés ital a katalógusban.</p>'}</section>`;}
function viewAcademy(){return `<header class="head"><h1>Kitchen Academy</h1></header><section class="panel"><h2>Főzési alapok</h2><details><summary>Mise en place</summary><p>Olvasd végig a receptet, mérd ki a hozzávalókat, készítsd elő az eszközöket.</p></details><details><summary>Ízesítés</summary><p>Fokozatosan ízesíts, kóstolj, és igazítsd az ízeket az ételhez.</p></details><details><summary>Időzítés</summary><p>A hosszabb elkészítési idejű fogással kezdj, használj külön időzítőket.</p></details><a href="#/idozitok">Időzítők</a></section>`;}
function viewShoppingOptimizer(){return `<header class="head"><h1>Shopping Optimizer</h1></header><section class="panel"><p>Heti terv, készlet és becsült költségek összehangolása.</p><a class="btn" href="#/mealprep">Heti alapanyagigény</a><a class="btn" href="#/lista">Bevásárlólista</a><a class="btn" href="#/budgetchef">Olcsóbb fogások</a></section>`;}
function viewRemix(){const rs=okRecipes();return `<header class="head"><h1>Recipe Remix</h1></header><section class="panel"><label class="field"><span>Kiinduló recept</span><select id="remix-base">${rs.map(r=>`<option value="${esc(r.id)}">${esc(r.name)}</option>`).join('')}</select></label><button class="btn" id="remix-find">Hasonló receptek</button><div id="remix-results"></div></section>`;}
document.addEventListener('click',e=>{if(!e.target.closest('#remix-find'))return;const id=document.getElementById('remix-base')?.value,r=byId()[id];if(!r)return;const base=new Set(r.items.map(([i])=>i));const rs=okRecipes().filter(x=>x.id!==id).map(x=>({r:x,score:x.items.filter(([i])=>base.has(i)).length/new Set([...base,...x.items.map(([i])=>i)]).size})).filter(x=>x.score>0).sort((a,b)=>b.score-a.score).slice(0,12).map(x=>x.r);document.getElementById('remix-results').innerHTML=studioList(rs);});
function viewDateNight(){return `<header class="head"><h1>Randivacsora</h1></header><section class="panel"><h2>Vacsora kettesben</h2><p>Válasszatok közösen fogást, majd állítsatok össze háromfogásos menüt két vendégre.</p><a class="btn" href="#/foodmatch">Közös választás</a><a class="btn" href="#/etterem">Menütervezés</a></section>`;}
const ROUTES = { receptimport: viewPasteImport, kereses: viewGlobalSearch, online: viewCloudStudio, '': () => viewHome(ctx), terv: viewPlan, elmeny: () => viewExperience(ctx), akademia: () => viewAcademyNew(ctx), pro: () => viewPro(ctx), kozosseg: () => viewSocial(ctx), konyha: () => viewKitchen(ctx), ai: () => viewAI(ctx), leftover:viewLeftover, datenight:viewDateNight, bbq:()=>viewThemeStudio('bbq'), breakfast:()=>viewThemeStudio('breakfast'), street:()=>viewThemeStudio('street'), dessert:()=>viewThemeStudio('dessert'), sauces:viewSauces, coffee:viewCoffee, academy:viewAcademy, shoppingoptimizer:viewShoppingOptimizer, remix:viewRemix, family:()=>viewThemeStudio('family'), foodmatch: viewFoodMatch, homebar: viewHomeBarStudio, gasztro: viewPassport, budgetchef: viewBudgetChef, etterem: viewRestaurantHome, magazin: viewMagazine, szezon: viewSeasonalStudio, szakacskonyvek: viewCookbooks, idozitok: viewKitchenTimers, premium: viewHub, mealprep: viewMealPrep, naplo: viewLog, bar: viewBar, receptek: viewRecipes, menuk: viewMenus, vendegmenu: viewGuestMenu, kamra: viewPantry, tanyer: viewPlate, lista: viewList, profil: viewProfile };
const TITLES = { receptimport: 'Recept beillesztése', kereses: 'Keresés', online: 'AI-séf (szerver)', '': 'Ma', terv: 'Heti terv', konyha: 'Konyha', ai: 'Recept-asszisztens', elmeny: 'Élmények', akademia: 'Akadémia', pro: 'Professional Studio', kozosseg: 'Közösség',budgetchef: "Költségkeret", leftover: "Maradékok", shoppingoptimizer: "Bevásárlás-optimalizáló", family: "Családi konyha", magazin: "SPARHELT Magazin", remix: "Recept-remix", academy: "Konyhai akadémia", etterem: "Vacsora otthon", foodmatch: "Ételpárosító", datenight: "Randivacsora", gasztro: "Gasztroútlevél", bbq: "Grillmester", breakfast: "Reggeliklub", street: "Utcai ételek", dessert: "Desszertstúdió", sauces: "Szószkönyvtár", coffee: "Kávé", homebar: "Házi bár", szezon: 'Szezonális konyha', szakacskonyvek: 'Szakácskönyvek', idozitok: 'Főzési időzítők', premium: 'Funkciótérkép', mealprep: 'Előfőzés', naplo: 'Napló', bar: 'Bár', receptek: 'Receptek', menuk: 'Országmenük', vendegmenu: 'Vendégmenü', kamra: 'Kamra', tanyer: 'Tányér', lista: 'Bevásárlólista', profil: 'Profil', recept: 'Recept' };
let lastRoute = null, renderedNav = '';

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
  document.body.dataset.view = tab || 'home';
  const view = Object.hasOwn(ROUTES, tab) ? ROUTES[tab] : ROUTES[''];
  const areaNow = areaOf(tab);
  const subnav = areaNow && ['terv', 'konyha'].includes(areaNow.id) ? `<nav class="subnav" aria-label="${esc(areaNow.name)} oldalai">${areaNow.sub.map(([n, h]) => `<a href="${h}"${h === '#/' + (path || '') || h === `#/${tab}` ? ' aria-current="page"' : ''}>${esc(n)}</a>`).join('')}</nav>` : '';
  main.innerHTML = `<div class="page">${subnav}${tab === 'recept' ? viewRecipe(recipeId) : view(arg, query)}</div>`;
  if (tab === 'idozitok') refreshKitchenTimers({ rebuild: true });
  const area = areaOf(tab)?.id || '';
  const navKey = `${area}|${path}`;
  if (navKey !== renderedNav) {
    renderedNav = navKey;
    $('#nav').innerHTML = buildTabbar(area);
    $('#side').innerHTML = buildSidebar(area, path || '#/');
    $('#more').innerHTML = buildMore(area);
  }
  document.title = `${tab === 'recept' ? byId()[recipeId]?.name || 'Recept' : TITLES[tab] || 'SPARHELT'} – SPARHELT`;
  if (route !== lastRoute) {
    if ($('#more').open) $('#more').close();
    if (keepPosition) scrollTo(0, y);
    else if (lastRoute !== null) { scrollTo(0, 0); main.focus({ preventScroll: true }); }
    if (tab === 'profil' && ['izles', 'mentes'].includes(arg)) document.getElementById(arg)?.scrollIntoView();
    if (tab !== 'recept') ui.servings = null;
    lastRoute = route;
    const qs = new URLSearchParams(query);
    // SPH-0019: a kereső ikon a mezőre fókuszál; az AI-gyorslink azonnal lefuttatja a kérdést
    if (tab === 'receptek' && query === 'kereses') $('#q')?.focus();
    if (tab === 'ai' && qs.get('q')) {
      const raw = qs.get('q').slice(0, 200);
      setTimeout(() => (raw === 'mit-fozzek' ? askChef('today', 'Mit főzzek ma?') : askChef('free', raw)), 0);
    }
  } else scrollTo(0, y);
  if (cuisines && $('.cuis')) $('.cuis').scrollLeft = cuisines;
  if (tab === 'terv') prefetchPlanImages();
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
  lesson: ({ id }) => { S.academy = toggleIn(S.academy, id); },
  prosheet: ({ id }) => { ui.proRecipe = id; },
  proclose: () => { ui.proRecipe = null; },
  promore: () => { ui.proLimit = (ui.proLimit || 25) + 25; },
  focus: ({ v }) => { if (['gasztro', 'fitnesz', 'haztartas', 'pro'].includes(v)) S.focus = v; },
  addhero: ({ id, s }) => {
    const slotKey = SLOTS.includes(s) ? s : 'vacsora', recipe = byId()[id], day = S.plan[weekdayOf(today())];
    if (!recipe) return false;
    const target = recipe.meals.includes(slotKey) ? slotKey : recipe.meals[0];
    if (day[target]) { toast(`A ${SLOT_NAMES[target].toLowerCase()} már be van tervezve.`); return false; }
    day[target] = id; toast(`${recipe.name} bekerült a mai tervbe.`);
  },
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
  cookTimerPause: () => {
    const draft = S.cookDraft;
    if (!draft?.endsAt) return false;
    draft.pausedLeft = timeLeft(draft.endsAt) || null;
    draft.endsAt = null;
    scheduleCookTimer(); commit();
    showCookStep(byId()[draft.id], draft.index);
    return false;
  },
  cookTimerResume: () => {
    const draft = S.cookDraft;
    if (!draft?.pausedLeft) return false;
    draft.endsAt = Date.now() + draft.pausedLeft * 1000;
    draft.pausedLeft = null;
    scheduleCookTimer(); commit();
    showCookStep(byId()[draft.id], draft.index);
    return false;
  },
  cookWake: () => { if (wakeLock) releaseWake(); else requestWake().then(() => { const b = $('#cook-wake'); if (b) b.setAttribute('aria-pressed', Boolean(wakeLock)); }); const b = $('#cook-wake'); if (b) b.setAttribute('aria-pressed', !wakeLock); return false; },
  steptimer: ({ min, name }) => { startTimer(name, Number(min)); toast(`Időzítő elindult: ${min} perc. Megtalálod a Konyha oldalon.`); return false; },
  listadd: ({ id }) => { if (!byId()[id] || S.listExtras.includes(id)) return false; if (S.listExtras.length >= 30) { toast('Legfeljebb 30 recept tehető a listára.'); return false; } S.listExtras = [...S.listExtras, id]; toast('A recept hozzávalói a bevásárlólistára kerültek.'); },
  listdel: ({ id }) => { S.listExtras = S.listExtras.filter((x) => x !== id); },
  planadd: ({ id }) => { openPlanAdd(id); return false; },
  cookDone: () => {
    const draft = S.cookDraft, recipe = draft && byId()[draft.id];
    S.cookDraft = null;
    scheduleCookTimer();
    commit();
    if (!recipe) { $('#dlg').close(); return false; }
    finishedCook = { id: recipe.id, servings: draft.servings };
    showCookFinish(recipe);
    return false;
  },
  cookLog: () => {
    const fin = finishedCook, r = fin && byId()[fin.id];
    if (!r) return false;
    const h = slotByHour(new Date().getHours());
    logAdd(today(), { t: 'r', id: r.id, n: fin.servings, s: r.meals.includes(h) ? h : r.meals[0] });
    commit();
    toast('Bekerült a mai naplóba.');
    $('[data-act=cookLog]')?.setAttribute('disabled', '');
    return false;
  },
  cookPantry: () => {
    const fin = finishedCook, r = fin && byId()[fin.id];
    if (!r) return false;
    let touched = 0, emptied = 0;
    fin.undo = {}; // SPH-0053: az érintett tételek előző állapota a visszavonáshoz
    for (const [id, g] of r.items) {
      const det = S.pantryDetails[id];
      if (!S.pantry.includes(id) || !det || det.grams == null) continue;
      fin.undo[id] = { ...det };
      det.grams = Math.round((det.grams - g * fin.servings) * 10) / 10;
      touched++;
      if (det.grams <= 0) { S.pantry = S.pantry.filter((x) => x !== id); delete S.pantryDetails[id]; emptied++; }
    }
    commit();
    toast(touched ? `Kamra frissítve: ${touched} tétel csökkent${emptied ? `, ${emptied} elfogyott` : ''}.` : 'Nincs a kamrában mennyiséggel megadott alapanyag, így nem volt mit levonni.');
    const btn = $('[data-act=cookPantry]');
    if (btn && touched) { btn.setAttribute('disabled', ''); btn.insertAdjacentHTML('afterend', `<button class="btn btn-xl btn-quiet" data-act="cookPantryUndo">${icon('ujra')}<span>Visszavonás</span></button>`); } else btn?.setAttribute('disabled', '');
    return false;
  },
  cookPantryUndo: () => {
    const fin = finishedCook;
    if (!fin?.undo) return false;
    for (const [id, det] of Object.entries(fin.undo)) { if (!S.pantry.includes(id)) S.pantry = [...S.pantry, id]; S.pantryDetails[id] = det; }
    fin.undo = null;
    commit();
    toast('A kamra levonása visszavonva.');
    $('[data-act=cookPantryUndo]')?.remove();
    $('[data-act=cookPantry]')?.removeAttribute('disabled');
    return false;
  },
  onboardSkip: () => { S.onboarded = true; },
  cookClose: () => { $('#dlg').close(); return false; },
  todaypick: ({ s }) => { openPicker(weekdayOf(today()), s); return false; },
  offernext: () => { ui.offerIndex += 1; },
  quicktimer: ({ min }) => { startTimer(`${min} perces időzítő`, Number(min)); const el = $('#kd-timers'); if (el) el.innerHTML = timerRows(ctx); refreshKitchenTimers(); return false; },
  aiask: ({ intent, text }) => { askChef(intent, text); return false; },
  planday: ({ v }) => { ui.planDay = (((ui.planDay ?? weekdayOf(today())) + Number(v)) % 7 + 7) % 7; },
  moveslot: ({ d, s }) => { openMove(+d, s); return false; },
  moveto: (d) => { const ok = swapSlots(+d.fromD, d.fromS, +d.d, d.s); $('#dlg').close(); if (ok) toast('Az étel áthelyezve.'); },
  auto: () => {
    S.plan = autoPlan({ recipes: okRecipes().filter((r) => S.ratings[r.id] !== -1), ing: ING, targets: scaled(), plan: S.plan, seed: S.seed });
    toast(emptySlotsMessage(S.plan) || 'A heti terv minden helye ki van töltve.');
  },
  reroll: () => { if (S.plan.some((d) => SLOTS.some((s) => d[s])) && !confirm('Az egész hét újratervezése felülírja a mostani tervet. Mehet?')) return false; S.seed = (S.seed * 31 + 7) % 1e9; S.plan = autoPlan({ recipes: okRecipes().filter((r) => S.ratings[r.id] !== -1), ing: ING, targets: scaled(), keep: false, seed: S.seed }); const msg = emptySlotsMessage(S.plan); if (msg) toast(msg); },
  clear: () => { if (!confirm('Biztosan kiüríted az egész hetet?')) return false; S.plan = emptyPlan(); },
  pick: (d) => { openPicker(+d.d, d.s); return false; },
  choose: (d) => { S.plan[+d.d][d.s] = d.id; $('#dlg').close(); },
  unpick: (d) => { S.plan[+d.d][d.s] = null; },
  set: (d) => {
    if (d.k === 'cuisine') { selectCuisine(d.v); return false; }
    ui[d.k] = d.k === 'time' ? +d.v : d.v;
    if (['meal', 'tag', 'time'].includes(d.k)) ui.recipeLimit = PAGE_SIZE;
    if (d.k === 'barKind') ui.barLimit = 48;
  },
  favoritefilter: (d) => { const key = `${d.kind}Favorites`; ui[key] = !ui[key]; ui.barLimit = 48; if (d.kind === 'recipe') ui.recipeLimit = PAGE_SIZE; render({ keepFocus: true }); return false; },
  resetfilters: () => { Object.assign(ui, { q: '', meal: '', time: 0, tag: '', onlyPantry: false, showBanned: false, collection: '', recipeFavorites: false, recipeLimit: PAGE_SIZE }); },
  collection: ({ v }) => {
    ui.collection = v;
    ui.recipeLimit = PAGE_SIZE;
    render({ keepFocus: true });
    return false;
  },
  catopen: ({ key }) => { ui.catOpen[key] = !ui.catOpen[key]; render({ keepFocus: true }); return false; },
  goalchip: ({ v }) => {
    if (!(v in GOALS)) return false;
    const followed = S.kcal === energyNeed(S).kcal; // csak akkor igazítjuk a napi célt, ha eddig a számított értéket követte
    S.goal = v;
    if (followed) { S.kcal = energyNeed(S).kcal; toast(`Cél: ${GOALS[v].name} · napi cél ${num(S.kcal)} kcal`); }
    else toast(`Cél: ${GOALS[v].name}. Az egyéni napi kcal-célod nem változott; a Profilban újraszámolhatod.`);
  },
  gsrecipes: () => { ui.q = ui.gq; ui.recipeLimit = PAGE_SIZE; location.hash = '#/receptek'; return false; },
  gsdrinks: () => { ui.barQuery = ui.gq; ui.barLimit = 48; location.hash = '#/bar'; return false; },
  moreDrinks: () => {
    const previous = ui.barLimit;
    ui.barLimit += 48;
    render();
    const first = $$('.drink-cards > li')[previous]?.querySelector('a,button');
    first?.focus({ preventScroll: true });
    return false;
  },
  moreSpices: () => {
    const previous = ui.spiceLimit;
    ui.spiceLimit += 60;
    render();
    $$('.spices .spice-b')[previous]?.focus({ preventScroll: true });
    return false;
  },
  moreRecipes: () => {
    const previous = ui.recipeLimit;
    ui.recipeLimit += PAGE_SIZE;
    render();
    const first = $$('.catalog-cards .rc-link')[previous];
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
  servset: (d) => { ui.servings = Math.min(MAX_MENU_GUESTS, Math.max(0.25, +d.v || 1)); },
  serv: (d) => { ui.servings = Math.min(MAX_MENU_GUESTS, Math.max(0.25, (ui.servings ?? nPortions()) + +d.v)); },
  delcustom: (d) => { if (!confirm('Törlöd ezt a saját ételt? A heti tervből is kikerül.')) return false; S.custom = S.custom.filter((c) => c.id !== d.id); S.favoriteRecipes = S.favoriteRecipes.filter((id) => id !== d.id); for (const day of S.plan) for (const s of SLOTS) if (day[s] === d.id) day[s] = null; for (const k of Object.keys(S.log)) { S.log[k] = S.log[k].filter((e) => e.id !== d.id); if (!S.log[k].length) delete S.log[k]; } location.hash = '#/receptek'; },
  clearpantry: () => { S.pantry = []; S.pantryDetails = {}; },
  usecalc: () => { S.kcal = energyNeed(S).kcal; toast(`A napi célod mostantól ${num(S.kcal)} kcal.`); },
  banclear: () => { S.profile.banned = []; },
  bancat: (d) => { const ids = INGS.filter((i) => i.cat === d.c).map((i) => i.id), all = ids.every((id) => S.profile.banned.includes(id)); S.profile.banned = all ? S.profile.banned.filter((id) => !ids.includes(id)) : [...new Set([...S.profile.banned, ...ids])]; pruned(); },
  platedel: (d) => { S.plateDraft.items.splice(+d.i, 1); },
  share: async () => { const text = fullListText(); if (!text) return toast('A lista üres.'), false; try { if (navigator.share) await navigator.share({ title: 'Bevásárlólista', text }); else { await navigator.clipboard.writeText(text); toast('A lista a vágólapra került.'); } } catch { /* a megosztást megszakították */ } return false; },
  copy: async () => { const text = fullListText(); try { await navigator.clipboard.writeText(text); toast(text ? 'A lista a vágólapra került.' : 'A lista üres.'); } catch { toast('A másolás nem sikerült; próbáld a nyomtatást.'); } return false; },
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
  snaprestore: ({ i }) => {
    const raw = readSnapshot(+i);
    if (!raw || !Number.isInteger(raw.v) || raw.v < 1 || raw.v > SCHEMA) { toast('A pillanatkép nem olvasható; az adataid nem változtak.'); return false; }
    if (!confirm('A mostani adataid felülíródnak a pillanatképpel. Mehet?')) return false;
    if (!storeState(readState(migrate(raw)))) return false;
    scheduleCookTimer(); ui.menuDraft = null; prunePlan();
    toast('A pillanatkép visszaállítva.');
  },
  rate: ({ id, v }) => {
    if (!byId()[id] || !['1', '-1'].includes(v)) return false;
    if (S.ratings[id] === +v) delete S.ratings[id]; else S.ratings[id] = +v;
    toast(S.ratings[id] === 1 ? 'Megjegyeztem: ebből többet ajánlok.' : S.ratings[id] === -1 ? 'Megjegyeztem: az automatikus terv nem választja ezt.' : 'Az értékelés törölve.');
  },
  planshare: async () => { const text = planText(S.plan, byId()); if (!text) return toast('A terv üres.'), false; try { if (navigator.share) await navigator.share({ title: 'Heti terv', text }); else { await navigator.clipboard.writeText(text); toast('A terv a vágólapra került.'); } } catch { /* a megosztást megszakították */ } return false; },
  plancopy: async () => { const text = planText(S.plan, byId()); if (!text) return toast('A terv üres.'), false; try { await navigator.clipboard.writeText(text); toast('A terv a vágólapra került.'); } catch { toast('A másolás nem sikerült; próbáld a nyomtatást.'); } return false; },
  // SPH-0056: mentés szakácskönyvbe közvetlenül a receptoldalról
  cbsave: ({ id }) => {
    if (!byId()[id]) return false;
    const pick = $('#cb-pick')?.value;
    if (pick === 'new') {
      if (S.cookbooks.length >= 50) { toast('Legfeljebb 50 könyv menthető.'); return false; }
      S.cookbooks = [...S.cookbooks, { name: 'Kedvenceim', ids: [id] }];
      toast('Új könyv: Kedvenceim. A recept bekerült.');
      return;
    }
    const i = Number(pick), book = S.cookbooks[i];
    if (!book) return false;
    if (book.ids.includes(id)) { toast('Ez a recept már a könyvben van.'); return false; }
    S.cookbooks = S.cookbooks.map((b, j) => (j === i ? { ...b, ids: [...b.ids, id] } : b));
    toast(`A recept bekerült: ${book.name}.`);
  },
  uncheck: () => { S.checked = []; S.manualList.forEach((x) => { x.done = false; }); },
  manualdel: ({ i }) => { S.manualList.splice(+i, 1); },
  // SPH-0052: a kipipált (megvett) tételek a kamrába kerülnek, a pipa törlődik
  stockbought: () => {
    const bought = splitList(listFor(weekPlan(), byId(), nPortions())).buy.filter((i) => S.checked.includes(i.id)).map((i) => i.id);
    if (!bought.length) return false;
    S.pantry = [...new Set([...S.pantry, ...bought])];
    S.checked = S.checked.filter((id) => !bought.includes(id));
    toast(`${bought.length} tétel a kamrába került.`);
  },
  party: (d) => { const lim = d.k === 'guests' ? [1, 60] : [1, 12]; ui[d.k] = Math.min(lim[1], Math.max(lim[0], ui[d.k] + +d.v)); },
  partyjump: () => { const panel = $('#bar-party'); panel.scrollIntoView(); panel.focus({ preventScroll: true }); return false; },
  partytag: () => { ui.tag = 'buli'; ui.cuisine = ''; ui.meal = ''; ui.collection = ''; ui.recipeLimit = PAGE_SIZE; ui.recipeFavorites = false; location.hash = '#/receptek'; },
  ingopen: (d) => { showIngredient(d.id); return false; },
  ingrecipes: (d) => { const i = ING[d.id]; ui.q = i ? i.name : ''; ui.recipeLimit = PAGE_SIZE; $('#dlg').close(); location.hash = '#/receptek'; return false; },
  ingcat: (d) => { ui.ingCat = d.v; ui.spiceLimit = 60; },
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
  export: () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(S, null, 1)], { type: 'application/json' })); a.download = 'etrend-mentes.json'; a.click(); markBackup(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); return false; },
  reset: async () => {
    if (pendingPhotos.size) { toast('A kép mentése még folyamatban van.'); return false; }
    if (!confirm('Minden helyi adat törlődik, a feltöltött képekkel együtt. Biztosan?')) return false;
    try { await clearDrinkPhotos(); }
    catch { if (drinkPhotos.size) { toast('A saját képek törlése nem sikerült.'); return false; } }
    drinkPhotos.clear();
    forgetCloudHousehold();
    kitchenTimers.clear(); persistTimers();
    S = defaults();
    scheduleCookTimer();
    ui.menuDraft = null;
  },
};
const logAdd = (key, e) => { (S.log[key] ||= []).push(e); if (S.log[key].length > 40) S.log[key].shift(); };
// A terv egy alapadagra készül, ezért a tervező a célt az első fő adagszorzójával osztva kapja meg.
function scaled() { const t = targets(), k = S.people[0].share || 1; return { kcal: t.kcal / k, p: t.p / k, c: t.c / k, f: t.f / k }; }

document.addEventListener('click', async (e) => {
  if (e.target.closest('#more-open')) { $('#more').showModal(); return; }
  if (e.target.closest('#more a')) $('#more').close();
  const b = e.target.closest('button[data-act]');
  if (!b) return;
  const fn = ACTIONS[b.dataset.act];
  if (!fn) return;
  if ((await fn(b.dataset)) === false) return;
  commit();
  render({ keepFocus: Boolean(b.id) });
});


$('#dlg').addEventListener('close', () => {
  const dlg = $('#dlg');
  if (dlg.classList.contains('cook-dlg')) { dlg.classList.remove('cook-dlg'); releaseWake(); chefRecognition?.abort(); window.speechSynthesis?.cancel(); }
  const button = $('#recipe-cook');
  if (button) button.innerHTML = `${icon('lejatsz')} ${S.cookDraft?.id === button.dataset.id ? 'Főzés folytatása' : 'Főzés indítása'}`;
});

function openPlanAdd(id) {
  const r = byId()[id], dlg = $('#dlg');
  if (!r) return;
  dlg.innerHTML = `<form method="dialog" class="dlg-h"><h2 id="dlg-title">Tervhez adás</h2><button class="icon-btn" aria-label="Bezárás">${icon('x')}</button></form>
    <div class="dlg-b"><p><b>${esc(r.name)}</b></p><form class="addplan" data-form="addplan" data-id="${esc(r.id)}"><div class="grid2"><label class="field"><span>Nap</span><select name="d">${DAYS.map((d, i) => `<option value="${i}"${i === weekdayOf(today()) ? ' selected' : ''}>${d}</option>`).join('')}</select></label>
    <label class="field"><span>Étkezés</span><select name="s">${r.meals.map((s) => `<option value="${s}">${SLOT_NAMES[s]}</option>`).join('')}</select></label></div><button class="btn btn-primary btn-lg">Hozzáadás a heti tervhez</button><p class="muted">A heti terv sablon: minden héten ugyanígy ismétlődik.</p></form></div>`;
  dlg.showModal();
}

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
  else if (el.id === 'bar-sort') { ui.barSort = el.value; ui.barLimit = 48; }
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
  else if (d.act === 'manualtoggle') { const x = S.manualList[+d.i]; if (x) x.done = el.checked; }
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
  if (e.target.id === 'spice-q') { ui.spiceQ = e.target.value; ui.spiceLimit = 60; deferRender(); return; }
  if (e.target.id === 'pro-q') { ui.proQ = e.target.value; ui.proLimit = 25; render({ keepFocus: true }); return; }
  if (e.target.id === 'pro-pct') { const v = Math.round(+e.target.value); if (v >= 10 && v <= 90) { ui.proPct = v; render({ keepFocus: true }); } return; }
  if (e.target.id === 'gq') { ui.gq = e.target.value.slice(0, 80); deferRender(); return; }
  if (e.target.id === 'q') { ui.q = e.target.value; ui.recipeLimit = PAGE_SIZE; deferRender(); }
  if (e.target.id === 'bar-query') { ui.barQuery = e.target.value; ui.barLimit = 48; deferRender(); }
  if (e.target.id === 'pq') { ui.pq = e.target.value; deferRender(); }
  if (e.target.name === 'name' && e.target.form?.dataset.form === 'platesave') {
    S.plateDraft.name = e.target.value.slice(0, 60);
    commit();
  }
});

// Gépelés közben a teljes nézet újraépítése késleltetve történik (SPH-0029).
let renderTimer;
function deferRender() {
  clearTimeout(renderTimer);
  renderTimer = setTimeout(() => render({ keepFocus: true }), 180);
}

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
    return toast('Menü mentve.');
  }
  if (kind === 'pasteimport') {
    const parsed = parseRecipeText(String(fd.get('text') || ''));
    if (!parsed.ingredients.length) return toast('Nem találtam hozzávaló-sorokat. Írd a „Hozzávalók" sor alá soronként.');
    parsed.suggest = parsed.ingredients.map((row) => suggestIngredient(row, INGS));
    const target = $('#paste-result');
    target.hidden = false;
    showImport(target, parsed, INGS);
    return;
  }
  if (kind === 'weightadd') {
    const kg = Math.round(Number(String(fd.get('kg')).replace(',', '.')) * 10) / 10;
    if (!(kg >= 20 && kg <= 400)) return toast('Ide 20 és 400 közötti kg érték írható.');
    S.weights[ui.logDate || today()] = kg;
    commit(); render({ keepFocus: false });
    return toast('A súly rögzítve.');
  }
  if (kind === 'manualadd') {
    const n = String(fd.get('n') || '').trim().slice(0, 60);
    if (!n) return;
    if (S.manualList.length >= 100) return toast('Legfeljebb 100 saját tétel vehető fel.');
    S.manualList.push({ n, done: false });
    commit(); render({ keepFocus: false });
    return;
  }
  if (kind === 'onboard') {
    const goal = fd.get('goal'), diet = fd.get('diet'), n = Math.min(4, Math.max(1, +fd.get('people') || 1));
    if (goal in GOALS) S.goal = goal;
    S.profile.diets = Object.hasOwn(DIETS, diet) ? [diet] : [];
    S.profile.allergens = fd.getAll('allergens').filter((a) => Object.hasOwn(ALLERGENS, a));
    S.people = Array.from({ length: n }, (_, i) => S.people[i] || { name: `${i + 1}. fő`, share: 1 });
    S.onboarded = true;
    pruned();
    commit();
    render();
    return toast('Beállítások mentve. A Profilban bármikor módosíthatod őket.');
  }
  if (kind === 'aichat') { const q = String(fd.get('q')).trim(); if (q) { f.reset(); askChef('free', q); } return; }
  if (kind === 'addplan') { const di = +fd.get('d'), s = fd.get('s'); S.plan[di][s] = f.dataset.id; if ($('#dlg').open) $('#dlg').close(); toast(`Bekerült a tervbe: ${DAYS[di]}, ${SLOT_NAMES[s]}.`); }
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
    if (!raw || typeof raw !== 'object' || !Number.isInteger(raw.v) || raw.v < 1 || raw.v > SCHEMA) throw new Error('nem SPARHELT-mentés');
    if (!storeState(readState(migrate(raw)))) return;
    forgetCloudHousehold();
    scheduleCookTimer();
    ui.menuDraft = null;
    prunePlan();
    commit();
    toast('A mentés visszatöltve.');
  } catch {
    toast('Ez a fájl nem olvasható SPARHELT-mentésként; az adataid nem változtak.');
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
    configureCloud(backend?.origin); cloudOrigin = backend?.origin || null;
    get('data/seasons.json').then((x) => setSeasonData(x?.seasons)).catch(() => {});
    INGS = ings; RECIPES = [...base, ...extra.filter((r) => !base.some((b) => b.id === r.id))];
    const catalogue = [...drinksExtra, ...drinks];
    DRINKS = [...FIRST_DRINKS.map((id) => catalogue.find((drink) => drink.id === id)).filter(Boolean), ...catalogue.filter((drink) => !FIRST_DRINKS.includes(drink.id))];
    drinkPhotos = photos;
  } catch {
    main.innerHTML = '<div class="page"><h1>SPARHELT</h1><p class="empty">Az adatokat nem sikerült betölteni. Ellenőrizd a kapcsolatot, és töltsd újra az oldalt.</p></div>';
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
  restoreTimers();
  scheduleCookTimer();
  if (loadStatus.corrupt) toast('A mentett adat sérült volt, ezért új állapottal indultunk. Az eredeti másolatot megőriztük a böngészőben.');
  else if (loadStatus.newer) toast('Az adat újabb verzióval készült. Másolatot mentettünk; a mentés egyes részei nem biztos, hogy megjelennek.');
  // Másik lapon történt mentés: az új állapotot betöltjük, hogy a régi lap ne írja felül.
  addEventListener('storage', (e) => {
    if (e.key !== STORAGE_KEY || e.storageArea !== localStorage) return;
    S = load(new Set(INGS.map((i) => i.id)), new Set(RECIPES.map((r) => r.id)), new Set(DRINKS.map((d) => d.id)), countryRecipes);
    render();
  });
  $('#nav').hidden = false;
  addEventListener('hashchange', () => render());
  systemDark.addEventListener('change', applyTheme);
  render();
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    // SPH-0064: új verzió jelzése (csak ha már volt aktív vezérlő, azaz nem az első telepítés)
    const hadController = Boolean(navigator.serviceWorker.controller);
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadController) toast('Új verzió érhető el. Az újratöltés után él.'); });
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
  // SPH-0064: kapcsolat jelzése; a mentett adatok offline is működnek, az AI-séf és a külső képek nem
  window.addEventListener('offline', () => toast('Nincs internetkapcsolat. A mentett receptek és a terv elérhető, az AI-séf nem.'));
  window.addEventListener('online', () => toast('Újra van kapcsolat.'));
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
