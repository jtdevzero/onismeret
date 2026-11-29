# Társasest — első fejlesztési kör és audit (2026-11-29)

## Ellenőrzött állapot

- A portál GitHub Pages alatt statikus alkalmazás, játékállapotot `localStorage`/`sessionStorage` kezel; a különálló élő kvíz saját Site és szerveroldali D1 adatbázist használ.
- A portálon 14 belső játék mellett különálló játékok is elérhetők. A navigációt több egymásra épülő `V.home` dekorátor generálja az `enhancements.js` fájlban.
- A kvízben két mód (`stage`, `phones`), hatkarakteres szobakód, szerveroldali jogosultság, kérdéssorrend és pontozás működik a vizsgált forrás szerint.
- A kvíz jelenlegi adatbázisa **100 kérdést** és **100 variált, 8 kérdéses fordulót** tartalmaz. Ez nem 100 független, egyedi kérdésbankkal rendelkező kvíz.
- A kvízkliens 1,8 másodperces HTTP-lekérdezéssel frissít; valódi push / WebSocket szinkron jelenleg nincs.

## Prioritási mátrix

| Prioritás | Megfigyelés | Állapot / következő lépés |
| --- | --- | --- |
| P0 | Teljes körű éles, többeszközös szobateszt nincs igazolva; a regressziós teszt nem helyettesíti a produkciós tesztet | Nyitott: 2/5/8 eszköz, reconnect, versenyhelyzetek, terhelés |
| P0 | A szerveroldali JOIN ellenőrzésében számlálás és beszúrás külön lépés volt; egyidejű belépéseknél a 24 fős korlát versenyhelyzetet kaphatott | Javítva: íráskori atomikus ellenőrzés; terheléspróba még szükséges |
| P1 | A kezdőképernyő elsődleges CTA-ja a játékkatalógus böngészése volt; a kvíz belépése mélyen található | Javítva: külön launchpad, közvetlen élő mód és kódos belépés |
| P1 | Hosszú kezdőlap, többször egymásra épített portálmodulok | Nyitott: információarchitektúra egyszerűsítés, modulok konszolidálása |
| P1 | Külső kvíz és statikus portál külön kontextusban fut, nincs közös hitelesített játékosprofil | Nyitott: közös profil és biztonságos session szerződés |
| P1 | Élő ranglista frissítésének késleltetését polling befolyásolja | Nyitott: push vagy SSE megoldás mérés alapján |
| P2 | A 100 forduló elnevezése összetéveszthető 100 önálló kvízzel | Auditálva, a termékfelületen pontosabb megjelölés szükséges |
| P2 | Emoji-avatarok nem teljesítik a 2.5D karakterrendszer vizuális célját | Nyitott: saját, optimalizált avatarok és fallback |
| P2 | Sok meglévő CSS réteg és nem egységes design token | Nyitott: fokozatos token-konszolidáció |
| P3 | Motion, átmenetek, kategóriaborítók további finomítása | Nyitott, teljesítménymérés után |

## Megvalósítva

- `launcher.js`: a főoldal elejére csatolt gyorsindító, kvízaréna-link és szobakódos csatlakozás; a korábbi `V.home` és játékállapot változatlan.
- `launcher.css`: új reszponzív, billentyűzettel használható prémium belépőfelület, 320 px-ig kezelt elrendezés, reduced-motion szabály.
- `index.html`, `sw.js`: egységes `v39` asset-verzió, friss cache-shell, az új fájlok offline előtöltése. Az élő kvíz maga internetet igényel.
- `kozos-kviz/worker.js`: a 24 fős korlát és névütközés ellenőrzése az adatbázisba történő beszúrás feltételében is megtörténik.

## Ellenőrzés

- `node --check tarsas/launcher.js`: sikeres.
- `node --test tarsas/kozos-kviz/test.mjs`: 5/5 sikeres, beleértve a szobakorlátot ellenőrző tesztet.
- `npm run test:tarsas`: 28 portálregressziós + 69 Activity-teszt sikeres.
- `npm run build`: sikeres.
- Valós iPhone, Android, TV és többeszközös éles próbát **nem** végeztünk; LCP/INP/CLS mérés **nincs**.

## Következő kiadás feltételei

1. Valós mobil- és TV-képernyőteszt, vizuális QA.
2. Backend JOIN versenyhelyzet megszüntetése; negatív jogosultsági tesztek kibővítése.
3. Kvíz és portál közös navigációjának, avatarainak és tipográfiájának összehangolása.
4. Kérdések szerkesztői ellenőrzése; 100 önálló kvíz csak külön tartalmi munkával állítható.
5. Publikálási engedély és éles deploy utáni ellenőrzés.

**Kiadási státusz:** helyben megvalósított és automatizált tesztekkel ellenőrzött első lépés, **nem publikált** teljes redesign.

## Második, öt feladatos fejlesztési kör

1. A főoldali kétszeres hero megszüntetve a régi belépőblokk eltávolításával; a katalógus és a játékok maradnak.
2. A játékkatalógus magyar keresőmezőt, találatszámot és azonnali szűrést kapott, kategóriaváltás után is megőrzi a keresést.
3. A szobakódos gyorsbelépéshez pozitív és negatív automatizált tesztek készültek.
4. A backend válaszrögzítése az adatbázis-beszúráskor is ellenőrzi a szoba körének azonosságát és a határidőt.
5. A kvízkliens időzítője folyamatos, szerveridőhöz korrigált visszaszámlálást kapott; a szerveridő változása önmagában már nem indít teljes képernyő-újrarajzolást.

Az új portálverzió `v40`. A külön Site backend- és klienskódjának éles közzététele külön, még ellenőrizendő művelet.

## Harmadik fejlesztési kör — katalógus szűrői

1. Játékosszám-szűrés a játékok min/max létszáma alapján.
2. Időtartam szerinti szűrés.
3. Nehézségi szint szerinti szűrés.
4. 18+ játékok elrejtése családbarát nézetben (a játék szintjén; az opcionális pikáns paklik külön beállítások alatt maradnak).
5. Keresés és szűrők kombinálása, találatszám és üres találati állapot visszajelzése.

A szűréshez a kártyák strukturált `data-*` metaadatot kaptak; a katalógus `v41` offline verziója tartalmazza az új felületet. Automatizált szűrőteszt készült, valós eszközön még ellenőrizendő.

## Negyedik kör — helyi játékosprofilok, v42

1. A korábbi játékosnévsor változtatás nélkül megmarad.
2. A 12 kért avatar-karakterből választható, egyelőre emoji-alapú helyi profil-azonosító készül.
3. A választás névhez kötött beállításként kerül a meglévő `tarsas.v1` tárolóba.
4. Aktív játékos jelölhető ki a különálló játékok által is használt `tarsas.shared.activePlayer.v1` kulcson.
5. Az elérhető helyi eredményekből profilonként játék-, elsőhely- és pontszámösszesítés látszik; automatizált regressziós tesztek védik az adatkapcsolatot.

**Korlát:** az emoji-avatarok csak funkcionális első körös elemek, nem minősülnek kész, saját prémium 3D/2.5D illusztrációnak. Az eredmények jelenleg a meglévő session-adatforrást tükrözik, nem teljes, eszközök között szinkronizált profilok.

## Ötödik kör — Studio arculat és tartós eredmények, v43

- Teljes, egységesített Studio vizuális CSS-réteg a kezdőlap, katalógus, játékborítók, mobilnavigáció, profilok és panelkomponensek számára; adaptív 360/620/800/1120 px töréspontok, kontrasztos fókuszjelzés és reduced-motion.
- Duplikált kezdőlap-hero és élő kvízajánló eltávolítása a megjelenítésből; játékok és állapotok megmaradnak.
- Az eredményadatok a meglévő session mellett `tarsas.results.v1` helyi tartós tárolóba kerülnek, régi session-adatokkal azonosító alapján egyesítve.
- A játékosstatisztika a különálló játékok `tarsas.shared.results.v1` helyi naplóját is összesíti.
- Eredménynapló JSON-export és kifejezett megerősítést kérő törlési lehetőség.

**Korlát:** a Studio egy egységes vizuális réteg a jelenlegi CSS-architektúra felett, nem az összes különálló játék teljes képernyőszintű újratervezése. Eszközön végzett vizuális ellenőrzés és teljes WCAG-audit még szükséges.

## Hatodik–nyolcadik kör — Studio v44–v47

- A mobilos katalógus keskeny kijelzőn egyoszlopos kártyákat használ; a szobakódmező és a CTA-k új elrendezést kaptak.
- Saját generált `studio-hero.webp` látványvilág váltja a stockfotó-alapú hero bemutatót (63 KB).
- Tizenhat különböző játéktémához `studio-covers.webp` (281 KB) borítóatlasz készült; a régi ismétlődő képeket lecseréltük.
- Tizenkét saját karakterből álló, átlátszó hátterű `studio-avatars.webp` (329 KB) atlasz került a profil-, esti ranglista- és játékközpont-felületekre.
- A mobilos navigáció már nem fedi le fix elemként a katalógust.
- Tesztek: portál-, Activity-, profil-, játékindító-regresszió és build sikeres. A különálló kvíz Site éles backendjének teljes szinkronizációja továbbra sem igazolt.

## Kilencedik kör — v48, tíz célzott javítás

1. Új PWA-verzió megjelenésekor érthető frissítési értesítés.
2. A várakozó service worker csak kifejezett kattintás után aktiválódik.
3. Az oldal csak a felhasználó által indított worker-váltás után tölt újra.
4. Online/offline állapot egyértelmű visszajelzése.
5. Frissítésellenőrzés az alkalmazás újbóli előtérbe kerülésekor.
6. Ékezetfüggetlen magyar játéknévkeresés.
7. A szűrők egyetlen művelettel visszaállíthatók.
8. A szobakódmező már gépeléskor kizárja a félreolvasható karaktereket, és státuszt ad.
9. Üres társaságnál kompakt kezdő állapot váltja a túlméretezett, nullaadatokat mutató panelt.
10. Mobilos játékkártyák nagyobb leírás- és metaadat-betűmérettel.

**Publikációs korlát:** a GitHub `main` ágba olvasztás nem azonos a GitHub Pages sikeres deployjával. A CI és az éles mobilos megjelenés külön ellenőrzendő.

## Tizedik kör — Studio Arena v49, tíz belső játékfelület-fejlesztés

1. Külön, képernyőmérethez igazított játékelrendezés mobilon és tableten.
2. Erősebb címsor- és információhierarchia a játékbeállító paneleken.
3. Egységes, tapintható visszajelzésű elsődleges, másodlagos és inaktív gombok.
4. Legalább 44 px-es interaktív chipcélok és keskeny kijelzőn tördelődő gombsorok.
5. Szín mellett pipával is jelzett kijelölt chipállapot.
6. Olvashatóbb, szélességhez alkalmazkodó feladvány- és titok-kártyák.
7. Nagyméretű, stabil számjegyszélességű időzítő projektorhoz és TV-hez.
8. Erősebb fókusz és olvashatóbb Kódnevek-kártyák 320 px-től.
9. Egységes pont-, kör- és eredménymegjelenítő stílus.
10. Látható billentyűzetfókusz, reduced-motion és megnövelt kontraszt támogatása.

Az új `gameplay.css` kizárólag a nem kezdőlap típusú nézetekben érvényesül. A játéklogika, kérdések és a mentési formátum nem változott. A célzott tesztek stílus- és csomagolási invariánsokat ellenőriznek; valós iPhone/Android/TV vizuális QA külön feladat.

## Társasest 3.0 — újraellenőrzés és P0/P1 ciklus

Vizsgált alap: `main` = `4d70c21`, tiszta, frissen klónozott munkafa (2026-11-29).
A gyökér `AGENTS.md` az egyetlen repóbeli ügynökutasítás. A felhasználó ebben a munkamenetben engedélyezte a brancheket, PR-eket és a meglévő Pages publikálását.

### Ellenőrzött leltár

- **Előzmények:** #108 beolvasztott, merge: `62b2cb29253d4681f98e063bf4c792b85a7d44f3`. #109 is a main része. #110 draft (`feat/tarsas-3-p0-20261129`) már tartalmazza az új játékokat; nem készül belőlük második implementáció. A nyitott #82 és #63 más termékhez tartozik.
- **Éles verzió:** a letöltött `https://jtdevzero.github.io/onismeret/tarsas/` HTML v58 CSS/JS címeket tartalmazott. A mainhez tartozó mobilos és Társasest QA workflow sikeres. Ez nem igazol Cloudflare-szobaműködést.
- **Források:** 157 fájl a `tarsas/` alatt; a gyökér JS és CSS források összesen 359 371 bájt (tömörítetlen forrásméret, nem hálózati mérés). `app.js` + 5 játékmodul, `enhancements.js`, `launcher.js`, `profiles.js`, `updates.js`; a stílusok több történeti rétegből állnak. A jelen ciklus nem töröl rétegeket vakon.
- **Útvonalak:** `tarsas/`, `paros/`, `tarsas/kozos-kviz/`, `activity18/`, `homlok/`, `atkozott/`, `harry-potter/`. A portál 14 belső játékot és 4 különálló katalógusjátékot kezel. A `tarsas-studio/` meglévő helyreállító belépő, nem új termék.
- **Adatok:** meglévő helyi játékmentések, játékosprofilok és eredménynaplók változatlan kulcsokkal maradnak. Nincs tárolótörlés vagy adatbázis-migráció.
- **Függőségek:** gyökér: rögzített Playwright 1.63.0, axe-core 4.10.2. A portál futásidejéhez nincs új csomag. A gyökér HTML-build `python3 tools/build.py`; a Társasest fájljai közvetlen források.
- **Játékmenet:** helyi, közös telefonos játékok; kvíz: stage/phones mód, szerveroldali sorrend, tokenek, válaszok és pontozás, 1,8 mp polling. Fizikai telefonos szobateszt nem történt.
- **Deploy:** Pages a main alapján; `pages-deploy.yml` QA és éles útvonalellenőrzés, külön kézi `tarsas-quiz-worker.yml` Cloudflare deploy. Worker + D1 létezik forrásként, Durable Object nincs. D1-ről való átírás jelenleg nem indokolt bizonyított terhelési mérés nélkül.
- **Backend-blokkoló:** nincs beállított `quiz-api-origin`, a Worker-workflowhoz nem találtunk futást. A GitHub secrets névlistázása 403 `Resource not accessible by integration`. Ebből nem következik, hogy a titkok hiányoznak; a rendelkezésre állásuk nem bizonyítható. Telepítési lépések: `kozos-kviz/README.md`. Nem futtattunk távoli sémamódosítást.
- **Képek:** a v58 hero 182 KiB, Páros est 180 KiB, avatartábla 240 KiB, 18 külön SVG-borító kb. 1,7 KiB/db. A mobiloldal képernyőképét megvizsgáltuk; a meglévő képeket megtartjuk. OpenAI ImageGen és Higgsfield eszközök elérhetők a munkamenetben, generálási próba és új kép nem készült.
- **Kérdésbank:** eredetileg 100 bejegyzés, 99 egyedi kérdésszöveg. A `9 × 7` ismétlés helyett most `8 × 8` szerepel, az indexek nem változtak. 100 fordulócímke csak 47 eltérő kérdéssorrendet ad; ez nem 100 önálló kvíz. 48 generált szorzási feladat van. Teljes szerkesztői lektorálás, nehézségi és korhatár-metaadat még hiányzik.

### Prioritásos feladatnapló

A #110 ág meglévő `docs/tarsas-development/README.md` a teljes backlog; ez az audit a mainen elérhető ellenőrzési napló, nem helyettesítő nyilvántartás.

| ID | Prioritás | Elfogadási feltétel | Állapot | Fájlok / ellenőrzés | Publikáció |
|---|---|---|---|---|---|
| AUD-01 | P0 | A késleltetett host felfedés nem érinti az új kört | Tesztelt | `worker.js`, `test.mjs`: reprodukált DB-verseny, 409, új kérdés titkos marad; 14 backendteszt sikeres | PR, backend nem telepített |
| AUD-02 | P1 | Olvasható szobabelépés, társaságnév, véletlen és frissítés gomb | Tesztelt | `studio.css`; meglévő szabályok célzott javítása, hét viewport + axe | v60 csomag előkészítve |
| AUD-03 | P4 | 100 egyedi kérdésszöveg; az ismétlés nem tér vissza | Tesztelt | `questions.js`, `test.mjs`, normalizált egyediségvizsgálat | PR |
| AUD-04 | P0 | Worker health + telepített API + szobafolyamat igazolt | Blokkolt | nincs igazolt Worker URL / titok-hozzáférés | Nem publikált |
| AUD-05 | P1 | #110 új játékok UI, időzítő, háttérbe kerülés és offline QA | Folyamatban másik PR-ben | #110 draft meglévő implementáció | Nem publikált |
| AUD-06 | P1 | Rövidebb mobilos kezdőlap és egységes navigáció | Tervezett | A hero, páros ajánló, társaság és esti ajánló még hosszú görgetést okoz | Nem publikált |
| AUD-07 | P4 | Valóban önálló, lektorált kvízek pontos metaadatokkal | Tervezett | 47 sorrend / 100 címke eltérés megszüntetése és tartalmi bővítés | Nem publikált |

### QA és korlátok

- Build sikeres. Backend: 14/14 (helyi SQLite, nem Cloudflare D1 terheléspróba).
- A hét fő útvonal 390 és 320 px-en hibamentesen betöltött; dilemma-szavazás, 13 Páros est útvonal, beszélgetés-indítás/léptetés/befejezés, esti terv mentése, újratöltés és offline visszaállítás sikeres.
- `viewport-audit.cjs`: a kért 320/375/390/430/768/1024/1440 px, kereső, üres állapot, reset, túlcsordulás és automatizált WCAG axe-ellenőrzés. Képek: `/tmp/tarsas-qa/` (helyi QA, nem verziózott).
- Automatizált axe-vizsgálat nem teljes WCAG 2.2 AA tanúsítás. Fizikai iPhone/Android, képernyőolvasó, TV/távirányító, 2/5/8 éles kliens nem tesztelt.
- LCP/INP/CLS, hálózati és valódi készülékes teljesítménymérés még nincs; forrásbájtokat nem nevezünk betöltési mérésnek.

- Végső célzott eredmény: hét viewporton nulla axe-szabálysértés a vizsgált kezdőképernyőn; keresés/reset/túlcsordulás 7/7 sikeres. Portál: 28/28; Activity tesztcsomag sikeres; hat Társasest tesztfájl sikeres. A `tarsas-studio/` korábbi v55 asseteltérése szintén javítva v60-ra.
- GitHub Pages API: `built`, main gyökérből publikál; deployment `8146117242`, SHA `4d70c2198467c3e3c561570020dcb664fcbefacf`, státusz `success` (14:00:33 UTC). Ez az audit előtti verzió, nem a jelen ág publikálása.
- Teljes gyökérregresszió (`npm test`): **547 rendben, 0 hiba**. A korábbi hiányzó böngésző miatti futtatási akadályt a rögzített Playwright-böngésző telepítése megoldotta.
- A külön megadott `https://tarsasest-kozos-kviz.turcsi.chatgpt.site/` HTTP 401-et ad ebből a környezetből; a játékot ezen a címen nem teszteltük. A main branch-protection API is 403-at ad az integrációnak; nincs bizonyíték a védelem hiányára, nem kerülünk meg szabályt.

## Következő P1 ciklus — kompakt játékest (v61)

- **AUD-06 — Implementált:** a kezdőlapról külön `#library` nézetbe került a teljes katalógus. A régi játékútvonalak, katalógusadatok, szűrők és mentések megmaradtak. A `V.home` és `V.library` közvetlen sablonok, nincs rejtett második katalógus a főoldalon.
- **Fő műveletek:** Játék indítása → katalógus; Csatlakozás kóddal → azonnali mezőfókusz, felesleges history-bejegyzés nélkül; Játékok felfedezése → katalógus. Öt célpontos, normál dokumentumfolyamban maradó navigáció, aktív oldaljelzéssel. Nem takar tartalmat fix alsó sáv.
- **Személyes kezdőlap:** társaság nevei/szerkesztése, esttervező, meglévő játék folytatása vagy ajánló, véletlen játék. A Páros est és Kvízaréna két kompakt, külön karakterű ajánló.
- **Dizájn:** rövidebb magyar szöveg és hero, krém/smaragd katalógus, olvasható magyar metaadatok, mobilon egyoszlopos játékkártyák. Meglévő WebP/SVG képek, torzítás nélkül. A navigáció kizárólag a klub főnézetein látszik, a titkos szerepek képernyőjét nem zavarja.
- **Érintett fájlok:** `app.js`, `enhancements.js`, `launcher.js`, `studio.css`, két belépő HTML, `sw.js`, Pages QA, regressziós és viewporttesztek. Közös v61 cache és assetverzió.
- **Tesztelt:** build, 28 portálregresszió, Activity-csomag, hat Társasest tesztfájl és backendcsomag sikeres. Kezdőlap és katalógus axe-ellenőrzése hét előírt viewporton sikeres; keresés, reset és navigáció ellenőrizve. A korábbi, főoldali teljes katalógust feltételező tesztek az új külön nézetet ellenőrzik.
- **Korlát:** ez mobil/desktop Chromium-emuláció, nem fizikai eszközös teszt vagy teljes WCAG-tanúsítás. Új LCP/INP/CLS mérés nem történt. Backend deployment továbbra is blokkolt; nincs új szerver- vagy tartalmi teljességígéret. A #110 új játékokat tartalmazó PR külön munka, nem lett beolvasztva.
- **Publikáció:** előkészítve; csak sikeres távoli CI és tényleges éles ellenőrzés után nevezhető publikáltnak. A jelen ciklus a #111 PR kiterjesztése.

## Helyi Kvízaréna és publikálási kör — v62

- **LOCAL-01 / P1 — Tesztelt:** a Kvízaréna új „Helyi kvíz indítása” belépője `kozos-kviz/helyi.html` alatt, ugyanazzal a 100 kérdéses bankkal, Cloudflare/API/szobakód nélkül. 1–12 játékos, fejenként 8 kérdés; egy partiban nincs ismétlés (12 főnél 96 kérdés). 25 mp, helyes válaszonként 100 pont, egyszeri rögzítés, közös első helyekkel kezelt ranglista.
- Külön helyi tároló: `tarsas.quiz.local.v1`; a tárolt adat validált, a nevek escape-elve jelennek meg. A kérdés határideje újratöltéskor megmarad, háttérből visszatérve lejárt válasz nem pontozható. A helyi pontozás közös készülékes baráti játék, nem online hiteles pontforrás.
- Offline: a meglévő szülő PWA teljes shellje előtölti a helyi oldalt, modulokat és kérdésbankot. Az első letöltéshez internet kell. Telepített shellről offline navigáció és folytatás böngészőben ellenőrizve.
- Új források: `helyi.html`, `local-app.mjs`, `local-logic.mjs`; tesztek: `local.test.mjs`, `local-browser.cjs`. A meglévő `app.js` adja a módválasztó linkjét. V62 asset/cache szinkron és CI-frissítés.
- Kérdésbank újramérve: 100/100 egyedi kérdésszöveg, 52 vegyes + 48 szorzási feladat; nem 100 önálló kvíz. Következő tartalmi javaslat: az arányt több magyar kultúra-, film-, zene- és nosztalgiakérdéssel javítani, szerkesztői ellenőrzés mellett.
- Tesztek: 12 játékos / 96 kérdés logikai próba; duplikált válasz, lejárat, hibás mentés, reload. Böngésző: 2 fő teljes 16 kérdése, 800–800 pontos holtverseny, reload, lejárat, offline folytatás; hét viewport túlcsordulásvizsgálat. A régi böngészős portáltesztet a külön katalógushoz igazítottuk; a „gyors” kategória Homlokra!-linkjét és Activity-kizárását darabszám helyett célzottan ellenőrzi. Teljes portál-böngészőregresszió sikeres.
- Backend: változatlanul külön, nem igazoltan telepített online szobaszerver. A helyi mód ezt nem helyettesíti többtelefonos használatban.
- Publikáció: felhasználó kifejezetten engedélyezte; kötelező CI és Pages utóellenőrzés előtt nem jelölhető késznek. #110 draft továbbra is külön, sikertelen CI-vel; nem publikáljuk ellenőrizetlenül az új arcade játékokat.
- Végső visszaellenőrzés: 150 portál-böngészős állítás sikeres. A helyi kezdőlapon talált 4,18:1 gombkontraszt sötétebb korallra javítva; axe és teljes helyi böngészőteszt ismét sikeres. Helyi kvíz logikai és backendtesztek sikeresek.

### V62 kiadási visszaellenőrzés — publikált és élesben ellenőrzött

- #111 normál squash merge, kiadási commit: `dfba2491fde2353b0403b116736cbbeb31931b7a`. GitHub nem blokkolta a normál beolvasztást; admin bypass vagy védelemváltoztatás nem történt. A teljes monorepó CI-je a beolvasztáskor még futott, ezért annak teljes sikerét nem állítjuk.
- Pages deployment: `8146536053`, kiadási SHA egyezik. `pages-build-deployment` futás `46273469741`: sikeres. A `Társasest QA és éles ellenőrzés` futás `46273469869`: `verify` és `live-check` egyaránt sikeres. Statikus játékregresszió a mainen sikeres.
- Éles `tarsas/` HTML: `studio.css?v=62`; service worker forrás: `tarsas-v62`. Kezdőlap és külön katalógus 390 px-es Chromium-emulációban ellenőrizve, 18 játékkártyával.
- Éles helyi kvíz: `https://jtdevzero.github.io/onismeret/tarsas/kozos-kviz/helyi.html`. Indítás két játékossal, helyes válasz +100 pont, reload után változatlan eredmény, következő játékos; a tényleges éles PWA shell letöltése után offline folytatás sikeres. Böngészős JS-hiba nem volt.
- `paros/`, `tarsas/homlok/`, `tarsas/activity18/`, `tarsas/atkozott/`, `tarsas/harry-potter/`: éles HTTP 200. Ez útvonalellenőrzés, nem új fizikai eszközös játékteszt.
- **Státusz:** AUD-02, AUD-06 és LOCAL-01 frontend: Publikált / Élesben ellenőrzött a fenti keretek között. AUD-01 Worker-változás csak a repóban publikált forrás, Cloudflare-re továbbra sincs telepítve. AUD-04 továbbra is Blokkolt. #110 draft új játékai nem részei ennek a kiadásnak.
- A „teljes távoli CI sikeres” és „fizikai többtelefonos teszt sikeres” állítások továbbra sem igazoltak. A helyi mód nem használ többtelefonos szobaszervert.
