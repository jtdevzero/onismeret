// Böngészős füstteszt az M1-hez: betölt, nincs konzolhiba, gázra elindul, kormányra fordul, a fal megtartja.
// Futtatás a repó gyökeréből: node kart-racer/tests/browser.cjs
// Opcionális: THREE_DIR=<three csomag mappája> a CDN helyett helyi Three.js-hez (hálózat nélküli gépen),
// CHROME=<útvonal> rendszer-Chrome használatához, SHOT_DIR=<mappa> képernyőképekhez.
const { chromium } = require('playwright');
const { spawn } = require('node:child_process');
const path = require('node:path');
const fs = require('node:fs');

const ROOT = path.resolve(__dirname, '..', '..');
const PORT = 8790;

(async () => {
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], { cwd: ROOT, stdio: 'ignore' });
  await new Promise(r => setTimeout(r, 800));
  const browser = await chromium.launch({
    executablePath: process.env.CHROME || undefined,
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  });
  const fail = msg => { console.error('HIBA:', msg); process.exitCode = 1; };
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    const errors = [];
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('pageerror', e => errors.push(e.message));
    if (process.env.THREE_DIR) {
      await page.route('https://cdn.jsdelivr.net/npm/three@*/build/*', route => {
        const file = path.join(process.env.THREE_DIR, 'build', path.basename(new URL(route.request().url()).pathname));
        route.fulfill({ body: fs.readFileSync(file), contentType: 'text/javascript' });
      });
    }
    await page.goto(`http://127.0.0.1:${PORT}/kart-racer/`);
    await page.waitForFunction(() => document.body.classList.contains('ready'), null, { timeout: 20000 });
    const shot = name => process.env.SHOT_DIR && page.screenshot({ path: path.join(process.env.SHOT_DIR, name) });
    await page.waitForTimeout(500);
    await shot('m1-start.png');

    const get = () => page.evaluate(() => {
      const s = window.__kartRacer.state;
      return { speed: s.speed, h: s.h, along: s.along || 0, surface: s.surface, wallHits: s.wallHits, steps: window.__kartRacer.stats.steps, fps: window.__kartRacer.stats.fps };
    });
    const s0 = await get();

    await page.keyboard.down('ArrowUp');
    await page.waitForTimeout(2500);
    const s1 = await get();
    if (!(s1.speed > 12)) fail(`gázra nem gyorsul eléggé: ${s1.speed.toFixed(1)} m/s`);
    await shot('m1-driving.png');

    await page.keyboard.down('ArrowRight');
    await page.waitForTimeout(700);
    await page.keyboard.up('ArrowRight');
    const s2 = await get();
    if (!(s2.h < s1.h - 0.2)) fail(`jobbra kormányra nem fordul: ${s1.h.toFixed(2)} → ${s2.h.toFixed(2)}`);

    await page.keyboard.down('ArrowRight');
    await page.waitForTimeout(2500);
    await page.keyboard.up('ArrowRight');
    await shot('m1-wall.png');
    await page.keyboard.up('ArrowUp');
    const s3 = await get();
    if (!(s3.wallHits > 0 || s3.surface !== 'asphalt')) fail('a kart nem ért le az útról a teszt alatt');

    await page.keyboard.press('KeyR');
    await page.waitForTimeout(300);
    const s4 = await get();
    if (s4.surface !== 'asphalt') fail(`R után nem a pályán van: ${s4.surface}`);

    if (!(s4.steps > s0.steps)) fail('a szimuláció nem halad');
    if (errors.length) fail(`konzolhiba: ${errors.join(' | ')}`);
    console.log(`OK · sebesség ${Math.round(s1.speed * 3.6)} km/h · ${s4.fps} fps (szoftveres renderelés) · falérintés ${s3.wallHits}`);
  } catch (e) {
    fail(e.stack || e.message);
  } finally {
    await browser.close();
    server.kill();
  }
})();
