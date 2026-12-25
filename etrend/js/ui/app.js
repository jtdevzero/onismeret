// SPARHELT – belépési pont: adatbetöltés, útválasztás, nézetek, eseménykezelés.
import { macrosOf, targetsFor, fmtAmount, zero, add, energyNeed, costOf, ACTIVITY, GOALS } from '../core/nutrition.js';
import { byPantryRank, dietBadges, ingredientViolations, violations, pantryMatch, ALLERGENS, DIETS, CONDITIONS } from '../core/filters.js';
import { DAYS, SLOTS, SLOT_NAMES, portions, dayMacros, autoPlan, emptySlotsMessage, planText, mondayOf, isWeekKey, isEmptyWeek, weekPlanOf, editWeek, copyWeek, weekLabel } from '../core/plan.js';
import { aggregateNeeds, shoppingList, splitList, sources, listText, costSummary, CATS } from '../core/shopping.js';
import { $, $$, esc, num, toast, icon } from './dom.js';
import { watchBrokenImages } from './img-fallback.js';
import { load, save, sanitize, defaults, loadStatus, STORAGE_KEY, SCHEMA, migrate, THEMES, emptyPlateDraft, validExpiry, listSnapshots, readSnapshot, serialize } from './store.js';
import { donut, bar, legend, weekBars, ring, trend } from './charts.js';
import { CUISINES, cuisineList } from '../core/cuisines.js';
import { drinkFor, catalogPairings } from '../core/drinks.js';
import { seasonalIngredients, setSeasonData } from '../core/offers.js';
import { COURSES, validCountryMenu, suggestCountryMenu, validGuestCount, guestMenuTitle, readGuestMenu, writeGuestMenu, MAX_MENU_GUESTS } from '../core/menus.js';
import { DRINK_KINDS, filterDrinks, partyPlan } from '../core/party.js';
import { dayKey, keyDate, shiftDay, weekdayOf, entryMacros, entryName, dayTotal, lastDays, streak, slotByHour, frequentEntries, weightSummary } from '../core/log.js';
import { combineHouseholdRecipes, mergeHouseholdPlans, newRecipeId } from '../core/cloud.js';
import { listedRecipes } from '../core/catalog.js';
import { configureCloud, forgetCloudHousehold, initCloudStudio, viewCloudStudio, showImport } from './cloud-studio.js';
import { parseRecipeText, suggestIngredient } from '../core/recipe-text.js';
import { viewHome, balanceWidget } from './views/home.js';
import { viewAI, respond } from './views/ai.js';
import { viewKitchen, timerRows } from './views/kitchen.js';
import { viewExperience, viewAcademy as viewAcademyNew, viewPro, viewSocial, viewHub } from './views/studios.js';
import { recipeCard, drinkCard as drinkCardV2, sectionHead, media as mediaOf, difficulty } from './cards.js';
import { AI_CREDIT, isGeneratedImage, isOwnImage, licenseUrl, MODIFIED } from '../core/credit.js';
const licenseLink = (name) => { const u = licenseUrl(name); return u ? `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer license">${esc(name)}</a>` : esc(name); };
import { normalizeText, parseMinutes, clock } from '../core/text.js';
import { AREAS, areaOf, buildTabbar, buildSidebar, buildMore } from './nav.js';
import { loadDrinkPhotos, saveDrinkPhoto, removeDrinkPhoto, clearDrinkPhotos, recipePhotoId } from './drink-photos.js';
import * as v_planlog from './views/planlog.js';
import { viewInsights } from './views/insights.js';
import * as v_recipes from './views/recipes.js';
import * as v_bar from './views/bar.js';
import * as v_household from './views/household.js';
import * as v_legacy from './views/legacy.js';
import { viewImprint, viewPrivacy } from './views/legal.js';

let cloudOrigin = null;
let ING = {}, INGS = [], RECIPES = [], DRINKS = [], NOTES = {}, S;
// RECIPES a teljes katalógus (azonosító szerinti feloldás), CATALOG a böngészhető része.
let CATALOG = [], HIDDEN = new Set();
let drinkPhotos = new Map();
const pendingPhotos = new Set();
const PAGE_SIZE = 24;
const BAR_PAGE = 12, BAR_STEP = 24; // SPH: rövid itallap, a többi gombbal nyílik
const ui = { q: '', meal: '', time: 0, sort: 'featured', showBanned: false, onlyPantry: false, pq: '', person: 0, servings: null, cuisine: '', logDate: null, planWeek: null, listWeek: null, logTab: 'r', tag: '', barKind: '', catOpen: {}, barLimit: BAR_PAGE, barOpen: {}, spiceLimit: 60, gq: '', barQuery: '', barSort: '', tasting: 'citrus', guests: 6, hours: 4, cocktailShare: .5, recipeFavorites: false, drinkFavorites: false, offerIndex: 0, menuDraft: null, collection: '', recipeLimit: PAGE_SIZE, planView: 'week', planDay: null, chat: [] };
const systemDark = matchMedia('(prefers-color-scheme: dark)');

const main = $('#main');
watchBrokenImages(document);
const all = () => [...RECIPES, ...S.custom];
const listed = () => [...CATALOG, ...S.custom];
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
const okRecipes = () => listed().filter((r) => !why(r).length);
// Kézi választáshoz: a rejtett, de kedvencnek jelölt recept is választható marad (ajánlásba nem kerül).
const pickable = () => listedRecipes(all(), HIDDEN, S.favoriteRecipes).filter((r) => !why(r).length);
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
const thisMonday = () => mondayOf(today());
const viewMonday = () => ui.planWeek || thisMonday();
const listMonday = () => ui.listWeek || thisMonday();
const dayPlan = (key = today()) => weekPlanOf(S.plans, mondayOf(key))[weekdayOf(key)];
const weekPlan = (monday = thisMonday()) => [...weekPlanOf(S.plans, monday), ...S.listExtras.map((id) => ({ reggeli: id }))];
const shortDate = (key) => keyDate(key).toLocaleDateString('hu-HU', { month: 'short', day: 'numeric' });
/** A nézett hétre váltás; az aktuális hét `null`, így éjfél után is a mai hét látszik. */
const gotoWeek = (field, monday) => { ui[field] = monday === thisMonday() ? null : monday; };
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
  get S() { return S; }, backupDue, ui, get ING() { return ING; }, get INGS() { return INGS; }, get DRINKS() { return DRINKS; }, get RECIPES() { return CATALOG; },
  all, listed, byId, mac, why, okRecipes, pickable, pantry, targets, nPortions, cost, ft, today, scale, listFor, weekday: () => weekdayOf(today()), dayPlan, thisMonday, viewMonday, listMonday,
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

function slot(r, di, s, w) {
  if (!r) return `<li class="slot slot-empty" data-w="${w}" data-d="${di}" data-s="${s}"><button data-act="pick" data-w="${w}" data-d="${di}" data-s="${s}"><span class="slot-l">${SLOT_NAMES[s]}</span><span class="slot-add">${icon('plusz', 'ic-sm')} <span class="slot-add-t">Választás</span></span></button></li>`;
  const m = mac(r);
  return `<li class="slot" draggable="true" data-w="${w}" data-d="${di}" data-s="${s}"><a href="#/recept/${esc(r.id)}">${thumb(r, 'slot-ph')}<span class="slot-t"><span class="slot-l">${SLOT_NAMES[s]}</span><span class="slot-n">${esc(r.name)}</span><span class="slot-m num">${num(m.kcal)} kcal · ${num(m.p)} g fehérje</span></span></a>
    <span class="slot-acts"><button class="icon-btn" data-act="moveslot" data-w="${w}" data-d="${di}" data-s="${s}" aria-label="${esc(r.name)} áthelyezése">${icon('rendez')}</button><button class="icon-btn" data-act="pick" data-w="${w}" data-d="${di}" data-s="${s}" aria-label="${esc(r.name)} cseréje">${icon('ujra')}</button><button class="icon-btn" data-act="unpick" data-w="${w}" data-d="${di}" data-s="${s}" aria-label="${esc(r.name)} törlése: ${DAYS[di]}, ${SLOT_NAMES[s]}">${icon('x')}</button></span></li>`;
}

function dayCard(di, d, map, days, tg, todayIndex, { expanded = false, week = viewMonday() } = {}) {
  const empty = !expanded && !SLOTS.some((s) => d[s] && map[d[s]]);
  return `<section class="day${di === todayIndex ? ' is-today' : ''}${empty ? ' day-empty' : ''}" id="week-day-${di}" tabindex="-1" aria-labelledby="d${di}"><header><h2 id="d${di}">${DAYS[di]}</h2><span class="muted num day-date">${shortDate(shiftDay(week, di))}</span>${di === todayIndex ? '<span class="tag tag-info">Ma</span>' : ''}${days[di].kcal ? `<span class="day-k num">${num(days[di].kcal)} kcal</span>` : ''}</header>
    ${days[di].kcal ? `<div class="day-b">${bar('Fehérje', days[di].p, tg('p'), 'p')}${bar('Szénhidrát', days[di].c, tg('c'), 'c', 'g', 'max')}${expanded ? bar('Zsír', days[di].f, tg('f'), 'f') : ''}</div>` : ''}
    <ul class="slots">${SLOTS.map((s) => slot(d[s] && map[d[s]], di, s, week)).join('')}</ul></section>`;
}

function monthView(map, days) {
  const now = keyDate(today()), y = now.getFullYear(), mo = now.getMonth(), first = new Date(y, mo, 1), count = new Date(y, mo + 1, 0).getDate(), lead = (first.getDay() + 6) % 7;
  const cells = [];
  for (let i = 0; i < lead; i++) cells.push('<li class="mcell is-blank" aria-hidden="true"></li>');
  for (let d = 1; d <= count; d++) {
    const key = dayKey(new Date(y, mo, d)), wd = weekdayOf(key), day = dayPlan(key), planned = SLOTS.filter((s) => day[s] && map[day[s]]).length, logged = (S.log[key] || []).length ? dayTotal(S.log[key], map, ING).kcal : 0;
    cells.push(`<li class="mcell${key === today() ? ' is-today' : ''}"><a href="#/naplo/${key}" aria-label="${d}. ${DAYS[wd]}: ${planned} tervezett étkezés${logged ? `, ${num(logged)} kcal naplózva` : ''}"><b>${d}</b><span class="mcell-dots" aria-hidden="true">${SLOTS.map((s) => `<i class="${day[s] ? 'on' : ''}"></i>`).join('')}</span>${logged ? `<small class="num">${num(logged)}</small>` : ''}</a></li>`);
  }
  return `<section class="panel"><div class="panel-h"><h2>${y}. ${MONTHS_HU[mo]}</h2><p class="muted">A pontok a tervezett étkezések, a szám a naplózott kcal.</p></div>
    <ol class="mgrid"><li class="mhead">H</li><li class="mhead">K</li><li class="mhead">Sz</li><li class="mhead">Cs</li><li class="mhead">P</li><li class="mhead">Sz</li><li class="mhead">V</li></ol><ul class="mgrid">${cells.join('')}</ul></section>`;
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

function openMove(w, di, s) {
  const dlg = $('#dlg'), week = weekPlanOf(S.plans, w), r = byId()[week[di][s]];
  dlg.innerHTML = `<form method="dialog" class="dlg-h"><h2 id="dlg-title">Áthelyezés</h2><button class="icon-btn" aria-label="Bezárás">${icon('x')}</button></form>
    <div class="dlg-b"><p><b>${esc(r?.name || '')}</b> · ${DAYS[di]}, ${SLOT_NAMES[s]}. Válaszd ki az új helyét; ha foglalt, a két étel helyet cserél.</p>
    <div class="movegrid">${DAYS.map((d, i) => `<div class="moverow"><span>${d.slice(0, 3)}</span>${SLOTS.map((sl) => `<button class="btn btn-sm" data-act="moveto" data-w="${w}" data-from-d="${di}" data-from-s="${s}" data-d="${i}" data-s="${sl}"${i === di && sl === s ? ' disabled' : ''} aria-label="${d}, ${SLOT_NAMES[sl]}${week[i][sl] ? ' (foglalt)' : ''}">${SLOT_NAMES[sl].slice(0, 3)}${week[i][sl] ? ' •' : ''}</button>`).join('')}</div>`).join('')}</div></div>`;
  dlg.showModal();
}
function swapSlots(w, d1, s1, d2, s2) {
  if (d1 === d2 && s1 === s2) return false;
  const week = editWeek(S.plans, w), a = week[d1][s1], b = week[d2][s2];
  week[d2][s2] = a; week[d1][s1] = b;
  return true;
}

function openPicker(w, di, s) {
  const p = pantry();
  const list = pickable().filter((r) => r.meals.includes(s)).map((r) => ({ r, m: mac(r), pm: pantryMatch(r, p, ING) })).sort((a, b) => byPantryRank(a.pm, b.pm) || b.m.p - a.m.p);
  const dlg = $('#dlg');
  dlg.innerHTML = `<form method="dialog" class="dlg-h"><h2 id="dlg-title">${DAYS[di]}, ${shortDate(shiftDay(w, di))} · ${SLOT_NAMES[s]}</h2><button class="icon-btn" aria-label="Bezárás">${icon('x')}</button></form>
    <div class="dlg-b">${list.length ? `<ul class="picklist">${list.map(({ r, m, pm }) => `<li><button data-act="choose" data-w="${w}" data-d="${di}" data-s="${s}" data-id="${esc(r.id)}">${thumb(r, 'slot-ph')}<span class="slot-t"><span class="slot-n">${esc(r.name)}</span><span class="slot-m">${num(m.kcal)} kcal · ${num(m.p)} g fehérje · ${num(m.c)} g szénh.${S.pantry.length ? ` · otthon ${pm.have.length}/${pm.have.length + pm.missing.length}` : ''}</span></span></button></li>`).join('')}</ul>` : '<p class="empty">Ehhez az étkezéshez a mostani kizárások mellett nincs választható recept. Lazíts a szűrőkön a Profil oldalon.</p>'}</div>`;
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


const card = (entry) => recipeCard(ctx, entry);

function pairingTiles(drinks) {
  return drinks.length ? `<ul class="pairing-tiles">${drinks.map((item) => `<li><button data-act="drinkopen" data-id="${esc(item.id)}"><span class="pairing-kind">${item.kind === 'mentes' ? 'Alkoholmentes' : 'Koktél'}</span><strong>${esc(item.name)}</strong><small>${num(item.kcal)} kcal · ${num(item.c)} g szénh.</small></button></li>`).join('')}</ul>` : '';
}

// `keep`: a már mentett vagy kiválasztott fogások rejtve is érvényesek maradnak.
const eligibleMenuRecipes = (country, keep = []) => listedRecipes(all(), HIDDEN, keep).filter((recipe) => recipe.cuisine === country && !why(recipe).length);


function getGuestMenu(country, query = '') {
  const cuisine = Object.hasOwn(CUISINES, country) ? CUISINES[country] : null;
  const available = countryRecipes.get(country);
  if (!cuisine?.country || !available) return null;
  if (query) {
    const shared = readGuestMenu(new URLSearchParams(query), available);
    return shared ? { ...shared, country, cuisine, shared: true } : null;
  }
  const ids = S.countryMenus[country];
  if (!validCountryMenu(ids, new Set(eligibleMenuRecipes(country, ids).map((recipe) => recipe.id)))) return null;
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
const drinkPhotoSrc = (d, detail) => drinkPhotos.get(d.id) ||
  (d.img ? `assets/img/${!detail && d.img.origin === 'ai-generated' ? 't/' : ''}${d.img.file}` : '');
const drinkPhotoAlt = (d, detail) => detail && !drinkPhotos.get(d.id) ? d.img?.alt || '' : '';

function drinkCredit(d) {
  if (drinkPhotos.get(d.id)) return 'Saját fotó · ezen az eszközön tárolva';
  if (isGeneratedImage(d.img)) return AI_CREDIT;
  if (isOwnImage(d.img)) return `Katalógusfotó: ${esc(d.img.author)}`;
  return d.img ? `Katalógusfotó: ${esc(d.img.author)}, ${licenseLink(d.img.license)}, <a href="${esc(d.img.source)}" target="_blank" rel="noopener noreferrer">Wikimedia Commons</a>. ${MODIFIED}` : '';
}

function drinkImg(d, eager = false, detail = false) {
  const src = drinkPhotoSrc(d, detail);
  const dimensions = d.img?.origin === 'ai-generated' && !drinkPhotos.get(d.id)
    ? (detail ? 'width="720" height="960"' : 'width="360" height="480"') : 'width="960" height="768"';
  return `<span class="drink-visual drink-visual-${esc(d.kind)}" data-drink-photo="${esc(d.id)}" data-photo-detail="${detail}"><img alt="${esc(drinkPhotoAlt(d, detail))}" loading="${eager ? 'eager' : 'lazy'}" ${dimensions}${src ? ` src="${esc(src)}"` : ' hidden'}><span class="drink-placeholder" aria-hidden="true"${src ? ' hidden' : ''}>${icon('kep')}</span></span>`;
}

const photoButton = (d) => `<button class="btn" data-act="drinkphoto" data-id="${esc(d.id)}" aria-label="Új kép ehhez: ${esc(d.name)}">${icon('kep')} Új kép</button>`;

function drinkCard(d, index) {
  return `<li class="dc drinkc-${esc(d.kind)}"><button class="dc-link drink-tile" data-act="drinkopen" data-id="${esc(d.id)}"><span class="dc-media">${drinkImg(d, index < 4)}</span>
    <span class="dc-body"><span class="rc-origin">${d.kind === 'mentes' ? 'Alkoholmentes' : 'Koktél'}${d.vibe ? ` · ${esc(d.vibe)}` : ''}</span><strong class="drink-title">${esc(d.name)}</strong><span class="rc-meta"><span>${num(d.kcal)} kcal</span><span>${num(d.c)} g szénh.</span></span></span></button>${favoriteButton('drink', d.id, `${d.name} · mentés`)}</li>`;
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
  const uses = CATALOG.filter((r) => r.items.some(([x]) => x === id)).length;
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
  const credit = drinkCredit(d);
  dlg.innerHTML = `<form method="dialog" class="dlg-h"><h2 id="dlg-title">${random ? 'Italajánló' : esc(d.name)}</h2><button class="icon-btn" aria-label="Bezárás">${icon('x')}</button></form>
    <div class="dlg-b drink-detail">${drinkImg(d, true, true)}${random ? `<h3 class="drink-title">${esc(d.name)}</h3>` : ''}
      <p class="card-meta">${esc(d.base)} · ${esc(d.vibe)}</p>
      <dl class="drink-nutrition"><div><dt>Energia</dt><dd>${num(d.kcal)} <small>kcal</small></dd></div><div><dt>Szénhidrát</dt><dd>${num(d.c)} <small>g</small></dd></div></dl>
      <div class="acts"><button class="btn btn-primary" data-act="drank" data-id="${esc(d.id)}">${icon('plusz')} Naplózom</button>${favoriteButton('drink', d.id)}${photoButton(d)}</div>
      <details><summary>Hozzávalók és elkészítés</summary><ul class="dr-items">${d.items.map((x) => `<li>${esc(x)}</li>`).join('')}</ul><ol class="dr-steps">${d.steps.map((x) => `<li>${esc(x)}</li>`).join('')}</ol>
        ${lighter ? `<div class="drink-light"><strong>Könnyített változat</strong><p>${esc(d.light.tip)}.</p><p>Kb. <b>${num(d.light.kcal)} kcal</b> és ${num(d.light.c)} g szénhidrát</p></div><button class="btn btn-quiet" data-act="drank" data-id="${esc(d.id)}" data-light="1">Könnyített változat a naplóba</button>` : ''}</details>
      <p class="credit" data-drink-credit="${esc(d.id)}"${credit ? '' : ' hidden'}>${credit}</p></div>`;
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
    <div class="dlg-b photo-body"><h3>${esc(d.name)}</h3>${drinkImg(d, true, true)}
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
    for (const media of $$('[data-drink-photo]')) {
      if (media.dataset.drinkPhoto !== id) continue;
      const detail = media.dataset.photoDetail === 'true';
      const url = drinkPhotoSrc(drink, detail);
      const img = $('img', media);
      img.alt = drinkPhotoAlt(drink, detail);
      if (url) img.src = url;
      else img.removeAttribute('src');
      img.hidden = !url;
      $('.drink-placeholder', media).hidden = Boolean(url);
    }
    const creditEl = $('[data-drink-credit]');
    if (creditEl?.dataset.drinkCredit === id) {
      const credit = drinkCredit(drink);
      creditEl.innerHTML = credit;
      creditEl.hidden = !credit;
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

// ---------- Kamra ----------

// ---------- Tányér (saját kombináció) ----------

// ---------- Bevásárlólista ----------
/** A heti lista szövege a kézi tételekkel együtt. */
function fullListText() {
  const base = listText(listFor(weekPlan(listMonday()), byId(), nPortions())), manual = S.manualList.filter((x) => !x.done).map((x) => `- ${x.n}`);
  return manual.length ? `${base}${base ? '\n\n' : ''}SAJÁT TÉTELEK\n${manual.join('\n')}` : base;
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

// SPH-0063: a heti terv receptfotói előre a gyorsítótárba kerülnek (a service worker kezeli), hogy offline is látszanak.
const prefetched = new Set();
async function prefetchPlanImages() {
  if (!navigator.onLine || navigator.connection?.saveData || !('serviceWorker' in navigator) || !navigator.serviceWorker.controller) return;
  const map = byId(), files = new Set();
  for (const day of [thisMonday(), shiftDay(thisMonday(), 7)].flatMap((w) => weekPlanOf(S.plans, w))) for (const slot of SLOTS) { const f = map[day[slot]]?.img?.file; if (f) files.add(f); }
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

/** Közös keresés: receptek, italok és alapanyagok egy helyen (SPH-0030). */

/** Receptimport beillesztett szövegből: helyi felismerés, a felhasználó megerősíti a párosítást (SPH-0084). */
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
document.addEventListener('dragstart', (e) => { const li = e.target.closest?.('.slot[draggable]'); if (!li) return; dragFrom = { w: li.dataset.w, d: +li.dataset.d, s: li.dataset.s }; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', 'slot'); });
document.addEventListener('dragover', (e) => { if (dragFrom && e.target.closest?.('.slot')) e.preventDefault(); });
document.addEventListener('drop', (e) => {
  const li = e.target.closest?.('.slot');
  if (!dragFrom || !li) return;
  e.preventDefault();
  const from = dragFrom; dragFrom = null;
  if (from.w === li.dataset.w && swapSlots(from.w, from.d, from.s, +li.dataset.d, li.dataset.s)) { commit(); render({ keepPosition: true }); toast('Az étel áthelyezve.'); }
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
document.addEventListener('click',e=>{
  const btn=e.target.closest('#cb-create,[data-cb-add],[data-cb-remove],[data-cb-delete]');
  if(!btn)return;
  const books = S.cookbooks.map((book) => ({ ...book })), d = btn.dataset;
  if(btn.id==='cb-create'){const name=document.getElementById('cb-name')?.value.trim().slice(0,60);if(!name||books.length>=50)return toast('Adj meg nevet; legfeljebb 50 könyv menthető.');books.push({name,ids:[]});}
  else if(d.cbAdd!==undefined){const b=books[Number(d.cbAdd)],id=document.getElementById('cb-select-'+d.cbAdd)?.value;if(!b||!id||!pickable().some(r=>r.id===id)||b.ids.includes(id))return;b.ids = [...b.ids, id];}
  else if(d.cbRemove!==undefined){const b=books[Number(d.cbRemove)];if(!b)return;b.ids=b.ids.filter(id=>id!==d.cbId);}
  else if(d.cbDelete!==undefined){if(!confirm('Törlöd a szakácskönyvet?'))return;books.splice(Number(d.cbDelete),1);}
  const previous = S.cookbooks;
  S.cookbooks = books;
  if (!commit()) { S.cookbooks = previous; return; }
  render();
  $('#cb-name').focus({ preventScroll: true });
});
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
document.addEventListener('click',e=>{if(!e.target.closest('#remix-find'))return;const id=document.getElementById('remix-base')?.value,r=byId()[id];if(!r)return;const base=new Set(r.items.map(([i])=>i));const rs=okRecipes().filter(x=>x.id!==id).map(x=>({r:x,score:x.items.filter(([i])=>base.has(i)).length/new Set([...base,...x.items.map(([i])=>i)]).size})).filter(x=>x.score>0).sort((a,b)=>b.score-a.score).slice(0,12).map(x=>x.r);document.getElementById('remix-results').innerHTML=studioList(rs);});
// SPH-0066: a nézetek külön modulokban vannak; ezek vékony átvezetők a közös ctx-szel.
function viewPlan(...a) { return v_planlog.viewPlan(ctx, ...a); }
function viewLogShortcuts(...a) { return v_planlog.viewLogShortcuts(ctx, ...a); }
function viewLog(...a) { return v_planlog.viewLog(ctx, ...a); }
function viewRecipes(...a) { return v_recipes.viewRecipes(ctx, ...a); }
function viewRecipe(...a) { return v_recipes.viewRecipe(ctx, ...a); }
function viewMenus(...a) { return v_recipes.viewMenus(ctx, ...a); }
function viewGuestMenu(...a) { return v_recipes.viewGuestMenu(ctx, ...a); }
function viewGlobalSearch(...a) { return v_recipes.viewGlobalSearch(ctx, ...a); }
function viewPasteImport(...a) { return v_recipes.viewPasteImport(ctx, ...a); }
function viewCookbooks(...a) { return v_recipes.viewCookbooks(ctx, ...a); }
function viewBar(...a) { return v_bar.viewBar(ctx, ...a); }
function viewTasting(...a) { return v_bar.viewTasting(ctx, ...a); }
function viewPantry(...a) { return v_household.viewPantry(ctx, ...a); }
function viewPlate(...a) { return v_household.viewPlate(ctx, ...a); }
function viewList(...a) { return v_household.viewList(ctx, ...a); }
function viewMealPrep(...a) { return v_household.viewMealPrep(ctx, ...a); }
function viewProfile(...a) { return v_household.viewProfile(ctx, ...a); }
function viewKitchenTimers(...a) { return v_legacy.viewKitchenTimers(ctx, ...a); }
function viewSeasonalStudio(...a) { return v_legacy.viewSeasonalStudio(ctx, ...a); }
function viewMagazine(...a) { return v_legacy.viewMagazine(ctx, ...a); }
function viewRestaurantHome(...a) { return v_legacy.viewRestaurantHome(ctx, ...a); }
function viewBudgetChef(...a) { return v_legacy.viewBudgetChef(ctx, ...a); }
function viewPassport(...a) { return v_legacy.viewPassport(ctx, ...a); }
function viewHomeBarStudio(...a) { return v_legacy.viewHomeBarStudio(ctx, ...a); }
function viewThemeStudio(...a) { return v_legacy.viewThemeStudio(ctx, ...a); }
function viewLeftover(...a) { return v_legacy.viewLeftover(ctx, ...a); }
function viewSauces(...a) { return v_legacy.viewSauces(ctx, ...a); }
function viewCoffee(...a) { return v_legacy.viewCoffee(ctx, ...a); }
function viewAcademy(...a) { return v_legacy.viewAcademy(ctx, ...a); }
function viewShoppingOptimizer(...a) { return v_legacy.viewShoppingOptimizer(ctx, ...a); }
function viewRemix(...a) { return v_legacy.viewRemix(ctx, ...a); }
function viewDateNight(...a) { return v_legacy.viewDateNight(ctx, ...a); }

const ROUTES = { elemzes: () => viewInsights(ctx), receptimport: viewPasteImport, kereses: viewGlobalSearch, online: viewCloudStudio, '': () => viewHome(ctx), terv: viewPlan, elmeny: () => viewExperience(ctx), akademia: () => viewAcademyNew(ctx), pro: () => viewPro(ctx), kozosseg: () => viewSocial(ctx), konyha: () => viewKitchen(ctx), ai: () => viewAI(ctx), leftover:viewLeftover, datenight:viewDateNight, bbq:()=>viewThemeStudio('bbq'), breakfast:()=>viewThemeStudio('breakfast'), street:()=>viewThemeStudio('street'), dessert:()=>viewThemeStudio('dessert'), sauces:viewSauces, coffee:viewCoffee, academy:viewAcademy, shoppingoptimizer:viewShoppingOptimizer, remix:viewRemix, family:()=>viewThemeStudio('family'), foodmatch: viewFoodMatch, homebar: viewHomeBarStudio, gasztro: viewPassport, budgetchef: viewBudgetChef, etterem: viewRestaurantHome, magazin: viewMagazine, szezon: viewSeasonalStudio, szakacskonyvek: viewCookbooks, idozitok: viewKitchenTimers, premium: viewHub, mealprep: viewMealPrep, naplo: viewLog, bar: viewBar, receptek: viewRecipes, menuk: viewMenus, vendegmenu: viewGuestMenu, kamra: viewPantry, tanyer: viewPlate, lista: viewList, profil: viewProfile, adatkezeles: viewPrivacy, impresszum: viewImprint };
const TITLES = { elemzes: 'Elemzések', receptimport: 'Recept beillesztése', kereses: 'Keresés', online: 'AI-séf (szerver)', '': 'Ma', terv: 'Heti terv', konyha: 'Konyha', ai: 'Recept-asszisztens', elmeny: 'Élmények', akademia: 'Akadémia', pro: 'Professional Studio', kozosseg: 'Közösség',budgetchef: "Költségkeret", leftover: "Maradékok", shoppingoptimizer: "Bevásárlás-optimalizáló", family: "Családi konyha", magazin: "SPARHELT Magazin", remix: "Recept-remix", academy: "Konyhai akadémia", etterem: "Vacsora otthon", foodmatch: "Ételpárosító", datenight: "Randivacsora", gasztro: "Gasztroútlevél", bbq: "Grillmester", breakfast: "Reggeliklub", street: "Utcai ételek", dessert: "Desszertstúdió", sauces: "Szószkönyvtár", coffee: "Kávé", homebar: "Házi bár", szezon: 'Szezonális konyha', szakacskonyvek: 'Szakácskönyvek', idozitok: 'Főzési időzítők', premium: 'Funkciótérkép', mealprep: 'Előfőzés', naplo: 'Napló', bar: 'Bár', receptek: 'Receptek', menuk: 'Országmenük', vendegmenu: 'Vendégmenü', kamra: 'Kamra', tanyer: 'Tányér', lista: 'Bevásárlólista', profil: 'Profil', adatkezeles: 'Adatkezelési tájékoztató', impresszum: 'Impresszum', recept: 'Recept' };
let lastRoute = null, renderedNav = '';

// Modul-anyag (Black Marble): az útvonal első szegmense → anyag/akcentus a CSS-ben ([data-mod]).
const MODULE_OF = { bar: 'bar', koktel: 'bar', homebar: 'bar', coffee: 'bar', ai: 'ai', foodmatch: 'ai', receptek: 'recipes', recept: 'recipes', receptimport: 'recipes', terv: 'planner', mealprep: 'planner', konyha: 'kitchen', kamra: 'kitchen', lista: 'kitchen', idozitok: 'kitchen', naplo: 'nutrition', tanyer: 'nutrition', elmeny: 'experience', etterem: 'fine', datenight: 'date', vendegmenu: 'party', menuk: 'experience', gasztro: 'world', akademia: 'academy', pro: 'pro', kozosseg: 'social', profil: 'profile', magazin: 'magazine', elemzes: 'insight', budgetchef: 'budget', szezon: 'world', shoppingoptimizer: 'budget', leftover: 'ai', remix: 'ai', bbq: 'experience', breakfast: 'experience', dessert: 'experience', family: 'experience', street: 'world', sauces: 'recipes', online: 'social', premium: 'profile', adatkezeles: 'profile', impresszum: 'profile', passport: 'world', homebar: 'bar', mealprep: 'planner' };
function render({ keepFocus = false, keepPosition = false } = {}) {
  const route = location.hash;
  const queryAt = route.indexOf('?');
  const path = queryAt < 0 ? route : route.slice(0, queryAt);
  const query = queryAt < 0 ? '' : route.slice(queryAt + 1);
  const [, tab = '', arg] = path.replace(/^#/, '').split('/');
  document.documentElement.dataset.mod = MODULE_OF[tab] || 'home';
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
// A terv ürítése (az aktuális és a jövő hetekben; a múlt heteket nem írjuk át) csak a profil szerint történik: a katalógusból rejtett recept a tervben marad.
const prunePlan = () => { const ok = new Set(all().filter((r) => !why(r).length).map((r) => r.id)); let n = 0; const from = thisMonday(); for (const d of Object.entries(S.plans).filter(([w]) => w >= from).flatMap(([, week]) => week)) for (const s of SLOTS) if (d[s] && !ok.has(d[s])) { d[s] = null; n++; } return n; };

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
    const slotKey = SLOTS.includes(s) ? s : 'vacsora', recipe = byId()[id];
    if (!recipe) return false;
    const target = recipe.meals.includes(slotKey) ? slotKey : recipe.meals[0];
    if (dayPlan()[target]) { toast(`A ${SLOT_NAMES[target].toLowerCase()} már be van tervezve.`); return false; }
    editWeek(S.plans, thisMonday())[weekdayOf(today())][target] = id; toast(`${recipe.name} bekerült a mai tervbe.`);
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
  todaypick: ({ s }) => { openPicker(thisMonday(), weekdayOf(today()), s); return false; },
  offernext: () => { ui.offerIndex += 1; },
  quicktimer: ({ min }) => { startTimer(`${min} perces időzítő`, Number(min)); const el = $('#kd-timers'); if (el) el.innerHTML = timerRows(ctx); refreshKitchenTimers(); return false; },
  aiask: ({ intent, text }) => { askChef(intent, text); return false; },
  planday: ({ v }) => {
    const day = (ui.planDay ?? weekdayOf(today())) + Number(v);
    if (day < 0 || day > 6) gotoWeek('planWeek', shiftDay(viewMonday(), 7 * Number(v)));
    ui.planDay = (day + 7) % 7;
  },
  planweek: ({ v }) => { gotoWeek('planWeek', +v ? shiftDay(viewMonday(), 7 * Number(v)) : thisMonday()); if (!+v) ui.planDay = null; render({ keepFocus: true }); return false; },
  listweek: ({ v }) => { gotoWeek('listWeek', +v ? shiftDay(listMonday(), 7 * Number(v)) : thisMonday()); render({ keepFocus: true }); return false; },
  tolist: () => { gotoWeek('listWeek', viewMonday()); location.hash = '#/lista'; return false; },
  copyprev: () => copyPlanWeek(shiftDay(viewMonday(), -7), viewMonday()),
  copynext: () => copyPlanWeek(viewMonday(), shiftDay(viewMonday(), 7)),
  moveslot: ({ w, d, s }) => { openMove(w, +d, s); return false; },
  moveto: (d) => { const ok = swapSlots(d.w, +d.fromD, d.fromS, +d.d, d.s); $('#dlg').close(); if (ok) toast('Az étel áthelyezve.'); },
  auto: () => {
    const week = autoWeek(viewMonday(), true);
    toast(emptySlotsMessage(week) || 'A heti terv minden helye ki van töltve.');
  },
  reroll: () => { if (!isEmptyWeek(weekPlanOf(S.plans, viewMonday())) && !confirm('Az egész hét újratervezése felülírja a mostani tervet. Mehet?')) return false; S.seed = (S.seed * 31 + 7) % 1e9; const msg = emptySlotsMessage(autoWeek(viewMonday(), false)); if (msg) toast(msg); },
  clear: () => { if (!confirm(`Biztosan kiüríted az egész hetet (${weekLabel(viewMonday())})?`)) return false; delete S.plans[viewMonday()]; },
  pick: (d) => { openPicker(d.w, +d.d, d.s); return false; },
  choose: (d) => { editWeek(S.plans, d.w)[+d.d][d.s] = d.id; $('#dlg').close(); },
  unpick: (d) => { editWeek(S.plans, d.w)[+d.d][d.s] = null; },
  set: (d) => {
    if (d.k === 'cuisine') { selectCuisine(d.v); return false; }
    ui[d.k] = d.k === 'time' ? +d.v : d.v;
    if (['meal', 'tag', 'time'].includes(d.k)) ui.recipeLimit = PAGE_SIZE;
    if (d.k === 'barKind') ui.barLimit = BAR_PAGE;
  },
  favoritefilter: (d) => { const key = `${d.kind}Favorites`; ui[key] = !ui[key]; ui.barLimit = BAR_PAGE; if (d.kind === 'recipe') ui.recipeLimit = PAGE_SIZE; render({ keepFocus: true }); return false; },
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
  gsdrinks: () => { ui.barQuery = ui.gq; ui.barLimit = BAR_PAGE; location.hash = '#/bar'; return false; },
  moreDrinks: () => {
    const previous = ui.barLimit;
    ui.barLimit += BAR_STEP;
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
  delcustom: (d) => { if (!confirm('Törlöd ezt a saját ételt? A heti tervből is kikerül.')) return false; S.custom = S.custom.filter((c) => c.id !== d.id); S.favoriteRecipes = S.favoriteRecipes.filter((id) => id !== d.id); for (const day of Object.values(S.plans).flat()) for (const s of SLOTS) if (day[s] === d.id) day[s] = null; for (const k of Object.keys(S.log)) { S.log[k] = S.log[k].filter((e) => e.id !== d.id); if (!S.log[k].length) delete S.log[k]; } location.hash = '#/receptek'; },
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
  planshare: async () => { const text = shownPlanText(); if (!text) return toast('A terv üres.'), false; try { if (navigator.share) await navigator.share({ title: 'Heti terv', text }); else { await navigator.clipboard.writeText(text); toast('A terv a vágólapra került.'); } } catch { /* a megosztást megszakították */ } return false; },
  plancopy: async () => { const text = shownPlanText(); if (!text) return toast('A terv üres.'), false; try { await navigator.clipboard.writeText(text); toast('A terv a vágólapra került.'); } catch { toast('A másolás nem sikerült; próbáld a nyomtatást.'); } return false; },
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
    const bought = splitList(listFor(weekPlan(listMonday()), byId(), nPortions())).buy.filter((i) => S.checked.includes(i.id)).map((i) => i.id);
    if (!bought.length) return false;
    S.pantry = [...new Set([...S.pantry, ...bought])];
    S.checked = S.checked.filter((id) => !bought.includes(id));
    toast(`${bought.length} tétel a kamrába került.`);
  },
  party: (d) => { const lim = d.k === 'guests' ? [1, 60] : [1, 12]; ui[d.k] = Math.min(lim[1], Math.max(lim[0], ui[d.k] + +d.v)); },
  partyjump: () => { const panel = $('#bar-party'); $('details', panel).open = ui.barOpen.party = true; panel.scrollIntoView(); panel.focus({ preventScroll: true }); return false; },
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
    const key = d.today ? today() : ui.logDate || today(), id = dayPlan(key)[d.s];
    if (!id || S.log[key]?.some((e) => e.t === 'r' && e.id === id && e.s === d.s)) return false;
    logAdd(key, { t: 'r', id, n: S.people[0].share, s: d.s });
  },
  logdel: (d) => { const key = ui.logDate || today(); S.log[key].splice(+d.i, 1); if (!S.log[key].length) delete S.log[key]; },
  water: (d) => { const key = d.today ? today() : ui.logDate || today(), n = Math.min(30, Math.max(0, (S.water[key] || 0) + +d.v)); if (n) S.water[key] = n; else delete S.water[key]; },
  eat: (d) => { const r = byId()[d.id], h = slotByHour(new Date().getHours()); logAdd(today(), { t: 'r', id: d.id, n: S.people[0].share, s: r.meals.includes(h) ? h : r.meals[0] }); toast('Bekerült a mai naplóba.'); },
  pshare: (d) => { const p = S.people[+d.i]; p.share = Math.min(3, Math.max(0.25, p.share + +d.v)); },
  pdel: (d) => { S.people.splice(+d.i, 1); ui.person = 0; },
  padd: () => { S.people.push({ name: `${S.people.length + 1}. fő`, share: 1 }); },
  fitshare: () => { const map = byId(); const days = weekPlanOf(S.plans, thisMonday()).filter((d) => SLOTS.filter((s) => d[s]).length >= 3).map((d) => dayMacros(d, map, ING).kcal); if (!days.length) return toast('Ehhez legalább egy nap kell, amelyen három étkezés be van tervezve.'), false; const avg = days.reduce((a, b) => a + b, 0) / days.length; S.people[0].share = Math.min(3, Math.max(0.25, Math.round((S.kcal / avg) * 20) / 20)); toast(`Az adagszorzód mostantól ${num(S.people[0].share, 2)}×.`); },
  recipephotoremove: ({ id }) => { void changeRecipePhoto(id, removeDrinkPhoto); return false; },
  export: () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([serialize(S, 1)], { type: 'application/json' })); a.download = 'etrend-mentes.json'; a.click(); markBackup(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); return false; },
  reset: async () => {
    if (pendingPhotos.size) { toast('A kép mentése még folyamatban van.'); return false; }
    if (!confirm('Minden helyi adat törlődik, a feltöltött képekkel együtt. Biztosan?')) return false;
    try { await clearDrinkPhotos(); }
    catch { if (drinkPhotos.size) { toast('A saját képek törlése nem sikerült.'); return false; } }
    drinkPhotos.clear();
    forgetCloudHousehold();
    kitchenTimers.clear(); persistTimers();
    // A pillanatképek és biztonsági másolatok is mennek; a KEY törlése után a commit() nem tud régi állapotot félretenni.
    for (const key of Object.keys(localStorage)) if (key.startsWith('etrend.')) localStorage.removeItem(key);
    S = defaults();
    scheduleCookTimer();
    ui.menuDraft = null;
  },
};
function autoWeek(monday, keep) {
  // A hét sorszáma a magban: a különböző hetek nem kapnak azonos tervet.
  const seed = S.seed + Math.round(Date.parse(monday) / 6048e5);
  const week = autoPlan({ recipes: okRecipes().filter((r) => S.ratings[r.id] !== -1), ing: ING, targets: scaled(), plan: weekPlanOf(S.plans, monday), keep, seed });
  S.plans[monday] = week;
  return week;
}
function copyPlanWeek(from, to) {
  const source = weekPlanOf(S.plans, from);
  if (isEmptyWeek(source)) { toast(`A másolandó hét (${weekLabel(from)}) üres.`); return false; }
  if (!isEmptyWeek(weekPlanOf(S.plans, to)) && !confirm(`A(z) ${weekLabel(to)} hét terve felülíródik. Mehet?`)) return false;
  const ok = new Set(all().filter((r) => !why(r).length).map((r) => r.id));
  const copy = copyWeek(source, (id) => ok.has(id));
  const dropped = source.flatMap((day) => Object.values(day)).filter(Boolean).length - copy.flatMap((day) => Object.values(day)).filter(Boolean).length;
  S.plans[to] = copy;
  gotoWeek('planWeek', to);
  toast(`A terv átmásolva ide: ${weekLabel(to)}.${dropped ? ` ${dropped} étel kimaradt, mert nem fér bele a profilodba.` : ''}`);
}
function shownPlanText() {
  const monday = viewMonday();
  return planText(weekPlanOf(S.plans, monday), byId(), `Heti terv · ${weekLabel(monday)}`);
}
const logAdd = (key, e) => { (S.log[key] ||= []).push(e); if (S.log[key].length > 200) S.log[key].shift(); };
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
    <div class="dlg-b"><p><b>${esc(r.name)}</b></p><form class="addplan" data-form="addplan" data-id="${esc(r.id)}"><label class="field"><span>Hét</span><select name="w">${[0, 1, 2, 3, 4].map((n) => { const w = shiftDay(thisMonday(), 7 * n); return `<option value="${w}">${n === 0 ? 'Ez a hét' : n === 1 ? 'Jövő hét' : `${n} hét múlva`} (${weekLabel(w)})</option>`; }).join('')}</select></label><div class="grid2"><label class="field"><span>Nap</span><select name="d">${DAYS.map((d, i) => `<option value="${i}"${i === weekdayOf(today()) ? ' selected' : ''}>${d}</option>`).join('')}</select></label>
    <label class="field"><span>Étkezés</span><select name="s">${r.meals.map((s) => `<option value="${s}">${SLOT_NAMES[s]}</option>`).join('')}</select></label></div><button class="btn btn-primary btn-lg">Hozzáadás a heti tervhez</button></form></div>`;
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
  else if (el.id === 'bar-sort') { ui.barSort = el.value; ui.barLimit = BAR_PAGE; }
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

// A toggle esemény nem buborékol, ezért elfogó fázisban figyeljük: a nyitott szakasz az újrarajzolás után is nyitva marad.
document.addEventListener('toggle', (e) => { const key = e.target.dataset?.barFold; if (key && e.target.isConnected) ui.barOpen[key] = e.target.open; }, true);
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
  if (e.target.id === 'bar-query') { ui.barQuery = e.target.value; ui.barLimit = BAR_PAGE; deferRender(); }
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
    const country = f.dataset.country, ids = COURSES.map(({ id }) => fd.get(id));
    const eligible = new Set(eligibleMenuRecipes(country, [...(S.countryMenus[country] || []), ...(ui.menuDraft?.ids || [])]).map((recipe) => recipe.id));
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
  if (kind === 'addplan') {
    const w = String(fd.get('w')), di = +fd.get('d'), s = fd.get('s');
    if (!isWeekKey(w)) return;
    editWeek(S.plans, w)[di][s] = f.dataset.id;
    if ($('#dlg').open) $('#dlg').close();
    toast(`Bekerült a tervbe: ${DAYS[di]} (${shortDate(shiftDay(w, di))}), ${SLOT_NAMES[s]}.`);
  }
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
  return sanitize(raw, new Set(INGS.map((ingredient) => ingredient.id)), new Set(RECIPES.map((recipe) => recipe.id)), knownDrinkIds(), countryRecipes);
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
    // Régi verziótól származó mentésben csak a `plan` van: az az aktuális hétre kerül.
    const incoming = readState({ ...snapshot, plans: snapshot.planFrom ? snapshot.plans : { [thisMonday()]: snapshot.plan } });
    const { people, pantry, pantryDetails, checked } = incoming;
    const { redirects, plans: localPlans, ...recipes } = combineHouseholdRecipes(S, incoming.custom);
    const plans = mergeHouseholdPlans(localPlans, incoming.plans, snapshot.planFrom, today());
    const next = readState({ ...S, ...recipes, people, plans, pantry, pantryDetails, checked });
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

// A kiszervezett nézetek által használt app-szintű nevek (lusta olvasás: a getter híváskor értékelődik).
for (const [k, get] of Object.entries({
  BAR_SORTS: () => BAR_SORTS,
  COLLECTIONS: () => COLLECTIONS,
  FEATURED_RECIPES: () => FEATURED_RECIPES,
  ING: () => ING,
  TASTINGS: () => TASTINGS,
  all: () => all,
  banner: () => banner,
  barMatches: () => barMatches,
  byId: () => byId,
  card: () => card,
  catName: () => catName,
  catalogUrl: () => catalogUrl,
  cost: () => cost,
  costPanel: () => costPanel,
  cuisineOptions: () => cuisineOptions,
  dayCard: () => dayCard,
  drinkById: () => drinkById,
  drinkCard: () => drinkCard,
  drinkImg: () => drinkImg,
  drinkPhotos: () => drinkPhotos,
  eligibleMenuRecipes: () => eligibleMenuRecipes,
  em: () => em,
  favoriteButton: () => favoriteButton,
  favoriteFilter: () => favoriteFilter,
  featuredOrder: () => featuredOrder,
  ft: () => ft,
  getGuestMenu: () => getGuestMenu,
  guestIngredients: () => guestIngredients,
  guestMenuCard: () => guestMenuCard,
  guestShopping: () => guestShopping,
  guestUrl: () => guestUrl,
  licenseLink: () => licenseLink,
  listFor: () => listFor,
  logShortcuts: () => logShortcuts,
  mac: () => mac,
  main: () => main,
  menuUrl: () => menuUrl,
  monthView: () => monthView,
  nPortions: () => nPortions,
  okRecipes: () => okRecipes,
  listed: () => listed,
  pickable: () => pickable,
  pairingTiles: () => pairingTiles,
  pantry: () => pantry,
  pendingPhotos: () => pendingPhotos,
  recipeMatches: () => recipeMatches,
  recipeUrl: () => recipeUrl,
  relatedRecipes: () => relatedRecipes,
  scale: () => scale,
  searchText: () => searchText,
  slot: () => slot,
  slotName: () => slotName,
  stepMinutes: () => stepMinutes,
  studioList: () => studioList,
  studioThemes: () => studioThemes,
  substitutes: () => substitutes,
  targets: () => targets,
  thumb: () => thumb,
  today: () => today,
  ui: () => ui,
  weekPlan: () => weekPlan,
  why: () => why
})) if (!(k in ctx)) Object.defineProperty(ctx, k, { get, enumerable: true });

// ---------- Indulás ----------
const get = async (f) => { const r = await fetch(f); if (!r.ok) throw new Error(f); return r.json(); };
const opt = (f) => get(f).then((x) => (Array.isArray(x) ? x : [])).catch(() => []);
const isHome = () => !location.hash.replace(/^#\/?/, '').split(/[/?]/)[0];
// Az italkatalógus a kezdőlaphoz nem kell: ott csak az első rajzolás és a hero fotó után töltjük le.
let drinksPromise, drinksReady = false;
function loadDrinks() {
  drinksPromise ||= Promise.all([opt('data/drinks.json'), opt('data/drinks-extra.json')]).then(([drinks, drinksExtra]) => {
    const catalogue = [...drinksExtra, ...drinks];
    DRINKS = [...FIRST_DRINKS.map((id) => catalogue.find((drink) => drink.id === id)).filter(Boolean), ...catalogue.filter((drink) => !FIRST_DRINKS.includes(drink.id))];
    drinksReady = true;
  });
  return drinksPromise;
}
// Amíg a katalógus nincs meg, a kedvenc italokat nem szabad kiszűrni a mentett állapotból.
const knownDrinkIds = () => (drinksReady ? new Set(DRINKS.map((d) => d.id)) : { has: () => true });

async function start() {
  try {
    const [ings, base, extra, photos, backend, hidden] = await Promise.all([
      get('data/ingredients.json'), get('data/recipes.json'), opt('data/recipes-extra.json'),
      loadDrinkPhotos().catch(() => new Map()), get('data/backend.json').catch(() => null),
      opt('data/hidden-recipes.json'), isHome() ? null : loadDrinks(),
    ]);
    configureCloud(backend?.origin); cloudOrigin = backend?.origin || null;
    get('data/seasons.json').then((x) => setSeasonData(x?.seasons)).catch(() => {});
    INGS = ings; RECIPES = [...base, ...extra.filter((r) => !base.some((b) => b.id === r.id))];
    HIDDEN = new Set(hidden); CATALOG = listedRecipes(RECIPES, HIDDEN);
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
  S = load(new Set(INGS.map((i) => i.id)), new Set(RECIPES.map((r) => r.id)), knownDrinkIds(), countryRecipes);
  restoreTimers();
  scheduleCookTimer();
  if (loadStatus.corrupt) toast('A mentett adat sérült volt, ezért új állapottal indultunk. Az eredeti másolatot megőriztük a böngészőben.');
  else if (loadStatus.newer) toast('Az adat újabb verzióval készült. Másolatot mentettünk; a mentés egyes részei nem biztos, hogy megjelennek.');
  // Másik lapon történt mentés: az új állapotot betöltjük, hogy a régi lap ne írja felül.
  // Éjfél utáni visszatéréskor a „ma” és az aktuális hét frissül.
  let shownDay = today();
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible' || shownDay === today()) return;
    shownDay = today(); ui.planDay = null; render({ keepPosition: true });
  });
  addEventListener('storage', (e) => {
    if (e.key !== STORAGE_KEY || e.storageArea !== localStorage) return;
    S = load(new Set(INGS.map((i) => i.id)), new Set(RECIPES.map((r) => r.id)), knownDrinkIds(), countryRecipes);
    render();
  });
  $('#nav').hidden = false;
  addEventListener('hashchange', () => (drinksReady || isHome() ? render() : loadDrinks().then(() => render())));
  systemDark.addEventListener('change', applyTheme);
  render();
  const hero = $('.hero-media img');
  if (hero && !hero.complete) {
    hero.addEventListener('load', loadDrinks, { once: true });
    hero.addEventListener('error', loadDrinks, { once: true });
  } else loadDrinks();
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
