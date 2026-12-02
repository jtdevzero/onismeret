// Böngészős teszt az egyjátékos telefonos módhoz: menü álló helyzetben, karakterválasztás, rajt fekvő helyzetben,
// érintőgombok, a kart halad (automata gáz), menü gomb vissza az egyjátékos menübe.
// Futtatás a repó gyökeréből: node kart-racer/tests/solo.cjs (NPM_DIR, CHROME, SHOT_DIR mint a browser.cjs-nél)
const { chromium } = require('playwright');
const { spawn } = require('node:child_process');
const path = require('node:path');
const fs = require('node:fs');

const ROOT = path.resolve(__dirname, '..', '..');
const PORT = 8791;
const BASE = `http://127.0.0.1:${PORT}/kart-racer/`;

(async () => {
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], { cwd: ROOT, stdio: 'ignore' });
  await new Promise(r => setTimeout(r, 800));
  const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const fail = msg => { console.error('HIBA:', msg); process.exitCode = 1; };
  const errors = [];
  try {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    if (process.env.NPM_DIR) {
      await ctx.route('https://cdn.jsdelivr.net/npm/**', route => {
        const m = new URL(route.request().url()).pathname.match(/^\/npm\/(@?[^@/]+)@[^/]+\/(.*)$/);
        const file = m && path.join(process.env.NPM_DIR, m[1], m[2]);
        if (file && fs.existsSync(file)) route.fulfill({ body: fs.readFileSync(file), contentType: 'text/javascript' });
        else route.abort();
      });
    }
    const shot = (name) => process.env.SHOT_DIR && p.screenshot({ path: path.join(process.env.SHOT_DIR, name) });
    const p = await ctx.newPage();
    p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    p.on('pageerror', e => errors.push(e.message));
    await p.goto(`${BASE}?solo=1&quality=0.5`);
    await p.waitForFunction(() => document.body.classList.contains('ready'), null, { timeout: 60000 });
    if (await p.isHidden('#solo')) fail('nem jelent meg az egyjátékos menü');
    if (await p.isVisible('#lobby')) fail('a TV-s lobby is látszik egyjátékos módban');
    await p.click('.sc[data-id="byte"]');
    await shot('solo-menu.png');
    await p.setViewportSize({ width: 844, height: 390 });
    await p.click('#solo-start');
    await p.waitForFunction(() => window.__kartRacer.phase === 'race', null, { timeout: 30000 }).catch(() => fail('a verseny nem indult'));
    if (await p.isHidden('#touchpad')) fail('nem látszanak az érintőgombok');
    const me = await p.evaluate(() => { const r = window.__kartRacer.racers.find(x => x.id === 'solo'); return r && { char: r.char, n: window.__kartRacer.racers.length }; });
    if (!me || me.char !== 'byte' || me.n !== 8) fail(`rossz mezőny: ${JSON.stringify(me)}`);
    await p.waitForTimeout(2500);
    const speed = await p.evaluate(() => window.__kartRacer.racers.find(x => x.id === 'solo').state.speed);
    if (!(speed > 8)) fail(`az automata gázzal nem halad a kart (${speed})`);
    // a nyílgombbal kormányoz (a tesztböngészőben nincs mozgásérzékelő)
    const box = await p.locator('.tp-r').boundingBox();
    if (!box) fail('nincs jobbra gomb');
    else {
      await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await p.mouse.down();
      await p.waitForTimeout(150);
      const steer = await p.evaluate(() => window.__kartRacer.touchpad.read().steer);
      if (steer !== 1) fail(`a jobbra gomb nem kormányoz (${steer})`);
      await p.mouse.up();
    }
    await shot('solo-race.png');
    await p.click('.tp-menu');
    await p.waitForFunction(() => window.__kartRacer.phase === 'lobby', null, { timeout: 5000 }).catch(() => fail('a Menü gomb nem lépett ki'));
    if (await p.isHidden('#solo')) fail('kilépés után nem az egyjátékos menü jött vissza');
    const relevant = errors.filter(e => !/favicon|wakeLock|fullscreen|orientation/i.test(e));
    if (relevant.length) fail(`konzolhibák: ${relevant.slice(0, 3).join(' | ')}`);
    if (!process.exitCode) console.log(`OK · egyjátékos · ${Math.round(speed * 3.6)} km/h automata gázzal`);
  } catch (err) { fail(err.message); }
  await browser.close();
  server.kill();
})();
