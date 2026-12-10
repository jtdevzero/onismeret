# 15 – Gyors nyereségek (Quick wins)

Audit fázis K. Dátum: 2026-12-10. Forrás: a 01–07 és 10–14 audit-dokumentumok, a gépi adatok (`features.json`, `visual-findings.json`, `data_audit.json`, `axe_all.json`, `perf.json`), valamint a `18-ENGINEERING-BACKLOG.json` tételei (a kártyákon szereplő SPH-azonosítók ott megtalálhatók). Az app forrását az audit nem módosította; minden tétel javaslat (PROPOSED), a probléma-állítások bizonyítási szintje tételenként jelölve.

## 1. Mi számít „gyors nyereségnek"?

Csak az, ami egyszerre teljesíti: (1) valós, bizonyított probléma (nem ízlésbeli vélemény), (2) a megoldás becsült komplexitása XS vagy S (legfeljebb ~1,5 fejlesztői nap tesztekkel, becslés – nem mért), (3) nem igényel új adatmodellt, szerver-bekötést vagy termékirány-döntést, (4) ellenőrizhető elfogadási kritériummal zárható. Ami ennek nem felelt meg (pl. navigáció átépítése, adat-szétbontás, dátumos terv), a 16-os ütemtervben szerepel, nem itt.

A 43 tétel mindegyike a 18-as JSON-ban `quickWin: true`. A listában a prioritás a 16-os dokumentum P0–P4 skáláját követi; **a P0-s gyors nyereségeket érdemes az első héten elvégezni** (összesen kb. 5–7 fejlesztői nap becsült ráfordítás).

Jelmagyarázat – bizonyítási szint: VERIFIED (mért/futtatott/megnyitott), INFERRED (kódból következtetett), PROPOSED (javaslat), NOT_VERIFIED/BLOCKED (itt nem ellenőrizhető). Komplexitás: XS ≤ 0,5 nap, S 0,5–1,5 nap.

## 2. Összesítő

| Sorszám | Backlog | Prior. | Tétel | Komplexitás | Hatás |
|---|---|---|---|---|---|
| QW-01 | `SPH-0001` | P0 | Alapanyag-helyettesítés: a profil szűrőinek (étrend, állapot, jelzők) érvényesítése | S | Étrendi/egészségi szűrő nem kerülhető meg |
| QW-02 | `SPH-0002` | P0 | Sérült mentés megőrzése felülírás előtt | S | A visszafordíthatatlan adatvesztés visszafordíthatóvá válik |
| QW-03 | `SPH-0006` | P0 | Üres bevásárlólista: az „Ugrás a heti tervhez" a kezdőlapra visz | XS | A terv -> lista lánc első érintkezése működik |
| QW-04 | `SPH-0007` | P0 | Időzítők: perzisztencia és hang/rezgés/értesítés lejáratkor | S | Megbízható időzítés valós főzésnél |
| QW-05 | `SPH-0008` | P0 | Receptoldal vízszintes túlcsordulása 900–1099 px között | XS | Táblagépen törés nélküli receptoldal |
| QW-06 | `SPH-0009` | P0 | Étcsokoládé: tej-allergén de nincs animal jelző (vegán szűrő átengedi) | XS | A vegán/vegetáriánus szűrő konzisztens az allergén-adattal |
| QW-07 | `SPH-0011` | P0 | Kifejezett beleegyezés az AI-küldés előtt (szöveg és fotó) | S | Adatvédelmi megfelelés és bizalom |
| QW-08 | `SPH-0016` | P1 | Főzés befejezése: „Naplózom / Megettem" lezáró lépés (jelenleg zsákutca) | S | A tervezés-főzés-napló lánc záródik |
| QW-09 | `SPH-0017` | P1 | Főzési mód mobil UI: Ébren tartás gomb takarása és kétértelmű „Leállítás" | S | Teljes használhatóság 390x844-en |
| QW-10 | `SPH-0019` | P1 | Keresés ikon fókusza és az AI-gyorslink automatikus futtatása | XS | Két felesleges koppintás megszűnik |
| QW-11 | `SPH-0020` | P1 | A két „AI-séf" összekeveredésének megszüntetése (helyi motor vs szerveres generatív) | XS | Őszinte, félreérthetetlen ígéret |
| QW-12 | `SPH-0021` | P1 | Toast: ne takarja a CTA-t; akció/visszavonás támogatása | S | Nem blokkolja a munkát |
| QW-13 | `SPH-0022` | P1 | Billentyűzet-fókusz ne csússzon a fix alsó tabsor alá (WCAG 2.4.11) | XS | WCAG 2.2 AA 2.4.11 teljesül mobilon |
| QW-14 | `SPH-0023` | P1 | A „Még" gomb hozzáférhető neve kezdődjön a látható címkével (WCAG 2.5.3) | XS | Az egyetlen globális serious axe-hiba megszűnik |
| QW-15 | `SPH-0024` | P1 | Alapanyag-részlet párbeszédablak görgethető területe legyen billentyűzettel elérhető | XS | Billentyűzettel olvasható tartalom (WCAG 2.1.1) |
| QW-16 | `SPH-0025` | P1 | Bár: lapozás/„Továbbiak" (600 ital egyszerre, 131 képernyőnyi oldal) | S | DOM 13 ezerről kb. 1 ezerre |
| QW-17 | `SPH-0026` | P1 | Akadémia: alapanyag-lista lapozása/keresőre építése (1019 gomb, 82 013 px) | S | Gyors, áttekinthető Akadémia |
| QW-18 | `SPH-0028` | P1 | Alapanyag-jegyzetek, italok és receptlépések lusta betöltése (−177 KB gzip az első betöltésből) | S | Várhatóan -88 KB gzip minden útvonalon |
| QW-19 | `SPH-0029` | P1 | Receptkereső debounce (nincs késleltetés, minden billentyű teljes újrarenderelést indít) | XS | Folyékony gépelés lassú telefonon |
| QW-20 | `SPH-0031` | P1 | Felesleges angol feliratok magyarítása és egységes terminológia | S | Egyértelmű, magyar, következetes nyelv |
| QW-21 | `SPH-0032` | P1 | Alapértelmezett téma: „Rendszer szerint" a „Light" helyett | XS | Rendszerbeállításhoz igazodó első benyomás |
| QW-22 | `SPH-0033` | P1 | A heti terv sablon jellegének kimondása (nem naptári dátum) | XS | Félreértés megszüntetése a valódi dátumos terv megvalósításáig |
| QW-23 | `SPH-0034` | P1 | Konyha üres tervnél: hamis „A heti tervhez minden megvan" üzenet | XS | Igaz üres állapot, cselekvésre hív |
| QW-24 | `SPH-0035` | P1 | Szerkesztői helykitöltő a fotó nélküli receptekhez (a kártyák ~84%-ánál üres hatás) | S | Egységes, tudatos megjelenés fotó nélkül is |
| QW-25 | `SPH-0036` | P1 | Hibás ételt mutató receptfotók eltávolítása (18 db, 9 teljesen más étel) | S | Bizalom a tartalomban |
| QW-26 | `SPH-0037` | P1 | Nem szabványos licenc-jelölésű 4 kép: ellenőrzés vagy eltávolítás | XS | Jogi kockázat csökkentése |
| QW-27 | `SPH-0038` | P1 | Napló: összecsúszó bejegyzéssorok és háromsoros dátumnavigáció (390 px) | S | Olvasható napló, kevesebb görgetés |
| QW-28 | `SPH-0041` | P1 | Adatmentés láthatósága: storage.persist(), Mentés-horgony a Profilban, emlékeztető | S | Kevesebb adatvesztés, könnyen megtalálható mentés |
| QW-29 | `SPH-0042` | P1 | Adagváltó: gyorsgombok és érthető kiindulás (2,25 adag, 8 koppintás) | S | Gyors adagolás, érthető számok |
| QW-30 | `SPH-0049` | P2 | Automatikus terv: üresen maradt slotok jelzése és oka | S | Átlátható tervezés |
| QW-31 | `SPH-0050` | P2 | Bevásárlólista: a „Listára" tett receptek legyenek láthatók és törölhetők a Listán | S | Átlátható, kezelhető lista |
| QW-32 | `SPH-0051` | P2 | Meal Prep: a közös bevásárlási aggregációt használja (a listára tett receptekkel) | S | Egyetlen igazság a heti mennyiségekre |
| QW-33 | `SPH-0064` | P2 | Service worker: „Új verzió elérhető" és „Offline" jelzés | S | Ellenőrizhető frissülés, őszinte offline állapot |
| QW-34 | `SPH-0067` | P2 | Halott kód és árva útvonalak törlése (viewPremiumLab, dailyOffers, #/academy) | S | Kisebb, őszinte kódbázis |
| QW-35 | `SPH-0071` | P2 | /v1/status szűkítése (import-hosztlista hitelesítés nélkül) | XS | Kisebb támadási felület |
| QW-36 | `SPH-0090` | P4 | Árva kép törlése és a caprese duplikált kép feloldása | XS | Tisztább adat |
| QW-37 | `SPH-0092` | P4 | README és app ugyanazt mondja (a README első mondata még a régi étkezéstervező) | XS | Következetes termékígéret |
| QW-38 | `SPH-0093` | P4 | Fraunces serif: használat vagy eltávolítás (126 KB, ~16 elemen látszik) | XS | Tudatos tipográfia vagy kisebb letöltés |
| QW-39 | `SPH-0094` | P4 | A „--faint" és az accent szöveg-használatának szabályozása világos témán | XS | Kontraszt-biztos szövegek |
| QW-40 | `SPH-0095` | P4 | Címsor-sorrend (Élmények) és egyedi régió-nevek (Pro) | XS | Kisebb a11y-adósság |
| QW-41 | `SPH-0096` | P4 | Mobil tabsor-feliratok 11 px-ről legalább 12 px-re | XS | Jobb olvashatóság |
| QW-42 | `SPH-0098` | P4 | Mikroszöveg-javítások (tükörfordítások, E/1, fejlesztői szóhasználat) | XS | Egységes, természetes magyar hang |
| QW-43 | `SPH-0102` | P4 | Képgyorsítótár korlátja (LRU, max N MB) | S | Biztonságos tárhelyhasználat |

Eloszlás: P0: 7, P1: 22, P2: 6, P4: 8. Komplexitás szerint: XS: 21, S: 22.

## 3. A tételek részletesen

### QW-01 – Alapanyag-helyettesítés: a profil szűrőinek (étrend, állapot, jelzők) érvényesítése

**Azonosító:** `SPH-0001` · **Prioritás:** P0 · **Súlyosság:** high · **Bizonyítási szint (probléma):** VERIFIED · **Jelenlegi állapot:** broken (érettség 3)

- **Probléma:** A felhasználó étrendi vagy egészségi szűrőit megsértő alapanyagot kap helyettesítőként (pl. vegetáriánus profilnál sonka). A felület máshol helyesen figyelmeztet, ezért az ellentmondás bizalomrontó.
- **Bizonyíték:**
  - 04-FUNCTIONAL-AUDIT.md §3.4a (probe: vegetáriánus+sertésmentes+vérnyomás+köszvény profilnál a Csirkemellfilé helyettesítője Főtt sonka, Bölényhús) [VERIFIED]
  - js/ui/app.js:427-439 substitutes(): csak kcal/fehérje/allergén-részhalmaz szűrés, a flags mezőt nem nézi [VERIFIED]
  - js/core/filters.js:31 violations() már létezik, de a helyettesítő nem használja [VERIFIED]
  - 05-ROADMAP-RECONCILIATION.md #19 IMPROVE [VERIFIED]
  - Képernyőképek: `screenshots/recept/390x844/light.webp`
- **Megoldás (PROPOSED):** Egyetlen core/-beli substituteFor(ingredientId, profile) függvény: a jelöltet egy egy-tételes pszeudo-recepten átfuttatja a violations() szabályain; a receptoldal és az AI-motor is ezt hívja. Ha nincs megfelelő jelölt, a szakasz elrejtődik vagy „Nincs a profilodnak megfelelő csere" üzenetet ad.
- **Érintett fájlok:** `js/ui/app.js`, `js/ui/views/ai.js`, `js/core/filters.js`, `js/core/nutrition.js`
- **Érintett útvonalak:** `#/recept/<id>`, `#/ai`
- **Felhasználói haszon:** Étrendi/egészségi szűrő nem kerülhető meg; egy implementáció két helyett (a halott viewPremiumLab-ban egy harmadik).
- **Bonyolultság:** S (0,5–1,5 nap) · technikai kockázat: low
- **Függőségek:** –
- **Elfogadási kritériumok:**
  - Vegetáriánus+sertésmentes+vérnyomás+köszvény profilnál a csirke-brokkoli receptoldalon egyetlen helyettesítő sem sérti a profilt.
  - A receptoldal és az AI ugyanazt a függvényt használja (grep: nincs második implementáció).
  - Egység-teszt: minden alapanyagra és legalább 6 profilkombinációra a javasolt csere violations()-mentes.
- **Szükséges tesztek:** unit: substituteFor × profilmátrix; e2e: receptoldal helyettesítő szakasz profilváltás után

### QW-02 – Sérült mentés megőrzése felülírás előtt

**Azonosító:** `SPH-0002` · **Prioritás:** P0 · **Súlyosság:** high · **Bizonyítási szint (probléma):** VERIFIED · **Jelenlegi állapot:** broken (érettség 3)

- **Probléma:** Ha a mentett állapot sérül (kvótahiba, megszakadt írás, kézi szerkesztés), a következő művelet véglegesen felülírja, a felhasználó észrevétlenül mindent elveszít.
- **Bizonyíték:**
  - 10-DATA-ARCHITECTURE.md §5.3: sérült JSON -> defaults(), az első művelet felülírja, másolat nincs [VERIFIED, tabs.cjs]
  - js/ui/store.js:155-176 load(): a catch ág defaults()-t ad vissza [VERIFIED]
- **Megoldás (PROPOSED):** A sérült nyers értéket a load() átmásolja etrend.v1.corrupt.<időbélyeg> kulcsra (legfeljebb 2 példány), és a felületen egyszeri, érthető értesítés jelenik meg „Visszaállítás fájlba" gombbal.
- **Érintett fájlok:** `js/ui/store.js`, `js/ui/app.js`
- **Érintett útvonalak:** `minden útvonal (indulás)`
- **Felhasználói haszon:** A visszafordíthatatlan adatvesztés visszafordíthatóvá válik.
- **Bonyolultság:** S (0,5–1,5 nap) · technikai kockázat: low
- **Függőségek:** –
- **Elfogadási kritériumok:**
  - Szándékosan rontott etrend.v1 érték után az indulás megőrzi a nyers értéket a corrupt kulcson.
  - A felhasználó értesítést kap, és a másolatot fájlba mentheti.
  - A corrupt kulcsok száma legfeljebb 2; a kvótahiba nem dönti el az indulást.
- **Szükséges tesztek:** unit: load() sérült bemenetre; e2e: sérült localStorage + értesítés

### QW-03 – Üres bevásárlólista: az „Ugrás a heti tervhez" a kezdőlapra visz

**Azonosító:** `SPH-0006` · **Prioritás:** P0 · **Súlyosság:** medium · **Bizonyítási szint (probléma):** VERIFIED · **Jelenlegi állapot:** broken (érettség 3)

- **Probléma:** A felhasználó az üres listáról a terv helyett a kezdőlapra kerül; a fő folyamat (terv -> lista) megszakad.
- **Bizonyíték:**
  - js/ui/app.js:797 href="#/" a #/terv helyett [VERIFIED]
  - 03-UX-AUDIT.md wf09, N8; screenshots/ux/wf09-list-empty-link-result.webp [VERIFIED]
  - Képernyőképek: `screenshots/ux/wf09-list-empty-link-result.webp`, `screenshots/ux/wf09-list-empty.webp`
- **Megoldás (PROPOSED):** A hivatkozás #/terv legyen; a szöveg „Tervezd meg a hetet" CTA-gombbal, a Töltsd ki a hetet gyorsművelettel.
- **Érintett fájlok:** `js/ui/app.js`
- **Érintett útvonalak:** `#/lista`
- **Felhasználói haszon:** A terv -> lista lánc első érintkezése működik.
- **Bonyolultság:** XS (<= 0,5 nap) · technikai kockázat: low
- **Függőségek:** –
- **Elfogadási kritériumok:**
  - Az üres listán a hivatkozás #/terv-re visz.
  - A tests/browser.cjs ellenőrzi a hivatkozás célját.
- **Szükséges tesztek:** e2e: üres lista hivatkozás célja

### QW-04 – Időzítők: perzisztencia és hang/rezgés/értesítés lejáratkor

**Azonosító:** `SPH-0007` · **Prioritás:** P0 · **Súlyosság:** high · **Bizonyítási szint (probléma):** VERIFIED · **Jelenlegi állapot:** partial (érettség 2)

- **Probléma:** Főzés közben a lejáró időzítő zárolt képernyőn vagy háttérlapon észrevétlen, és az oldal újratöltése minden időzítőt töröl: ételek égnek le.
- **Bizonyíték:**
  - 04-FUNCTIONAL-AUDIT.md §3.10 (pont 4/10) és F17: a konyhai időzítők memóriában élnek, újratöltés után 0 (probe) [VERIFIED]
  - js/ui/app.js:892-914 kitchenTimers Map; js/ui/app.js:505 csak toast lejáratkor; grep vibrate|Notification|Audio: 0 találat [VERIFIED]
  - 03-UX-AUDIT.md wf13 ✖→◐; screenshots/ux/wf13-timers-two.webp [VERIFIED]
  - Képernyőképek: `screenshots/ux/wf13-timers-two.webp`, `screenshots/_allapotok/aktiv-fozes/fozesi-mod-idozitovel-390x844-dark.webp`
- **Megoldás (PROPOSED):** A kitchenTimers állapota localStorage-ba kerül (end időbélyeggel), betöltéskor helyreáll; lejáratkor Web Audio sípolás + navigator.vibrate + dokumentumcím-villogás, engedély után Notification; a felület nyitva-tartás esetére garantál, háttérre őszintén jelzi a böngésző korlátait.
- **Érintett fájlok:** `js/ui/app.js`, `js/ui/views/kitchen.js`
- **Érintett útvonalak:** `#/idozitok`, `#/konyha`, `főzési mód`
- **Felhasználói haszon:** Megbízható időzítés valós főzésnél; a legsúlyosabb használhatósági hiba megszűnik.
- **Bonyolultság:** S (0,5–1,5 nap) · technikai kockázat: medium
- **Függőségek:** –
- **Elfogadási kritériumok:**
  - Időzítő indítása, oldal újratöltése után az időzítő a hátralévő idővel tovább fut.
  - Lejáratkor hang és rezgés (támogatott eszközön) jelez; kikapcsolható a Profilban.
  - A Notification csak kifejezett engedély után működik, elutasításnál nem zaklat.
- **Szükséges tesztek:** e2e: időzítő túléli az újratöltést; unit: lejárati számítás; NOT_VERIFIED: valós mobil háttér/zárolt képernyő

### QW-05 – Receptoldal vízszintes túlcsordulása 900–1099 px között

**Azonosító:** `SPH-0008` · **Prioritás:** P0 · **Súlyosság:** high · **Bizonyítási szint (probléma):** VERIFIED · **Jelenlegi állapot:** broken (érettség 3)

- **Probléma:** Álló táblagépen (iPad, 1024 px) a receptoldal vízszintesen görgethető, a hosszú címszavak kilógnak.
- **Bizonyíték:**
  - visual-findings.json VF-001: docW 1067 > 1024 px; screenshots/recept/1024x1366/light.webp [VERIFIED]
  - 02-VISUAL-AUDIT.md §5 (töréspontok), 23 különböző @media [VERIFIED]
  - src/css/50-catalog-recipe.css (hero rács) [INFERRED az ok]
  - Képernyőképek: `screenshots/recept/1024x1366/light.webp`
- **Megoldás (PROPOSED):** A hero h1-re overflow-wrap:anywhere + clamp() méret; a 2 oszlopos hero töréspontja a 84 px-es ikonsávot figyelembe véve; Playwright-ellenőrzés 900/1000/1024/1099 px-en.
- **Érintett fájlok:** `src/css/50-catalog-recipe.css`, `src/css/30-shell.css`
- **Érintett útvonalak:** `#/recept/<id>`
- **Felhasználói haszon:** Táblagépen törés nélküli receptoldal.
- **Bonyolultság:** XS (<= 0,5 nap) · technikai kockázat: low
- **Függőségek:** –
- **Elfogadási kritériumok:**
  - 900, 1000, 1024, 1099 px-en documentElement.scrollWidth <= innerWidth a „fehérjepalacsinta" receptoldalon.
  - A browser.cjs új ellenőrzése a négy szélességen.
- **Szükséges tesztek:** e2e: túlcsordulás-ellenőrzés 4 szélességen

### QW-06 – Étcsokoládé: tej-allergén de nincs animal jelző (vegán szűrő átengedi)

**Azonosító:** `SPH-0009` · **Prioritás:** P0 · **Súlyosság:** medium · **Bizonyítási szint (probléma):** VERIFIED · **Jelenlegi állapot:** broken (érettség 3)

- **Probléma:** Vegán profilnál a szűrő átengedhet egy tejet tartalmazó alapanyagot; étrendi szűrő megbízhatósága sérül.
- **Bizonyíték:**
  - 10-DATA-ARCHITECTURE.md §4 Allergén↔jelző konzisztencia: kivétel etcsoki [VERIFIED, data_audit.py]
  - data/ingredients.json (id: etcsoki) [VERIFIED]
- **Megoldás (PROPOSED):** Az etcsoki rekordhoz animal jelző vagy – ha valóban tejmentes – a tej allergén javítása forrással; új CI-szabály: minden tej/tojás/hal/rák/puhatestű/laktóz allergénű alapanyag animal jelzős.
- **Érintett fájlok:** `data/ingredients.json`, `tests/core.test.mjs`
- **Érintett útvonalak:** `#/receptek`, `#/terv`, `#/profil`
- **Felhasználói haszon:** A vegán/vegetáriánus szűrő konzisztens az allergén-adattal.
- **Bonyolultság:** XS (<= 0,5 nap) · technikai kockázat: low
- **Függőségek:** –
- **Elfogadási kritériumok:**
  - Az etcsoki vagy animal jelzős, vagy nincs tej allergénje, a döntés forrással dokumentált.
  - A CI-teszt a szabályt minden alapanyagra ellenőrzi és 0 kivételt mutat.
- **Szükséges tesztek:** unit: allergén/animal konzisztencia

### QW-07 – Kifejezett beleegyezés az AI-küldés előtt (szöveg és fotó)

**Azonosító:** `SPH-0011` · **Prioritás:** P0 · **Súlyosság:** high · **Bizonyítási szint (probléma):** VERIFIED · **Jelenlegi állapot:** missing (érettség 2)

- **Probléma:** A felhasználó szabad szövegbe allergiát vagy betegséget írhat, a fotó külső szolgáltatóhoz kerül, tájékoztatás és beleegyezés nélkül.
- **Bizonyíték:**
  - 11-AI-INFRASTRUCTURE-AUDIT.md §5.5: a chef-űrlap semmit nem jelez, a scan egy mondatot; nincs jelölőnégyzet/első használati megerősítés [VERIFIED]
  - js/ui/cloud-studio.js (űrlapok) [VERIFIED]
- **Megoldás (PROPOSED):** Első használatkor és minden fotóküldés előtt jól látható összefoglaló (mi, kinek, meddig) + kötelező megerősítés; az elfogadás időbélyeggel tárolt, visszavonható; rövid adatkezelési tájékoztató oldal.
- **Érintett fájlok:** `js/ui/cloud-studio.js`, `js/ui/app.js`
- **Érintett útvonalak:** `#/online`
- **Felhasználói haszon:** Adatvédelmi megfelelés és bizalom; kapu az éles bekötéshez.
- **Bonyolultság:** S (0,5–1,5 nap) · technikai kockázat: low
- **Függőségek:** –
- **Elfogadási kritériumok:**
  - Beleegyezés nélkül a küldés gomb inaktív.
  - A beleegyezés visszavonható a Profilban; a visszavonás után nem megy kérés.
  - A jogi szöveget jogász lektorálja (NOT_VERIFIED: nem jogi tanács).
- **Szükséges tesztek:** e2e: beleegyezés-kapu; unit: tárolt beleegyezés sanitize

### QW-08 – Főzés befejezése: „Naplózom / Megettem" lezáró lépés (jelenleg zsákutca)

**Azonosító:** `SPH-0016` · **Prioritás:** P1 · **Súlyosság:** high · **Bizonyítási szint (probléma):** VERIFIED · **Jelenlegi állapot:** partial (érettség 3)

- **Probléma:** A felhasználó végigfőz egy receptet, de a „Kész" után nem történik semmi: a naplóba külön kell felvenni, a következő lépés nincs felajánlva.
- **Bizonyíték:**
  - 04-FUNCTIONAL-AUDIT.md §4.2 és F04: cookDone csak törli a piszkozatot; probe: log 0->0, pantry 0->0 [VERIFIED]
  - js/ui/app.js:1184 cookDone; js/ui/app.js:545 „Kész" gomb [VERIFIED]
  - 03-UX-AUDIT.md wf14 ◐, N6; screenshots/ux/wf14-after-done.webp [VERIFIED]
  - 05-ROADMAP-RECONCILIATION.md #31 IMPROVE [VERIFIED]
  - Képernyőképek: `screenshots/ux/wf14-after-done.webp`
- **Megoldás (PROPOSED):** A „Kész" után lezáró lap: Megettem (adag-választóval, naplóba), Nem ettem meg, Újra főznék/Kedvenc, Vissza a Konyhára; a naplózás a háztartás tagjaira is.
- **Érintett fájlok:** `js/ui/app.js`, `js/core/log.js`
- **Érintett útvonalak:** `főzési mód`, `#/naplo`
- **Felhasználói haszon:** A tervezés-főzés-napló lánc záródik; kevesebb kézi bevitel.
- **Bonyolultság:** S (0,5–1,5 nap) · technikai kockázat: low
- **Függőségek:** –
- **Elfogadási kritériumok:**
  - A „Kész" után lezáró lap jelenik meg a Megettem akcióval.
  - A Megettem után a napló a recept kcal/makró értékeivel és a választott adaggal tartalmazza az ételt.
  - Az akciók kihagyhatók, a piszkozat ekkor is törlődik.
- **Szükséges tesztek:** e2e: főzés végigvitele + naplóbejegyzés

### QW-09 – Főzési mód mobil UI: Ébren tartás gomb takarása és kétértelmű „Leállítás"

**Azonosító:** `SPH-0017` · **Prioritás:** P1 · **Súlyosság:** medium · **Bizonyítási szint (probléma):** VERIFIED · **Jelenlegi állapot:** works_with_gaps (érettség 3)

- **Probléma:** Főzés közben a hasznos Ébren tartás gomb nem érhető el, és a „Leállítás" kétféle művelet (felolvasás, időzítő) lehet.
- **Bizonyíték:**
  - visual-findings.json VF-010: az „Ébren tartás" gomb a rögzített alsó sáv alá csúszik 390x844-en; „Leállítás" két jelentésben egy képernyőn [VERIFIED]
  - js/ui/app.js:528-545 showCookStep [VERIFIED]
  - screenshots/_allapotok/aktiv-fozes/fozesi-mod-idozitovel-390x844-dark.webp [VERIFIED]
  - Képernyőképek: `screenshots/_allapotok/aktiv-fozes/fozesi-mod-idozitovel-390x844-dark.webp`, `screenshots/fozesi-mod/390x844/light.webp`
- **Megoldás (PROPOSED):** Az eszköztár a rögzített sáv fölé kerül (padding-bottom a sáv magasságával); a feliratok: „Felolvasás kikapcsolása", „Időzítő leállítása".
- **Érintett fájlok:** `js/ui/app.js`, `src/css/50-catalog-recipe.css`
- **Érintett útvonalak:** `főzési mód`
- **Felhasználói haszon:** Teljes használhatóság 390x844-en; egyértelmű vezérlés.
- **Bonyolultság:** S (0,5–1,5 nap) · technikai kockázat: low
- **Függőségek:** –
- **Elfogadási kritériumok:**
  - 390x844-en minden gomb a rögzített sáv fölött, elérhető.
  - A két „Leállítás" felirat egyértelműen megkülönböztethető.
- **Szükséges tesztek:** e2e: elementFromPoint ellenőrzés a főzési módban

### QW-10 – Keresés ikon fókusza és az AI-gyorslink automatikus futtatása

**Azonosító:** `SPH-0019` · **Prioritás:** P1 · **Súlyosság:** low · **Bizonyítási szint (probléma):** VERIFIED · **Jelenlegi állapot:** works_with_gaps (érettség 3)

- **Probléma:** A kereső ikon koppintása után a felhasználónak még külön kattintania kell a mezőre; az AI gyorslink csak kitölti a kérdést.
- **Bizonyíték:**
  - 03-UX-AUDIT.md wf02 (a keresés ikon nem fókuszálja a mezőt), wf19 (a gyorslink csak kitölt) [VERIFIED]
  - screenshots/ux/wf02-search-csirke.webp [VERIFIED]
  - Képernyőképek: `screenshots/ux/wf02-search-csirke.webp`, `screenshots/ai/390x844/light.webp`
- **Megoldás (PROPOSED):** Az ikon a mezőre fókuszál (mobilon billentyűzet nyílik); az AI ?q= paraméterű link azonnal lefuttatja a kérdést.
- **Érintett fájlok:** `js/ui/app.js`, `js/ui/views/ai.js`
- **Érintett útvonalak:** `#/receptek`, `#/ai`
- **Felhasználói haszon:** Két felesleges koppintás megszűnik.
- **Bonyolultság:** XS (<= 0,5 nap) · technikai kockázat: low
- **Függőségek:** –
- **Elfogadási kritériumok:**
  - A keresés ikon után a mező aktív.
  - A „Mit főzzek ma?" gyorsgomb azonnal választ ad.
- **Szükséges tesztek:** e2e: ikon fókusz; e2e: AI ?q= automatikus futás

### QW-11 – A két „AI-séf" összekeveredésének megszüntetése (helyi motor vs szerveres generatív)

**Azonosító:** `SPH-0020` · **Prioritás:** P1 · **Súlyosság:** medium · **Bizonyítási szint (probléma):** VERIFIED · **Jelenlegi állapot:** works_with_gaps (érettség 3)

- **Probléma:** A felhasználó generatív AI-t vár, a helyi, szabályalapú motor érkezik; a szerveres generatív funkciónak ugyanaz a neve.
- **Bizonyíték:**
  - 11-AI-INFRASTRUCTURE-AUDIT.md §3: a helyi szabálymotor és a szerveres stúdió ugyanazt a nevet viseli [VERIFIED]
  - js/ui/views/ai.js:1-2; js/ui/nav.js (AI tab accent) [VERIFIED]
  - 01-PRODUCT-AUDIT.md észrevétel 7 (AI-címke kockázat) [VERIFIED]
  - Képernyőképek: `screenshots/positioning/ai-390.webp`
- **Megoldás (PROPOSED):** Helyi motor: „Recept-asszisztens"; szerveres: „AI-séf (szerver)" „AI-generált – ellenőrizd" jelöléssel; az accent-kiemelés a helyi motoron megszűnik, amíg nincs generatív szerver.
- **Érintett fájlok:** `js/ui/nav.js`, `js/ui/views/ai.js`, `js/ui/cloud-studio.js`
- **Érintett útvonalak:** `#/ai`, `#/online`
- **Felhasználói haszon:** Őszinte, félreérthetetlen ígéret.
- **Bonyolultság:** XS (<= 0,5 nap) · technikai kockázat: low
- **Függőségek:** –
- **Elfogadási kritériumok:**
  - A UI-ban nincs két azonos nevű AI-funkció.
  - A generatív kimenet minden megjelenítésén AI-generált jelölés van.
- **Szükséges tesztek:** e2e: címke-ellenőrzés; szöveg-lektorálás

### QW-12 – Toast: ne takarja a CTA-t; akció/visszavonás támogatása

**Azonosító:** `SPH-0021` · **Prioritás:** P1 · **Súlyosság:** medium · **Bizonyítási szint (probléma):** VERIFIED · **Jelenlegi állapot:** works_with_gaps (érettség 3)

- **Probléma:** A visszajelzés eltakarja a következő akciót; törlésnél nincs „Visszavonás".
- **Bizonyíték:**
  - visual-findings.json VF-009: mobilon a toast a tabbar fölött középen eltakarja az alatta lévő CTA-gombokat [VERIFIED]
  - src/css/20-components.css:95 [VERIFIED]
  - screenshots/_allapotok/toast/recept-listahoz-390x844-light.webp [VERIFIED]
  - Képernyőképek: `screenshots/_allapotok/toast/recept-listahoz-390x844-light.webp`
- **Megoldás (PROPOSED):** A toast a tabbar+safe-area fölött, a tartalom alatt/oldalt jelenik meg, sorba állítva, opcionális akciógombbal (Visszavonás), role=status.
- **Érintett fájlok:** `src/css/20-components.css`, `js/ui/dom.js`, `js/ui/app.js`
- **Érintett útvonalak:** `minden`
- **Felhasználói haszon:** Nem blokkolja a munkát; hibás törlés visszafordítható.
- **Bonyolultság:** S (0,5–1,5 nap) · technikai kockázat: low
- **Függőségek:** –
- **Elfogadási kritériumok:**
  - Toast alatt az alatta lévő gomb 390 px-en koppintható.
  - Kamra/Hét ürítésnél van Visszavonás akció 6 mp-ig.
- **Szükséges tesztek:** e2e: toast takarás; axe: role=status

### QW-13 – Billentyűzet-fókusz ne csússzon a fix alsó tabsor alá (WCAG 2.4.11)

**Azonosító:** `SPH-0022` · **Prioritás:** P1 · **Súlyosság:** high · **Bizonyítási szint (probléma):** VERIFIED · **Jelenlegi állapot:** broken (érettség 3)

- **Probléma:** Billentyűzettel (vagy külső klaviatúrával) a fókuszált elem a tabsor mögött eltűnik, a fókuszjelző nem látszik.
- **Bizonyíték:**
  - 13-ACCESSIBILITY-AUDIT.md A2: 3–9/45 tabulátor-megálló takarva mobilon; obscured2.cjs [VERIFIED]
  - src/css/10-base.css:2 csak scroll-padding-top [VERIFIED]
  - screenshots/13-focus-obscured-mobile.webp [VERIFIED]
  - Képernyőképek: `screenshots/13-focus-obscured-mobile.webp`
- **Megoldás (PROPOSED):** html { scroll-padding-bottom: calc(var(--tabbar-h) + var(--safe-b) + 12px) } mobilon; regressziós Playwright-teszt elementFromPoint-tal.
- **Érintett fájlok:** `src/css/10-base.css`, `tests/browser.cjs`
- **Érintett útvonalak:** `mobil minden oldal`
- **Felhasználói haszon:** WCAG 2.2 AA 2.4.11 teljesül mobilon.
- **Bonyolultság:** XS (<= 0,5 nap) · technikai kockázat: low
- **Függőségek:** –
- **Elfogadási kritériumok:**
  - A 13-as dokumentum obscured2.cjs mérése 0 takart megállót ad.
  - A browser.cjs új ellenőrzése fut CI-ben.
- **Szükséges tesztek:** e2e: fókusz-takarás regresszió

### QW-14 – A „Még" gomb hozzáférhető neve kezdődjön a látható címkével (WCAG 2.5.3)

**Azonosító:** `SPH-0023` · **Prioritás:** P1 · **Súlyosság:** medium · **Bizonyítási szint (probléma):** VERIFIED · **Jelenlegi állapot:** broken (érettség 3)

- **Probléma:** Hangvezérlést (Voice Control) használó nem tudja kimondani a látható „Még" feliratot.
- **Bizonyíték:**
  - 13-ACCESSIBILITY-AUDIT.md A1: axe label-content-name-mismatch, 44 útvonalon [VERIFIED]
  - js/ui/nav.js:38 aria-label="További funkciók" vs látható „Még" [VERIFIED]
- **Megoldás (PROPOSED):** aria-label=„Még – további funkciók" vagy az aria-label elhagyása.
- **Érintett fájlok:** `js/ui/nav.js`
- **Érintett útvonalak:** `mobil minden oldal`
- **Felhasználói haszon:** Az egyetlen globális serious axe-hiba megszűnik.
- **Bonyolultság:** XS (<= 0,5 nap) · technikai kockázat: low
- **Függőségek:** –
- **Elfogadási kritériumok:**
  - axe label-content-name-mismatch 0 találat a 44 útvonalon.
- **Szükséges tesztek:** axe: teljes útvonal-futás

### QW-15 – Alapanyag-részlet párbeszédablak görgethető területe legyen billentyűzettel elérhető

**Azonosító:** `SPH-0024` · **Prioritás:** P1 · **Súlyosság:** medium · **Bizonyítási szint (probléma):** VERIFIED · **Jelenlegi állapot:** broken (érettség 3)

- **Probléma:** Billentyűzettel nem görgethető a hosszú alapanyag-leírás.
- **Bizonyíték:**
  - 13-ACCESSIBILITY-AUDIT.md A3: axe scrollable-region-focusable (Akadémia -> modal) 390 és 1280 px [VERIFIED]
  - js/ui/app.js:608 .ing-detail [VERIFIED]
  - Képernyőképek: `screenshots/akademia/390x844/light.webp`
- **Megoldás (PROPOSED):** tabindex="0" + role="region" + aria-label, vagy a modal egésze görgessen.
- **Érintett fájlok:** `js/ui/app.js`, `src/css/20-components.css`
- **Érintett útvonalak:** `#/akademia`, `recept (alapanyag-info)`
- **Felhasználói haszon:** Billentyűzettel olvasható tartalom (WCAG 2.1.1).
- **Bonyolultság:** XS (<= 0,5 nap) · technikai kockázat: low
- **Függőségek:** –
- **Elfogadási kritériumok:**
  - axe scrollable-region-focusable 0 találat az állapot-futtatásban.
- **Szükséges tesztek:** axe: modal-állapotok

### QW-16 – Bár: lapozás/„Továbbiak" (600 ital egyszerre, 131 képernyőnyi oldal)

**Azonosító:** `SPH-0025` · **Prioritás:** P1 · **Súlyosság:** high · **Bizonyítási szint (probléma):** VERIFIED · **Jelenlegi állapot:** works_with_gaps (érettség 3)

- **Probléma:** A Bár oldal megnyitása lassú, a görgetés végtelen, a tartalom nem tájékozódható.
- **Bizonyíték:**
  - visual-findings.json VF-002: Bár 111 258 px (131,8 képernyő); 14-PERFORMANCE-AUDIT.md §2: 13 231 DOM-elem, layout 460 ms desktop / 2 117 ms fojtott mobil [VERIFIED]
  - js/ui/app.js:707-733 viewBar; PAGE_SIZE = 24 a receptlistán már létezik (js/ui/app.js:29) [VERIFIED]
  - screenshots/bar/390x844/light.webp [VERIFIED]
  - Képernyőképek: `screenshots/bar/390x844/light.webp`
- **Megoldás (PROPOSED):** A receptlista PAGE_SIZE/„Továbbiak" mintájának átvétele (24/oldal), a szűrő és keresés megőrzésével; közös lista-lapozó komponens.
- **Érintett fájlok:** `js/ui/app.js`, `src/css/70-bar-studios.css`
- **Érintett útvonalak:** `#/bar`
- **Felhasználói haszon:** DOM 13 ezerről kb. 1 ezerre; mobil layout 2,1 s -> várhatóan <0,3 s (BECSÜLT).
- **Bonyolultság:** S (0,5–1,5 nap) · technikai kockázat: low
- **Függőségek:** –
- **Elfogadási kritériumok:**
  - A Bár első megnyitásakor <= 24 itallap-kártya a DOM-ban.
  - A szűrés/keresés/„Továbbiak" működik, a pozíció megmarad.
  - DOM-elemszám <= 2 000 (méréssel).
- **Szükséges tesztek:** e2e: bár lapozás; perf: DOM-elemszám és layout idő

### QW-17 – Akadémia: alapanyag-lista lapozása/keresőre építése (1019 gomb, 82 013 px)

**Azonosító:** `SPH-0026` · **Prioritás:** P1 · **Súlyosság:** medium · **Bizonyítási szint (probléma):** VERIFIED · **Jelenlegi állapot:** works_with_gaps (érettség 3)

- **Probléma:** A tanulás oldal 97 képernyőnyi; a leckék elvesznek az alapanyag-lista alatt.
- **Bizonyíték:**
  - visual-findings.json VF-002; 04-FUNCTIONAL-AUDIT.md §2.1: #/akademia 1019 gomb, 51 ezer karakter [VERIFIED]
  - js/ui/views/studios.js:28 viewAcademy [VERIFIED]
  - screenshots/akademia/390x844/light.webp [VERIFIED]
  - Képernyőképek: `screenshots/akademia/390x844/light.webp`
- **Megoldás (PROPOSED):** A leckék legyenek felül; az alapanyag-ismertető keresőmezővel és kategória-szűrővel, 24/oldal lapozással.
- **Érintett fájlok:** `js/ui/views/studios.js`
- **Érintett útvonalak:** `#/akademia`
- **Felhasználói haszon:** Gyors, áttekinthető Akadémia; DOM 4 375 -> ~600 elem.
- **Bonyolultság:** S (0,5–1,5 nap) · technikai kockázat: low
- **Függőségek:** –
- **Elfogadási kritériumok:**
  - A leckék első képernyőn láthatók.
  - Az alapanyag-lista keresővel/kategóriával szűrhető, lapozott.
- **Szükséges tesztek:** e2e: akadémia keresés/lapozás

### QW-18 – Alapanyag-jegyzetek, italok és receptlépések lusta betöltése (−177 KB gzip az első betöltésből)

**Azonosító:** `SPH-0028` · **Prioritás:** P1 · **Súlyosság:** medium · **Bizonyítási szint (probléma):** VERIFIED · **Jelenlegi állapot:** works_with_gaps (érettség 3)

- **Probléma:** A #/terv megnyitásához is letöltődik az összes alapanyag-jegyzet és ital; lassú mobilhálózaton az LCP 4–7 s.
- **Bizonyíték:**
  - 14-PERFORMANCE-AUDIT.md §3: ingredient-notes 87,7 KB gzip, italok 53,7 KB, lépések 35 KB; mind induláskor, minden útvonalon betöltődik [VERIFIED]
  - 14-PERFORMANCE-AUDIT.md §7#1 (−63 % az adatból) [PROPOSED]
  - sw.js precache (build.py) [VERIFIED]
- **Megoldás (PROPOSED):** Első lépés: az ingredient-notes.json és a drinks*.json betöltése csak az igénylő útvonalon/dialóguson (dinamikus fetch), a SW továbbra is előgyorsítótárazza; második lépés (STR-07): recept-index és részletek szétválasztása.
- **Érintett fájlok:** `js/ui/app.js`, `js/ui/store.js`, `build.py`, `sw.js`
- **Érintett útvonalak:** `minden útvonal`
- **Felhasználói haszon:** Várhatóan -88 KB gzip minden útvonalon; gyorsabb első festés lassú hálózaton (BECSÜLT).
- **Bonyolultság:** S (0,5–1,5 nap) · technikai kockázat: medium
- **Függőségek:** –
- **Elfogadási kritériumok:**
  - A #/terv hálózati kérései között nincs ingredient-notes és drinks.
  - Az alapanyag-részlet dialógus és a Bár változatlanul működik, offline is.
  - Az offline teszt (sw2.cjs) 0 JS-hibával fut.
- **Szükséges tesztek:** perf: kérések útvonalanként; e2e: alapanyag-dialógus; offline: SW teszt

### QW-19 – Receptkereső debounce (nincs késleltetés, minden billentyű teljes újrarenderelést indít)

**Azonosító:** `SPH-0029` · **Prioritás:** P1 · **Súlyosság:** medium · **Bizonyítási szint (probléma):** VERIFIED · **Jelenlegi állapot:** works_with_gaps (érettség 3)

- **Probléma:** Gépelés közben lassú eszközön akadozik a mező.
- **Bizonyíték:**
  - 14-PERFORMANCE-AUDIT.md §4: 27–63 ms desktop, mobilon BECSÜLT 100–250 ms/billentyű; js/ui/app.js:1456 input handler debounce nélkül [VERIFIED/BECSÜLT]
  - Képernyőképek: `screenshots/ux/wf02-search-csirke.webp`
- **Megoldás (PROPOSED):** 120–150 ms debounce és requestAnimationFrame-alapú egyszeri újrarenderelés.
- **Érintett fájlok:** `js/ui/app.js`
- **Érintett útvonalak:** `#/receptek`
- **Felhasználói haszon:** Folyékony gépelés lassú telefonon.
- **Bonyolultság:** XS (<= 0,5 nap) · technikai kockázat: low
- **Függőségek:** –
- **Elfogadási kritériumok:**
  - Gyors gépelésnél legfeljebb egy újrarenderelés/150 ms.
  - A találatszám élő régió továbbra is frissül; a fókusz marad a mezőben.
- **Szükséges tesztek:** e2e: keresés + találatszám; perf: keresési késleltetés

### QW-20 – Felesleges angol feliratok magyarítása és egységes terminológia

**Azonosító:** `SPH-0031` · **Prioritás:** P1 · **Súlyosság:** low · **Bizonyítási szint (probléma):** VERIFIED · **Jelenlegi állapot:** works_with_gaps (érettség 3)

- **Probléma:** Egy magyar termékben „Budget Chef", „Leftover Chef", „Chef Mode" és „Smart Fridge" (szenzor nincs) címkék félrevezetnek; ugyanaz a fogalom négy néven szerepel.
- **Bizonyíték:**
  - 03-UX-AUDIT.md §5.1 (18 útvonalcím + 5 egyéb angol címke) és §5.2 (10 következetlen fogalom) [VERIFIED]
  - js/ui/app.js:758 „Smart Fridge · Készletáttekintés", js/ui/app.js:868 „Meal Prep Studio" [VERIFIED]
  - Képernyőképek: `screenshots/positioning/coffee-390.webp`, `screenshots/positioning/shoppingoptimizer-390.webp`
- **Megoldás (PROPOSED):** A 03 §5.1 és §5.2 táblázata szerinti átnevezés a menüben, címben és h1-ben; „Készlet", „Napló", „Tervbe", „Időzítők" egységesen; nav/title/h1 egyezés teszttel védve.
- **Érintett fájlok:** `js/ui/app.js`, `js/ui/nav.js`, `js/ui/views/studios.js`, `tests/browser.cjs`
- **Érintett útvonalak:** `44 útvonal`
- **Felhasználói haszon:** Egyértelmű, magyar, következetes nyelv.
- **Bonyolultság:** S (0,5–1,5 nap) · technikai kockázat: low
- **Függőségek:** –
- **Elfogadási kritériumok:**
  - A 03 §5.1 felsorolt címkéi nem szerepelnek a felületen.
  - Minden útvonalon a nav-címke, a <title> és a h1 azonos fogalmat használ (teszt).
  - Anyanyelvi lektor átnézi.
- **Szükséges tesztek:** e2e: nav/title/h1 egyezés

### QW-21 – Alapértelmezett téma: „Rendszer szerint" a „Light" helyett

**Azonosító:** `SPH-0032` · **Prioritás:** P1 · **Súlyosság:** low · **Bizonyítási szint (probléma):** VERIFIED · **Jelenlegi állapot:** works_with_gaps (érettség 3)

- **Probléma:** Sötét módot használó rendszeren is világos téma nyílik meg.
- **Bizonyíték:**
  - 03-UX-AUDIT.md wf22: alapértelmezés „Light" [VERIFIED]
  - js/ui/store.js:27 theme: 'light' [VERIFIED]
- **Megoldás (PROPOSED):** Új felhasználóknál theme: system; a meglévő választás megmarad.
- **Érintett fájlok:** `js/ui/store.js`, `js/ui/app.js`
- **Érintett útvonalak:** `minden`
- **Felhasználói haszon:** Rendszerbeállításhoz igazodó első benyomás.
- **Bonyolultság:** XS (<= 0,5 nap) · technikai kockázat: low
- **Függőségek:** –
- **Elfogadási kritériumok:**
  - Új profilnál a prefers-color-scheme szerint választ.
  - Meglévő mentés témaválasztása változatlan.
- **Szükséges tesztek:** unit: defaults; e2e: színséma emuláció

### QW-22 – A heti terv sablon jellegének kimondása (nem naptári dátum)

**Azonosító:** `SPH-0033` · **Prioritás:** P1 · **Súlyosság:** medium · **Bizonyítási szint (probléma):** VERIFIED · **Jelenlegi állapot:** works_with_gaps (érettség 3)

- **Probléma:** A felhasználó dátumhoz kötött tervre számít, de a terv hétről hétre ismétlődő sablon.
- **Bizonyíték:**
  - 03-UX-AUDIT.md N9: a „Tervhez adom: Csütörtök" minden csütörtökre vonatkozik; a Hónap nézet a sablon ismétlése [VERIFIED]
  - js/ui/app.js:98-180 viewPlan/monthView; 10-DATA-ARCHITECTURE.md §5.7 [VERIFIED]
  - Képernyőképek: `screenshots/ux/wf08-plan-month.webp`
- **Megoldás (PROPOSED):** Rövid kimondás a tervbe tételkor és a Hónap nézetben („Heti sablon: minden héten ismétlődik"); a „Hónap" átnevezése „Naptár (sablon)"; hosszabb távon STR-10.
- **Érintett fájlok:** `js/ui/app.js`
- **Érintett útvonalak:** `#/terv`
- **Felhasználói haszon:** Félreértés megszüntetése a valódi dátumos terv megvalósításáig.
- **Bonyolultság:** XS (<= 0,5 nap) · technikai kockázat: low
- **Függőségek:** –
- **Elfogadási kritériumok:**
  - A tervbe tételi párbeszéd és a Hónap nézet rövid magyarázatot ad.
- **Szükséges tesztek:** e2e: szöveg jelenléte

### QW-23 – Konyha üres tervnél: hamis „A heti tervhez minden megvan" üzenet

**Azonosító:** `SPH-0034` · **Prioritás:** P1 · **Súlyosság:** low · **Bizonyítási szint (probléma):** VERIFIED · **Jelenlegi állapot:** broken (érettség 3)

- **Probléma:** Üres tervnél a Konyha azt állítja, hogy minden megvan.
- **Bizonyíték:**
  - 03-UX-AUDIT.md §5.4: üres tervnél az üzenet nem igaz; screenshots/ux/wfD-desktop-kitchen.webp [VERIFIED]
  - js/ui/views/kitchen.js [VERIFIED]
  - Képernyőképek: `screenshots/ux/wfD-desktop-kitchen.webp`, `screenshots/konyha/390x844/light.webp`
- **Megoldás (PROPOSED):** Üres terv esetén: „Még nincs heti terved" + Töltsd ki a hetet CTA; a „minden megvan" csak nem üres, teljesen fedett tervnél.
- **Érintett fájlok:** `js/ui/views/kitchen.js`
- **Érintett útvonalak:** `#/konyha`
- **Felhasználói haszon:** Igaz üres állapot, cselekvésre hív.
- **Bonyolultság:** XS (<= 0,5 nap) · technikai kockázat: low
- **Függőségek:** –
- **Elfogadási kritériumok:**
  - Üres tervnél nincs „minden megvan" üzenet, CTA van.
- **Szükséges tesztek:** e2e: Konyha üres állapot

### QW-24 – Szerkesztői helykitöltő a fotó nélküli receptekhez (a kártyák ~84%-ánál üres hatás)

**Azonosító:** `SPH-0035` · **Prioritás:** P1 · **Súlyosság:** medium · **Bizonyítási szint (probléma):** VERIFIED · **Jelenlegi állapot:** works_with_gaps (érettség 3)

- **Probléma:** A kártyák többsége fotótlan és „kitöltetlennek" hat, ami rontja a prémium-érzetet.
- **Bizonyíték:**
  - visual-findings.json VF-011: a terv- és konyhakártyák többsége csíkozott villa-kés placeholdert kap [VERIFIED]
  - src/css/20-components.css:87 .ph-none; 12-IMAGE-AUDIT.md §1: 835/1000 recept fotó nélkül [VERIFIED]
  - 06-COMPETITIVE-ANALYSIS.md §4/1 [PROPOSED]
  - Képernyőképek: `screenshots/terv/1440x900/light.webp`, `screenshots/receptek/390x844/light.webp`
- **Megoldás (PROPOSED):** Konyha/étkezés szerint színezett, monogramos vagy tipográfiai kártya (soha nem hamis ételfotó); az ételcsoport-emoji/ikon opcionális.
- **Érintett fájlok:** `src/css/20-components.css`, `js/ui/cards.js`
- **Érintett útvonalak:** `#/terv`, `#/konyha`, `#/receptek`
- **Felhasználói haszon:** Egységes, tudatos megjelenés fotó nélkül is.
- **Bonyolultság:** S (0,5–1,5 nap) · technikai kockázat: low
- **Függőségek:** –
- **Elfogadási kritériumok:**
  - Fotó nélküli kártyán nincs csíkozott ikon-placeholder; a kártya konyhaszínű tipográfiai háttérrel jelenik meg.
  - Kontraszt >= 4,5:1 a szövegre mindkét témában.
- **Szükséges tesztek:** vizuális: képernyőkép-összevetés; axe: color-contrast

### QW-25 – Hibás ételt mutató receptfotók eltávolítása (18 db, 9 teljesen más étel)

**Azonosító:** `SPH-0036` · **Prioritás:** P1 · **Súlyosság:** high · **Bizonyítási szint (probléma):** VERIFIED · **Jelenlegi állapot:** broken (érettség 3)

- **Probléma:** A recept neve és a képe eltér; halat vagy más alapanyagot mutató kép étrendi/allergén szempontból is félrevezető.
- **Bizonyíték:**
  - 12-IMAGE-AUDIT.md §4: 18 WRONG_DISH (VIZUÁLIS); az első 9 nem hasonló, hanem más étel/alapanyag (pl. sertesszuz-zoldbab: nyers zöldbab; tonhalsalata: tojássaláta) [VERIFIED]
  - screenshots/12-image-wrong-dish-duplicate.webp [VERIFIED]
  - data/recipes.json, data/recipes-extra.json img mezők [VERIFIED]
  - Képernyőképek: `screenshots/12-image-wrong-dish-duplicate.webp`
- **Megoldás (PROPOSED):** A 9 teljes eltérésű képet az img mezőből el kell távolítani (a placeholder lép a helyére); a 9 részleges eltérést szerkesztői döntéssel cserélni vagy elhagyni; a fájlok archiválhatók.
- **Érintett fájlok:** `data/recipes.json`, `data/recipes-extra.json`, `assets/img`, `tests/core.test.mjs`
- **Érintett útvonalak:** `#/receptek`, `#/recept/<id>`, `#/`
- **Felhasználói haszon:** Bizalom a tartalomban; nem hazudó vizuális réteg.
- **Bonyolultság:** S (0,5–1,5 nap) · technikai kockázat: low
- **Függőségek:** –
- **Elfogadási kritériumok:**
  - A 12-es dokumentum 18 WRONG_DISH azonosítója egyikén sincs hibás kép.
  - A core.test.mjs képfájl- és metaadat-tesztjei zöldek.
- **Szükséges tesztek:** unit: képmetaadat; vizuális: kártya-ellenőrzés

### QW-26 – Nem szabványos licenc-jelölésű 4 kép: ellenőrzés vagy eltávolítás

**Azonosító:** `SPH-0037` · **Prioritás:** P1 · **Súlyosság:** medium · **Bizonyítási szint (probléma):** VERIFIED · **Jelenlegi állapot:** unknown (érettség 2)

- **Probléma:** Bizonytalan felhasználási feltételű kép publikálása jogi kockázat.
- **Bizonyíték:**
  - 12-IMAGE-AUDIT.md §3: csirke-curry („Attribution"), toltott-cukkini („Copyrighted free use"), taco-salatalevelben („CC BY-SA 2.0 kr"), ital cosmopolitan [VERIFIED metaadat; forrás NOT_VERIFIED/BLOCKED]
  - data_audit.json img_licenses [VERIFIED]
- **Megoldás (PROPOSED):** A négy kép Commons-oldalának kézi ellenőrzése (hálózaton), dokumentált döntés; ha nem igazolható, kép eltávolítása.
- **Érintett fájlok:** `data/recipes-extra.json`, `data/drinks-extra.json`, `assets/img`
- **Érintett útvonalak:** `#/recept/<id>`, `#/bar`
- **Felhasználói haszon:** Jogi kockázat csökkentése.
- **Bonyolultság:** XS (<= 0,5 nap) · technikai kockázat: low
- **Függőségek:** –
- **Elfogadási kritériumok:**
  - Mind a 4 képnél dokumentált forrásoldal-ellenőrzés vagy eltávolítás.
  - A licenc-mező szabványos azonosítót használ.
- **Szükséges tesztek:** unit: licenc-mező érvényesség

### QW-27 – Napló: összecsúszó bejegyzéssorok és háromsoros dátumnavigáció (390 px)

**Azonosító:** `SPH-0038` · **Prioritás:** P1 · **Súlyosság:** medium · **Bizonyítási szint (probléma):** VERIFIED · **Jelenlegi állapot:** works_with_gaps (érettség 3)

- **Probléma:** A napló a napi használat egyik fő oldala, mégis olvashatatlan sorokat és terjedelmes navigációt mutat.
- **Bizonyíték:**
  - visual-findings.json VF-003: „eperrel1,00 adag", „Kávé tejjelkézzel beírva", dátumnav három sor [VERIFIED]
  - js/ui/app.js:204 viewLog; src/css/60-planner-kitchen-ai.css [VERIFIED]
  - screenshots/naplo/390x844/light-full.webp [VERIFIED]
  - Képernyőképek: `screenshots/naplo/390x844/light-full.webp`, `screenshots/positioning/naplo-390.webp`
- **Megoldás (PROPOSED):** Sor: név (egy sor, ellipsis) + metaadatok külön soron; dátumnavigáció egy sorban (←  Ma  →); emoji-ikon helyett Lucide.
- **Érintett fájlok:** `js/ui/app.js`, `src/css/60-planner-kitchen-ai.css`
- **Érintett útvonalak:** `#/naplo`
- **Felhasználói haszon:** Olvasható napló, kevesebb görgetés.
- **Bonyolultság:** S (0,5–1,5 nap) · technikai kockázat: low
- **Függőségek:** –
- **Elfogadási kritériumok:**
  - A bejegyzéssorokban a név és a mennyiség elkülönül, nincs szöveg-összecsúszás.
  - A dátumnavigáció egy sorban van 390 px-en.
- **Szükséges tesztek:** vizuális: képernyőkép-összevetés; e2e: napló betöltés

### QW-28 – Adatmentés láthatósága: storage.persist(), Mentés-horgony a Profilban, emlékeztető

**Azonosító:** `SPH-0041` · **Prioritás:** P1 · **Súlyosság:** medium · **Bizonyítási szint (probléma):** VERIFIED · **Jelenlegi állapot:** works_with_gaps (érettség 3)

- **Probléma:** Az egyetlen védelem (fájlmentés) rejtett, és a böngésző szűkös tárhelynél kiürítheti az adatokat.
- **Bizonyíték:**
  - 10-DATA-ARCHITECTURE.md §5.6: storage.persist() hiánya [VERIFIED]
  - 03-UX-AUDIT.md N10: a mentés a ~45 000 px-es Profil alján; #/profil/izles horgony van, mentésre nincs [VERIFIED]
  - js/ui/app.js:849, js/ui/app.js:1330 export [VERIFIED]
  - Képernyőképek: `screenshots/profil/390x844/light-full.webp`
- **Megoldás (PROPOSED):** navigator.storage.persist() kérése az első érdemi mentés után; #/profil/mentes horgony és a menüből link; 30 naponként finom emlékeztető a fájlmentésre.
- **Érintett fájlok:** `js/ui/app.js`, `js/ui/store.js`
- **Érintett útvonalak:** `#/profil`
- **Felhasználói haszon:** Kevesebb adatvesztés, könnyen megtalálható mentés.
- **Bonyolultság:** S (0,5–1,5 nap) · technikai kockázat: low
- **Függőségek:** –
- **Elfogadási kritériumok:**
  - A Profilban a Mentés szakasz horgonnyal közvetlenül elérhető.
  - persist() hívás megtörténik és az eredmény megjelenik a Profilban.
  - Az emlékeztető elhalasztható és kikapcsolható.
- **Szükséges tesztek:** e2e: horgony; unit: emlékeztető-logika

### QW-29 – Adagváltó: gyorsgombok és érthető kiindulás (2,25 adag, 8 koppintás)

**Azonosító:** `SPH-0042` · **Prioritás:** P1 · **Súlyosság:** low · **Bizonyítási szint (probléma):** VERIFIED · **Jelenlegi állapot:** works_with_gaps (érettség 3)

- **Probléma:** Az adag módosítása fárasztó, a 2,25 adag a háztartás-szorzóból ered, de nem magyarázott.
- **Bizonyíték:**
  - 03-UX-AUDIT.md wf06: ±0,25 lépés, 8 koppintás 2 adagnyi változáshoz; 2,25 kiindulás [VERIFIED]
  - screenshots/ux/wf06-servings-8taps.webp [VERIFIED]
  - Képernyőképek: `screenshots/ux/wf06-servings-8taps.webp`
- **Megoldás (PROPOSED):** 1/2/4/6 fős gyorsgombok; a „2 fő = 2,25 adag" magyarázat egy mondatban; lépés 0,5 a ±gombokon.
- **Érintett fájlok:** `js/ui/app.js`
- **Érintett útvonalak:** `#/recept/<id>`
- **Felhasználói haszon:** Gyors adagolás, érthető számok.
- **Bonyolultság:** S (0,5–1,5 nap) · technikai kockázat: low
- **Függőségek:** –
- **Elfogadási kritériumok:**
  - Egy koppintással beállítható a 4 fős adag.
  - A kiindulási adag oka látható.
- **Szükséges tesztek:** e2e: adag-gyorsgombok

### QW-30 – Automatikus terv: üresen maradt slotok jelzése és oka

**Azonosító:** `SPH-0049` · **Prioritás:** P2 · **Súlyosság:** low · **Bizonyítási szint (probléma):** VERIFIED · **Jelenlegi állapot:** missing (érettség 2)

- **Probléma:** A felhasználó nem tudja, miért maradtak lyukak a tervben.
- **Bizonyíték:**
  - 04-FUNCTIONAL-AUDIT.md F09: vegán profilnál 7/28 üres slot, jelzés nélkül [VERIFIED]
  - js/ui/app.js:123 viewPlan [VERIFIED]
  - Képernyőképek: `screenshots/terv/390x844/light.webp`
- **Megoldás (PROPOSED):** Toast + tervsávi összegzés: „7 étkezéshez nem találtunk a profilodnak megfelelő receptet (reggeli)"; link a szűrők módosításához.
- **Érintett fájlok:** `js/ui/app.js`, `js/core/plan.js`
- **Érintett útvonalak:** `#/terv`
- **Felhasználói haszon:** Átlátható tervezés.
- **Bonyolultság:** S (0,5–1,5 nap) · technikai kockázat: low
- **Függőségek:** –
- **Elfogadási kritériumok:**
  - Üres slot esetén az összegzés megnevezi az étkezést és az okot.
- **Szükséges tesztek:** e2e: vegán profil autoPlan

### QW-31 – Bevásárlólista: a „Listára" tett receptek legyenek láthatók és törölhetők a Listán

**Azonosító:** `SPH-0050` · **Prioritás:** P2 · **Súlyosság:** medium · **Bizonyítási szint (probléma):** VERIFIED · **Jelenlegi állapot:** partial (érettség 3)

- **Probléma:** A lista tartalmaz tételeket, amelyek forrását és eltávolítását a felhasználó nem találja.
- **Bizonyíték:**
  - 04-FUNCTIONAL-AUDIT.md F10 és §4.1: a listExtras receptek a Listán nem látszanak, csak a receptoldalon törölhetők [VERIFIED]
  - js/ui/app.js:783 viewList [VERIFIED]
  - Képernyőképek: `screenshots/lista/390x844/light.webp`
- **Megoldás (PROPOSED):** „Listán lévő receptek" szakasz a lista tetején eltávolítás gombbal és a tételek forrás-jelölésével.
- **Érintett fájlok:** `js/ui/app.js`
- **Érintett útvonalak:** `#/lista`
- **Felhasználói haszon:** Átlátható, kezelhető lista.
- **Bonyolultság:** S (0,5–1,5 nap) · technikai kockázat: low
- **Függőségek:** –
- **Elfogadási kritériumok:**
  - A listára tett recept megjelenik a Listán és onnan eltávolítható.
  - Az összesítés az eltávolítás után frissül.
- **Szükséges tesztek:** e2e: recept listára -> lista -> eltávolítás

### QW-32 – Meal Prep: a közös bevásárlási aggregációt használja (a listára tett receptekkel)

**Azonosító:** `SPH-0051` · **Prioritás:** P2 · **Súlyosság:** medium · **Bizonyítási szint (probléma):** VERIFIED · **Jelenlegi állapot:** partial (érettség 2)

- **Probléma:** A Meal Prep és a Lista eltérő számokat ad ugyanarra a hétre.
- **Bizonyíték:**
  - 04-FUNCTIONAL-AUDIT.md F12 és §3.7: mealprepMentionsExtra=false (probe) [VERIFIED]
  - js/ui/app.js:853 viewMealPrep saját aggregáció [VERIFIED]
- **Megoldás (PROPOSED):** A Meal Prep a shoppingList()/weekPlan() kimenetére épül; a megjelenítés adag- és tárolási nézet.
- **Érintett fájlok:** `js/ui/app.js`, `js/core/shopping.js`
- **Érintett útvonalak:** `#/mealprep`, `#/lista`
- **Felhasználói haszon:** Egyetlen igazság a heti mennyiségekre.
- **Bonyolultság:** S (0,5–1,5 nap) · technikai kockázat: low
- **Függőségek:** `SPH-0045`
- **Elfogadási kritériumok:**
  - A Meal Prep és a Lista azonos alapanyag-mennyiségeket mutat azonos állapotban (teszt).
- **Szükséges tesztek:** unit: aggregáció-egyezés

### QW-33 – Service worker: „Új verzió elérhető" és „Offline" jelzés

**Azonosító:** `SPH-0064` · **Prioritás:** P2 · **Súlyosság:** low · **Bizonyítási szint (probléma):** VERIFIED · **Jelenlegi állapot:** missing (érettség 0)

- **Probléma:** Az új verzió a következő betöltéskor él; a felhasználó nem tudja, hogy offline vagy elavult.
- **Bizonyíték:**
  - 14-PERFORMANCE-AUDIT.md §5: nincs frissítés-értesítés; visual-findings.json VF-012: nincs offline-jelzés [VERIFIED/INFERRED]
  - js/ui/app.js:1641 SW regisztráció [VERIFIED]
  - sw.js skipWaiting + clients.claim [VERIFIED]
  - Képernyőképek: `screenshots/_allapotok/offline/receptek-390x844-light.webp`
- **Megoldás (PROPOSED):** Diszkrét sáv: „Új verzió elérhető – Frissítés"; „Offline vagy" státusz; a frissítés megerősítésre történik (nem tör meg futó főzést).
- **Érintett fájlok:** `js/ui/app.js`, `sw.js`
- **Érintett útvonalak:** `minden`
- **Felhasználói haszon:** Ellenőrizhető frissülés, őszinte offline állapot.
- **Bonyolultság:** S (0,5–1,5 nap) · technikai kockázat: medium
- **Függőségek:** –
- **Elfogadási kritériumok:**
  - Új SW-verzió telepítésekor megjelenik a frissítés-értesítés.
  - Offline állapotban jelzés látszik; aktív főzés közben nincs automatikus újratöltés.
- **Szükséges tesztek:** e2e: SW frissítés (https helyi szerverrel); NOT_VERIFIED: éles GitHub Pages viselkedés

### QW-34 – Halott kód és árva útvonalak törlése (viewPremiumLab, dailyOffers, #/academy)

**Azonosító:** `SPH-0067` · **Prioritás:** P2 · **Súlyosság:** low · **Bizonyítási szint (probléma):** VERIFIED · **Jelenlegi állapot:** dead_code (érettség 1)

- **Probléma:** A tesztelt logika nem az, ami fut; a halott kód félrevezeti a fejlesztőt.
- **Bizonyíték:**
  - 04-FUNCTIONAL-AUDIT.md §3.9, F47, F40: dailyOffers halott (egyetlen import js/ui/app.js:11), viewPremiumLab bent maradt (js/ui/app.js:872), #/academy árva (js/ui/app.js:1039) [VERIFIED]
  - js/core/offers.js:12; js/ui/app.js:11 [VERIFIED]
- **Megoldás (PROPOSED):** viewPremiumLab törlése; dailyOffers bekötése a hero-ajánlóba vagy törlése a tesztjével; #/academy -> #/akademia átirányítás.
- **Érintett fájlok:** `js/ui/app.js`, `js/core/offers.js`, `tests/core.test.mjs`
- **Érintett útvonalak:** `#/academy`
- **Felhasználói haszon:** Kisebb, őszinte kódbázis.
- **Bonyolultság:** S (0,5–1,5 nap) · technikai kockázat: low
- **Függőségek:** –
- **Elfogadási kritériumok:**
  - grep: nincs viewPremiumLab; dailyOffers vagy bekötött, vagy nincs.
  - #/academy a #/akademia-ra irányít.
- **Szükséges tesztek:** e2e: átirányítás; unit: ajánló

### QW-35 – /v1/status szűkítése (import-hosztlista hitelesítés nélkül)

**Azonosító:** `SPH-0071` · **Prioritás:** P2 · **Súlyosság:** low · **Bizonyítási szint (probléma):** VERIFIED · **Jelenlegi állapot:** works_with_gaps (érettség 3)

- **Probléma:** Szükségtelen információ-kiadás.
- **Bizonyíték:**
  - 11-AI-INFRASTRUCTURE-AUDIT.md §2, §5.9: a /v1/status hitelesítés nélkül adja az import-hosztlistát [VERIFIED]
  - worker/index.mjs [VERIFIED]
- **Megoldás (PROPOSED):** Csak képesség-jelzők (ai, sync, import: bool); a hosztlista hitelesített végpontra.
- **Érintett fájlok:** `worker/index.mjs`, `tests/cloud.test.mjs`
- **Érintett útvonalak:** `#/online`
- **Felhasználói haszon:** Kisebb támadási felület.
- **Bonyolultság:** XS (<= 0,5 nap) · technikai kockázat: low
- **Függőségek:** –
- **Elfogadási kritériumok:**
  - A /v1/status válasz nem tartalmaz hosztlistát; a kliens változatlanul működik.
- **Szükséges tesztek:** Worker unit

### QW-36 – Árva kép törlése és a caprese duplikált kép feloldása

**Azonosító:** `SPH-0090` · **Prioritás:** P4 · **Súlyosság:** low · **Bizonyítási szint (probléma):** VERIFIED · **Jelenlegi állapot:** works_with_gaps (érettség 3)

- **Probléma:** Két különböző recept ugyanazt a fotót mutatja; árva fájl növeli a repót.
- **Bizonyíték:**
  - 12-IMAGE-AUDIT.md §2: caprese-csirke és caprese-nyars azonos md5; árva ital-uborkas-limonade.webp [VERIFIED]
  - data_audit.json img_orphans [VERIFIED]
  - Képernyőképek: `screenshots/12-image-wrong-dish-duplicate.webp`
- **Megoldás (PROPOSED):** A duplikáció-teszt kiterjesztése tartalom-hash-re; az egyik caprese kép eltávolítása/cseréje; az árva fájl törlése.
- **Érintett fájlok:** `assets/img`, `data/recipes-extra.json`, `tests/core.test.mjs`
- **Érintett útvonalak:** `#/recept/caprese-csirke`, `#/recept/caprese-nyars`
- **Felhasználói haszon:** Tisztább adat.
- **Bonyolultság:** XS (<= 0,5 nap) · technikai kockázat: low
- **Függőségek:** –
- **Elfogadási kritériumok:**
  - A teszt md5-alapon is buktat azonos képfájlt két rekordon.
  - Nincs árva képfájl.
- **Szükséges tesztek:** unit: kép md5

### QW-37 – README és app ugyanazt mondja (a README első mondata még a régi étkezéstervező)

**Azonosító:** `SPH-0092` · **Prioritás:** P4 · **Súlyosság:** low · **Bizonyítási szint (probléma):** VERIFIED · **Jelenlegi állapot:** works_with_gaps (érettség 3)

- **Probléma:** Az első találkozás (README, store-leírás) más terméket ígér, mint az app.
- **Bizonyíték:**
  - 01-PRODUCT-AUDIT.md észrevétel 1: README.md 1. sor vs. home-390.png [VERIFIED]
  - README.md:1 [VERIFIED]
  - Képernyőképek: `screenshots/positioning/home-390.webp`
- **Megoldás (PROPOSED):** A README első bekezdése a 01-es dokumentum pozicionálási mondata szerint; a funkciólista és a képernyőképek frissítése.
- **Érintett fájlok:** `README.md`
- **Érintett útvonalak:** `–`
- **Felhasználói haszon:** Következetes termékígéret.
- **Bonyolultság:** XS (<= 0,5 nap) · technikai kockázat: low
- **Függőségek:** –
- **Elfogadási kritériumok:**
  - A README első mondata a jóváhagyott pozicionálást tartalmazza.
- **Szükséges tesztek:** szöveg-lektorálás

### QW-38 – Fraunces serif: használat vagy eltávolítás (126 KB, ~16 elemen látszik)

**Azonosító:** `SPH-0093` · **Prioritás:** P4 · **Súlyosság:** low · **Bizonyítási szint (probléma):** VERIFIED · **Jelenlegi állapot:** works_with_gaps (érettség 3)

- **Probléma:** Egy nehéz betűtípus, amely alig látszik; a típus-hierarchia nem használja ki.
- **Bizonyíték:**
  - visual-findings.json VF-005: 126 KB (2 woff2), ~16 mért elemen jelenik meg [VERIFIED]
  - src/css/00-tokens.css:5-8 [VERIFIED]
- **Megoldás (PROPOSED):** Döntés: display/h1 szinten következetes használat a 02 §3.1 skála szerint, vagy eltávolítás (−126 KB).
- **Érintett fájlok:** `src/css/00-tokens.css`, `src/css/40-cards-home.css`, `assets/fonts`
- **Érintett útvonalak:** `minden`
- **Felhasználói haszon:** Tudatos tipográfia vagy kisebb letöltés.
- **Bonyolultság:** XS (<= 0,5 nap) · technikai kockázat: low
- **Függőségek:** –
- **Elfogadási kritériumok:**
  - A Fraunces vagy minden h1/display szinten szerepel, vagy a font nincs betöltve.
- **Szükséges tesztek:** vizuális; perf: betűtípus-kérések

### QW-39 – A „--faint" és az accent szöveg-használatának szabályozása világos témán

**Azonosító:** `SPH-0094` · **Prioritás:** P4 · **Súlyosság:** low · **Bizonyítási szint (probléma):** VERIFIED · **Jelenlegi állapot:** works_with_gaps (érettség 3)

- **Probléma:** Kis szövegek alacsony kontraszttal (WCAG 1.4.3 4,5:1 alatt) használhatók.
- **Bizonyíték:**
  - visual-findings.json VF-007: --faint 3,04:1, accent #d85d39 a háttéren 3,60:1, fehér az accent-en 3,79:1; a tools/contrast.py nem ellenőrzi [VERIFIED]
  - src/css/00-tokens.css:12,16 [VERIFIED]
- **Megoldás (PROPOSED):** --faint csak ikonra/nem-szövegre; szöveghez --muted; a contrast.py bővítése a faint/accent párokra és tiltás szövegen.
- **Érintett fájlok:** `src/css/00-tokens.css`, `tools/contrast.py`
- **Érintett útvonalak:** `minden`
- **Felhasználói haszon:** Kontraszt-biztos szövegek.
- **Bonyolultság:** XS (<= 0,5 nap) · technikai kockázat: low
- **Függőségek:** –
- **Elfogadási kritériumok:**
  - A contrast.py minden szöveges párra >= 4,5:1; a faint nincs szöveg-osztályban.
- **Szükséges tesztek:** tools/contrast.py

### QW-40 – Címsor-sorrend (Élmények) és egyedi régió-nevek (Pro)

**Azonosító:** `SPH-0095` · **Prioritás:** P4 · **Súlyosság:** low · **Bizonyítási szint (probléma):** VERIFIED · **Jelenlegi állapot:** works_with_gaps (érettség 3)

- **Probléma:** Képernyőolvasós navigációs zavar két oldalon.
- **Bizonyíték:**
  - 13-ACCESSIBILITY-AUDIT.md A4 (heading-order, #/elmeny), A5 (landmark-unique, #/pro) [VERIFIED]
  - screenshots/elmeny/390x844/light-full.webp [VERIFIED]
  - Képernyőképek: `screenshots/elmeny/390x844/light-full.webp`
- **Megoldás (PROPOSED):** h2 az Élmények kártyacsoportok előtt; a Pro táblázatok egyedi aria-label-t kapnak.
- **Érintett fájlok:** `js/ui/views/studios.js`
- **Érintett útvonalak:** `#/elmeny`, `#/pro`
- **Felhasználói haszon:** Kisebb a11y-adósság.
- **Bonyolultság:** XS (<= 0,5 nap) · technikai kockázat: low
- **Függőségek:** –
- **Elfogadási kritériumok:**
  - axe heading-order és landmark-unique 0 találat.
- **Szükséges tesztek:** axe

### QW-41 – Mobil tabsor-feliratok 11 px-ről legalább 12 px-re

**Azonosító:** `SPH-0096` · **Prioritás:** P4 · **Súlyosság:** low · **Bizonyítási szint (probléma):** VERIFIED · **Jelenlegi állapot:** works_with_gaps (érettség 3)

- **Probléma:** Apró feliratok kisebb látású felhasználóknak.
- **Bizonyíték:**
  - 13-ACCESSIBILITY-AUDIT.md A6; src/css/30-shell.css:14 [VERIFIED]
- **Megoldás (PROPOSED):** font-size >= 12 px, a feliratok rövidítése, hogy beférjenek 320 px-en.
- **Érintett fájlok:** `src/css/30-shell.css`
- **Érintett útvonalak:** `mobil minden oldal`
- **Felhasználói haszon:** Jobb olvashatóság.
- **Bonyolultság:** XS (<= 0,5 nap) · technikai kockázat: low
- **Függőségek:** –
- **Elfogadási kritériumok:**
  - A tabsor feliratai >= 12 px; 320 px-en nem csonkul.
- **Szükséges tesztek:** vizuális 320 px

### QW-42 – Mikroszöveg-javítások (tükörfordítások, E/1, fejlesztői szóhasználat)

**Azonosító:** `SPH-0098` · **Prioritás:** P4 · **Súlyosság:** low · **Bizonyítási szint (probléma):** VERIFIED · **Jelenlegi állapot:** works_with_gaps (érettség 3)

- **Probléma:** Idegenül ható vagy fejlesztői megfogalmazások rontják a hangot.
- **Bizonyíték:**
  - 03-UX-AUDIT.md §5.3–5.4: „Fogyaszd felelősséggel.", „Segíts megmenteni ezt az ételt.", „Nem fér bele a profilodba.", „A menüt elmentettem.", „Szerver nincs bekötve" [VERIFIED/INFERRED]
  - js/ui/app.js:731; js/ui/views/ai.js:15; js/ui/app.js:472 [VERIFIED]
- **Megoldás (PROPOSED):** A 03 §5.3 javaslatai szerinti szövegcserék és hibaüzenetek javítási útmutatóval; anyanyelvi lektor.
- **Érintett fájlok:** `js/ui/app.js`, `js/ui/views/ai.js`, `js/ui/cloud-studio.js`
- **Érintett útvonalak:** `több`
- **Felhasználói haszon:** Egységes, természetes magyar hang.
- **Bonyolultság:** XS (<= 0,5 nap) · technikai kockázat: low
- **Függőségek:** –
- **Elfogadási kritériumok:**
  - A 03 §5.3 felsorolt szövegei lecserélve; lektor jóváhagyta.
- **Szükséges tesztek:** szöveg-lektorálás

### QW-43 – Képgyorsítótár korlátja (LRU, max N MB)

**Azonosító:** `SPH-0102` · **Prioritás:** P4 · **Súlyosság:** low · **Bizonyítási szint (probléma):** INFERRED · **Jelenlegi állapot:** works_with_gaps (érettség 3)

- **Probléma:** Több ezer képnél a gyorsítótár korlátlanul nő.
- **Bizonyíték:**
  - 14-PERFORMANCE-AUDIT.md §5: a képgyorsítótárnak nincs felső korlátja; ma <= ~18 MB [INFERRED a kódból]
  - sw.js [VERIFIED]
- **Megoldás (PROPOSED):** LRU-kiürítés 60–100 MB felett.
- **Érintett fájlok:** `sw.js`, `build.py`
- **Érintett útvonalak:** `minden`
- **Felhasználói haszon:** Biztonságos tárhelyhasználat.
- **Bonyolultság:** S (0,5–1,5 nap) · technikai kockázat: low
- **Függőségek:** –
- **Elfogadási kritériumok:**
  - A gyorsítótár mérete a korlát alatt marad szintetikus 2000 képes teszten.
- **Szükséges tesztek:** offline: SW teszt

## 4. Amit szándékosan nem tettünk ide

| Jelölt | Miért nem gyors nyereség | Hol van |
|---|---|---|
| Receptek mint tab (N1) | Navigációs átépítés, aliasok és regressziós tesztek; M | 16 STR-03 |
| Ingredient-notes lusta betöltésén túli adat-szétbontás | Build- és SW-változás, 25 modul-kérés | 16 STR-07 |
| Kamra/Profil 1000 jelölőnégyzet cseréje | Új kiválasztó-komponens, M | 16 STR-13 |
| Időzítők egységesítése | Architektúra (két rendszer összevonása), M | 16 STR-11 |
| 18 hibás fotó **cseréje** | A gyors rész az eltávolítás (QW); a cserefotó tartalmi munka | 16 STR-17 |
| Allergén-kimenet utóellenőrzése az AI-n | Katalógus-megfeleltetés, M; a szerver ma nincs bekötve | 16 STR-16 |

## 5. Nem ellenőrizhető / korlátok

- A becsült ráfordítások tervezői becslések, nem mért értékek; nincs fejlesztői sebesség-adat a repóhoz (INFERRED).
- A felhasználói haszon-állítások a feltárt hibákból következnek; felhasználói teszt nem történt (NOT_VERIFIED).
- Mobil-érintéses és képernyőolvasós hatás valós eszközön nem ellenőrzött (a 13-as dokumentum szerint).
- A QW-sorszámok a 18-as JSON `roadmapReferences` mezőjében `15:QW-nn` formában is szerepelnek, a prioritás szerinti rendezésben.
