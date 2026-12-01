# Társasest 3.0 — végrehajtási nyilvántartás

**2026-12-01 — új célrepó és 4. fázis:** a felhasználó külön, nyilvános `jtdevzero/tarsasest` repót választott. [Átemelési és közös keret nyilvántartás](PHASE_4_ATEMELES.md): forrásmanifest, működő új belépő, adatátvételi alap, külön HP-backend és a GitHub-repólétrehozás tényleges jogosultsági blokkolója. Ez módosítja a korábbi monorepós technikai irányt. A 3. fázis SVG-hibamegállapítása közvetlen XML-ellenőrzés alapján visszavonva.

Jóváhagyás: 2026-11-29. Cél: a meglévő `tarsas/` portál és a külön futó `tarsas/kozos-kviz/` működő, tesztelt, mobilra és nagy kijelzőre optimalizált fejlesztése. Ez a dokumentum a következő munkamenetek belépési pontja.

**Aktuális újraalapozási állapot, 2026-11-30:** [1. fázis — hiteles leltár](phase-1/README.md), [2. fázis — termék- és adatszerződés](phase-2/README.md), [3. fázis — kattintható vizuális rendszer](phase-3/index.html). A részletes új vizuális QA és a következő fázis kapui: [phase-3/QA.md](phase-3/QA.md). A korábbi dátumozott bejegyzések és az induló feladattábla történeti állapotokat is tartalmaznak; az adott feladat legfrissebb igazolt bejegyzése az irányadó.

## Munkaszabályok

- Állapotok: **Tervezett → Jóváhagyva → Folyamatban → Tesztelés alatt → Javítás alatt → Ellenőrizve → Publikálva**, illetve **Blokkolva**.
- Egy feladatot csak akkor jelöljünk `Ellenőrizve` állapotúnak, ha a kapcsolódó automatizált és szükséges manuális elfogadási tesztek sikeresek. `Publikálva` csak igazolt éles telepítés és élő ellenőrzés után lehet.
- Ciklus: PLAN → IMPLEMENT → BUILD → TEST → REVIEW → FIX → RETEST → COMPLETE.
- Minden kódváltozás mellett legyen teszteredmény és ismert korlát. A helyi teszt nem bizonyítja a produkciós Cloudflare/D1 működést.
- Nem cseréljük ki az eredeti játékmentéseket, nem töröljük az adatbázist és nem változtatunk hozzáférési szinten külön döntés nélkül.

## Érintett architektúra

- Portál: GitHub Pages, `tarsas/index.html`, `app.js`, `launcher.js`, `enhancements.js`, `profiles.js`, CSS-rétegek, helyi tároló.
- Kvíz: `tarsas/kozos-kviz/` kliens, külön Cloudflare Worker + D1 adatbázis; szobakód, host-token, válaszok és szerveroldali pontozás.
- Automatizálás: `tests/tarsas.test.cjs`, Activity-tesztek, `tarsas/kozos-kviz/test.mjs`, GitHub Actions.
- A publikus kvízoldalon a tényleges `quiz-api-origin` konfiguráció szükséges: forrásban egyelőre nincs igazolt éles Worker URL.

## Feladatok

| ID | Prioritás | Függőség | Cél / ellenőrizhető elfogadás | Állapot |
| --- | --- | --- | --- | --- |
| T-001 | P0 | – | Belső/külső linkek és modulok ellenőrzött leltára | Folyamatban |
| T-002 | P0 | T-001 | Cloudflare `/api/health`, D1 és Worker deploy igazolt | Blokkolva: éles URL/jogosultság ellenőrizendő |
| T-003 | P0 | T-002 | 2/5/8 fizikai klienssel teljes szoba-flow | Jóváhagyva |
| T-004 | P0 | T-003 | Újracsatlakozás frissítés/hálózatkiesés után | Jóváhagyva |
| T-005 | P0 | T-002 | Dupla válasz és konkurens állapotváltás nem eredményez hibás pontot | Folyamatban |
| T-006 | P0 | T-002 | Minden admin művelet jogosultsága és rate limit bizonyított | Jóváhagyva |
| T-007 | P0 | T-003 | Ugyanaz a ranglista több kliensen; késleltetés dokumentált | Jóváhagyva |
| T-008 | P0 | T-003 | Offline/timeout/jogvesztés érthető, adatvesztés nélküli kezelése | Jóváhagyva |
| T-009 | P0 | T-005–008 | Backend, portál és regresszió CI-ben | Folyamatban |
| T-010 | P0 | T-009 | Külön staging, release gate és deploy utáni teszt | Jóváhagyva |
| T-011 | P1 | T-001 | Egységes krém/dió/terrakotta/arany tokenek | Jóváhagyva |
| T-012 | P1 | T-011 | Mobil gyorsindító és félreérthetetlen navigáció | Jóváhagyva |
| T-013 | P1 | T-011 | Kereső/szűrők együtt, üres állapot, hozzáférhető kártyák | Jóváhagyva |
| T-014 | P1 | T-012 | Közös játékindítási komponens, régi játékok regresszió nélkül | Jóváhagyva |
| T-015 | P1 | T-011 | 12 optimalizált eredeti avatar és fallback | Jóváhagyva |
| T-016 | P1 | T-004, T-015 | Helyi és online profilok védett, migrálható kapcsolata | Jóváhagyva |
| T-017 | P1 | T-016 | Konzisztens eredménynapló, export, helyes összesítők | Jóváhagyva |
| T-018 | P1 | T-012 | Távoli TV/projektor használat fókusz- és olvashatóságteszttel | Jóváhagyva |
| T-019 | P2 | T-014 | Kikapcsolható hang/haptika, nem zavaró alapbeállítás | Jóváhagyva |
| T-020 | P1 | T-011–019 | Kontraszt, billentyűzet, reduced-motion, 320px mobil audit | Jóváhagyva |
| T-021 | P1 | T-003–007 | Kahoot-szerű host/telefonos teljes játék | Jóváhagyva |
| T-022 | P1 | T-023 | 100 önálló, szerkesztett és tesztelt kvízforduló | Jóváhagyva |
| T-023 | P1 | T-006 | Import, validáció, deduplikáció és tartalmi QA | Jóváhagyva |
| T-024 | P2 | T-023 | Logikai kérdések egyértelmű, lektorált helyes válasszal | Jóváhagyva |
| T-025 | P2 | T-023 | Popkultúra és híresség kérdések időtálló forrásellenőrzéssel | Jóváhagyva |
| T-026 | P1 | T-013, T-023 | 18+ opt-in és pakliszintű tartalomszűrés | Jóváhagyva |
| T-027 | P2 | T-014 | Minimum 3 játszható arcade minijáték, regresszióval | Jóváhagyva |
| T-028 | P1 | T-006 | Titkos szavazat csak lezárás után felfedve | Jóváhagyva |
| T-029 | P2 | T-017, T-021 | Több játékon átívelő ellenőrizhető bajnoki pontozás | Jóváhagyva |
| T-030 | P2 | T-013, T-023 | Létszám/idő/hangulat szerinti értelmes ajánlás | Jóváhagyva |
| T-031 | P1 | T-013 | „5 másodperced van!”: 2–16 játékos, öt kör/fő, 5 mp, titkosítatlan helyi pontozás, reset és regresszió | Tesztelés alatt |
| T-032 | P1 | T-013, T-027 | „Mini Arcade”: reakció, 10 célpontos ügyesség, 5 szintű memória, közös eredmény | Tesztelés alatt |

## Változási és tesztnapló

### 2026-11-29 — első P0 kör

- **T-005 (részfeladat):** A `worker.js` JOIN művelete már az adatbázis-beszúrás pillanatában is ellenőrzi a szoba 24 órás élettartamát. A korábbi olvasás és az írás között lejáró szoba így nem fogadhat új játékost.
- **Módosított fájlok:** `tarsas/kozos-kviz/worker.js`, `tarsas/kozos-kviz/test.mjs`.
- **Teszt:** új, belépés közbeni lejáratot szimuláló eset; 14/14 backendteszt sikeres.
- **T-001:** `onismeret` repository azonosítva, az `beosztas` nem tartalmaz Társasestet; portál és kvíz GitHub Pages URL HTTP 200. A HTTP 200 nem a játékfunkciók éles tesztje.
- **T-002 akadály:** a workflow `tarsas-quiz-worker.yml` létezik, de nyilvános API-ban nem látható sikeres futás; a kvíz HTML-ben nincs bizonyított éles `quiz-api-origin`. Cloudflare Worker és D1 éles állapotát nem lehet késznek jelölni.
- **T-009 (részfeladat):** `.github/workflows/party-regression.yml` minden push és PR esetén futtatja a többtelefonos kvíz backend regresszióját is. Helyi ellenőrzés: portál + Activity 28+69 teszt sikeres, prémium V2 15/15 teszt sikeres, backend 14/14 teszt sikeres, `npm run build` sikeres.
- **T-001 (újabb ellenőrzés):** `tarsas/tools/audit-local-links.mjs` ellenőrzi az összes Társasest HTML-dokumentum statikus helyi `href`/`src` útvonalát; 6 HTML, 48 helyi hivatkozás, 0 hiányzó cél. Az egyetlen külső/speciális hivatkozás, valamint a JavaScriptből generált dinamikus URL-ek külön HTTP/böngészős ellenőrzést igényelnek. Az ellenőrző script bekerült a CI-be.
- **T-006 (részfeladat):** új negatív teszt igazolja, hogy idegen játékostoken és hamis host-token nem vezérelheti a játékot; az ismételt vagy rossz állapotú körműveletek elutasításra kerülnek. Backend regresszió: 15/15 sikeres.
- **T-010 (folyamat):** A hitelesített GitHub-kapcsolaton `feat/tarsas-3-p0-20261129` ág és #110 draft PR létrejött. A PR nem éles deploy, az Actions ellenőrzések és a teljes release gate külön ellenőrzendők.

### 2026-11-29 — új játékok fejlesztési köre

- **Jóváhagyott bővítés:** T-031 és T-032. Átfedésvizsgálat: a Szóbomba betűalapú szókitalálós játék, míg a „5 másodperced van!” három szabadválaszt öt másodperc alatt igényel. A meglévő beépített játékok között nincs hárommódos önálló ügyességi bajnokság.
- **T-031:** `tarsas/quickfive/` tartalmaz 60 különböző feladványt, 2–16 fős névlistát, öt fordulót játékosonként, öt másodperces visszaszámlálást, társasági pontelfogadást és végeredményt.
- **T-032:** `tarsas/arcade/` három minijátékot tartalmaz: reflex (korai rajt 0 pont), tíz célpont koppintása, fokozatos színsorrend-visszajátszás. A bajnokság összesítve pontoz, és jelzi a holtversenyt.
- **Módosított fájlok:** `tarsas/enhancements.js`, `tarsas/index.html`, `tarsas/sw.js`, `tests/tarsas.test.cjs`, `package.json`; új játékmodulok, közös CSS és `tarsas/tests/new-games.test.mjs`.
- **Ellenőrzés:** a portálregresszió, 5 új logikai és integrációs ellenőrzés, 69 Activity-teszt, HTML-linkaudit és build helyben sikeres. A régi 14 beépített játék maradt, a katalógus 20 kártyát ad.
- **Nyitott:** valós mobilos/asztali vizuális és érintéses próba, háttérbe kerülés és képernyőzár teszt, GitHub CI és publikáció. A két új játék offline előtöltési listán szerepel, de a valós offline telepítést még ellenőrizni kell.
- **Nyitott:** fizikai többtelefonos próba, éles backend URL, linkleltár teljessége, rate limit, production terhelés, teljes projektregresszió és publish.

## Kiadás feltételei

Automatizált tesztek sikeresek; 2/5/8 résztvevős éles próba, reconnect és versenyhelyzetek; nincs kritikus regresszió; mobil/tablet/TV UX ellenőrzés; publikus URL és Worker health működik; deploy sikeres; verzió és ismert korlát dokumentált.


### V63 — a meglévő #110 stabilizálása

- Main (`8c6a944`) összevezetve: a v62 helyi Kvízaréna, kompakt kezdőlap és külön katalógus megmaradt. A PR mainhez képest nem módosít Kanyar-fájlokat.
- T-031: könnyű hétköznapi / nehezebb kulturális / vegyes feladványválasztás. 60 feladvány; a kiválasztott pakli kimerülése után ismétlődhetnek. Öt kör/fő, társasági pontelfogadás. Háttérbe kerüléskor a kör pontelbírálásra vált.
- T-032: Arcade reakciójel után 5 mp válaszidő, célvadászat 30 mp, memóriaválasz 15 mp; a végtelenül nyitott körök megszűntek. Memóriamezők számot is kaptak, nem csak színt; normál gombokként billentyűzetről is kezelhetők. Háttérbe kerüléskor az aktuális próbálkozás lezárul.
- Mindkét játék a húszkártyás katalógusban, saját SVG borítóval és a v63 offline shellben szerepel. Nincs új függőség.
- Teszt: hét előírt viewport túlcsordulásvizsgálata, axe setup-ellenőrzés; mindkét játék teljes kétjátékos menete és holtversenye Chromiumban sikeres. Az 5 mp-es játék 10 lejáró köre, Arcade korai rajt, 10 célpont/fő és memóriatimeout ellenőrizve. Portálregresszió, Activity, backend és célzott tesztfájlok sikeresek; build sikeres.
- Korlát: új játékok menet közben csak memóriában tárolnak; újratöltéskor új bajnokságot kell indítani. Ez nem változtatja vagy törli a régi játékok mentéseit. Fizikai eszközös és képernyőolvasós próba nem történt. A kosárra dobás nem része a jelen három minijátéknak.
- Állapot: T-031/T-032 implementált és automatizáltan tesztelt, publikálás és éles visszaellenőrzés még következik.

### V63 publikálás visszaellenőrzése

- T-031 és T-032 frontend: **Publikált / Élesben ellenőrzött** az alábbi keretek között. #110 normál squash merge: `850bc2611ac627965323cb18dacae73b4cb9ea27`; Pages deployment `8146625919`, `46274167844` futás sikeres. Nincs admin bypass vagy repóvédelmi beállításváltozás; a teljes repó CI-je a beolvasztáskor még futott.
- Éles HTML/CSS/cache v63. Katalógus: 20 kártya, mindkét új játék saját útvonallal. 390 px-es Chromium-emulációban: 5 másodperces játék két névvel indul, elfogadott kör +1 pont; Arcade indul, korai rajt 0 pont. A tényleges éles v63 PWA-shellből mindkét játék offline betöltése sikeres; JS-hiba nem jelentkezett.
- URL-ek: `https://jtdevzero.github.io/onismeret/tarsas/quickfive/` és `https://jtdevzero.github.io/onismeret/tarsas/arcade/`.
- Helyi QA: 150 portál-böngészős állítás, új játékok teljes kétfős menete és holtversenye, hét viewport, setup-axe, offline betöltés sikeres. A teljes távoli monorepó-CI, fizikai eszközök és teljes WCAG-megfelelés sikerét nem állítjuk.
- Következő fontos fejlesztés: az új játékok folytatható állapotmentése; több kulturális/humoros feladvány és a helyi kvíz tartalmi bővítése. A korábbi játékok és a helyi Kvízaréna mentései megmaradtak.

### V64 — a megtalált 5000 elemű bank beépítése

- **BANK-01 / P1 — Implementált és tesztelt:** eredeti Site v7 (`4cfb9604e720a66e274012ef2cdcb2ade9b6f995`) teljes 5000 elemű bankja a fő repóban. 4186 tudáskérdés, 814 külön kezelt 18+ szavazókártya; 5000 egyedi szöveg és stabil, szöveghashből képzett azonosító. Generált adat: `bank/questions.mjs`; reprodukálható import: `tarsas/tools/import-quiz-bank.mjs`; eredet: `bank/provenance.json`. Nincs Site-konfiguráció, hitelesítő adat vagy felhasználói adat átmásolva.
- **BANK-02 / P0 — Tesztelt:** a tudáskvíz alapértelmezetten kizár minden szavazó/adult rekordot. A szavazás külön játéktípus, minden résztvevő nagykorúságát és önkéntes részvételét megerősítő választással. Nincs „helyes válasz” vagy tudáskvízpontozás a szavazásokon. Az eredeti forrás összekevert adult/poll jelölését konzervatívan választjuk szét: minden eredetileg adult rekord 18+ marad.
- **BANK-03 / P1 — Tesztelt:** kérdésböngésző `kozos-kviz/kerdesek.html`: ékezetfüggetlen keresés, olvasható magyar kategórianevek, nehézség/típus, külön 18+ opt-in, húszas lapozás, tudáskérdésnél külön felfedhető megoldás. Nem jelenít meg egyszerre 5000 DOM-kártyát.
- **BANK-04 / P1 — Tesztelt:** helyi játékban kategória- és nehézségválasztás ténylegesen szűri a sorsolást. Túl kicsi paklinál nincs csendes más témából feltöltés. Szavazásban nyolc közös kérdés, passz, körvégi névtelen összesítés; a tárolt helyzetazonosító alapján ugyanaz a helyzet nem ismétlődik egy fordulóban.
- **BANK-05 / P0 — Tesztelt:** a régi `version:1` mentések az eredeti 100 kérdéses modulból olvashatók, változatlan indexekkel; új játék `version:2`, stabil bankazonosítókkal. A tárolt azonosítók, típus, beleegyezés és sorrend validálva. Tárolókulcs és korábbi mentés nincs törölve.
- Offline: v64 shell az új adatmodult, böngészőt és helyi játékot is tartalmazza. Az adatmodul kb. 1,4 MB tömörítetlen forrás, nem mért hálózati átviteli méret.
- Tesztek: bank validáció/egyediség, régi mentés, jogosulatlan adult-szavazás tiltása, szűrés, helyi pontozás/lejárat/holtverseny. Böngésző: keresés/lapozás, hét viewport, axe, kétjátékos tudáskvíz és szavazás, csak körvégi felfedés, passz, offline folytatás. A teszt közben talált érvénytelen eredmény-HTML javítva.
- **Korlát:** a bank tartalmi átvétele nem teljes tényellenőrzés. Az ismeretlen nehézség nincs önkényesen besorolva. Az eredeti 5000 soros CSV továbbra sincs meg; az eredeti JS/JSON-adatokból dolgozunk. Az online Worker régi, 100 kérdéses bankja és az online szobák nem lettek átírva; ez a kiadás a helyi játékot és az ellenőrizhető kérdésböngészőt bővíti. Online backend nem lett telepítve.
- Publikáció: előkészítve, éles ellenőrzés még következik.

### V64 publikálás és tényleges éles próba

- #115 normál squash merge: `eda558769572863c8c3a2d3e418ab9e6b94a3d7c`. Pages deployment `8146832602`; `46275784101` build/deploy sikeres. Admin bypass vagy repóvédelmi változtatás nem történt; a teljes monorepó-CI a beolvasztáskor még futott.
- **BANK-01–05: Publikált / Élesben ellenőrzött** a dokumentált keretek között. Éles HTML és cache v64, az adatmodul ténylegesen 5000 rekord. A böngésző 4186 tudáskérdést, külön 18+ megerősítéssel 814 szavazókártyát mutat.
- Éles 390 px-es Chromium-próba: „Poker Face” keresés találatot ad; opt-in nélkül nincs szavazókártya; opt-in után 814 találat; Filmek / közepes szűréssel helyi játék indul, helyes válasz +100 pont, reload megőrzi. A tényleges éles v64 PWA-shellből offline kérdésböngészés sikeres. JavaScript-hiba nem jelentkezett.
- Áttekinthető bank: `https://jtdevzero.github.io/onismeret/tarsas/kozos-kviz/kerdesek.html`; játék: `https://jtdevzero.github.io/onismeret/tarsas/kozos-kviz/helyi.html`.
- Ez a tényleges éles funkcionális ellenőrzés nem teljes tényellenőrzés, fizikai mobilteszt vagy az online 5000 kérdéses szobák igazolása. Az online Worker és annak bankja változatlan.
- Utóellenőrzés: a `46275784302` „Társasest QA és éles ellenőrzés” futás `verify` és `live-check` jobja egyaránt sikeres. A célzott távoli kiadási QA tehát sikeres; a teljes repó-CI ettől külön státusz.

### V65 — Kvízaréna termék- és felületi redesign

- **ARENA-01 / P1 — Implementált:** új smaragd/arany arénanyitó saját, determinisztikus CSS-kártyagrafikával; rövid fő üzenet, kiemelt helyi indítás, külön kódos csatlakozás és három mód rendezett választója. A nem telepített online szerver állapota továbbra is egyértelmű, nincs működési ígéret backend nélkül.
- **ARENA-02 / P1 — Implementált:** közös Aréna / Helyi játék / Kérdésbank navigáció, rövidített játékbeállítás, kétoszlopos mezők, csak szavazásnál megjelenő 18+ beállítás. A kérdésnézeten a navigáció eltűnik, a játékos, pontok és előrehaladás hangsúlyos.
- **ARENA-03 / P1 — Implementált:** négy erőteljes válaszszín, eltérő alakjelek + A–D betűk, mobilon 2×2 válaszrács, köridőzítő, utolsó 5 másodperc kiemelése, szín mellett ✓/× visszajelzés. A–D vagy 1–4 gyorsgombok, gépelés közben nem aktívak. Reveal alatt nincs üres időzítő. Átméretezhető tipográfia és fekvő/tévés elrendezés, reduced-motion.
- **ARENA-04 / P1 — Tesztelt optimalizálás:** a korábbi, egymásra rétegzett kvíz-CSS lecserélve egy közös rendszerre; külső Google Fonts-kérések megszűntek. Az új CSS több funkciót fed le: 10 341 → 15 244 bájt, gzip 3593 → 4468 bájt a mért revízión; nem állítunk CSS-méretcsökkenést. Az időzítő csak másodpercváltozáskor frissít DOM-ot. A kategórianév-térkép és keresési index egyszer készül, nem rekordonként/karakterenként újra.
- **Tényleges helyi kódbenchmark:** ugyanazon Node-környezetben 100 keresés az 5000 elemű bankon, `magyar/zene/film/nincsilyen` váltással: módosítás előtt 880,8 ms, utána 32,1 ms. Ez egy kódbenchmark, nem valódi telefonos LCP/INP vagy laborpontszám.
- **QA:** hét viewport (320/375/390/430/768/1024/1440) × három oldal + helyi kérdés: axe, túlcsordulás, billentyűzetes egyszeri válaszrögzítés, külső kérések hiánya sikeres. Az online kérdésnézethez emulált API-próba készült; ez nem éles szerverteszt. Helyi teljes játék/szavazás, bankböngészés és offline regresszió külön fut. Logika, adat, tárolókulcsok, bankazonosítók és pontszámítás megmaradtak.
- **Érintett fájlok:** `app.js`, `local-app.mjs`, `style.css`, `bank.mjs`, három HTML-belépő, `design-browser.cjs`, Pages QA és v65 shell/portálverzió. Új függőség vagy generált képasset nincs.
- **Korlát:** fizikai telefonos/képernyőolvasós, valós többtelefonos backendpróba és LCP/INP/CLS-mérés továbbra nincs. A teljes távoli monorepó-CI és a célzott kiadási QA külön státusz. Publikáció előkészítve, éles utóellenőrzés következik.

### V65 publikálás és éles felületellenőrzés

- #117 normál squash merge: `65978d9a8ebf5f14f6c585ecd6e2335c85f99947`. Pages deployment `8147243493`, `46278811355` build/deploy sikeres; éles HTML és shell v65. Admin bypass vagy repóvédelmi változtatás nem történt; a teljes repó-CI ekkor még futott.
- **ARENA-01–04: Publikált / Élesben ellenőrzött** a következő keretek között. Éles 390 px-es Chromium: új smaragd/arany nyitó, három mód, kódos panelnyitás, helyi beállítás/játék, négy szín + alakjel, billentyűzetes helyes válasz +100 pont, reveal alatt rejtett időzítő, reload utáni megőrzött eredmény. JS-hiba és külső fontkérés nem volt.
- Képernyőképek a munkakörnyezetben: `/tmp/tarsas-qa/live-arena-home-v65.png`, `live-arena-question-v65.png`. URL: `https://jtdevzero.github.io/onismeret/tarsas/kozos-kviz/`.
- A helyi teljes regresszióban hét viewport × nyitó/beállítás/bank/kérdés, axe, billentyűzet, teljes tudáskvíz és szavazás, keresés és offline folytatás sikeres. Az online kérdésnézet API-emulációval volt vizsgálva. A többtelefonos szerver éles működése, fizikai mobil/TV és teljes WCAG-megfelelés továbbra sem igazolt.

### V66 — élénk kvíz, képes kérdések, közös témák és játékjelzések

- **THEME-01 / P0 — Implementált és tesztelt:** a felhasználó képein látható sötét panel/sötét szöveg hiba javítva a beállításoknál és szabályoknál. Közös `theme.js` / `theme.css`, világos levendulás papír és szilva–éjkék sötét mód, megjegyzett `tarsas.theme.v1` választás. A smaragdzöld márkaszín kivezetve a kvízből; ibolya/kobalt/korall/sárga irány. A negyedik válaszgomb zöldje megmarad a négy válaszjel egyikeként.
- Téma belépői: portál, helyreállító oldal, Kvízaréna/helyi/bank, Páros est, Homlok, Activity, Harry Potter, Átkozott döntések, Quick Five és Arcade. A HTML-ben korai témabeállítás; dinamikus fejlécváltásnál is elérhető kapcsoló. A régi színváltozók a közös tokenekre kötve; explicit kontrasztjavítások Páros est-, Homlok-, katalógus- és arcade-nézeteken. A gyökér tesztharness az új HTML-datasetet is modellezi.
- **VISUAL-01 / P1 — Implementált:** saját, valóban elkészült 1536×1024-es, 6 cellás képgenerált atlasz, WebP kb. 311 KiB. Film, zene, tudomány, világjáró, retró és felnőtt beszélgetés önálló illusztrációval, torzításmentes négyzetes kivágással. Témakártyáról előválasztott helyi játék indul. A belső játékok setupja rövid plakátszerű felvezetőt és saját borítót kapott, a működő szabályok/próbakörök megmaradtak.
- **PICTURE-01 / P1 — Implementált és tesztelt:** 8 új „ki kicsoda?” portrékérdés, külön `pictures.mjs` csomagban; az eredeti 5000 rekord változatlan. Commons-közkincs portrék, konkrét forrás- és licencjegyzékkel, vizuális ellenőrzéssel. Einstein, Curie, Tesla, Darwin, Lovelace, Beethoven, Mozart, Newton. 1–8 játékos, a 8 portré egyenlően elosztva; nincs ismétlés egy partiban. Régi és normál kvízkörök továbbra 8 kör/fő, a képespakli rövidebb körei mentésből is validáltak.
- A képes kérdés időzítője csak a kép sikeres betöltése után indul; hibánál újratöltési lehetőség és magyar üzenet, nincs idővesztés. A kép nem nyúlik, az alt szöveg nem árulja el a megfejtést. A bankböngésző külön képes szűrőt és forráslinket kapott.
- **FEEDBACK-01 / P0 — Implementált és tesztelt:** Szóbomba indításkor tényleges Web Audio-hívás felhasználói érintésből, iOS audioSession playback ahol támogatott, suspended/interrupted audio újraindítás, látható CSS-bomba/kanóc és ketyegési szöveg. Egyértelmű BUMM és robbanásállapot; vizuális pulzus legfeljebb 2,5/s, reduced-motion mellett nincs pulzus vagy teljes háttérvillanás. Beállításból hang/rezgés próba. A Hangok és Rezgés kapcsolók továbbra érvényesek.
- Közös `signals.js` a Quick Five, Arcade és helyi kvíz indítás/körvég/reakció/végeredmény eseményeihez: hang + visszafogott vizuális állapot, ahol támogatott rezgési hívás. Nem kér kamera-/lámpa-hozzáférést; a fényjelzés a képernyőn jelenik meg. iPhone fizikai rezgése és hangereje nincs garantálva.
- **OFFLINE-01 / P0:** v66 teljes shell a közös témákkal, jelzéssel, atlasz- és portréassetekkel. Páros est v27, Homlok v9 és Activity új release-cache; kizárólag a konkrét közös theme-URL-ek engedettek a child-worker hatókörén kívül, az eredet- és allowlist-ellenőrzések megmaradtak. Activity query-paraméteres közös CSS-cache találata javítva. Tároló, eredmény, név és korábbi játékmentés nem törölt.
- **QA:** mindkét témában 11 különálló oldal + 17 belső állapot axe-szkennelése: nulla talált szabálysértés a végső körben. 298 Páros est próba sikeres; Activity, 28 portálregresszió és célzott/bank/képes logikai tesztek sikeresek. Teljes kétjátékos képes kör, témamegőrzés/reload, Web Audio tone-indítás, rezgési hívás emuláció, némított Szóbomba vizuál és robbanás ellenőrizve. Ez nem fizikai telefonos hanghallgatás/rezgés vagy teljes WCAG-tanúsítás.
- Állapot: implementált, helyben tesztelt; publikáció és éles visszaellenőrzés következik. Online szobaszerver továbbra külön feladat. Új futásidejű függőség vagy hozzáférésváltoztatás nincs.

#### V66 kiadás előtti végső ellenőrzés

- THEME-01 elfogadás: mindkét téma megmarad újratöltés és játékok közötti váltás után; az ellenőrzött szabályok, beállítások és aktív kártyák olvashatók. 11 önálló útvonal + 17 belső nézet + 6 aktív játékállapot × 2 téma: **68 axe-vizsgálat, nulla talált szabálysértés**. Aktív állapotban külön javítva a fő játékszó, számláló, időzítő és a piros/kék csapat pontszáma. Ez mintavételes automatizált ellenőrzés, nem minden lehetséges képernyő teljes WCAG-auditja.
- Reszponzivitás: 11 útvonal × 7 előírt szélesség × 2 téma = **154 sikeres túlcsordulás-ellenőrzés**. A kvíz korábbi hétméretes kérdés-/billentyűzet-/axe-tesztje szintén sikeres. 150 portál-böngészős állítás és mobilos teljes útvonalteszt sikeres.
- OFFLINE-01 elfogadás: a Páros est, Activity és Homlok külön, saját workerrel, önálló böngészőkörnyezetben online előtöltés után offline újratölthető; közös témakód és sötét színek elérhetők. A portál saját offline regressziója külön sikeres. Felhasználói tárolókulcsot vagy mentést nem töröltünk.
- PICTURE-01 elfogadás: mind a 8 portré egyedi és helyesen párosított válaszú; 1/2/3/4/8 játékos körszáma, mentésvalidálás, teljes kétfős játék és 400–400 pontos holtverseny sikeres. Szándékosan megszakított képletöltésnél az óra nem indul; az újrapróbálás után elindul a kérdés. Az eredeti bank továbbra 4186 tudáskérdés + 814 szavazókártya, a 8 képes feladvány külön csomag. A bank teljes tartalmi tényellenőrzése továbbra nyitott.
- FEEDBACK-01 elfogadás: valódi Web Audio oscillator-indítások, futó audio context és képernyőállapot ellenőrizve; a rezgési API hívása emulált. Kikapcsolt hanggal nincs új hangindítás, a vizuális jel megmarad. Fizikai iPhone/Android hang- és rezgéspróba nem történt.
- Fájlok: közös `tarsas/theme.{js,css}`, `signals.js`, érintett játékbelépők és workerek; kvíz `local-{app,logic}.mjs`, `bank*.mjs`, `pictures.mjs`, `images/`, `style.css`; portál `app.js` és `enhancements.js`; automatizált témás/képes/jelzéses tesztek és CI. Mérési korlát: új LCP/INP/CLS vagy valós készülékes teljesítménymérés nincs. Az új kvízképek összesen kb. 708 KiB helyi lemezméretűek; ez nem mért átviteli méret.

### V66 publikálás és tényleges éles visszaellenőrzés

- #119 normál squash merge: `60c678cfeb2eea0a75e26a98f40d1b5361dff80e`, implementációs commit: `e8605998f94fdc50bc2eef34250c8e0de42baee0`. Pages-futás `46288613501`: build és deployment sikeres. Admin bypass, hozzáférésváltoztatás vagy adatbázis-migráció nem történt. A célzott statikus regresszió sikeres; a teljes távoli monorepó-CI a beolvasztáskor még futott.
- **THEME-01, VISUAL-01, PICTURE-01, FEEDBACK-01, OFFLINE-01: Publikált / Élesben ellenőrzött** az itt megadott keretek között. Éles HTML és cache: v66. 390 px-es Chromium-emulációban megjegyzett témaváltás/reload, hat témaborító, nyolc kérdéses teljes kétszemélyes képes játék 400–400 pontos végeredménnyel, sikertelen képletöltésnél megálló indítás és sikeres újrapróbálás ellenőrizve. Szóbomba valódi Web Audio-indítások, emulált rezgési API-hívások, hangnémítás és vizuális BUMM ellenőrizve. Ez nem fizikai hanghallgatás/rezgéspróba.
- Az éles v66 service-worker települése után hálózat nélkül, a helyi képes játék első megnyitása sikeres; a portré ténylegesen betölt és a sötét téma megmarad. A korábbi mentésekhez nem nyúltunk. A helyi teljes repóalapteszt: **547 rendben, 0 hiba**; a kiadási build sikeres.
- URL: `https://jtdevzero.github.io/onismeret/tarsas/`; aréna: `https://jtdevzero.github.io/onismeret/tarsas/kozos-kviz/`; képes mód: `https://jtdevzero.github.io/onismeret/tarsas/kozos-kviz/helyi.html?mode=picture`.
- Következő feladatok: nagyobb, tartalmilag ellenőrzött képes pakli; megmaradt kérdésbank-tényellenőrzés; fizikai iPhone/Android hang-, rezgés- és képernyőolvasópróba; valós LCP/INP/CLS-mérés. Az online szobaszerver telepítése külön, hozzáféréshez kötött blokkoló; az online többtelefonos mód éles működését továbbra nem állítjuk.

- Távoli célzott kiadási QA: `46288614355` **verify és live-check sikeres**; az új témás és jelzéses böngészőteszt is része a futásnak. Teljes távoli monorepó-CI ettől külön, a jelentés készítésekor még folyamatban.
- Külön éles kontrasztpróba a felhasználói képeken hibás két nézetre: Beállítások és Impostor-szabályok × világos/esti mód, 390 px, kirajzolás után axe: nulla talált szabálysértés, nulla JavaScript-hiba. Az azonnali témaváltás után, kirajzolás előtt vett első minta még az előző háttérszínt látta; két animation frame megvárása után az ellenőrzés stabilan sikeres. Képernyőképek a munkakörnyezetben: `/tmp/live-v66-settings-{light,dark}.png`, `/tmp/live-v66-help-{light,dark}.png`, `/tmp/live-v66-arena-{light,dark}.png`.

### V67 — szavazógombok, körlezárás és tipográfia javítása

- **ANSWER-01 / P0 — Implementált, tesztelt:** a felhasználói képen a 25 mp után lezárt szavazás letiltott gombjai még kattinthatónak látszottak. A helyi szavazás most időkorlát nélkül vár, csak választás/passz zárja le, és a választ egyszer rögzíti. Az aktív, régebbi határidős szavazás mentésből is válaszolható; a már lezárt régi kör nem nyílik újra, a következő kör időkorlát nélküli. A tudás- és képes kvíz 25 mp-es ideje, lejárt válasz tiltása és pontozása megmarad.
- **ANSWER-02 / P1 — Implementált, tesztelt:** válaszoknál csak A–D jelölés, alakikonok nélkül, az online kliensben is. Helyi körzáráskor a színes gombok eltűnnek, eredményszöveg és következő játékos jelenik meg; tudáskvíznél külön, nem kattintható válaszlista. A szavazati összesítés továbbra csak a kör utolsó játékosa után látható. A kérdésszöveg nincs megismételve a köztes összesítésben.
- **ANSWER-03 / P1 — Implementált, tesztelt:** aktív parti közben nincs Új játék / Másik kvízmód vezérlő, csak Kilépés · játék mentése. Visszatéréskor a meglévő parti folytatódik. Új játék csak finished állapotban látható és a kezelőfüggvény is csak ott engedi; korábbi játékmentés nincs törölve. Kilépés nem állítja meg a tudáskvíz aktív kérdésének határidejét.
- **TYPE-01 / P1 — Implementált, tesztelt:** natív rendszerbetű (iOS-on Apple rendszerfont, Windows-on Segoe UI), kisebb és mérsékelten vastag kérdés, balra rendezett olvasási irány, kevesebb negatív betűköz; könnyebb válasz- és eredményszöveg, levegősebb vezérlők. Külső fontkérés és új függőség nincs.
- **QA:** mind a négy válasz érintéssel, 90 mp utáni szavazás, reload, kilépés/folytatás, mindkét témában teljes 8 kör, új játék kizárólag a végén, tudáskvízlejárat sikeres. 28 külön aktív/lezárt szavazóképernyő (7 méret × 2 téma × 2 állapot) axe és túlcsordulás sikeres. Meglévő hétméretes aréna-, helyi teljes kvíz/holtverseny/mentés/offline-, bank/szavazás- és képes/jelzéses regresszió sikeres. 68 közös témavizsgálat nulla talált hibával; célzott logikai/backend/mentés/bank tesztek és portál/Activity tesztek sikeresek. Fizikai iPhone/Android próba nem történt; a tap tesztek Chromium érintésemulációk.
- **Fájlok és kiadás:** `kozos-kviz/local-{app,logic}.mjs`, `local.test.mjs`, `style.css`, `app.js`, három kvízbelépő, `answer-flow-browser.cjs`, `design-browser.cjs`, Pages QA, portál/helyreállító belépő és v67 shell. A változott kvízkód és CSS külön v67 URL-t kap, hogy a korábbi cache ne keverje a régi pontozási/időzítési modult az új felülettel. A változatlan közös v66 témás assetek is megmaradnak az offline shellben a külön játékokhoz.
- Állapot: implementált és helyben tesztelt, publikálás és éles visszaellenőrzés következik. Az 5000 elemű bank és 8 képes kérdés változatlan; a szobaszerverhez nem nyúltunk. Új teljesítménymérés nincs.

#### V67 éles kiadás és további kontrasztjavítás

- #121 normál squash merge: `94af3df6e142ebe6089380e5402babfc4169ae3b`, implementáció: `a8e66764ec4421891dcfc3114afd6794c5fc82d0`. Pages-futás `46290061459`: sikeres build/deploy; az éles helyi kvíz ténylegesen `local-app.mjs?v=67`, a portál/cache v67.
- **ANSWER-01–03, TYPE-01: Publikált / Élesben ellenőrzött** 390 px-es Chromium érintésemulációval, világos és esti módban: négy külön válasz tap művelettel, 90 mp várakozás + reload utáni nyitott szavazás, teljes nyolckörös szavazás, eredményre váltás, kilépés/mentett folytatás, új játék csak végeredménynél, valamint tudáskvíz időtúllépése sikeres. Fizikai Safari/iPhone teszt továbbra nem történt.
- **PAIR-CONTRAST-01 / P1 — Implementált és tesztelt:** a korábbi teljes távoli CI (`46288614324`) a Páros est dinamikus setup/beállítás oldalak `.back` linkjén 1,38-as kontrasztot jelzett. A korábbi kiadási QA sikere nem jelentette a teljes monorepó-CI sikerét. A visszalink most a világos/esti téma szövegtokenjét használja; Páros est cache és assetverzió v28. 60 helyi akadálymentességi ellenőrzés (15 állapot × 2 méret × 2 téma) sikeres. A teszt már a tényleges CSP mellett, azonos eredetű axe-betöltéssel fut; nincs CSP-bypass, a kirajzolást megvárja. Publikálás és külön éles visszalink-ellenőrzés következik.
- Érintett follow-up fájlok: `paros/premium.css`, `index.html`, `sw.js`, `tests/a11y.cjs` és ez a napló. Új függőség, titok, migráció vagy hozzáférésváltoztatás nincs.

### V68 — egy képernyős helyi kvíz és tényleges témaválasztás

- **SCREEN-01 / P1 — Implementált és tesztelt:** a helyi kvíz ready/question/reveal állapotai a tényleges látható viewport magasságához igazodnak (`visualViewport` + resize). A nagy fejléc, felső navigáció, lábléc, ismétlődő válaszlista, segédszöveg, haladási csík és alsó kilépési sáv eltűnt játék közben. Felül egy rövid kör/játékos sor, pont és 44 px-es Kilépés marad, alatta kérdés, idő/válaszok vagy köreredmény és továbblépés. A beállítások, bank és a teljes végeredmény normál dokumentumként használható.
- **SCREEN-02 / P1 — Implementált és tesztelt:** kompakt `play-screen.css`, látható viewporthoz kötött méretek, fekvő módban kéthasábos kérdés/válasz elrendezés. Hosszabb kérdésnél/válasznál a font a ténylegesen rendelkezésre álló helyhez igazodik (legalább 14 CSS px), a képes mód képe torzításmentesen zsugorodik. Nincs `overflow:hidden` módszerrel levágott tartalom; a szöveget és a vezérlőket külön mérő teszt ellenőrzi. Extrém nagyítás vagy a tesztelt tartományon kívüli viewport görgethet a tartalom hozzáférhetőségének megőrzésére; fizikai Safari/böngészősáv-próba nem történt.
- **TOPIC-01 / P0 — Implementált és tesztelt:** a korábbi egyetlen mentés feltétel nélküli visszatöltése elfedte a Filmek/Zene/képes/szavazós link kiválasztását. `local-sessions.mjs`: validált témánkénti és módonkénti mentési helyek, az eredeti `tarsas.quiz.local.v1` kulcs megtartásával az utolsó parti aliasaként. Másik téma megnyitása annak beállítását vagy saját mentését mutatja; puszta megnyitás nem írja felül a korábbi partit. Új téma indításakor a korábbi állapot előbb a saját témakulcsába kerül. Az adott témán belül továbbra is csak befejezéskor indítható új parti. A kiválasztott mód/kategória a játék URL-jébe is bekerül, ezért reload után helyesen folytatódik.
- **TOPIC-02 / P0 — Tesztelt adatmegőrzés:** régi version:1 és a korábbi version:2 állapotok olvashatók; hiányzó témameta esetén a tényleges kérdések alapján történik a kategória/mód felismerése. Másik mód nem kapja meg a tudáskvíz állapotát. Témaváltás, visszatérés, több parti párhuzamos megőrzése és egy parti befejezése/nullázása nem törli a másik témát. Az utolsó alias élvez elsőbbséget az ugyanahhoz a témához tartozó régebbi mentéssel szemben.
- **QA:** 144 méret/téma/mód/állapot kombináció: 320×480, 375×580, 390×600, 430×700, 768×900, 1024×768, 1440×900, 844×390 × világos/esti × tudás/szavazás/kép × átadó/kérdés/felfedés. A hosszú kérdés/válasz mintákon nincs oldal- vagy panelgörgetés, tartalomvágás, vízszintes túlcsordulás; minden vizsgált vezérlő látható és legalább 44 px. A témakártyák UI-próbája külön témát indít és a Filmek → Zene → Filmek váltás visszaadja a filmes mentést. A képes és 18+ mód saját beállítást nyit. Új logikai mentés-regresszió és a meglévő kvíz/pontozási/lejárati/dupla válasz/18+ tesztek sikeresek.
- Érintett fájlok: helyi app és HTML; új `local-sessions.mjs`, `local-sessions.test.mjs`, `play-screen.css`, `screen-topics-browser.cjs`; két meglévő böngészős teszt és a képes hibateszt izolált tárolótakarítása; v68 portál/helyreállító/kvíz cache és a két kiadási workflow. Eredeti 5000 elemű bank és nyolc portré változatlan. Backendhez, hozzáféréshez és függőségekhez nem nyúltunk. Új teljesítménymérés nincs.
- Állapot: implementált és helyben tesztelt; publikálás és éles visszaellenőrzés következik.

#### V68 publikálás és tényleges éles visszaellenőrzés

- #123 normál squash merge: `aba9e9ebd2eec255ec3c9bb9cc22dd7bf9b4e43e`, implementáció: `658be1bc99b75ddc97fccb4968a8ab5657533748`. Pages-futás `46291541696`: sikeres build és deploy. Éles helyi HTML, kompakt CSS, sessionmodul és cache v68. Nincs admin bypass, jogosultságváltozás vagy adatbázis-migráció.
- **SCREEN-01/02, TOPIC-01/02: Publikált / Élesben ellenőrzött** a következő keretek között: az összes témakártya a saját kategóriáját/módját nyitja; Filmek → Zene → Filmek visszaállítja a külön filmes mentést; a képes és 18+ mód saját beállítást mutat. 54 külön éles kombináció (320×480, 390×600, 844×390 × két téma × három mód × három játékállapot), minden vizsgált vezérlő képernyőn belül, legalább 44 px; nincs oldal/panelgörgetés, vízszintes túlcsordulás, tartalomvágás vagy JS-hiba. Ez Chromium érintésemuláció, nem fizikai Safari/iPhone próba.
- Éles v68 service-worker tényleges telepítése után internet nélkül filmes, majd zenés parti indult. Az új sessionmodul/CSS elérhető a cache-ből, a témák mentése elkülönül, a mobilnézet nem görget. JavaScript-hiba nincs. Régi mentéskulcs és játékadat nincs törölve.
- Célzott statikus távoli regresszió sikeres. A teljes távoli monorepó-CI és a hosszabb kiadási QA a jelen bejegyzés készítésekor még fut; nem tekintjük őket befejezettnek. Helyi 144 kombinációs próba, 68 témavizsgálat, 150 portál-böngészős állítás, meglévő teljes kvíz/szavazás/képes/pontozás/offline regresszió és build sikeres.
- URL: `https://jtdevzero.github.io/onismeret/tarsas/kozos-kviz/`. A korábban megnyitott lapot újra kell tölteni az új felület betöltéséhez; a frissítés nem töröl mentést. Képernyőképek a munkakörnyezetben: `/tmp/v68-live-screen-light.png`, `/tmp/v68-live-screen-dark.png`.
- Korábbi follow-up lezárása: **PAIR-CONTRAST-01: Publikált / Élesben ellenőrzött.** #122 merge `6465ee337440e6e0871e3013edd81dfd1533d6ca`, Pages `46290515335` sikeres. A Páros est v28 beállítások/truth/jackpot visszalinkjének tényleges éles színe mindkét témában a megfelelő közös token volt; előtte 60 helyi kontrasztvizsgálat sikeres. A teljes repó összes lehetséges állapotára ebből nem következtetünk.

### V69 — élénk válaszok, valódi nappali/esti kontraszt és külön Folytatás

- **ENTRY-01 / P0 — Implementált és tesztelt:** új belépéskor a helyi kvíz beállítása látszik, soha nem indul el automatikusan a mentett kérdés. A témakártya saját kategóriát/módot választ, az adott mentés külön „Mentett játék folytatása” kártyán érhető el. Az aktív parti URL-je `resume=1` jelölést kap, ezért annak reloadja folytatást jelent. Generikus és témás navigáció, reload, külön folytatás és BFCache-visszatérés kezelése elkülönül. Az adott témában folyamatban lévő játékot a beállításból sem lehet újjal felülírni; másik téma továbbra külön mentést használ.
- **ENTRY-02 / P1 — Friss belépési út:** az aréna fő és témás helyijáték-linkjei `v=69` URL-paramétert kapnak, a helyi Kilépés is a friss arénacímre mutat. Ez új dokumentumnavigációt ad a régi BFCache-lap helyett. A már megnyitott, korábbi JavaScriptet futtató lap nem módosul visszamenőleg; a friss belépési cím betöltése szükséges. Cache/állapot-törlés és futó parti automatikus újratöltése nincs. A korábbi képernyőképen látható régi fejléc/segédszöveg a korábbi felület része volt, nem bizonyította a v68 aktuális fájljainak betöltését azon a készüléken.
- **COLOUR-01 / P1 — Implementált és tesztelt:** külön kvíz-témaréteg: nappal fehér felület/tintakék szöveg (`#ffffff` / `#172340`), este mély indigó (`#160c30`, panel `#29164a`) és fehér szöveg. A világos téma `color-scheme: only light` beállítást kér a böngésző automatikus sötétítése helyett; ez nem írhatja felül a készülék minden akadálymentességi vagy külső színezési beállítását. A közös társasjáték-témák változatlanok, az aréna/helyi/bank saját témaréteget kap.
- **COLOUR-02 / P1 — Implementált és tesztelt:** telített piros `#e51b48`, kék `#1954ed`, sárga `#ffda24`, élénk zöld `#21df80`; az első két gombon fehér, a második kettőn tintakék szöveg. Számított kontrasztok rendre 4,58:1 / 5,95:1 / 11,33:1 / 8,83:1. Ezek a CSS-színekből számított arányok, nem fizikai képernyőmérések. A–D jelölés megmarad, nincs mellé alakikon. Játék közben 44 px-es témakapcsoló is elérhető a kompakt fejlécben, a kérdés és pontállás változtatása nélkül.
- **QA:** új `entry-theme-browser.cjs` igazolja a külön Folytatás műveletet, a generikus/témás/módlinkek nem automatikus visszaállítását, URL-es reloadot, az eltérő nappali/esti computed háttérszíneket, a négy tényleges gombszínt és a játék közbeni kapcsolót. A korábbi 144 kompakt képernyőpróba, teljes kvíz/szavazás/mentett offline folytatás, hétméretes aréna és logikai mentés/backend tesztek sikeresek. Fizikai iPhone/Safari ellenőrzés nem történt; az új kód egy már megnyitott régi lapba nem injektálódik automatikusan.
- Fájlok: `local-app.mjs`, három belépő, `app.js`, új `quiz-theme.css` és `entry-theme-browser.cjs`, frissített böngészős tesztek, versionált v69 modulok/cache/portál és kiadási workflow. Bank és backend változatlan, nincs új függőség vagy jogosultságváltoztatás. Új LCP/INP/CLS-mérés nincs. Állapot: implementált, helyben tesztelt; publikálás és éles visszaellenőrzés következik.

#### V69 éles publikálás és tényleges belépési/színellenőrzés

- #126 normál squash merge: `4cddd295b8283ca332b6eb3a16fc0f7263a14154`. Implementációs commitok: `0044a84e1e646ddc081051eae6f51d2d9f55d678`, minden kvíznavigáció verziózása `5424d17394ae9f5c147c999e01342257470c0304`; közben érkezett Páros est main-fejlesztés konfliktusmentes beemelése `833b3223ee7f0bbd5064e0364f0722a342b174c7`. A másik fejlesztést nem írtuk felül. A korábbi statikus CI-verzióhiba az új mainben javított verzióellenőrzéssel megszűnt; a végső célzott statikus regresszió sikeres.
- Pages `46292849987`: build/deploy sikeres. **ENTRY-01/02 és COLOUR-01/02: Publikált / Élesben ellenőrzött.** Friss belépési cím: `https://jtdevzero.github.io/onismeret/tarsas/kozos-kviz/?v=69`.
- Éles 390×600 Chromium érintésemulációban a generic/topic/mode linkek meglévő mentés mellett sem nyitnak kérdést automatikusan. Külön Folytatás visszaadja ugyanazt a filmes kérdést; aktív játék reloadja megőrzi. Másik kategória saját beállítást, képes és szavazós mód saját módválasztást kap. Azonos témában folyamatban lévő parti újjal nem írható felül. JavaScript-hiba nincs.
- Az éles computed színek: nappali body `rgb(241,245,255)`, panel `rgb(255,255,255)`; esti body `rgb(22,12,48)`, panel `rgb(41,22,74)`. A négy válaszgomb a ténylegesen betöltött oldalon a dokumentált telített piros/kék/sárga/zöld. A játék közbeni témakapcsoló megváltoztatja a felületet, a kérdést és a pontállást nem. Képernyőképek: `/tmp/v69-entry-light.png`, `/tmp/v69-entry-dark.png`; ezek éles oldalon, nem mockupból készültek.
- A tényleges éles v69 service-worker cache telepítése után offline új Filmek-játék, témaváltás és kilépés sikeres. Az újbóli belépés a választót mutatja, külön Folytatás visszaadja a mentett kérdést; egy képernyős nézet megmarad. Nincs cache-/mentéstörlés vagy automatikus futóparti-újratöltés.
- Helyi teljes célzott QA sikeres: 144 kompakt képernyőállapot, 68 témás axe-vizsgálat, 150 portál-böngészős állítás, korábbi teljes kvíz/szavazás/képes/offline/mentés/pontozás tesztek, logikai/backend regresszió, portál/Activity és build. A hosszabb távoli kiadási QA `46292850332` a bejegyzéskor még várakozott; teljes távoli CI-sikert nem állítunk. Fizikai iPhone/Safari és WebKit-motoros próba nem történt, új teljesítménymérés nincs.

### V70 — kérdésmásolatok tisztítása, sarokbetűk és PLAYIT-szinkron audit

- **COPY-01 / P1 — Implementált és tesztelt:** a felhasználó által kijelölt „Melyik állítás illik ehhez a villámkvízhez: …” sablon 75 rekordban felesleges keret volt. A megjelenítési adapter ebből az önálló kérdést mutatja, a hozzá tartozó négy „A válasz:” előtagot elhagyja. További 75 „Furcsa, de igaz!” bevezető is eltűnik. Összesen 150 kérdésszöveg és 75×4 válasz rövidül. A nyers generált kérdésbank nem módosult; az ID-k, helyes indexek, kategóriák és mentett sorrendek megmaradtak. Az idézetet valóban kérdező egyéb feladványokhoz és szavazásokhoz nem nyúlunk.
- **COPY-02 / P0 — Tesztelt tartalmi számlálás:** a tisztítás 80 szövegismétlést tett láthatóvá. Az eredeti bank továbbra 5000 forrásrekord: 4186 tudáskvízrekord és 814 szavazókártya. A tudáskvízben 4106 különböző normalizált kérdésszöveg van az ismert körítés eltávolítása után; ez nem teljes szemantikai deduplikáció vagy tényellenőrzés. A felismert ismétléseknél a helyes válaszok nem mondtak ellent egymásnak. Új partiban azonos tisztított kérdés nem kerül kétszer a sorrendbe; a nyolc külön portré saját képpel továbbra külön kérdés. A böngésző is egyszer mutatja az azonos szöveget, a forrásrekordszámot külön jelzi. Régi duplikált ID-s mentés továbbra folytatható, nincs tartós adat törölve.
- **BADGE-01 / P1 — Implementált és tesztelt:** fehér A–D betűk az opciók rögzített bal felső sarkában, kis sötét hátlappal a sárga/zöld mezőn is megfelelő kontraszthoz. A jelölés nem folyik együtt a válaszszöveggel. Fölösleges automatikus szótöredezés helyett kézi/megengedett törések; az egy képernyős elrendezés megmarad. Külön teszt a konkrét Szaturnusz-kérdést régi forrás-ID-val tölti be, ellenőrzi a rövid szöveget, a sarokpozíciót/fehér betűket mindkét témában, majd a helyes válasz +100 pontját és az eredeti mentés-ID-t.
- **PLAYIT-AUDIT-01 / P3 — Ellenőrzött forrás, nem új backendtelepítés:** a felhasználó filmes szavazója a Sites „MaEste — Találjatok filmet ma estére” alkalmazásának v34 forrásában ellenőrizve (`550e5a06543356203286a6e6b4c5e891224bc183`; éles cím `https://maeste-filmrandi.turcsi.chatgpt.site`). `public/app.js`: `pollRoom()` a `/api/rooms/:code` állapotot kéri le, `setInterval(pollRoom,4000)`; a szavazat POST `/api/rooms/:code/vote`, tagi tokennel és körverzióval. `server/worker.mjs`: szerveroldali szoba/tag/szavazat állapot, tokenhash-ellenőrzés és `env.DB` SQL-hívások. `scripts/build.mjs`: Worker és `DB` D1-kötés konfigurációja. Tehát nem kellett a felhasználónak saját Cloudflare-fiókot beállítania: a Sites kezeli a futtató hátteret, technikailag itt is Worker + D1 építőelemekkel.
- A filmes 4 mp-es HTTP-polling közös választásnál megfelelő minta, időzített kvízhez gyorsabb állapotfrissítés, szerveroldali határidő, egyszeri válasz és pontozás szükséges. A kvízhez is használható kezelt backend saját Cloudflare-fiók nélkül; a GitHub Pages önmagában statikus tárhely marad. A korábbi kvíz-Site tulajdonosi hozzáférése nem egyenlő barátok számára elérhető API-val: a cél API hozzáférése/CORS-a és jogosultságai külön rendezendők, meglévő alkalmazás hozzáférési szintjét nem változtattuk. A PLAYIT forrását csak olvastuk; filmes adat, kód vagy titok nem került a fő repóba, a filmes alkalmazást nem módosítottuk. A Sites forrásverzió-szintű architektúra igazolt, fizikai többtelefonos futás nem volt újratesztelve.
- **QA:** új normalizálási/egyediség/mentés/pontozás tesztek, bank forrás- és feldolgozott alakjának külön ellenőrzése; a böngésző 4106 külön kérdésszöveget és 4186 forrásrekordot külön jelzi. 144 kompakt képernyőállapot, hétméretes aréna, teljes helyi kvíz/holtverseny/mentés/offline, teljes szavazás és képes játék, 68 témás axe és 150 portál-böngészős ellenőrzés sikeres. A futás elején megszakadt előnézeti szerver újraindítása után ismételve. Fizikai iPhone/Safari, új LCP/INP/CLS és új élő szobaszerver-deployment nincs.
- Fájlok: új `question-copy.mjs`, `question-copy.test.mjs`, `copy-badges-browser.cjs`; bankadapter/böngésző és tesztjeik, helyi sorsolás, `quiz-theme.css`, verziózott belépők, v70 cache és workflow-k. Nincs új függőség, migráció, hozzáférésváltoztatás. Állapot: implementált és helyben tesztelt; publikálás és éles visszaellenőrzés következik.

#### V70 éles publikálás és visszaellenőrzés

- #129 normál squash merge: `0eea35644c81edc02898189e5b628bd997ecb504`, implementációs commit `5874925abec1141aa9aa672e1bb37d4927bd2eed`. Pages `46322410939`: sikeres build/deploy. A célzott statikus GitHub-regresszió sikeres; nincs admin bypass, hozzáférésváltoztatás vagy adatbázis-migráció.
- **COPY-01/02 és BADGE-01: Publikált / Élesben ellenőrzött.** Az éles v70 oldalon a konkrét, régi mentés-ID-val betöltött kérdés: „Melyik bolygó átlagos sűrűsége kisebb a vízénél?” A válaszok előtt nincs „A válasz:” előtag. Mindkét témában a fehér A–D a gomb bal felső sarkában marad; nincs görgetés. Szaturnusz választása +100 pont, a tárolt kérdés-ID nem változik. Ez 390×600 Chromium érintésemuláció, nem fizikai iPhone/Safari próba.
- Éles bankböngésző: 4106 különböző tisztított tudáskérdésszöveg / 4186 eredeti kvízrekord külön jelölve; a Szaturnusz-kérdés egy találat, fölösleges bevezető és válaszelőtag nélkül. A teljes nyers bank 5000 rekordja és az eredeti 814 szavazókártya megmarad, a nyolc képes kérdés külön csomag.
- A tényleges éles v70 service-worker cache telepítése után az új tisztítóadapter internet nélkül is betölt: régi kérdés-ID tisztított szöveggel, helyes válasznál +100 pont, JavaScript-hiba nélkül. Az offline próba sikeres. Képernyőképek: `/tmp/v70-clean-light.png`, `/tmp/v70-clean-dark.png`, éles alkalmazásból, nem mockupból.
- Friss belépési cím: `https://jtdevzero.github.io/onismeret/tarsas/kozos-kviz/?v=70`; bank: `https://jtdevzero.github.io/onismeret/tarsas/kozos-kviz/kerdesek.html?v=70`. A már futó régi lap kódja nem változik visszamenőleg, az új címet be kell tölteni. Mentés- vagy cache-törlést nem kérünk.
- A hosszabb távoli kiadási QA (`46322411275`) a bejegyzés készítésekor még fut; teljes távoli CI-sikert nem állítunk. Az ellenőrzött Playit-architektúra dokumentált, de ez a kiadás nem változtatja meg a filmes alkalmazást, és nem telepít új többtelefonos kvíz API-t.

## 2026-11-30 — v71: a meglévő többtelefonos backend egységesítése

| ID | Prioritás | Elfogadás | Állapot | Fájlok / bizonyíték | Publikálás |
| --- | --- | --- | --- | --- | --- |
| ROOM-BANK-01 | P0/P3 | Teljes bankos kategória/nehézség, stabil ID, régi numerikus szobák és 368 csomag megőrzése | Implementált, helyben tesztelt | `room-bank.mjs`, `worker.js`, `managed/catalog.mjs`, `managed/legacy-packs.json`, `managed.test.mjs` | Privát Sites-kiadás előkészítve; nyilvános bekötés külön kapu |
| ROOM-AUTH-02 | P0 | Szerverpontozás, egyszeri/időben beküldött válasz, host-only körváltás, késleltetett kör elutasítása, IP-hash alapú D1 rate limit | Implementált, helyben tesztelt | `worker.js`, `0002_api_limits.sql`, `schema-deploy.sql`; régi és új szobák tesztjei | Éles ellenőrzés szükséges |
| ROOM-POLL-03 | P2/P3 | Önkéntes 18+ belépés mindenkinél, időkorlát nélküli névtelen szavazás, passz és összesítés, pontverseny nélkül | Implementált, helyben tesztelt | `app.js`, `worker.js`, `managed.test.mjs`, `managed-browser.mjs` | Privát kiadás következik |
| ROOM-SCREEN-04 | P1 | Egy képernyős online kérdés/válasz, működő gombok, sarok A–D, elérhető ranglista és kilépés | Implementált, Chromium-emulációban tesztelt | `room-screen.css`, `app.js`; 8 viewport × 2 téma, host/vendég, válasz/felfedés/következő/újratöltés | v71 Pages és privát Sites kiadás következik |
| ROOM-SITES-05 | P3/P5 | Ugyanazon Site/DB, változatlan régi migrációk, új additív limiter-tábla, reprodukálható csomag és forrásproveniencia | Implementált, csomagteszt sikeres | `managed/stage.mjs`, `bundle.mjs`, `bundle-check.mjs`, `managed/README.md` | Privát telepítés és éles API-próba szükséges |
| ROOM-PUBLIC-06 | P3 | A barátok telefonjáról is elérhető API + Pages `quiz-api-origin` | Blokkolt | A meglévő Sites v7 közönsége `custom`, egyedül a tulajdonos engedélyezett. A hozzáférési szint változtatása külön felhasználói döntés. | Nyilvános online működést nem állítunk |

- Az eredeti kérdéssorrend mind az 5000 rekordnál egyezett a fő repó forrásbankjával. A 368 régi összeállítás valódi meglévő csomag, nem 368 különálló kérdésbank. A normalizált bank 4186 tudáskvíz-rekordból 4106 külön kérdésszöveget tartalmaz; 814 szavazókártya és további 8 képes kérdés áll rendelkezésre.
- Helyi API-mátrix: közös képernyő / mindenki telefonon × 2/5/8 külön játékostoken × 8 kör. Pontozás, dupla válasz, felfedés előtti megoldásvédelem, nem házigazdai körváltás, késői csatlakozás, lejárt és korábbi körre küldött válasz, host visszatérés és közös ranglista tesztelve. Ezek emulált kliensek, nem fizikai telefonok.
- A valódi böngészős teszt megtalálta a mobilon megjelenő ranglista-oldalsáv és a flexmagasság hibáját. A javítás után 320/375/390/430/768/1024/1440 px és 844×390 fekvő nézet, világos/sötét téma: nincs oldaltúlcsordulás, minden válasz legalább 44 px és képernyőn belül van. Két külön böngészőkörnyezetben belépés, válasz, felfedés, körváltás, frissítés utáni visszatérés és passz sikeres. Kép: `/tmp/v71-online-quiz.png`.
- A csomagolt, 4 348 187 byte-os Worker külön SQLite-ellenőrzésen is teljes nyolckörös játékot teljesített; DB, katalógus, jogosultság, duplikációvédelem és képfájl MIME is sikeres. Ez fájlméret, nem hálózati tömörített méret vagy Web Vitals-mérés.
- Nincs új függőség, adattörlés, második alkalmazás vagy hozzáférésbővítés. A korábbi működő helyi játék és mentéskulcsok megmaradnak. A telefonok lekérdezéses szinkronja szervert igényel; saját Cloudflare-fiók nélkül a meglévő Sites adhatja a futtatást/tárolást.
- A privát Sites üzemeltetési és biztonsági kiadási lépései: `tarsas/kozos-kviz/managed/README.md`. Fizikai iPhone/Safari, tényleges baráti többtelefonos hálózati próba és mezőben mért INP/LCP továbbra sincs igazolva.
- Kiadás előtti eredmények: `npm run build` sikeres; `npm test`: **547 rendben, 0 hiba**; `npm run test:tarsas` sikeres; hét kvíztesztfájl sikeres (a szervercsomagokban 26 konkrét teszteset). A helyi egyképernyős regresszió 144 nézete, hét szélességű axe/design auditja és téma/belépő/mentés tesztje is sikeres. Online Chromium: további 16 téma/viewport kombináció, valamint a képes kérdés és szavazás kérdés/eredmény 320×480, 390×650 és 844×390 nézete sikeres. A szavazás eredményrácsa külön kompakt elrendezést kapott. Ezek nem fizikai készülékteszt-eredmények.

### Privát éles visszaellenőrzés — Sites v8

- **ROOM-BANK-01 / ROOM-AUTH-02 / ROOM-POLL-03: privátan publikált, éles API-n ellenőrzött.** A meglévő Site v8 telepítése sikeres (`appgdep_e89b963496e48191ab7a265cfcc89c92`), a forráscommit `b72bff64af1037c186b549ed9aefcad3654dd73a`. Kanonikus GitHub-forrás: `36127cc859f747efb37f16ef10d8170344815475`; PR: https://github.com/jtdevzero/onismeret/pull/131.
- Éles cím: https://tarsasest-kozos-kviz.turcsi.chatgpt.site/ . A közönség változatlanul tulajdonosi/privát; ez nem bizonyítja, hogy egy barát telefonjáról is elérhető. Szolgáltatási hozzáféréssel, kizárólag QA-szobákban teszteltünk; titok nem került a Pages-kliensbe, forrásba vagy dokumentumba.
- `/api/health`: DB kész; `/api/catalog`: 4106 külön tudáskérdés, 814 szavazókártya, 8 képes kérdés, 368 régi összeállítás. Mindkét online módban 2/5/8 külön játékostokennel teljes nyolckörös játék, azonos közös ranglista, időalapú szerverpontozás, felfedés előtt rejtett helyes válasz, ismételt beküldés és jogosulatlan hostművelet védelme, visszacsatlakozás: **sikeres**.
- További éles próbák: nyolc egyidejű beküldés ugyanazzal a játékostokennel csak egy választ tárol; késői belépés, hiányzó/korábbi kör, késleltetett felfedés elutasítása; ténylegesen kivárt 25 másodperces határidő után a szerver 409-cel elutasítja a választ. Host-tokenes visszatérés sikeres. A 18+ szoba külön részvételi megerősítést kér, nincs időlimit, a passz névtelenül összegezve jelenik meg, pontszám nulla.
- Az éles Worker mérete 4 348 886 byte, 32 beágyazott statikus állománnyal. A sikeres szolgáltatási archívum megőrzi a `dist/server/index.js` útvonalat; a gyökérre lapított `server/index.js` útvonalat a szolgáltatás elutasította, telepítés ekkor még nem történt. A helyes csomagolást a `managed/package.mjs` rögzíti és a kiadási leírás tartalmazza.
- **ROOM-SCREEN-04** helyi Chromium-emulációban tesztelt és a privát Sites-csomag része; privát éles böngészős/iPhone/Safari vizsgálatot nem állítunk. **ROOM-PUBLIC-06 blokkolt:** a közönség bővítése külön felhasználói döntés. A nyilvános Pages `quiz-api-origin` továbbra sincs privát API-ra kapcsolva.
- A #131 teljes távoli CI-je e bejegyzéskor még fut; a célzott party-regresszió sikeres. A v71 Pages-publikálás és annak cache/útvonal-visszaellenőrzése még nincs késznek jelölve.

### v71 Pages-kiadás és éles mobilpróba

- A #131 PR beolvadt a mainbe: `5ad1f97f5f170a25368c6bc78d6af7eb84391c5e`. A GitHub Pages telepítés **sikeres**: https://github.com/jtdevzero/onismeret/actions/runs/46421651688 .
- **ROOM-SCREEN-04: Publikált / Élesben célzottan ellenőrzött.** Az éles belépő `app.js?v=71` és `room-screen.css?v=71` hivatkozásokat szolgál ki. A service worker ténylegesen `tarsas-v71`, a kompakt online stílus a cache-csomag része.
- Éles mobilos Chromium-emuláció, 390×600: friss verziózott belépés; Filmek/Zene külön témaválasztása nem nyitja automatikusan a korábbi játékot; külön, kifejezett folytatás és újratöltés működik; világos/sötét felületek elkülönülnek; élénk válaszszínek és játék közbeni témaváltás sikeres.
- A felhasználói képen szereplő sűrűséges kérdés éles, régi ID-val betöltött változata tiszta szövegű; nincs „A válasz:” előtag; fehér sarok A–D mindkét témában; nincs görgetés; helyes válasz +100 pont és ugyanaz a mentett kérdés-ID. Ezek a valódi Pages URL-ről futó emulált böngészőpróbák hibamentesek voltak.
- Éles belépő: https://jtdevzero.github.io/onismeret/tarsas/kozos-kviz/?v=71 . A helyi játék szobaszerver nélkül játszható. A privát többtelefonos backend v8 külön, éles API-n igazolt; a nyilvános Pages-meta nincs privát API-ra kapcsolva.
- A teljes távoli QA (`46421654357`) és általános CI e bejegyzéskor még fut; teljes távoli zöld állapotot nem állítunk. Nyitott kapu: **ROOM-PUBLIC-06**, a meglévő kvíz-Site közönségének bővítése külön jóváhagyással, majd publikus telefonos bekötés és visszaellenőrzés. Fizikai iPhone/Safari és Web Vitals-mérés nincs igazolva.

## 2026-11-30 — a nyilvános szobaszerver bekötése

- Jóváhagyás: a felhasználó az előző ciklus konkrét megnyitási/bekötési kérdésére „Igen mehet a bekotes” választ adott. Kizárólag a meglévő kvíz-Site közönsége lett `public`; más alkalmazás hozzáférése nem változott. Nincs új Site, új adatbázis vagy adattörlés.
- **ROOM-PUBLIC-06: Implementált, publikálás előtti ellenőrzés alatt.** A nyilvános `/api/health` platformtoken és bejelentkezés nélkül 200/DB ready. A GitHub Pages originre az OPTIONS 204, az Authorization/Content-Type/X-Host-Token fejlécek engedélyezettek; a szűk eredetengedélyezés megmaradt. A Pages HTML a tényleges Site-originre mutat, a lábléc nem kér már külön szobaszerver-telepítést.
- Fájlok: `tarsas/kozos-kviz/index.html`, `managed-browser.mjs`, `tarsas/tests/launchpad.test.cjs`, a két backend-README és ez a nyilvántartás. A tesztkiszolgáló saját originre állítja a metaértéket, így a CI lokális regressziója eldobható SQLite-on fut; éles próba külön, kifejezett `TARSAS_BASE` értékkel kérhető.
- A böngészőteszt kiegészült a kivetítős host és telefonos vendég folyamatával; a felfedés előtt megvárja a válasz tényleges szerveres visszaigazolását. A nyilvános Site-on, két elkülönített, bejelentkezés nélküli Chromium-környezetben a telefonos játék, szavazás/passz, képes kérdés, közös képernyő, körváltás, ranglista és újratöltés sikeres; a 16 viewport/téma elrendezés is sikeres. Ez emuláció, nem fizikai telefonos QA.
- Build és 46 célzott teszteset sikeres. A korábbi teljes v71 QA (`46421654357`) és a legutóbbi általános CI is sikeresre zárult. A statikus JS/CSS nem változott, a cache-csomag `tarsas-v71`; a kvíz HTML a meglévő service workerben online hálózatról frissül.

### ROOM-PUBLIC-06 — Publikált / Élesben ellenőrzött

- #133 beolvasztva, merge: `f48c680a38d8cced2776acc60516486ebcd15cec`. A Pages telepítés sikeres: https://github.com/jtdevzero/onismeret/actions/runs/46469653527 . A fő éles HTML ténylegesen a nyilvános Site-originre mutató `quiz-api-origin` beállítást szolgálja ki.
- **Belépő:** https://jtdevzero.github.io/onismeret/tarsas/kozos-kviz/ . **API:** https://tarsasest-kozos-kviz.turcsi.chatgpt.site/api/ . A látogatókhoz nem kell ChatGPT-bejelentkezés vagy platform-hozzáférési token. A játékos és a házigazda saját szobatokenje továbbra is kötelező.
- A nyilvános API-n platformtoken nélkül mindkét mód × 2/5/8 külön játékostoken × 8 kör: **sikeres**. Felfedés előtti megoldásvédelem, időalapú szerverpontozás, dupla válasz, jogosulatlan körvezérlés, közös ranglista és visszacsatlakozás is ellenőrzött. A külön 18+ beleegyezés, időkorlát nélküli szavazás, névtelen passz és nulla szavazási pontszám sikeres.
- A tényleges GitHub Pages originről anonim böngészővel katalóguslekérés, JSON-os szobalétrehozás és Authorization/X-Host-Token fejléces szobalekérés: **sikeres**. A böngésző valódi CORS-ellenőrzését nem kerültük meg.
- **A fő Pages-felületről** két elkülönített, bejelentkezés nélküli Chromium-környezetben: szobaindítás, kódos csatlakozás, válasz, felfedés, következő kör, ranglista, újratöltés, 18+ szavazás/passz és képes kérdés **sikeres**. Kivetítős módban a host a kérdést, a telefon a négy válaszmezőt kapja; beküldés/felfedés/körváltás sikeres. A 16 viewport/téma elrendezési próba is sikeres.
- Helyi build, 46 célzott teszteset, `test:tarsas`, valamint a külön SQLite-os helyi böngészőteszt sikeres. Nyolc kritikus éles útvonal 200: portál, aréna, helyi kvíz, kérdésbank, Páros est, Homlok, 5 másodperc és Arcade. A JavaScript/CSS és a `tarsas-v71` cache-verzió ebben a bekötési ciklusban nem változott; a kvíz HTML hálózatról frissül.
- Nincs fennmaradó jogosultsági vagy Cloudflare-fiókos blokkoló a bekötéshez. Fizikai iPhone/Safari, valódi 5/8 készülékes hálózati próba és Web Vitals-mérés továbbra sem igazolt; az emuláció és a külön tokenezett éles API-kliensek ettől elkülönülnek. A #133 célzott party-regresszió sikeres; a teljes új távoli CI e bejegyzéskor még fut, ezért annak végső sikerét nem állítjuk.

## v72 — 1000 pontos, időarányos kvíz

| ID | Prioritás | Elfogadás | Állapot | Fájlok |
| --- | --- | --- | --- | --- |
| SCORE-01 | P2 | Új játékban 15/30 mp választható; helyes válasz pontja `round(1000 × hátralévő idő / teljes idő)`; hibás/késői válasz 0 | Implementált, helyben tesztelt | `scoring.mjs`, `room-bank.mjs`, `worker.js`, `local-logic.mjs` |
| SCORE-02 | P0 | A szerver időpontja és a rögzített szobaszabály számít; kliens nem adhat pontot/időkorlátot utólag; dupla/lejárt válasz védett | Helyben tesztelt | `managed.test.mjs`, `scoring.test.mjs`, régi `test.mjs` |
| SCORE-03 | P1 | Helyi és online időválasztó, helyes időzítő, tényleges pontvisszajelzés; régi mentések/szobák régi szabállyal folytathatók | Helyben tesztelt | `app.js`, `local-app.mjs`, `scoring-browser.cjs`, `managed-browser.mjs` |

- Új kvíz és képes kvíz: alapértelmezés 30 mp, választható 15 mp. A pontozás milliszekundum alapján, egész pontra kerekítve folyamatosan csökken. Példák: 15 mp-es körben 5 mp után 667 pont, 7,5 mp után 500; 30 mp-es körben 10 mp után 667, 15 mp után 500. A határidőben vagy utána beérkező válasz már nem fogadható el.
- A szavazás továbbra is időkorlát és pontverseny nélküli. A régi helyi v1/v2 mentések és a régi szobák a korábbi idő/pont szabályokat tartják meg. Az új helyi v3 mentésben a választott idő és az utolsó kör pontja is megmarad. A még régi klienssel megnyitott oldal szerveroldalon sem vált szabályt: az új időválasztót küldő kliens kér új pontozást.
- Nincs adatbázis-migráció vagy adattörlés: a szerver a szoba meglévő, verziózott kérdéssorrendjében rögzíti a szabályt. A korábbi tematikus csomagok is használhatják az új időválasztót. A régi numerikus sorrendek tovább olvashatók.
- Helyi ellenőrzés: pontozás mindkét időtartam minden milliszekundumán monoton, 1000/500/0 határértékek, hibás/lejárt/dupla válasz, kliensből küldött hamis pont/idő figyelmen kívül hagyása, legacy szoba és mentés. 45 kvízteszteset sikeres. Böngészőben mindkét időválasztó, pontosan 500 pont félidőben, újratöltött eredmény; 16-körös helyi pontverseny/holtverseny; offline folytatás; régi +100-as mentés; 144 képernyőállapot; világos/sötét szavazás és lejárat sikeres.
- Kiadás: v72 JS/CSS és `tarsas-v72` offline csomag; új `scoring.mjs` cache-elve. Szerver- és Pages-publikálás, majd éles visszaellenőrzés következik. Fizikai készülékes eredményt és Web Vitals-mérést nem állítunk.

### SCORE-01–03 — v72 éles kiadás

- #135 main merge: `b13efaa5021eabd446735523a3c215969c4591cd`. A v72 Pages telepítése sikeres: https://github.com/jtdevzero/onismeret/actions/runs/46472834952 . Éles belépő: https://jtdevzero.github.io/onismeret/tarsas/kozos-kviz/?v=72 .
- A meglévő nyilvános Site v9 telepítése sikeres; forrás `c907815cd49ca69320ff8603d14152a06dffef5d`, deployment `appgdep_6b0db0e34e8c81918644f1b54db5570e`. A Worker 4 352 408 byte, 33 beágyazott statikus állománnyal; ez fájlméret, nem tömörített hálózati vagy Web Vitals-mérés. A közönség, a DB és a migrációk nem változtak.
- Az éles API-n 15 és 30 mp-nél a rögzített határidő és a beérkezési idő alapján pontosan a képlet eredményét adta a ranglista (a konkrét hálózati próbákban 459 és 479 pont). A hibás válasz 0; a kliens hamis pont/idő értékeit figyelmen kívül hagyta. A ténylegesen kivárt 15 mp-es határidő után a válasz 409-cel elutasítva. Régi klienssel létrehozott szoba továbbra is 25 mp-es és legacy pontozású.
- A fő éles Pages-URL-ről mindkét helyi időválasztóval a timer helyes, félidőben pontosan +500 pont, újratöltés után ugyanaz az eredmény. A tényleges `tarsas-v72` service worker az új közös `scoring.mjs` fájlt is cache-eli. A standalone Site v9 két külön böngészőkörnyezetes telefonos/kivetítős folyamata, szavazása, képes kérdése és 16 viewport/téma kombinációja sikeres.
- A teljes új távoli CI/QA e bejegyzéskor még fut; annak végső sikerét és fizikai iPhone/Safari próbát nem állítunk.
- **SCORE-01/02/03: Publikált / Élesben célzottan ellenőrzött.** A fő Pages-v72-ről indított két külön böngészőkörnyezetes online próba is sikeres: 30 mp-es telefonos mód, 15 mp-es kivetítős mód, kódos csatlakozás, válasz/felfedés/körváltás, ranglista, újratöltés, időkorlát nélküli szavazás/passz, képes kérdés és 16 viewport/téma ellenőrzés. A böngészős ellenőrzések emulációk; a fizikai készülékes QA külön marad.

## v73 — tévés kérdés alatt látható válaszok

- **TV-ANSWERS-01 / P0:** hibás feltétel miatt a kivetítős házigazda csak a kérdést és egy tájékoztató szöveget kapta. A javítás a tévén is kirajzolja ugyanazt a négy választ, azonos sorrenddel, színnel és A–D jelöléssel. Ezek megjelenítő kártyák; a telefonos választógombok külön működnek. A pontozás és a szerver nem változik.
- **TV-REVEAL-02 / P1:** a négy válasz tudáskvízben felfedés után is látható, a helyes válasz szöveges pipás jelölést és keretet kap. Felfedés előtt nincs helyesválasz-jelölés. Szavazási eredménynél a négy válaszhoz tartozó összesítés marad látható.
- **TV-LAYOUT-03 / P1:** a tévés felület nagy képernyőn szélesebb és nagyobb, kijelzőhöz igazított betűket használ. Kis magasságnál kompakt a kártya; nincs képnyújtás vagy levágott válasz. V73 cache és verziózott frontendmodulok.
- Fájlok: `app.js`, `room-screen.css`, `tv-browser.cjs`, `managed-browser.mjs`, verziózott belépők/cache és Pages-QA. Nincs DB-migráció, adatvesztés vagy jogosultságváltozás.
- Helyben tesztelt: 96 tévés elrendezés (8 viewport 320–3840 px × 2 téma × quiz/picture/poll × kérdés/felfedés), minden válasz látható, nincs túlcsordulás; a nagy képernyős válaszbetű legalább 28 px. Külön host/vendég folyamatban a tévés szöveg megegyezik a telefonos választógombokkal, a telefon beküldhet, a host felfedhet és léptethet, a helyes jelölés a következő körre eltűnik. Kvíz-, launchpad-, v2-smoke- és társasjáték-regresszió sikeres. Képek: `/tmp/quiz-tv-light.png`, `/tmp/quiz-tv-dark.png`.
- Állapot: implementált és helyben tesztelt; publikálás és a két éles felületről visszaellenőrzés következik. A böngészős próba emuláció, fizikai tévés vagy készülékes teszt nincs késznek állítva.

### TV-ANSWERS-01 / TV-REVEAL-02 / TV-LAYOUT-03 — Publikált / Élesben ellenőrzött

- #137 main merge: `ad1f0cbaf8d0ff2a8a9c3c139c205205bb2b7f3f`. A v73 Pages-telepítés sikeres: https://github.com/jtdevzero/onismeret/actions/runs/46475996596 . A fő éles HTML `app.js?v=73` és a v73 stílusok betöltését kéri.
- A meglévő nyilvános Site v10 telepítése sikeres, forrás `d138bed2469126accf06451bc6798d10dc3b5efb`, deployment `appgdep_6b0db53e43808191ad405882f809bbc3`. A hozzáférés, DB és pontozás változatlan. Csomagolt Worker tesztje sikeres.
- Mindkét valódi éles felületről, külön böngészőkörnyezetben 1920×1080 host és 390×650 vendég: **sikeres**. A tévén a kérdés alatt pontosan négy, a telefonnal azonos szövegű és sorrendű válasz látható; a tévés kártyák nem küldenek választ. Világos/sötét nézet nincs túlcsordulva. Telefonos beküldés, helyes válasz felfedése (pontosan egy jelölt kártya), majd következő kérdés sikeres. A helyes jelölés nem szivárog át a következő körbe.
- Éles belépő: https://jtdevzero.github.io/onismeret/tarsas/kozos-kviz/?v=73 . A már nyitott korábbi kliens újratöltése szükséges az új frontendkódhoz. Képek: `/tmp/quiz-tv-live-light.png`, `/tmp/quiz-tv-live-dark.png`, `/tmp/quiz-tv-live-reveal.png`.
- A #137 célzott party-regresszió sikeres; a teljes új távoli CI e bejegyzéskor még fut. A vizsgálat böngészős emuláció, fizikai TV- és iPhone/Safari-próbát nem állítunk.

## Új alap tervezése — 1. fázis lezárva (2026-11-30)

A felhasználó kérésére elkészült a Társasest és Páros est közös, friss **[hiteles leltára és megtartási térképe](phase-1/README.md)**, valamint az első új kiadás javasolt prioritáslistája. A baseline a main `2d8c40e` commitja; nincs alkalmazás-újraírás vagy adatmódosítás ebben a fázisban. A géppel olvasható pillanatképek és az auditban futtatott tesztek mellékelve. Az időarányos pontozás miatt elavult fix 400-as vizuális teszt QA-01-ként nyitott; teljes CI-zöld állapotot nem állítunk. A következő fázis termékterv és képernyőtérkép.

## Új alap tervezése — 2. fázis: termékterv (2026-11-30)

Elkészült a **[2. fázis termékterve](phase-2/README.md)**: 33 logikai képernyő, öt fő felhasználói út, mind a 35 játék/célmechanika útvonal-lefedése, közös/egyedi játékszerződések, adatmegőrzési és privát eredménypolicy, véglegesített R1-terjedelem és 24 elfogadási forgatókönyv. Külön szükséges backend-képességként szerepel a tévés megjelenítő és versenyző hiteles szétválasztása, valamint az explicit szobalezárás. Ezek a tervben specifikált célok, nem már elkészült fejlesztések. QA-01 és MERGE-01 továbbra is nyitott. Az alkalmazás, a mentések és az éles szolgáltatások ebben a fázisban nem változtak. Következő: a 3. fázis konkrét látványtervei a dokumentált mobil/desktop/TV képernyőváltozatokra.

## 2026-11-30 — a 3. fázis vizuális rendszere

VIS-01–05: implementált és Chromium-emulációban tesztelt [kattintható galéria](phase-3/index.html), 37 képernyőváltozattal. Krém/lila klub és korall/bordó Páros, valóban eltérő világos/sötét felületek; mobil/desktop/TV; filmplakátos játékbemutatók; élénk A–D kvízválaszok; privát és hibaállapotok. 608 elrendezési eset, 148 axe vizsgálat, 40 végső fejléc/link ellenőrzés sikeres; build és 547 általános repóellenőrzés sikeres. A [QA](phase-3/QA.md) rögzíti a hatókört és az ismert korlátokat. Az éles játékok, API, kérdésbank, cache és felhasználói adatok ebben a ciklusban változatlanok. Következő: a 4. fázis közös kerete és mentésadapterei; a hibás régi SVG-borítók, QA-01, MERGE-01 és backend szerep/zárás kapui nyitottak.
