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
    await page.click('#nav a[data-tab=receptek]');
    await page.waitForSelector('.filters');
    const total = await page.locator('.card').count();
    assert.ok(total >= 40);
    await page.fill('#q', 'lazac');
    await page.waitForFunction((n) => document.querySelectorAll('.card').length < n, total);
    assert.equal(await page.evaluate(() => document.activeElement.id), 'q');
    await noOverflow('receptek');
    await page.locator('.card a').first().click();
    await page.waitForSelector('.recipe .donut');
    assert.ok(await page.locator('.ings li').count() >= 2);
    assert.ok(await page.locator('.steps li').count() >= 2);
    await page.click('[data-act=serv][data-v="0.25"]');
    await page.click('[data-form=addplan] button');
    await noOverflow('recept');
    await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: base.slice(0, -1) });
    await page.click('[data-act=shareRecipe]');
    assert.equal(await page.evaluate(() => navigator.clipboard.readText()), page.url());
    await page.emulateMedia({ media: 'print' });
    assert.ok(await page.locator('.recipe-tools').isHidden());
    assert.ok(await page.locator('.steps').isVisible());
    await page.emulateMedia({ media: 'screen' });

    // profil: allergén kizárása csökkenti a választható recepteket, és a tervből is kivesz
    await page.click('#nav a[data-tab=profil]');
    await page.waitForSelector('.people');
    await page.check('[data-k=allergens][data-v=tej]');
    await page.click('#nav a[data-tab=receptek]');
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
    await page.click('#nav a[data-tab=receptek]');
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
    await page.click('#nav a[data-tab=receptek]');
    await page.waitForSelector('.cuis');
    await page.fill('#q', '');
    const allCards = await page.locator('.card').count();
    await page.click('.cuis [data-v=mexikoi]');
    await page.waitForFunction((n) => document.querySelectorAll('.card').length < n, allCards);
    assert.match(await page.locator('.head h1').innerText(), /Mexikói konyha/);
    assert.ok(await page.locator('.card').count() >= 5);
    await noOverflow('konyha');
    await page.locator('.card a').first().click();
    await page.waitForSelector('.drink');
    await page.click('.drink summary');
    assert.ok((await page.locator('.drink dd').first().innerText()).length > 3);
    await page.click('[data-act=eat]');

    // napló: a recept oldaláról naplózott étel megjelenik, gyors bevitel és víz hozzáadható, törölhető
    await page.click('#nav a[data-tab=naplo]');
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
    await page.click('#nav a[data-tab=bar]');
    await page.waitForSelector('.drinkc');
    const allDrinks = await page.locator('.drinkc').count();
    assert.ok(allDrinks >= 20);
    await page.click('[data-k=barKind][data-v=mentes]');
    await page.waitForFunction((n) => document.querySelectorAll('.drinkc').length < n, allDrinks);
    await page.click('[data-act=randdrink]');
    await page.waitForSelector('#dlg[open] .drinkc');
    await page.click('#dlg .dlg-h button');
    await page.click('[data-k=barKind][data-v=""]');
    const before = await page.locator('.party .stat dd').first().innerText();
    await page.click('[data-act=party][data-k=guests][data-v="1"]');
    assert.notEqual(await page.locator('.party .stat dd').first().innerText(), before);
    await page.locator('.drinkc [data-act=drank]').first().click();
    assert.ok(await page.locator('.cooklist li').count() >= 2);
    await noOverflow('bár');
    await page.click('[data-act=partytag]');
    await page.waitForSelector('.cuis');
    assert.ok(await page.locator('.card').count() >= 2);
    await page.click('[data-k=tag][data-v=""]');
    await page.click('#nav a[data-tab=naplo]');
    await page.waitForSelector('.weekbars');
    assert.equal(await page.locator('.lgroups .shop li').count(), 2);

    // kamra és tányér
    await page.click('#nav a[data-tab=kamra]');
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

    // bevásárlólista: van tétel, a kamrában lévő nem a megveendők között van, a pipa megmarad újratöltés után
    await page.click('#nav a[data-tab=lista]');
    await page.waitForSelector('.head .acts');
    assert.ok(await page.locator('.shop li').count() >= 10);
    assert.equal(await page.locator('.shop [data-id=csirkemell]').count(), 0);
    await page.locator('.shop input[type=checkbox]').first().check();
    await noOverflow('lista');
    await page.reload();
    await page.waitForSelector('.shop');
    assert.equal(await page.locator('.shop .is-done').count(), 1);
    await ctx.close();
  }
  await browser.close();
  server.close();
  assert.deepEqual(errors, []);
  console.log('etrend böngészőteszt: rendben');
})().catch((e) => { console.error(e); process.exit(1); });
