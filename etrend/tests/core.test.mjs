import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { macrosOf, energySplit, targetsFor, fmtAmount, energyNeed, costOf, ACTIVITY, GOALS } from '../js/core/nutrition.js';
import { violations, allowed, pantryMatch, emptyProfile, ALLERGENS, DIETS, CONDITIONS } from '../js/core/filters.js';
import { autoPlan, fitnessMeal, emptyPlan, dayMacros, portions, SLOTS } from '../js/core/plan.js';
import { shoppingList, splitList, sources, listText, costSummary, CATS } from '../js/core/shopping.js';

const dir = new URL('../', import.meta.url);
const load = (f) => JSON.parse(readFileSync(new URL(f, dir), 'utf8'));
const ingredients = load('data/ingredients.json');
const recipes = [...load('data/recipes.json'), ...load('data/recipes-extra.json')];
const drinks = [...load('data/drinks.json'), ...load('data/drinks-extra.json')];
const ing = Object.fromEntries(ingredients.map((i) => [i.id, i]));
const byId = Object.fromEntries(recipes.map((r) => [r.id, r]));
const normalizedName = ({ name }) => name.normalize('NFD').replace(/\p{M}/gu, '').trim().toLocaleLowerCase('hu');
const uniqueAmounts = (catalog) => new Set(catalog.map(({ items }) => JSON.stringify([...items].sort()))).size;

test('a bővített katalógus eléri a céldarabszámokat és nincsenek egyező összetevőlisták', () => {
  assert.ok(recipes.length >= 1000);
  assert.ok(drinks.length >= 600);
  assert.equal(uniqueAmounts(recipes), recipes.length);
  assert.equal(new Set(recipes.map(({ items }) => items.map(([id]) => id).sort().join(','))).size, recipes.length);
  assert.equal(uniqueAmounts(drinks), drinks.length);
  assert.ok(recipes.filter(({ img }) => img).length >= 156) // 165 − 9: SPH-0036, a más ételt mutató fotók eltávolítva;
  assert.ok(ingredients.length >= 1000);
});


test('adatok: minden recept létező alapanyagokra hivatkozik, a mezők teljesek', () => {
  assert.equal(new Set(ingredients.map((i) => i.id)).size, ingredients.length);
  assert.equal(new Set(recipes.map((r) => r.id)).size, recipes.length);
  assert.equal(new Set(recipes.map(normalizedName)).size, recipes.length);
  for (const i of ingredients) {
    assert.ok(CATS[i.cat], i.id);
    for (const a of i.allergens) assert.ok(ALLERGENS[a], `${i.id}: ${a}`);
    assert.ok(i.pack.g > 0 && i.pack.label && i.pack.ft >= 100 && i.emoji, i.id);
    // a megadott kalória nem térhet el nagyon a makrókból számolttól (elírás elleni védelem)
    const calc = i.p * 4 + i.c * 4 + i.f * 9 + i.fiber * 2;
    if (i.kcal > 40) assert.ok(Math.abs(calc - i.kcal) / i.kcal < 0.2, `${i.id}: ${i.kcal} kcal, számolt ${Math.round(calc)}`);
  }
  for (const r of recipes) {
    assert.ok(r.items.length >= 2 && r.steps.length >= 2 && r.time > 0, r.id);
    assert.ok(r.meals.every((m) => SLOTS.includes(m)), r.id);
    for (const [id, g] of r.items) assert.ok(ing[id] && g > 0, `${r.id}: ${id}`);
  }
});

test('adatok: a kép és a videó mezői érvényesek, a képfájl létezik', () => {
  for (const r of recipes) {
    if (r.img) {
      assert.ok(existsSync(new URL('assets/img/' + r.img.file, dir)), r.id);
      assert.ok(r.img.license && r.img.author && r.img.source.startsWith('https://commons.wikimedia.org/'), r.id);
    }
    if (r.video) assert.match(r.video.url, /^https:\/\/www\.youtube\.com\/(watch\?v=[\w-]{11}|results\?search_query=)/, r.id);
  }
});

test('a meglévő fitness-gyűjtemény megőrzi a tápanyaghatárokat', () => {
  for (const r of load('data/recipes.json')) {
    const m = macrosOf(r.items, ing);
    assert.ok(m.c <= 45, `${r.id}: ${m.c} g szénhidrát`);
    if (!r.meals.includes('snack')) assert.ok(m.p >= 17, `${r.id}: ${m.p} g fehérje`);
  }
});

test('makrószámítás és energiamegoszlás', () => {
  const m = macrosOf([['csirkemell', 200], ['olivaolaj', 10]], ing);
  assert.equal(Math.round(m.p), 46);
  assert.equal(Math.round(m.kcal), 308);
  const s = energySplit({ p: 25, c: 25, f: 0 });
  assert.equal(s.p, 50);
  assert.throws(() => macrosOf([['nincs-ilyen', 10]], ing));
  assert.deepEqual(targetsFor({ weight: 80, kcal: 2000 }), { kcal: 2000, p: 160, c: 100, f: 107 });
  assert.equal(fmtAmount(110, ing.tojas), '2 db (110 g)');
  assert.equal(fmtAmount(1500), '1,50 kg');
});

test('kizárások: allergén, étrend, állapot, saját tiltás', () => {
  const p = emptyProfile();
  assert.equal(violations(byId['spenotos-omlett'], p, ing).length, 0);
  assert.ok(violations(byId['spenotos-omlett'], { ...p, allergens: ['tojas'] }, ing).length);
  assert.ok(violations(byId['csirke-brokkoli'], { ...p, diets: ['vegetarianus'] }, ing).length);
  assert.equal(violations(byId['tofu-wok'], { ...p, diets: ['vegan'] }, ing).length, 0);
  assert.ok(violations(byId['lencse-dhal'], { ...p, conditions: ['cukor'] }, ing).length);
  assert.ok(violations(byId['csirkemaj'], { ...p, conditions: ['koszveny'] }, ing).length);
  assert.ok(violations(byId['csirke-brokkoli'], { ...p, banned: ['brokkoli'] }, ing).length);
  for (const d of Object.keys(DIETS)) assert.ok(allowed(recipes, { ...p, diets: [d] }, ing).length >= 3, d);
  for (const c of Object.keys(CONDITIONS)) assert.ok(allowed(recipes, { ...p, conditions: [c] }, ing).length >= 10, c);
  for (const r of allowed(recipes, { ...p, allergens: ['tej'] }, ing)) for (const [id] of r.items) assert.ok(!ing[id].allergens.includes('tej'));
});

test('kamra: az alapkészlet nem számít hiánynak', () => {
  const m = pantryMatch(byId['csirke-brokkoli'], new Set(['csirkemell', 'brokkoli', 'fokhagyma']), ing);
  assert.deepEqual(m.missing, ['citromle']);
  assert.equal(m.have.length, 3);
});

test('automatikus heti terv: kitölt, tiszteli a kizárásokat és a meglévő választást, ismételhető', () => {
  const targets = { kcal: 1600, p: 128, c: 80, f: 85 }; // egy alapadagra vetített cél
  const ok = allowed(recipes, { ...emptyProfile(), allergens: ['hal'] }, ing);
  const start = emptyPlan();
  start[0].ebed = 'tofu-wok';
  const plan = autoPlan({ recipes: ok, ing, targets, plan: start, seed: 7 });
  assert.equal(plan[0].ebed, 'tofu-wok');
  const okIds = new Set(ok.map((r) => r.id));
  for (const d of plan) {
    for (const s of SLOTS) { assert.ok(d[s], 'üres hely'); assert.ok(okIds.has(d[s])); assert.ok(byId[d[s]].meals.includes(s) || d[s] === 'tofu-wok'); }
    assert.equal(new Set(SLOTS.map((s) => d[s])).size, 4);
    const m = dayMacros(d, byId, ing);
    assert.ok(m.p >= 100 && m.c <= 100 && Math.abs(m.kcal - 1600) < 350, JSON.stringify(m));
  }
  assert.deepEqual(autoPlan({ recipes: ok, ing, targets, plan: start, seed: 7 }), plan);
  assert.deepEqual(autoPlan({ recipes: [], ing, targets, seed: 1 }), emptyPlan());
});

test('bevásárlólista: összesít, főre skáláz, kiszerelésre kerekít, levonja a kamrát', () => {
  const plan = emptyPlan();
  plan[0].ebed = 'csirke-brokkoli';
  plan[1].vacsora = 'csirke-brokkoli';
  plan[2].ebed = 'caprese-csirke';
  const n = portions([{ share: 1 }, { share: 1 }, { share: 0.5 }]);
  assert.equal(n, 2.5);
  const list = shoppingList(plan, byId, ing, n, new Set(['brokkoli']));
  const cs = list.find((i) => i.id === 'csirkemell');
  assert.equal(cs.grams, (180 + 180 + 170) * 2.5);
  assert.equal(cs.packs, 3);
  assert.equal(cs.uses.length, 2);
  const { buy, check, home } = splitList(list);
  assert.ok(home.some((i) => i.id === 'brokkoli') && !buy.some((i) => i.id === 'brokkoli'));
  assert.ok(check.some((i) => i.id === 'olivaolaj'));
  assert.match(listText(list), /Csirkemellfilé: 1325 g \(3 × 500 g tálca\)/);
  assert.equal(shoppingList(emptyPlan(), byId, ing, 2).length, 0);
});

test('a bevásárlólista a megadott mennyiséget levonja, a dátummal jelzett készletet nem vonja le', () => {
  const plan = emptyPlan();
  plan[0].ebed = 'csirke-brokkoli';
  const pantry = new Set(['csirkemell', 'brokkoli']);
  const stock = {
    csirkemell: { grams: 25, expiry: '2026-12-10' },
    brokkoli: { grams: 300, expiry: '2026-12-09' },
  };
  const { buy } = splitList(shoppingList(plan, byId, ing, 1, pantry, stock, '2026-12-09'));
  const meat = buy.find((item) => item.id === 'csirkemell');
  const vegetables = buy.find((item) => item.id === 'brokkoli');
  assert.equal(meat.grams, meat.requiredGrams - 25);
  assert.equal(vegetables.grams, vegetables.requiredGrams);
  assert.equal(vegetables.flagged, true);
});

test('beszerzés: minden alapanyaghoz van online és bolti lehetőség', () => {
  for (const i of ingredients) {
    const s = sources(i);
    assert.ok(s.online.length && s.offline.length, i.id);
    for (const o of s.online) assert.ok(o.url.startsWith('https://') && !/[ ()]/.test(o.url), o.url);
  }
});

test('makrókalkulátor: Mifflin–St Jeor, aktivitás és cél', () => {
  const m = energyNeed({ sex: 'ferfi', age: 35, height: 180, weight: 80, activity: 'kozepes', goal: 'szinten' });
  assert.equal(m.bmr, 1755);
  assert.equal(m.tdee, 2720);
  assert.equal(m.kcal, 2700);
  const w = energyNeed({ sex: 'no', age: 35, height: 165, weight: 65, activity: 'ulo', goal: 'fogyas' });
  assert.equal(w.bmr, 1345);
  assert.equal(w.kcal, 1300);
  assert.ok(Object.keys(ACTIVITY).length === 4 && Object.keys(GOALS).length === 3);
});

test('árak: receptár és kosárérték', () => {
  assert.equal(Math.round(costOf([['csirkemell', 250], ['tojas', 55]], ing)), 840);
  for (const r of recipes) { const ft = costOf(r.items, ing); assert.ok(ft > 150 && ft < 4500, `${r.id}: ${Math.round(ft)} Ft`); }
  const plan = emptyPlan();
  plan[0].ebed = 'csirke-brokkoli';
  plan[1].ebed = 'csirke-brokkoli';
  const list = shoppingList(plan, byId, ing, 2, new Set(['brokkoli']));
  const c = costSummary(list, 2, 2);
  const cs = list.find((i) => i.id === 'csirkemell');
  assert.equal(cs.ft, 2 * 1500);
  assert.ok(c.basket >= cs.ft && c.staples > 0);
  assert.ok(Math.abs(c.used - 4 * costOf(byId['csirke-brokkoli'].items, ing)) < 1e-6);
  assert.ok(Math.abs(c.perServing - costOf(byId['csirke-brokkoli'].items, ing)) < 1e-6);
  assert.match(listText(list), /Becsült kosárérték: kb\. \d+ Ft/);
  assert.deepEqual(costSummary([], 0, 2), { basket: 0, staples: 0, used: 0, perServing: 0, perPortionWeek: 0 });
});

test('konyhák: minden recepthez létező konyha tartozik, az italajánló mindig ad alkoholmentes javaslatot', async () => {
  const { CUISINES, cuisineList } = await import('../js/core/cuisines.js');
  const { drinkFor } = await import('../js/core/drinks.js');
  for (const r of recipes) {
    assert.ok(CUISINES[r.cuisine], `${r.id}: ${r.cuisine}`);
    const d = drinkFor(r, ing);
    assert.ok(d.na && d.note, r.id);
    if (r.meals.every((m) => m === 'reggeli' || m === 'snack')) assert.equal(d.alc, null, r.id);
  }
  const list = cuisineList(recipes);
  assert.ok(list.length >= 20);
  assert.equal(list.reduce((n, c) => n + c.count, 0), recipes.length);
  assert.ok(list[0].count >= list.at(-1).count);
});

test('napló: bejegyzések tápértéke, napi összeg, utolsó napok, sorozat', async () => {
  const { dayKey, shiftDay, weekdayOf, entryMacros, dayTotal, lastDays, streak, slotByHour } = await import('../js/core/log.js');
  assert.equal(dayKey(new Date(2026, 11, 7)), '2026-12-07');
  assert.equal(shiftDay('2026-12-31', 1), '2027-01-01');
  assert.equal(shiftDay('2026-03-01', -1), '2026-02-28');
  assert.equal(weekdayOf('2026-12-07'), 0);
  const one = macrosOf(byId['csirke-brokkoli'].items, ing);
  assert.equal(Math.round(entryMacros({ t: 'r', id: 'csirke-brokkoli', n: 1.5 }, byId, ing).kcal), Math.round(one.kcal * 1.5));
  assert.equal(Math.round(entryMacros({ t: 'i', id: 'csirkemell', g: 200 }, byId, ing).p), 46);
  assert.equal(entryMacros({ t: 'r', id: 'torolt', n: 1 }, byId, ing).kcal, 0);
  const log = { '2026-12-07': [{ t: 'q', name: 'x', kcal: 500, p: 30, c: 20, f: 10 }, { t: 'i', id: 'csirkemell', g: 100 }], '2026-12-06': [{ t: 'q', name: 'y', kcal: 100, p: 0, c: 0, f: 0 }] };
  assert.equal(dayTotal(log['2026-12-07'], byId, ing).kcal, 610);
  const days = lastDays(log, '2026-12-07', 7, byId, ing);
  assert.equal(days.length, 7);
  assert.deepEqual(days.slice(-2).map((d) => d.kcal), [100, 610]);
  assert.equal(streak(log, '2026-12-07'), 2);
  assert.equal(streak(log, '2026-12-08'), 0);
  assert.equal(slotByHour(8), 'reggeli');
  assert.equal(slotByHour(19), 'vacsora');
});

test('italok és buli: az adatok teljesek, a szűrés és a bulikalkulátor működik', async () => {
  const { filterDrinks, partyPlan, DRINK_KINDS } = await import('../js/core/party.js');
  assert.equal(new Set(drinks.map((d) => d.id)).size, drinks.length);
  assert.equal(new Set(drinks.map(normalizedName)).size, drinks.length);
  for (const d of drinks) {
    assert.ok(d.name && d.base && d.vibe && d.items.length >= 2 && d.steps.length >= 2, d.id);
    assert.ok(['koktel', 'mentes'].includes(d.kind) && d.strength >= 0 && d.strength <= 3, d.id);
    assert.equal(d.kind === 'mentes', d.strength === 0, d.id);
    assert.ok(d.kcal >= 0 && d.kcal <= 400 && d.c >= 0 && d.light.tip && d.light.kcal <= d.kcal && d.light.c <= d.c, d.id);
    if (d.img) {
      assert.ok(existsSync(new URL('assets/img/' + d.img.file, dir)), d.id);
      assert.ok(d.img.license && d.img.author && d.img.source.startsWith('https://commons.wikimedia.org/'), d.id);
    }
  }
  assert.ok(filterDrinks(drinks, 'mentes').every((d) => d.strength === 0));
  assert.ok(filterDrinks(drinks, 'light').length >= 5);
  assert.equal(filterDrinks(drinks, '').length, drinks.length);
  assert.deepEqual(filterDrinks(drinks, 'mentes', 'grepfrut rozmaring szoda').map((drink) => drink.id), ['rozmaringos-grepfrut-szoda']);
  assert.deepEqual(filterDrinks(drinks, 'koktel', 'grepfrut rozmaring szoda'), []);
  assert.ok('light' in DRINK_KINDS);
  const p = partyPlan(6, 4);
  assert.equal(p.drinks, 30);
  assert.equal(p.bottles, 3);
  const mixed = partyPlan(6, 4, .25);
  assert.equal(mixed.cocktails + mixed.alcoholFree, p.drinks);
  assert.equal(mixed.bottles, 1);
  assert.equal(partyPlan(6, 4, 0).alcoholFree, p.drinks);
  assert.equal(partyPlan(6, 4, 0).bottles, 0);
  assert.ok(partyPlan(12, 4).drinks > p.drinks && partyPlan(6, 6).bites > partyPlan(6, 2).bites);
  for (const r of recipes) for (const t of r.tags || []) assert.ok(['desszert', 'buli'].includes(t), `${r.id}: ${t}`);
  assert.ok(recipes.filter((r) => r.tags?.includes('desszert')).length >= 6);
  assert.ok(recipes.filter((r) => r.tags?.includes('buli')).length >= 6);
});

test('kedvencek: régi mentés beolvasása és a meglévő receptek, italok megőrzése', async () => {
  const { sanitize } = await import('../js/ui/store.js');
  const ids = [new Set(ingredients.map(({ id }) => id)), new Set(recipes.map(({ id }) => id)), new Set(drinks.map(({ id }) => id))];
  const old = sanitize({ v: 1, kcal: 2150 }, ...ids);
  assert.equal(old.kcal, 2150);
  assert.deepEqual(old.favoriteRecipes, []);
  assert.deepEqual(old.favoriteDrinks, []);
  const current = sanitize({ v: 1, favoriteRecipes: ['csirke-brokkoli', 'csirke-brokkoli', 'torolt'], favoriteDrinks: ['mojito', 2, 'torolt'] }, ...ids);
  assert.deepEqual(current.favoriteRecipes, ['csirke-brokkoli']);
  assert.deepEqual(current.favoriteDrinks, ['mojito']);
});

test('országmenük: három különböző fogás, desszerttel, ha van', async () => {
  const { suggestCountryMenu, validCountryMenu } = await import('../js/core/menus.js');
  const menu = suggestCountryMenu([
    { id: 'csirke', meals: ['ebed'], name: 'Sült csirke' },
    { id: 'salata', meals: ['ebed'], name: 'Zöldsaláta' },
    { id: 'torta', meals: ['snack'], tags: ['desszert'], name: 'Torta' },
  ]);
  assert.deepEqual(menu, ['salata', 'csirke', 'torta']);
  assert.ok(validCountryMenu(menu, new Set(menu)));
  assert.equal(validCountryMenu(['salata', 'csirke', 'salata'], new Set(menu)), false);
});

test('a vendégmenü-link megőrzi a címet és a létszámot, hibás fogásokat elutasít', async () => {
  const { readGuestMenu, writeGuestMenu } = await import('../js/core/menus.js');
  const ids = ['kapros-leves', 'sult-csirke', 'malna-krem'];
  const eligible = new Set(ids);
  const menu = { ids, guests: 8, title: 'Vacsora & kert' };
  assert.deepEqual(readGuestMenu(new URLSearchParams(writeGuestMenu(menu)), eligible), menu);
  for (const invalid of [{ ...menu, guests: 0 }, { ...menu, guests: 41 }, { ...menu, ids: [ids[0], ids[0], ids[2]] }, { ...menu, ids: [...ids.slice(0, 2), 'masik-konyha'] }]) {
    assert.equal(readGuestMenu(new URLSearchParams(writeGuestMenu(invalid)), eligible), null);
  }
});

test('megjelenés, országmenü és Tányérpiszkozat visszatöltése', async () => {
  const { sanitize } = await import('../js/ui/store.js');
  const result = sanitize({
    v: 1, theme: 'dark', countryMenus: { olasz: ['a', 'b', 'c'], magyar: ['a', 'b', 'c'] },
    plateDraft: { name: 'Vacsora', items: [['csirkemell', 120], ['csirkemell', 30], ['torolt', 100]], meals: ['snack', 'torolt'] },
  }, new Set(['csirkemell']), new Set(), new Set(), new Map([['olasz', new Set(['a', 'b', 'c'])], ['magyar', new Set(['x'])]]));
  assert.equal(result.theme, 'dark');
  assert.deepEqual(result.countryMenus, { olasz: ['a', 'b', 'c'] });
  assert.deepEqual(result.plateDraft, { name: 'Vacsora', meals: ['snack'], items: [['csirkemell', 150]] });
});

test('mai ajánlat: szezon, kamra és kedvencek szerint válogat', async () => {
  const { dailyOffers } = await import('../js/core/offers.js');
  const sample = [
    { id: 'hideg-tal', meals: ['vacsora'], items: [['uborka', 100], ['csirkemell', 150]] },
    { id: 'meleg-tal', meals: ['ebed'], items: [['kaposzta', 140], ['csirkemell', 150]] },
    { id: 'kedvenc-leves', meals: ['ebed'], items: [['sargarepa', 140], ['csirkemell', 150]] },
  ];
  const options = { pantry: new Set(['uborka', 'kaposzta', 'csirkemell']), ingredients: ing, favorites: ['kedvenc-leves'] };
  assert.deepEqual(dailyOffers(sample, { ...options, date: '2026-12-07' }).map((o) => o.recipe.id), ['meleg-tal', 'kedvenc-leves']);
  assert.equal(dailyOffers(sample, { ...options, date: '2026-07-07' })[0].recipe.id, 'hideg-tal');
  options.pantry.add('sargarepa');
  assert.equal(dailyOffers(sample, { ...options, date: '2026-12-07' })[0].recipe.id, 'kedvenc-leves');
});

test('étel–ital párosítás: a Bár létező italaira mutat', async () => {
  const { catalogPairings } = await import('../js/core/drinks.js');
  const fish = byId['gambas-al-ajillo'] || recipes.find((r) => r.items.some(([id]) => id === 'garnela') && r.meals.includes('ebed'));
  assert.deepEqual(catalogPairings(fish, ing, drinks).map((drink) => drink.kind), ['mentes', 'koktel']);
  assert.deepEqual(catalogPairings({ ...fish, meals: ['reggeli'] }, ing, drinks).map((drink) => drink.kind), ['mentes']);
  assert.deepEqual(catalogPairings(fish, ing, []), []);
});

test('a fitness-tervező az étkezéshez alkalmazza a küszöböket', () => {
  assert.ok(fitnessMeal({ p: 17, c: 45 }, 'ebed'));
  assert.ok(!fitnessMeal({ p: 16.9, c: 45 }, 'ebed'));
  assert.ok(fitnessMeal({ p: 3, c: 12 }, 'snack'));
  assert.ok(!fitnessMeal({ p: 25, c: 46 }, 'snack'));
  const r = { id: 'tojas-falat', items: [['tojas', 30]], meals: ['ebed', 'snack'] };
  const plan = autoPlan({ recipes: [r], ing, targets: { p: 100, c: 100, kcal: 2000 } });
  assert.ok(plan.every((day) => day.ebed === null && day.snack === r.id));
});

test('minden alapanyaghoz van leírás, felhasználás és tárolási tipp, és nincs árva bejegyzés', async () => {
  const { readFileSync } = await import('node:fs');
  const ings = JSON.parse(readFileSync(new URL('../data/ingredients.json', import.meta.url), 'utf8'));
  const notes = JSON.parse(readFileSync(new URL('../data/ingredient-notes.json', import.meta.url), 'utf8'));
  const ids = new Set(ings.map((i) => i.id));
  for (const i of ings) {
    const n = notes[i.id];
    assert.ok(n && n.l && n.h && n.t && n.z && Array.isArray(n.m) && n.m.length >= 2, `hiányzó leírás: ${i.id}`);
  }
  for (const id of Object.keys(notes)) assert.ok(ids.has(id), `árva bejegyzés: ${id}`);
});
