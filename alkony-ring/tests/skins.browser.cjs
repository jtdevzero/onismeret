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
  const ctx = await browser.newContext({ viewport: { width: 640, height: 360 } });
  const page = await ctx.newPage();
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text() + ' ' + (m.location().url || '')); });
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
    await page.waitForFunction(() => __alkony.screen === 'play' && __alkony.session.race.phase === 'race', null, { timeout: 90000 });
    await page.keyboard.down('ArrowUp'); await page.waitForFunction(() => __alkony.session.player.state.speed > 7); await page.keyboard.up('ArrowUp');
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

    // ---------- Helyi skincsomag (ZIP) saját, kódból előállított tesztmodellel ----------
    const { makeTestGlb, makeZip } = require('./testmodel.cjs');
    const zip = makeZip([
      { name: 'csomag/', data: Buffer.alloc(0) },
      { name: 'csomag/narancs hasab.glb', data: makeTestGlb([1, 0.45, 0.1, 1]), deflate: true },
      { name: 'csomag/kek hasab.glb', data: makeTestGlb([0.1, 0.3, 1, 1]) },
      { name: 'csomag/leiras.txt', data: Buffer.from('nem modell') },
    ]);
    await row('main', 'Saját skinek');
    await page.setInputFiles('#skin-zip', { name: 'ures.zip', mimeType: 'application/zip', buffer: makeZip([{ name: 'a.txt', data: Buffer.from('x') }]) });
    await sleep(500);
    check(await page.evaluate(() => __alkony.pack === null && /nincs \.glb/.test(document.getElementById('toast').textContent)), 'modell nélküli csomag: érthető üzenet');
    await page.setInputFiles('#skin-zip', { name: 'nem-zip.zip', mimeType: 'application/zip', buffer: Buffer.from('ez nem csomag, csak szöveg, de elég hosszú') });
    await sleep(500);
    check(await page.evaluate(() => __alkony.pack === null && /nem nyitható meg/.test(document.getElementById('toast').textContent)), 'hibás csomag: elutasítva, a játék fut tovább');
    await page.setInputFiles('#skin-zip', { name: 'tesztcsomag.zip', mimeType: 'application/zip', buffer: zip });
    await page.waitForFunction(() => __alkony.pack && __alkony.pack.items.length === 2, null, { timeout: 5000 });
    check(JSON.stringify(await page.evaluate(() => __alkony.pack.items)) === JSON.stringify(['kek hasab', 'narancs hasab']), 'a csomag megnyílik: a két modell választható, a többi fájl kimarad');
    await row('skins', 'Modell a csomagból');
    await page.waitForFunction(() => __alkony.pack.sel === 1);
    check(await page.evaluate(() => __alkony.focus === 'packItem'), 'a csomag második eleme kiválasztható');
    await row('skins', 'A kiválasztott betöltése');
    await page.waitForFunction(() => __alkony.skins.list.length === 1 && __alkony.skins.selected, null, { timeout: 8000 });
    const ps = await page.evaluate(() => __alkony.skins.list[0]);
    check(ps.name === 'narancs hasab' && ps.triangles === 12, 'a kiválasztott (tömörített) modell kicsomagolva és betöltve', `${ps.name}, ${ps.triangles} háromszög`);
    // A second ZIP adds an original OBJ; the first archive remains selectable.
    const obj = Buffer.from('mtllib color.mtl\nv 0 0 0\nv 0 1 0\nv 1 0 0\nusemtl Orange\nf 1 2 3\n');
    const second = makeZip([
      { name:'Proba/color.obj', data:obj }, { name:'Proba/color.mtl', data:Buffer.from('newmtl Orange\nKd 1 0.5 0\n') }
    ]);
    await page.setInputFiles('#skin-zip', { name:'proba.zip', mimeType:'application/zip', buffer:second });
    await page.waitForFunction(() => __alkony.pack?.items.length === 3);
    await row('skins', 'A kiválasztott betöltése');
    await page.waitForFunction(() => __alkony.skins.list.some(s => s.name === 'Proba' && s.triangles === 1));
    check(await page.evaluate(() => __alkony.looks[0].custom && __alkony.looks[0].name === 'Proba'), 'az OBJ-ből helyben készült GLB a játékos aktív modellje');
    // A small, original COLLADA triangle exercises the other source format.
    const dae = `<COLLADA xmlns="http://www.collada.org/2005/11/COLLADASchema" version="1.4.1">
      <asset><unit meter="1"/><up_axis>Y_UP</up_axis></asset>
      <library_geometries><geometry id="g"><mesh>
        <source id="p"><float_array id="a" count="9">0 0 0 1 0 0 0 1 0</float_array><technique_common>
        <accessor source="#a" count="3" stride="3"><param name="X" type="float"/><param name="Y" type="float"/><param name="Z" type="float"/></accessor></technique_common></source>
        <vertices id="v"><input semantic="POSITION" source="#p"/></vertices><triangles count="1"><input semantic="VERTEX" source="#v" offset="0"/><p>0 1 2</p></triangles>
      </mesh></geometry></library_geometries><library_visual_scenes><visual_scene id="s"><node id="n" name="SkinTestTriangle"><instance_geometry url="#g"/></node></visual_scene></library_visual_scenes>
      <scene><instance_visual_scene url="#s"/></scene></COLLADA>`;
    await page.setInputFiles('#skin-zip', { name:'triangle.zip', mimeType:'application/zip', buffer:makeZip([{ name:'Triangle/model.dae',data:Buffer.from(dae) }]) });
    await page.waitForFunction(() => __alkony.pack?.items.length === 4);
    await row('skins', 'A kiválasztott betöltése');
    await page.waitForFunction(() => __alkony.skins.list.some(s => s.name === 'Triangle' && s.triangles === 1));
    const external = makeZip([{name:'Bad/model.obj',data:obj},{name:'Bad/color.mtl',data:Buffer.from('newmtl Orange\nmap_Kd https://example.invalid/blocked.png\n')}]);
    const externalRequests = [];
    await page.route('https://example.invalid/**', route => { externalRequests.push(route.request().url()); return route.abort(); });
    await page.setInputFiles('#skin-zip', { name:'blocked.zip', mimeType:'application/zip', buffer:external });
    await page.waitForFunction(() => __alkony.pack?.items.length === 5);
    await row('skins', 'A kiválasztott betöltése');
    await page.waitForFunction(() => /nem sikerült/i.test(document.getElementById('toast').textContent));
    check(!externalRequests.length && await page.evaluate(() => __alkony.looks[0].name === 'Triangle'), 'külső textúra elutasítva hálózati kérés és pilótacsere nélkül');
    // Confirm that Three.js submits the named fixture mesh in a real race frame.
    await page.evaluate(async () => {
      const { Mesh } = await import('three');
      const original = Mesh.prototype.onBeforeRender;
      Mesh.prototype.onBeforeRender = function (...args) {
        for (let node = this; node; node = node.parent) {
          if (node.name === 'SkinTestTriangle') window.fixtureDrawn = true;
        }
        return original.apply(this, args);
      };
    });
    await shot('22-csomag.png');
    await row('skins', 'Vissza');
    await row('main', 'Gyors verseny');
    await page.waitForFunction(() => __alkony.screen === 'play' && __alkony.session.race.phase === 'race', null, { timeout: 90000 });
    await page.keyboard.down('ArrowUp'); await page.waitForFunction(() => __alkony.session.player.state.speed > 7); await page.keyboard.up('ArrowUp');
    check(await page.evaluate(() => __alkony.racerNames[0] === 'Triangle' && __alkony.session.player.state.speed > 5), 'a csomagból választott figura ül a kartban futam közben');
    await page.waitForFunction(() => window.fixtureDrawn === true);
    check(true, 'a renderelő kirajzolta a DAE tesztpilótát a futamban');
    await shot('23-csomag-futam.png');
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
