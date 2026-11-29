const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.join(__dirname,'..');
const css=fs.readFileSync(path.join(root,'gameplay.css'),'utf8');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const sw=fs.readFileSync(path.join(root,'sw.js'),'utf8');
const checks=[
  ['játékhoz kötött fő elrendezés',/body:not\(\[data-view="home"\]\) main/],
  ['panelcímek hierarchiája',/\.panel h2/],
  ['elsődleges és másodlagos gombok',/\.btn\.primary/],
  ['érintéses chipek',/\.chip \{min-height:44px/],
  ['kijelölt állapot színfüggetlen jele',/\.chip\.on::before \{content:'✓'/],
  ['nagyméretű feladványkártya',/\.bigcard \.say/],
  ['kivetítős időzítő',/\.timer \{font-size:clamp\(62px/],
  ['kódneves kártyák olvashatósága',/\.cell \{min-height:clamp\(52px/],
  ['eredmények és körjelzés',/\.score,body:not\(\[data-view="home"\]\) \.tally/],
  ['fókusz és csökkentett mozgás',/prefers-reduced-motion:reduce/],
];
for(const [label,pattern] of checks) test(`Arena: ${label}`,()=>assert.match(css,pattern));
test('Az új játékstílus a v49 offline csomagban és a HTML-ben azonos verzióval szerepel',()=>{
  const version=html.match(/gameplay\.css\?v=(\d+)/)?.[1];
  assert.ok(version);
  assert.match(sw,new RegExp(`gameplay\\.css\\?v=${version}`));
  assert.match(sw,new RegExp(`tarsas-v${version}`));
});
test('A régi játékállapot- és mentési kulcsok érintetlenek',()=>{
  const app=fs.readFileSync(path.join(root,'app.js'),'utf8');
  assert.match(app,/tarsas\.v1/);
  assert.match(app,/function save\(/);
  assert.doesNotMatch(css,/localStorage|indexedDB/);
});
