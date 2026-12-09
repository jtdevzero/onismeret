// Böngészős végigjárás: minden nézet betölt, a fő folyamatok működnek, nincs konzolhiba és nincs külső kérés.
// Futtatás: node etrend/tests/browser.cjs  (a repó gyökerében telepített Playwrighttal)
const http = require('http');
const fs = require('fs');
const path = require('path');
const assert = require('assert/strict');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2' };

const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
});

async function openTab(page, tab) {
  const link = page.locator(`#nav a[data-tab="${tab}"]`);
  if (!(await link.isVisible())) await page.locator('#nav-more > summary').click();
  await link.click();
}

(async () => {
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  const errors = [];
  for (const vp of [{ width: 1280, height: 900 }, { width: 390, height: 800 }]) {
    const ctx = await browser.newContext({ viewport: vp });
    const page = await ctx.newPage();
    page.on('console', (m) => m.type() === 'error' && errors.push(`${vp.width}: ${m.text()}`));
    page.on('pageerror', (e) => errors.push(`${vp.width}: ${e.message}`));
    page.on('request', (r) => { if (!r.url().startsWith(base) && !r.url().startsWith('data:') && !r.url().startsWith('blob:')) errors.push(`külső kérés: ${r.url()}`); });
    page.on('response', (r) => r.status() >= 400 && errors.push(`${r.status()} ${r.url()}`));
    page.on('dialog', (d) => d.accept());
    const noOverflow = async (name) => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `vízszintes görgetés: ${name} @${vp.width}`);

    await page.goto(base);
    await page.waitForSelector('.week');
    await page.getByRole('heading', { name: 'Ma', exact: true }).waitFor();
    assert.ok(await page.locator('.today-meter').isVisible());
    const firstView = await page.evaluate(() => ({
      nav: document.querySelector('#nav').getBoundingClientRect().bottom,
      content: document.querySelector('.today-heading').getBoundingClientRect().top,
      image: document.querySelector('.today-hero-media')?.getBoundingClientRect().bottom,
      copy: document.querySelector('.today-hero-copy').getBoundingClientRect().top,
    }));
    assert.ok(firstView.nav <= firstView.content, 'a navigáció nem takarhatja a kezdőnézetet');
    if (firstView.image != null) assert.ok(firstView.image <= firstView.copy, 'a képet nem takarhatja el a vacsorakártya szövege');
    const recipeResults = async () => Number.parseInt(await page.locator('.library-results .count').innerText(), 10);
    assert.equal(await page.locator('.day').count(), 7);
    assert.equal(await page.locator('.slot-empty').count(), 28);
    assert.equal(await page.locator('.today-dinner-label').innerText(), 'Vacsoraötlet');
    const recipes = [...require('../data/recipes.json'), ...require('../data/recipes-extra.json')];
    const ingredients = Object.fromEntries(require('../data/ingredients.json').map((i) => [i.id, i]));
    await openTab(page, 'profil');
    await page.check('[data-k=allergens][data-v=hal]');
    await openTab(page, '');
    await page.waitForSelector('.today-hero');
    const suggested = await page.locator('#add-offer').getAttribute('data-id');
    const dinner = recipes.find((r) => r.id === suggested);
    assert.ok(dinner.meals.includes('vacsora'));
    assert.ok(dinner.items.every(([id]) => !ingredients[id].allergens.includes('hal')));
    await openTab(page, 'profil');
    await page.uncheck('[data-k=allergens][data-v=hal]');
    await openTab(page, '');
    await page.click('[data-act=todaypick]');
    await page.locator('#dlg[open] [data-act=choose]').first().waitFor();
    await page.locator('#dlg .dlg-h button').click();
    const firstOffer = await page.locator('.offer-link').getAttribute('href');
    await page.click('#next-offer');
    const secondOffer = await page.locator('.offer-link').getAttribute('href');
    assert.notEqual(secondOffer, firstOffer);
    await page.click('#add-offer');
    assert.equal(await page.locator('.slot-empty').count(), 27);
    assert.equal(await page.locator(`.day .slot a[href="${secondOffer}"]`).count(), 1);
    assert.equal(await page.locator('.today-dinner-label').innerText(), 'Mai vacsora');
    assert.equal(await page.locator('.offer-link').getAttribute('href'), secondOffer);

    await openTab(page, 'kamra');
    await page.check('[data-act=pantry][data-id=csirkemell]');
    await openTab(page, '');
    await page.click('#dinner-picker');
    await page.getByRole('dialog', { name: 'Vacsora a kamrából' }).waitFor();
    const alternatives = page.locator('#dlg [data-act=dinnerchoose]');
    const choice = alternatives.first(), replacement = await choice.getAttribute('data-id');
    assert.notEqual(`#/recept/${replacement}`, secondOffer);
    assert.match(await choice.innerText(), /alapanyag megvan/);
    assert.ok(await page.locator('#dlg .dinner-buy').first().count());
    await choice.click();
    assert.equal(await page.locator('.offer-link').getAttribute('href'), `#/recept/${replacement}`);
    assert.equal(await page.locator('.slot-empty').count(), 27);
    await page.reload();
    assert.equal(await page.locator('.offer-link').getAttribute('href'), `#/recept/${replacement}`);
    const missing = recipes.find((r) => r.id === replacement).items.find(([id]) => id !== 'csirkemell' && !ingredients[id].staple);
    assert.ok(missing);
    await openTab(page, 'lista');
    await page.locator(`.shop input[data-id="${missing[0]}"]`).waitFor();
    await openTab(page, 'kamra');
    await page.uncheck('[data-act=pantry][data-id=csirkemell]');
    await openTab(page, '');
    await page.locator('.today-meals [data-act=logplan]').click();
    await page.locator('.today-meals .today-done').waitFor();
    assert.ok(Number.parseInt(await page.locator('#today-kcal-logged').innerText(), 10) > 0);
    await page.click('#today-water');
    assert.match(await page.locator('.today-water b').innerText(), /0,25 l/);
    await page.locator('.today-log-link').click();
    await page.waitForSelector('.lgroups .shop li');
    assert.equal(await page.locator('.lgroups .shop li').count(), 1);
    assert.match(await page.locator('.water output').innerText(), /^1 \//);
    await page.click('[data-act=water][data-v="-1"]');
    await page.click('[data-act=logdel]');
    await openTab(page, '');
    await page.waitForSelector('#today-kcal-logged');
    assert.equal(await page.locator('#today-kcal-logged').innerText(), '0');
    const todayCard = await page.locator('[data-act=today]').getAttribute('aria-controls');
    await page.click('[data-act=today]');
    assert.equal(await page.evaluate(() => document.activeElement.id), todayCard);
    assert.ok(!(await page.locator('[data-act=reroll]').isVisible()));
    await page.locator('.plan-options > summary').click();
    assert.ok(await page.locator('[data-act=reroll]').isVisible());
    await page.locator('.plan-options > summary').click();
    await noOverflow('terv');

    // automatikus kitöltés, majd egy hely kézi cseréje
    await page.click('[data-act=auto]');
    assert.equal(await page.locator('.slot-empty').count(), 0);
    await page.locator('[data-act=unpick]').first().click();
    await page.locator('[data-act=pick]').first().click();
    await page.locator('#dlg [data-act=choose]').first().click();
    assert.equal(await page.locator('.slot-empty').count(), 0);
    await noOverflow('kitöltött terv');

    // Országmenük: országváltás, fogáscsere, párosítás és mentés.
    await openTab(page, 'receptek');
    await page.getByRole('link', { name: 'Országmenük' }).click();
    await page.selectOption('#menu-country', 'olasz');
    await page.getByRole('heading', { name: 'Olasz menü' }).waitFor();
    const menuSelects = page.locator('[data-form=countrymenu] select');
    const originalCourses = await menuSelects.evaluateAll((inputs) => inputs.map((input) => input.value));
    assert.equal(new Set(originalCourses).size, 3);
    await page.selectOption('#menu-starter', originalCourses[1]);
    const swapped = [originalCourses[1], originalCourses[0], originalCourses[2]];
    assert.deepEqual(await menuSelects.evaluateAll((inputs) => inputs.map((input) => input.value)), swapped);
    await page.getByRole('button', { name: 'Menü mentése' }).click();
    await page.getByText('Mentett menü', { exact: true }).waitFor();
    await page.locator('#nav-more > summary').click();
    await page.click('#theme-switch');
    await page.locator('html[data-theme=dark]').waitFor();
    await page.reload();
    await page.getByText('Mentett menü', { exact: true }).waitFor();
    assert.equal(await page.locator('html').getAttribute('data-theme'), 'dark');
    assert.deepEqual(await menuSelects.evaluateAll((inputs) => inputs.map((input) => input.value)), swapped);
    await page.getByRole('link', { name: 'Vendégmenü' }).click();
    await page.locator('#guest-title').fill('<b>Szombati asztal</b>');
    const amount = page.locator('#guest-shopping-content .guest-ingredients b').first();
    const originalAmount = await amount.innerText();
    await page.locator('#guest-count').fill('8');
    assert.notEqual(await amount.innerText(), originalAmount);
    await page.reload();
    assert.equal(await page.locator('#guest-count').inputValue(), '8');
    assert.equal(await page.locator('.guest-paper h1').innerText(), '<b>Szombati asztal</b>');
    assert.equal(await page.locator('.guest-paper h1 b').count(), 0);
    await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true }));
    await page.getByRole('button', { name: 'Lista másolása' }).click();
    assert.match(await page.locator('#guest-list-text').inputValue(), /8 fő/);
    await page.getByRole('button', { name: 'Menülink másolása' }).click();
    const inviteLink = await page.locator('#guest-link').inputValue();
    await page.evaluate(() => delete navigator.clipboard);
    const guest = await browser.newPage({ viewport: vp });
    await guest.goto(inviteLink);
    await guest.locator('.guest-courses').waitFor();
    assert.equal(await guest.locator('.guest-paper h1').innerText(), '<b>Szombati asztal</b>');
    assert.equal(await guest.locator('.guest-sidebar').count(), 0);
    assert.equal(await guest.locator('.guest-courses li').count(), 3);
    await guest.emulateMedia({ media: 'print' });
    assert.ok(await guest.locator('.guest-heading').isHidden());
    assert.ok(await guest.locator('.guest-print-drink').first().isVisible());
    await guest.emulateMedia({ media: 'screen' });
    await guest.locator('.guest-courses a').first().click();
    await guest.locator('.recipe .stepper output').waitFor();
    assert.equal(await guest.locator('.recipe .stepper output').innerText(), '8,00 adag');
    await guest.close();
    await noOverflow('vendégmenü');
    await page.goto(base + '#/menuk/olasz');
    await page.locator('.menu-pairings [data-act=drinkopen]').first().click();
    assert.equal(await page.locator('#dlg[open] [data-act=drank]').first().count(), 1);
    await page.locator('#dlg .dlg-h button').click();
    await noOverflow('esti országmenü');
    await page.locator('#nav-more > summary').click();
    await page.click('#theme-switch');
    await page.locator('html[data-theme=light]').waitFor();

    // receptek: keresés, szűrés, részletek, hozzáadás
    await openTab(page, 'receptek');
    await page.waitForSelector('.filters');
    const total = await recipeResults(), initialVisible = await page.locator('.card').count();
    assert.ok(total >= 262 && total > initialVisible);
    await page.selectOption('#sort', 'new');
    assert.equal(await page.locator('.catalog-cards .card a').first().getAttribute('href'), `#/recept/${recipes.at(-1).id}`);
    const tileFavorite = page.locator('.catalog-cards .tile-favorite').first();
    await tileFavorite.click();
    assert.equal(await tileFavorite.getAttribute('aria-pressed'), 'true');
    await page.click('#recipe-favorites');
    assert.equal(await page.locator('.catalog-cards .card').count(), 1);
    await tileFavorite.click();
    assert.equal(await page.locator('.catalog-cards .card').count(), 0);
    await page.click('#recipe-favorites');
    await page.selectOption('#sort', 'featured');
    await page.click('#collection-fotos');
    assert.equal(await recipeResults(), recipes.filter((recipe) => recipe.img).length);
    assert.equal(await page.locator('.catalog-cards .recipe-tile-text').count(), 0);
    await page.click('#collection-all');
    await page.click('#recipes-more');
    assert.equal(await page.locator('.card').count(), 2 * initialVisible);
    await page.click('#collection-gyors');
    assert.ok((await recipeResults()) < total);
    assert.ok((await page.locator('.card .recipe-tile-origin').allTextContents()).every((v) => +v.match(/(\d+) perc$/)?.[1] <= 20));
    await page.click('#collection-all');
    await page.fill('#q', 'cilbir');
    await page.locator('.card a[href="#/recept/cilbir-tojas"]').waitFor();
    await page.fill('#q', 'citromos kapros tokehal');
    await page.locator('.card a[href="#/recept/citromos-kaporos-tokehal"]').waitFor();
    await page.fill('#q', 'lazac');
    assert.ok((await recipeResults()) < total);
    assert.equal(await page.evaluate(() => document.activeElement.id), 'q');
    await noOverflow('receptek');
    const favoriteRecipe = await page.locator('.card a').first().getAttribute('href');
    await page.locator('.card a').first().click();
    await page.waitForSelector('.recipe .donut');
    assert.ok(await page.locator('.ings li').count() >= 2);
    assert.ok(await page.locator('.steps li').count() >= 2);
    await page.click('[data-act=serv][data-v="0.25"]');
    await page.click('[data-form=addplan] button');
    await noOverflow('recept');
    await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: base.slice(0, -1) });
    await page.click('[data-act=shareRecipe]');
    await page.getByText('A receptlink a vágólapra került.', { exact: true }).waitFor();
    assert.equal(await page.evaluate(() => navigator.clipboard.readText()), page.url());
    await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true }));
    await page.click('[data-act=shareRecipe]');
    assert.equal(await page.locator('#recipe-link').inputValue(), page.url());
    assert.equal(await page.locator('#recipe-link').getAttribute('readonly'), '');
    await page.evaluate(() => delete navigator.clipboard);
    await page.emulateMedia({ media: 'print' });
    assert.ok(await page.locator('.recipe-actions').isHidden());
    assert.ok(await page.locator('.recipe .ings').isVisible());
    assert.ok(await page.locator('.recipe .steps').isVisible());
    await page.emulateMedia({ media: 'screen' });
    const servings = await page.locator('.recipe .stepper output').innerText();
    await page.getByRole('button', { name: 'Főzőmód' }).click();
    assert.equal(await page.locator('.cook-mode progress').getAttribute('value'), '1');
    await page.locator('.cook-mode summary').click();
    assert.ok((await page.locator('.cook-mode summary').innerText()).includes(servings));
    await page.locator('.cook-ingredients input').first().check();
    await page.getByRole('button', { name: 'Következő lépés' }).click();
    assert.equal(await page.locator('.cook-mode progress').getAttribute('value'), '2');
    await page.getByRole('button', { name: 'Előző lépés' }).click();
    assert.equal(await page.locator('.cook-mode progress').getAttribute('value'), '1');
    await page.getByRole('button', { name: 'Következő lépés' }).click();
    await page.locator('#cook-minutes').fill('1');
    await page.getByRole('button', { name: 'Indítás', exact: true }).click();
    await page.locator('#cook-timer-display').waitFor();
    await page.reload();
    await page.getByRole('button', { name: 'Főzés folytatása' }).click();
    assert.equal(await page.locator('.cook-mode progress').getAttribute('value'), '2');
    assert.match(await page.locator('.cook-timer small').innerText(), /2\. lépés/);
    await page.locator('.cook-mode summary').click();
    assert.ok((await page.locator('.cook-mode summary').innerText()).includes(servings));
    assert.ok(await page.locator('.cook-ingredients input').first().isChecked());
    await page.click('[data-act=cookTimerClear]');
    await page.locator('#cook-minutes').waitFor();
    await page.click('#dlg .dlg-h button');
    await page.click('#recipe-favorite');
    assert.equal(await page.locator('#recipe-favorite').getAttribute('aria-pressed'), 'true');
    await page.reload();
    await page.locator('#recipe-favorite[aria-pressed=true]').waitFor();
    await openTab(page, 'receptek');
    await page.click('#recipe-favorites');
    assert.deepEqual(await page.locator('.catalog-cards .card a').evaluateAll((links) => links.map((link) => link.getAttribute('href'))), [favoriteRecipe]);
    await page.click('#recipe-favorites');

    // profil: allergén kizárása csökkenti a választható recepteket, és a tervből is kivesz
    await openTab(page, 'profil');
    await page.waitForSelector('.people');
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.selectOption('#appearance-theme', 'system');
    await page.locator('html[data-theme=dark]').waitFor();
    await page.emulateMedia({ colorScheme: 'light' });
    await page.locator('html[data-theme=light]').waitFor();
    await page.selectOption('#appearance-theme', 'light');
    await page.check('[data-k=allergens][data-v=tej]');
    await openTab(page, 'receptek');
    await page.waitForSelector('.filters');
    await page.fill('#q', '');
    assert.ok((await recipeResults()) < total);
    await noOverflow('profil');

    // „Amit nem szeretek”: egy alapanyag, majd egy egész kategória kizárása szűkíti a recepteket, és visszavonható
    await page.goto(base + '#/profil/izles');
    await page.waitForSelector('#izles');
    await page.check('#ban-lazac');
    await page.waitForSelector('#izles .tag-no');
    assert.equal(await page.evaluate(() => document.activeElement.id), 'ban-lazac');
    await page.click('[data-act=bancat][data-c=hus]');
    assert.ok(await page.isChecked('#ban-csirkemell'));
    await openTab(page, 'receptek');
    await page.waitForSelector('.filters');
    const afterBan = await recipeResults();
    assert.ok(afterBan > 0 && afterBan < total - 15, `kizárás után ${afterBan} recept`);
    await page.fill('#q', 'csirkemell');
    await page.waitForFunction(() => document.querySelectorAll('.card').length === 0);
    await page.goto(base + '#/profil/izles');
    await page.waitForSelector('#izles');
    await noOverflow('ízlés');
    await page.click('[data-act=banclear]');
    assert.equal(await page.locator('#izles input:checked').count(), 0);

    // konyhaválasztó: egy konyha szűkíti a listát, és a fejléc a konyha nevét mutatja
    await openTab(page, 'receptek');
    await page.waitForSelector('#recipe-country');
    await page.fill('#q', '');
    if (vp.width > 620) await page.click('.cuis [data-v=mexikoi]');
    else await page.selectOption('#recipe-country', 'mexikoi');
    await page.getByRole('heading', { name: 'Mexikói konyha' }).waitFor();
    const mexican = new Set(recipes.filter((recipe) => recipe.cuisine === 'mexikoi' && recipe.items.every(([id]) => !ingredients[id].allergens.includes('tej'))).map((recipe) => '#/recept/' + recipe.id));
    assert.equal(await recipeResults(), mexican.size);
    const visibleMexican = await page.locator('.card a[href^="#/recept/"]').evaluateAll((links) => links.map((link) => link.hash));
    assert.equal(visibleMexican.length, Math.min(mexican.size, 24));
    assert.ok(visibleMexican.every((hash) => mexican.has(hash)));
    assert.match(page.url(), /#\/receptek\/mexikoi$/);
    await page.selectOption('#recipe-country', 'nemet');
    assert.match(page.url(), /#\/receptek\/nemet$/);
    await page.reload();
    await page.getByRole('heading', { name: 'Német konyha' }).waitFor();
    assert.equal(await page.locator('#recipe-country').inputValue(), 'nemet');
    assert.equal(await page.locator('.card a[href="#/recept/nemet-marhatekercs"]').count(), 1);
    await page.selectOption('#recipe-country', 'mexikoi');
    assert.ok(await page.locator('.card').count() >= 5);
    await noOverflow('konyha');
    await page.locator('.card a').first().click();
    await page.waitForSelector('.drink');
    await page.click('.drink summary');
    assert.ok((await page.locator('.drink dd').first().innerText()).length > 3);
    assert.match(await page.locator('.pairing-tiles button').first().innerText(), /Alkoholmentes/);
    await page.locator('.pairing-tiles button').first().click();
    assert.equal(await page.locator('#dlg[open] [data-act=drank]').first().count(), 1);
    await page.locator('#dlg .dlg-h button').click();
    await page.click('[data-act=eat]');

    // napló: a recept oldaláról naplózott étel megjelenik, gyors bevitel és víz hozzáadható, törölhető
    await openTab(page, 'naplo');
    await page.waitForSelector('.weekbars');
    assert.equal(await page.locator('.lgroups .shop li').count(), 1);
    await page.click('[data-k=logTab][data-v=q]');
    await page.fill('[data-form=logquick] input[name=name]', '<i>Éttermi</i> ebéd');
    await page.fill('[data-form=logquick] input[name=kcal]', '650');
    await page.fill('[data-form=logquick] input[name=p]', '40');
    await page.click('[data-form=logquick] button');
    await page.waitForFunction(() => document.querySelectorAll('.lgroups .shop li').length === 2);
    assert.equal(await page.locator('.lgroups i').count(), 0);
    await page.click('[data-act=water][data-v="1"]');
    assert.match(await page.locator('.water output').innerText(), /^1 \//);
    await noOverflow('napló');
    await page.reload();
    await page.waitForSelector('.weekbars');
    assert.equal(await page.locator('.lgroups .shop li').count(), 2);
    await page.locator('[data-act=logdel]').first().click();
    assert.equal(await page.locator('.lgroups .shop li').count(), 1);
    await page.click('[data-act=logday][data-v="-1"]');
    assert.equal(await page.locator('.lgroups .shop li').count(), 0);
    await page.click('[data-act=logday][data-v="0"]');
    assert.equal(await page.locator('.lgroups .shop li').count(), 1);

    // bár: szűrés, véletlen ital, ital naplózása, bulikalkulátor, bulisnackek
    await openTab(page, 'bar');
    await page.waitForSelector('.drinkc');
    assert.deepEqual(await page.locator('#nav > a').evaluateAll((links) => links.map((link) => link.dataset.tab)), ['', 'receptek', 'bar', 'intelligence']);
    await page.click('.bar-hero-media');
    await page.getByRole('dialog', { name: 'Negroni' }).waitFor();
    await page.locator('#dlg .dlg-h button').click();
    await page.click('#tasting-gyumolcsos');
    assert.deepEqual(await page.locator('.tasting-drink strong').allTextContents(), ['Garibaldi', 'Feketeribizlis-citromos szóda']);
    await page.click('#tasting-gyomber');
    assert.deepEqual(await page.locator('.tasting-drink strong').allTextContents(), ['Moscow Mule', 'Gyömbéres-lime-os szóda']);
    await page.locator('.tasting-drink').last().click();
    await page.getByRole('dialog', { name: 'Gyömbéres-lime-os szóda' }).waitFor();
    await page.locator('#dlg .dlg-h button').click();
    assert.ok(await page.locator('.drink-cards .drinkc').count() >= 44);
    await page.selectOption('#bar-sort', 'kcal');
    const calories = await page.locator('.drink-cards .drink-tile-meta').allTextContents();
    const kcal = calories.map((value) => Number.parseInt(value, 10));
    assert.ok(kcal.length >= 40);
    assert.deepEqual(kcal, [...kcal].sort((a, b) => a - b));
    await page.click('[data-k=barKind][data-v=mentes]');
    await page.fill('#bar-query', 'nem létező ital');
    assert.equal(await page.locator('.drink-cards .drinkc').count(), 0);
    assert.ok(await page.locator('[data-act=randdrink]').isDisabled());
    await page.fill('#bar-query', 'hibiszkusztea lime-le');
    assert.equal(await page.locator('.drink-cards .drinkc').count(), 1);
    assert.equal(await page.locator('.drink-cards .drink-title').innerText(), 'Hibiszkuszos fizz');
    assert.equal(await page.evaluate(() => document.activeElement.id), 'bar-query');
    await page.click('[data-act=randdrink]');
    await page.getByRole('dialog', { name: 'Italajánló' }).waitFor();
    assert.equal(await page.locator('#dlg .drink-title').innerText(), 'Hibiszkuszos fizz');
    await page.click('#drink-favorite');
    assert.equal(await page.locator('#drink-favorite').getAttribute('aria-pressed'), 'true');
    await page.click('#dlg summary');
    await page.click('#dlg [data-act=drank][data-light="1"]');
    assert.equal(await page.locator('#dlg[open]').count(), 0);
    assert.match(await page.locator('#toast').innerText(), /Hibiszkuszos fizz \(könnyített\): 5 kcal/);
    await page.locator('.drink-cards [data-act=drinkopen]').click();
    await page.locator('#dlg [data-act=drinkphoto]').click();
    const photoDialog = page.getByRole('dialog', { name: 'Új kép' });
    await photoDialog.waitFor();
    const request = new URL(await photoDialog.getByRole('link', { name: /Kép kérése/ }).getAttribute('href'));
    assert.equal(request.hostname, 'chatgpt.com');
    assert.match(request.searchParams.get('q'), /Hibiszkuszos fizz/);
    await photoDialog.locator('#drink-photo-file').setInputFiles(path.join(ROOT, 'assets/img/ital-tom-collins.webp'));
    await photoDialog.getByText('A kép mentve.', { exact: true }).waitFor();
    assert.match(await photoDialog.locator('img').getAttribute('src'), /^data:image\/webp/);
    await page.reload();
    await page.click('#drink-favorites');
    assert.equal(await page.locator('.drink-cards .drinkc').count(), 1);
    await page.locator('.drink-cards [data-act=drinkopen][data-id=hibiszkuszos-fizz]').click();
    assert.equal(await page.locator('#drink-favorite').getAttribute('aria-pressed'), 'true');
    await page.locator('#dlg [data-act=drinkphoto]').click();
    assert.match(await photoDialog.locator('img').getAttribute('src'), /^data:image\/webp/);
    await photoDialog.locator('[data-act=photorestore]').click();
    await photoDialog.getByText('A katalóguskép visszaállt.', { exact: true }).waitFor();
    assert.ok(!(await photoDialog.locator('img').getAttribute('src'))?.startsWith('data:'));
    await photoDialog.getByRole('button', { name: 'Bezárás' }).click();
    await page.click('#drink-favorite');
    assert.equal(await page.locator('#dlg[open]').count(), 0);
    assert.equal(await page.locator('.drink-cards .drinkc').count(), 0);
    await page.click('#drink-favorites');
    await page.fill('#bar-query', '');
    await page.click('[data-k=barKind][data-v=""]');
    await page.click('[data-act=partyjump]');
    assert.equal(await page.evaluate(() => document.activeElement.id), 'bar-party');
    const before = await page.locator('.party .stat dd').first().innerText();
    await page.click('[data-act=party][data-k=guests][data-v="1"]');
    assert.notEqual(await page.locator('.party .stat dd').first().innerText(), before);
    await page.selectOption('#party-share', '0');
    assert.match(await page.locator('.party .stat').nth(1).innerText(), /0 \+ 35 pohár\s+0 üveg/);
    assert.ok(await page.locator('.cooklist li').count() >= 2);
    await noOverflow('bár');
    await page.click('[data-act=partytag]');
    await page.waitForSelector('#recipe-country');
    assert.ok(await page.locator('.card').count() >= 2);
    await page.locator('.recipe-refine > summary').click();
    await page.click('[data-k=tag][data-v=""]');
    await openTab(page, 'naplo');
    await page.waitForSelector('.weekbars');
    assert.equal(await page.locator('.lgroups .shop li').count(), 2);
    assert.match(await page.locator('.lgroups').innerText(), /Hibiszkuszos fizz \(könnyített\)/);

    // kamra és tányér
    await openTab(page, 'kamra');
    await page.waitForSelector('.cats');
    await page.check('[data-act=pantry][data-id=csirkemell]');
    await page.check('[data-act=pantry][data-id=brokkoli]');
    assert.ok(await page.locator('.cooklist li').count() >= 1);
    await noOverflow('kamra');
    await page.goto(base + '#/tanyer');
    await page.waitForSelector('[data-form=plateadd]');
    await page.selectOption('[data-form=plateadd] select', 'csirkemell');
    await page.fill('[data-form=plateadd] input[name=g]', '200');
    await page.click('[data-form=plateadd] button');
    await page.fill('[data-form=platesave] input[name=name]', 'Teszt <b>tányér</b>');
    await page.check('[data-form=platesave] input[value=snack]');
    await page.reload();
    await page.waitForSelector('[data-form=platesave]');
    assert.equal(await page.locator('[data-form=platesave] input[name=name]').inputValue(), 'Teszt <b>tányér</b>');
    assert.equal(await page.locator('[data-act=plateg]').inputValue(), '200');
    assert.ok(await page.isChecked('[data-form=platesave] input[value=snack]'));
    await page.click('[data-form=platesave] button');
    await page.waitForSelector('.recipe');
    assert.equal(await page.locator('.recipe h1').innerText(), 'Teszt <b>tányér</b>');
    assert.equal(await page.locator('[data-act=shareRecipe]').count(), 0);
    assert.ok(await page.locator('.recipe [data-act=print]').isVisible());
    assert.equal(await page.locator('.recipe h1 b').count(), 0);

    // Pótoljuk a kizárások miatt kiürült tervhelyeket, majd a kitöltött tervből ellenőrizzük a listát.
    await openTab(page, '');
    await page.click('[data-act=auto]');
    assert.equal(await page.locator('.slot-empty').count(), 0);
    // bevásárlólista: van tétel, a kamrában lévő nem a megveendők között van, a pipa megmarad újratöltés után
    await openTab(page, 'lista');
    await page.getByRole('heading', { name: 'Amit erre a hétre venni kell' }).waitFor();
    assert.ok(await page.locator('.shop li').count() >= 10);
    assert.equal(await page.locator('.shop [data-id=csirkemell]').count(), 0);
    await page.locator('.shop input[type=checkbox]').first().check();
    await noOverflow('lista');
    await page.reload();
    await page.waitForSelector('.shop');
    assert.equal(await page.locator('.shop .is-done').count(), 1);
    await ctx.close();
  }

  // Prémium stúdiók: navigáció és elrendezés mindkét témában, három képernyőméreten.
  const studios = {
    mealprep: 'Heti főzési előkészületek', kamra: 'Mi van otthon?', professional: 'Receptönköltség és árazás',
    social: 'Főzzünk együtt', intelligence: 'Sparhelt Intelligence', budgetchef: 'Budget Chef', leftover: 'Leftover Chef',
    shoppingoptimizer: 'Shopping Optimizer', family: 'Family Kitchen', idozitok: 'Főzési időzítők',
    szakacskonyvek: 'Saját szakácskönyvek', szezon: 'Szezonális konyha', magazin: 'Sparhelt Journal',
    remix: 'Recipe Remix', academy: 'Kitchen Academy', etterem: 'Restaurant at Home', foodmatch: 'Food Match',
    datenight: 'Date Night', gasztro: 'Gasztroútlevél', vendegmenu: 'Vendégmenü', bbq: 'BBQ Master',
    breakfast: 'Breakfast Club', street: 'Street Food', dessert: 'Dessert Studio', sauces: 'Sauce Library',
    coffee: 'Coffee Lab', homebar: 'Home Bar', bar: 'Itallap',
  };
  for (const width of [360, 768, 1280]) {
    const premium = await browser.newPage({ viewport: { width, height: 900 } });
    premium.on('pageerror', (error) => errors.push(`stúdió ${width}: ${error.message}`));
    await premium.goto(base);
    await premium.locator('#nav-more > summary').click();
    assert.deepEqual(await premium.locator('.nav-panel section h2').allTextContents(),
      ['Discover', 'Intelligence', 'Planner', 'Experience', 'Bar', 'Academy', 'Professional', 'Social']);
    assert.ok(await premium.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    await openTab(premium, 'premium');
    await premium.getByRole('heading', { name: 'Konyhai stúdiók', exact: true }).waitFor();
    assert.deepEqual(await premium.locator('.studio-nav a').evaluateAll((links) => links.map((link) => link.hash.slice(2))), Object.keys(studios));
    for (const scheme of ['light', 'dark']) {
      await openTab(premium, 'profil');
      await premium.locator('#appearance-theme').selectOption('system');
      await premium.emulateMedia({ colorScheme: scheme });
      await premium.locator(`html[data-theme="${scheme}"]`).waitFor();
      for (const [route, heading] of Object.entries(studios)) {
        await premium.goto(base + '#/' + route);
        await premium.locator('main h1').filter({ hasText: heading }).waitFor();
        assert.ok(await premium.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${route}, ${scheme}, ${width}px`);
      }
    }
    await premium.close();
  }

  const studio = await browser.newPage();
  studio.on('pageerror', (error) => errors.push(`stúdió: ${error.message}`));
  studio.on('dialog', (dialog) => dialog.accept());
  await studio.addInitScript(() => {
    if (localStorage.getItem('etrend.v1')) return;
    const plan = Array.from({ length: 7 }, () => ({}));
    plan[0].ebed = 'csirke-brokkoli';
    localStorage.setItem('etrend.v1', JSON.stringify({ v: 1, people: [{ share: 1 }], plan, pantry: ['csirkemell'] }));
    localStorage.setItem('etrend-premium-cookbooks-v1', JSON.stringify([{ name: 'Korábbi könyv', ids: ['csirke-brokkoli'] }]));
  });
  await studio.goto(base + '#/kamra');
  const grams = studio.locator('[data-act=stockgrams][data-id=csirkemell]');
  await grams.fill('25');
  await studio.getByRole('link', { name: 'Meal Prep Studio' }).click();
  await studio.getByRole('heading', { name: 'Heti főzési előkészületek' }).waitFor();
  assert.match(await studio.getByText('beszerzendő: 155 g').innerText(), /Csirkemell/);
  await openTab(studio, 'lista');
  assert.match(await studio.locator('.shop li').filter({ has: studio.locator('[data-id=csirkemell]') }).innerText(), /155 g/);
  await openTab(studio, 'kamra');
  assert.equal(await grams.inputValue(), '25');
  const expiry = studio.locator('[data-act=stockexpiry][data-id=csirkemell]');
  await expiry.fill('2000-01-01');
  await expiry.press('Tab');
  await studio.locator('.stock-expiry-warning').waitFor();
  await studio.getByRole('link', { name: 'Meal Prep Studio' }).click();
  await studio.getByText('beszerzendő: 180 g').waitFor();
  await studio.goto(base + '#/intelligence');
  await studio.getByRole('heading', { name: 'Heti jelentés' }).waitFor();
  await studio.locator('#intelligence-stations').selectOption('2');
  await studio.getByText(/Párhuzamos előkészítés: kb./).waitFor();
  await studio.getByText('Készlet-előrejelzés és kiszerelések').click();
  assert.match(await studio.getByRole('row').filter({ hasText: 'Csirkemell' }).innerText(), /180,0 g/);
  const waste = studio.locator('[data-intelligence=waste]');
  await waste.locator('[name=ingredient]').selectOption('brokkoli');
  await waste.locator('[name=grams]').fill('125');
  await waste.getByRole('button', { name: 'Pazarlás rögzítése' }).click();
  await studio.getByText(/Brokkoli · 125,0 g/).waitFor();
  await studio.reload();
  await studio.getByText(/Brokkoli · 125,0 g/).waitFor();
  await studio.getByRole('button', { name: 'Tétel törlése' }).click();
  assert.equal(await studio.getByText(/Brokkoli · 125,0 g/).count(), 0);
  await studio.locator('#intelligence-check [name=recipe]').selectOption('csirke-brokkoli');
  await studio.locator('#intelligence-check button').click();
  await studio.locator('#intelligence-result').getByText(/Számított tápérték adagonként/).waitFor();
  await studio.goto(base + '#/shoppingoptimizer');
  await studio.getByRole('heading', { name: 'Szezonális, olcsóbb fogások a heti tervhez' }).waitFor();
  await studio.locator('[data-shopping-swap]').first().click();
  await studio.getByText('A cserét elmentettem a heti tervben.', { exact: true }).waitFor();
  await studio.reload();
  assert.notEqual(await studio.evaluate(() => JSON.parse(localStorage.getItem('etrend.v1')).plan[0].ebed), 'csirke-brokkoli');


  await studio.goto(base + '#/professional');
  const supplier = studio.locator('#professional-supplier');
  await supplier.locator('[name=supplier]').fill('Teszt piac');
  await supplier.locator('[name=ingredient]').selectOption('csirkemell');
  await supplier.locator('[name=grams]').fill('500');
  await supplier.locator('[name=price]').fill('1270');
  await supplier.locator('[name=basis]').selectOption('gross');
  await supplier.locator('[name=vat]').fill('27');
  await supplier.getByRole('button', { name: 'Ár rögzítése' }).click();
  const supplierRow = studio.getByRole('row').filter({ hasText: 'Teszt piac' });
  assert.match(await supplierRow.innerText(), /2000,00 Ft \/ kg/);
  const history = studio.locator('[data-pro-action=history]');
  await history.locator('[name=ingredient]').selectOption('csirkemell');
  await history.getByRole('button', { name: 'Grafikon megjelenítése' }).click();
  assert.equal(await history.locator('meter').getAttribute('value'), '2000');
  const calculator = studio.locator('#professional-form');
  await calculator.locator('[name=recipe]').selectOption('csirke-brokkoli');
  await calculator.locator('[name=priceSource]').selectOption('supplier-only');
  await calculator.getByRole('button', { name: 'Kalkuláció' }).click();
  await studio.getByText('A teljes önköltséghez hiányzik egy vagy több nettó beszállítói ár.').waitFor();
  await calculator.locator('[name=priceSource]').selectOption('supplier');
  await calculator.locator('[name=loss]').fill('10');
  await calculator.getByRole('button', { name: 'Kalkuláció' }).click();
  await studio.locator('#professional-result').getByText('Bruttó eladási ár / adag').waitFor();
  assert.match(await studio.locator('#professional-tech-sheet').innerText(), /szükséges 1,80 kg,\s+beszerzendő 2 kg/);
  await studio.evaluate(() => { window.print = () => { window.testPrintSection = document.body.dataset.printSection; }; });
  await studio.getByRole('button', { name: 'Technológiai lap nyomtatása' }).click();
  assert.equal(await studio.evaluate(() => window.testPrintSection), 'professional-tech-sheet');
  const workStep = studio.locator('[data-pro-action=workflow]').first();
  await workStep.locator('[name=state]').selectOption('active');
  await workStep.locator('[name=minutes]').fill('8');
  await workStep.getByRole('button', { name: 'Lépés mentése' }).click();
  await workStep.getByText('Elmentve. Kb. 8 perc van hátra.').waitFor();
  await calculator.getByRole('button', { name: 'Kalkuláció' }).click();
  assert.equal(await workStep.locator('[name=state]').inputValue(), 'active');
  assert.equal(await workStep.locator('[name=minutes]').inputValue(), '8');

  const menu = studio.locator('#professional-menu');
  await menu.locator('[name=title]').fill('Teszt étlap');
  await menu.locator('[name=recipes]').selectOption(['csirke-brokkoli', 'spenotos-omlett']);
  await menu.getByRole('button', { name: 'Étlap mentése' }).click();
  await studio.reload();
  await studio.getByRole('button', { name: 'Teszt étlap' }).click();
  await studio.getByRole('columnheader', { name: 'Csillagfürt' }).waitFor();
  assert.equal(await studio.locator('#professional-print-menu th[scope=col]').count(), 15);
  await studio.evaluate(() => { document.body.dataset.printSection = 'professional-print-menu'; });
  await studio.emulateMedia({ media: 'print' });
  assert.equal(await studio.locator('.professional-matrix').isVisible(), false);
  assert.equal(await studio.locator('.professional-allergen-print section').count(), 2);
  assert.ok(await studio.locator('.professional-allergen-print section').first().isVisible());
  assert.match(await studio.locator('.professional-allergen-print').innerText(), /Csillagfürt/);
  await studio.emulateMedia({ media: 'screen' });
  await studio.evaluate(() => { delete document.body.dataset.printSection; });

  await supplierRow.getByRole('button', { name: 'Szerkesztés' }).click();
  await supplier.locator('[name=price]').fill('2540');
  await supplier.getByRole('button', { name: 'Ár módosítása' }).click();
  assert.match(await supplierRow.innerText(), /4000,00 Ft \/ kg/);
  await supplierRow.getByRole('button', { name: 'Törlés' }).click();
  await studio.getByText('Még nincs ár az árnaplóban.').waitFor();
  await studio.goto(base + '#/academy');
  await studio.getByText('Mise en place', { exact: true }).click();
  const lesson = studio.locator('[data-academy=mise-en-place]');
  await lesson.locator('[value="1"]').check();
  await lesson.getByRole('button', { name: 'Válasz ellenőrzése' }).click();
  await lesson.getByText('Olvasd át újra a leckét, majd próbálkozz ismét.').waitFor();
  await lesson.locator('[value="0"]').check();
  await lesson.getByRole('button', { name: 'Válasz ellenőrzése' }).click();
  await studio.getByText('1 / 10 lecke teljesítve').waitFor();
  await studio.reload();
  await studio.getByText('1 / 10 lecke teljesítve').waitFor();
  await studio.goto(base + '#/sauces');
  const sauce = studio.locator('section').filter({ has: studio.getByRole('heading', { name: 'Citromos tahiniöntet' }) });
  await sauce.getByText('Víz · 35 ml').waitFor();
  await sauce.locator('[data-sauce]').fill('8');
  await sauce.locator('[data-sauce]').press('Tab');
  await sauce.getByText('Víz · 70 ml').waitFor();
  await studio.goto(base + '#/idozitok');
  await studio.locator('#kt-name').fill('Sütő');
  await studio.locator('#kt-add').click();
  await studio.locator('#kt-name').fill('Tűzhely');
  await studio.locator('#kt-add').click();
  const timer = studio.getByRole('button', { name: 'Sütő törlése' });
  await timer.focus();
  await studio.waitForFunction(() => document.querySelector('#kt-time-1')?.textContent?.startsWith('9:'));
  assert.ok(await timer.evaluate((button) => document.activeElement === button));
  await studio.goto(base + '#/premium');
  await studio.getByRole('link', { name: 'Főzési időzítők' }).click();
  await timer.waitFor();
  assert.equal(await studio.getByRole('timer').count(), 2);
  await timer.click();
  assert.equal(await studio.getByRole('timer').count(), 1);
  await studio.goto(base + '#/szakacskonyvek');
  await studio.getByRole('heading', { name: 'Korábbi könyv' }).waitFor();
  await studio.locator('#cb-name').fill('Heti kedvencek');
  await studio.locator('#cb-create').click();
  await studio.locator('#cb-select-1').selectOption('csirke-brokkoli');
  await studio.locator('[data-cb-add="1"]').click();
  await studio.reload();
  await studio.locator('[data-cb-remove="1"][data-cb-id="csirke-brokkoli"]').waitFor();
  await studio.locator('[data-cb-print="1"]').click();
  await studio.locator('#cookbook-document h2').getByText('Heti kedvencek').waitFor();
  await studio.locator('#cookbook-document').getByText('Hozzávalók egy adaghoz', { exact: false }).waitFor();
  await studio.getByRole('button', { name: 'Előnézet bezárása' }).click();

  await studio.locator('[data-cb-remove="1"]').click();
  assert.equal(await studio.locator('[data-cb-remove="1"]').count(), 0);
  await studio.goto(base + '#/etterem');
  const used = new Set();
  for (const i of [0, 1, 2]) {
    const course = studio.locator('#rh-course-' + i);
    await course.waitFor();
    const options = await course.locator('option').evaluateAll((elements) => elements.map((option) => option.value));
    const id = options.find((value) => value && !used.has(value));
    assert.ok(id);
    used.add(id);
    await course.selectOption(id);
  }
  await studio.locator('#rh-build').click();
  assert.equal(await studio.locator('#rh-result ol a').count(), 3);
  assert.ok(await studio.locator('#rh-result ul li').count() > 0);
  await studio.goto(base + '#/foodmatch');
  const firstOption = studio.locator('[data-fm]').first();
  const matchingId = await firstOption.getAttribute('data-fm');
  await firstOption.check();
  await studio.locator('#fm-next').click();
  await studio.locator(`[data-fm="${matchingId}"]`).check();
  await studio.locator('#fm-result').click();
  await studio.locator(`#fm-panel a[href="#/recept/${matchingId}"]`).waitFor();
  await studio.goto(base + '#/budgetchef');
  await studio.locator('#bc-limit').fill('1');
  await studio.locator('#bc-filter').click();
  await studio.getByText('Nincs megfelelő találat.').waitFor();
  await studio.goto(base + '#/gasztro');
  await studio.locator('[data-passport=olasz]').check();
  await studio.reload();
  assert.ok(await studio.locator('[data-passport=olasz]').isChecked());
  await studio.goto(base + '#/atlasz');
  await studio.getByRole('heading', { name: 'Gasztronómiai atlasz' }).waitFor();
  assert.equal(await studio.locator('.atlas-map a').count(), 22);
  await studio.locator('.atlas-map a[aria-label="Olaszország"]').press('Enter');
  await studio.getByRole('heading', { name: 'Olaszország' }).waitFor();
  assert.equal(await studio.getByRole('link', { name: 'Receptek megnyitása' }).getAttribute('href'), '#/receptek/olasz');
  await studio.goto(base + '#/menustudio/dining');
  const menuStudio = studio.locator('[data-experience-form]');
  assert.equal(await menuStudio.locator('[name=recipe]').count(), 5);
  await menuStudio.locator('[name=count]').selectOption('7');
  assert.equal(await menuStudio.locator('[name=recipe]').count(), 7);
  await menuStudio.locator('[name=title]').fill('Hétfogásos próba');
  await menuStudio.getByRole('button', { name: 'Menü mentése' }).click();
  await studio.locator('#experience-print').getByRole('heading', { name: 'Hétfogásos próba' }).waitFor();
  await studio.reload();
  await studio.getByRole('button', { name: 'Hétfogásos próba', exact: true }).click();
  assert.equal(await studio.locator('#experience-print > ol li').count(), 7);
  await studio.getByRole('link', { name: 'Degusztációs menü', exact: true }).click();
  await studio.getByRole('heading', { name: 'Degusztációs menü', exact: true }).waitFor();
  assert.equal(await menuStudio.locator('[name=scale]').inputValue(), '0.5');
  for (const studioName of ['Brunch Studio', 'Street Food Festival', 'Ünnepi menük']) {
    await studio.getByRole('link', { name: studioName, exact: true }).click();
    await studio.getByRole('heading', { name: studioName, exact: true }).waitFor();
    await menuStudio.getByRole('button', { name: 'Menü előnézete' }).click();
    assert.equal(await studio.locator('#experience-print > ol li').count(), 3);
  }
  await studio.goto(base + '#/homebar');
  await studio.locator('[data-bar-stock=gin]').check();
  await studio.getByText('Tom Collins', { exact: true }).waitFor();
  await studio.goto(base + '#/remix');
  const remix = studio.locator('#remix-base');
  await remix.selectOption('csirke-brokkoli');
  await studio.locator('#remix-find').click();
  assert.equal(await studio.locator('#remix-results a').count(), 12);
  await studio.goto(base + '#/receptek');
  await studio.locator('#q').fill('csirkemlel brokkoli');
  await studio.locator('.catalog-cards [href="#/recept/csirke-brokkoli"]').waitFor();
  await studio.close();

  const photoPage = await browser.newPage({ serviceWorkers: 'block' });
  await photoPage.goto(base + '#/recept/csirke-brokkoli');
  const cover = photoPage.locator('.recipe-masthead-photo');
  const image = await cover.getAttribute('src');
  await photoPage.locator('#recipe-photo-file').setInputFiles(path.join(ROOT, 'assets/img/csirke-brokkoli.webp'));
  await photoPage.locator('.recipe-masthead-photo[src^="data:image/"]').waitFor();
  await photoPage.reload();
  await photoPage.locator('.recipe-masthead-photo[src^="data:image/"]').waitFor();
  await photoPage.getByRole('button', { name: 'Saját fotó eltávolítása' }).click();
  await photoPage.locator(`.recipe-masthead-photo[src="${image}"]`).waitFor();
  const illustrated = [...require('../data/recipes.json'), ...require('../data/recipes-extra.json')]
    .filter((recipe) => recipe.img?.origin === 'ai').map((recipe) => recipe.id);
  assert.ok(illustrated.length >= 10);
  for (const id of illustrated) {
    await photoPage.goto(base + '#/recept/' + id);
    await photoPage.getByText('AI-generált ételillusztráció · OpenAI').waitFor();
    await photoPage.waitForFunction(() => document.querySelector('.recipe-masthead-photo')?.naturalWidth > 0);
    assert.ok(await cover.getAttribute('alt'));
    assert.match(await cover.getAttribute('srcset'), /480w.*960w/);
  }
  await photoPage.route('**/assets/img/caprese-csirke*.webp', (route) => route.abort());
  await photoPage.goto(base + '#/recept/caprese-csirke');
  await photoPage.getByRole('heading', { name: 'Caprese csirkemell', exact: true }).waitFor();
  await cover.waitFor({ state: 'detached' });
  assert.equal(await photoPage.locator('.recipe-cover-photo').count(), 0);
  await photoPage.goto(base + '#/online');
  await photoPage.getByRole('heading', { name: 'Szerveres stúdió' }).waitFor();
  assert.ok(await photoPage.getByRole('button', { name: 'Receptötlet kérése' }).isDisabled());
  assert.ok(await photoPage.getByRole('button', { name: 'Étlap beolvasása' }).isDisabled());
  await photoPage.getByRole('button', { name: 'Új háztartási kód' }).click();
  assert.match(await photoPage.locator('[name=code]').inputValue(), /^[A-Za-z0-9_-]{43}$/);
  await photoPage.close();

  // A valódi Worker végpont és a receptből mentett saját étel összekapcsolása tesztoldallal.
  const workerOrigin = 'https://etrend-worker.example';
  const upstreamOrigin = 'https://recept.example';
  const { createWorker, Household } = await import('../worker/index.mjs');
  const recipe = {
    '@type': 'Recipe', name: 'Saját importált tesztrecept', totalTime: 'PT15M',
    recipeIngredient: ['150 g csirkemell', '90 g brokkoli'],
    recipeInstructions: [{ text: 'Süsd teljesen át a csirkét.' }, { text: 'Párold meg a brokkolit.' }],
  };
  const worker = createWorker(async (url, init) => {
    if (url.startsWith('https://world.openfoodfacts.org/')) return Response.json({ product: { product_name: 'Teszt mogyorókrém', quantity: '350 g' } });
    if (url === 'https://api.openai.com/v1/chat/completions') {
      const sent = JSON.parse(init.body);
      const response = sent.response_format.json_schema.name === 'menu_photo'
        ? { dishes: ['Hagymaleves'], uncertainty: 'Az apró betűk nem olvashatóak.' }
        : sent.response_format.json_schema.name === 'fridge_photo'
          ? { ingredients: ['Brokkoli'], uncertainty: 'A fiók takarásban van.' }
          : { summary: '<b>AI javaslat</b>', actions: ['Ellenőrizd a hozzávalókat.'] };
      return Response.json({ choices: [{ message: { content: JSON.stringify(response) } }] });
    }

    assert.equal(url, upstreamOrigin + '/recept');
    return new Response(`<script type="application/ld+json">${JSON.stringify(recipe)}</script>`, {
      headers: { 'Content-Type': 'text/html' },
    });
  });
  const integrated = await browser.newPage({ serviceWorkers: 'block' });
  await integrated.route(base + 'data/backend.json', (route) => route.fulfill({ json: { origin: workerOrigin } }));
  await integrated.route(base, (route) => route.fulfill({
    contentType: TYPES['.html'],
    body: fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').replace("connect-src 'self';", "connect-src 'self' " + workerOrigin + ';'),
  }));
  await integrated.route(workerOrigin + '/**', async (route) => {
    const incoming = route.request();
    const response = await worker.fetch(new Request(incoming.url(), {
      method: incoming.method(),
      headers: await incoming.allHeaders(),
      ...(incoming.postData() ? { body: incoming.postData() } : {}),
    }), {
      APP_ACCESS_KEY: 'test-fixture-credential', ALLOWED_ORIGINS: new URL(base).origin,
      OPENAI_API_KEY: 'test-provider-secret', MODEL: 'test-multimodal-model',
      IMPORT_HOSTS: 'recept.example', LIMITER: { limit: async () => ({ success: true }) },
    });
    await route.fulfill({ status: response.status, headers: Object.fromEntries(response.headers), body: await response.text() });
  });
  await integrated.goto(base + '#/online');
  const menuPhoto = integrated.locator('[data-cloud=menu]');
  await menuPhoto.locator('[name=photo]').setInputFiles(path.join(ROOT, 'assets/img/csirke-brokkoli.webp'));
  await menuPhoto.locator('[name=access]').fill('test-fixture-credential');
  await menuPhoto.getByRole('button', { name: 'Étlap beolvasása' }).click();
  await integrated.locator('#cloud-menu-result').getByText('Hagymaleves').waitFor();
  const fridge = integrated.locator('[data-cloud=fridge]');
  await fridge.locator('[name=photo]').setInputFiles(path.join(ROOT, 'assets/img/csirke-brokkoli.webp'));
  await fridge.locator('[name=access]').fill('test-fixture-credential');
  await fridge.getByRole('button', { name: 'Alapanyagok felismerése' }).click();
  const confirmFridge = integrated.locator('[data-cloud=save-fridge]');
  await confirmFridge.locator('[name=ingredient]').selectOption('brokkoli');
  assert.ok(!(await integrated.evaluate(() => JSON.parse(localStorage.getItem('etrend.v1') || '{}').pantry?.includes('brokkoli'))));
  await confirmFridge.getByRole('button', { name: 'Jóváhagyott tételek a kamrába' }).click();
  assert.ok(await integrated.evaluate(() => JSON.parse(localStorage.getItem('etrend.v1')).pantry.includes('brokkoli')));
  const barcode = integrated.locator('[data-cloud=barcode]');
  await barcode.locator('[name=barcode]').fill('3017620422003');
  await barcode.locator('[name=access]').fill('test-fixture-credential');
  await barcode.getByRole('button', { name: 'Termék keresése' }).click();
  await integrated.locator('#cloud-barcode-result').getByText('Teszt mogyorókrém', { exact: true }).waitFor();

  await integrated.goto(base + '#/intelligence');
  await integrated.getByText('AI receptáttekintés', { exact: true }).click();
  const review = integrated.locator('[data-cloud=quality]');
  await review.locator('[name=recipe]').selectOption('csirke-brokkoli');
  await review.locator('[name=access]').fill('test-fixture-credential');
  await review.getByRole('button', { name: 'AI-elemzés kérése' }).click();
  await integrated.locator('#cloud-quality-result').getByText('<b>AI javaslat</b>', { exact: true }).waitFor();
  assert.equal(await integrated.locator('#cloud-quality-result b').count(), 0);
  await integrated.goto(base + '#/online');
  const importForm = integrated.locator('[data-cloud=import]');
  await importForm.locator('[name=url]').fill(upstreamOrigin + '/recept');
  await importForm.locator('[name=access]').fill('test-fixture-credential');
  await importForm.getByRole('button', { name: 'Recept beolvasása' }).click();
  const imported = integrated.locator('[data-cloud=save-import]');
  await imported.locator('[name=ingredient]').nth(0).selectOption('csirkemell');
  await imported.locator('[name=grams]').nth(0).fill('150');
  await imported.locator('[name=ingredient]').nth(1).selectOption('brokkoli');
  await imported.locator('[name=grams]').nth(1).fill('90');
  await imported.getByRole('button', { name: 'Importált saját recept mentése' }).click();
  await integrated.getByRole('heading', { name: recipe.name }).waitFor();
  await integrated.reload();
  await integrated.getByText('Párold meg a brokkolit.').waitFor();
  assert.equal(await integrated.getByRole('link', { name: 'Importált recept forrása' }).getAttribute('href'), upstreamOrigin + '/recept');
  await integrated.getByRole('button', { name: 'Főzőmód' }).click();
  await integrated.locator('#cook-mode-step').waitFor();
  await integrated.getByRole('button', { name: 'Következő lépés' }).click();
  await integrated.reload();
  await integrated.getByRole('button', { name: 'Főzés folytatása' }).click();
  await integrated.locator('.cook-mode progress[value="2"]').waitFor();
  assert.equal(await integrated.locator('#cook-mode-step').innerText(), 'Párold meg a brokkolit.');
  await integrated.close();

  // Két elkülönített eszköz a közös Worker útvonalakon, ugyanazzal a tárolóval.
  const groups = new Map();
  const house = (id) => {
    if (!groups.has(id)) {
      const records = new Map();
      const storage = { get: (key) => structuredClone(records.get(key)),
        put: (key, value) => records.set(key, structuredClone(value)),
        transaction: (callback) => callback(storage) };
      groups.set(id, new Household({ storage }));
    }
    return groups.get(id);
  };
  async function groupDevice(width) {
    const context = await browser.newContext({ viewport: { width, height: 900 }, serviceWorkers: 'block' });
    const page = await context.newPage();
    page.on('pageerror', (error) => errors.push('csoport: ' + error.message));
    await page.route(base + 'data/backend.json', (route) => route.fulfill({ json: { origin: workerOrigin } }));
    await page.route(base, (route) => route.fulfill({ contentType: TYPES['.html'],
      body: fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').replace("connect-src 'self';", "connect-src 'self' " + workerOrigin + ';') }));
    await page.route(workerOrigin + '/**', async (route) => {
      const incoming = route.request();
      const response = await worker.fetch(new Request(incoming.url(), {
        method: incoming.method(), headers: await incoming.allHeaders(),
        ...(incoming.postData() ? { body: incoming.postData() } : {}),
      }), { APP_ACCESS_KEY: 'test-fixture-credential', ALLOWED_ORIGINS: new URL(base).origin,
        LIMITER: { limit: async () => ({ success: true }) }, HOUSEHOLDS: { idFromName: (id) => id, get: house } });
      await route.fulfill({ status: response.status, headers: Object.fromEntries(response.headers), body: await response.text() });
    });
    return { page, context, workspace: page.locator('#group-workspace') };
  }
  const owner = await groupDevice(1280);
  const guest = await groupDevice(390);
  await owner.page.goto(base + '#/social');
  const createGroup = owner.workspace.locator('[data-group-form=create]');
  await createGroup.locator('[name=group]').fill('Közös próbakonyha');
  await createGroup.locator('[name=name]').fill('Házigazda');
  await createGroup.locator('[name=access]').fill('test-fixture-credential');
  await createGroup.getByRole('button', { name: 'Privát csoport létrehozása' }).click();
  await owner.workspace.getByText('Tagok és meghívók').click();
  await owner.workspace.getByRole('button', { name: 'Egyszer használható meghívó' }).click();
  const invite = await owner.workspace.locator('#group-invite-link').inputValue();
  await guest.page.goto(invite);
  await guest.workspace.locator('[name=name]').fill('Vendég');
  await guest.workspace.getByRole('button', { name: 'Csatlakozás a meghívóval' }).click();
  await guest.workspace.getByRole('heading', { name: 'Közös próbakonyha' }).waitFor();
  assert.ok(!guest.page.url().includes('invite='));
  assert.ok(await guest.page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  assert.equal(await guest.workspace.getByText('Tagok és meghívók').count(), 0);

  await guest.context.setOffline(true);
  await guest.workspace.getByLabel('Új tétel').fill('Citrom');
  await guest.workspace.getByRole('button', { name: 'Hozzáadás a közös listához' }).click();
  await guest.workspace.getByText('Függőben: Citrom').waitFor();
  assert.equal(await owner.workspace.getByRole('checkbox', { name: 'Citrom' }).count(), 0);
  await guest.context.setOffline(false);
  await guest.workspace.getByRole('checkbox', { name: 'Citrom' }).waitFor();
  await owner.workspace.getByRole('button', { name: 'Frissítés' }).click();
  await owner.workspace.getByRole('checkbox', { name: 'Citrom' }).check();
  await guest.workspace.getByRole('button', { name: 'Frissítés' }).click();
  await guest.page.waitForFunction(() => [...document.querySelectorAll('[data-group-check=shopping-check]')].some((c) => c.checked));
  await owner.page.getByText('Családi szavazás', { exact: true }).click();
  const poll = owner.workspace.locator('[data-group-form=poll-add]');
  await poll.locator('[name=name]').fill('Közös vacsora');
  await poll.locator('[name=recipes]').selectOption(['csirke-brokkoli', 'spenotos-omlett']);
  await poll.getByRole('button', { name: 'Szavazás indítása' }).click();
  await owner.workspace.getByRole('heading', { name: 'Közös vacsora' }).waitFor();
  await guest.workspace.getByRole('button', { name: 'Frissítés' }).click();
  await guest.page.getByText('Családi szavazás', { exact: true }).click();
  await guest.workspace.getByRole('button', { name: 'Szavazok' }).first().click();
  await guest.workspace.locator('[data-group-click=poll-vote][aria-pressed=true]').waitFor();
  await owner.workspace.getByRole('button', { name: 'Frissítés' }).click();
  await owner.workspace.getByText('1 szavazat', { exact: true }).waitFor();
  owner.page.once('dialog', (dialog) => dialog.accept());
  await owner.workspace.getByRole('button', { name: 'Hozzáférés visszavonása' }).click();
  await owner.workspace.getByText('A hozzáférést visszavontad.').waitFor();
  await guest.workspace.getByRole('button', { name: 'Frissítés' }).click();
  await guest.workspace.getByText('Ehhez a csoporthoz nincs hozzáférésed.').waitFor();
  await owner.page.goto(base + '#/professional');
  const sourcePrice = owner.page.locator('#professional-supplier');
  await sourcePrice.locator('[name=supplier]').fill('Közös próbaár');
  await sourcePrice.locator('[name=ingredient]').selectOption('csirkemell');
  await sourcePrice.locator('[name=grams]').fill('500');
  await sourcePrice.locator('[name=price]').fill('1200');
  await sourcePrice.getByRole('button', { name: 'Ár rögzítése' }).click();
  const professionalSync = owner.page.locator('[data-cloud=professional-sync]');
  await professionalSync.getByRole('button', { name: 'Új Professional kód' }).click();
  const code = await professionalSync.locator('[name=code]').inputValue();
  await professionalSync.getByRole('button', { name: 'Professional mentés küldése' }).click();
  await owner.page.getByText('A Professional mentés titkosítva felkerült.').waitFor();
  await guest.page.goto(base + '#/professional');
  const restore = guest.page.locator('[data-cloud=professional-sync]');
  await restore.locator('[name=code]').fill(code);
  guest.page.once('dialog', (dialog) => dialog.accept());
  await restore.getByRole('button', { name: 'Professional mentés beolvasása' }).click();
  await guest.page.getByRole('row').filter({ hasText: 'Közös próbaár' }).waitFor();
  await owner.context.close();
  await guest.context.close();

  const host = await browser.newPage();
  const invited = await browser.newPage({ viewport: { width: 390, height: 800 } });
  await host.goto(base + '#/social');
  const invitation = host.locator('#social-invite');
  await invitation.locator('[name=title]').fill('Családi vacsora');
  await invitation.locator('[name=when]').fill('2026-12-20T18:00');
  await invitation.locator('[name=note]').fill('<img src=x> Megjegyzés');
  await invitation.locator('[name=recipes]').selectOption(['csirke-brokkoli']);
  await invitation.getByRole('button', { name: 'Meghívó készítése' }).click();
  const sharedLink = await host.locator('#social-invite-link').inputValue();
  assert.match(await host.locator('#social-invite-text').inputValue(), /Családi vacsora\n2026-12-20 18:00/);
  await invited.goto(sharedLink);
  await invited.locator('#social-menu-card').getByRole('heading', { name: 'Családi vacsora' }).waitFor();
  assert.equal(await invited.locator('#social-menu-card img').count(), 0);
  await invited.getByText('<img src=x> Megjegyzés', { exact: true }).waitFor();
  await host.reload();
  await host.getByRole('button', { name: 'Meghívó megnyitása' }).click();
  assert.equal(await host.locator('#social-invite-link').inputValue(), sharedLink);
  await host.close();
  await invited.close();


  // A böngésző beszédfelismerési eseményeinek kezelése. Fizikai mikrofon nincs a CI környezetében.
  const voice = await browser.newPage();
  await voice.addInitScript(() => {
    window.SpeechRecognition = class {
      start() { window.etrendVoiceTestSession = this; }
      abort() { this.onend?.(); }
    };
  });
  await voice.goto(base + '#/recept/csirke-brokkoli');
  await voice.getByRole('button', { name: 'Főzőmód' }).click();
  const kitchenDisplay = voice.getByRole('button', { name: 'Konyhai kijelzőmód' });
  await kitchenDisplay.click();
  assert.equal(await kitchenDisplay.getAttribute('aria-pressed'), 'true');
  await voice.locator('#dlg[data-kitchen-display]').waitFor();

  await voice.getByRole('button', { name: 'Hangparancs' }).click();
  assert.ok(await voice.getByRole('button', { name: 'Hangparancs' }).isDisabled());
  await voice.evaluate(() => window.etrendVoiceTestSession.onresult({ results: [[{ transcript: 'Következő.' }]] }));
  assert.equal(await voice.locator('.cook-mode progress').getAttribute('value'), '2');
  assert.equal(await kitchenDisplay.getAttribute('aria-pressed'), 'true');
  await voice.getByRole('button', { name: 'Hangparancs' }).click();
  await voice.evaluate(() => window.etrendVoiceTestSession.onresult({ results: [[{ transcript: 'Előző' }]] }));
  assert.equal(await voice.locator('.cook-mode progress').getAttribute('value'), '1');
  await voice.getByRole('button', { name: 'Hangparancs' }).click();
  await voice.evaluate(() => window.etrendVoiceTestSession.onresult({ results: [[{ transcript: 'Időzítő öt perc' }]] }));
  await voice.getByRole('timer', { name: 'Hátralévő idő' }).waitFor();
  await voice.getByText('Az időzítő elindult.', { exact: true }).waitFor();
  await voice.getByRole('button', { name: 'Hangparancs' }).click();
  await voice.evaluate(() => window.etrendVoiceTestSession.onresult({ results: [[{ transcript: 'időzítő leállítása' }]] }));
  await voice.getByText('Az időzítő leállt.', { exact: true }).waitFor();
  await voice.getByRole('button', { name: 'Hangparancs' }).click();
  await voice.evaluate(() => {
    window.etrendVoiceTestSession.onerror({ error: 'not-allowed' });
    window.etrendVoiceTestSession.onend();
  });
  await voice.getByText(/A mikrofonengedély hiányzik/).waitFor();
  assert.ok(await voice.getByRole('button', { name: 'Hangparancs' }).isEnabled());
  await voice.close();

  const shortcutPage = await browser.newPage();
  await shortcutPage.addInitScript(() => {
    if (localStorage.getItem('etrend.v1')) return;
    const key = (offset) => {
      const d = new Date();
      d.setDate(d.getDate() + offset);
      return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((value) => String(value).padStart(2, '0')).join('-');
    };
    const egg = { t: 'i', id: 'tojas', g: 110, s: 'reggeli' };
    const coffee = { t: 'q', name: 'Kávé tejjel', kcal: 80, p: 2, c: 6, f: 3, s: 'snack' };
    localStorage.setItem('etrend.v1', JSON.stringify({ v: 1, log: {
      [key(-1)]: [egg, coffee], [key(-2)]: [coffee],
    } }));
  });
  await shortcutPage.goto(base + '#/naplo/ma');
  await shortcutPage.getByRole('button', { name: 'Reggeli ismétlése' }).click();
  await shortcutPage.locator('#log-entries li').first().waitFor();
  assert.equal(await shortcutPage.getByRole('button', { name: 'Reggeli ismétlése' }).count(), 0);
  assert.match(await shortcutPage.locator('#log-entries li').first().innerText(), /110 g/);
  await shortcutPage.getByRole('button', { name: /Kávé tejjel.*80 kcal/ }).click();
  await shortcutPage.getByRole('button', { name: 'Kávé tejjel törlése a naplóból' }).waitFor();
  assert.equal(await shortcutPage.locator('#log-entries li').count(), 2);
  await shortcutPage.reload();
  await shortcutPage.getByRole('button', { name: 'Kávé tejjel törlése a naplóból' }).waitFor();
  assert.equal(await shortcutPage.locator('#log-entries li').count(), 2);
  await shortcutPage.close();

  const personal = await browser.newPage({ viewport: { width: 390, height: 800 } });
  await personal.goto(base + '#/recept/csirke-brokkoli');
  const reviewForm = personal.locator('[data-personal-form=review]');
  await reviewForm.locator('[name=rating]').selectOption('5');
  await reviewForm.locator('[name=note]').fill('<b>Dupla fokhagyma</b>');
  await reviewForm.getByRole('button', { name: 'Jegyzet mentése' }).click();
  await personal.getByRole('button', { name: 'Elkészítettem' }).click();
  await personal.reload();
  assert.equal(await reviewForm.locator('[name=note]').inputValue(), '<b>Dupla fokhagyma</b>');
  await personal.getByRole('link', { name: 'Ízlésprofil és főzési napló' }).click();
  await personal.getByRole('heading', { name: 'Ízlésprofil' }).waitFor();
  await personal.getByLabel('Friss, citrusos').check();
  await personal.locator('[data-personal-form=taste] [name=ingredients]').selectOption('csirkemell');
  await personal.getByRole('button', { name: 'Ízlésprofil mentése' }).click();
  assert.ok(await personal.locator('#personal-recommendations li').count() > 0);
  await personal.getByText('1 főzés · 1 különböző fogás').waitFor();
  await personal.getByRole('button', { name: 'Bejegyzés törlése' }).click();
  await personal.getByText('0 főzés · 0 különböző fogás').waitFor();
  await personal.close();


  // Egy kevés fehérjét tartalmazó fogás snackként automatikusan, ebédként kézzel választható.
  const ctx = await browser.newContext({ serviceWorkers: 'block' });
  const page = await ctx.newPage();
  await page.route('**/data/recipes.json', (route) => route.fulfill({ json: [] }));
  await page.route('**/data/recipes-extra.json', (route) => route.fulfill({ json: [{
    id: 'tojasos-paprika', name: 'Tojásos paprika', cuisine: 'magyar', meals: ['ebed', 'snack'], time: 10,
    items: [['tojas', 30], ['paprika', 100]], steps: ['Vágd fel a paprikát.', 'Süsd össze a tojással.'],
  }] }));
  await page.goto(base);
  await page.click('[data-act=auto]');
  assert.equal(await page.locator('.slot-empty').count(), 21);
  assert.match(await page.locator('#toast').innerText(), /^21 hely üres maradt/);
  await page.click('[data-act=pick][data-d="0"][data-s=ebed]');
  await page.click('#dlg [data-act=choose][data-id=tojasos-paprika]');
  assert.equal(await page.locator('.slot-empty').count(), 20);
  await ctx.close();

  // A telepített PWA újratöltése hálózat nélkül, majd visszakapcsolás.
  const offline = await browser.newContext();
  const cached = await offline.newPage();
  await cached.goto(base + '#/recept/csirke-brokkoli');
  await cached.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
  const cachedPhoto = cached.locator('.recipe-masthead-photo');
  const cachedSource = await cachedPhoto.getAttribute('src');
  await cached.evaluate((src) => fetch(src), cachedSource);
  assert.ok(await cached.evaluate(async (src) => Boolean(await caches.match(src)), cachedSource));
  await offline.setOffline(true);
  await cached.reload();
  await cached.getByRole('button', { name: 'Főzőmód' }).waitFor();
  await cached.waitForFunction(() => document.querySelector('.recipe-masthead-photo')?.naturalWidth > 0);
  await offline.setOffline(false);
  await cached.goto(base + '#/receptek');
  await cached.locator('.recipe-tile').first().waitFor();
  await offline.close();

  await browser.close();
  server.close();
  assert.deepEqual(errors, []);
  console.log('etrend böngészőteszt: rendben');
})().catch((e) => { console.error(e); process.exit(1); });
