// Böngészős végigjárás a SPARHELT felülethez: minden nézet betölt (konzolhiba, külső kérés, 404 és vízszintes görgetés nélkül),
// a fő folyamatok működnek, és az állapot újratöltés után megmarad.
// Futtatás: node etrend/tests/browser.cjs  (a repó gyökerében, telepített Playwrighttal; előtte: python3 etrend/build.py)
const http = require('http');
const fs = require('fs');
const path = require('path');
const assert = require('assert/strict');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.woff2': 'font/woff2' };

const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
});

const recipes = [...require('../data/recipes.json'), ...require('../data/recipes-extra.json')];
const ingredients = Object.fromEntries(require('../data/ingredients.json').map((i) => [i.id, i]));
const RECIPE = recipes.find((r) => r.id === 'bableves' && r.steps.length > 2) || recipes.find((r) => r.steps.length > 2 && r.meals.includes('ebed'));

// Minden útvonal, amelyet a navigáció (nav.js AREAS) vagy a ROUTES térkép ismer.
const ROUTES = ['#/', '#/receptek', '#/receptek/olasz', '#/recept/' + RECIPE.id, '#/menuk', '#/vendegmenu', '#/szezon', '#/magazin',
  '#/terv', '#/elemzes', '#/lista', '#/naplo', '#/naplo/ma', '#/mealprep', '#/budgetchef', '#/shoppingoptimizer',
  '#/konyha', '#/kamra', '#/idozitok', '#/tanyer', '#/leftover', '#/ai', '#/online', '#/remix',
  '#/elmeny', '#/datenight', '#/bbq', '#/breakfast', '#/street', '#/dessert', '#/family', '#/gasztro', '#/foodmatch', '#/etterem',
  '#/bar', '#/homebar', '#/coffee', '#/akademia', '#/academy', '#/sauces', '#/pro', '#/kozosseg', '#/szakacskonyvek', '#/profil', '#/premium', '#/adatkezeles', '#/impresszum'];

const TABS = [['ma', '#/'], ['felfedez', '#/receptek'], ['terv', '#/terv'], ['konyha', '#/konyha']];

(async () => {
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  const errors = [];

  // Egy új oldal figyelőkkel; a böngészői confirm() dialógusokat elfogadja.
  async function newPage(vp, { storage } = {}) {
    const ctx = await browser.newContext({ viewport: vp, serviceWorkers: 'block' });
    if (storage) await ctx.addInitScript(([k, v]) => { if (!sessionStorage.getItem('seeded')) { localStorage.setItem(k, v); sessionStorage.setItem('seeded', '1'); } }, ['etrend.v1', JSON.stringify(storage)]);
    const page = await ctx.newPage();
    page.on('console', (m) => m.type() === 'error' && errors.push(`${vp.width}: ${m.text()}`));
    page.on('pageerror', (e) => errors.push(`${vp.width}: ${e.message}`));
    page.on('request', (r) => { if (!r.url().startsWith(base) && !r.url().startsWith('data:') && !r.url().startsWith('blob:')) errors.push(`külső kérés: ${r.url()}`); });
    page.on('response', (r) => r.status() >= 400 && errors.push(`${r.status()} ${r.url()}`));
    page.on('dialog', (d) => d.accept());
    return page;
  }
  const state = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('etrend.v1') || '{}'));
  const go = async (page, hash) => { await page.goto(base + hash); await page.locator('#main h1, #main h2').first().waitFor(); };
  const toast = (page) => page.locator('#toast');

  for (const vp of [{ width: 1280, height: 900 }, { width: 390, height: 800 }]) {
    const wide = vp.width >= 1000, W = vp.width;
    const page = await newPage(vp);
    // A túlcsordulás gyűjtött hiba (nem szakítja meg a bejárást), hogy egy futásban minden érintett nézet kiderüljön.
    const noOverflow = async (name) => { if (!(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1))) errors.push(`vízszintes görgetés: ${name} @${W}`); };

    // ---------- Kezdőlap és navigáció ----------
    await go(page, '');
    await page.locator('#hero-title').waitFor();
    assert.match(await page.title(), /SPARHELT/);
    await noOverflow('#/');
    if (wide) {
      assert.ok(await page.locator('#side').isVisible(), 'asztali nézeten az oldalsáv látszik');
      assert.ok(!(await page.locator('#nav').isVisible()), 'asztali nézeten nincs alsó sáv');
      assert.equal(await page.locator('#side .side-link').count(), 11);
      assert.equal(await page.locator('#side .side-link[aria-current=page]').getAttribute('data-area'), 'ma');
      await page.locator('#side .side-link[data-area=terv]').click();
      await page.waitForURL(/#\/terv$/);
      await page.locator('#side .side-link[data-area=terv][aria-current=page]').waitFor();
      assert.ok(await page.locator('#side .side-sub a[href="#/lista"]').isVisible(), 'a kiválasztott terület almenüje látszik');
      await page.locator('#side .side-sub a[href="#/lista"]').click();
      await page.waitForURL(/#\/lista$/);
      await page.locator('#side .side-link[data-area=ai]').click();
      await page.waitForURL(/#\/ai$/);
    } else {
      assert.ok(await page.locator('#nav').isVisible(), 'mobilon az alsó sáv látszik');
      assert.ok(!(await page.locator('#side').isVisible()), 'mobilon nincs oldalsáv');
      assert.equal(await page.locator('#nav a').count(), 4);
      assert.equal(await page.locator('#nav #more-open').count(), 1);
      for (const [area, href] of TABS) {
        await page.locator(`#nav a[data-area=${area}]`).click();
        await page.waitForURL(new RegExp(`${href.replace('/', '\\/')}$`));
        await page.locator(`#nav a[data-area=${area}][aria-current=page]`).waitFor();
      }
      // Célcsipek a Ma képernyőn: egyéni napi cél érintetlen, számított cél követi a célt
      await go(page, '#/');
      const kcalGoal = async () => (await page.locator('.balance-side .muted').first().innerText()).replace(/\D/g, '');
      const before = await kcalGoal();
      await page.locator('.goal-chips [data-v=fogyas]').click();
      await page.locator('.goal-chips [data-v=fogyas][aria-pressed=true]').waitFor();
      assert.equal(await kcalGoal(), before, 'az egyéni kcal-cél nem íródik felül');
      await go(page, '#/profil');
      await page.locator('[data-act=usecalc]').click();
      await go(page, '#/');
      const calc = await kcalGoal();
      await page.locator('.goal-chips [data-v=szinten]').click();
      await page.locator('.goal-chips [data-v=szinten][aria-pressed=true]').waitFor();
      assert.ok(Number(await kcalGoal()) > Number(calc), 'a számított napi cél követi a szinten tartás célt');
      // „Még” lap: a nem fő területek és a téma váltása
      await page.locator('#more-open').click();
      await page.locator('#more[open]').waitFor();
      assert.equal(await page.locator('#more .more-grid a[data-area]').count(), 7);
      await page.locator('#more a[data-area=bar]').click();
      await page.waitForURL(/#\/bar$/);
      assert.ok(!(await page.locator('#more').evaluate((d) => d.open)), 'a Még lap navigáláskor bezárul');
      await page.locator('#more-open[aria-current=true]').waitFor();
      await page.locator('#more-open').click();
      await page.locator('#more a[href="#/lista"]').click();
      await page.waitForURL(/#\/lista$/);
      await page.locator('#more-open').click();
      await page.locator('#more .dlg-h button').click();
      assert.ok(!(await page.locator('#more').evaluate((d) => d.open)));
    }

    // Téma: az appbar gombja és a tárolt érték
    await go(page, '');
    const theme = () => page.evaluate(() => document.documentElement.dataset.theme);
    const before = await theme();
    await page.click('#theme-switch');
    await page.waitForFunction((t) => document.documentElement.dataset.theme !== t, before);
    const after = await theme();
    assert.notEqual(after, before);
    assert.equal((await state(page)).theme, after);
    assert.equal(await page.locator('#theme-switch').getAttribute('aria-pressed'), String(after === 'dark'));
    await noOverflow(`téma ${after}`);
    await page.reload();
    await page.locator('#hero-title').waitFor();
    assert.equal(await theme(), after, 'a téma újratöltés után megmarad');
    await page.click('#theme-switch');
    await page.waitForFunction((t) => document.documentElement.dataset.theme === t, before);

    // ---------- Minden útvonal: hibamentes betöltés ----------
    for (const hash of ROUTES) {
      await page.goto(base + hash);
      await page.locator('#main h1, #main h2').first().waitFor();
      await page.waitForTimeout(60);
      assert.ok((await page.locator('#main').innerText()).trim().length > 20, `üres nézet: ${hash}`);
      assert.ok(!/undefined|NaN|\[object/.test(await page.locator('#main').innerText()), `hibás tartalom (undefined/NaN): ${hash} @${W}`);
      await noOverflow(hash);
    }
    // Ismeretlen útvonal a kezdőlapra esik vissza, hiba nélkül.
    await page.goto(base + '#/nincs-ilyen');
    await page.locator('#hero-title').waitFor();

    // Elemzések: üres állapot őszinte, nincs kitalált adat
    await go(page, '#/elemzes');
    assert.match(await page.locator('#main').innerText(), /Legalább 3 naplózott nap/);
    assert.ok(!/AI-meglátás|javaslat:/i.test(await page.locator('#main').innerText()));
    // ---------- Receptkeresés, kedvenc, adagváltó ----------
    await go(page, '#/receptek');
    const count = async () => page.locator('.catalog-cards .rc-link').count();
    const total = await count();
    assert.ok(total >= 12);
    await page.fill('#q', 'bableves');
    await page.waitForFunction((n) => document.querySelectorAll('.catalog-cards .rc-link').length < n, total);
    const found = page.locator('.catalog-cards .rc-link');
    assert.ok((await found.count()) >= 1);
    assert.match(await found.first().innerText(), /bableves/i);
    assert.equal(await page.inputValue('#q'), 'bableves', 'a keresőmező megtartja a fókuszt és az értéket');
    await page.fill('#q', 'reggeli');
    await page.waitForFunction((n) => { const c = document.querySelectorAll('.catalog-cards .rc-link').length; return c > 0 && c < n; }, total);
    await page.fill('#q', 'ebed');
    await page.waitForFunction(() => document.querySelectorAll('.catalog-cards .rc-link').length > 0);
    await page.fill('#q', 'xxxxnincsilyen');
    await page.waitForFunction(() => !document.querySelector('.catalog-cards .rc-link'));
    await page.fill('#q', '');
    await page.waitForFunction((n) => document.querySelectorAll('.catalog-cards .rc-link').length === n, total);
    // Közös keresés: receptek, italok, alapanyagok
    await go(page, '#/kereses');
    await page.fill('#gq', 'citrom');
    await page.locator('#gs-results .gs-sec').nth(2).waitFor();
    assert.equal(await page.locator('#gs-results .gs-sec').count(), 3);
    assert.ok((await page.locator('#gs-results .gs-list a').count()) >= 1, 'recept-találat van');
    await page.locator('#gs-results [data-act=ingopen]').first().click();
    await page.locator('#dlg[open]').waitFor();
    await page.keyboard.press('Escape');
    assert.equal(await page.inputValue('#gq'), 'citrom', 'a keresés megmarad a dialógus után');
    await page.fill('#gq', 'xxxxnincsilyen');
    await page.waitForFunction(() => document.querySelectorAll('#gs-results .gs-list').length === 0);
    await go(page, '#/receptek');
    // Konyhaszűrő: olasz
    await page.click('#cuisine-olasz');
    await page.waitForURL(/#\/receptek\/olasz$/);
    assert.equal(await page.locator('#cuisine-olasz').getAttribute('aria-pressed'), 'true');
    const italian = await page.locator('.catalog-cards .rc-link').allInnerTexts();
    assert.ok(italian.length && italian.every((t) => /Olasz/.test(t)));
    // Kedvenc a listában
    await go(page, '#/receptek');
    const favId = await page.locator('.catalog-cards button.fav').first().getAttribute('data-id');
    const fav = page.locator(`.catalog-cards button.fav[data-id="${favId}"]`);
    assert.equal(await fav.getAttribute('aria-pressed'), 'false');
    await fav.click();
    assert.equal(await fav.getAttribute('aria-pressed'), 'true');
    assert.deepEqual((await state(page)).favoriteRecipes, [favId]);
    await page.click('#recipe-favorites');
    await page.waitForFunction(() => document.querySelectorAll('.catalog-cards .rc-link').length === 1);
    await page.click(`.catalog-cards button.fav[data-id="${favId}"]`);
    await page.waitForFunction(() => !document.querySelector('.catalog-cards .rc-link'));
    assert.deepEqual((await state(page)).favoriteRecipes, []);

    // Recept oldal: kedvenc (#recipe-favorite), adagszám, tervhez adás, listára
    await go(page, '#/recept/' + RECIPE.id);
    assert.equal(await page.locator('h1').innerText(), RECIPE.name);
    const rf = page.locator('#recipe-favorite, #main button.fav[data-act=favorite]').first();
    await rf.waitFor();
    await rf.click();
    assert.equal(await rf.getAttribute('aria-pressed'), 'true');
    assert.ok((await state(page)).favoriteRecipes.includes(RECIPE.id));
    await rf.click();
    assert.equal(await rf.getAttribute('aria-pressed'), 'false');
    const grams = () => page.locator('#main .ings, #main section').filter({ has: page.locator('#ing-t') }).first().innerText();
    const ingBefore = await grams();
    await page.click('[data-act=serv][data-v="0.25"]');
    await page.click('[data-act=serv][data-v="0.25"]');
    assert.notEqual(await grams(), ingBefore, 'az adagváltó átszámolja a mennyiségeket');
    await page.click('[data-act=serv][data-v="-0.25"]');
    await page.click('[data-act=serv][data-v="-0.25"]');
    assert.equal(await grams(), ingBefore);
    // SPH-0056: mentés szakácskönyvbe a receptoldalról
    await page.selectOption('#cb-pick', 'new');
    await page.click('[data-act=cbsave]');
    await page.waitForFunction(() => document.querySelector('#cb-pick option')?.textContent.includes('Kedvenceim'));
    const books = (await state(page)).cookbooks;
    assert.ok(books.length >= 1 && books.at(-1).ids.includes(RECIPE.id), 'a recept a könyvben van');
    // SPH-0054: értékelés
    await page.click(`[data-act=rate][data-v="1"]`);
    assert.equal((await state(page)).ratings[RECIPE.id], 1);
    await page.click(`[data-act=rate][data-v="-1"]`);
    assert.equal((await state(page)).ratings[RECIPE.id], -1);
    await page.click(`[data-act=rate][data-v="-1"]`);
    assert.equal((await state(page)).ratings[RECIPE.id], undefined, 'újabb kattintás törli');
    // Receptlista
    await page.click('[data-act=listadd]');
    assert.ok((await state(page)).listExtras.includes(RECIPE.id));
    assert.equal(await page.locator('[data-act=listdel]').getAttribute('aria-pressed'), 'true');
    assert.match(await page.locator('[data-act=listdel]').innerText(), /A listán van/);
    await page.click('[data-act=listdel]');
    assert.ok(!(await state(page)).listExtras.includes(RECIPE.id));
    await page.click('[data-act=listadd]');
    assert.ok((await state(page)).listExtras.includes(RECIPE.id));

    // ---------- Tervhez adás (planadd) ----------
    await page.click(`#main button[data-act=planadd][data-id="${RECIPE.id}"]`);
    await page.locator('dialog#dlg[open] form[data-form=addplan]').waitFor();
    await page.selectOption('#dlg select[name=d]', '0');
    await page.selectOption('#dlg select[name=s]', RECIPE.meals[0]);
    await page.click('#dlg form[data-form=addplan] button');
    await page.waitForFunction(() => !document.querySelector('#dlg[open]'));
    assert.equal((await state(page)).plan[0][RECIPE.meals[0]], RECIPE.id);
    assert.match(await toast(page).innerText(), /Bekerült a tervbe: Hétfő/);

    // ---------- Heti terv: Nap / Hét / Hónap, áthelyezés, csere, törlés ----------
    await go(page, '#/terv');
    assert.equal(await page.locator('.day').count(), 7);
    assert.equal(await page.locator('.day.is-today').count(), 1);
    assert.equal(await page.locator('.slot:not(.slot-empty)').count(), 1);
    assert.equal(await page.locator('.day .slot a').getAttribute('href'), '#/recept/' + RECIPE.id);
    // áthelyezés
    await page.click('[data-act=moveslot][data-d="0"]');
    await page.locator('#dlg[open] .movegrid').waitFor();
    assert.equal(await page.locator('#dlg [data-act=moveto]:disabled').count(), 1);
    await page.click(`#dlg [data-act=moveto][data-d="3"][data-s="${RECIPE.meals[0]}"]`);
    await page.waitForFunction(() => !document.querySelector('#dlg[open]'));
    assert.equal((await state(page)).plan[3][RECIPE.meals[0]], RECIPE.id);
    assert.equal((await state(page)).plan[0][RECIPE.meals[0]], null);
    assert.equal(await page.locator('#week-day-3 .slot:not(.slot-empty)').count(), 1);
    // Egy másik étel a hétfői helyre, majd csere az áthelyezéssel (foglalt hely: a két étel helyet cserél)
    await page.click(`[data-act=pick][data-d="0"][data-s="${RECIPE.meals[0]}"]`);
    await page.locator('#dlg[open] [data-act=choose]').first().waitFor();
    const other = await page.locator(`#dlg [data-act=choose]:not([data-id="${RECIPE.id}"])`).first().getAttribute('data-id');
    await page.click(`#dlg [data-act=choose][data-id="${other}"]`);
    await page.waitForFunction(() => !document.querySelector('#dlg[open]'));
    assert.equal(await page.locator('.slot:not(.slot-empty)').count(), 2);
    await page.click(`#week-day-0 [data-act=moveslot]`);
    await page.click(`#dlg [data-act=moveto][data-d="3"][data-s="${RECIPE.meals[0]}"]`);
    await page.waitForFunction(() => !document.querySelector('#dlg[open]'));
    const swapped = await state(page);
    assert.equal(swapped.plan[0][RECIPE.meals[0]], RECIPE.id);
    assert.equal(swapped.plan[3][RECIPE.meals[0]], other);
    assert.ok((await page.locator('.plan-summary').count()) === 1, 'összesítő a megtervezett napokról');
    // Nap nézet
    await page.click('[data-act=set][data-k=planView][data-v=day]');
    assert.equal(await page.locator('[data-k=planView][data-v=day]').getAttribute('aria-selected'), 'true');
    assert.equal(await page.locator('.day-solo .day').count(), 1);
    assert.equal(await page.locator('.daynav b').innerText().then((t) => t.includes('ma')), true);
    await page.click('[data-act=planday][data-v="1"]');
    assert.equal(await page.locator('.daynav b').innerText().then((t) => t.includes('ma')), false);
    await noOverflow('terv/nap');
    // Hónap nézet
    await page.click('[data-act=set][data-k=planView][data-v=month]');
    assert.ok((await page.locator('.mcell:not(.is-blank)').count()) >= 28);
    assert.equal(await page.locator('.mcell.is-today').count(), 1);
    await noOverflow('terv/honap');
    await page.locator('.mcell.is-today a').click();
    await page.waitForURL(/#\/naplo\/\d{4}-\d{2}-\d{2}$/);
    await go(page, '#/terv');
    await page.click('[data-act=set][data-k=planView][data-v=week]');
    assert.equal(await page.locator('.week .day').count(), 7);
    assert.equal((await state(page)).planView ?? 'week', 'week');
    // törlés
    await page.click('#week-day-3 [data-act=unpick]');
    assert.equal((await state(page)).plan[3][RECIPE.meals[0]], null);
    assert.equal(await page.locator('.slot:not(.slot-empty)').count(), 1);
    // automatikus kitöltés
    await page.click('[data-act=auto]');
    await page.waitForFunction(() => document.querySelectorAll('.slot:not(.slot-empty)').length > 10);
    assert.ok(await page.locator('.plan-summary').isVisible());
    await noOverflow('terv/kitöltve');

    // ---------- Bevásárlólista ----------
    await go(page, '#/lista');
    const boxes = page.locator('input[data-act=check]');
    assert.ok((await boxes.count()) > 5, 'a lista a tervből épül');
    const total1 = await boxes.count();
    const itemId = await boxes.first().getAttribute('data-id');
    await boxes.first().check();
    assert.ok((await state(page)).checked.includes(itemId));
    assert.match(await page.locator('.count[role=status]').innerText(), new RegExp(`^1 / ${total1} tétel`));
    assert.equal(await page.locator(`input[data-act=check][data-id="${itemId}"]`).isChecked(), true);
    assert.equal(await page.locator('li.is-done').count(), 1);
    await noOverflow('lista');
    await page.reload();
    await page.locator('input[data-act=check]').first().waitFor();
    assert.equal(await page.locator(`input[data-act=check][data-id="${itemId}"]`).isChecked(), true, 'a pipa újratöltés után megmarad');
    // SPH-0062: kézi tétel felvétele, pipálás, törlés
    await page.fill('.manual-list input[name=n]', 'mosogatószer');
    await page.click('.manual-list form button');
    await page.locator('.manual-list li .li-n', { hasText: 'mosogatószer' }).waitFor();
    assert.equal((await state(page)).manualList[0].n, 'mosogatószer');
    await page.locator('.manual-list input[data-act=manualtoggle]').check();
    assert.equal((await state(page)).manualList[0].done, true);
    await page.reload();
    await page.locator('.manual-list li .li-n').waitFor();
    assert.equal(await page.locator('.manual-list input[data-act=manualtoggle]').isChecked(), true, 'a pipa újratöltés után megmarad');
    await page.click('.manual-list [data-act=manualdel]');
    assert.equal((await state(page)).manualList.length, 0);
    // SPH-0050: a listára tett receptek látszanak és levehetők
    await page.locator('.list-extras').waitFor();
    assert.ok((await page.locator('.list-extras a').allInnerTexts()).some((t) => t.includes(RECIPE.name)), 'a listára tett recept látszik');
    const extrasBefore = (await state(page)).listExtras.length;
    await page.locator(`.list-extras [data-act=listdel][data-id="${RECIPE.id}"]`).click();
    assert.equal((await state(page)).listExtras.length, extrasBefore - 1, 'a levétel után az összesítés frissül');
    await go(page, `#/recept/${RECIPE.id}`);
    await page.click('[data-act=listadd]');
    await go(page, '#/lista');
    await page.locator('input[data-act=check]').first().waitFor();
    await page.locator('input[data-act=check]').first().check();
    // SPH-0052: Megvettem -> kamra
    await page.click('[data-act=stockbought]');
    await page.waitForFunction((id) => !document.querySelector(`input[data-act=check][data-id="${id}"]`) || !document.querySelector(`input[data-act=check][data-id="${id}"]`).checked, itemId);
    const afterBuy = await state(page);
    assert.ok(afterBuy.pantry.includes(itemId), 'a megvett tétel a kamrába került');
    assert.ok(!afterBuy.checked.includes(itemId), 'a pipa törlődött');
    await page.evaluate((id) => { const k = 'etrend.v1', d = JSON.parse(localStorage.getItem(k)); d.pantry = d.pantry.filter((x) => x !== id); localStorage.setItem(k, JSON.stringify(d)); }, itemId);
    await page.reload();
    await page.locator('#main h1').waitFor();
    await page.click('[data-act=uncheck]');
    assert.equal(await page.locator('input[data-act=check]:checked').count(), 0);

    // SPH-0058: automatikus pillanatkép látszik a Mentés szakaszban
    await go(page, '#/profil/mentes');
    await page.locator('#mentes .snaps li').first().waitFor();
    // SPH-0085: súlykövetés a naplóban
    await go(page, '#/naplo');
    await page.fill('form[data-form=weightadd] input[name=kg]', '80.5');
    await page.click('form[data-form=weightadd] button');
    await page.locator('.wlist li b', { hasText: '80,5' }).waitFor();
    assert.equal(Object.values((await state(page)).weights)[0], 80.5);
    // ---------- Kamra ----------
    await go(page, '#/kamra');
    // SPH-0027: alapból csak a kijelölt tételek látszanak; keresésre vagy „Mind megjelenítése” gombra a teljes lista
    assert.ok(await page.locator('input[data-act=pantry]').count() < 20, 'a kamra nem rendereli az 1000 jelölőnégyzetet');
    await page.fill('#pq', 'csirkemell');
    await page.check('input[data-act=pantry][data-id=csirkemell]');
    assert.deepEqual((await state(page)).pantry, ['csirkemell']);
    await page.fill('#pq', '');
    await page.waitForFunction(() => document.querySelectorAll('input[data-act=pantry]').length < 20);
    await page.waitForFunction(() => document.querySelector('#pantry-recommendations .cooklist li'));
    assert.match(await page.locator('#pantry-recommendations').innerText(), /alapanyag|Hiányzik|meg van/i);
    await page.fill('#pq', 'tojás');
    await page.locator('input[data-act=pantry][data-id=tojas]').waitFor();
    assert.ok(await page.locator('input[data-act=pantry]').count() < 20);
    await page.fill('#pq', '');
    await page.reload();
    assert.equal(await page.locator('input[data-act=pantry][data-id=csirkemell]').isChecked(), true);
    await go(page, '#/konyha');
    assert.match(await page.locator('#kd-stock-t').locator('xpath=..').locator('xpath=..').innerText(), /^Hűtőkészlet[\s\S]*1/);
    await go(page, '#/lista');
    await go(page, '#/kamra');
    await page.click('[data-act=clearpantry]');
    assert.deepEqual((await state(page)).pantry, []);

    // ---------- Főzőmód ----------
    await go(page, '#/recept/' + RECIPE.id);
    await page.click('#recipe-cook');
    const dlg = page.locator('dialog#dlg.cook-dlg[open]');
    await dlg.waitFor();
    assert.equal(await dlg.locator('h2#dlg-title').innerText(), RECIPE.name);
    assert.match(await dlg.locator('.cook-title p').innerText(), new RegExp(`^1 / ${RECIPE.steps.length}\\. lépés`));
    assert.equal(await dlg.locator('#cook-mode-step').innerText(), RECIPE.steps[0]);
    assert.equal(await dlg.locator('[data-cook-direction=previous]').count(), 0);
    const box = await dlg.boundingBox();
    assert.ok(box.width >= W - 2 && box.height >= vp.height - 2, 'a főzőmód teljes képernyős');
    await noOverflow('főzőmód');
    // lépés előre, hozzávaló pipa, időzítő indítása/szünet/folytatás/törlés
    await dlg.locator('[data-cook-direction=next]').click();
    assert.equal(await dlg.locator('#cook-mode-step').innerText(), RECIPE.steps[1]);
    assert.equal((await state(page)).cookDraft.index, 1);
    // nyílbillentyűk: vissza, majd előre
    await dlg.locator('#cook-mode-step').focus();
    await page.keyboard.press('ArrowLeft');
    await page.waitForFunction(() => document.querySelector('#cook-mode-step')?.textContent && document.querySelector('.cook-title p')?.textContent.startsWith('1 /'));
    await page.keyboard.press('ArrowRight');
    await page.waitForFunction(() => document.querySelector('.cook-title p')?.textContent.startsWith('2 /'));
    assert.equal((await state(page)).cookDraft.index, 1);
    await dlg.locator('.cook-ingredients summary').click();
    await dlg.locator('input[data-cook-check]').first().check();
    assert.equal((await state(page)).cookDraft.checked.length, 1);
    await dlg.locator('#cook-minutes').fill('3');
    await dlg.locator('form[data-form=cookTimer] button').click();
    await dlg.locator('#cook-timer-display').waitFor();
    await page.waitForFunction(() => /^\d+:\d\d$/.test(document.querySelector('#cook-timer-display').textContent.trim()));
    const t1 = await dlg.locator('#cook-timer-display').innerText();
    assert.match(t1, /^[0-3]:\d\d$/);
    assert.ok((await state(page)).cookDraft.endsAt > Date.now(), 'az időzítő lejárata mentve');
    await page.waitForTimeout(1200);
    assert.notEqual(await dlg.locator('#cook-timer-display').innerText(), t1, 'az időzítő visszaszámlál');
    await dlg.locator('[data-act=cookTimerPause]').click();
    await dlg.locator('[data-act=cookTimerResume]').waitFor();
    await dlg.locator('[data-act=cookTimerResume]').click();
    await dlg.locator('#cook-timer-display').waitFor();
    await dlg.locator('[data-act=cookTimerClear]').click();
    await dlg.locator('#cook-minutes').waitFor();
    // vissza, majd bezárás Escape-pel és a gombbal; a piszkozat marad („Főzés folytatása”)
    await dlg.locator('[data-cook-direction=previous]').click();
    assert.equal(await dlg.locator('#cook-mode-step').innerText(), RECIPE.steps[0]);
    await dlg.locator('.cook-h button').click();
    await page.waitForFunction(() => !document.querySelector('#dlg[open]'));
    await page.waitForFunction(() => !document.querySelector('#dlg').classList.contains('cook-dlg'));
    await page.waitForFunction(() => /Főzés folytatása/.test(document.querySelector('#recipe-cook')?.textContent || ''));
    await page.click('#recipe-cook');
    await dlg.waitFor();
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => !document.querySelector('#dlg[open]'));
    // végig az utolsó lépésig, „Kész”
    await page.click('#recipe-cook');
    await dlg.waitFor();
    for (let i = 1; i < RECIPE.steps.length; i++) await dlg.locator('[data-cook-direction=next]').click();
    assert.equal(await dlg.locator('#cook-mode-step').innerText(), RECIPE.steps.at(-1));
    await dlg.locator('[data-act=cookDone]').click();
    // SPH-0016: a lezárás nem zsákutca – naplózás kérésre
    await dlg.locator('[data-act=cookLog]').waitFor();
    const logBefore = Object.values((await state(page)).log).flat().length;
    await dlg.locator('[data-act=cookLog]').click();
    assert.equal(Object.values((await state(page)).log).flat().length, logBefore + 1, 'a főzés naplózódott');
    await dlg.locator('[data-act=cookClose]').click();
    await page.waitForFunction(() => !document.querySelector('#dlg[open]'));
    assert.equal((await state(page)).cookDraft ?? null, null);
    await page.waitForFunction(() => /Főzés indítása/.test(document.querySelector('#recipe-cook')?.textContent || ''));
    // lépés-időzítő a recepten és a Konyha oldalon
    await page.click('[data-act=steptimer]');
    assert.match(await toast(page).innerText(), /Időzítő elindult/);
    await page.evaluate(() => { location.hash = '#/idozitok'; });
    await page.locator('#kt-list li').first().waitFor();
    // (az időzítők memóriában élnek: a hash-navigáció megtartja, a teljes oldalbetöltés törli őket)
    assert.equal(await page.locator('#kt-list li').count(), 1, 'a recept lépés-időzítője az Időzítők oldalon van');
    assert.match(await page.locator('#kt-list li').innerText(), /2\. lépés|lépés|·/);
    await page.fill('#kt-name', 'Tészta');
    await page.fill('#kt-min', '12');
    await page.click('#kt-add');
    assert.equal(await page.locator('#kt-list li').count(), 2);
    await page.waitForFunction(() => /^(11|12):\d\d$/.test(document.querySelector('#kt-list li:last-child [id^=kt-time-]').textContent.trim()));
    await page.fill('#kt-name', 'Sütő');
    await page.fill('#kt-min', '0');
    await page.click('#kt-add');
    assert.match(await toast(page).innerText(), /1–720/);
    assert.equal(await page.locator('#kt-list li').count(), 2);
    await page.fill('#kt-min', '5');
    await page.click('#kt-add');
    assert.equal(await page.locator('#kt-list li').count(), 3);
    for (const left of [2, 1, 0]) {
      await page.click('#kt-list [data-kt-remove]');
      assert.equal(await page.locator('#kt-list li').count(), left);
    }
    // Konyha vezérlőpult: gyors időzítők (hash-navigációval, hogy az időzítők megmaradjanak)
    await page.evaluate(() => { location.hash = '#/konyha'; });
    await page.locator('#kd-timers').waitFor();
    await page.click('[data-act=quicktimer][data-min="10"]');
    assert.equal(await page.locator('#kd-timers .kd-timers li').count(), 1);
    await page.click('[data-act=quicktimer][data-min="5"]');
    assert.equal(await page.locator('#kd-timers .kd-timers li').count(), 2);
    await page.waitForFunction(() => /^(9|10):\d\d$/.test(document.querySelector('[data-kt-time]').textContent.trim()));
    await page.locator('#kd-timers [data-kt-remove]').first().click();
    assert.equal(await page.locator('#kd-timers .kd-timers li').count(), 1);
    await noOverflow('konyha');
    await page.evaluate(() => { location.hash = '#/idozitok'; });
    await page.locator('#kt-list li').first().waitFor();
    assert.equal(await page.locator("#kt-list li").count(), 1, "a Konyha oldali időzítő az Időzítők oldalon is látszik");

    // ---------- AI-séf ----------
    await go(page, '#/ai');
    assert.equal(await page.locator('.ai-quick [data-act=aiask]').count(), 5);
    assert.ok(await page.locator('.ai-thread .state').isVisible());
    await page.click('.ai-quick [data-intent=today]');
    await page.locator('.msg-chef .ai-list .ai-recipe').first().waitFor();
    assert.equal(await page.locator('.msg-user').count(), 1);
    assert.equal(await page.locator('.msg-chef .skeleton').count(), 0);
    await page.click('.msg-chef [data-act=aiask][data-intent=today2]');
    await page.waitForFunction(() => document.querySelectorAll('.msg-chef .ai-list').length === 2);
    await page.click('.ai-quick [data-intent=cheap]');
    await page.waitForFunction(() => document.querySelectorAll('.msg-chef .ai-card').length >= 1 && !document.querySelector('.msg-chef .skeleton'));
    await page.click('.ai-quick [data-intent=weekend]');
    await page.locator('.msg-chef .ai-menu').waitFor();
    // szabad szöveg
    await page.fill('#ai-input', 'csirke');
    await page.press('#ai-input', 'Enter');
    await page.waitForFunction(() => [...document.querySelectorAll('.msg-user p')].some((p) => p.textContent === 'csirke'));
    await page.waitForFunction(() => !document.querySelector('.msg-chef .skeleton'));
    assert.equal(await page.inputValue('#ai-input'), '');
    await page.fill('#ai-input', 'mivel helyettesítsem a tejfölt?');
    await page.click('form[data-form=aichat] button');
    await page.waitForFunction(() => !document.querySelector('.msg-chef .skeleton') && /helyett|hasonló/i.test(document.querySelector('.msg-chef:last-child').textContent));
    await noOverflow('ai');
    // a válasz receptgombjai működnek: Terv / Lista / Főzés
    await page.click('.ai-quick [data-intent=today]');
    await page.waitForFunction(() => !document.querySelector('.msg-chef .skeleton'));
    const aiRecipe = page.locator('.msg-chef:last-child .ai-recipe').first();
    const aiId = await aiRecipe.locator('[data-act=planadd]').getAttribute('data-id');
    await aiRecipe.locator('[data-act=planadd]').click();
    await page.locator('#dlg[open] form[data-form=addplan]').waitFor();
    await page.click('#dlg .dlg-h button');
    await page.waitForFunction(() => !document.querySelector('#dlg[open]'));
    await aiRecipe.locator('[data-act=listadd]').click();
    assert.ok((await state(page)).listExtras.includes(aiId));
    // mélylink kérdéssel
    await go(page, '#/ai?q=mit-fozzek');
    assert.equal(await page.inputValue('#ai-input'), 'mit fozzek');

    // ---------- Bár ----------
    await go(page, '#/bar');
    const drinks = page.locator('.drink-cards > li');
    const nDrinks = await drinks.count();
    assert.ok(nDrinks > 10);
    // SPH-0025: az itallap lapozott, a „További italok” gomb bővíti a listát
    assert.equal(nDrinks, 12, 'az itallap induláskor 12 italt mutat');
    assert.ok(await page.evaluate(() => document.documentElement.scrollHeight) < 6000, 'a Bár kezdőoldala 6000 px alatt marad');
    await page.click('#drinks-more');
    await page.waitForFunction((n) => document.querySelectorAll('.drink-cards > li').length > n, nDrinks);
    await page.fill('#bar-query', 'negroni');
    await page.waitForFunction((n) => document.querySelectorAll('.drink-cards > li').length < n, nDrinks);
    await page.fill('#bar-query', '');
    await page.waitForFunction((n) => document.querySelectorAll('.drink-cards > li').length === n, nDrinks);
    await page.click('#drink-kind-light');
    assert.equal(await page.locator('#drink-kind-light').getAttribute('aria-pressed'), 'true');
    await page.click('#drink-kind-all');
    const drinkBtn = page.locator('.drink-cards [data-act=drinkopen]').first();
    const drinkId = await drinkBtn.getAttribute('data-id');
    await drinkBtn.click();
    await page.locator('dialog#dlg[open] .drink-detail').waitFor();
    assert.ok(await page.locator('#dlg #dlg-title').innerText());
    await page.locator('#dlg details summary').click();
    assert.ok(await page.locator('#dlg .dr-steps li').count());
    const df = page.locator('#dlg button.fav[data-kind=drink], #dlg [data-act=favorite][data-kind=drink]').first();
    await df.click();
    assert.equal(await df.getAttribute('aria-pressed'), 'true');
    assert.deepEqual((await state(page)).favoriteDrinks, [drinkId]);
    const logBeforeDrink = Object.values((await state(page)).log).flat().length;
    await page.click(`#dlg [data-act=drank][data-id="${drinkId}"]:not([data-light])`);
    await page.waitForFunction(() => !document.querySelector('#dlg[open]'));
    assert.match(await toast(page).innerText(), /kcal a mai naplóban/);
    const logged = Object.values((await state(page)).log).flat();
    assert.equal(logged.length, logBeforeDrink + 1);
    await page.click('[data-act=randdrink]');
    await page.locator('#dlg[open] .drink-title').waitFor();
    await page.click('#dlg .dlg-h button');
    // bulikalkulátor: csukva indul, a gyorslink kinyitja, és újrarajzolás után is nyitva marad
    assert.equal(await page.locator('#party-guests-more').isVisible(), false);
    assert.ok((await page.locator('#bar-party summary').boundingBox()).height >= 44);
    await page.click('[data-act=partyjump]');
    const guests = () => page.locator('#party-guests-more').locator('xpath=..').locator('output').innerText();
    const g0 = await guests();
    await page.click('#party-guests-more');
    assert.notEqual(await guests(), g0);
    await page.selectOption('#party-share', '0.5');
    assert.equal(await page.locator('#party-guests-more').isVisible(), true);
    await page.click('[data-bar-fold=snacks] > summary');
    assert.equal(await page.locator('[data-act=partytag]').isVisible(), true);
    await page.click('#party-guests-less');
    assert.equal(await page.locator('[data-act=partytag]').isVisible(), true);
    await noOverflow('bar');

    // ---------- Táplálkozásnapló ----------
    await go(page, '#/naplo');
    assert.ok(await page.locator('#log-entries').count(), 'az ital a mai naplóban van');
    const entries0 = await page.locator('#log-entries li').count();
    await page.click('[data-act=set][data-k=logTab][data-v=q]');
    await page.fill('form[data-form=logquick] [name=name]', 'Éttermi ebéd');
    await page.fill('form[data-form=logquick] [name=kcal]', '650');
    await page.fill('form[data-form=logquick] [name=p]', '30');
    await page.click('form[data-form=logquick] button.btn-primary');
    await page.waitForFunction((n) => document.querySelectorAll('#log-entries li').length === n + 1, entries0);
    assert.match(await page.locator('#log-entries').innerText(), /Éttermi ebéd/);
    await page.click('[data-act=set][data-k=logTab][data-v=i]');
    await page.fill('form[data-form=loging] [name=g]', '150');
    await page.click('form[data-form=loging] button.btn-primary');
    await page.waitForFunction((n) => document.querySelectorAll('#log-entries li').length === n + 2, entries0);
    await page.click('[data-act=set][data-k=logTab][data-v=r]');
    await page.click('form[data-form=logrec] button.btn-primary');
    await page.waitForFunction((n) => document.querySelectorAll('#log-entries li').length === n + 3, entries0);
    // víz
    const waterBtn = page.locator('[data-act=water][data-v="1"]:not([data-today])').first();
    await waterBtn.click();
    assert.equal(Object.values((await state(page)).water).at(0), 1);
    // törlés
    await page.locator('#log-entries [data-act=logdel]').first().click();
    await page.waitForFunction((n) => document.querySelectorAll('#log-entries li').length === n + 2, entries0);
    // előző nap, vissza
    await page.click('[data-act=logday][data-v="-1"]');
    assert.ok(await page.locator('[data-act=logday][data-v="0"]').isVisible());
    await page.click('[data-act=logday][data-v="0"]');
    await noOverflow('naplo');
    // a naplóbejegyzések újratöltés után is megvannak
    await page.reload();
    await page.locator('#log-entries').waitFor();
    assert.equal(await page.locator('#log-entries li').count(), entries0 + 2);

    // ---------- Élménystúdió, Akadémia, Professional, Közösség, Funkciótérkép ----------
    await go(page, '#/elmeny');
    assert.ok((await page.locator('.xc-grid li').count()) >= 3);
    assert.ok(await page.locator('.xp-tiles a[href="#/datenight"]').isVisible());
    await page.click('.xp-tiles a[href="#/bbq"]');
    await page.waitForURL(/#\/bbq$/);

    await go(page, '#/akademia');
    const lessons = page.locator('[data-act=lesson]');
    assert.equal(await lessons.count(), 16);
    assert.match(await page.locator('.head .count').innerText(), /^0 \/ 16/);
    await page.locator('.lesson summary').first().click();
    await page.locator('[data-act=lesson]').first().click();
    assert.match(await page.locator('.head .count').innerText(), /^1 \/ 16/);
    assert.deepEqual((await state(page)).academy.length, 1);
    await page.reload();
    await page.locator('.lesson').first().waitFor();
    assert.match(await page.locator('.head .count').innerText(), /^1 \/ 16/, 'a lecke állapota újratöltés után megmarad');
    assert.equal(await page.locator('.lesson.is-done').count(), 1);
    await page.locator('.lesson summary').first().click();
    assert.equal(await page.locator('[data-act=lesson]').first().getAttribute('aria-pressed'), 'true');
    await page.locator('[data-act=lesson]').first().click();
    assert.match(await page.locator('.head .count').innerText(), /^0 \/ 16/);
    await page.fill('#spice-q', 'paprika');
    await page.waitForFunction(() => document.querySelectorAll('.spices li').length >= 1 && document.querySelectorAll('.spices li').length < 20);

    await go(page, '#/pro');
    const rows = () => page.locator('#pro-table tbody tr').count();
    assert.equal(await rows(), 25);
    await page.click('[data-act=promore]');
    assert.equal(await rows(), 50);
    await page.fill('#pro-q', 'bableves');
    await page.waitForFunction(() => document.querySelectorAll('#pro-table tbody tr').length < 10);
    await page.fill('#pro-q', '');
    await page.click('[data-act=set][data-k=proSort][data-v=name]');
    assert.equal(await page.locator('[data-k=proSort][data-v=name]').getAttribute('aria-pressed'), 'true');
    const names = await page.locator('#pro-table tbody tr td:first-child').allInnerTexts();
    assert.deepEqual(names, [...names].sort((a, b) => a.localeCompare(b, 'hu')));
    await page.locator('[data-act=prosheet]').first().click();
    await page.locator('article.datasheet').waitFor();
    assert.ok((await page.locator('article.datasheet table tbody tr').count()) >= 3);
    await noOverflow('pro/adatlap');
    await page.click('[data-act=proclose]');
    assert.equal(await page.locator('article.datasheet').count(), 0);

    await go(page, '#/kozosseg');
    assert.ok(await page.locator('.people li').count());
    assert.ok(await page.locator('.bento .widget').count() >= 4);
    await go(page, '#/premium');
    assert.equal(await page.locator('.hub .widget').count(), 11);
    assert.ok(await page.locator('.hub a[href="#/pro"]').count());

    // ---------- Jogi oldalak: a Profilból elérhetők, jelölt tervezet, kitöltendő helyekkel ----------
    for (const [route, title] of [['adatkezeles', 'Adatkezelési tájékoztató'], ['impresszum', 'Impresszum']]) {
      await go(page, '#/profil');
      await page.locator(`#main a[href="#/${route}"]`).click();
      await page.locator('#main h1', { hasText: title }).waitFor();
      const text = await page.locator('#main').innerText();
      assert.match(text, /Tervezet – jogi átnézés előtt/);
      assert.match(text, /\[kitöltendő: név\]/);
    }

    // ---------- Profil: téma választó, kizárás hatása ----------
    await go(page, '#/profil');
    await page.selectOption('#appearance-theme', 'dark');
    assert.equal(await theme(), 'dark');
    assert.equal((await state(page)).theme, 'dark');
    await page.selectOption('#appearance-theme', 'light');
    assert.equal(await theme(), 'light');
    await page.selectOption('#appearance-theme', 'system');
    await page.check('[data-act=prof][data-k=allergens][data-v=hal]');
    await go(page, '#/receptek');
    const noFish = await page.locator('.catalog-cards .rc-link').first().getAttribute('href');
    const r = recipes.find((x) => '#/recept/' + x.id === noFish);
    assert.ok(r.items.every(([id]) => !ingredients[id].allergens.includes('hal')), 'a kizárt allergén nem jelenhet meg');
    await go(page, '#/profil');
    await page.uncheck('[data-act=prof][data-k=allergens][data-v=hal]');
    await noOverflow('profil');

    // ---------- SPH-0008: hosszú című recept 900–1100 px között sem csordulhat túl ----------
    const longName = recipes.reduce((a, r) => (Math.max(...r.name.split(' ').map((w) => w.length)) > Math.max(...a.name.split(' ').map((w) => w.length)) ? r : a));
    for (const width of [900, 1024, 1099, 1100]) {
      await page.setViewportSize({ width, height: 900 });
      await go(page, '#/recept/' + longName.id);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `recept túlcsordul ${width} px-en`);
    }
    await page.setViewportSize({ width: W, height: 900 });

    // ---------- Mentés fájlba → visszatöltés (a 2-es séma és a régi 1-es fájl is) ----------
    if (!wide) {
      await go(page, '#/profil');
      const [download] = await Promise.all([page.waitForEvent('download'), page.click('[data-act=export]')]);
      const exportPath = require('node:path').join(require('node:os').tmpdir(), `sparhelt-export-${process.pid}.json`);
      await download.saveAs(exportPath);
      const exported = JSON.parse(require('node:fs').readFileSync(exportPath, 'utf8'));
      assert.equal(exported.v, 3);
      for (const [version, weight] of [[2, 77], [1, 66]]) {
        require('node:fs').writeFileSync(exportPath, JSON.stringify({ ...exported, v: version, weight, plans: undefined, planWeek: undefined })); // régi fájlban csak `plan` van
        await page.setInputFiles('#import', exportPath);
        await page.waitForFunction((w) => JSON.parse(localStorage.getItem('etrend.v1')).weight === w, weight);
      }
      require('node:fs').unlinkSync(exportPath);
    }

    // ---------- Mélylink újratöltéssel, adatmegmaradás ----------
    await go(page, '#/recept/' + RECIPE.id);
    await page.reload();
    await page.locator('h1').waitFor();
    assert.equal(await page.locator('h1').innerText(), RECIPE.name);
    assert.match(await page.title(), new RegExp(RECIPE.name.slice(0, 12)));
    assert.ok(!(await page.locator('#hero-title').count()), 'a mélylink nem a kezdőlapra esik');
    await go(page, '#/recept/' + RECIPE.id + '?adag=2');
    assert.match(await page.locator('#main').innerText(), /2 adag|2,00|2 fő/);
    const saved = await state(page);
    assert.equal(saved.v, 3);
    assert.ok(saved.plan[0][RECIPE.meals[0]] === RECIPE.id, 'a terv megmaradt');
    assert.ok(saved.listExtras.includes(RECIPE.id));
    assert.ok(saved.favoriteDrinks.length === 1);
    await page.goBack();
    await page.close();
  }

  // ---------- Vendég oldal és egyéb: ismeretlen recept, érvénytelen állapot ----------
  {
    const page = await newPage({ width: 390, height: 800 }, { storage: { v: 1, plan: 'rossz', pantry: 7, theme: 'dark' } });
    await page.goto(base + '#/terv');
    await page.locator('.day').first().waitFor();
    assert.equal(await page.locator('.day').count(), 7, 'sérült mentett állapotból is felépül az alapértelmezett');
    await page.goto(base + '#/recept/nincs-ilyen-recept');
    await page.locator('#main').waitFor();
    await page.waitForTimeout(100);
    assert.ok((await page.locator('#main').innerText()).trim().length > 5);
    await page.close();
  }

  // ---------- SPH-0084: recept beillesztése szövegből ----------
  {
    const page = await newPage({ width: 390, height: 800 });
    await page.goto(base + '#/receptimport');
    await page.fill('textarea[name=text]', 'Csirkés tészta\nHozzávalók:\n200 g csirkemell\n150 g tészta\n1 db paradicsom\n2 gerezd fokhagyma\n1 ek olívaolaj\n50 g parmezán\n100 ml tejszín\n1 csipet só\nElkészítés:\n1. Főzd meg a tésztát.\n2. Süsd meg a csirkét.');
    await page.click('form[data-form=pasteimport] button');
    await page.locator('#paste-result form').waitFor();
    const picks = await page.locator('#paste-result select[name=ingredient]').evaluateAll((els) => els.map((e) => e.value));
    assert.ok(picks.filter(Boolean).length >= 6, 'legalább 6 sor párosult');
    await page.locator('#paste-result .cloud-import-items fieldset').evaluateAll((fs) => fs.forEach((f) => { const g = f.querySelector('input[name=grams]'); if (f.querySelector('select').value && !g.value) g.value = '50'; }));
    await page.click('#paste-result form button.btn-primary');
    await page.waitForURL(/#\/recept\//);
    assert.equal((await state(page)).custom.length, 1, 'a beillesztett recept saját receptként mentve');
    await page.close();
  }

  // ---------- SPH-0014: háromkérdéses indulás (az allergia lenyitható részben van) ----------
  {
    const page = await newPage({ width: 320, height: 568 });
    await page.goto(base + '#/');
    await page.locator('.onboard').waitFor();
    assert.ok(!(await page.locator('.onboard-allergy').evaluate((d) => d.open)), 'az allergia alapból összecsukva');
    await page.locator('.onboard-allergy summary').click();
    await page.locator('.onboard input[name=allergens][value=hal]').check();
    await page.click('.onboard form button.btn-primary');
    await page.waitForFunction(() => !document.querySelector('.onboard'));
    const st = await state(page);
    assert.equal(st.onboarded, true);
    assert.ok(st.profile.allergens.includes('hal'), 'a kijelölt allergén a profilba került');
    await page.close();
  }

  // ---------- SPARHELT Fotóstúdió: pontos képfájl, magyar alt és őszinte eredet ----------
  const pilot = recipes.find((r) => r.id === 'spenotos-toltott-gomba');
  if (pilot?.img?.origin === 'ai-generated') {
    for (const width of [390, 1280]) {
      const page = await newPage({ width, height: 900 }, { storage: { onboarded: true } });
      await page.goto(base + '#/recept/' + pilot.id);
      const photo = page.locator('.rp-photo img');
      await photo.waitFor();
      await photo.evaluate((img) => img.decode());
      assert.equal(await photo.evaluate((img) => img.naturalWidth), 960);
      assert.equal(await photo.getAttribute('alt'), pilot.img.alt);
      assert.match(await page.locator('article .credit').innerText(), /AI-generált illusztráció/);
      assert.equal(await page.locator('article .credit a').count(), 0);
      await page.goto(base + 'assets/img/t/' + pilot.img.file);
      const thumbnail = page.locator('img');
      await thumbnail.evaluate((img) => img.decode());
      assert.equal(await thumbnail.evaluate((img) => img.naturalWidth), 480);
      await page.close();
    }
  }

  // Álló italfotó: a kártya bélyeget, a dialógus a teljes képet tölti.
  const generatedDrink = [...require('../data/drinks.json'), ...require('../data/drinks-extra.json')]
    .find((d) => d.img?.origin === 'ai-generated');
  if (generatedDrink) {
    for (const width of [390, 1280]) {
      const page = await newPage({ width, height: 900 }, { storage: { onboarded: true } });
      await page.goto(base + '#/bar');
      await page.fill('#bar-query', generatedDrink.name);
      const tile = page.locator(`[data-act=drinkopen][data-id="${generatedDrink.id}"]`);
      const thumb = tile.locator('img');
      await thumb.waitFor();
      assert.equal(await thumb.getAttribute('src'), 'assets/img/t/' + generatedDrink.img.file);
      assert.equal(await thumb.getAttribute('alt'), '');
      assert.deepEqual(await thumb.evaluate(async (im) => { await im.decode(); return [im.naturalWidth, im.naturalHeight]; }), [360, 480]);
      await tile.click();
      const dlg = page.locator('#dlg[open] .drink-detail');
      const full = dlg.locator('img');
      await full.waitFor();
      assert.equal(await full.getAttribute('src'), 'assets/img/' + generatedDrink.img.file);
      assert.equal(await full.getAttribute('alt'), generatedDrink.img.alt);
      assert.deepEqual(await full.evaluate(async (im) => { await im.decode(); return [im.naturalWidth, im.naturalHeight]; }), [720, 960]);
      assert.match(await dlg.locator('.credit').innerText(), /AI-generált illusztráció/);
      assert.equal(await dlg.locator('.credit a').count(), 0);
      await page.close();
    }
  }

  // ---------- Katalógusszűkítés: a rejtett receptre mutató felhasználói adat tovább működik ----------
  {
    const hidden = new Set(require('../data/hidden-recipes.json'));
    const own = recipes.filter((r) => r.cuisine === 'olasz' && hidden.has(r.id)).slice(0, 3);
    const [one] = own;
    const storage = { v: 1, onboarded: true, favoriteRecipes: [one.id], countryMenus: { olasz: own.map((r) => r.id) },
      plan: Array.from({ length: 7 }, () => ({ reggeli: one.id, ebed: one.id, vacsora: one.id, snack: one.id })),
      cookbooks: [{ name: 'Régi', ids: [one.id] }] };
    const page = await newPage({ width: 1280, height: 900 }, { storage });
    await go(page, '#/recept/' + one.id);
    assert.equal(await page.locator('.rp-title h1').innerText(), one.name);
    await go(page, '#/terv');
    assert.ok(await page.locator(`.slot a[href="#/recept/${one.id}"]`).count() > 0, 'a tervben megmarad');
    await go(page, '#/szakacskonyvek');
    assert.ok(await page.locator(`li a[href="#/recept/${one.id}"]`).count() > 0, 'a szakácskönyvben megmarad');
    await go(page, '#/menuk/olasz');
    await page.locator('.menu-saved').waitFor();
    assert.deepEqual(await page.locator('.menu-course select').evaluateAll((els) => els.map((e) => e.value)), own.map((r) => r.id));
    await go(page, '#/vendegmenu/olasz');
    assert.equal(await page.locator('.guest-courses li').count(), 3);
    await go(page, '#/receptek');
    await page.locator('#q').fill(one.name);
    await page.locator('.library-results .count').waitFor();
    await page.waitForTimeout(500);
    assert.equal(await page.locator(`.catalog-cards [href="#/recept/${one.id}"]`).count(), 0, 'a keresés nem adja a rejtett receptet');
    await page.locator('#recipe-favorites').click();
    await page.locator(`.catalog-cards [href="#/recept/${one.id}"]`).first().waitFor();
    await page.close();
  }

  // ---------- Be nem tölthető fotók: helykitöltő a törött kép helyett ----------
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 800 }, serviceWorkers: 'block' });
    await ctx.route('**/assets/img/**', (r) => r.abort());
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push(`fotó nélkül: ${e.message}`));
    for (const [route, placeholder] of [['#/receptek', '.rc-media .ph-none'], ['#/bar', '.drink-placeholder:not([hidden])']]) {
      await page.goto(base + route);
      await page.locator(placeholder).first().waitFor();
      await page.waitForFunction(() => ![...document.images].some((i) => !i.hidden && i.getAttribute('src')?.startsWith('assets/img/') && i.complete && !i.naturalWidth));
    }
    await ctx.close();
  }

  // ---------- A kezdőlap az italkatalógus előtt rajzol, és közben sem veszíti el a kedvenc italokat ----------
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 800 }, serviceWorkers: 'block' });
    await ctx.addInitScript(() => localStorage.setItem('etrend.v1', JSON.stringify({ v: 1, onboarded: true, favoriteDrinks: ['gin-tonic'] })));
    let release;
    const held = new Promise((r) => { release = r; });
    await ctx.route('**/data/drinks*.json', async (r) => { await held; await r.continue(); });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push(`késő italok: ${e.message}`));
    await page.goto(base);
    await page.locator('#hero-title').waitFor();
    await page.click('#today-water'); // mentés a katalógus megérkezése előtt
    assert.deepEqual((await state(page)).favoriteDrinks, ['gin-tonic']);
    await page.evaluate(() => { location.hash = '#/bar'; });
    release();
    await page.locator('.drink-cards > li').first().waitFor();
    await ctx.close();
  }

  // ---------- SPH-0043: axe-core, 0 szabálysértés kulcsnézeteken (világos/sötét, mobil/asztali) ----------
  {
    const axeSource = fs.readFileSync(path.join(__dirname, 'vendor', 'axe.min.js'), 'utf8');
    const axeRoutes = ['#/', '#/receptek', '#/recept/' + RECIPE.id, '#/terv', '#/konyha', '#/kamra', '#/lista', '#/naplo', '#/bar', '#/profil', '#/akademia', '#/ai', '#/elmeny', '#/pro', '#/kozosseg', '#/kereses', '#/elemzes', '#/mealprep', '#/adatkezeles', '#/impresszum'];
    for (const scheme of ['light', 'dark']) for (const width of [390, 1280]) {
      const ctx = await browser.newContext({ viewport: { width, height: 900 }, colorScheme: scheme, serviceWorkers: 'block', bypassCSP: true });
      const page = await ctx.newPage();
      for (const route of axeRoutes) {
        await page.goto(base + 'index.html' + route);
        await page.locator('main .page').waitFor();
        await page.evaluate(axeSource);
        const violations = await page.evaluate(async () => (await axe.run(document, { resultTypes: ['violations'] })).violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(' | ')}`));
        if (violations.length) errors.push(`axe ${scheme} ${width} ${route}: ${violations.join('; ')}`);
      }
      await ctx.close();
    }
  }

  { // SPH-0061: v2 mentés migrációja és a naptári hetek bejárása
    const pad = (n) => String(n).padStart(2, '0');
    const key = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    const at = (n) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7) + 7 * n); return key(d); };
    const slot = RECIPE.meals[0];
    const plan = Array.from({ length: 7 }, () => ({ reggeli: null, ebed: null, vacsora: null, snack: null }));
    plan[1][slot] = RECIPE.id;
    for (const width of [390, 1280]) {
      const page = await newPage({ width, height: 900 }, { storage: { v: 2, rev: 3, onboarded: true, weight: 72, plan } });
      const filled = () => page.locator('.week .slot:not(.slot-empty)').count();
      await go(page, '#/terv');
      let saved = await state(page);
      assert.equal(saved.v, 3);
      assert.equal(saved.weight, 72);
      assert.deepEqual(Object.keys(saved.plans), [at(0)]);
      assert.equal(saved.plans[at(0)][1][slot], RECIPE.id);
      assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('etrend.v1.backup.v2')).v), 2);
      assert.equal(await filled(), 1);
      assert.equal(await page.locator('.day.is-today').count(), 1);
      // következő hét: üres, nincs „ma”; az előző hét átmásolható
      await page.click('#week-next');
      assert.equal(await filled(), 0);
      assert.equal(await page.locator('.day.is-today').count(), 0);
      await page.click('#week-copyprev');
      assert.equal(await filled(), 1);
      assert.equal((await state(page)).plans[at(1)][1][slot], RECIPE.id);
      // a jövő heti módosítás nem érinti a mostanit
      await page.click(`.week [data-act=unpick][data-d="1"][data-s="${slot}"]`);
      assert.equal((await state(page)).plans[at(0)][1][slot], RECIPE.id);
      assert.equal((await state(page)).plans[at(1)], undefined);
      await page.click(`[data-act=pick][data-d="4"][data-s="${slot}"]`);
      await page.click(`#dlg [data-act=choose][data-id="${RECIPE.id}"]`);
      assert.equal((await state(page)).plans[at(1)][4][slot], RECIPE.id);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'a hétváltó nem okoz vízszintes görgetést');
      // a bevásárlólista a nézett hétről nyílik
      await page.locator('.plan-options summary').click();
      await page.click('[data-act=tolist]');
      await page.locator('#list-week-today').waitFor();
      assert.match(await page.locator('#main h1').innerText(), /^Bevásárlás: /);
      await page.click('#list-week-today');
      assert.match(await page.locator('#main h1').innerText(), /erre a hétre/);
      // nap nézetben a hétfőről visszalépve az előző hétre jutunk
      await go(page, '#/terv');
      await page.click('#week-today'); // a nézett (jövő) hét a navigáció után is megmaradt
      await page.click('#week-prev');
      assert.equal(await filled(), 0);
      await page.click('#week-today');
      assert.equal(await filled(), 1);
      await page.click('[data-act=set][data-k=planView][data-v=day]');
      for (let i = 0; i < 7; i++) await page.click('[data-act=planday][data-v="1"]');
      assert.doesNotMatch(await page.locator('.week-label').innerText(), /ez a hét/);
      await page.reload();
      await page.locator('#main h1').first().waitFor();
      saved = await state(page);
      assert.equal(saved.plans[at(1)][4][slot], RECIPE.id, 'újratöltés után is megvan');
      await page.context().close();
    }
  }

  { // „Minden adat törlése”: pillanatkép és biztonsági másolat sem marad
    const page = await newPage({ width: 390, height: 800 });
    await go(page, '#/profil');
    await page.evaluate(() => { localStorage.setItem('etrend.snapshots', JSON.stringify([{ at: '2026-01-01', data: '{}' }])); localStorage.setItem('etrend.v1.backup.v1', '{}'); });
    await page.locator('[data-act="reset"]').click();
    await page.waitForFunction(() => !localStorage.getItem('etrend.snapshots') && !localStorage.getItem('etrend.v1.backup.v1'));
    await page.context().close();
  }

  await browser.close();
  server.close();
  assert.deepEqual(errors, []);
  console.log('etrend böngészőteszt: rendben');
})().catch((e) => { console.error(e); process.exit(1); });
