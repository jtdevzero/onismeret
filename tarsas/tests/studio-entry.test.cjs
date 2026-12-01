const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const main=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
const clean=fs.readFileSync(path.join(__dirname,'../../tarsas-studio/index.html'),'utf8');
test('A friss belépő azonos játékmodulokat és CSS-verziót használ',()=>{
  const tags=html=>[...html.matchAll(/(?:src|href)="([^\"]+\.(?:js|css)\?v=\d+)"/g)].map(x=>x[1]).filter(x=>!x.startsWith('updates.js')&&!x.startsWith('../tarsas-studio/'));
  assert.deepEqual(tags(clean),tags(main).filter(x=>!x.startsWith('updates.js')));
});
test('A javítófelület kézzel nyitható, szemantikusan bejelenti állapotát',()=>{
  assert.match(clean,/id="recoveryToggle"[^>]+aria-expanded="false"/);
  assert.match(clean,/id="recoveryDetails" hidden/);
  assert.match(clean,/id="recoveryStatus" role="status" aria-live="polite"/);
  assert.match(clean,/id="recoveryCheck"/);
  assert.match(clean,/id="recoveryReset"/);
});
test('A javítómodul csak célzott worker regisztrációt kezel, megerősítéssel',()=>{
  const source=fs.readFileSync(path.join(__dirname,'../../tarsas-studio/recovery.js'),'utf8');
  assert.match(source,/getRegistration\(oldUrl\.href\)/);
  assert.match(source,/window\.confirm\(/);
  assert.match(source,/reg\.unregister\(\)/);
  assert.doesNotMatch(source,/caches\.delete|localStorage\.|indexedDB\.|skipWaiting\(/);
  assert.doesNotMatch(source,/serviceWorker\.register\(/);
});
test('A friss belépő kikerüli a régi worker hatókörét és nem töröl mentést',()=>{
  assert.match(clean,/<base href="\.\.\/tarsas\/">/);
  assert.doesNotMatch(clean,/serviceWorker\.register|caches\.delete|localStorage\.clear/);
  assert.match(clean,/initTarsas\(\)/);
});
test('A katalógus mind a hat független játékot saját útvonalra linkeli',()=>{
  const source=fs.readFileSync(path.join(__dirname,'../enhancements.js'),'utf8');
  for(const route of ['activity18/','homlok/','harry-potter/','atkozott/','quickfive/','arcade/'])
    assert.ok(source.includes(`url:'${route}'`), `${route} hiányzik`);
  assert.match(source,/standaloneCatalog\.filter\(standaloneVisible\)/);
  assert.match(source,/href="\$\{item\.url\}"/);
});
test('A mobilkatalógus nagyobb feliratokat és egységes kártyafókuszt biztosít',()=>{
  const css=fs.readFileSync(path.join(__dirname,'../studio.css'),'utf8');
  assert.match(css,/\.game\.standalone-game:focus-visible/);
  assert.match(css,/\.game\.cover-card \.card-category\{font-size:12px/);
});
