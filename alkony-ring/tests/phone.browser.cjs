// Böngészős teszt a több játékoshoz: telefon mint kontroller (helyi teszt-átvitellel, ?net=local),
// váró, osztott képernyő, telefonos menüvezérlés, szünet, leválás, külön kontroller beszállása.
// A telefon itt egy második böngészőlap, a kontroller EMULÁLT – valódi eszközön külön kell kipróbálni.
// Futtatás: node tests/phone.browser.cjs   (SHOT_DIR=<mappa> képernyőképekhez)
const { chromium } = require('playwright');
const { spawn } = require('node:child_process');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const PORT = 3178, BASE = `http://127.0.0.1:${PORT}/`;
const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], { cwd: ROOT, stdio: 'ignore' });
  await sleep(800);
  const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  const errors = [];
  let failed = false;
  const check = (ok, name, detail = '') => { if (!ok) { failed = true; process.exitCode = 1; } console.log(`${ok ? 'OK  ' : 'HIBA'} ${name}${detail ? ' – ' + detail : ''}`); };
  const ctx = await browser.newContext({ viewport: { width: 960, height: 540 } });
  const watch = (pg, tag) => { pg.on('console', m => { if (m.type() === 'error') errors.push(`${tag}: ${m.text()}`); }); pg.on('pageerror', e => errors.push(`${tag} pageerror: ${e.message}`)); };
  const page = await ctx.newPage();
  watch(page, 'gép');
  const shot = (pg, name) => process.env.SHOT_DIR && pg.screenshot({ path: path.join(process.env.SHOT_DIR, name) });
  const rowClick = (panel, label) => page.evaluate(([p, l]) => { [...document.querySelectorAll(`#panel-${p} .row`)].find(b => b.textContent.includes(l)).click(); }, [panel, label]);
  try {
    // emulált kontroller a gépen (a 2. részhez), kezdetben nincs csatlakoztatva
    await page.addInitScript(() => {
      const mk = () => ({ id: 'Emulált kontroller', index: 0, connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) });
      window.__pad = null;
      window.__padOn = () => { window.__pad = mk(); };
      window.__padBtn = (i, v) => { window.__pad.buttons[i] = { pressed: v > 0.5, value: v }; };
      navigator.getGamepads = () => (window.__pad ? [window.__pad] : []);
    });
    await page.goto(BASE + '?gfx=light&net=local');
    await page.waitForFunction(() => window.__alkony && document.getElementById('loading').hidden, null, { timeout: 90000 });

    // ---------- 1. Váró, telefon csatlakozása ----------
    await rowClick('main', 'Játékosok és telefonok');
    await rowClick('lobby', 'Telefonok fogadása');
    await page.waitForFunction(() => __alkony.phones.status === 'ready', null, { timeout: 5000 });
    const url = await page.evaluate(() => __alkony.joinUrl);
    check(/\/play\/\?r=[A-Z]{4}/.test(url) && await page.evaluate(() => !document.querySelector('.lobby-qr').hidden), 'a váró szobakódot és QR-kódot mutat', url);
    const phone = await ctx.newPage();
    watch(phone, 'telefon');
    await phone.setViewportSize({ width: 740, height: 360 });
    await phone.goto(url);
    check(await phone.inputValue('#room') === await page.evaluate(() => __alkony.phones.code), 'a telefon a linkből kitölti a szobakódot');
    await phone.fill('#name', 'Teszt Elek');
    await phone.click('#join-btn');
    await phone.waitForFunction(() => __phone.joined && __phone.host.screen === 'lobby', null, { timeout: 8000 });
    const roster = await page.evaluate(() => __alkony.roster);
    check(roster.length === 2 && roster[1].kind === 'phone' && roster[1].name === 'Teszt Elek', 'a telefon játékosként megjelenik a váróban', roster.map(r => `${r.name} (${r.kind})`).join(', '));
    check(await phone.evaluate(() => document.getElementById('pad').hidden && !document.getElementById('remote').hidden), 'menüben a telefon távirányítót mutat');
    await shot(page, '10-varo.png'); await shot(phone, '11-telefon-menu.png');

    // ---------- 2. Külön kontroller beszáll az X gombbal ----------
    await page.evaluate(() => __padOn());
    await sleep(200);
    await page.evaluate(() => __padBtn(2, 1)); await sleep(120); await page.evaluate(() => __padBtn(2, 0)); await sleep(150);
    check((await page.evaluate(() => __alkony.roster)).map(r => r.kind).join() === 'local,pad,phone', 'a kontroller X gombbal külön játékosként beszáll');
    await page.evaluate(() => __padBtn(2, 1)); await sleep(120); await page.evaluate(() => __padBtn(2, 0)); await sleep(150);
    check((await page.evaluate(() => __alkony.roster)).length === 2, 'újabb X-szel kiszáll');

    // ---------- 3. A telefon indítja a futamot; osztott képernyő ----------
    await phone.click('[data-act="up"]'); await sleep(150); // a fókusz a „Verseny indítása” sorra
    check(await page.evaluate(() => __alkony.focus) === 'go', 'a telefon nyilai mozgatják a menüfókuszt');
    await phone.click('[data-act="accept"]');
    await page.waitForFunction(() => __alkony.screen === 'play', null, { timeout: 5000 });
    const st = await page.evaluate(() => ({ players: __alkony.players, racers: __alkony.session.race.racers.length, views: document.querySelectorAll('.vhud').length }));
    check(st.players.length === 2 && st.racers === 4 && st.views === 2, 'a telefon OK gombja elindítja a futamot: 2 játékos + 2 gépi, 2 képrész');
    await phone.waitForFunction(() => !document.getElementById('pad').hidden, null, { timeout: 5000 });
    await page.waitForFunction(() => __alkony.session.race.phase === 'race', null, { timeout: 15000 });
    const before = await page.evaluate(() => __alkony.players);
    await phone.dispatchEvent('[data-in="th"]', 'pointerdown', { pointerId: 1 });
    await sleep(5000);
    const mid = await page.evaluate(() => __alkony.players);
    check(mid[1].speed > 8 && mid[0].speed < 1, 'a telefon gázgombja csak a saját kartját viszi', `telefon ${mid[1].speed.toFixed(1)} m/s, billentyűzet ${mid[0].speed.toFixed(1)} m/s`);
    await page.keyboard.down('ArrowUp');
    await sleep(2500);
    const after = await page.evaluate(() => __alkony.players);
    check(after[0].speed > 5, 'a billentyűzetes játékos külön vezet', `${after[0].speed.toFixed(1)} m/s`);
    await page.keyboard.up('ArrowUp');
    // kormányzás a csúszkával: jobbra húzva pozitív kormányérték megy át
    const box = await phone.locator('#steer-zone').boundingBox();
    await phone.dispatchEvent('#steer-zone', 'pointerdown', { pointerId: 2, clientX: box.x + box.width * 0.9, clientY: box.y + box.height / 2 });
    await sleep(200);
    check(await phone.evaluate(() => __phone.state.s) > 0.5, 'az érintőcsúszka kormányoz');
    await phone.dispatchEvent('#steer-zone', 'pointerup', { pointerId: 2 });
    check(/hely/.test(await phone.textContent('#h-status')), 'a telefon kiírja a helyezést és a kört', await phone.textContent('#h-status'));
    await shot(page, '12-osztott.png'); await shot(phone, '13-telefon-vezetes.png');
    void before;

    // ---------- 4. Szünet a telefonról, folytatás ----------
    await phone.click('#pause-btn');
    await page.waitForFunction(() => __alkony.paused && __alkony.menu === 'pause', null, { timeout: 3000 });
    await phone.waitForFunction(() => !document.getElementById('remote').hidden, null, { timeout: 3000 });
    check(true, 'a telefon szünetgombja megállítja a futamot, a telefon távirányítóra vált');
    await phone.click('[data-act="accept"]'); // Folytatás
    await page.waitForFunction(() => !__alkony.paused, null, { timeout: 3000 });
    check(true, 'a telefon OK gombja folytatja');

    // ---------- 5. A telefon leválik verseny közben ----------
    await phone.close();
    await page.waitForFunction(() => __alkony.paused, null, { timeout: 8000 });
    const note = await page.evaluate(() => __alkony.pauseNote);
    check(/telefonja levált/.test(note), 'telefon leválása: szünet egyértelmű üzenettel', note);
    await shot(page, '14-telefon-levalt.png');

    // ---------- 6. Öt telefon: közös kamera, állástábla ----------
    await page.evaluate(() => { [...document.querySelectorAll('#panel-pause .row')].find(b => b.textContent.includes('Főmenü')).click(); });
    const many = [];
    for (let i = 0; i < 5; i++) {
      const ph = await ctx.newPage();
      watch(ph, 'telefon' + i);
      await ph.addInitScript(k => { try { localStorage.setItem('alkony.phone.cid', 'tesztphone' + k); } catch { /* nincs tároló */ } }, i);
      await ph.goto(url);
      await ph.fill('#name', 'Játékos ' + (i + 1));
      await ph.click('#join-btn');
      await ph.waitForFunction(() => __phone.joined, null, { timeout: 8000 });
      many.push(ph);
    }
    const big = await page.evaluate(() => __alkony.roster);
    check(big.length === 6, 'öt telefon + billentyűzet a váróban', big.map(r => r.name).join(', '));
    await rowClick('main', 'Gyors verseny');
    await page.waitForFunction(() => __alkony.screen === 'play' && __alkony.session.race.phase === 'race', null, { timeout: 20000 });
    for (const ph of many) await ph.dispatchEvent('[data-in="th"]', 'pointerdown', { pointerId: 1 });
    await sleep(6000);
    const sh = await page.evaluate(() => ({ shared: __alkony.shared, n: __alkony.players.length, racers: __alkony.session.race.racers.length, moving: __alkony.players.filter(p => p.speed > 5).length, tags: [...document.querySelectorAll('.tag')].filter(t => t.style.display !== 'none').length, board: document.querySelectorAll('.board li').length }));
    check(sh.shared && sh.n === 6 && sh.racers === 6 && sh.board === 6, '6 játékos: közös kamera állástáblával, gépi ellenfél nélkül');
    check(sh.moving >= 5 && sh.tags >= 5, 'mind az öt telefonos kart halad, a névcímkék látszanak', `${sh.moving} halad, ${sh.tags} címke`);
    await shot(page, '15-kozos-kamera.png');
    check(errors.length === 0, 'nincs konzolhiba', errors.slice(0, 5).join(' | '));
  } catch (e) {
    check(false, 'a teszt megszakadt', e.message);
    if (errors.length) console.log('konzol:', errors.slice(0, 8).join('\n'));
  }
  await browser.close();
  server.kill();
  console.log(failed ? '\nTELEFONOS TESZT: HIBA' : '\nTELEFONOS TESZT: minden ellenőrzés rendben');
})();
