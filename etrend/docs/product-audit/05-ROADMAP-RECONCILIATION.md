# 05 – Roadmap-egyeztetés (1–200)

Dátum: 2026-12-10. Állapot: `etrend/` @ `295d682`.

## 1. Mi áll rendelkezésre (és mi nem)

**Forráskeresés (VERIFIED):** átnézve: `etrend/README.md`, `etrend/docs/*.md` (TERVEK, PREMIUM-AUDIT, BOVITES, REDESIGN-RELEASE, UX-ARCHITECTURE, DESIGN-*), a repó-gyökér `README.md`/`AGENTS.md`/`docs/`, a git log (202 commit, köztük az `etrend` útvonalon "WIP: ... features 14–20", "studios 39–50"), a kód (`js/`) és a CI.

**Eredmény:**
- **A specifikáció a 1–50. tételekhez létezik**, kizárólag másodlagos formában: `etrend/docs/PREMIUM-AUDIT.md` "A #163-as fejlesztési terv pontjai a Premium kiadást követő bővítéssel" és az állapotuk (Ellenőrzött / Részleges / Kód és teszt kész). Az eredeti GitHub issue (#163) **nem érhető el** (BLOCKED: nincs hálózat/GitHub-hozzáférés), ezért a tétel "célja" a PREMIUM-AUDIT megnevezéséből és a kódból következtetett (INFERRED), nem az eredeti szövegből.
- **Az 51–200. tételekhez a repóban nincs specifikáció: `unavailable`.** Sem lista, sem tracker, sem commit-üzenet, sem kód-hivatkozás nem utal 50 feletti sorszámra (a git log a legmagasabb hivatkozott tétele 50). Nem találtam ki tételeket.
- Hivatkozott, de nem csatolt: a TERVEK.md az #154, #155, #156, #157 PR-ekre hivatkozik (tárolási határok, receptlap, szakácskönyv-import, receptlap-műveletek); ezek tartalma innen nem olvasható.

**Egyeztetési módszer:** minden 1–50 tételnél a PREMIUM-AUDIT "dokumentált állapotát" a kóddal, a tesztekkel, a saját bejárással (`audit/crawl.cjs`, `audit/probe.cjs`) és a mért adatokkal (`audit/engine.mjs`, `e2.mjs`, `e3.mjs`) vetettem össze. A gépi változat: `scratchpad/audit/features.json` -> `roadmap.items`.

## 2. Összkép (1–50)

| Művelet | Db | Tételek |
|---|---|---|
| KEEP | 11 | 1, 2, 5, 6, 7, 9, 14, 20, 23, 27, 30 |
| IMPROVE | 9 | 4, 8, 10, 13, 19, 24, 25, 31, 35 |
| COMPLETE | 3 | 3, 11, 47 |
| MERGE_WITH_OTHER_FEATURE | 15 | 12, 15, 16, 32, 33, 36, 38, 39, 40, 41, 42, 43, 44, 46, 50 |
| REDESIGN | 3 | 18, 34, 49 |
| REFACTOR | 1 | 22 |
| REPLACE | 1 | 45 |
| REMOVE_FROM_NAVIGATION | 1 | 48 |
| DEFER | 6 | 17, 21, 26, 28, 29, 37 |

**A dokumentált és az ellenőrzött állapot eltérései:**
- **Ténylegesen eltérő (a dokumentum szerint "Ellenőrzött", a kód szerint gyengébb):** 12 (Meal Prep nem számolja a listára tett recepteket), 13 (nincs fogyasztás), 19 (profilt megkerülő helyettesítés, részletek: 04 §3.4a), 22 (időzítők elvesznek), 31 (Chef Mode vége nem naplóz), 32/33/34/36/38/42/43/44/50 ("Ellenőrzött", de szűrt lista vagy duplikátum), 16 (a stúdió kód halott).
- **Ellenőrzött szám-eltérés (a dokumentum elavult):** 4. tétel a "138 alapanyag"-ot említi, a valós 1000; a 2. tétel 200 italt, a valós 600 (a dokumentum maga megjegyzi).
- **Megerősített:** 1, 2, 5, 6, 7, 9, 10, 14, 20, 23, 24, 25, 27, 30 (a megjegyzett korlátokkal); az "Kód és teszt kész, éles bekötés hátravan" tételek (11, 26, 28, 29, 37) a kódban és unit-tesztekben megvannak, élő próba nincs.

## 3. Tételenként (1–50)

Oszlopok: Dokumentált = PREMIUM-AUDIT; Ellenőrzött = ezen audit; Megvalósítás = mi van a kódban; Belépés = hol érhető el; Tesztek = automata lefedettség; Hátralévő = amit a tétel még igényel; Művelet.

| # | Tétel | Dokumentált állapot | Ellenőrzött állapot | Megvalósítás / fájl | Belépés | Tesztek | Hátralévő | Művelet |
|---|---|---|---|---|---|---|---|---|
| 1 | 1000 egyedi recept | Ellenőrzött | CONFIRMED | data/recipes.json + recipes-extra.json = 1000 recept, 23 konyha, 0 lépés nélküli, 0 azonos névpár/összetevőlista; 1 receptpár Jaccard>=0.85 (`etrend/data/recipes*.json`) | `#/receptek` | unit: core.test.mjs:19,30 | Közeli ízváltozatok szerkesztői átnézése; fotók (lásd 3.) | **KEEP** |
| 2 | 200 ital és koktél (azóta 600) | Ellenőrzött | CONFIRMED (600) | data/drinks.json + drinks-extra.json; 600 egyedi név; kind: koktel|mentes; light változat nem lehet kalóriásabb (0 eltérés) (`etrend/data/drinks*.json`) | `#/bar` | unit: core.test.mjs:224 | Hozzávalók szabad szövegek; nincs bor/sör/tea | **KEEP** |
| 3 | Licencelt receptfotók | Részleges | CONFIRMED részleges | 165/1000 recepten img (16,5%); 128 videólink, ebből 56 konkrét cím; Wikimedia-forrásmegjelölés (`etrend/assets/img (199 fájl, 18 MB)`) | `receptkártya, receptoldal` | unit: core.test.mjs:49 | 835 recept fotó nélkül; fotó-források jogi átnézése | **COMPLETE** |
| 4 | Alapanyag-adatbázis bővítése | Ellenőrzött (138 db) | FRISSEBB: 1000 db; a dokumentum elavult | 1000 alapanyag leírással (ingredient-notes.json 1000); kcal-makró konzisztencia: 0 kiugró (25%/35 kcal tűréssel) (`etrend/data/ingredients.json, ingredient-notes.json`) | `#/akademia, #/kamra` | unit: core.test.mjs:336 | 862 alapanyag egyetlen receptben sem szerepel: nincs integrálva a recept-motorba; PREMIUM-AUDIT.md frissítendő | **IMPROVE** |
| 5 | Duplikációszűrés | Ellenőrzött | CONFIRMED | Azonosító, ékezetfüggetlen név, rendezett összetevőlista egyedi (`core.test.mjs:19`) | `—` | unit | Közeli (hasonló, nem azonos) változatok nem szűrtek | **KEEP** |
| 6 | Tápérték-validáció | Ellenőrzött | CONFIRMED | Receptmakrók számoltak (macrosOf), ismeretlen alapanyagra hibát dob; kcal min 75/medián 406/max 961 (`js/core/nutrition.js`) | `mindenhol` | unit core.test.mjs:67 | Rost nincs a kcal-ban a recept szintjén ellenőrizve; alapanyag-érték forrása nincs hivatkozva (általános táblázati) | **KEEP** |
| 7 | Két váltható téma | Ellenőrzött | CONFIRMED | Light/Noir/Rendszer, appbar gomb + Profil (`app.js applyTheme`) | `appbar` | e2e + tools/contrast.py | — | **KEEP** |
| 8 | Mobil navigáció | Ellenőrzött | CONFIRMED, javítandó | Alsó tabsáv 4 + Még; 5 tematikus stúdió és #/academy nem érhető el a navból (`js/ui/nav.js`) | `alsó sáv` | e2e | Árva/mély útvonalak; két "Még" szint | **IMPROVE** |
| 9 | Prémium receptkártyák | Ellenőrzött | CONFIRMED | recipeCard: fotó/helykitöltő, konyha, idő, makró, kedvenc (`js/ui/cards.js`) | `katalógus` | e2e | — | **KEEP** |
| 10 | Kereső és intelligens szűrők | Ellenőrzött | CONFIRMED, korlátozott | Név+alapanyag+konyha, ékezetfüggetlen, 1 elütés; szűrők: étkezés, idő, címke, kamra, kedvenc (`app.js:259-300`) | `#/receptek` | e2e | Nincs relevancia-rangsor, nincs szinonima/alapanyag-kizárás ("... nélkül") | **IMPROVE** |
| 11 | AI-séf | Kód és teszt kész | CONFIRMED: helyi szabálymotor működik; szerveres rész nincs bekötve | views/ai.js (helyi) + cloud-studio/worker (szerver); backend.json origin=null (`js/ui/views/ai.js; worker/`) | `#/ai, #/online` | e2e (helyi) + unit (Worker) | Szerver telepítés, élő szolgáltatói próba (NOT_VERIFIED) | **COMPLETE** |
| 12 | Meal Prep Studio | Ellenőrzött | RÉSZLEGES | Heti adag- és alapanyagösszesítés, saját aggregáció; listExtras kimarad (`app.js:853`) | `#/mealprep` | e2e betöltés | Egyesítés a shoppingList-tel; tárolás/hűtés/sorrend | **MERGE_WITH_OTHER_FEATURE** |
| 13 | Smart Fridge | Ellenőrzött | RÉSZLEGES | Gramm + lejárat, rangsor, lista-levonás; nincs fogyasztás főzéskor (`app.js:735`) | `#/kamra` | e2e + unit | Levonás főzés/napló után; hely; lejárat-emlékeztető | **IMPROVE** |
| 14 | Cocktail Lab | Ellenőrzött | CONFIRMED | Bár: keresés, szűrés, napló, könnyítés, kóstoló (`app.js:707`) | `#/bar` | e2e | Strukturált hozzávalók; lapozás | **KEEP** |
| 15 | Party & Hosting | Ellenőrzött | RÉSZLEGES, szétszórt | Vendégmenü (menuk), bulikalkulátor (bar), Restaurant at Home (etterem) (`menus.js, party.js`) | `#/menuk, #/bar, #/etterem` | unit + e2e részben | Egységes "vendégség" munkafolyamat (menü+ital+lista+idővonal) | **MERGE_WITH_OTHER_FEATURE** |
| 16 | Fitness Kitchen | Ellenőrzött | ÁTALAKULT: önálló stúdió nincs | A régi viewPremiumLab() halott kód; maradt: fitnesz konyha, Fitnesz fókuszmód, fitnessMeal szűrő az autoPlanben (`app.js:872 (dead)`) | `Kezdőlap fókuszmód` | unit core.test.mjs:326 | Önálló belépési pont/dokumentáció egyeztetése; halott kód törlése | **MERGE_WITH_OTHER_FEATURE** |
| 17 | Gasztronómiai világatlasz | Részleges | CONFIRMED részleges | Konyhánkénti katalógus, országmenük; nincs térkép, nincs konyhaleírás (`core/cuisines.js; cards.js cuisineCard`) | `#/receptek, kezdőlap` | e2e | Térkép/leírás | **DEFER** |
| 18 | Heti költségoptimalizálás | Részleges | CONFIRMED részleges | Heti költségbecslés; Budget Chef csak rendez; nincs optimalizáló (`app.js:1003; plan.js`) | `#/budgetchef` | none (Budget Chef) | autoPlan költségtag + cél: ár/makró | **REDESIGN** |
| 19 | Alapanyag-helyettesítés | Részleges | RÉSZLEGES + KOCKÁZAT | Receptoldal és AI: kcal/fehérje hasonlóság + allergén-részhalmaz; profilszűrők (vegetáriánus, sertésmentes, vérnyomás, köszvény) nincsenek figyelembe véve: probe: vegetáriánus+sertésmentes profilnál "Csirkemellfilé → Főtt sonka, Bölényhús" (`app.js:427; views/ai.js:~75`) | `recept, AI-séf` | none | Profil-/flag-szűrés, alkalmazás a receptre (makró újraszámolás) | **IMPROVE** |
| 20 | Intelligens adagkalkulátor | Ellenőrzött | CONFIRMED | Adagváltó, háztartás-share, "Adag igazítása" (fitshare) (`app.js serv/fitshare`) | `receptoldal, profil` | e2e | Nincs per-fő célból számolt javaslat a tervben | **KEEP** |
| 21 | Hangvezérelt főzőmód | Részleges | CONFIRMED részleges | speechSynthesis hu-HU + SpeechRecognition egy parancs/indítás (`app.js:1647`) | `főzőmód` | e2e (parancs-kezelés) | Élő mikrofon NOT_VERIFIED | **DEFER** |
| 22 | Párhuzamos időzítők | Ellenőrzött | RÉSZLEGES | Memóriaidőzítők + külön cookDraft időzítő; újratöltéskor elvesznek; nincs hang/rezgés (`app.js:894`) | `#/idozitok` | e2e | Egységes, perzisztens, értesítő (Notification/hang/rezgés) időzítő | **REFACTOR** |
| 23 | Saját szakácskönyvek | Ellenőrzött | CONFIRMED | Max 50 könyv, mentés localStorage-ban (`app.js:959`) | `#/szakacskonyvek` | none (UI) | UI-teszt | **KEEP** |
| 24 | Szezonális ajánlók | Ellenőrzött | CONFIRMED, vékony adat | ~20 kézzel írt alapanyag-azonosító havonta (`core/offers.js`) | `#/szezon` | unit | Szezonlista bővítése 1000 alapanyagra | **IMPROVE** |
| 25 | Étel–ital párosítás | Ellenőrzött | CONFIRMED, szabályalapú | Fix ~14 ital + konyhánkénti szöveg (`core/drinks.js`) | `recept, menü` | unit | Íz/alap-alapú párosítás; bor/sör/tea | **IMPROVE** |
| 26 | URL-import | Kód és teszt kész | CONFIRMED kód; élő bekötés nincs | Worker JSON-LD import; UI-ban alapanyag-párosítás (`worker/recipe.mjs; cloud-studio.js`) | `#/online` | unit | Worker deploy, IMPORT_HOSTS | **DEFER** |
| 27 | Saját ételfotók | Ellenőrzött | CONFIRMED, UI-teszt nélkül | IndexedDB; export nem tartalmazza (`ui/drink-photos.js`) | `receptoldal, bár` | none (UI) | UI-teszt; export a fotókkal | **KEEP** |
| 28 | Felhőszinkron | Kód és teszt kész | CONFIRMED kód; élő bekötés nincs | AES-GCM, HKDF, verziózás (`core/cloud.js`) | `#/online` | unit cloud.test.mjs | Deploy, háttérszinkron, napló/kedvencek kezelése | **DEFER** |
| 29 | Közös háztartási profil | Kód és teszt kész | CONFIRMED kód; élő bekötés nincs | Kód alapú megosztás a Workeren át (`core/cloud.js`) | `#/kozosseg` | unit | Valós többeszközös próba NOT_VERIFIED | **DEFER** |
| 30 | Tablet és desktop | Ellenőrzött | CONFIRMED (Chromium) | browser.cjs 1280/390, túlcsordulás-ellenőrzés; valós eszköz nincs (`styles.css`) | `—` | e2e | iOS/Android valós eszköz NOT_VERIFIED | **KEEP** |
| 31 | Chef Mode | Ellenőrzött | RÉSZLEGES | Lépések, piszkozat, időzítő; "Kész" nem naplóz/nem von le (`app.js:515,1184`) | `főzőmód` | e2e | Főzés→napló→kamra→értékelés lánc | **IMPROVE** |
| 32 | SPARHELT Magazin | Ellenőrzött | VÉKONY | 4 szűrt sín (`app.js:982`) | `#/magazin` | e2e betöltés | Valódi szerkesztői gyűjtemények vagy összevonás a katalógus gyűjteményeivel | **MERGE_WITH_OTHER_FEATURE** |
| 33 | Restaurant at Home | Ellenőrzött | DUPLIKÁTUM | Szabad 3 fogásos kalkulátor, nem menthető (`app.js:987`) | `#/etterem` | none | Összevonás az Országmenükkel | **MERGE_WITH_OTHER_FEATURE** |
| 34 | Food Match | Ellenőrzött | RÉSZLEGES | Fix 30 recept, egy eszközön (`app.js:1007`) | `#/foodmatch` | none | Profil-egyesítés, tervbe küldés, UI-teszt | **REDESIGN** |
| 35 | Home Bar | Részleges | CONFIRMED részleges | Csak az italalap jelölése (`app.js:1005`) | `#/homebar` | none | Hozzávaló-szintű készlet | **IMPROVE** |
| 36 | Gasztroútlevél | Ellenőrzött | CONFIRMED, egyszerű | Kézi pipák (`app.js:1004`) | `#/gasztro` | none | Automatikus jelölés főzéskor | **MERGE_WITH_OTHER_FEATURE** |
| 37 | AI Food Scanner | Kód és teszt kész | CONFIRMED kód; élő szolgáltató nincs | Kép → Worker → becslés (`cloud-studio.js; worker`) | `#/online` | unit (tesztválasz) | Élő próba NOT_VERIFIED | **DEFER** |
| 38 | Budget Chef | Ellenőrzött | RÉSZLEGES | Ft-plafon szerinti lista (`app.js:1003`) | `#/budgetchef` | none | Összevonás #18/#48-cal | **MERGE_WITH_OTHER_FEATURE** |
| 39 | Leftover Chef | Részleges | CONFIRMED részleges | Kamra-átfedés szerinti lista (`app.js:1036`) | `#/leftover` | none | Összevonás a Kamrával (F16) | **MERGE_WITH_OTHER_FEATURE** |
| 40 | Date Night | Részleges | VÁZ | Két link (`app.js:1043`) | `#/datenight` | none | Önálló folyamat vagy összevonás | **MERGE_WITH_OTHER_FEATURE** |
| 41 | BBQ Master | Részleges | VÁZ | 44 recept regex (`app.js:1035`) | `#/bbq` | e2e betöltés | Gyűjtemény-nézetbe | **MERGE_WITH_OTHER_FEATURE** |
| 42 | Breakfast Club | Ellenőrzött | VÁZ (szűrt lista) | 100 reggeli (`app.js:1035`) | `#/breakfast` | e2e betöltés | Gyűjtemény-nézetbe | **MERGE_WITH_OTHER_FEATURE** |
| 43 | Street Food | Ellenőrzött | VÁZ (szűrt lista) | 118 recept (`app.js:1035`) | `#/street` | e2e betöltés | Gyűjtemény-nézetbe | **MERGE_WITH_OTHER_FEATURE** |
| 44 | Dessert Studio | Ellenőrzött | VÁZ (szűrt lista) | 57 recept (`app.js:1035`) | `#/dessert` | e2e betöltés | Gyűjtemény-nézetbe | **MERGE_WITH_OTHER_FEATURE** |
| 45 | Sauce Library | Részleges | VÁZ | 18 szószos étel (`app.js:1037`) | `#/sauces` | none | Valódi szószreceptek (tartalom) | **REPLACE** |
| 46 | Coffee Lab | Részleges | VÁZ | 47 kávés ital regex (`app.js:1038`) | `#/coffee` | none | Kávékészítési útmutató / Bár szűrő | **MERGE_WITH_OTHER_FEATURE** |
| 47 | Kitchen Academy | Részleges | ÁTALAKULT | #/akademia: 8 lecke + haladás; #/academy árva régi duplikátum (`studios.js:28; app.js:1039`) | `#/akademia` | e2e | #/academy törlése; több lecke | **COMPLETE** |
| 48 | Shopping Optimizer | Részleges | VÁZ | Három link (`app.js:1040`) | `#/shoppingoptimizer` | none | Nincs optimalizáció | **REMOVE_FROM_NAVIGATION** |
| 49 | Recipe Remix | Részleges | VÁZ | Hozzávaló-átfedés lista (`app.js:1041`) | `#/remix` | none | Valódi remix (csere/variáns) vagy törlés | **REDESIGN** |
| 50 | Family Kitchen | Részleges | VÁZ | 610 találatos tág szűrő (`app.js:1035`) | `#/family` | e2e betöltés | Családtagonkénti profilok | **MERGE_WITH_OTHER_FEATURE** |

## 4. 51–200. tételek

| Tartomány | Állapot | Ok |
|---|---|---|
| 51–200 | **unavailable** | A repóban nincs specifikáció, sorszámozott lista vagy tracker ehhez a tartományhoz (lásd 1. fejezet). Az egyeztetés nem végezhető el találgatás nélkül. |

Javaslat: ha az 51–200. tételek listája külön helyen létezik (a #163 issue folytatása, projekttábla), azt `etrend/docs/ROADMAP.md`-ként a repóba érdemes menteni, és a `features.json` `roadmap.unavailable` részét ezzel feltölteni.

## 5. Kiemelt javaslatok a műveletek alapján (rangsor)

1. **IMPROVE: #19 helyettesítés** és **#31 Chef Mode vége** (főzés -> napló -> kamra) = legnagyobb érték/kockázat arány, kicsi, jól körülhatárolt változtatás. (04 §3.4a, §4.2)
2. **REFACTOR: #22 időzítők** egy perzisztens, értesítést adó időzítő-szolgáltatássá; a cook-timer és a kitchenTimers egyesítése.
3. **MERGE: tematikus stúdiók (#40–44, #50, #46, #36, #41)** egyetlen "Gyűjtemények" nézetté szűrő-chipekkel (a kódjuk ugyanaz a `viewThemeStudio`), a `#/academy` és `#/shoppingoptimizer` törlésével vagy átirányításával; ezzel 8–10 útvonal kerül ki a "stúdió" listából anélkül, hogy funkció veszne.
4. **MERGE: #12 Meal Prep + #48 Shopping Optimizer + #38 Budget Chef + #18** a Tervezés alá egyetlen "Heti terv költsége és előkészítése" nézetbe, a `shoppingList` egyetlen aggregációjára építve; a #18 valódi költségoptimalizáláshoz a `autoPlan` pontozóját költségtaggal kell bővíteni.
5. **MERGE: #15, #33, #40 Party/Restaurant/Date Night** egy "Vendégség" folyamatba (menü, ital, lista, idővonal) az Országmenü köré.
6. **COMPLETE: #3 fotók (835 recepthez hiányzik), #4 alapanyagok recepttel való integrálása** (862 használatlan), #47 több lecke.
7. **DEFER (környezeti függőség):** #11/#26/#28/#29/#37 a Worker éles bekötése előtt; #17 térképes atlasz; #21 hang élő ellenőrzése.
8. **REPLACE: #45 szószkönyvtár** valódi szószreceptekkel (a mostani 18 szószos étel nem szósz).

## 6. Korlátok

- Az 1–50 tételek célja a PREMIUM-AUDIT címeiből és a kódból következtetett (INFERRED), az eredeti issue-szöveg nélkül.
- A "tesztek" oszlop a tényleges tesztfájlok grep-jéből és a futtatásból származik; a lefedettség százalék nem mért (nincs lefedettségi eszköz a repóban).
- Az "éles" állapot egyik tételnél sem ellenőrizhető (BLOCKED).
