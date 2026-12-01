const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

function launchHarness(cards = [], inheritedHome = '<section id="jatekok"><div class="games"><button class="game">Szóbomba</button></div></section>') {
  const listeners = {};
  const nodes = {
    'launch-room-code': {value:'', attrs:{}, setAttribute(k,v){this.attrs[k]=v;},removeAttribute(k){delete this.attrs[k];},focus(){this.focused=true;}},
    'launch-code-help': {textContent:''},
    'launch-search-count': {textContent:''},
    'launch-search-empty': {hidden:true}
  };
  const visited=[];
  const context={
    V:{home:()=>'<section>Mai társaság</section>',library:()=>inheritedHome},URL,
    A:{},esc:x=>String(x).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;'),
    document:{baseURI:'https://jtdevzero.github.io/onismeret/tarsas/',getElementById:id=>nodes[id],addEventListener:(type,fn)=>{listeners[type]=fn;},querySelectorAll:()=>cards},
    location:{assign:url=>visited.push(url)},matchMedia:()=>({matches:true}),queueMicrotask
  };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../launcher.js'),'utf8'),context);
  return {context,nodes,listeners,visited};
}

test('Prémium indító a katalógus előtt jelenik meg, régi hero nélkül',()=>{
  const {context}=launchHarness();
  const html=context.V.home();
  assert.match(html,/Játék indítása/);
  assert.doesNotMatch(html,/launch-game-search/);
  assert.match(context.V.library(),/launch-game-search/);
  assert.match(context.V.library(),/Szóbomba/);
  assert.doesNotMatch(html,/Régi kiemelés/);
  assert.match(html,/Játékok felfedezése/);
});
test('A régi, duplikált kvízreklámot a főoldal forrása már nem állítja elő',()=>{
  const code=fs.readFileSync(path.join(__dirname,'../enhancements.js'),'utf8');
  assert.match(code,/V\.home = \(\) => baseHome\(\);/);
  const {context}=launchHarness([], '<div class="games"></div>');
  const html=context.V.home();
  assert.doesNotMatch(html,/Kvízreklám/);
  assert.doesNotMatch(html,/Játékklub/);
});
test('A Páros est kiemelése a katalógus előtt van, nem ismétlődik a láblécben',()=>{
  const {context}=launchHarness([], '<p class="portal-footer-note">Lábléc</p><div class="games"></div>');
  const html=context.V.home();
  assert.match(html,/club-pair/);
  assert.match(html,/href="\.\.\/paros\/"/);
  assert.doesNotMatch(html,/Régi páros blokk/);
  assert.equal((html.match(/club-pair/g)||[]).length,1);
});
test('A borítók külön négyzetes képekből jönnek és nem feszített atlaszból',()=>{
  const css=fs.readFileSync(path.join(__dirname,'../studio.css'),'utf8');
  const code=fs.readFileSync(path.join(__dirname,'../enhancements.js'),'utf8');
  assert.match(css,/background-image:var\(--cover-image\);background-size:cover/);
  assert.match(code,/images\/club-covers\/cover-/);
  for(let i=0;i<18;i++) assert.ok(fs.existsSync(path.join(__dirname,'../images/club-covers',`cover-${String(i).padStart(2,'0')}.svg`)));
});
test('A különálló játékok katalóguslinkjeit nem fogja el a régi beágyazó navigáció',()=>{
  const code=fs.readFileSync(path.join(__dirname,'../enhancements.js'),'utf8');
  assert.match(code,/href="\$\{item\.url\}"/);
  assert.doesNotMatch(code,/hubPaths\[link\.getAttribute\('href'\)\]/);
  for (const route of ['activity18/','homlok/','harry-potter/','atkozott/']) assert.ok(code.includes(`url:'${route}'`));
});
test('A katalógus keresésben elrejtett kártyák ténylegesen kikerülnek az elrendezésből',()=>{
  const css=fs.readFileSync(path.join(__dirname,'../studio.css'),'utf8');
  assert.match(css,/#jatekok \.games > \.game\[hidden\]\s*\{display:none!important/);
});
test('A csökkentett mozgás a belépő animációjára és az ugró navigációra is érvényes',()=>{
  const css=fs.readFileSync(path.join(__dirname,'../studio.css'),'utf8');
  const code=fs.readFileSync(path.join(__dirname,'../launcher.js'),'utf8');
  assert.match(css,/prefers-reduced-motion:reduce\)\{html\{scroll-behavior:auto;\}main\{animation:none;\}/);
  assert.match(code,/go\('library', 'home'\)/);
});
test('A mobilos játékborítókat nem méretezzük atlaszszélességre',()=>{
  const css=fs.readFileSync(path.join(__dirname,'../studio.css'),'utf8');
  assert.match(css,/background-image:var\(--cover-image\);background-size:cover/);
  assert.match(css,/@media\(max-width:620px\)[\s\S]*?\.game\.cover-card::before,\.game-art\{height:166px/);
});
test('A főoldal nem manipulálja regexszel a régi hero és páros ajánló HTML-jét',()=>{
  const launcher=fs.readFileSync(path.join(__dirname,'../launcher.js'),'utf8');
  const enhancements=fs.readFileSync(path.join(__dirname,'../enhancements.js'),'utf8');
  assert.doesNotMatch(launcher,/\.replace\(\/<section class=/);
  assert.doesNotMatch(launcher,/\.replace\(\/<div class="portal-bottom"/);
  assert.doesNotMatch(enhancements,/V\.home = \(\) => \x60<section class="portal-hero"/);
  assert.doesNotMatch(enhancements,/<div class="portal-bottom">/);
  assert.match(enhancements,/class="club-tools"/);
});
test('Sunday Social Club arculat: meleg bézs-barna színek és mobilos kártyarács',()=>{
  const css=fs.readFileSync(path.join(__dirname,'../studio.css'),'utf8');
  assert.match(css,/--club-paper:#f2e6d6/);
  assert.match(css,/--club-walnut:#35251f/);
  assert.match(css,/body\[data-view="home"\] \.launchpad h2/);
  assert.match(css,/\.games\{grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
  assert.match(css,/max-width:350px/);
});
test('A kvíz a tényleges nyilvános szervert használja, hiányzó konfigurációnál megmarad a tiltás',()=>{
  const app=fs.readFileSync(path.join(__dirname,'../kozos-kviz/app.js'),'utf8');
  const sw=fs.readFileSync(path.join(__dirname,'../sw.js'),'utf8');
  const html=fs.readFileSync(path.join(__dirname,'../kozos-kviz/index.html'),'utf8');
  assert.match(html,/<meta name="quiz-api-origin" content="https:\/\/tarsasest-kozos-kviz\.turcsi\.chatgpt\.site">/);
  assert.match(app,/location\.hostname\.endsWith\('\.github\.io'\)/);
  assert.match(app,/szobaszerver ezen a címen még nincs beállítva/);
  assert.match(app,/ROOM_SERVER_READY\?'':'disabled'/);
  assert.match(sw,/'kozos-kviz\/index\.html'/);
});
test('A Studio arculat és cache-verzió azonos, saját reduced-motion szabállyal',()=>{
  const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
  const sw=fs.readFileSync(path.join(__dirname,'../sw.js'),'utf8');
  const style=fs.readFileSync(path.join(__dirname,'../studio.css'),'utf8');
  const version=html.match(/studio\.css\?v=(\d+)/)?.[1];
  assert.ok(version);
  assert.match(sw,new RegExp(`studio\\.css\\?v=${version}`));
  assert.match(style,/prefers-reduced-motion/);
  assert.match(style,/--studio-emerald/);
  assert.match(style,/studio-hero\.webp/);
  assert.match(sw,/images\/studio-hero\.webp/);
  assert.match(style,/\.night-dock\s*\{position:relative/);
  assert.match(style,/studio-covers\.webp/);
  assert.match(style,/studio-avatars\.webp/);
  assert.match(sw,/images\/studio-covers\.webp/);
  assert.match(sw,/images\/studio-avatars\.webp/);
  assert.match(style,/friends-night-hero\.webp/);
  assert.match(sw,/images\/friends-night-hero\.webp/);
});
test('Social Club: új hero, Páros est és 12 karakter minden releváns felületen',()=>{
  const style=fs.readFileSync(path.join(__dirname,'../studio.css'),'utf8');
  const quiz=fs.readFileSync(path.join(__dirname,'../kozos-kviz/app.js'),'utf8');
  const quizStyle=fs.readFileSync(path.join(__dirname,'../kozos-kviz/style.css'),'utf8');
  const sw=fs.readFileSync(path.join(__dirname,'../sw.js'),'utf8');
  for(const image of ['club-hero-v2.webp','club-pairs-v2.webp','club-avatars-v2.webp']){
    assert.ok(fs.existsSync(path.join(__dirname,'../images',image)));
    assert.match(style,new RegExp(image.replace('.','\\.')));
    assert.match(sw,new RegExp(image.replace('.','\\.')));
  }
  assert.match(quizStyle,/club-avatars-v2\.webp/);
  assert.match(quiz,/ATLAS_ORDER/);
  assert.match(quiz,/winner-names/);
  assert.match(sw,/length:20/);
});
test('Szobakódos csatlakozás érvénytelen kód esetén nem navigál',()=>{
  const {context,nodes,visited}=launchHarness();
  nodes['launch-room-code'].value='BAD';
  context.A.launchJoin();
  assert.equal(visited.length,0);
  assert.equal(nodes['launch-room-code'].attrs['aria-invalid'],'true');
});
test('Szobakódos csatlakozás helyes kódot továbbít',()=>{
  const {context,nodes,visited}=launchHarness();
  nodes['launch-room-code'].value='abc234';
  context.A.launchJoin();
  assert.equal(visited.length,1);
  assert.match(visited[0],/\?room=ABC234$/);
  assert.match(visited[0],/^https:\/\/jtdevzero\.github\.io\/onismeret\/tarsas\/kozos-kviz\//);
});
test('Az Élő kvíz saját Társasest útvonalra vezet, nem ChatGPT-bejelentkezésre',()=>{
  const code=fs.readFileSync(path.join(__dirname,'../launcher.js'),'utf8');
  assert.match(code,/const quizUrl = 'kozos-kviz\/'/);
  assert.doesNotMatch(code,/chatgpt\.site/);
});
test('Minden kiemelt játéklink tényleges helyi céloldalra mutat',()=>{
  const repo=path.join(__dirname,'../..');
  for(const route of ['paros/','tarsas/kozos-kviz/','tarsas/activity18/','tarsas/homlok/','tarsas/harry-potter/','tarsas/atkozott/']) {
    assert.ok(fs.existsSync(path.join(repo,route,'index.html')),`${route} hiányzó céloldal`);
  }
  const code=fs.readFileSync(path.join(__dirname,'../enhancements.js'),'utf8');
  for(const route of ['activity18/','homlok/','harry-potter/','atkozott/']) assert.ok(code.includes(`url:'${route}'`));
});
test('Szobakódmező kizárja a félreolvasható 0, 1, I és O karaktereket',()=>{
  const {listeners,nodes}=launchHarness();
  const input=nodes['launch-room-code'];
  input.id='launch-room-code';
  input.value='a0bi1o23';
  listeners.input({target:input});
  assert.equal(input.value,'AB23');
  assert.match(nodes['launch-code-help'].textContent,/házigazdától/);
});
test('A katalógusszűrők kombinálhatók és jelzik az üres eredményt',()=>{
  const cards=[
    {textContent:'Szóbomba',dataset:{min:'2',max:'24',time:'5',difficulty:'Könnyű',adult:'false'},hidden:false},
    {textContent:'Activity 18+',dataset:{min:'2',max:'24',time:'20',difficulty:'Közepes',adult:'true'},hidden:false}
  ];
  const {context,listeners,nodes}=launchHarness(cards);
  context.V.home();
  listeners.change({target:{id:'launch-filter-time',value:'10'}});
  assert.equal(cards[0].hidden,false);
  assert.equal(cards[1].hidden,true);
  assert.equal(nodes['launch-search-count'].textContent,'1 találat');
  listeners.change({target:{id:'launch-filter-difficulty',value:'Összetettebb'}});
  assert.equal(nodes['launch-search-empty'].hidden,false);
  listeners.change({target:{id:'launch-filter-difficulty',value:'Könnyű'}});
  assert.equal(nodes['launch-search-empty'].hidden,true);
  listeners.change({target:{id:'launch-filter-players',value:'8'}});
  assert.equal(cards[0].hidden,false);
  listeners.change({target:{id:'launch-filter-audience',value:'family'}});
  assert.equal(cards[1].hidden,true);
});
test('A kereső ékezet nélkül is megtalálja a játékokat, és visszaállítható',()=>{
  const cards=[{textContent:'Álomképek',dataset:{min:'3',max:'6',time:'20',difficulty:'Közepes',adult:'false'},hidden:false}];
  const {context,listeners,nodes}=launchHarness(cards);
  context.V.home();
  listeners.input({target:{id:'launch-game-search',value:'alomkepek'}});
  assert.equal(cards[0].hidden,false);
  listeners.change({target:{id:'launch-filter-time',value:'5'}});
  assert.equal(cards[0].hidden,true);
  context.A.launchReset();
  assert.equal(cards[0].hidden,false);
  assert.equal(nodes['launch-search-count'].textContent,'1 találat');
});
