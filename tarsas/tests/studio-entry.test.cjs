const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const main=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
const clean=fs.readFileSync(path.join(__dirname,'../../tarsas-studio/index.html'),'utf8');
test('A friss belépő azonos játékmodulokat és CSS-verziót használ',()=>{
  const tags=html=>[...html.matchAll(/(?:src|href)="([^\"]+\.(?:js|css)\?v=\d+)"/g)].map(x=>x[1]).filter(x=>!x.startsWith('updates.js'));
  assert.deepEqual(tags(clean),tags(main).filter(x=>!x.startsWith('updates.js')));
});
test('A friss belépő kikerüli a régi worker hatókörét és nem töröl mentést',()=>{
  assert.match(clean,/<base href="\.\.\/tarsas\/">/);
  assert.doesNotMatch(clean,/serviceWorker\.register|caches\.delete|localStorage\.clear/);
  assert.match(clean,/initTarsas\(\)/);
});
