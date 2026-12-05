// Böngészős végigjátszás (Playwright + Chromium): menü, időfutam billentyűzettel, mentés újratöltés után,
// hibás mentés, emulált gamepad (kormány, menü, szünet, újrakezdés, leválás), teljes 3 körös verseny,
// visszavágó, teljesítménymérés. Futtatás: node tests/browser.cjs
// Opcionális: SHOT_DIR=<mappa> képernyőképekhez, CHROME=<útvonal> másik Chromiumhoz, PERF=0 a mérés kihagyásához.
// A gamepad itt EMULÁLT (felülírt navigator.getGamepads), nem fizikai kontroller.
const { chromium } = require('playwright');
const { spawn } = require('node:child_process');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const PORT = 3177, BASE = `http://127.0.0.1:${PORT}/`;
const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], { cwd: ROOT, stdio: 'ignore' });
  await sleep(800);
  const browser = await chromium.launch({
    executablePath: process.env.CHROME || undefined,
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'],
  });
  const results = [], errors = [];
  let failed = false;
  const check = (ok, name, detail = '') => { results.push(`${ok ? 'OK  ' : 'HIBA'} ${name}${detail ? ' – ' + detail : ''}`); if (!ok) { failed = true; process.exitCode = 1; } console.log(results.at(-1)); };
  const ctx = await browser.newContext({ viewport: { width: 640, height: 360 } });
  const page = await ctx.newPage();
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  page.on('requestfailed', r => errors.push('sikertelen kérés: ' + r.url()));
  const shot = name => process.env.SHOT_DIR && page.screenshot({ path: path.join(process.env.SHOT_DIR, name) });
  const ev = fn => page.evaluate(fn);
  const A = () => ev(() => ({ screen: __alkony.screen, menu: __alkony.menu, focus: __alkony.focus, paused: __alkony.paused, mode: __alkony.mode }));
  const load = async (query = '?gfx=light') => {
    await page.goto(BASE + query);
    await page.waitForFunction(() => window.__alkony && document.getElementById('loading').hidden, null, { timeout: 90000 });
  };
  const key = k => page.keyboard.press(k);

  // Billentyűzetes „pilóta”: a játék vezetési tippje alapján nyilakat nyom, mint egy ember.
  const held = new Set();
  const hold = async (k, on) => { if (on && !held.has(k)) { held.add(k); await page.keyboard.down(k); } else if (!on && held.has(k)) { held.delete(k); await page.keyboard.up(k); } };
  const releaseAll = async () => { for (const k of [...held]) await hold(k, false); };
  async function driveKeys(until, { seconds = 150, drift = false } = {}) {
    const t0 = Date.now();
    let drifted = 0;
    while (Date.now() - t0 < seconds * 1000) {
      const h = await ev(() => { const h = __alkony.hint(), p = __alkony.session.player; return { ...h, laps: p.lapTimes.length, drifting: p.state.drifting, tier: p.state.driftTier, boost: p.state.boostTime, frac: h.along / __alkony.track.length }; });
      if (until(h)) break;
      const target = h.target * 0.86;
      await hold('ArrowUp', h.forward < target);
      await hold('ArrowDown', h.forward > target + 5);
      await hold('ArrowLeft', h.steer < -0.12);
      await hold('ArrowRight', h.steer > 0.12);
      if (drift) {
        // a Nagy Ívben drift szóközzel: töltés az első szintig, majd elengedés
        const want = h.frac > 0.22 && h.frac < 0.36 && h.tier < 1 && h.speed > 14 && drifted < 1;
        if (held.has('Space') && h.tier >= 1) { await hold('Space', false); drifted++; }
        else await hold('Space', want && (h.drifting !== 0 || Math.abs(h.steer) > 0.05));
      }
      await sleep(40);
    }
    await releaseAll();
    return drifted;
  }

  // Emulált szabványos gamepad
  const padInstall = () => ev(() => {
    window.fakePad = { id: 'Emulált szabványos gamepad', index: 0, connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) };
    window.padOn = true;
    Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: () => (window.padOn ? [window.fakePad] : [null]) });
  });
  const padBtn = (i, v) => page.evaluate(([i, v]) => { fakePad.buttons[i] = { pressed: v > 0.5, value: v }; }, [i, v]);
  const padTap = async i => { await padBtn(i, 1); await sleep(160); await padBtn(i, 0); await sleep(160); };
  const padAxis = v => page.evaluate(v => { fakePad.axes[0] = v; }, v);
  async function drivePad(until, { seconds = 200 } = {}) {
    const t0 = Date.now();
    while (Date.now() - t0 < seconds * 1000) {
      const h = await ev(() => { const h = __alkony.hint(), s = __alkony.session; return { ...h, racePhase: s.race.phase, finished: s.player.finished, place: s.player.place, menu: __alkony.menu }; });
      if (until(h)) break;
      const target = h.target * 0.9;
      await page.evaluate(([steer, thr, brk]) => {
        fakePad.axes[0] = steer;
        fakePad.buttons[7] = { pressed: thr > 0.5, value: thr };
        fakePad.buttons[6] = { pressed: brk > 0.5, value: brk };
      }, [Math.max(-1, Math.min(1, h.steer * 1.2)), h.forward < target ? 1 : 0, h.forward > target + 5 ? 1 : 0]);
      await sleep(40);
    }
    await page.evaluate(() => { fakePad.axes[0] = 0; fakePad.buttons[7] = { pressed: false, value: 0 }; fakePad.buttons[6] = { pressed: false, value: 0 }; });
  }

  try {
    // ---------- 1. Indulás és menü billentyűzettel ----------
    await load();
    await ev(() => { localStorage.clear(); });
    await load();
    let a = await A();
    check(a.screen === 'menu' && a.menu === 'main' && a.focus === 'trial', 'friss indulás: főmenü, fókusz az Időfutamon');
    check(await ev(() => document.title) === 'Alkony-ring | Kart Lab', 'oldalcím');
    await shot('01-fomenu.png');
    await key('ArrowDown'); await sleep(150);
    check((await A()).focus === 'race', 'menü: le nyíl a következő sorra lép');
    await key('ArrowDown'); await key('ArrowRight'); await sleep(150);
    const ch = await ev(() => __alkony.settings.character);
    check(ch !== 'nyx', 'menü: jobb nyíl versenyzőt vált', ch);
    await key('ArrowLeft'); await key('ArrowUp'); await key('ArrowUp'); await sleep(150);
    check((await A()).focus === 'trial', 'menü: fel nyíl visszalép');

    // ---------- 2. Időfutam billentyűzettel: szabályos kör, drift → turbó, rekord, szellem ----------
    await key('Enter');
    await sleep(300);
    a = await A();
    check(a.screen === 'play' && a.mode === 'trial', 'Enter elindítja az Időfutamot');
    check(await ev(() => __alkony.session.race.racers.length) === 1, 'időfutamban csak a játékos van a pályán (a szellem nem ütközhet)');
    await page.waitForFunction(() => __alkony.session.race.phase === 'race', null, { timeout: 30000 });
    const drifted = await driveKeys(h => h.laps >= 1, { seconds: 150, drift: true });
    const lap1 = await ev(() => ({ laps: __alkony.session.player.lapTimes.slice(), rec: __alkony.records.lap, ghost: !!__alkony.ghost, ghostN: __alkony.ghost && __alkony.ghost.n, clean: __alkony.session.lastLap && __alkony.session.lastLap.clean, walls: __alkony.session.player.state.wallHits }));
    check(lap1.laps.length >= 1 && lap1.clean, 'billentyűzettel lement egy szabályos kör', lap1.laps.map(t => t.toFixed(2) + ' s').join(', '));
    check(drifted >= 1, 'szóközös drift feltöltött és elengedve turbót adott');
    check(lap1.rec && Math.abs(lap1.rec - Math.min(...lap1.laps)) < 1e-6 && lap1.ghost, 'a legjobb kör és a szellem elmentve', `rekord ${lap1.rec && lap1.rec.toFixed(2)} s, ${lap1.ghostN} minta`);
    await driveKeys(h => h.frac > 0.25 && h.lap >= 2, { seconds: 40 });
    check(await ev(() => __alkony.ghostVisible), 'a második körben látszik a szellemgokart');
    await shot('02-idofutam-szellem.png');
    // visszahelyezés (R): nem számít rekordnak
    await key('KeyR'); await sleep(400);
    check(await ev(() => __alkony.session.player.lapClean === false && __alkony.session.player.resets === 1), 'R: visszahelyezés, a kör „nem rekord” jelzést kap');
    // szünet és folytatás billentyűzettel
    await key('Escape'); await sleep(250);
    a = await A();
    check(a.paused && a.menu === 'pause', 'Esc szüneteltet');
    const t1 = await ev(() => __alkony.session.race.time); await sleep(600);
    check(await ev(() => __alkony.session.race.time) === t1, 'szünet alatt áll a szimuláció');
    await key('Escape'); await sleep(250);
    check(!(await A()).paused, 'Esc folytat');
    // azonnali újrakezdés egy gombbal (T)
    await key('KeyT'); await sleep(300);
    check(await ev(() => __alkony.session.race.phase === 'countdown' && __alkony.session.player.lap === 0), 'T: azonnali újrakezdés');

    // ---------- 3. Mentés újratöltés után ----------
    await load();
    const after = await ev(() => ({ rec: __alkony.records.lap, ghost: !!__alkony.ghost, note: document.querySelector('#panel-main .panel-note').textContent }));
    check(after.rec && Math.abs(after.rec - lap1.rec) < 1e-6 && after.ghost, 'újratöltés után megvan a rekord és a szellem', after.note);

    // ---------- 4. Hibás mentés nem töri el az indítást ----------
    await ev(() => { localStorage.setItem('alkony.v1.settings', '{hibás'); localStorage.setItem('alkony.v1.records', '[1,2'); localStorage.setItem('alkony.v1.ghost', '{"v":1,"data":"x"}'); });
    await load();
    const broken = await ev(() => ({ menu: __alkony.menu, rec: __alkony.records.lap, ghost: __alkony.ghost, diff: __alkony.settings.difficulty }));
    check(broken.menu === 'main' && broken.rec === null && broken.ghost === null && broken.diff === 'normal', 'sérült mentéssel is elindul, alapértékekkel');

    // ---------- 5. Emulált gamepad: menü, kormány, szünet, újrakezdés, leválás ----------
    await padInstall();
    await sleep(300);
    await padTap(13); // D-pad le
    check((await A()).focus === 'race', 'gamepad: D-pad le a menüben lép');
    await padTap(0); // A
    await sleep(300);
    a = await A();
    check(a.screen === 'play' && a.mode === 'race', 'gamepad: A elindítja a Gyors versenyt');
    check(await ev(() => __alkony.session.race.racers.length === 4 && __alkony.session.race.laps === 3 && __alkony.session.race.phase === 'countdown'), '3 kör, 3 gépi ellenfél, visszaszámlálás');
    await shot('03-rajt.png');
    await page.waitForFunction(() => __alkony.session.race.phase === 'race', null, { timeout: 30000 });
    // analóg kormány + holtzóna
    await padBtn(7, 1); await padAxis(0.1); await sleep(700);
    const dz = await ev(() => __alkony.session.player.state.steer);
    await padAxis(0.7); await sleep(600);
    const right = await ev(() => __alkony.session.player.state.steer);
    await padAxis(-0.7); await sleep(900);
    const left = await ev(() => __alkony.session.player.state.steer);
    check(Math.abs(dz) < 0.02, 'gamepad: a holtzónán belüli kitérés nem kormányoz', dz.toFixed(3));
    check(right > 0.2 && left < -0.2, 'gamepad: az analóg kar jobbra és balra kormányoz', `${right.toFixed(2)} / ${left.toFixed(2)}`);
    check(await ev(() => __alkony.session.player.state.speed > 5), 'gamepad: RT gyorsít');
    await padAxis(0);
    await padTap(9); // Start
    a = await A();
    check(a.paused && a.menu === 'pause', 'gamepad: Start szüneteltet');
    await padTap(13); // le: Újrakezdés
    check((await A()).focus === 'restart', 'gamepad: szünetmenü kezelhető');
    await padTap(12); await padTap(0); // fel + A: Folytatás
    check(!(await A()).paused, 'gamepad: A folytat');
    await padBtn(7, 0);
    await padTap(8); // Back: újrakezdés
    check(await ev(() => __alkony.session.race.phase === 'countdown'), 'gamepad: Back azonnal újrakezdi a futamot');
    await page.waitForFunction(() => __alkony.session.race.phase === 'race', null, { timeout: 30000 });
    await ev(() => { window.padOn = false; }); await sleep(400);
    a = await A();
    const note = await ev(() => __alkony.pauseNote);
    check(a.paused && /levált/.test(note), 'kontrollerleváláskor a játék megáll és szól', note);
    await shot('04-kontroller-levalt.png');
    await ev(() => { window.padOn = true; }); await sleep(400);
    await padTap(0);
    check(!(await A()).paused, 'visszacsatlakozás után A-val folytatható');

    // ---------- 6. Teljes verseny gamepaddel: 3 kör, helyezés, eredmény, visszavágó ----------
    let placeSeen = new Set();
    await drivePad(h => { placeSeen.add(h.place); return h.racePhase === 'results' || h.menu === 'results'; }, { seconds: 260 });
    await sleep(500);
    const res = await ev(() => { const s = __alkony.session, p = s.player; return { menu: __alkony.menu, focus: __alkony.focus, finished: p.finished, lap: p.lap, place: p.place, time: p.finishTime, laps: p.lapTimes.slice(), places: s.race.racers.map(r => r.place).sort(), rows: [...document.querySelectorAll('#panel-results tbody tr')].map(tr => tr.textContent), head: document.querySelector('.result-head').textContent, resets: p.resets }; });
    check(res.finished && res.lap === 4 && res.laps.length === 3, '3 kör lement a gépi ellenfelek ellen', `köridők: ${res.laps.map(t => t.toFixed(2)).join(' / ')} s, összidő ${res.time && res.time.toFixed(2)} s`);
    check(res.menu === 'results' && res.rows.length === 4 && res.focus === 'again', 'eredményképernyő 4 sorral, fókusz a Visszavágón', res.head);
    check(JSON.stringify(res.places) === '[1,2,3,4]' && res.place >= 1 && res.place <= 4, 'egyértelmű helyezések', `a játékos ${res.place}. lett; menet közben látott helyezések: ${[...placeSeen].filter(Boolean).sort().join(',')}`);
    await shot('05-eredmeny.png');
    await padTap(0); // A: visszavágó
    check(await ev(() => __alkony.screen === 'play' && __alkony.session.race.phase === 'countdown' && __alkony.session.race.racers.length === 4 && __alkony.session.player.lap === 0), 'A: azonnali visszavágó egy gombnyomásra');

    // ---------- 7. Teljesítmény (a mérési környezet: fej nélküli Chromium, szoftveres GL) ----------
    if (process.env.PERF !== '0') {
      await page.waitForFunction(() => __alkony.session.race.phase === 'race', null, { timeout: 30000 });
      for (const [gfx, w, h] of [['light', 640, 360], ['normal', 640, 360], ['light', 1280, 720], ['normal', 1280, 720]]) {
        await page.setViewportSize({ width: w, height: h });
        await page.evaluate(g => { __alkony.settings.gfx = g; }, gfx);
        // a beállítás érvényesítése a menün át történik élesben; itt a szünetmenü megnyitása-zárása alkalmazza
        await key('Escape'); await sleep(150);
        await page.evaluate(() => { document.querySelectorAll('#panel-pause .row')[2].click(); });
        await sleep(100);
        const idx = await ev(() => [...document.querySelectorAll('#panel-settings .row')].findIndex(b => /Grafika/.test(b.textContent)));
        await page.evaluate(i => { const b = document.querySelectorAll('#panel-settings .row')[i]; const r = b.getBoundingClientRect(); b.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: r.right - 2 })); b.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: r.right - 2 })); }, idx);
        await page.evaluate(g => { if (__alkony.settings.gfx !== g) { const b = [...document.querySelectorAll('#panel-settings .row')].find(b => /Grafika/.test(b.textContent)); const r = b.getBoundingClientRect(); b.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: r.right - 2 })); } }, gfx);
        await key('Escape'); await sleep(100); await key('Escape'); await sleep(300);
        await ev(() => __alkony.resetPerf());
        await drivePad(() => false, { seconds: 6 });
        const p = await ev(() => __alkony.perf());
        console.log(`MÉRÉS ${w}×${h} ${p.gfx === 'light' ? 'könnyű' : 'normál'} mód: átlag ${p.avgMs.toFixed(1)} ms (${p.fps.toFixed(1)} fps), 95. percentilis ${p.p95Ms.toFixed(1)} ms, ${p.calls} rajzolási hívás, ${p.triangles} háromszög, pixelarány ${p.ratio}`);
        if (gfx === 'normal' && w === 1280) await shot('06-verseny-normal.png');
        if (gfx === 'light' && w === 1280) await shot('07-verseny-konnyu.png');
      }
    }
    check(errors.length === 0, 'nincs konzolhiba', errors.slice(0, 5).join(' | '));
  } catch (e) {
    check(false, 'a teszt megszakadt', e.message);
    await shot('99-hiba.png');
    if (errors.length) console.log('konzol:', errors.slice(0, 8).join('\n'));
  }
  await browser.close();
  server.kill();
  console.log(failed ? '\nBÖNGÉSZŐTESZT: HIBA' : '\nBÖNGÉSZŐTESZT: minden ellenőrzés rendben');
})();
