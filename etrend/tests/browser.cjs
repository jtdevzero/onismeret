// Böngészős végigjárás: minden nézet betölt, a fő folyamatok működnek, nincs konzolhiba és nincs külső kérés.
// Futtatás: node etrend/tests/browser.cjs  (a repó gyökerében telepített Playwrighttal)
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
    assert.equal(await page.locator('.day').count(), 7);
    assert.equal(await page.locator('.slot-empty').count(), 28);
    const firstOffer = await page.locator('.offer-link').getAttribute('href');
    await page.click('#next-offer');
    const secondOffer = await page.locator('.offer-link').getAttribute('href');
    assert.notEqual(secondOffer, firstOffer);
    await page.click('#add-offer');
    assert.equal(await page.locator('.slot-empty').count(), 27);
    assert.equal(await page.locator(`.day .slot a[href="${secondOffer}"]`).count(), 1);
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

    // receptek: keresés, szűrés, részletek, hozzáadás
    await openTab(page, 'receptek');
    await page.waitForSelector('.filters');
    const total = await page.locator('.card').count();
    assert.ok(total >= 40);
    await page.fill('#q', 'lazac');
    await page.waitForFunction((n) => document.querySelectorAll('.card').length < n, total);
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
    await page.check('[data-k=allergens][data-v=tej]');
    await openTab(page, 'receptek');
    await page.waitForSelector('.filters');
    await page.fill('#q', '');
    assert.ok(await page.locator('.card').count() < total);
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
    const afterBan = await page.locator('.card').count();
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
    await page.waitForSelector('.cuis');
    await page.fill('#q', '');
    const allCards = await page.locator('.card').count();
    await page.click('.cuis [data-v=mexikoi]');
    await page.waitForFunction((n) => document.querySelectorAll('.card').length < n, allCards);
    assert.match(await page.locator('.head h1').innerText(), /Mexikói konyha/);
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
    assert.equal(await page.locator('#nav > a, #nav-more > summary').count(), 4);
    assert.ok(await page.locator('.drink-cards .drinkc').count() >= 40);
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
    await page.waitForSelector('.cuis');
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
    await page.click('[data-form=platesave] button');
    await page.waitForSelector('.recipe');
    assert.equal(await page.locator('.recipe h1').innerText(), 'Teszt <b>tányér</b>');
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

  await browser.close();
  server.close();
  assert.deepEqual(errors, []);
  console.log('etrend böngészőteszt: rendben');
})().catch((e) => { console.error(e); process.exit(1); });
