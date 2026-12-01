'use strict';
// Szintetikus látványterv: nincs API, tároló, valódi időzítő vagy pontozás.
const root = '../../../';
const image = (name, alt = '', cls = '') => `<img class="${cls}" src="${root}${name}" alt="${alt}" decoding="async">`;
const button = (text, target, cls = 'primary') => `<button type="button" class="${cls}" data-go="${target}">${text}</button>`;
const tag = (text, cls = '') => `<span class="badge ${cls}">${text}</span>`;
const gameData = [
  ['Imposztor', 'Egyvalaki csak úgy tesz, mintha képben lenne.', '4–12 fő', '15 perc', 'Könnyű', '00'],
  ['Szóbomba', 'Egy szó. Egy lélegzet. Aztán add tovább!', '2–12 fő', '10 perc', 'Könnyű', '03'],
  ['Kódnevek', 'Egyetlen szóval vezesd rá a csapatodat.', '4–10 fő', '20 perc', 'Közepes', '05'],
  ['Én még soha nem…', 'A legjobb sztorik egy vallomással kezdődnek.', '2–12 fő', '15 perc', 'Könnyű', '01'],
  ['Kerülőút', 'Mondd el! Csak pont azokat a szavakat ne.', '4–12 fő', '15 perc', 'Közepes', '06'],
  ['Becsüld meg!', 'Nem kell tudnod. Csak közelebb járnod.', '2–12 fő', '10 perc', 'Könnyű', '12']
];
const screens = {
  home: ['Társasest · Kezdőlap', 'T_HOME', () => home(false)],
  'home-empty': ['Társasest · Első látogatás', 'T_HOME', () => home(true)],
  library: ['Társasest · Játékkatalógus', 'T_LIBRARY', library],
  'library-empty': ['Társasest · Nincs találat', 'T_LIBRARY', () => library(true)],
  intro: ['Játék · Moziplakát és szabályok', 'G_INTRO', intro],
  'intro-long': ['Játék · Hosszú cím és 18+ csomag', 'G_INTRO', () => intro(true)],
  setup: ['Játék · Beállítás', 'G_SETUP', setup],
  arena: ['Kvíz · Módválasztó', 'T_ARENA / Q_SETUP', arena],
  join: ['Kvíz · Csatlakozás', 'Q_JOIN', join],
  lobby: ['Kvíz · TV-lobby', 'Q_LOBBY', lobby],
  phone: ['Kvíz · Telefonos kérdés', 'Q_PHONE', () => quiz()],
  'phone-long': ['Kvíz · Hosszú kérdés és válaszok', 'Q_PHONE', () => quiz('long')],
  sending: ['Kvíz · Válasz küldése', 'Q_PHONE', () => waiting('sending')],
  waiting: ['Kvíz · Válasz rögzítve', 'Q_WAIT', () => waiting('waiting')],
  reveal: ['Kvíz · Telefonos felfedés', 'Q_REVEAL', () => quiz('reveal')],
  tv: ['Kvíz · TV-kérdés', 'Q_TV', () => quiz('tv')],
  picture: ['Kvíz · TV-képes kérdés', 'Q_TV', () => quiz('picture')],
  'tv-reveal': ['Kvíz · TV-felfedés', 'Q_REVEAL', () => quiz('tv-reveal')],
  poll: ['Kvíz · Felnőtt szavazás', 'Q_PHONE', () => quiz('poll')],
  result: ['Kvíz · Győztes és ranglista', 'Q_RESULT', result],
  'pair-home': ['Páros est · Kezdőlap', 'P_HOME', pairHome],
  packs: ['Páros est · Csomagválasztás', 'P_INTRO / P_SETUP', packs],
  talk: ['Páros est · Beszélgetőkártya', 'P_TALK', talk],
  cover: ['Páros est · Titkos átadás', 'P_COVER', cover],
  secret: ['Páros est · Privát válasz', 'P_SECRET', secret],
  limits: ['Páros est · Személyes határok', 'P_LIMITS', limits],
  stopped: ['Páros est · Azonnali takarás', 'P_COVER', () => pairEmpty('stopped')],
  'pair-empty': ['Páros est · Elfogytak a megfelelő lapok', 'P_LIMITS', () => pairEmpty('empty')],
  settings: ['Társasest · Beállítások és visszajelzés', 'T_SETTINGS', settings],
  'pair-settings': ['Páros est · Beállítások', 'P_SETTINGS', () => settings(true)],
  'pair-result': ['Páros est · Közös eredmény', 'P_RESULT', pairResult],
  'pair-list': ['Páros est · Üres közös lista', 'P_LIST', pairList],
  offline: ['Hiba · Megszakadt kapcsolat', 'Q_WAIT', () => errorScreen('offline')],
  expired: ['Hiba · Lejárt szoba', 'Q_JOIN', () => errorScreen('expired')],
  'image-error': ['Hiba · Nem töltődik be a kép', 'Q_PHONE', () => errorScreen('image')],
  'import-error': ['Hiba · Nem olvasható mentés', 'T_SETTINGS', () => errorScreen('import')],
  components: ['Rendszer · Komponensek és állapotok', 'DS', components]
};
const nav = (pair = false, active = 'home') => {
  const items = pair ? [['pair-home','⌂','Kezdőlap'],['packs','▦','Játékok'],['pair-list','♡','Közös lista'],['pair-settings','☷','Beállítások']] : [['home','⌂','Kezdőlap'],['library','▦','Játékok'],['arena','ϟ','Kvízaréna'],['setup','♧','Játékosok'],['settings','☷','Beállítások']];
  return `<nav class="bottom-nav ${pair ? 'pair-nav' : ''}" aria-label="Fő navigáció">${items.map(([key,icon,label], i)=>`<a href="?screen=${key}" data-go="${key}" ${key === active ? 'aria-current="page"' : ''}><span aria-hidden="true">${icon}</span>${label}</a>`).join('')}</nav>`;
};
const header = (pair = false) => `<header class="topbar">
  <a class="logo" href="?screen=${pair ? 'pair-home' : 'home'}" data-go="${pair ? 'pair-home' : 'home'}"><span class="logo-mark" aria-hidden="true">${pair ? '♡' : '✦'}</span>${pair ? 'Páros est' : 'Társasest'}<span class="sr-only"> – látványterv</span></a>
  <nav class="top-links" aria-label="Asztali navigáció">
    <a href="?screen=${pair ? 'packs' : 'library'}" data-go="${pair ? 'packs' : 'library'}">Játékok</a>
    ${pair ? '' : '<a href="?screen=arena" data-go="arena">Kvízaréna</a>'}
    <a href="?screen=${pair ? 'pair-list' : 'setup'}" data-go="${pair ? 'pair-list' : 'setup'}">${pair ? 'Közös lista' : 'Játékosok'}</a>
    <a href="?screen=${pair ? 'pair-settings' : 'settings'}" data-go="${pair ? 'pair-settings' : 'settings'}">Beállítások</a>
  </nav>
  <button class="small-button theme-toggle" data-go="theme" aria-label="Világos és sötét téma váltása">◐</button>
</header>`;
const shell = (content, pair = false, active = 'home') => `<div class="shell browse ${pair ? 'pair-home' : ''}" data-brand="${pair ? 'pair' : 'club'}">${header(pair)}<div class="content">${content}</div>${nav(pair, active)}</div>`;
const playHeader = (label, right = 'Kilépés') => `<header class="play-header"><div><div class="eyebrow">Látványterv</div><strong>${label}</strong></div><button class="small-button" type="button" data-exit>${right}</button></header>`;
function cards() {
  return `<div class="game-grid">${gameData.map(([title, desc, people, time, level, cover],index)=>`<a class="game-card" href="?screen=intro&amp;game=${index}" data-go="intro" data-game="${index}">${image(`tarsas/images/covers/cover-${cover}.webp`)}<div class="game-copy"><h3>${title}</h3><p>${desc}</p><div class="metadata"><span>${people}</span><span>${time}</span><span>${level}</span></div><span class="launch">Megnézem a játékot →</span></div></a>`).join('')}</div>`;
}
function home(empty) {
  return shell(`<section class="hero">${image('tarsas/images/club-hero-v2.webp')}<div class="hero-copy"><span class="eyebrow">A jó este itt kezdődik</span><h1>Csak még<br>egy kört.</h1><p>Barátok, nagy nevetések.<br>A telefon ma összehoz.</p><div class="hero-actions">${button('Játék indítása →','library')}${button('Csatlakozás kóddal','join','secondary')}</div></div></section><div class="under-hero">${button('Játékok felfedezése →','library','text-button')}${button('Lepj meg!','intro','text-button')}</div>${empty ? `<div class="tape"><div><strong>Ki ül ma az asztalhoz?</strong><p>Nevek, avatarok, és indulhat is.</p></div>${button('Társaság','setup','secondary')}</div>` : `<div class="tape"><div><strong>Félbemaradt egy jó kör.</strong><p>Filmkvíz · 3/8. kör · egy készüléken</p></div>${button('Folytatás →','phone','secondary')}</div>`}<div class="section-head"><h2>Ma este terítéken</h2><span class="eyebrow">Két kedvenc</span></div><div class="featured"><a class="feature quiz-feature" href="?screen=arena" data-go="arena"><span class="quiz-art" aria-hidden="true">?!</span><div><span class="eyebrow">Telefonokra fel!</span><h2>Kvízaréna</h2><p>Aki gyors és tudja, nagyot kaszál. Ki lesz a ma esti agytröszt?</p></div></a><a class="feature" href="?screen=pair-home" data-go="pair-home">${image('tarsas/images/club-pairs-v2.webp')}<div><span class="eyebrow">Kettesben is jó</span><h2>Páros est</h2><p>Kíváncsiság, kacsintás.<br>Egymáshoz egy lappal közelebb.</p></div></a></div><div class="section-head"><h2>Milyen estét szeretnétek?</h2></div><div class="chips">${['Nevetős','Gondolkodós','Gyors kör','Kettesben'].map((x,i)=>button(x,i===3?'pair-home':'library','chip')).join('')}</div><div class="section-head"><h2>Biztos befutók</h2><a href="?screen=library" data-go="library">Összes játék →</a></div>${cards()}<div class="section-head"><h2>A mai társaság</h2></div><div class="crew">${empty ? '<p class="muted">Még üres az asztal. Az első játékos te lehetsz.</p>' : players()}</div>`);
}
function players() { return [['🦊','Miri'],['🐼','Oli'],['🐰','Nóri'],['🐉','Dani']].map(([a,n])=>`<span class="player"><span class="avatar character-${['🦊','🐼','🐻','🐰','🐧','🐸','🦄','🐉','🧙','🧚','🦁','🐙'].indexOf(a)}" aria-hidden="true"></span>${n}</span>`).join(''); }
function library(empty = false) {
  return shell(`<div class="page-heading"><span class="eyebrow">A klub játéktára</span><h1>Ma miben vagytok benne?</h1><p class="muted">Egy gyors bemelegítés vagy egy egész estés kedvenc.</p></div><label for="search">Mit játszanátok?</label><input id="search" class="search" type="search" placeholder="Játék keresése" value="${empty ? 'Űrhajós pingpong' : ''}"><div class="filters">${[['Létszám',['Bármennyi','2 fő','4–6 fő','7 vagy több']],['Játékidő',['Bármennyi','10–15 perc','20+ perc']],['Játéktípus',['Mindegy','Nevetős','Gondolkodós','18+ felnőtt']]].map(([label,options],i)=>`<label>${label}<select id="filter-${i}">${options.map(x=>`<option>${x}</option>`).join('')}</select></label>`).join('')}</div><p class="pair-note">Szűrőelrendezési minta. A név szerinti keresés kipróbálható.</p><div id="catalog-results">${empty ? `<div class="empty"><span class="symbol" aria-hidden="true">⌕</span><h2>Ez a játék még nincs a polcon.</h2><p class="muted">Próbálj másik nevet vagy engedj el egy szűrőt.</p>${button('Szűrők törlése','library','secondary')}</div>` : cards()}</div><p class="pair-note">Bemutatóválogatás · a végleges katalógus a meglévő 20 játékot tartja meg.</p>`,false,'library');
}
function intro(long = false) {
  const index = long ? 3 : selectedGame;
  const [title,desc,people,time,level,cover] = gameData[index];
  const story = [
    ['A gyanú asztaltársasága','Mindenki tudja. Kivéve egyvalaki.','Ugyanarról beszéltek. Valaki mégis csak ügyesen bólogat. Figyeld a félmondatokat, és szavazz, mielőtt ő találja ki a titkot!',['Nézzétek meg külön a titkos kártyátokat.','Mindenki mond egy kapcsolódó szót.','Szavazzatok. Az imposztor még egyszer tippelhet.']],
    ['Ketyeg. Pörög. Robban.','Most ne jusson eszedbe semmi.','Mondj gyorsan egy odaillő szót, aztán add tovább a telefont! Csak nehogy nálad érjen véget a visszaszámlálás.',['Olvassátok el a témát.','Mondj egy megfelelő szót, és add tovább.','A kör vége hang és fény nélkül is látható.']],
    ['Szavak mögött a titok','Egyetlen nyom. Egy egész csapat.','Találd meg a kapcsolatot a szavak között, és vezesd rá a csapatodat a jó mezőkre.',['Osszatok csapatokat és szerepeket.','A kémfőnök egy szót és egy számot mond.','A csapat tippel, a titkos kulcs rejtve marad.']],
    ['Vallomások az asztal körül','És erre most mindenki rád néz.','Könnyed vallomásokból születnek a legjobb történetek. A pikáns csomag külön, felnőtteknek választható.',['Húzzatok egy állítást.','Jelezzetek, ha veletek már megtörtént.','Mesélni szabad. Passzolni is.']],
    ['A szó a nyelved hegyén','Mondd körül. Csak azt ne mondd ki.','A legegyszerűbb dolog is nehéz, ha pont a kézenfekvő szavakat nem használhatod.',['Alkossatok csapatokat.','Írd körül a kártya szavát a tiltottak nélkül.','A találatok pontot érnek a csapatnak.']],
    ['A megérzések bajnoksága','Közel járni is művészet.','Nem kell tudnod a pontos számot. Néha a legvadabb tipp jár a legközelebb.',['Olvassátok el a kérdést.','Mindenki külön tippel egy számot.','Hasonlítsátok össze a tippeket a megfejtéssel.']]
  ][index];
  return shell(`<div class="poster"><div class="poster-art">${image(`tarsas/images/covers/cover-${cover}.webp`)}<span class="eyebrow">${story[0]}</span><h1>${long?'Én még soha nem… – pikáns történetek egy hosszú estére':title}</h1><p>${desc}</p></div><div class="poster-info"><div class="row">${tag(people)}${tag(time)}${tag(level)}${long?tag('18+ · külön csomag','adult'):''}</div><h2>${story[1]}</h2><p>${story[2]}</p><ol class="rule-list">${story[3].map(x=>`<li>${x}</li>`).join('')}</ol>${button('Beállításnézet →','setup')}${button('Vissza a játékokhoz','library','secondary')}<p class="muted">A következő lépés közös beállításminta. A játéklogika az eredeti alkalmazásban marad.</p></div></div>`,false,'library');
}
function setup() {
  return shell(`<div class="page-heading"><span class="eyebrow">Egy asztalhoz</span><h1>Kik játszanak?</h1><p class="muted">A példanevek és avatarok csak a látványterv részei.</p></div><div class="crew">${players()}</div><div class="pack"><label for="player">Játékos neve</label><input class="search" id="player" autocomplete="off" placeholder="Például: Miri"><fieldset><legend>Válassz karaktert</legend><div class="chips">${['🦊','🐼','🐻','🐰','🐧','🐸','🦄','🐉','🧙','🧚','🦁','🐙'].map((x,i)=>`<button class="chip" data-avatar aria-label="${['Róka','Panda','Medve','Nyuszi','Pingvin','Béka','Unikornis','Sárkány','Varázsló','Tündér','Oroszlán','Polip'][i]}" aria-pressed="${i===0}"><span class="avatar character-${i}" aria-hidden="true"></span></button>`).join('')}</div></fieldset>${button('Mintapartit megnézem','phone')}</div>`,false,'setup');
}
function arena() {
  return shell(`<div class="page-heading"><span class="eyebrow">Kvízaréna</span><h1>Ma ki vágja rá?</h1><p class="muted">A jó válasz számít. A gyors jó válasz még többet.</p></div><div class="featured"><div class="feature quiz-feature"><span class="quiz-art" aria-hidden="true">?!</span><div><span class="eyebrow">Kérdés, kész, rajt</span><h2>Játsszatok nagyban.</h2><p>TV-n vagy telefonon, együtt.<br>A ranglistán nincs barátság.</p></div></div><div class="pack"><h2>Hogyan játszotok?</h2>${button('Egy készüléken','phone')}${button('Közös képernyő + telefonok','lobby','secondary')}${button('Mindenki a telefonján','lobby','secondary')}</div></div><div class="section-head"><h2>Válasszatok hangulatot</h2></div><div class="pair-deck"><div class="pack"><span class="eyebrow">Tudáskvíz</span><h2>Filmes nagyjelenetek</h2><p>Ismerős arcok, legendás mondatok. Csak a popcorn hiányzik.</p><div class="row">${tag('15 vagy 30 mp')}${tag('Legfeljebb 1000 pont')}</div>${button('Kérdésnézet','phone')}</div><div class="pack"><div>${tag('18+','adult')}</div><h2>Őszintén bevállalnád?</h2><p>Szavazzatok név nélkül. Nincs helyes válasz, nincs ketyegés.</p><div class="row">${tag('Szavazós')}${tag('Passzolni szabad')}</div>${button('Szavazásnézet','poll','secondary')}</div></div>`,false,'arena');
}
function join() {
  return shell(`<div class="play-body"><div class="page-heading"><span class="eyebrow">Kvízaréna</span><h1>Van helyed<br>a csapatban.</h1><p class="muted">A szobakód a közös képernyőn látszik.</p></div><label for="code">Hatjegyű szobakód</label><input class="search" id="code" inputmode="numeric" maxlength="6" autocomplete="off" placeholder="123456" aria-describedby="code-hint"><p class="muted" id="code-hint">Bemutató: bármely 6 számjeggyel megnézheted a lobbyt.</p><label for="nickname">Hogy szólítsunk?</label><input class="search" id="nickname" placeholder="Becenév" maxlength="20"><button class="primary" id="join-preview">Irány a lobby →</button></div>`,false,'arena');
}
function lobby() {
  return `<div class="shell"><div class="lobby">${playHeader('Kvízaréna · közös képernyő')}<div class="lobby-layout"><section><span class="eyebrow">Csatlakozz a telefonodon</span><h1>Ma este<br>te is játszol.</h1><p class="lobby-code">482 916</p><p class="muted">Mintakód · itt nem hozunk létre valódi szobát</p><div class="row">${button('Meghívólink mintája','join','secondary')}${tag('TV · nem versenyző')}</div></section><section><div class="section-head"><h2>4 játékos már a fedélzeten</h2></div><div class="crew">${players()}</div><div class="notice"><strong>Filmes nagyjelenetek</strong>8 kérdés · 30 másodperc · gyorsasági pontozás</div></section></div><div class="row spread"><p class="muted">Mindenki megvan? Indulhat a műsor.</p>${button('Indul a mintakérdés →','tv')}</div></div></div>`;
}
function quiz(variant = 'phone') {
  const tv = ['tv','picture','tv-reveal'].includes(variant), revealed = variant.includes('reveal'), poll = variant === 'poll', long = variant === 'long', picture = variant === 'picture';
  const question = poll ? 'Bevállalnál egy spontán hétvégét, aminek az úti célját csak induláskor tudod meg?' : long ? 'Melyik állítás igaz a Naprendszer legnagyobb bolygójára, a Jupiterre?' : picture ? 'Ki látható a képen?' : 'Hogy hívják a Csillagok háborúja két híres droidját?';
  const answers = poll ? ['Simán bevállalnám','Csak jó társasággal','Inkább terveznék','Most passzolok'] : long ? ['Főként hidrogénből és héliumból áll','A felszínét összefüggő óceán borítja','Kisebb a Földnél, de sokkal sűrűbb','Csak egyetlen természetes holdja van'] : picture ? ['Marie Curie','Ada Lovelace','Rosalind Franklin','Jane Goodall'] : ['C-3PO és IG-88','R2-D2 és C-3PO','BB-8 és K-2SO','R2-D2 és BB-8'];
  const correct = picture ? 0 : 1;
  return `<div class="shell quiz ${tv ? 'tv' : ''}" data-brand="club">${playHeader(`${tv?'Kvízaréna':'Miri'} · ${revealed?'Felfedés':'1 / 8. kör'}`)}<section class="question"><div class="row"><span class="eyebrow">${poll?'18+ · névtelen szavazás':picture?'Képfelismerés':'Filmes nagyjelenetek'}</span>${!poll&&!revealed?'<span class="timer" aria-label="Mintaidő: 13 másodperc">13</span>':''}</div>${picture?image('tarsas/kozos-kviz/images/person-curie.webp','Történelmi személy fekete-fehér portréja','question-image'):''}<h1>${question}</h1></section><div class="answers" ${tv?'role="list" aria-label="Válaszlehetőségek"':''}>${answers.map((a,i)=>tv?`<div role="listitem" class="answer ${revealed&&i===correct?'correct':''}"><span class="letter">${'ABCD'[i]}</span><span class="answer-text">${a}</span>${revealed&&i===correct?'<span class="result-label">✓ Helyes válasz</span>':''}</div>`:`<button class="answer ${revealed&&i===correct?'correct':''}" ${revealed?'disabled':`data-answer="${i}"`}><span class="letter">${'ABCD'[i]}</span><span class="answer-text">${a}</span>${revealed&&i===correct?'<span class="result-label">✓ Helyes válasz</span>':''}</button>`).join('')}</div><footer class="quiz-status"><p>${revealed?'✓ Mintatalálat · +567 pont':tv?'4 játékos · válaszoljatok a telefonon':poll?'Nincs időkorlát. Nincs pontozás.':'A válaszod a beküldés után végleges.'}</p>${revealed?button(tv?'Ranglista →':'Következő →','result','small-button'):poll?button('Passz','waiting','small-button'):tv?button('Minta felfedése','tv-reveal','small-button'):''}</footer></div>`;
}
function waiting(kind) {
  const sending = kind === 'sending';
  return `<div class="shell waiting"><div class="waiting-inner"><span class="eyebrow">Látványterv · Kvízaréna</span><div class="status-mark" aria-hidden="true">${sending?'…':'✓'}</div><h1>${sending?'Úton a válaszod.':'Megvan! Most izgulj.'}</h1><p class="muted">${sending?'A pontozás csak a szerver visszaigazolása után végleges.':'A többiek még gondolkodnak. A helyes választ a kör végén mutatjuk.'}</p>${button(sending?'Visszaigazolás mintája':'Felfedés mintája',sending?'waiting':'reveal')}${button('Kapcsolatvesztés mintája','offline','secondary')}<button class="text-button" data-exit>Kilépés</button></div></div>`;
}
function result() {
  return `<div class="shell play">${playHeader('Kvízaréna · végeredmény')}<div class="play-body"><div class="page-heading"><span class="eyebrow">Ezt jól kifőztétek!</span><h1>Ma Miri<br>vitte a prímet.</h1><p class="muted">Filmes nagyjelenetek · 8 kör · mintaeredmény</p></div><ol class="scoreboard">${[['🦊','Miri','6240'],['🐼','Oli','5920'],['🐰','Nóri','5100'],['🐉','Dani','4980']].map(([a,n,s],i)=>`<li><span>${i+1}.</span><span class="avatar character-${['🦊','🐼','🐻','🐰','🐧','🐸','🦄','🐉','🧙','🧚','🦁','🐙'].indexOf(a)}" aria-hidden="true"></span>${n}<b>${s} pont</b></li>`).join('')}</ol>${button('Jöhet a visszavágó','arena')}${button('Vissza a klubba','home','secondary')}</div></div>`;
}
function pairHome() {
  return shell(`<section class="hero">${image('tarsas/images/club-pairs-v2.webp')}<div class="hero-copy"><span class="eyebrow">Ma este ti ketten</span><h1>Randi.<br>Csak egy<br>pakli kell.</h1><p>Kevesebb képernyőidő.<br>Több egymásra figyelés.</p><div class="hero-actions">${button('Húzzunk egy lapot','talk')}${button('Játékot választunk','packs','secondary')}</div></div></section><p class="pair-note">Kezdjétek könnyedén. Bármikor passzolhattok.</p><div class="section-head"><h2>Milyen közel ma este?</h2></div><div class="pair-deck"><div class="pack"><span class="eyebrow">Beszélgetés · alapcsomag</span><h2>Közelebb hozzád</h2><p>Egy jó kérdés. Aztán majd meglátjátok, hova vezet.</p>${button('Kíváncsiak vagyunk','packs')}</div><div class="pack"><span class="eyebrow">Titkos válaszok · alapcsomag</span><h2>Flörtradar</h2><p>Vajon ugyanarra gondoltatok? Előbb külön, aztán együtt.</p>${button('Próbáljuk ki','cover','secondary')}</div></div><div class="section-head"><h2>Vagy kezdjetek egy aprósággal</h2></div><p class="muted">Mi volt ma az a pillanat, amikor eszedbe jutottam?</p>`,true,'pair-home');
}
function packs() {
  return shell(`<div class="page-heading"><span class="eyebrow">Közelebb hozzád</span><h1>A saját tempótokban.</h1><p class="muted">Nem kell mindent bevállalni. Az is jó válasz, hogy „ma inkább másról”.</p></div><div class="pair-deck"><div class="pack">${tag('Alapcsomag')}<h2>Kezdjünk egy mosollyal</h2><p>Könnyed emlékek, apró szokások, nagy felismerések.</p><div class="chips"><button class="chip" aria-pressed="true" data-choice>5 lap</button><button class="chip" aria-pressed="false" data-choice>10 lap</button><button class="chip" aria-pressed="false" data-choice>Amíg jólesik</button></div>${button('Ebből húzunk','talk')}</div><div class="pack">${tag('18+ · külön beleegyezéssel','adult')}<h2>Kicsit közelebb</h2><p>Intimebb témák. Előbb külön jelölitek, mi fér bele ma este.</p>${button('Előbb a határaink','limits','secondary')}</div></div><p class="pair-note">Most nincs kedvetek választani? ${button('Maradjunk a könnyednél','talk','text-button')}</p>`,true,'packs');
}
function talk() {
  return `<div class="shell play" data-brand="pair">${playHeader('Közelebb hozzád · 3 / 5. lap','Befejezés')}<div class="play-body"><article class="talk-card"><div class="row spread"><span class="eyebrow">Egy apró nagy dolog</span><span class="heart" aria-hidden="true">♡</span></div><h1>Mi az a közös, hétköznapi pillanat, amit szívesen újraélnél velem, még akkor is, ha kívülről semmi különös nem történt?</h1><p class="muted">Mindketten meséljetek. Nem kell sietni.</p></article><p class="muted">A beszélgetéseteket nem rögzítjük.</p></div><footer class="play-footer">${button('Passzoljuk','talk','secondary')}${button('Jöhet a következő','talk')}</footer></div>`;
}
function cover() {
  return `<div class="shell play" data-brand="pair">${playHeader('Flörtradar · titkos átadás')}<div class="play-body covered"><div class="seal" aria-hidden="true">♡</div><span class="eyebrow">Most csak te nézd</span><h1>Add át a telefont<br>Mirinek.</h1><p class="muted">Az előző válasz már nincs a képernyőn. A következő lapot csak akkor nyisd meg, ha nálad a telefon.</p>${button('Nálam van · megnyitom','secret')}</div></div>`;
}
function secret() {
  return `<div class="shell play" data-brand="pair">${playHeader('Miri válaszol · 1 / 5. lap','Takarás')}<div class="play-body"><span class="eyebrow">Flörtradar · alapcsomag</span><article class="talk-card"><span class="heart" aria-hidden="true">♡</span><h1>Jól esne egy meglepetésrandi, amit teljesen a másik szervez?</h1><p class="muted">Most csak a saját válaszodra figyelj.</p></article><div class="secret-choices">${button('Igen','cover')}${button('Talán','cover','secondary')}${button('Most nem','cover','secondary')}${button('Passz','cover','secondary')}</div><p class="muted">Ez egy példa. Választ nem mentünk.</p></div>${button('Állj · képernyő eltakarása','stopped','secondary')}</div>`;
}
function limits() {
  return `<div class="shell play" data-brand="pair">${playHeader('Személyes határaid','Takarás')}<div class="play-body"><div class="page-heading">${tag('18+ · személyes választás','adult')}<h1>Csak ami ma jólesik.</h1><p class="muted">Jelöld, amit kihagynál. Már az egyikőtök tiltása is elég. A választásodat a másik nem látja.</p></div><div class="choice-list">${['Intim emlékek','Merészebb feladatok','Testi érintés'].map(x=>`<label><input type="checkbox">${x} kihagyása</label>`).join('')}</div><label><input type="checkbox" id="adult-consent"> Elmúltam 18 éves, és önként választom ezt a csomagot.</label><button class="primary" id="limits-continue" disabled>Beállítva · átadom a telefont</button>${button('Inkább az alapcsomag','talk','secondary')}<p class="muted">A tiltások és privát válaszok csak az adott játék memóriájába tartoznak.</p></div></div>`;
}
function pairEmpty(kind) {
  const stopped = kind === 'stopped';
  return `<div class="shell play" data-brand="pair">${playHeader('Páros est')}<div class="play-body covered"><div class="seal" aria-hidden="true">${stopped?'Ⅱ':'♡'}</div><h1>${stopped?'Megálltunk.<br>Semmi sietség.':'Most ennyi fért bele.'}</h1><p class="muted">${stopped?'A személyes lapot eltakarjuk. Csak közös döntéssel folytassátok.':'A választott határok mellett nincs több megfelelő lap. A tiltásokat nem oldjuk fel magunktól.'}</p>${button(stopped?'Újra átadom, letakarva':'Válasszunk alapcsomagot',stopped?'cover':'talk')}${button('Befejezzük mára','pair-home','secondary')}</div></div>`;
}
function pairResult() {
  return `<div class="shell play" data-brand="pair">${playHeader('Flörtradar · közös eredmény')}<div class="play-body"><span class="eyebrow">Ami mindkettőtöknek jólesik</span><h1>Ebben egymásra találtatok.</h1><article class="talk-card"><span class="heart" aria-hidden="true">♡</span><h2>Egy meglepetésrandi</h2><p>Mindketten szívesen vennétek részt egy olyan randin, amit a másik szervez.</p><span class="badge">Közös igen · minta</span></article><p class="muted">A felnőtt csomag eredménye csak a kölcsönös egyezést mutatja. Más válaszát nem áruljuk el.</p><label><input type="checkbox" id="list-optin"> Szeretnénk ezt külön a közös listára tenni.</label>${button('Közös lista mintája','pair-list','secondary')}${button('Mára ennyi volt','pair-home')}</div></div>`;
}
function pairList() {
  return shell(`<div class="page-heading"><span class="eyebrow">Amit együtt szeretnétek</span><h1>A mi kis listánk.</h1></div><div class="empty"><span class="symbol" aria-hidden="true">♡</span><h2>Még üres, és ez teljesen rendben van.</h2><p class="muted">Ide csak külön, közös döntéssel kerülhet tétel. Privát válaszból nem készítünk automatikus listát.</p>${button('Vissza a játékokhoz','packs')}</div><p class="pair-note">Látványterv: ezen az oldalon a jelölés sem ment valódi tételt.</p>`,true,'pair-list');
}
function settings(pair = false) {
  return shell(`<div class="page-heading"><span class="eyebrow">Ahogy nektek jó</span><h1>Beállítások</h1><p class="muted">Ezen a bemutatón a kapcsolók csak a felület állapotát mutatják.</p></div><div class="pair-deck"><section class="pack"><h2>Hangulat</h2><p class="muted">Papíros nappal, szilvalila este. Ugyanaz a tiszta olvashatóság.</p>${button('Világos / sötét nézet','theme','secondary theme-toggle')}<label><input type="checkbox" checked> Hangjelzések</label><p class="muted">Indítás, utolsó másodpercek, kör vége. Csak ha a böngésző engedi.</p><label><input type="checkbox" checked> Rezgés, ha támogatott</label><p class="muted">A látható jelzés hang és rezgés nélkül is megmarad.</p></section><section class="pack"><h2>A mentéseitek biztonsága</h2><p>Átvétel előtt megőrizzük az eredetit. Hibás fájlból nem indul felülírás.</p>${button('Importhiba mintája','import-error','secondary')}<h2>Játék közben</h2><p class="muted">Az animációk követik a készülék csökkentett mozgás beállítását.</p></section></div>`,pair,pair?'pair-settings':'settings');
}
function errorScreen(type) {
  const data = {
    offline:['Szakadozik a kapcsolat.','Az utolsó ismert állapotot mutatjuk. Választ nem állítunk be biztosnak szerveres visszaigazolás nélkül.','Újracsatlakozás mintája','waiting'],
    expired:['Ez az asztal már bezárt.','A mintaszoba lejárt. Új kódot kérhetsz a házigazdától. A régi tokennel nem lépünk át másik szobába.','Másik kódot írok','join'],
    image:['A kép most nem érkezett meg.','Online játékban a szerver órája ettől tovább jár. Próbálhatod újra, vagy passzolhatsz.','Újrapróbálás mintája','picture'],
    import:['Ezt a mentést nem tudjuk átvenni.','A fájl verziója nem támogatott. A jelenlegi játékod és az eredeti fájl változatlan marad.','Vissza a beállításokhoz','settings']
  }[type];
  return `<div class="shell waiting"><div class="waiting-inner"><span class="eyebrow">Látványterv · hibaállapot</span><div class="status-mark" aria-hidden="true">!</div><h1>${data[0]}</h1><div class="notice error"><p>${data[1]}</p></div>${button(data[2],data[3])}${type==='image'?button('Passzolok','waiting','secondary'):''}${button('Vissza a klubba','home','secondary')}</div></div>`;
}
function components() {
  return shell(`<div class="page-heading"><span class="eyebrow">A közös készlet</span><h1>Játékos. Olvasható. Ismerős.</h1><p class="muted">Ugyanazok a méretek és viselkedések, két saját hangulat.</p></div><div class="swatches"><div>A · vörös</div><div>B · kék</div><div>C · sárga</div><div>D · ibolya</div></div><div class="section-head"><h2>Állapotok, amiket nem hagyunk le</h2></div><div class="component-grid"><article><h2>Gombok</h2>${button('Alapállapot','home')}${button('Másodlagos','home','secondary')}<button class="primary" disabled>Nem elérhető</button><button class="primary" disabled aria-busy="true"><span class="spinner" aria-hidden="true"></span>Válasz küldése…</button><p class="muted">Hover: finom fényváltás. Aktív: 1 px elmozdulás. Billentyűzet: külön fókuszgyűrű.</p></article><article><h2>Mező és hiba</h2><label for="bad-code">Szobakód</label><input id="bad-code" class="search error-field" value="482" aria-invalid="true" aria-describedby="bad-code-error"><p id="bad-code-error" class="field-error">Hat számjegyre van szükség.</p>${tag('18+ · külön csomag','adult')}<div class="notice"><strong>Válasz rögzítve</strong>Várunk a többiekre.</div></article><article><h2>Választás</h2><div class="chips"><button class="chip" data-choice aria-pressed="true">15 mp</button><button class="chip" data-choice aria-pressed="false">30 mp</button></div>${button('Kilépési ablak','exit','secondary')}${button('Üres állapot','library-empty','secondary')}${button('Kapcsolati hiba','offline','secondary')}</article></div><p class="pair-note">A hang, rezgés, valódi időzítés és szobaszinkron itt nincs bekötve. A grafika és az állapotok vizsgálhatók.</p>`,false,'settings');
}
const params = new URLSearchParams(location.search);
let selectedGame = /^[0-5]$/.test(params.get('game') || '') ? Number(params.get('game')) : 0;
let current = Object.hasOwn(screens, params.get('screen')) ? params.get('screen') : 'home';
document.documentElement.dataset.theme = params.get('theme') === 'dark' ? 'dark' : 'light';
document.body.classList.toggle('focus',params.get('focus') === '1');
const chooser = document.querySelector('#screen-choice');
for (const [key,[title]] of Object.entries(screens)) { const option = document.createElement('option'); option.value=key; option.textContent=title; chooser.append(option); }
function syncURL() {
  const url = new URL(location.href); url.searchParams.set('screen',current);url.searchParams.set('game',String(selectedGame));url.searchParams.set('theme',document.documentElement.dataset.theme);
  history.replaceState(null,'',url);
  const full = new URL(url); full.searchParams.set('focus','1');document.querySelector('#fullscreen').href=full.href;
  document.querySelector('#theme').textContent = document.documentElement.dataset.theme === 'dark' ? 'Világos nézet' : 'Sötét nézet';
}
function render(key, focus = false) {
  if (!Object.hasOwn(screens,key)) return;
  current=key;chooser.value=key;
  const screen=document.querySelector('#screen');screen.innerHTML=screens[key][2]();screen.dataset.screenId=screens[key][1];
  document.title=`${screens[key][0]} · Látványterv`;
  syncURL();window.scrollTo(0,0);if(focus)screen.focus();
}
function changeTheme() { document.documentElement.dataset.theme=document.documentElement.dataset.theme==='dark'?'light':'dark';syncURL(); }
function openExit() { document.querySelector('#exit-dialog').showModal(); }
chooser.addEventListener('change',()=>render(chooser.value,true));
document.querySelector('#theme').addEventListener('click',changeTheme);
document.querySelector('#stay').addEventListener('click',()=>document.querySelector('#exit-dialog').close());
document.querySelector('#leave').addEventListener('click',()=>{document.querySelector('#exit-dialog').close();render(['secret','talk','cover','limits','stopped'].includes(current)?'pair-home':'arena',true);});
document.addEventListener('click',event=>{
  const target=event.target.closest('[data-go],[data-exit],[data-answer],[data-choice],[data-avatar]');if(!target)return;
  event.preventDefault();
  if(target.hasAttribute('data-exit'))return ['secret','limits'].includes(current)?render('cover',true):openExit();
  if(target.hasAttribute('data-answer')) { document.querySelector('#announcement').textContent='Mintaválasz kiválasztva. A küldés állapotát mutatjuk.';return render('sending',true); }
  if(target.hasAttribute('data-choice')||target.hasAttribute('data-avatar')) { target.parentElement.querySelectorAll('[aria-pressed]').forEach(x=>x.setAttribute('aria-pressed',String(x===target)));return; }
  if(target.dataset.game!==undefined) selectedGame=Number(target.dataset.game);
  if(target.dataset.go==='theme')return changeTheme();
  if(target.dataset.go==='exit')return openExit();
  render(target.dataset.go,true);
});
document.addEventListener('input',event=>{
  if(event.target.id==='adult-consent')document.querySelector('#limits-continue').disabled=!event.target.checked;
  if(event.target.id==='search') {
    const term=event.target.value.toLocaleLowerCase('hu');document.querySelectorAll('.game-card').forEach(card=>{card.hidden=!card.textContent.toLocaleLowerCase('hu').includes(term);});
  }
});
document.addEventListener('click',event=>{
  if(event.target.id==='limits-continue')render('cover',true);
  if(event.target.id==='join-preview') {
    const input=document.querySelector('#code');
    if(/^\d{6}$/.test(input.value))render('lobby',true);
    else {input.setAttribute('aria-invalid','true');input.classList.add('error-field');input.setAttribute('aria-describedby','code-hint');document.querySelector('#code-hint').textContent='Hat számjegyű kódot írj be.';input.focus();}
  }
});
// A privát próbaképernyőt sem tartjuk nyitva háttérbe váltás után.
document.addEventListener('visibilitychange',()=>{if(document.hidden&&['secret','limits'].includes(current))render('cover');});
window.addEventListener('pageshow',event=>{if(event.persisted&&['secret','limits'].includes(current))render('cover');});
document.addEventListener('keydown',event=>{if(event.key==='Escape'&&['secret','limits'].includes(current))render('cover',true);});
render(current);
