#!/usr/bin/env node
'use strict';
/* Hidegfej böngészős végpontteszt: node fogadas/tests/browser.cjs (a repó gyökeréből vagy bárhonnan). */
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), http = require('node:http'), os = require('node:os');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '../..');
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.png': 'image/png' };
const server = http.createServer((req, res) => {
  let file;
  try { const u = new URL(req.url, 'http://localhost'); file = path.resolve(ROOT, '.' + decodeURIComponent(u.pathname) + (u.pathname.endsWith('/') ? 'index.html' : '')); }
  catch { res.writeHead(400).end(); return; }
  if (!file.startsWith(ROOT + path.sep)) { res.writeHead(403).end(); return; }
  fs.readFile(file, (err, data) => { if (err) res.writeHead(404).end(); else res.writeHead(200, { 'Content-Type': mime[path.extname(file)] || 'application/octet-stream' }).end(data); });
});
let count = 0;
// A lap szélességét túllépő elemek (hibakereséshez a tesztüzenetben).
const overflow = (page) => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth ? [] :
  [...document.querySelectorAll('body *')].filter((e) => e.getBoundingClientRect().right > innerWidth + 0.5).slice(0, 5).map((e) => e.tagName.toLowerCase() + (e.className && typeof e.className === 'string' ? '.' + e.className.split(' ')[0] : '')));
const nb = (t) => t.replace(/\u00a0/g, ' ');
const ok = (v, m) => { assert(v, m); count++; console.log('✓ ' + m); };

{
  const html = fs.readFileSync(path.join(ROOT, 'fogadas/index.html'), 'utf8'), sw = fs.readFileSync(path.join(ROOT, 'fogadas/sw.js'), 'utf8');
  const refs = [...html.matchAll(/(?:href|src)="([\w./-]+\.(?:css|js))\?v=(\d+)"/g)];
  ok(refs.length === 6 && refs.every((m) => sw.includes(`'${m[1]}?v=${m[2]}'`)), 'a service worker pontosan az index.html által betöltött verziókat tárolja');
  ok(/script-src 'self';/.test(html) && !/unsafe-inline/.test(html), 'szigorú CSP, inline szkript nélkül');
  const man = JSON.parse(fs.readFileSync(path.join(ROOT, 'fogadas/manifest.webmanifest'), 'utf8'));
  const pngs = man.icons.filter((i) => i.type === 'image/png');
  ok(pngs.length >= 3 && pngs.every((i) => { const b = fs.readFileSync(path.join(ROOT, 'fogadas', i.src)); const [w, h] = [b.readUInt32BE(16), b.readUInt32BE(20)]; return b.toString('ascii', 1, 4) === 'PNG' && `${w}x${h}` === i.sizes && sw.includes(`'${i.src}'`); }) && pngs.some((i) => i.purpose === 'maskable'), 'telepíthető PNG ikonok a megadott méretben, maszkolható is, offline gyorsítótárban');
  ok(/rel="apple-touch-icon" href="apple-touch-icon.png"/.test(html) && fs.readFileSync(path.join(ROOT, 'fogadas/apple-touch-icon.png')).readUInt32BE(16) === 180, 'iPhone kezdőképernyő-ikon (180 px)');
}

(async () => {
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const origin = 'http://127.0.0.1:' + server.address().port;
  const browser = await chromium.launch(process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM, args: ['--no-sandbox'] } : {});
  // A nappali űrlapteszt ne függjön a CI futási idejétől és időzónájától.
  const noon = new Date('2026-12-10T12:00:00Z');
  try {
    for (const width of [320, 900]) {
      const ctx = await browser.newContext({ timezoneId: 'UTC', reducedMotion: 'reduce', viewport: { width, height: 900 }, acceptDownloads: true });
      const page = await ctx.newPage();
      await page.clock.setFixedTime(noon);
      const errors = [], external = [];
      page.on('pageerror', (e) => errors.push(e.message));
      page.on('request', (r) => { if (!r.url().startsWith(origin) && !r.url().startsWith('data:') && !r.url().startsWith('blob:')) external.push(r.url()); });
      page.on('dialog', (d) => d.accept());
      const go = async (v) => { await page.click(v === 'beall' ? '.settings-link' : v === 'tipp' ? '#fab' : `.tabs a[href="#${v}"]`); await page.waitForSelector(`body[data-view="${v}"]`); };
      const fits = async (label) => { const over = await overflow(page); ok(over.length === 0, `${width}px: ${label} – nincs vízszintes görgetés ${over.join(' ')}`); };

      await page.goto(origin + '/fogadas/');
      await page.waitForSelector('form[data-form="start"]');
      ok(await page.locator('.tabs').isHidden(), `${width}px: első indításkor a menü rejtve, előbb a kezdés`);
      await fits('kezdőképernyő');
      await page.fill('[name="startBankroll"]', '100000');
      await page.click('form[data-form="start"] button[type=submit]');
      ok(await page.evaluate(() => !(HF && JSON.parse(localStorage.getItem('hidegfej.v1') || 'null'))), `${width}px: megerősítés nélkül nem indul`);
      await page.check('[name="adult"]'); await page.check('[name="spare"]');
      await page.click('form[data-form="start"] button[type=submit]');
      await page.waitForSelector('body[data-view="home"]');
      ok(nb(await page.locator('.hero-card').innerText()).includes('100 000'), `${width}px: kezdés után a főoldal mutatja a bankrollt`);
      await go('kalk');
      ok((nb(await page.locator('#bank').innerText())).includes('100'), `${width}px: a fejlécben látszik a bankroll`);

      // Kalkulátor
      await page.fill('[name="k-odds"]', '2,10'); await page.fill('[name="k-p"]', '55');
      let out = nb(await page.locator('#k-out').innerText());
      ok(out.includes('FOGADÁS') && out.includes('+15,5%') && out.includes('2 000'), `${width}px: értékkalkulátor – EV +15,5%, plafonos tét 2000 Ft ${out.includes('FOGADÁS') ? '' : JSON.stringify(out.slice(0, 160))}`);
      await page.fill('[name="k-p"]', '48');
      ok((nb(await page.locator('#k-out').innerText())).includes('KIHAGYÁS'), `${width}px: negatív EV-nél kihagyás`);
      await page.fill('[name="k-p"]', '55');
      await page.click('details[data-calc="market"] summary');
      await page.fill('[name="m1"]', '1,90'); await page.fill('[name="m2"]', '1,90');
      ok((nb(await page.locator('#m-out').innerText())).includes('5,26%'), `${width}px: árrés-kalkulátor`);
      await page.click('details[data-calc="parlay"] summary');
      const legs = page.locator('.leg');
      await legs.nth(0).locator('[name="leg-odds"]').fill('2'); await legs.nth(0).locator('[name="leg-p"]').fill('55');
      await legs.nth(1).locator('[name="leg-odds"]').fill('1,5'); await legs.nth(1).locator('[name="leg-p"]').fill('70');
      ok((nb(await page.locator('#p-out').innerText())).includes('3,00'), `${width}px: kötéskalkulátor`);
      await page.click('[data-act="add-leg"]');
      ok(await legs.count() === 4, `${width}px: új láb hozzáadható`);
      await page.click('details[data-calc="hedge"] summary');
      await page.fill('[name="h-stake"]', '1000'); await page.fill('[name="h-odds"]', '3'); await page.fill('[name="h-now"]', '1,5'); await page.fill('[name="h-offer"]', '1800'); await page.fill('[name="h-lay"]', '1,5');
      out = nb(await page.locator('#h-out').innerText());
      ok(out.includes('90,0%') && out.includes('2 000'), `${width}px: cash-out és fedezés`);
      await fits('kalkulátor');

      // Átvitel az új tipp űrlapba, XSS-próba
      await page.click('[data-act="to-tipp"]');
      await page.waitForSelector('form[data-form="bet"]');
      ok(await page.inputValue('[name="odds"]') === '2,10' && await page.inputValue('[name="p"]') === '55' && await page.inputValue('[name="stake"]') === '2000', `${width}px: a kalkulátor értékei átkerülnek az űrlapba`);
      await page.selectOption('[name="sport"]', 'tenisz');
      ok((await page.locator('[name="market"] option').allInnerTexts()).includes('Meccsgyőztes'), `${width}px: a piaclista a sportághoz igazodik`);
      await page.selectOption('[name="sport"]', 'foci');
      const payload = '<img src=x onerror="window.__xss=1">Fradi';
      await page.clock.setFixedTime(new Date('2026-12-10T02:30:00Z'));
      await page.fill('[name="match"]', payload);
      ok((await page.locator('#t-out').innerText()).includes('éjjel') && await page.locator('#bet-btn').isDisabled(), `${width}px: éjjel a figyelmeztetés letiltja a gombot`);
      await page.clock.setFixedTime(noon);
      await page.dispatchEvent('[name="match"]', 'input');
      await page.click('#bet-btn');
      ok((nb(await page.locator('#t-out').innerText())).includes('miért tévedne'), `${width}px: indoklás nélkül nincs fogadás`);
      await page.fill('[name="why"]', 'A kezdő kapus kiesését az odds még nem árazta be.');
      await page.fill('[name="pick"]', 'Hazai');
      ok(await page.locator('#override-row').isHidden() && await page.locator('#bet-btn').isEnabled(), `${width}px: szabályos fogadásnál nem kell felülbírálás`);
      await page.click('#bet-btn');
      await page.waitForSelector('article.bet');
      ok(await page.locator('article.bet img').count() === 0 && await page.evaluate(() => window.__xss === undefined), `${width}px: a felhasználói szöveg escape-elve jelenik meg`);
      ok((nb(await page.locator('article.bet .bet-title').innerText())).includes('<img'), `${width}px: a meccs neve szövegként látszik`);
      await fits('napló');

      // Lezárás és statisztika
      await page.selectOption('form[data-form="settle"] [name="result"]', 'nyert');
      await page.fill('form[data-form="settle"] [name="close"]', '2,00');
      await page.click('form[data-form="settle"] button');
      await page.click('[data-act="filter"][data-v="lezart"]');
      ok((nb(await page.locator('article.bet').innerText())).includes('+5,0%'), `${width}px: lezárás után látszik a CLV`);
      await go('stat');
      const stat = nb(await page.locator('main').innerText());
      ok(stat.includes('2 200') && stat.includes('+110,0%') && stat.includes('kevés'), `${width}px: statisztika – profit, ROI, kis minta figyelmeztetés`);
      ok(await page.locator('svg.curve polyline').count() === 1, `${width}px: bankrollgörbe`);
      ok(stat.includes('Hónapok'), `${width}px: havi bontás`);
      await fits('statisztika');

      // Fegyelmi ellenőrzés: túl nagy tét → felülbírálás kell
      await go('tipp');
      await page.fill('[name="match"]', 'Újpest – Debrecen'); await page.fill('[name="odds"]', '2'); await page.fill('[name="p"]', '50');
      await page.fill('[name="stake"]', '9000'); await page.fill('[name="why"]', 'Csak érzésből, ellenőrzés miatt.');
      ok((nb(await page.locator('#t-out').innerText())).includes('2%') && await page.locator('#bet-btn').isDisabled(), `${width}px: plafon feletti, kihagyandó tétnél a gomb tiltva`);
      await page.check('[name="override"]');
      ok(await page.locator('#bet-btn').isEnabled(), `${width}px: tudatos felülbírálással engedélyezett`);
      await page.uncheck('[name="override"]');
      await page.click('button[value="skip"]');
      await page.waitForSelector('[data-act="filter"][data-v="kihagyott"][aria-pressed="true"]');
      ok(await page.locator('article.bet').count() === 1, `${width}px: kihagyás rögzíthető`);
      await page.selectOption('form[data-form="settle"] [name="result"]', 'vesztett');
      await page.click('form[data-form="settle"] button');
      ok(nb(await page.locator('article.bet').innerText()).includes('Mi lett volna'), `${width}px: kihagyásnál beírható, mi lett volna`);
      await go('stat');
      ok(nb(await page.locator('main').innerText()).includes('Jól döntöttél'), `${width}px: a statisztika értékeli a kihagyásokat`);

      // Szerkesztés: a lezárt fogadás eredménye és záró oddsa megmarad
      await go('naplo'); await page.click('[data-act="filter"][data-v="lezart"]');
      await page.click('article.bet [data-act="edit"]');
      await page.waitForSelector('form[data-form="bet"]');
      ok(await page.inputValue('[name="match"]') === payload && await page.inputValue('[name="stake"]') === '2000', `${width}px: szerkesztéskor az űrlap a tétel adataival nyílik`);
      await page.fill('[name="match"]', 'Ferencváros – Paks (javítva)');
      await page.click('#bet-btn');
      await page.waitForSelector('body[data-view="naplo"]');
      await page.click('[data-act="filter"][data-v="lezart"]');
      const edited = nb(await page.locator('article.bet').innerText());
      ok(await page.locator('article.bet').count() === 1 && edited.includes('(javítva)') && edited.includes('Nyert') && edited.includes('+5,0%'), `${width}px: szerkesztés után egy tétel marad, eredménnyel és CLV-vel`);

      // Várólista: célodds a becslésből, majd tipp lesz belőle
      await go('tipp');
      await page.fill('[name="match"]', 'Lakers – Celtics'); await page.selectOption('[name="sport"]', 'kosar');
      await page.fill('[name="odds"]', '1,80'); await page.fill('[name="p"]', '52');
      await page.click('#watch-btn');
      await page.waitForSelector('[data-act="filter"][data-v="figyelt"][aria-pressed="true"]');
      ok(nb(await page.locator('article.bet').innerText()).includes('1,98'), `${width}px: várólistán a célodds (1,03 / 0,52 = 1,98)`);
      await page.click('[data-act="watch-hit"]');
      await page.waitForSelector('form[data-form="bet"]');
      ok(await page.inputValue('[name="match"]') === 'Lakers – Celtics' && await page.inputValue('[name="p"]') === '52' && await page.inputValue('[name="odds"]') === '' && await page.locator('.alert.ok').count() === 1, `${width}px: a várólistáról előtöltött tipp, friss odds nélkül`);
      await page.fill('[name="odds"]', '1,85');
      await page.click('button[value="skip"]');
      await page.waitForSelector('[data-act="filter"][data-v="kihagyott"][aria-pressed="true"]');
      ok(await page.evaluate(() => JSON.parse(localStorage.getItem('hidegfej.v1')).bets.filter((b) => b.kind === 'watch').length === 0), `${width}px: a várólista-tétel a rögzítéssel lekerül`);

      // Esélybecslő modell átvétele
      await go('kalk');
      await page.click('details[data-calc="model"] summary');
      await page.fill('[name="f-h"]', '1,6'); await page.fill('[name="f-a"]', '1,1');
      ok(nb(await page.locator('#f-out').innerText()).includes('49,0%'), `${width}px: Poisson-modell 1,6–1,1 xG-ből`);
      await page.fill('[name="e-a"]', '2400'); await page.fill('[name="e-b"]', '2000');
      ok(nb(await page.locator('#e-out').innerText()).includes('90,9%'), `${width}px: Elo-modell`);
      await page.fill('[name="b-m"]', '4'); await page.fill('[name="b-sp"]', '-4');
      ok(nb(await page.locator('#b-out').innerText()).includes('50,0%'), `${width}px: kosár normál modell`);
      await page.locator('#f-out [data-act="use-p"]').first().click();
      ok(await page.inputValue('[name="k-p"]') === '49,0', `${width}px: a modell esélye átvehető a kalkulátorba`);
      await fits('kalkulátor modellekkel');

      // AI-prompt
      await go('ai');
      await page.fill('form[data-form="ai-match"] [name="match"]', 'Ferencváros – Paks');
      await page.fill('form[data-form="ai-match"] [name="odds"]', 'A: 1,55 / 4,20 / 5,50');
      await page.click('form[data-form="ai-match"] button[type=submit]');
      const prompt = nb(await page.inputValue('#ai-out'));
      ok(prompt.startsWith('# SZEREP') && prompt.includes('Meccs: Ferencváros – Paks') && prompt.includes('negyed Kelly') && prompt.includes('102 200'), `${width}px: meccselemző prompt a küszöbökkel és a bankrollal`);
      await page.click('[data-act="ai-review"]');
      ok((await page.inputValue('#ai-out')).includes('NAPLÓ ÁTTEKINTÉSE'), `${width}px: napló-áttekintő prompt`);
      await page.fill('form[data-form="ai-daily"] [name="list"]', 'Újpest – ZTE: 2,05 / 3,30 / 3,60');
      await page.click('form[data-form="ai-daily"] button[type=submit]');
      const daily = nb(await page.inputValue('#ai-out'));
      ok(daily.includes('NAPI SZŰRÉS') && daily.includes('Újpest – ZTE: 2,05') && daily.includes('még felhasználható'), `${width}px: napi szűrés prompt a kínálattal és a napi kerettel`);
      await page.fill('form[data-form="ai-import"] [name="answer"]', '**Döntés:** FOGADÁS\n**Naplósor:** 2026-12-05 | Foci | <img src=x onerror="window.__xss=4">Újpest – ZTE | 1X2 hazai | 2,05 | 1 500 Ft | 55% | +12,8% | A vendégek kezdője hiányzik');
      await page.click('form[data-form="ai-import"] button[type=submit]');
      await page.waitForSelector('form[data-form="bet"]');
      ok(await page.inputValue('[name="odds"]') === '2,05' && await page.inputValue('[name="p"]') === '55' && await page.inputValue('[name="stake"]') === '1500' && await page.inputValue('[name="market"]') === '1X2 hazai' && (await page.inputValue('[name="match"]')).startsWith('<img'), `${width}px: az AI naplósora előtölti az Új tipp űrlapot`);
      ok(await page.locator('main img').count() === 0 && await page.evaluate(() => window.__xss === undefined) && await page.locator('.alert.ok').count() === 1, `${width}px: az AI-válaszból jött szöveg nem fut le, figyelmeztetés látszik`);
      ok(nb(await page.locator('#t-out').innerText()).includes('A nap keretéből még'), `${width}px: a tipp űrlap mutatja a napi keret maradékát`);
      await fits('AI');

      // Mentés, visszatöltés gyanús fájlból
      await go('beall');
      const [dl] = await Promise.all([page.waitForEvent('download'), page.click('[data-act="export-json"]')]);
      const saved = JSON.parse(fs.readFileSync(await dl.path(), 'utf8'));
      ok(saved.bets.length === 3 && saved.settings.startBankroll === 100000, `${width}px: JSON-mentés`);
      const evil = path.join(os.tmpdir(), `hidegfej-evil-${width}.json`);
      fs.writeFileSync(evil, JSON.stringify({ settings: { startBankroll: 5000 }, bets: [{ date: '2026-11-01', odds: 2, stake: 100, match: '"><svg onload="window.__xss=2">', why: '<script>window.__xss=3</script>', result: 'nyert' }, { junk: true }] }));
      await page.setInputFiles('[data-act="import"]', evil);
      await page.waitForFunction(() => JSON.parse(localStorage.getItem('hidegfej.v1')).bets.length === 1);
      await go('naplo'); await page.click('[data-act="filter"][data-v="mind"]');
      ok(await page.locator('article.bet svg, article.bet script').count() === 0 && await page.evaluate(() => window.__xss === undefined), `${width}px: importált szöveg sem fut le`);
      await go('beall');
      await fits('beállítások');

      // Szünet
      await page.click('[data-act="pause"][data-v="1"]');
      await go('tipp');
      await page.fill('[name="match"]', 'Teszt'); await page.fill('[name="odds"]', '2'); await page.fill('[name="stake"]', '10');
      ok((nb(await page.locator('#t-out').innerText())).includes('Szünetet') && await page.locator('#bet-btn').isDisabled(), `${width}px: szünet alatt nem rögzíthető fogadás`);

      // Újratöltés és offline
      await page.reload(); await page.waitForSelector('form[data-form="bet"]');
      ok((nb(await page.locator('#bank').innerText())).includes('5 100'), `${width}px: újratöltés után megmaradnak az adatok`);
      await page.evaluate(() => navigator.serviceWorker.ready);
      await page.reload(); // a service worker átveszi az irányítást
      await ctx.setOffline(true);
      await page.reload(); await page.waitForSelector('.tabs');
      ok(await page.evaluate(() => typeof HF === 'object' && !!navigator.serviceWorker.controller), `${width}px: offline is betölt`);
      await ctx.setOffline(false);

      ok(errors.length === 0, `${width}px: nincs JS-hiba ${errors.join(' | ')}`);
      ok(external.length === 0, `${width}px: nincs külső hálózati kérés ${external.slice(0, 3).join(' ')}`);
      await ctx.close();
    }

    // Főoldal, téma, egy érintéses lezárás, grafikonok és odds-szerver (utánzott workers.dev címen)
    {
      const SERVER = 'https://hidegfej-odds.teszt.workers.dev';
      const ctx = await browser.newContext({ timezoneId: 'UTC', reducedMotion: 'reduce', viewport: { width: 390, height: 860 } });
      const page = await ctx.newPage();
      await page.clock.setFixedTime(noon);
      const errors = [], seen = [];
      page.on('pageerror', (e) => errors.push(e.message));
      page.on('dialog', (d) => d.accept());
      const startIso = new Date(noon.getTime() - 26 * 3600 * 1000).toISOString();
      await ctx.route(SERVER + '/**', async (route) => {
        const req = route.request(), path = new URL(req.url()).pathname;
        seen.push({ path, key: req.headers()['x-app-key'], body: req.postData() });
        if (req.headers()['x-app-key'] !== 'teszt-belepokod-1') return route.fulfill({ status: 401, contentType: 'application/json', body: '{"error":"unauthorized"}' });
        const data = {
          '/account': { bookmakers: ['pinnacle+30', 'tippmixpro'], requestLimit: 250, requestCount: 7 },
          '/fixtures': { fixtures: [{ id: 'id1000001', start: startIso, home: '<img src=x onerror="window.__xss=9">Fradi', away: 'Paks', tournament: 'NB I', category: 'Hungary' }, { id: 'id1000002', start: startIso, home: 'Újpest', away: 'ZTE', tournament: 'NB I', category: 'Hungary' }] },
          '/odds': { fixture: { id: 'id1000001', start: startIso, home: '<img src=x onerror="window.__xss=9">Fradi', away: 'Paks', tournament: 'NB I' }, markets: [
            { marketId: 101, name: 'Full Time Result', type: '1x2', period: 'fulltime', line: 0, outcomes: [{ outcomeId: 101, name: '1', prices: { 'pinnacle+30': 1.62, tippmixpro: 1.55 } }, { outcomeId: 102, name: 'X', prices: { 'pinnacle+30': 4.1 } }] },
            { marketId: 1010, name: 'Over/Under', type: 'totals', period: 'fulltime', line: 2.5, outcomes: [{ outcomeId: 1010, name: 'Over', prices: { 'pinnacle+30': 1.9 } }] }] },
          '/closing': { price: 1.58, at: startIso },
        }[path];
        return route.fulfill({ status: data ? 200 : 404, contentType: 'application/json', body: JSON.stringify(data || { error: 'not_found' }) });
      });
      await page.goto(origin + '/fogadas/');
      await page.evaluate(() => localStorage.setItem('hidegfej.v1', JSON.stringify({ settings: { startBankroll: 100000 }, bets: [
        { kind: 'bet', date: '2026-11-01', odds: 2, stake: 1000, p: 0.55, result: 'fuggo', match: 'Függő meccs', created: 1 },
        { kind: 'bet', date: '2026-11-02', odds: 2.2, stake: 1000, p: 0.5, result: 'nyert', closeOdds: 2.0, match: 'A', created: 2 },
        { kind: 'bet', date: '2026-11-03', odds: 1.9, stake: 1000, p: 0.6, result: 'vesztett', closeOdds: 2.0, match: 'B', created: 3, override: true },
        { kind: 'skip', date: '2026-11-04', odds: 1.8, p: 0.5, match: 'C', created: 4 },
      ] })));
      await page.reload(); await page.waitForSelector('body[data-view="home"]');
      const home = (await page.locator('main').innerText()).replace(/\u00a0/g, ' ');
      ok(home.includes('100 200') && home.includes('Fegyelmi pontszám') && home.includes('Függő fogadás'), 'főoldal: bankroll, csempék, fegyelmi pontszám');
      ok(await page.locator('.disc-score').innerText() === '71', 'fegyelmi pontszám: 50×(2/3) + 25×1 + 25×(0,25/0,5) ≈ 71');
      ok(await page.locator('#fab').isVisible(), 'a gyorsrögzítő gomb látszik a főoldalon');
      await page.click('#fab'); await page.waitForSelector('body[data-view="tipp"]');
      ok(await page.locator('#fab').isHidden(), 'az Új tipp nézetben a gomb rejtve');
      ok((await page.locator('.odds-hint').innerText()).includes('odds-szerver'), 'beállítás nélkül csak utalás az odds-szerverre');

      // Egy érintéses lezárás
      await page.click('.tabs a[href="#naplo"]'); await page.waitForSelector('body[data-view="naplo"]');
      await page.click('[data-act="quick"][data-v="nyert"]');
      ok(await page.evaluate(() => JSON.parse(localStorage.getItem('hidegfej.v1')).bets.find((b) => b.match === 'Függő meccs').result === 'nyert'), 'Nyert gomb egy érintéssel lezár');

      // Grafikonok
      await page.click('.tabs a[href="#stat"]'); await page.waitForSelector('body[data-view="stat"]');
      ok(await page.locator('svg.cal circle.dot').count() >= 1 && await page.locator('svg.curve').count() >= 2, 'kalibrációs és CLV-grafikon');

      // Téma
      await page.click('.settings-link'); await page.waitForSelector('body[data-view="beall"]');
      await page.selectOption('[name="theme"]', 'light');
      ok(await page.evaluate(() => document.documentElement.dataset.theme === 'light' && getComputedStyle(document.body).backgroundColor === 'rgb(244, 247, 248)'), 'világos téma beállítható');
      await page.selectOption('[name="theme"]', 'dark');
      ok(await page.evaluate(() => getComputedStyle(document.body).backgroundColor === 'rgb(15, 20, 23)'), 'sötét téma');

      // Odds-szerver beállítása
      await page.fill('[name="oddsServer"]', 'http://gonosz.example.com');
      await page.fill('[name="oddsKey"]', 'teszt-belepokod-1');
      await page.click('form[data-form="odds-settings"] button[type=submit]');
      ok((await page.locator('#status').innerText()).includes('workers.dev') && seen.length === 0, 'nem workers.dev cím elutasítva, kérés nem megy ki');
      await page.fill('[name="oddsServer"]', SERVER + '/');
      await page.click('form[data-form="odds-settings"] button[type=submit]');
      await page.waitForSelector('[name="bm"]');
      ok(seen[0].path === '/account' && seen[0].key === 'teszt-belepokod-1', 'kapcsolat ellenőrzése a belépőkóddal');
      ok((await page.locator('form[data-form="odds-settings"]').innerText()).includes('7') && await page.locator('[name="bm"]').count() === 2, 'keret és választható irodák');
      await page.check('[name="bm"][value="tippmixpro"]');
      ok(await page.evaluate(() => { const st = JSON.parse(localStorage.getItem('hidegfej.v1')); return st.settings.bookmakers.join() === 'pinnacle+30,tippmixpro' && !JSON.stringify(st).includes('teszt-belepokod'); }), 'irodák mentve; a belépőkód nincs a mentett állapotban');

      // Meccs és ár kiválasztása
      await page.click('#fab'); await page.waitForSelector('#odds-box');
      await page.click('[data-oact="fixtures"]');
      await page.waitForSelector('.fx');
      ok(await page.locator('.fx').count() === 2 && await page.locator('#odds-box img').count() === 0, 'meccslista, a szerver szövege nem fut le');
      await page.fill('[name="odds-q"]', 'újpest');
      ok(await page.locator('.fx').count() === 1, 'meccslista szűrhető');
      await page.fill('[name="odds-q"]', '');
      await page.locator('.fx').first().click();
      await page.waitForSelector('.price');
      ok(await page.locator('.price.best').count() === 1 && (await page.locator('.price.best').innerText()).includes('1,62'), 'a legjobb ár kiemelve');
      await page.locator('.price.best').click();
      ok(await page.inputValue('[name="odds"]') === '1,62' && (await page.inputValue('[name="match"]')).endsWith('Fradi – Paks') && await page.inputValue('[name="market"]') === 'Full Time Result' && await page.inputValue('[name="book"]') === 'pinnacle+30', 'az árra koppintva kitöltődik az űrlap');
      await page.fill('[name="p"]', '66'); await page.fill('[name="why"]', 'A vendégek kezdő kapusa hiányzik.');
      await page.fill('[name="stake"]', '1200'); // a tesztadatban vesztes után vagyunk: nagyobb tét veszteségkergetés-figyelmeztetést adna
      await page.click('#bet-btn');
      await page.waitForSelector('body[data-view="naplo"]');
      const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('hidegfej.v1')).bets.find((b) => b.fixtureId));
      ok(saved && saved.fixtureId === 'id1000001' && saved.marketId === 101 && saved.outcomeId === 101 && saved.bookmaker === 'pinnacle+30' && saved.start === startIso, 'a fogadás megőrzi az ár forrását');
      ok(await page.evaluate(() => window.__xss === undefined) && await page.locator('main img').count() === 0, 'a szerverről jött név a naplóban sem fut le');

      // Záró odds automatikusan
      await page.click('[data-oact="closing"]');
      await page.waitForFunction(() => JSON.parse(localStorage.getItem('hidegfej.v1')).bets.find((b) => b.fixtureId).closeOdds === 1.58);
      ok(JSON.parse(seen.at(-1).body).marketId === 101, 'záró odds betöltve az ártörténetből');
      ok(errors.length === 0, 'nincs JS-hiba ' + errors.join(' | '));
      await ctx.close();
    }

    // Mozgás: felpörgő szám, gyűrű, csúszó menüjelző, húzással lezárás (animációk bekapcsolva)
    {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 860 }, reducedMotion: 'no-preference' });
      const page = await ctx.newPage();
      const errors = [];
      page.on('pageerror', (e) => errors.push(e.message));
      await page.goto(origin + '/fogadas/');
      await page.evaluate(() => localStorage.setItem('hidegfej.v1', JSON.stringify({ settings: { startBankroll: 100000 }, bets: [
        { kind: 'bet', date: '2026-11-01', odds: 2, stake: 1000, p: 0.55, result: 'fuggo', match: 'Húzós meccs', created: 1 },
        { kind: 'bet', date: '2026-11-02', odds: 2, stake: 1000, p: 0.55, result: 'nyert', closeOdds: 1.9, match: 'A', created: 2 },
        { kind: 'skip', date: '2026-11-03', odds: 2, p: 0.5, match: 'B', created: 3 },
      ] })));
      await page.reload(); await page.waitForSelector('.hero-card');
      await page.waitForFunction(() => document.querySelector('.hero-card .big').textContent.replace(/\u00a0/g, ' ') === '101 000 Ft', null, { timeout: 3000 });
      ok(true, 'a bankroll felpörgő animációval a végső értékre áll');
      await page.waitForFunction(() => document.querySelector('.ring-fg').getAttribute('stroke-dashoffset') !== '1', null, { timeout: 3000 });
      ok(await page.evaluate(() => document.querySelector('#app').classList.contains('enter') && !!document.querySelector('.tab-ind')), 'belépő animáció és csúszó menüjelző');
      const ind1 = await page.evaluate(() => document.querySelector('.tab-ind').style.transform);
      await page.click('.tabs a[href="#naplo"]'); await page.waitForSelector('body[data-view="naplo"]');
      ok(await page.evaluate((a) => document.querySelector('.tab-ind').style.transform !== a, ind1), 'a menüjelző a kiválasztott fülre csúszik');
      await page.waitForTimeout(500); // a nézetváltó animáció alatt a böngésző a teljes oldalnak adja a kattintást
      await page.locator('article.bet.open').scrollIntoViewIfNeeded();
      const box = await page.locator('article.bet.open').boundingBox();
      await page.mouse.move(box.x + 60, box.y + 44);
      await page.mouse.down();
      for (let i = 1; i <= 10; i++) await page.mouse.move(box.x + 60 + i * 16, box.y + 46);
      ok(await page.locator('article.bet.swipe-win').count() === 1, 'jobbra húzáskor zöld jelzés');
      await page.mouse.up();
      await page.waitForFunction(() => JSON.parse(localStorage.getItem('hidegfej.v1')).bets.find((b) => b.match === 'Húzós meccs').result === 'nyert');
      ok(true, 'jobbra húzás után a fogadás Nyert');
      ok(errors.length === 0, 'animációk közben nincs JS-hiba ' + errors.join(' | '));
      await ctx.close();
    }

    // Heti áttekintés: főoldali kártya → nézet → AI-prompt
    {
      const ctx = await browser.newContext({ reducedMotion: 'reduce', viewport: { width: 390, height: 860 } });
      const page = await ctx.newPage();
      await page.goto(origin + '/fogadas/');
      await page.evaluate(() => { const d = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10); localStorage.setItem('hidegfej.v1', JSON.stringify({ settings: { startBankroll: 100000 }, bets: [
        { kind: 'bet', date: d, odds: 2, stake: 1000, p: 0.55, result: 'nyert', match: 'Heti A', created: 1, override: true },
        { kind: 'skip', date: d, odds: 1.8, p: 0.5, match: 'Heti B', created: 2 },
      ] })); });
      await page.reload(); await page.waitForSelector('.week-card');
      ok((await page.locator('.week-card').innerText()).includes('1 figyelmeztetés'), 'főoldal: heti kártya a figyelmeztetések számával');
      await page.click('.week-card'); await page.waitForSelector('body[data-view="het"]');
      ok((await page.locator('.lessons').innerText()).includes('felülbíráltad'), 'heti nézet: tanulságok');
      await page.click('[data-act="ai-week"]'); await page.waitForSelector('body[data-view="ai"]');
      ok((await page.inputValue('#ai-out')).includes('HETI ÁTTEKINTÉS'), 'heti AI-prompt kész az AI fülön');
      await ctx.close();
    }

    // Titkosított szinkron két eszköz között, utánzott szerverrel; értesítési ütemezés
    {
      const SERVER = 'https://hidegfej-odds.szinkron.workers.dev';
      const store = { rev: 0, at: 0, data: null }, puts = [];
      const route = async (r) => {
        const path = new URL(r.request().url()).pathname, body = JSON.parse(r.request().postData() || '{}');
        if (path === '/sync/get') return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(store) });
        if (path === '/sync/put') {
          puts.push(body.data);
          if (body.rev !== store.rev) return r.fulfill({ status: 409, contentType: 'application/json', body: JSON.stringify({ error: 'conflict', rev: store.rev }) });
          Object.assign(store, { rev: store.rev + 1, at: Date.now(), data: body.data });
          return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ rev: store.rev, at: store.at }) });
        }
        return r.fulfill({ status: 404, contentType: 'application/json', body: '{"error":"not_found"}' });
      };
      const device = async (bets) => {
        const ctx = await browser.newContext({ reducedMotion: 'reduce', viewport: { width: 390, height: 860 } });
        await ctx.route(SERVER + '/**', route);
        const page = await ctx.newPage();
        page.on('dialog', (d) => d.accept());
        await page.goto(origin + '/fogadas/');
        await page.evaluate(([b, S]) => { localStorage.setItem('hidegfej.v1', JSON.stringify({ settings: { startBankroll: 100000, oddsServer: S }, bets: b })); localStorage.setItem('hidegfej.oddskey', 'szinkron-kod-123'); }, [bets, SERVER]);
        await page.reload(); await page.click('.settings-link'); await page.waitForSelector('body[data-view="beall"]');
        return { ctx, page };
      };
      const A = await device([{ kind: 'bet', date: '2026-11-01', odds: 2, stake: 1000, p: 0.55, result: 'nyert', match: 'Csak az A-n', created: 1, id: 'aaa1' }]);
      await A.page.fill('[name="syncPass"]', 'nagyon-titkos-jelmondat');
      await A.page.click('form[data-form="sync-settings"] button[type=submit]');
      await A.page.waitForFunction(() => /Szinkron kész/.test(document.getElementById('status').textContent), null, { timeout: 15000 });
      ok(store.rev === 1 && !store.data.includes('Csak az A-n') && /^\{"v":1,"s":"[^"]+","i":"[^"]+","c":"[^"]+"\}$/.test(store.data), 'A feltöltött: a szerver csak titkosított borítékot kap, meccsnév nélkül');
      ok(await A.page.evaluate(() => !JSON.parse(localStorage.getItem('hidegfej.v1')).settings.syncPass && !JSON.stringify(JSON.parse(localStorage.getItem('hidegfej.v1'))).includes('nagyon-titkos')), 'a jelmondat nincs a mentett állapotban');

      const B = await device([{ kind: 'bet', date: '2026-11-02', odds: 1.8, stake: 500, p: 0.6, result: 'vesztett', match: 'Csak a B-n', created: 2, id: 'bbb1' }]);
      await B.page.fill('[name="syncPass"]', 'rossz-jelmondat-xx');
      await B.page.click('form[data-form="sync-settings"] button[type=submit]');
      await B.page.waitForFunction(() => /Hibás jelmondat/.test(document.getElementById('status').textContent), null, { timeout: 15000 });
      ok(store.rev === 1 && await B.page.locator('[name="syncPass"]').count() === 1, 'rossz jelmondattal nincs hozzáférés, és nem ír felül semmit');
      await B.page.fill('[name="syncPass"]', 'nagyon-titkos-jelmondat');
      await B.page.click('form[data-form="sync-settings"] button[type=submit]');
      await B.page.waitForFunction(() => /Szinkron kész/.test(document.getElementById('status').textContent), null, { timeout: 15000 });
      const bMatches = await B.page.evaluate(() => JSON.parse(localStorage.getItem('hidegfej.v1')).bets.map((b) => b.match).sort().join('|'));
      ok(bMatches === 'Csak a B-n|Csak az A-n' && store.rev === 2, 'B megkapta A tételét, és a sajátja is megmaradt (összefésülés) ' + bMatches + ' rev=' + store.rev);

      // A behúzza B tételét, törli, szinkronizál; B-n is eltűnik
      await A.page.click('[data-sact="now"]');
      await A.page.waitForFunction(() => /Szinkron kész/.test(document.getElementById('status').textContent));
      await A.page.click('.tabs a[href="#naplo"]'); await A.page.click('[data-act="filter"][data-v="mind"]');
      await A.page.locator('article.bet', { hasText: 'Csak a B-n' }).locator('[data-act="del"]').click();
      await A.page.click('.settings-link'); await A.page.click('[data-sact="now"]');
      await A.page.waitForFunction(() => /Szinkron kész/.test(document.getElementById('status').textContent) && JSON.parse(localStorage.getItem('hidegfej.v1')).deleted.includes('bbb1'));
      await B.page.click('[data-sact="now"]');
      await B.page.waitForFunction(() => JSON.parse(localStorage.getItem('hidegfej.v1')).bets.length === 1, null, { timeout: 15000 });
      ok(await B.page.evaluate(() => JSON.parse(localStorage.getItem('hidegfej.v1')).bets[0].match === 'Csak az A-n'), 'az A-n törölt tétel B-n is törlődik (sírkő), nem támad fel');

      // Értesítési ütemezés: csak idő és típus, meccsnév nélkül
      const items = await B.page.evaluate(() => {
        const soon = new Date(Date.now() + 3 * 86400e3), d = new Date(soon.getTime() - soon.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
        state.bets.push(HF.cleanBet({ kind: 'bet', date: d, time: '20:00', odds: 2, stake: 100, match: 'Titkos meccs', id: 'ccc1' }));
        state.bets.push(HF.cleanBet({ kind: 'watch', date: d, odds: 1.8, p: 0.55, target: 1.9, match: 'Titkos várólista', id: 'ddd1', fixtureId: 'id1000009', start: soon.toISOString(), marketId: 101, outcomeId: 101 }));
        state.settings.pauseUntil = Date.now() + 86400e3;
        return SYNC.scheduleItems();
      });
      ok(items.length === 3 && items.map((x) => x.kind).sort().join() === 'pause,result,watch' && !JSON.stringify(items).includes('Titkos') && items.find((x) => x.kind === 'watch').watch.target === 1.9, 'értesítési ütemezés: eredmény, várólista, szünet, meccsnév nélkül');
      await A.ctx.close(); await B.ctx.close();
    }

    // Pénzmozgás havi limittel, keresés, duplikálás, automatikus hűtési idő
    {
      const ctx = await browser.newContext({ reducedMotion: 'reduce', viewport: { width: 390, height: 860 } });
      const page = await ctx.newPage();
      page.on('dialog', (d) => d.accept());
      await page.goto(origin + '/fogadas/');
      await page.evaluate(() => { const d = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10); localStorage.setItem('hidegfej.v1', JSON.stringify({ settings: { startBankroll: 100000, depositLimit: 30000, autoCool: true }, bets: [
        ...[1, 2, 3].map((i) => ({ kind: 'bet', date: d, odds: 2, stake: 1000, p: 0.55, result: 'fuggo', match: 'Vesztes ' + i, league: 'NB I', sport: 'foci', created: i })),
        { kind: 'bet', date: d, odds: 1.9, stake: 1000, p: 0.6, result: 'nyert', match: 'Sinner – Rune', sport: 'tenisz', created: 9 },
      ] })); });
      await page.reload(); await page.click('.tabs a[href="#naplo"]'); await page.waitForSelector('body[data-view="naplo"]');
      // keresés és sportszűrő
      await page.click('[data-act="filter"][data-v="mind"]');
      await page.fill('[name="nq"]', 'sinner');
      ok(await page.locator('#naplo-list article').count() === 1 && await page.evaluate(() => document.activeElement.name === 'nq'), 'napló: keresés, a mező megtartja a fókuszt');
      await page.fill('[name="nq"]', '');
      await page.selectOption('[name="nsport"]', 'foci');
      ok(await page.locator('#naplo-list article').count() === 3, 'napló: sportági szűrő');
      await page.selectOption('[name="nsport"]', '');
      // befizetés a limit felett
      await page.click('[data-act="filter"][data-v="penz"]');
      await page.fill('[name="cashAmount"]', '40000');
      await page.click('form[data-form="cash"] button[type=submit]');
      ok((await page.locator('#status').innerText()).includes('túllépi') && await page.locator('#cash-override-row').isVisible() && await page.evaluate(() => !JSON.parse(localStorage.getItem('hidegfej.v1')).bets.some((b) => b.kind === 'cash')), 'limit feletti befizetés csak tudatos megerősítéssel');
      await page.check('[name="cashOverride"]');
      await page.click('form[data-form="cash"] button[type=submit]');
      await page.waitForSelector('article.bet.cash');
      ok((await page.locator('article.bet.cash').innerText()).includes('havi limit felett') && (await page.locator('#bank').innerText()).replace(/\u00a0/g, ' ').includes('140 900'), 'befizetés rögzítve, jelölve, a bankrollban megjelenik');
      // duplikálás
      await page.click('[data-act="filter"][data-v="lezart"]');
      await page.click('#naplo-list [data-act="dup"]');
      await page.waitForSelector('form[data-form="bet"]');
      ok(await page.inputValue('[name="match"]') === 'Sinner – Rune' && await page.inputValue('[name="odds"]') === '' && await page.inputValue('[name="p"]') === '60', 'duplikálás: az adatok átjönnek, az odds üres');
      // hűtési idő: 3 vesztes lezárás után
      await page.click('.tabs a[href="#naplo"]'); await page.click('[data-act="filter"][data-v="fuggo"]');
      for (let i = 0; i < 3; i++) await page.locator('[data-act="quick"][data-v="vesztett"]').first().click();
      ok(await page.evaluate(() => JSON.parse(localStorage.getItem('hidegfej.v1')).settings.pauseUntil > Date.now() + 11 * 3600e3) && (await page.locator('#status').innerText()).includes('hűtési idő'), 'három vesztes után automatikus 12 órás hűtési idő');
      await ctx.close();
    }

    // Lejárt függő fogadás: sáv a kalkulátoron, kattintásra a függő fogadások
    {
      const ctx = await browser.newContext({ reducedMotion: 'reduce', viewport: { width: 390, height: 800 } });
      const page = await ctx.newPage();
      await page.goto(origin + '/fogadas/');
      await page.evaluate(() => localStorage.setItem('hidegfej.v1', JSON.stringify({ settings: { startBankroll: 50000 }, bets: [{ kind: 'bet', date: '2020-01-01', odds: 2, stake: 500, p: 0.55, match: 'Régi meccs' }] })));
      await page.reload();
      await page.click('.banner');
      await page.waitForSelector('body[data-view="naplo"]');
      ok((await page.locator('.banner').innerText()).includes('1 függő') && (await page.locator('article.bet .bet-title').innerText()) === 'Régi meccs', 'lejárt függő fogadásra figyelmeztet, és a naplóba visz');
      await ctx.close();
    }

    // Széles betűtípus (a CI-gépeken jellemző DejaVu Sans) mellett is minden nézet elfér 320 px-en.
    {
      const ctx = await browser.newContext({ reducedMotion: 'reduce', viewport: { width: 320, height: 800 }, bypassCSP: true });
      const page = await ctx.newPage();
      await page.goto(origin + '/fogadas/');
      await page.evaluate(() => localStorage.setItem('hidegfej.v1', JSON.stringify({ settings: { startBankroll: 1234567 }, bets: [{ kind: 'bet', date: '2026-11-01', odds: 2.05, stake: 24690, p: 0.55, result: 'nyert', match: 'Paris Saint-Germain – Borussia Mönchengladbach', market: 'Mindkét csapat szerez gólt' }] })));
      for (const v of ['home', 'het', 'kalk', 'tipp', 'naplo', 'stat', 'ai', 'beall']) {
        await page.goto(origin + '/fogadas/#' + v); await page.reload();
        await page.addStyleTag({ content: '*{font-family:"DejaVu Sans",Verdana,sans-serif!important}' });
        await page.evaluate(() => document.querySelectorAll('details').forEach((d) => (d.open = true)));
        const over = await overflow(page);
        ok(over.length === 0, `széles betűvel, 320px: ${v} elfér ${over.join(' ')}`);
      }
      await ctx.close();
    }
  } finally {
    await browser.close();
    server.close();
  }
  console.log(`\n${count} ellenőrzés rendben.`);
})().catch((e) => { console.error(e); process.exit(1); });
