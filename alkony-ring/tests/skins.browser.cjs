// Böngészős teszt a saját skinekhez: betöltés helyi fájlból, kiválasztás, futam, megmaradás újratöltés után, törlés,
// hibás fájl elutasítása. Tesztmodellként a játék saját CC0 kartmodelljét töltjük be „skinként”.
// Futtatás: node tests/skins.browser.cjs   (SHOT_DIR=<mappa> képernyőképekhez)
const { chromium } = require('playwright');
const { spawn } = require('node:child_process');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const PORT = 3179, BASE = `http://127.0.0.1:${PORT}/`;
const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], { cwd: ROOT, stdio: 'ignore' });
  await sleep(800);
  const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const errors = [], requests = [];
  let failed = false;
  const check = (ok, name, detail = '') => { if (!ok) { failed = true; process.exitCode = 1; } console.log(`${ok ? 'OK  ' : 'HIBA'} ${name}${detail ? ' – ' + detail : ''}`); };
  const ctx = await browser.newContext({ viewport: { width: 960, height: 540 } });
  const page = await ctx.newPage();
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  page.on('request', r => { if (r.method() !== 'GET') requests.push(`${r.method()} ${r.url()}`); });
  const load = async () => { await page.goto(BASE + '?gfx=light'); await page.waitForFunction(() => window.__alkony && document.getElementById('loading').hidden, null, { timeout: 90000 }); };
  const row = (panel, label) => page.evaluate(([p, l]) => { [...document.querySelectorAll(`#panel-${p} .row`)].find(b => !b.hidden && b.textContent.includes(l)).click(); }, [panel, label]);
  const shot = name => process.env.SHOT_DIR && page.screenshot({ path: path.join(process.env.SHOT_DIR, name) });
  try {
    await load();
    await row('main', 'Saját skinek');
    check(await page.evaluate(() => __alkony.menu === 'skins' && __alkony.skins.list.length === 0), 'a Saját skinek panel megnyílik, kezdetben üres');
    // hibás fájl: szöveg .glb néven
    await page.setInputFiles('#skin-file', { name: 'nem-modell.glb', mimeType: 'model/gltf-binary', buffer: Buffer.from('ez csak szöveg, nem modell. '.repeat(4)) });
    await sleep(600);
    check(await page.evaluate(() => __alkony.skins.list.length === 0 && /nem érvényes/.test(document.getElementById('toast').textContent)), 'hibás fájl: elutasítva, érthető üzenettel');
    // érvényes modell a gépről
    await page.setInputFiles('#skin-file', path.join(ROOT, 'assets/models/kenney/kart-oobi.glb'));
    await page.waitForFunction(() => __alkony.skins.list.length === 1 && __alkony.skins.selected, null, { timeout: 15000 });
    const s1 = await page.evaluate(() => __alkony.skins);
    check(s1.selected === s1.list[0].id && s1.list[0].name === 'kart oobi' && s1.list[0].triangles > 0, 'érvényes GLB betöltve és kiválasztva', `${s1.list[0].name}, ${s1.list[0].triangles} háromszög`);
    await shot('20-skinek.png');
    await row('skins', 'Vissza');
    const look = await page.evaluate(() => __alkony.looks[0]);
    check(look.custom && look.driver.startsWith('skin:') && look.name === 'kart oobi', 'az első játékos a saját skint kapja');
    await row('main', 'Gyors verseny');
    await page.waitForFunction(() => __alkony.screen === 'play' && __alkony.session.race.phase === 'race', null, { timeout: 20000 });
    await page.keyboard.down('ArrowUp'); await sleep(3000); await page.keyboard.up('ArrowUp');
    check(await page.evaluate(() => __alkony.session.player.state.speed > 5 && __alkony.racerNames[0] === 'kart oobi'), 'a futam a saját skinnel elindul és megy');
    await shot('21-skin-futam.png');
    // újratöltés: a skin a böngészőben megmarad
    await load();
    const s2 = await page.evaluate(() => __alkony.skins);
    check(s2.list.length === 1 && s2.selected === s2.list[0].id, 'újratöltés után a skin és a választás megmarad (helyi tároló)');
    await row('main', 'Saját skinek');
    await row('skins', 'törlése');
    await page.waitForFunction(() => __alkony.skins.list.length === 0, null, { timeout: 5000 });
    await load();
    check(await page.evaluate(() => __alkony.skins.list.length === 0 && !__alkony.looks[0].custom), 'törlés után újratöltve sincs meg');
    check(requests.length === 0, 'a játék semmit nem küld ki (nincs feltöltés)', requests.slice(0, 3).join(' | '));
    check(errors.length === 0, 'nincs konzolhiba', errors.slice(0, 5).join(' | '));
  } catch (e) {
    check(false, 'a teszt megszakadt', e.message);
    if (errors.length) console.log('konzol:', errors.slice(0, 8).join('\n'));
  }
  await browser.close();
  server.kill();
  console.log(failed ? '\nSKIN-TESZT: HIBA' : '\nSKIN-TESZT: minden ellenőrzés rendben');
})();
