# 1. fázis — hiteles termék- és műszaki leltár

Felvétel: 2026-11-30. Repó: `jtdevzero/onismeret`; main alap: `2d8c40e888ca27cfb064955873240e7d2b771cd9`. A fázis dokumentációs audit: az alkalmazás kódját, adatbázisát, hozzáférését és felhasználói adatait nem módosítja.

Bizonyítékszintek: **forrás** = az aktuális main kódjában szerepel; **helyi teszt** = ebben az auditban futtatott ellenőrzés; **éles olvasási próba** = a nyilvános URL válasza. Egyik sem helyettesíti a fizikai készülékes vagy teljes szerkesztői ellenőrzést. A korábbi riportok eredménye külön történeti bizonyíték.

## Rövid, számszerű kép

- Egy meglévő repó; `tarsas/` és `paros/` külön statikus alkalmazás, külön PWA-hatókörrel. A `tarsas-studio/` alternatív belépő külön útvonalként megőrzendő.
- Társasest: **14 belső játék + 6 önálló játéklink = 20 katalógustétel**. A kiemelt Kvízaréna és Páros est ezen felüli termékcélpont. Ezt nem szabad automatikusan „22 külön társasjátékként” kommunikálni: a Páros est maga 14 játék gyűjteménye.
- Páros est: **14 játék**. A futó `cardCount()` **1472 kártya/feladat** értéket ad; külön **12 szerepjáték-jelenet** van, amelyet ez a számláló nem tartalmaz. A generált pörgető/kocka és a saját kívánság nem újabb, megszámlált fix kérdésbank.
- Kvízaréna: **5000 eredeti rekord = 4186 tudáskvíz-rekord + 814 szavazókártya**; a tisztított tudáskérdések külön szövegeinek száma **4106**. További **8 képes kérdés**, **368 régi, újrahasznált kérdésekből álló összeállítás**. Nem 5000 egyedi tudáskérdés vagy 368 független bank.
- Activity 18+: **840 feladvány**; Homlok: **320 színész + 250 film**, négy átfedő pakli; 5 másodperced van!: **60 feladat**; Harry Potter: **40 kérdés** (24 feleletválasztás, 8 számtipp, 8 kép).
- A két könyvtárban **257 fájl / 8 591 119 byte** van a snapshot szerint, tesztekkel és vendorral együtt. **85 kép/font asset / 4 907 392 byte**. Ezek lemezméretek, nem letöltési vagy Web Vitals-adatok.

## 1. Társasjátékok és útvonalak

A hashútvonalak a `/onismeret/tarsas/` címhez tartoznak. A lista a betöltött, bővítő modulokkal összeállított `GAMES` és a ténylegesen renderelt katalógus eredménye; nem csak az alap `app.js` hat játékát számolja.

| ID / útvonal | Játék | Játékmenet / megőrzendő képesség | Állapot, tárolás |
|---|---|---|---|
| `#impostor` | Impostor | Titkos szó/szerepkiosztás, átadás, vita/szavazás, végső tipp | `R.games.impostor` a `tarsas.run.v1` munkamenetben |
| `#never` | Én még soha nem… | Kategóriás kérdéskártyák, saját csomag, kedvenc/kizárás | `R.games.never` a `tarsas.run.v1` munkamenetben |
| `#likely` | Ki a legvalószínűbb? | Kérdés, közös visszaszámlálás, társasági választás és összesítés | `R.games.likely` a `tarsas.run.v1` munkamenetben |
| `#bomb` | Szóbomba | Véletlen lejáratú szóátadós kör; hang, rezgéshívás, vizuális robbanás | `R.games.bomb` a `tarsas.run.v1` munkamenetben |
| `#wolf` | Vérfarkas | Vérfarkas/Maffia témák, titkos szerepek, mesélői éjjel/nappal lépések és TTS | `R.games.wolf` a `tarsas.run.v1` munkamenetben |
| `#codes` | Kódnevek | Csapatok, 25 szavas tábla, determinisztikus kémfőnöki kulcs | `R.games.codes` a `tarsas.run.v1` munkamenetben |
| `#taboo` | Kerülőút | Időzített csapatjáték tiltott szavakkal | `R.games.taboo` a `tarsas.run.v1` munkamenetben |
| `#act` | Mutasd! | Mutogatós, időzített csapatjáték | `R.games.act` a `tarsas.run.v1` munkamenetben |
| `#wave` | Közös hullám | Kooperatív szóközelítés, közös találatig tartó körök | `R.games.wave` a `tarsas.run.v1` munkamenetben |
| `#story` | Sztorilánc | Titkos, csak előző mondatot megmutató történetlánc | `R.games.story` a `tarsas.run.v1` munkamenetben |
| `#bluff` | Kamulexikon | Privát kamuírás, összekevert válaszok, titkos szavazás, pontozás | `R.games.bluff` a `tarsas.run.v1` munkamenetben |
| `#scale` | Skála | Titkos skálapont, példa és csapattipp, felfedés | `R.games.scale` a `tarsas.run.v1` munkamenetben |
| `#estimate` | Becsüld meg! | Privát számtippek, helyes érték és közelség szerinti eredmény | `R.games.estimate` a `tarsas.run.v1` munkamenetben |
| `#dreams` | Álomképek | Illusztrált lapok, mesélői nyom, titkos lapválasztás és szavazás | `R.games.dreams` a `tarsas.run.v1` munkamenetben |
| `activity18/` | Activity 18+ | Csapatok, magyarázat/mutogatás/rajz, nehézség, pontozás, saját csomag | Saját scope-os helyi mentés |
| `homlok/` | Homlokra! | Színész/film kitalálás, döntésérzékelős vagy érintéses vezérlés, paklitörténet | Beállítások, látott/kizárt lapok helyben |
| `harry-potter/` | Harry Potter-kvíz | Egyéni felelet/számtipp/kép és külön szerveres közös mód | Egyéni kör memória; online csatlakozás helyben, szoba szerveren |
| `atkozott/` | Átkozott döntések | Kategóriás A/B dilemma, egyéni és helyi társasági szavazás/összesítés | Memória; nincs igazolt tartós körmentés |
| `quickfive/` | 5 másodperced van! | 5 mp, három válasz hangosan, társaság általi pontelfogadás, nehézségek | Kör és eredmény memória |
| `arcade/` | Mini Arcade | Reflexpárbaj, célvadászat, memóriasor; társasági bajnokság | Kör és eredmény memória |

Külön kiemelt célpontok: `kozos-kviz/` (online aréna), `kozos-kviz/helyi.html` (helyi játék), `kozos-kviz/kerdesek.html` (bank), `../paros/` (páros termék). A `#players`, `#settings`, `#library`, `#codekey` segédnézetek nem új játékok. A katalógusban jelzett játékosszám/idő/korhatár a `runtime-snapshot.json` fájlban szerepel; a becsült idő nem mért játékidő.

**Átfedések:** Mutasd!/Kerülőút/Activity 18+ rokon mechanikák, eltérő tartalommal és csomagkezeléssel. Becsüld meg! és a Harry Potter számtippje külön tartalmi élmény. A Kvízaréna új partijai 15/30 mp-es, legfeljebb 1000 pontos időarányos pontozásúak; a HP felelet 1000 pontos, számtippje közelségarányos, gyorsasági bónusz nélkül. Ezek eltérő jelenlegi szabályok, nem technikai azonosság. Új változat létrehozása előtt ezeket közösen kell rendezni. A Mini Arcade-ban jelenleg nincs kosárra dobás.

## 2. Páros játékok és csomagok

Útvonal: `/onismeret/paros/#<ID>`. Két résztvevő, egy átadott telefon. A külön telefonos mód a `MASODIK_TELEFON_TERV.md` szerint tervezett, jelen forrásban nincs megvalósítva.

| ID | Játék | Motor / alap korhatár | Fix tartalom a futó csomagokban |
|---|---|---|---|
| `closer` | Közelebb hozzád | `talk` / nem 18+ alap | 120 |
| `radar` | Flörtradar | `radar` / nem 18+ alap | 220 |
| `truth` | Igazság vagy kihívás | `truth` / nem 18+ alap | 392 |
| `match` | Igen, nem, talán | `match` / 18+ | 196 |
| `honest` | Szexről őszintén | `talk` / 18+ | 316 |
| `quiz` | Mennyire ismersz? | `quiz` / nem 18+ alap | 48 |
| `memories` | Emlékösvény | `talk` / nem 18+ alap | 48 |
| `future` | Jövőnk mozaikja | `talk` / nem 18+ alap | 48 |
| `bucket` | Közös bakancslista | `match` / nem 18+ alap | 48 |
| `spin` | Pajzán pörgető | `talk` / 18+ | Generált kombináció |
| `dice` | Póz- és helyszínkocka | `talk` / 18+ | Generált kombináció |
| `jackpot` | Vágyjackpot | `jackpot` / 18+ | 36 kategóriafeladat |
| `wish` | Titkos kívánság | `wish` / 18+ | Saját, munkameneti szöveg |
| `scene` | Szerepjáték | `talk` / 18+ | 12 |

A nem 18+ alapú játékoknál is lehet külön 18+ csomag. Példa: Flörtradar alap + Kémia/Tűzpróba. Csomagazonosítók, nevek, korhatárok és darabszámok a `runtime-snapshot.json` fájlban. A szerepjáték 12 jelenete külön kategória a 1472-es kártyaszámláló mellett; a számok definícióját egységesíteni kell.

Meglévő közös funkciók (`paros/app.js`): 20/40/60 perces ajánló, többjátékos esti ívek, saját est, napi kérdés, kedvenc játékok, csomag/körhossz, érzelmi mélység, 18+ megerősítés és két privát határlista, passz, joker, időzítő, Állj/Esc/alkalmazásháttér-takarás, saját kártyák, kedvencek/kizárások, közös lista, opcionális hang/haptika/hangulatfény. A Vágyjackpot külön tiszta szabálymodul + Three.js-megjelenítés, WebGL nélküli tartaléknézettel.

## 3. Mentési és adatvédelmi szerződés

| Hely | Kulcs / állapot | Mit őriz? | Átépítési követelmény |
|---|---|---|---|
| Társasest localStorage | `tarsas.v1` | Játékosok, beállítások, saját paklik, kártyajelölések | Sémával olvasható átvétel; az eredeti kulcs megőrzése sikeres migrációig |
| Társasest sessionStorage | `tarsas.run.v1` | Nézet, játékonkénti állapot, eredmények | Nem tartós felhőmentés; titkos szerepek és fázisok külön adaptert igényelnek |
| Eredmények | `tarsas.results.v1`, `tarsas.shared.results.v1`, `tarsas.shared.activePlayer.v1` | Két eltérő eredmény/profilmodell | Összevonási szabály és ID-alapú duplikációvédelem kell |
| Téma | `tarsas.theme.v1` | A két termék által használt világos/sötét preferencia | Közös preferencia átvihető, a két termék színvilága külön maradhat |
| Helyi kvíz | `tarsas.quiz.local.v1` és `.topic.<kódolt választás>` | Régi v1/v2 és új v3 mentések, külön témák | Az ID-k, 25 mp-es régi/+100 és új 15/30 mp-es időarányos szabályok megőrzése |
| Online kvíz | `tarsas-multiquiz-session-v1` | Szobakód, játékos- és hosttoken | Originhez kötött helyi csatlakozás; token soha ne kerüljön megosztó URL-be |
| Activity | `ejfel-utan-game-v1:<scope>`, `ejfel-utan-custom-v1:<scope>`, migrációs jelző | Folyamatban lévő játék és saját csomag | Régi scope nélküli kulcsok migrációja már létezik; újra nem törölhető |
| Homlok | `homlok-settings-v1`, `homlok-party-v1`, `homlok-exclusions-v1` | Beállítások, látott és kizárt lapok | Stabil lapazonosítók és paklitörténet megőrzése |
| HP online | `hp.online.session` | 8 karakteres szoba és memberToken | Saját API/azonosítás; nem kompatibilis közvetlenül a kvíz 6 karakteres protokolljával |
| Páros est alap | `paros.preferences.v1` | Két név | Nem felhasználói fiók vagy személyes válasznapló |
| Páros est opt-in | `paros.custom.v1`, `paros.together.v1`, `paros.marks.v1`, `paros.favorite-games.v1` | Saját lapok, kölcsönös lista, jelölések és kedvenc játékok | Csak kifejezett megjegyzési kapcsolóval tartósak; ez a hozzájárulás nem bővíthető automatikusan |
| Páros est memória | `run`, határlisták, titkos válaszok, kívánság, jackpot saját szövege | Az aktuális, személyes kör | Újratöltéskor szándékosan elveszik; nem alakítható automatikusan tartós vagy szerveres mentéssé |
| Quickfive / Arcade / dilemma | Modul-/lapmemória | Aktuális kör és pontok | Tartós folytatás új funkció lenne, nem meglévő képesség |

A helyi tároló nem titkosított széf. Az átadási fedőképernyő a közös telefonon való használatot védi. A név/profil, a pont és a személyes válasz külön adatfajta; a közös alapban külön megőrzési szabályuk kell legyen. A Páros est jelölései részben a kártyaszöveget tárolják: tartalmi átírásnál szöveg→stabil ID megfeleltetés szükséges. A Kódnevek szólistájának sorrendje és `CODES_VERSION` értéke a két eszköz azonos kulcsához tartozik; a lista eleje nem rendezhető át.

## 4. Felépítés és függőségek

- A portál globális `GAMES`, `V`, `A`, `S`, `R` objektumokra épül. A játékmodulok és az `enhancements.js`/`launcher.js`/`profiles.js` a már meglévő nézeteket és viselkedést bővítik. Ez működő, de betöltési sorrendhez és közös állapothoz kötött szerkezet.
- A portál HTML-je **12 közvetlen scriptet és 8 CSS-fájlt** tölt be. Páros est: **5 script, 2 CSS**; Kvízaréna: **3 script, 4 CSS**. A fájlok száma önmagában nem hibaszám; a fő karbantartási kockázat az egymást felülíró felelősség.
- A Páros est `app.js` egy helyen kezeli a katalógust, az ajánlót, adatvédelmet, beállítást, játékmódokat és megjelenítést. A `jackpot-core.js` már jól leválasztott szabálymag; a kvíz `scoring.mjs` és a minijátékok `logic.mjs` fájljai szintén használható határok.
- Productionben nincs npm-es keretrendszer vagy kötelező bundle-lépés a két portálhoz. A gyökér build Python-generátor az önismereti oldalakhoz; nem ez állítja elő a Társasest/Páros appkódját. Fejlesztői npm-függőségek: Playwright 1.63.0, axe-core 4.10.2. Páros jackpot: helyben vendorolt Three.js 0.160.0 + MIT licenc. Saját Activity/Homlok csomagoknak nincs új runtime npm-függősége.
- PWA: `tarsas-v73`, `paros-v45`, `homlok-v9`, Activity scope-os saját cache. A gyermekjátékok és a közös szülő workerének együttműködése megtartandó. Páros est CSP szigorúbb (saját script/stílus, nincs inline); a portál jelenleg inline script/stílus engedélyt is használ. Az új alap ne gyengítse a jelenlegi korlátokat.

## 5. Grafikák és teljesítményalap

Megtartandó assetjelöltek: 12 karakteres `club-avatars-v2.webp` atlasz; saját SVG-játékborítók a `tarsas/images/club-covers/` alatt; Álomképek atlasz; kvízkategória-atlasz és 8 portré; Páros est aktuális hero. A régi fotók és borítóatlaszok is megvannak, ezért az áttervezés előtt aktív használat szerint kell őket szétválasztani. A fájl jelenléte nem bizonyítja, hogy az aktuális felület használja, és nem jelent törlési engedélyt.

A legnagyobb assetek és a pontos fájllista a `file-snapshot.json` fájlban. Egy byte-azonos képpár igazolt: `tarsas/images/together-photo.webp` és `paros/images/together-photo.webp` (156 444 byte/db). Külön appok offline csomagjában a másolat lehet tudatos; automatikus törlés nem indokolt. A legnagyobb atlasz az Álomképek képe (592 310 byte). A teljes assetállomány 4,91 MB; ez nem egy kezdőlap betöltési mérete. LCP/INP/CLS, tömörített hálózati méret vagy mobilos készülékmérés e fázisban nem készült.

## 6. Backend, élesítés és aktuális igazolás

| Rész | Tényleges cél | Igazolt állapot / korlát |
|---|---|---|
| Társasest / Páros est | GitHub Pages az `onismeret` mainből | Aktuális éles HTML 200; Társasest v73, Páros app v35 és cache v45 |
| Kvíz | `tarsasest-kozos-kviz.turcsi.chatgpt.site`, Site v10 | Nyilvános, `/api/health` → 200/DB ready; saját Worker + D1, 1,8 mp polling |
| Kvízforrás | Fő repó + `managed/stage.mjs`, `bundle.mjs`, `package.mjs`; meglévő Sites-source | Kanonikus motor a repóban; a pusholt forráshoz kötött archívum és Site-identitás megtartandó |
| HP közös mód | `maeste-filmrandi.turcsi.chatgpt.site`, Site v34 | Nyilvános, `/api/hp/health` → 200/database true. A fő repóban a frontend és teszt van; a backend nem a kvíz Worker-fájljában él |
| Saját Cloudflare-fiók | Manuálisan indítható `tarsas-quiz-worker.yml` | Alternatív telepítés; a két Cloudflare Actions-titok szükséges. Nem ez bizonyítja a jelenlegi Sites-kiszolgálást |
| Páros kéttelefonos mód | `paros/MASODIK_TELEFON_TERV.md` | Tervezett; nincs kész szobaszerveres megvalósítás |

A backendek ellenőrzése Node `fetch`/engedélyezett proxykörnyezetből sikeres volt. Egy korábbi Python urllib-próba 403-at kapott; ez kliens/környezetfüggő eltérés, nem elegendő bizonyíték szolgáltatásleállásra. Titok, valódi szobatoken vagy felhasználói válasz nincs a snapshotokban. Ebben a fázisban nem hoztunk létre éles szobát. A health önmagában nem teljes többtelefonos végigjátszás.

A korábbi #108 Social Club v58 merge (`62b2cb29253d4681f98e063bf4c792b85a7d44f3`) valóban az aktuális main őse. A későbbi #133/#135/#137 kiadások már felülírnak több v58-as állapotot. Nyitott kapcsolódó munkák: #127 `content/hungarian-tone-audit` (tartalom, több játék és teszt módosítása; még nem része a leltár alapjának), #114 korábbi kvízforrás-audit. Ezeket az átépítés előtt össze kell egyeztetni; nincs automatikus merge.

## 7. Minőségi állapot és feltárt eltérések

- Ebben az auditban a 14 belső társas- és 14 páros játék beállítóképernyője hiba nélkül kirenderelt. Ez **nem 28 teljes végigjátszás**.
- `npm run test:tarsas`, a kvíz unit/regresszió, Páros tartalom/jackpot és a teljes `npm run test:paros` futtatva; részletes összesítés a fázis README-jében.
- A main általános Ellenőrzés, party-regresszió, mobil smoke és Pages telepítés legutóbbi vizsgált futása sikeres. A külön **Társasest QA és éles ellenőrzés** futás (`46476608276`) **sikertelen**: `tarsas/tests/visual-feedback-flow.cjs` fix „400 pont” × 2 elvárást tartalmaz a v72 óta időarányos képes kvízre. A logban a megelőző tévés, online, helyi/offline és 144 képernyős próbák sikeresek. Az elavult tesztelvárás javítása külön, elsődleges QA-feladat; teljes CI-zöld állapotot nem állítunk.
- Régi dokumentumok: Páros manifest 9 játékot ír, a tényleges katalógus 14. A régi redesign-audit 100 kérdéses kvízről szól; ez az eredeti alapmodul történeti állapota. A jelenlegi kérdésbank 5000 rekordos. A fázis számai ezt a friss kódot követik.
- A kvízkategóriákban párhuzamos elnevezések vannak (például Gasztro/Gasztronómia, Logika/Logikai csavarok/Logikai turbó). A szűrő és tartalomtaxonómia egységesítése tervezési feladat, meglévő kategóriahivatkozásokat migrálni kell.
- Nincs igazolt fizikai 5/8 telefonos, iPhone/Safari vagy TV-átvétel; teljes emberi tény- és szövegellenőrzés sem. A 100%-os megfelelőséget vagy „minden megy” állapotot a jelen audit nem állítja.
