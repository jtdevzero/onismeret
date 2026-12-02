// Böngészős végponttól végpontig teszt: TV-oldal + két telefonos kontroller ugyanabban a böngészőben,
// 'local' (BroadcastChannel) kapcsolattal. Lobby, QR, karakterválasztás, indítás a telefonról, osztott
// képernyő, vezetés a telefonról, tárgyhasználat, eredmények a telefonon.
// Futtatás a repó gyökeréből: node kart-racer/tests/browser.cjs
// Opcionális: NPM_DIR=<node_modules> a CDN-csomagok helyi kiszolgálásához (three, qrcode-generator, peerjs),
// CHROME=<útvonal> rendszer-Chrome-hoz, SHOT_DIR=<mappa> képernyőképekhez.
const { chromium } = require('playwright');
const { spawn } = require('node:child_process');
const path = require('node:path');
const fs = require('node:fs');

const ROOT = path.resolve(__dirname, '..', '..');
const PORT = 8790;
const BASE = `http://127.0.0.1:${PORT}/kart-racer/`;

(async () => {
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], { cwd: ROOT, stdio: 'ignore' });
  await new Promise(r => setTimeout(r, 800));
  const browser = await chromium.launch({
    executablePath: process.env.CHROME || undefined,
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'],
  });
  let failed = false;
  const fail = msg => { console.error('HIBA:', msg); failed = true; process.exitCode = 1; };
  const errors = [];
  try {
    const ctx = await browser.newContext();
    if (process.env.NPM_DIR) {
      await ctx.route('https://cdn.jsdelivr.net/npm/**', route => {
        const m = new URL(route.request().url()).pathname.match(/^\/npm\/(@?[^@/]+)@[^/]+\/(.*)$/);
        const file = m && path.join(process.env.NPM_DIR, m[1], m[2]);
        if (file && fs.existsSync(file)) route.fulfill({ body: fs.readFileSync(file), contentType: 'text/javascript' });
        else route.abort();
      });
    }
    const watch = (page, name) => {
      page.on('console', m => { if (m.type() === 'error') errors.push(`${name}: ${m.text()}`); });
      page.on('pageerror', e => errors.push(`${name}: ${e.message}`));
    };
    const shot = (page, name) => process.env.SHOT_DIR && page.screenshot({ path: path.join(process.env.SHOT_DIR, name) });

    // TV
    const tv = await ctx.newPage();
    await tv.setViewportSize({ width: 1280, height: 720 });
    watch(tv, 'tv');
    await tv.goto(`${BASE}?net=local&quality=0.5`);
    await tv.waitForFunction(() => document.body.classList.contains('ready') && window.__kartRacer && window.__kartRacer.code, null, { timeout: 30000 });
    const code = await tv.evaluate(() => window.__kartRacer.code);
    if (!/^[A-Z]{4}$/.test(code)) fail(`rossz szobakód: ${code}`);
    await tv.waitForFunction(() => document.getElementById('qr') && document.getElementById('qr').dataset.code, null, { timeout: 10000 }).catch(() => fail('nem rajzolódott ki a QR-kód'));

    // Két telefon (fekvő képernyő)
    const phones = [];
    for (const [i, name, ch] of [[0, 'Anna', 'nyx'], [1, 'Bence', 'bitmagus']]) {
      const ph = await ctx.newPage();
      await ph.setViewportSize({ width: 844, height: 390 });
      watch(ph, `telefon${i + 1}`);
      await ph.goto(`${BASE}play/?room=${code}&net=local`);
      await ph.waitForFunction(() => window.__ctrl);
      await ph.evaluate(([n, c]) => window.__ctrl.join(n, c), [name, code]);
      await ph.waitForFunction(() => document.body.dataset.screen === 'lobby', null, { timeout: 10000 }).catch(() => fail(`${name} nem jutott a lobbiba`));
      await ph.click(`.char[data-id="${ch}"]`);
      phones.push({ ph, name, ch });
    }
    await tv.waitForFunction(() => window.__kartRacer.players.length === 2 && window.__kartRacer.players.every(p => p.char), null, { timeout: 5000 }).catch(() => fail('a TV nem látja a két játékost'));
    const chars = await tv.evaluate(() => window.__kartRacer.players.map(p => p.char));
    if (chars.join() !== 'nyx,bitmagus') fail(`karakterválasztás: ${chars}`);
    const isLeader = await phones[0].ph.evaluate(() => !document.getElementById('leader-box').hidden);
    const notLeader = await phones[1].ph.evaluate(() => document.getElementById('leader-box').hidden);
    if (!isLeader || !notLeader) fail('a házigazda-jelölés hibás');
    await shot(tv, 'tv-lobby.png');
    await shot(phones[0].ph, 'phone-lobby.png');

    // Indítás az első telefonról
    await phones[0].ph.click('#start-btn');
    await tv.waitForFunction(() => window.__kartRacer.phase === 'countdown' || window.__kartRacer.phase === 'race', null, { timeout: 5000 }).catch(() => fail('nem indult el a verseny'));
    for (const { ph } of phones) {
      await ph.waitForFunction(() => document.body.dataset.screen === 'pad', null, { timeout: 5000 }).catch(() => fail('a telefon nem váltott kontrollerre'));
      await ph.evaluate(() => { window.__ctrl.setTouch(0, true); document.getElementById('calib').hidden = true; });
    }
    const racers = await tv.evaluate(() => ({ n: window.__kartRacer.racers.length, humans: window.__kartRacer.racers.filter(r => r.human).length, vps: document.querySelectorAll('#hud .vp').length }));
    if (racers.n !== 8 || racers.humans !== 2) fail(`mezőny: ${JSON.stringify(racers)}`);
    if (racers.vps !== 2) fail(`osztott képernyő: ${racers.vps} nézet`);

    await tv.waitForFunction(() => window.__kartRacer.phase === 'race', null, { timeout: 30000 });
    await tv.waitForTimeout(5000);
    const sp = await tv.evaluate(() => window.__kartRacer.racers.filter(r => r.human).map(r => r.state.speed));
    if (!sp.every(v => v > 10)) fail(`a telefonos gáz nem gyorsít: ${sp.map(v => v.toFixed(1))}`);
    const ai = await tv.evaluate(() => window.__kartRacer.racers.filter(r => !r.human).map(r => r.state.speed));
    if (!(ai.filter(v => v > 10).length >= 4)) fail(`az AI nem halad: ${ai.map(v => v.toFixed(1))}`);

    // Kormány a telefonról: jobbra
    const h0 = await tv.evaluate(() => window.__kartRacer.racers.find(r => r.human).state.h);
    await phones[0].ph.evaluate(() => window.__ctrl.setTouch(1, true));
    await tv.waitForFunction(h => window.__kartRacer.racers.find(r => r.human).state.h < h - 0.15, h0, { timeout: 10000 }).catch(() => {});
    await phones[0].ph.evaluate(() => window.__ctrl.setTouch(0, true));
    const h1 = await tv.evaluate(() => window.__kartRacer.racers.find(r => r.human).state.h);
    if (!(h1 < h0 - 0.15)) fail(`a telefonos kormány nem fordít jobbra: ${h0.toFixed(2)} → ${h1.toFixed(2)}`);

    // Tárgy: bombát adunk, a telefonról elsütjük
    await tv.evaluate(() => { const r = window.__kartRacer.racers.find(x => x.human); r.item = 'bomb'; r.rolling = 0; });
    await phones[0].ph.evaluate(() => window.__ctrl.item('forward'));
    const used = await tv.waitForFunction(() => window.__kartRacer.racers.find(x => x.human).item === null, null, { timeout: 5000 }).then(() => true, () => false);
    if (!used) fail('a telefonról nem lehet tárgyat használni');
    await tv.waitForTimeout(700);
    await shot(tv, 'tv-race-2p.png');
    await shot(phones[0].ph, 'phone-pad.png');
    const hud = await phones[0].ph.evaluate(() => document.getElementById('h-place').textContent);
    if (!/^\d\/8$/.test(hud)) fail(`a telefon nem kap HUD-ot: "${hud}"`);

    // Eredmények: a két játékos célba érését szimuláljuk
    await tv.evaluate(() => { for (const r of window.__kartRacer.race.racers) if (r.human) { r.finished = true; r.finishTime = 123.4; } });
    await tv.waitForFunction(() => window.__kartRacer.phase === 'results', null, { timeout: 5000 }).catch(() => fail('nem jött eredménylista'));
    await phones[0].ph.waitForFunction(() => document.body.dataset.screen === 'results' && document.querySelectorAll('#res-list li').length === 8, null, { timeout: 5000 }).catch(() => fail('a telefon nem mutat eredményt'));
    await shot(tv, 'tv-results.png');

    // Visszavágó a házigazda telefonjáról
    await phones[0].ph.click('#rematch');
    await tv.waitForFunction(() => window.__kartRacer.phase === 'countdown', null, { timeout: 5000 }).catch(() => fail('a visszavágó nem indult'));

    // Vissza a lobbiba; a házigazda pályát és módot vált a telefonján: Kristályhágó, időfutam
    await tv.keyboard.press('Escape');
    await phones[0].ph.waitForFunction(() => document.body.dataset.screen === 'lobby', null, { timeout: 5000 }).catch(() => fail('a telefon nem tért vissza a lobbiba'));
    await phones[0].ph.click('.track-card[data-id="fenyves"]');
    await phones[0].ph.click('#gmode button[data-v="timetrial"]');
    await tv.waitForFunction(() => window.__kartRacer.settings.track === 'fenyves' && window.__kartRacer.settings.mode === 'timetrial', null, { timeout: 5000 }).catch(() => fail('a pálya- vagy módválasztás nem jutott el a TV-re'));
    await tv.waitForTimeout(800);
    await shot(tv, 'tv-lobby-fenyves.png');
    await shot(phones[0].ph, 'phone-leader.png');
    await phones[0].ph.click('#start-btn');
    await tv.waitForFunction(() => window.__kartRacer.phase === 'countdown', null, { timeout: 5000 }).catch(() => fail('az időfutam nem indult'));
    const trial = await tv.evaluate(() => ({ n: window.__kartRacer.racers.length, theme: window.__kartRacer.track ? window.__kartRacer.track.theme : null, boxes: window.__kartRacer.items.boxes.length }));
    if (trial.n !== 2 || trial.theme !== 'crystal' || trial.boxes !== 0) fail(`időfutam: ${JSON.stringify(trial)}`);
    for (const { ph } of phones) await ph.evaluate(() => { window.__ctrl.setTouch(0, true); document.getElementById('calib').hidden = true; });
    await tv.waitForFunction(() => window.__kartRacer.phase === 'race', null, { timeout: 30000 });
    await tv.waitForTimeout(4000);
    await shot(tv, 'tv-trial-fenyves.png');

    const relevant = errors.filter(e => !/favicon|peerjs|ERR_FAILED|net::/i.test(e));
    if (relevant.length) fail(`konzolhiba: ${relevant.join(' | ')}`);
    if (!failed) console.log(`OK · szoba ${code} · 2 telefon · 8 versenyző · ${sp.map(v => Math.round(v * 3.6)).join('/')} km/h a telefonos gázzal`);
  } catch (e) {
    fail(e.stack || e.message);
    if (errors.length) console.error('Konzol:', errors.slice(0, 8).join(' | '));
  } finally {
    await browser.close();
    server.kill();
  }
})();
