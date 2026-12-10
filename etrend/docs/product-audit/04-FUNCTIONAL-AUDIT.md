# 04 – Funkcionális audit (A, F fázis és a funkcionális rész)

Dátum: 2026-12-10. Vizsgált állapot: `etrend/` a `295d682` commitnál (SPARHELT, 1000 recept, 1000 alapanyag, 600 ital). Az audit nem módosította az alkalmazás forrását. A gépi leltár: `scratchpad/audit/features.json` (55 funkció + a 05-ös dokumentum 50 tétele). Bizonyíték-jelölések: VERIFIED = futtatott teszt, mért érték vagy forráskód; NOT_VERIFIED = itt nem ellenőrizhető; BLOCKED = külső ok akadályozza.

Érettségi skála: 0 hiányzik, 1 váz/link-elosztó, 2 részleges vagy gyengén tesztelt, 3 működik korlátokkal, részben tesztelt, 4 működik, integrált, tesztelt, 5 éles környezetben igazolt. **5-ös szintet egyetlen funkció sem kapott**: az éles oldal (jtdevzero.github.io) innen nem érhető el (BLOCKED), valós eszközön (iOS/Android) nem volt teszt (NOT_VERIFIED).

## 1. Futtatott tesztek (VERIFIED)

| Parancs | Eredmény |
|---|---|
| `node --test etrend/tests/*.test.mjs` | 29/29 sikeres, 0 hibás, ~0,5 s (core.test.mjs 24 teszt, cloud.test.mjs 5 teszt) |
| `node etrend/tests/browser.cjs` | "etrend böngészőteszt: rendben": 43 útvonal 1280 és 390 px-en, nincs konzolhiba, külső kérés, 4xx válasz vagy vízszintes túlcsordulás; főfolyamatok és állapotmegmaradás |
| CI | `.github/workflows/test.yml:127-128` mindkettőt futtatja, plusz `python3 etrend/build.py` utáni "nincs generálatlan módosítás" ellenőrzés |
| Saját végigjárás (`audit/crawl.cjs`, 44 ROUTES-kulcs, tiszta állapot) | minden útvonal betölt, 0 JS-hiba (`audit/crawl.json`) |
| Saját folyamatpróba (`audit/probe.cjs`) | lásd 4. fejezet; 0 oldalhiba |

**Teszt-lefedettségi hézag (VERIFIED, a tesztforrás grep-je):** a következő UI-folyamatoknak nincs egyetlen felületi tesztje sem: Food Match, Budget Chef szűrő, Restaurant at Home, Recipe Remix, Szakácskönyvek, Gasztroútlevél, Home Bar, országmenü mentés/vendégmenü, Tányér mentés/törlés, kamra mennyiség/lejárat űrlap, mentés export/import, saját fotók, alapanyag-dialógus, szerveres stúdió űrlapjai, logrepeat. A mag számításoknak (core/) van egységtesztje, a logikát hordozó `app.js`-beli kódnak (3 duplikált aggregáció, helyettesítés, ajánló) nincs.

## 2. Útvonal- és funkcióleltár

Az útvonaltérkép: `js/ui/app.js:1044` `ROUTES` (44 kulcs) + a külön kezelt `#/recept/<id>`. A navigáció `js/ui/nav.js` `AREAS` (9 terület, 4 tab + "Még"). Belépés mindenhol hash-navigáció; ismeretlen útvonal a kezdőlapra esik vissza (probe: `#/nincsilyen` → kezdőlap, hibamentes).

### 2.1 Útvonalak (gépi bejárás)

| Útvonal | H1 (üres állapot) | nav.js-ben | Bejövő belső link (db oldal) | gomb/input |
|---|---|---|---|---|
| `#/online` | Szerveres stúdió | igen | 3 | 6/7 |
| `#/` | Fasolada, görög fehérbableves | igen | 3 | 22/0 |
| `#/terv` | Heti terv | igen | 3 | 36/0 |
| `#/elmeny` | Élmények | igen | 2 | 0/0 |
| `#/akademia` | Főzési akadémia | igen | 1 | 1019/1 |
| `#/pro` | Food cost és adatlapok | igen | 1 | 30/2 |
| `#/kozosseg` | Háztartás és közösség | igen | 1 | 0/0 |
| `#/konyha` | Konyha | igen | 1 | 3/0 |
| `#/ai` | AI-séf | igen | 2 | 6/1 |
| `#/leftover` | Leftover Chef | igen | 2 | 0/0 |
| `#/datenight` | Date Night | igen | 2 | 0/0 |
| `#/bbq` | BBQ Master | nem | 1 | 0/0 |
| `#/breakfast` | Breakfast Club | nem | 2 | 0/0 |
| `#/street` | Street Food | nem | 1 | 0/0 |
| `#/dessert` | Dessert Studio | nem | 1 | 0/0 |
| `#/sauces` | Sauce Library | igen | 2 | 0/0 |
| `#/coffee` | Coffee Lab | igen | 2 | 0/0 |
| `#/academy` | Kitchen Academy | nem | 0 | 0/0 |
| `#/shoppingoptimizer` | Shopping Optimizer | igen | 1 | 0/0 |
| `#/remix` | Recipe Remix | igen | 1 | 1/1 |
| `#/family` | Family Kitchen | nem | 1 | 0/0 |
| `#/foodmatch` | Food Match | igen | 4 | 1/30 |
| `#/homebar` | Home Bar | igen | 2 | 0/232 |
| `#/gasztro` | Gasztroútlevél | igen | 2 | 0/22 |
| `#/budgetchef` | Budget Chef | igen | 3 | 1/1 |
| `#/etterem` | Restaurant at Home | igen | 3 | 1/4 |
| `#/magazin` | SPARHELT Magazin | igen | 1 | 32/0 |
| `#/szezon` | Szezonális konyha | igen | 2 | 59/0 |
| `#/szakacskonyvek` | Saját szakácskönyvek | igen | 2 | 1/1 |
| `#/idozitok` | Főzési időzítők | igen | 4 | 1/2 |
| `#/premium` | Funkciótérkép | nem | 1 | 0/0 |
| `#/mealprep` | Heti főzési előkészületek | igen | 3 | 0/0 |
| `#/naplo` | Mai napló | igen | 2 | 8/3 |
| `#/bar` | Itallap | igen | 2 | 1220/3 |
| `#/receptek` | Receptek | igen | 5 | 67/4 |
| `#/menuk` | Országmenük | igen | 5 | 3/4 |
| `#/vendegmenu` | Vendégmenü | nem | 0 | 0/0 |
| `#/kamra` | Mi van otthon? | igen | 5 | 1/1001 |
| `#/tanyer` | Rakd össze a saját ételed | igen | 3 | 2/7 |
| `#/lista` | Amit erre a hétre venni kell | igen | 6 | 4/0 |
| `#/profil` | Háztartás, célok, kizárások | igen | 2 | 21/1036 |

Megállapítások az útvonalakról (VERIFIED, `crawl.json`):
- **Árva útvonal: `#/academy`** (Kitchen Academy) nincs linkelve sehonnan, a `nav.js` AREAS-ban csak a `routes` tömbben szerepel. Szerepe duplikátum az `#/akademia` mellett (3 összecsukható bekezdés).
- **Csak linkchipből elérhető (nincs oldalsávban):** `#/bbq`, `#/breakfast`, `#/street`, `#/dessert`, `#/family` (az Élmények oldal chipjei), `#/premium` (Még-menü).
- **`#/vendegmenu`** paraméter nélkül üres bevezető; működő használata a mentett országmenü linkje (`?fo=&etel=`).
- **Link-elosztó oldalak (< 200 karakter tartalom):** `#/datenight` (142), `#/shoppingoptimizer` (127), `#/academy` (70), `#/leftover` üres kamrával (160).
- **DOM-méret kockázat:** `#/akademia` 1019 gomb/51 ezer karakter, `#/bar` 1220 gomb/50 ezer, `#/kamra` 1001 input, `#/profil` 1036 input, `#/remix` és `#/etterem` ~32 ezer karakter (1000 elemű select). Lapozás/virtualizálás nincs.

### 2.2 Funkcióleltár (55 funkció)

Az oszlopok: Állapot = működik / részleges / váz (szűrt lista vagy link-elosztó) / duplikátum. A "Tesztek" oszlop az automata teszt típusát adja. A teljes mezőkészlet (dokumentált/forrás/UI/működik/integrált/tesztelt/éles-igazolt) a `features.json`-ban van; **éles-igazolt minden esetben NOT_VERIFIABLE**.

| ID | Funkció | Útvonal | Belépési pont | Állapot | Szint | Tesztek |
|---|---|---|---|---|---|---|
| F01 | Kezdőlap / Felfedezés | `#/` | Alsó tab "Felfedezés", logó, 1. tab | működik | 4 | e2e (betöltés, tabok, fókuszmód) |
| F02 | Receptkatalógus (kereső, szűrők, rendezés) | `#/receptek[/konyha]` | Tab Felfedezés > Receptkatalógus; appbar kereső ikon; gyorsgombok | működik | 4 | e2e (keresés, kedvenc, konyhaszűrő, rendezés) |
| F03 | Receptoldal | `#/recept/<id>` | Katalóguskártya, napló, terv, AI-válasz, menü | működik | 4 | e2e (adag, terv, lista, kedvenc) |
| F04 | Főzőmód (Chef Mode) | `dialog a recepten; #/konyha` | Receptoldal "Főzés indítása"; Konyha "Aktív főzés"; AI/Hero gomb | részleges | 3 | e2e (lépések, időzítő, piszkozat, Kész) |
| F05 | Országmenük + vendégmenü | `#/menuk[/ország], #/vendegmenu/<ország>?fo=&etel=` | Receptkatalógus > Országmenük; AI hétvégi menü | működik | 4 | unit (menus), e2e csak betöltés |
| F06 | Szezonális konyha | `#/szezon` | Felfedezés > Szezonális konyha; kezdőlap szezon-sáv | részleges | 3 | unit (seasonalIngredients), e2e betöltés |
| F07 | SPARHELT Magazin | `#/magazin` | Felfedezés > Magazin | váz/szűrt lista | 2 | e2e betöltés |
| F08 | Heti/napi/havi tervező | `#/terv` | Tab Tervezés; Kezdőlap gyorsgomb; recept "Tervhez adom" | működik | 4 | e2e (nap/hét/hónap, mozgatás, csere, törlés, autokitöltés) |
| F09 | Automatikus tervezőmotor | `—(core/plan.js autoPlan)` | Terv "Töltsd ki a hetet", "Új hét tervezése" | működik | 4 | unit (determinisztikus, tiszteli a kizárásokat) |
| F10 | Bevásárlólista | `#/lista` | Tab Tervezés; Konyha "Bevásárlás"; recept "Listára" | működik | 4 | unit (összesítés, kerekítés, kamra-levonás) + e2e |
| F11 | Táplálkozásnapló | `#/naplo[/dátum|ma]` | Tab Tervezés > Táplálkozás; "Megettem ma"; Kezdőlap víz/napló gombok | működik | 4 | unit (log) + e2e |
| F12 | Meal Prep Studio | `#/mealprep` | Tervezés > Meal Prep; Kamra gomb | részleges | 2 | e2e betöltés |
| F13 | Budget Chef | `#/budgetchef` | Tervezés > Költségkeret; Konyha "Költségkeret" | részleges | 2 | none (e2e csak betöltés) |
| F14 | Shopping Optimizer | `#/shoppingoptimizer` | Tervezés > Bevásárlás-optimalizáló | váz/szűrt lista | 1 | e2e betöltés |
| F15 | Konyhai vezérlőpult | `#/konyha` | Tab Konyha | működik | 4 | e2e (gyors időzítők, készlet) |
| F16 | Kamra / Smart Fridge | `#/kamra` | Tab Konyha > Kamra és hűtő; AI "Mi van a hűtőmben?" | részleges | 3 | e2e (jelölés, ajánló) + unit (levonás) |
| F17 | Párhuzamos időzítők | `#/idozitok` | Konyha > Időzítők; recept lépés-időzítő; Konyha gyorsgombok | részleges | 2 | e2e (indítás, törlés, megmarad hash-navigációval) |
| F18 | Tányér (saját étel) | `#/tanyer` | Konyha > Saját tányér | működik | 3 | unit (draft visszatöltés); e2e csak betöltés |
| F19 | Leftover Chef | `#/leftover` | Konyha > Maradékok; Konyha "Mind" | részleges | 2 | none (e2e betöltés) |
| F20 | AI-séf (helyi szabálymotor) | `#/ai[?q=]` | Tab AI-séf; Kezdőlap gyorsgomb "Mit főzzek ma?" | részleges | 3 | e2e (gyorsindítók, szabad szöveg, Terv/Lista/Főzés gombok) |
| F21 | Szerveres stúdió (AI, Food Scanner, import, sync) | `#/online` | AI-séf és Közösség linkek | részleges | 2 | unit (Worker végpontok, titkosítás) ; UI nincs e2e |
| F22 | Recipe Remix | `#/remix` | AI-séf > Recept-remix | váz/szűrt lista | 2 | none |
| F23 | Élmények hub | `#/elmeny` | Mobil "Még"; oldalsáv | működik | 3 | e2e |
| F24 | Date Night | `#/datenight` | Élmények | váz/szűrt lista | 1 | none |
| F25 | BBQ Master | `#/bbq` | Élmények chip (nincs oldalsáv-link) | váz/szűrt lista | 2 | e2e betöltés |
| F26 | Breakfast Club | `#/breakfast` | Élmények chip | váz/szűrt lista | 2 | e2e betöltés |
| F27 | Street Food | `#/street` | Élmények chip | váz/szűrt lista | 2 | e2e betöltés |
| F28 | Dessert Studio | `#/dessert` | Élmények chip | váz/szűrt lista | 2 | e2e betöltés |
| F29 | Family Kitchen | `#/family` | Élmények chip | váz/szűrt lista | 2 | e2e betöltés |
| F30 | Food Match | `#/foodmatch` | Élmények; Közösség | részleges | 2 | none |
| F31 | Gasztroútlevél | `#/gasztro` | Élmények | részleges | 2 | none |
| F32 | Restaurant at Home | `#/etterem` | Élmények "Vacsora otthon" | duplikátum | 2 | none |
| F33 | Itallap (Bár) | `#/bar` | Tab Még > Bár | működik | 4 | e2e (keresés, szűrő, napló, bulikalkulátor) |
| F34 | Bárkóstoló | `#/bar (szekció)` | Bár | működik | 3 | e2e |
| F35 | Bulikalkulátor | `#/bar (szekció)` | Bár > Bulikalkulátor | működik | 3 | unit + e2e |
| F36 | Home Bar | `#/homebar` | Bár > Home Bar | részleges | 2 | none |
| F37 | Coffee Lab | `#/coffee` | Bár > Kávé | váz/szűrt lista | 2 | none |
| F38 | Italpárosítás | `recept + menü + AI` | Receptoldal "Italpárosítás"; menüoldal | részleges | 3 | unit (katalógus-azonosítók léteznek) |
| F39 | Akadémia (leckék + alapanyag-ismertető) | `#/akademia` | Mobil "Még"; oldalsáv | működik | 3 | e2e (lecke jelölés, megmarad, kereső) |
| F40 | Kitchen Academy (régi) | `#/academy` | NINCS belépési pont (árva) | duplikátum | 1 | none |
| F41 | Sauce Library | `#/sauces` | Akadémia | váz/szűrt lista | 2 | none |
| F42 | Professional Studio | `#/pro` | Mobil "Még"; oldalsáv | működik | 3 | e2e (táblázat, rendezés, adatlap) |
| F43 | Közösség | `#/kozosseg` | Mobil "Még" | váz/szűrt lista | 2 | e2e betöltés |
| F44 | Saját szakácskönyvek | `#/szakacskonyvek` | Közösség | működik | 3 | none (UI) |
| F45 | Felhőszinkron / közös háztartás | `#/online (sync)` | Közösség > Felhőszinkron | részleges | 2 | unit (AES-GCM, verzióütközés, azonosító-ütközés) |
| F46 | Profil és beállítások | `#/profil[/izles]` | Appbar profil ikon; oldalsáv | működik | 4 | e2e (téma, kizárás hatás) + unit (sanitize) |
| F47 | Funkciótérkép | `#/premium` | Mobil "Még" > Funkciótérkép | működik | 3 | e2e (10 widget) |
| F48 | Navigáció / IA (9 terület) | `—` | Alsó tabsáv, oldalsáv, Még | működik | 4 | e2e |
| F49 | PWA / Service Worker | `—` | — | részleges | 3 | none (valós offline nem tesztelve) |
| F50 | Témák (Light/Noir/Rendszer) | `—` | Appbar hold/nap, Profil | működik | 4 | e2e + kontraszt-eszköz |
| F51 | Receptimport URL-ből | `#/online` | Szerveres stúdió | részleges | 2 | unit (JSON-LD, átirányítás-szabályok) |
| F52 | Saját fotók (recept/ital) | `#/recept, #/bar` | Receptoldal, italadatlap | működik | 3 | none (UI) |
| F53 | Hangvezérlés a főzőmódban | `dialog` | Főzőmód > Hangparancs | részleges | 2 | e2e (parancskezelés Chromiumban) |
| F54 | Kedvencek | `recept/ital` | Szív gomb | működik | 4 | unit (régi mentés) + e2e |
| F55 | Adat-bővítési csővezeték | `—` | — | működik | 3 | unit (duplikáció, mezők, képfájlok) |

Összesítés: 24 működik (szint 3–4), 17 részleges, 12 váz, 2 duplikátum. Szint 4: 14 funkció; szint 3: 16; szint 2: 22; szint 1: 3 (köztük az árva #/academy).

### 2.3 Funkciónkénti részletek (működik / hiány)

**F01 Kezdőlap / Felfedezés** (js/ui/views/home.js) – Működik: Hero-ajánló, napi egyenleg, gyorsgombok, sínek (ajánlott, gyors vacsorák, világkonyhák, szezon). Pontozás: heroPicks()/forYou() a views/home.js-ben. Hiány/kockázat: A pontozás duplikálja a core/offers.js dailyOffers logikáját (az utóbbi nincs bekötve).

**F02 Receptkatalógus (kereső, szűrők, rendezés)** (js/ui/app.js:281 viewRecipes) – Működik: 1000 recept, 23 konyha, ékezetfüggetlen keresés + 1 elütés tűrése, étkezés/idő/címke/kamra/kedvenc szűrők, 24-es lapozás. Hiány/kockázat: Keresés nincs rangsorolva relevancia szerint (csak szűrés + rendezés); a találati lista nem mentett nézet.

**F03 Receptoldal** (js/ui/app.js:447 viewRecipe) – Működik: Adagváltó, kamra-egyezés, hozzávalók, lépés-időzítők, tápérték, helyettesítések, italpárosítás, kapcsolódó receptek, saját fotó, link másolás, nyomtatás. Hiány/kockázat: A helyettesítő-javaslat nem veszi figyelembe a profil étrendi/állapot-szűrőit (lásd 04 §3.4a, BUG-szerű kockázat).

**F04 Főzőmód (Chef Mode)** (js/ui/app.js:515 showCookStep, ACTIONS.cook*) – Működik: Teljes képernyős lépésnézet, lépésidőzítő szünet/folytatás, hozzávalók pipálása, piszkozat újratöltés után, Wake Lock, felolvasás és hangparancs (böngészőfüggő). Hiány/kockázat: A "Kész" csak törli a piszkozatot: nincs napló-bejegyzés, kamra-levonás, értékelés vagy visszajelzés (probe: log 0→0, pantry 0→0).

**F05 Országmenük + vendégmenü** (js/core/menus.js, app.js:337,404) – Működik: 3 fogásos menü országonként, mentés, vendégszám-skálázott lista, megosztható link, italpárosítás a főfogáshoz. Hiány/kockázat: Mentés/vendégmenü UI folyamat nincs e2e tesztelve; Restaurant at Home (#/etterem) párhuzamos, mentés nélküli duplikátum.

**F06 Szezonális konyha** (app.js:977, core/offers.js) – Működik: Havi közép-európai alapanyaglisták, a hozzájuk illő receptek + párosítás. Hiány/kockázat: A szezonlista kb. 20 kézzel írt azonosító (core/offers.js:4-8); a 1000 alapanyag nagy része nem szerepel; nincs régió/idő paraméter.

**F07 SPARHELT Magazin** (app.js:982) – Működik: 4 szűrt sín (gyors, fehérjedús, desszert, buli), max 8 kártya/sín. Hiány/kockázat: Nincs szerkesztői tartalom, csak szűrt lista; átfedés a Receptkatalógus gyűjteményeivel.

**F08 Heti/napi/havi tervező** (app.js:123 viewPlan, 98-180) – Működik: 28 slot, húzás + "Áthelyezés" párbeszéd, napi makró-sávok, több fős nézet, hónapnézet. Hiány/kockázat: A hónapnézet a heti sablon ismétlése, nincs dátumhoz kötött terv; nincs ismétlés-/előző-hét másolás, nincs terv-sablon mentés.

**F09 Automatikus tervezőmotor** (js/core/plan.js:60) – Működik: Seedelt mulberry32, 400 próbálkozás/nap, pontozás kcal/fehérje/szénhidrát + ismétlés-büntetés. 28/28 slot kitöltve alapbeállítással, nap kcal 1829–2082. Hiány/kockázat: Rejtett fitnessMeal szűrő (szénhidrát<=45 g, fehérje>=17 g étkezésenként) felülírja a felhasználó carbMax-át; vegán profilnál reggeli 0 jogosult → 7/28 üres (mért: 21/28 kitöltött).

**F10 Bevásárlólista** (js/core/shopping.js, app.js:783) – Működik: Heti terv + listára tett receptek, főre skálázás, bolti kiszerelés, kamra-levonás grammra és lejáratra, költségpanel, megosztás/másolás/nyomtatás, kereső-linkek (Kifli, Tesco, Auchan). Hiány/kockázat: A listára tett (listExtras) receptek a Listán nem láthatók/nem törölhetők (csak a receptoldalon); nincs kézi tétel, nincs tételkategória-átrendezés; a "megvan" jelölés nem ír vissza a kamrába.

**F11 Táplálkozásnapló** (js/core/log.js, app.js:204 viewLog) – Működik: Recept/alapanyag/gyors bevitel, víz, 7 napos diagram, sorozat, gyakori tételek, tervből naplózás. 40 bejegyzés/nap korlát. Hiány/kockázat: Nincs mikrotápanyag, nincs súlykövetés/trend; a napló nem kerül a felhőszinkronba (szándékos).

**F12 Meal Prep Studio** (app.js:853) – Működik: Heti adagösszesítés és alapanyagigény kamra-levonással. Hiány/kockázat: Saját aggregáció (nem a shoppingList): nem tartalmazza a listExtras recepteket (probe), nincs tárolóegység/hűtési idő/sorrend-javaslat.

**F13 Budget Chef** (app.js:1003) – Működik: Adagonkénti Ft-plafon szerinti rendezett főétel-lista (max 30). Hiány/kockázat: Nincs tesztelve; becsült, nem aktuális árak; nem épít heti tervet a keretből.

**F14 Shopping Optimizer** (app.js:1040) – Működik: Három link (Meal Prep, Lista, Budget Chef). Hiány/kockázat: Nincs optimalizáció; csak navigációs elosztó.

**F15 Konyhai vezérlőpult** (js/ui/views/kitchen.js) – Működik: Következő étkezés, aktív főzés, időzítők, hűtőkészlet+lejárat, bevásárlás, heti költség, maradék-ajánló. Hiány/kockázat: Maradék-ajánló a kamrából hívja a kérdést (3. duplikált implementáció a pantryMatch-re).

**F16 Kamra / Smart Fridge** (app.js:735) – Működik: Alapanyag-jelölés (1000 db, kategóriánként), opcionális gramm + lejárat, "Ebből főzhetsz" rangsor, lista-levonás. Hiány/kockázat: Nincs fogyasztás-levonás főzéskor/naplózáskor, nincs vásárlás→kamra betöltés, nincs hely (hűtő/fagyasztó), nincs automatikus lejárat-emlékeztető; 1001 input a DOM-ban.

**F17 Párhuzamos időzítők** (app.js:894, kitchen.js timerRows) – Működik: Több időzítő egymás mellett, lejáratkor toast. Hiány/kockázat: Csak memóriában él (probe: újratöltés után 0), két külön rendszer (kitchenTimers + cookDraft.endsAt), nincs hang/rezgés/Notification API, háttérben/lezárt telefonon nincs jelzés.

**F18 Tányér (saját étel)** (app.js:766) – Működik: Alapanyag+gramm összeállítás élő makróval, mentés saját receptként (max 100), tervbe tehető. Hiány/kockázat: Mentés/törlés folyamat nincs e2e tesztelve; saját recept lépések nélkül.

**F19 Leftover Chef** (app.js:1036) – Működik: Kamrával átfedő receptek (max 30) a hiányzó összetevők száma szerint. Hiány/kockázat: Mennyiséget és lejáratot nem használ (pedig a Kamra tárolja); három helyen duplikált pantryMatch-rangsor.

**F20 AI-séf (helyi szabálymotor)** (js/ui/views/ai.js) – Működik: 5 szándék (hűtő, ma, olcsó, hétvégi menü, megmentés) + helyettesítés + kulcsszavas keresés; tápérték/költség/lista/idővonal kártyák. Hiány/kockázat: Nem generatív; nincs beszélgetés-memória; fotóelemzés csak szerveren; a szabad szöveg gyakran a "nem tudok válaszolni" ágra fut.

**F21 Szerveres stúdió (AI, Food Scanner, import, sync)** (js/ui/cloud-studio.js, worker/) – Működik: Űrlapok a Cloudflare Workerhez: AI-séf, étel-fotó becslés, receptimport, titkosított háztartási mentés. Hiány/kockázat: Éles szerver nincs bekötve (data/backend.json origin=null) → minden gomb letiltva; élő szolgáltatói próba nincs.

**F22 Recipe Remix** (app.js:1041) – Működik: Kiválasztott recepthez hozzávaló-átfedés (Jaccard) szerinti 12 hasonló recept. Hiány/kockázat: Nem remixel (nem módosít receptet); 1000 elemű select (33 ezer karakter DOM).

**F23 Élmények hub** (js/ui/views/studios.js:13) – Működik: Csempék tematikus esték, linkchip-ek, útlevél-számláló. Hiány/kockázat: Tartalom nagyrészt a többi stúdióra mutató link.

**F24 Date Night** (app.js:1043) – Működik: Két gomb (Food Match, Menütervezés). Hiány/kockázat: Nincs önálló munkafolyamat.

**F25 BBQ Master** (app.js:1035) – Működik: 44 recept "grill|bbq|barbecue" regex szerint (név+lépések). Hiány/kockázat: Nincs grillmód (hőfok/idő/tűz); szűrt lista.

**F26 Breakfast Club** (app.js:1035) – Működik: 100 reggeli recept (max 60 megjelenítve). Hiány/kockázat: Szűrt lista. A reggeli-készlet kicsi és kevés a vegán/fehérjedús (1 vegán reggeli).

**F27 Street Food** (app.js:1035) – Működik: 118 street/wrap/burger találat. Hiány/kockázat: Szűrt lista.

**F28 Dessert Studio** (app.js:1035) – Működik: 57 desszert-címkés recept. Hiány/kockázat: Szűrt lista.

**F29 Family Kitchen** (app.js:1035) – Működik: 610 recept <=35 perc ebéd/vacsora szűrő (60 megjelenítve). Hiány/kockázat: Nincs családtagonkénti profil; a szűrő túl tág, értéktelen.

**F30 Food Match** (app.js:1007) – Működik: Két játékos egymás után jelöl 30 vacsorát, közös találatok. Hiány/kockázat: Fix, a katalógus első 30 vacsorája (nem véletlen/profil-egyesített); ugyanazon az eszközön; a találat nem megy tervbe.

**F31 Gasztroútlevél** (app.js:1004) – Működik: 22 konyha jelölése, számláló az Élmények oldalon. Hiány/kockázat: Nincs hozzárendelés receptekhez/főzéshez; manuális pipa.

**F32 Restaurant at Home** (app.js:987,1020) – Működik: Szabad fogásválasztó (1000 recept 3 selectben), vendégszám, költség, italpárosítás, hozzávalólista. Hiány/kockázat: Duplikálja az Országmenüket; eredmény nem menthető, nem küldhető listára, kamrát nem veszi figyelembe; ~31 ezer karakter DOM.

**F33 Itallap (Bár)** (app.js:707) – Működik: 600 ital (koktél/alkoholmentes), keresés, szűrés ≤3 g szénhidrát, rendezés, kedvenc, naplózás, könnyített változat, véletlen ital, saját fotó. Hiány/kockázat: A hozzávalók szabad szöveg: nem kapcsolhatók kamrához/bevásárláshoz; 1220 gomb a DOM-ban (nincs lapozás).

**F34 Bárkóstoló** (app.js:588) – Működik: 5 ízvilág, alkoholos/alkoholmentes pár. Hiány/kockázat: Kézi, 10 rögzített ital.

**F35 Bulikalkulátor** (js/core/party.js) – Működik: Vendég/óra/arány → pohár, üveg, jég, víz, lime, falat. Hiány/kockázat: Egyszerű heurisztika (5 cl/koktél, 2+1/óra); nem kapcsolódik receptekhez vagy listához; nincs tesztelt határérték-dokumentáció.

**F36 Home Bar** (app.js:1005) – Működik: 232 italalap jelölése, "elérhető" italok listája. Hiány/kockázat: Csak az alapot ellenőrzi (nem a hozzávalókat), nem listázza a hiányt; kártyák nélküli sima lista.

**F37 Coffee Lab** (app.js:1038) – Működik: 47 kávés ital regex szerint. Hiány/kockázat: Nincs kávékészítési útmutató; teljes recept-dump egy oldalon (9 ezer karakter).

**F38 Italpárosítás** (js/core/drinks.js) – Működik: Konyhánként szöveges ajánló + 2 katalógusital szabály-alapon. Hiány/kockázat: Fix ~14 ital-azonosító; nem tartalmaz bort/sört/teát; nem használja az ital alapját/ízprofilját.

**F39 Akadémia (leckék + alapanyag-ismertető)** (js/ui/views/studios.js:28) – Működik: 8 lecke két útvonalon + haladásmentés; 1000 alapanyag leírás/íz/felhasználás/tárolás/tápérték dialógus. Hiány/kockázat: 8 lecke csak szöveg; 1019 gomb egy oldalon (lapozás nélkül, 51k karakter).

**F40 Kitchen Academy (régi)** (app.js:1039) – Működik: 3 összecsukható bekezdés. Hiány/kockázat: Árva duplikátum az #/akademia mellett.

**F41 Sauce Library** (app.js:1037) – Működik: 18 recept név-regex alapján ("szósz|mártás|öntet|pesto|dresszing"). Hiány/kockázat: Nem külön szószrecept, hanem szószos ételek.

**F42 Professional Studio** (js/ui/views/studios.js:55) – Működik: Food cost, eladási ár a cél-% szerint, árrés, allergénmátrix (13 allergén), nyomtatható adatlap. Hiány/kockázat: Becsült árak (a kiszerelésből), nincs beszállítói ár/árhistória (kiírva); mátrix csak 12 sor.

**F43 Közösség** (studios.js:73) – Működik: Háztartás, szakácskönyvek, Food Match, megosztás-összegzés. Hiány/kockázat: Nincs szavazás/esemény/meghívó (kiírva); a megosztás a nem bekötött szerverre vár.

**F44 Saját szakácskönyvek** (app.js:959) – Működik: Max 50 könyv, recept hozzáadás/eltávolítás, mentés. Hiány/kockázat: Nincs UI-teszt; nem exportálható/megosztható külön.

**F45 Felhőszinkron / közös háztartás** (js/core/cloud.js, ui/cloud-studio.js, worker) – Működik: Kliensoldali titkosítás (HKDF+AES-GCM), verziózott mentés, ütköző saját receptek újraazonosítása. Hiány/kockázat: Éles tároló nincs bekötve; a napló/kedvencek/főzés nem szinkronizál; nincs automatikus (háttér)szinkron.

**F46 Profil és beállítások** (app.js:811) – Működik: Makrókalkulátor (Mifflin–St Jeor), célok, 13 allergén/5 étrend/5 állapot, tiltott alapanyagok, háztartás, téma, export/import/reset. Hiány/kockázat: Export nem tartalmazza a saját fotókat (IndexedDB); import/export nincs e2e tesztelve.

**F47 Funkciótérkép** (studios.js:92, nav.js) – Működik: A nav.js AREAS alapján épített teljes térkép. Hiány/kockázat: Nem listázza a gyerek-útvonalakat teljesen (pl. #/academy, #/vendegmenu); a régi viewPremiumLab() halott kód.

**F48 Navigáció / IA (9 terület)** (js/ui/nav.js) – Működik: Egy forrásból épülő tabbar/sidebar/Még; areaOf() hozzárendeléssel. Hiány/kockázat: 4 tematikus stúdió (#/bbq,breakfast,street,dessert,family) és az #/academy nincs az oldalsávban; 43 útvonalból 2 árva.

**F49 PWA / Service Worker** (etrend/sw.js (build.py)) – Működik: Shell+kód+adat precache, képek lustán; manifest, ikonok. Hiány/kockázat: Offline tényleges futtatása nem ellenőrizhető ebben a környezetben (SW a tesztben tiltva).

**F50 Témák (Light/Noir/Rendszer)** (js/ui/app.js applyTheme) – Működik: Tárolt választás, rendszerkövetés. Hiány/kockázat: —

**F51 Receptimport URL-ből** (worker/recipe.mjs) – Működik: JSON-LD/Recipe feldolgozás engedélyezett hostokról, felhasználói alapanyag-párosítás. Hiány/kockázat: Éles Worker/IMPORT_HOSTS nincs bekötve; párosítás UI nincs e2e tesztelve.

**F52 Saját fotók (recept/ital)** (js/ui/drink-photos.js) – Működik: IndexedDB-be mentett saját kép, visszaállítás. Hiány/kockázat: Nincs UI-teszt; exportból kimarad; eszközök között nem szinkronizál.

**F53 Hangvezérlés a főzőmódban** (app.js:1647+) – Működik: Magyar felolvasás + 1 parancs/indítás beszédfelismeréssel. Hiány/kockázat: Valós mikrofon/szolgáltatás NOT_VERIFIED; böngészőfüggő.

**F54 Kedvencek** (app.js:1230) – Működik: Külön recept- és italkedvencek, szűrő. Hiány/kockázat: Nincs gyűjtemény/címkézés a kedvenceken túl (a Szakácskönyvek külön).

**F55 Adat-bővítési csővezeték** (etrend/docs/BOVITES.md, data/*-extra.json) – Működik: recipes-extra.json/drinks-extra.json formátumleírás, validáló tesztek. Hiány/kockázat: Alapanyag-használat: 862/1000 alapanyag egyetlen receptben sem szerepel.


## 3. Mag-motorok elemzése

Értékelési szempontok: determinisztikus-e, helyes-e, van-e duplikált logika, tesztelt-e, kockázat. Pontszám 0–10 (a bizonyíték minősége és a kockázat szerint; nem "készültségi százalék").

| # | Motor | Fájl | Determinisztikus | Helyesség (bizonyíték) | Duplikáció | Teszt | Kockázat | Pont |
|---|---|---|---|---|---|---|---|---|
| 3.1 | Keresés | `app.js:259-280`, `core/party.js:6`, `views/ai.js:19` | igen (Map-cache) | VERIFIED e2e: ékezetfüggetlen, 1 elütés (>=5 betű); találat = összes keresőszó substring vagy közeli szó | az NFD-normalizáló 3 másolatban (`app.js:61`, `party.js:4`, `ai.js:19`) | e2e + unit (drinks) | alacsony; nincs relevancia-rangsor, "tej" -> "tejföl" is | 7 |
| 3.2 | Tápérték | `core/nutrition.js` | igen | VERIFIED: 0/1000 alapanyagnál tér el a kcal >25%/35 kcal-nál a 4P+4C+9F+2rost-ból; recept kcal min 75 / medián 406 / max 961; ismeretlen alapanyag hibát dob (nem nulláz) | nincs | unit (`core.test.mjs:67`, katalógus) | alacsony: általános táblázati értékek, nem márkához kötött (kiírva a README-ben) | 8 |
| 3.3 | Adagolás | `plan.js portions`, `app.js serv/fitshare` | igen | A terv alapadagra készül, a `scaled()` a célt az első fő szorzójával osztja (`app.js:1346`); lista és Meal Prep a háztartás összes szorzójával | az adag-skálázás 5 helyen külön (lista, vendég, etterem, meal prep, AI költségkártya) | unit (lista főre skálázás) | közepes: kerekítés a "4 fő" heti listában nem azonos a vendégmenüéval | 6 |
| 3.4 | Helyettesítés | `app.js:427`, `views/ai.js:71`, (halott) `viewPremiumLab` | igen | **HIBÁS profilkezelés (VERIFIED, probe):** vegetáriánus + sertésmentes + vérnyomás + köszvény profilnál a Csirkemellfilé helyettesítői: "Borjúcomb, Főtt sonka (szeletelt), Bölényhús"; a szabály csak kcal/fehérje/allergén-részhalmaz (a `flags` mezőt nem nézi); az alapanyag listaszintű, a recept nem módosul, makró nem számolódik újra | 3 független implementáció (receptoldal, AI, halott lab) | **nincs** | **magas** (étrendi/egészségi szűrő megkerülése, bár "ellenőrizd" felirattal) | 3 |
| 3.5 | Tervezés | `core/plan.js:57 autoPlan` | igen (mulberry32 seed, 3 futás azonos; másik seed más) | VERIFIED: alapbeállításon 28/28 slot, 28 egyedi recept, napi kcal 1829–2082 (cél 2000), fehérje 160–171 g (cél 160), szénhidrát napi 33–104 g (cél <=100; 1 nap 104) ; 188 ms/3 terv | a pontozás részben a kezdőlap `heroPicks`-ben is | unit (kitölt, kizárások, megőrzi) | közepes: rejtett `fitnessMeal` küszöb (szénhidrát<=45 g, fehérje>=17 g, `plan.js:47`) felülírja a felhasználó `carbMax`-át; vegán profil: 227 recept, de reggeli 1 db/0 jogosult -> 21/28 slot (VERIFIED, `audit/e2.mjs`); kevés receptnél az ismétlés nem védett | 7 |
| 3.6 | Költség | `nutrition.js:72 costOf`, `shopping.js costSummary` | igen | arányos kiszerelési ár (recept min 159, medián 1097, max 3084 Ft/adag); lista heti kosár ≈114 290 Ft 2,25 adaggal (probe), "egy fő egy hétre" ≈36 320 Ft | `ft()` kerekítés és `costPanel` külön | unit (`core.test.mjs:171`) | közepes: statikus, kézzel megadott árak; nincs dátum/forrás/frissítés (kiírva "nem élő adat") | 6 |
| 3.7 | Bevásárlólista | `core/shopping.js:14` | igen | VERIFIED: összesít, főre skáláz, felfelé kerekít kiszerelésre, kamra-levonás grammra és lejáratra; "alapkészlet" kezelése | `weekPlan()` (terv+extra), `guestShopping` (`app.js:396`), Meal Prep és Restaurant at Home **külön** aggregáció | unit (2 teszt) + e2e | közepes: az eltérő aggregációk eltérő számot adnak (Meal Prep nem tartalmazza a listára tett recepteket, VERIFIED) | 7 |
| 3.8 | Kamra / lejárat | `app.js:735`, `shopping.js`, `kitchen.js` | igen | VERIFIED unit: lejárt/megadott mennyiség levonása; konyha: lejárat<=5 nap jelzés | `pantryMatch` rangsor 5 helyen (`app.js` katalógus/kamra, `kitchen.js`, `home.js` x2, `ai.js`) | unit (`filters`/lista) | közepes: nincs levonás főzéskor/naplózáskor, a mennyiség kézi | 6 |
| 3.9 | Ajánló | `views/home.js heroPicks/forYou`, `core/offers.js dailyOffers` | igen (nap-index) | A hero és sínek pontszámai kamra-arány*2 + szezon*0,5 + kedvenc*2; **`dailyOffers` halott kód** (egyetlen import `app.js:11`, nem hívja senki), de van tesztje | 2 párhuzamos pontozó | unit csak a halott függvényre | alacsony; a tesztelt logika nem az, ami fut | 5 |
| 3.10 | Időzítők | `app.js:894`, `showCookStep`, `kitchen.js` | n/a | két rendszer: memória `kitchenTimers` + `cookDraft.endsAt` (localStorage); lejárat csak a lap nyitva tartásakor `setInterval` + toast; nincs Notification/hang/rezgés (grep: 0 találat) | 2 | e2e (indítás, szünet, törlés) | **magas** valós használatban (zárolt telefon, háttérlap) | 4 |
| 3.11 | Italpárosítás | `core/drinks.js` | igen | VERIFIED unit: minden hivatkozott italazonosító létezik; szabály: fix ~14 ital + konyhánként szöveg | `drinkFor` (szöveges) és `catalogPairings` (katalógus) párhuzamos | unit (`core.test.mjs:188,318`) | alacsony; tartalmilag vékony (nincs bor/sör/tea adat) | 6 |
| 3.12 | Bulikalkulátor | `core/party.js:17` | igen | 2+1/óra, 5 cl/koktél, 0,7 l üveg; plauzibilis heurisztika | nincs | unit + e2e | alacsony | 7 |
| 3.13 | Szinkron | `core/cloud.js`, `cloud-studio.js`, `worker/` | igen (AES-GCM, HKDF) | VERIFIED unit: két készülék titkosított csere, verzióütközés, azonosító-ütközés feloldása; **élő szerver nincs** (`backend.json` origin=null) | nincs | unit; UI nincs | magas az éles bevezetésnél (NOT_VERIFIED: deploy, kvóta, Durable Object) | 5 |
| 3.14 | Import/export | `app.js:1330 export`, `importFile:1590`, `store.js sanitize` | igen | VERIFIED probe: export 33 kulcs, import `sanitize` mindent érvényesít (ismeretlen eldobva) | nincs | unit (sanitize betöltés) ; export/import UI nincs | közepes: a saját fotók (IndexedDB) nem része az exportnak; a "Mentés" csak localStorage 5 MB-ig (kvótahiba: `commit()` toast) | 6 |
| 3.15 | Felvétel/validálás | `store.js sanitize` | igen | kiterjedt tartomány- és típusellenőrzés, régi mentések visszafelé kompatibilisek | nincs | unit | alacsony | 8 |

### 3.4a A helyettesítés kockázata (részletesen)

Reprodukció (`audit/probe.cjs`): állapot `profile.diets=[sertesmentes, vegetarianus]`, `conditions=[vernyomas, koszveny]`, receptoldal `#/recept/csirke-brokkoli`. A felület helyesen jelzi: "Nem fér bele a profilodba. Vegetáriánus: Csirkemellfilé", de a Helyettesítések szakasz ugyanezen az oldalon ajánl: *Csirkemellfilé → Borjúcomb (nyers) · Főtt sonka (szeletelt) · Bölényhús (nyers)*. A "Főtt sonka" `flags: pork, sodium, processed, meat`: egyszerre sérti a sertésmentes, vérnyomás és vegetáriánus szűrőt. A kód (`app.js:427-440`) csak `o.allergens.every(a => i.allergens.includes(a))`-t vizsgál. Ajánlott javítás: a jelölt alapanyagokat is szűrni a `violations()` szabályrendszerén (`core/filters.js`) egy egy-tételes pszeudo-recepten; közös `substituteFor(ingredient, profile)` a core/-ban, egy implementáció a receptoldalnak és az AI-nak.

## 4. Integrációs ellenőrzés

Jelölés: TELJES = automatikus adatátvétel mindkét irányban; RÉSZBEN = egyirányú vagy feltételes; KÉZI = a felhasználónak kell átvinnie; DUPLIKÁLT = két külön implementáció; HIÁNYZIK.

### 4.1 recept → terv → lista → kamra → ajánlás

| Lépés | Állapot | Bizonyíték |
|---|---|---|
| recept → terv ("Tervhez adom", AI "Terv", hero "Tervbe teszem", húzás) | TELJES | `openPlanAdd`, e2e `planadd` |
| terv → bevásárlólista | TELJES | `weekPlan()` = terv + listExtras; `shoppingList` (unit+e2e); probe: autoPlan → 69 tétel, ≈114 290 Ft |
| recept → lista ("Listára") | RÉSZBEN | beleszámít a listába, de a **Listán nem látszik és nem törölhető** (csak a receptoldalon, `listdel`); a Meal Prep **nem** számolja (probe: `mealprepMentionsExtra=false`) |
| lista → kamra (vásárlás után) | HIÁNYZIK | nincs "megvettem" → kamra betöltés; a pipa (`S.checked`) csak megjelölés |
| kamra → lista (levonás) | TELJES | gramm + lejárat alapján (unit) |
| kamra → ajánlás | TELJES, DUPLIKÁLT | 5 helyen külön pantryMatch-rangsor (Kamra, Konyha, Leftover, Kezdőlap, AI); Leftover (`#/leftover`) a Kamra "Ebből főzhetsz" szűkebb, mennyiség nélküli másolata |
| ajánlás → terv/főzés | TELJES | Terv/Lista/Főzés gombok az AI és hero kártyákon (e2e) |

### 4.2 főzés → kamra-fogyasztás → napló → értékelés

| Lépés | Állapot | Bizonyíték |
|---|---|---|
| terv → főzőmód | TELJES | Konyha "Következő étkezés" -> `data-act=cook` |
| főzés → kamra-fogyasztás | **HIÁNYZIK** | probe: főzés végigvitele + "Kész" után `pantry` 0→0 (`cookDone`, `app.js:1184` csak `cookDraft = null`) |
| főzés → napló | **HIÁNYZIK** (KÉZI) | probe: `log` bejegyzések 0→0; a felhasználónak külön kell "Megettem ma" gombot nyomnia |
| napló → értékelés | **HIÁNYZIK** | grep: nincs rating/értékelés/visszajelzés a js/-ben; a kedvenc bináris |
| napló → ajánlás tanulás | HIÁNYZIK | a `frequentEntries` csak gyors újranaplózás; az ajánló nem tanul |

### 4.3 esemény → menü → lista → idővonal

| Lépés | Állapot | Bizonyíték |
|---|---|---|
| esemény (dátum, vendéglista, meghívó) | **HIÁNYZIK** | `studios.js:89` maga is kiírja: "Szavazások, események és meghívók még nincsenek megvalósítva" |
| menü (országmenü, vendégszám) | TELJES, DUPLIKÁLT | `#/menuk` mentett + link; `#/etterem` mentetlen másolat |
| menü → vendég-bevásárlólista | RÉSZBEN | `guestShopping` (`app.js:396`) kamrát figyelembe veszi, de a heti listától elkülönül; `#/etterem` nem |
| menü → főzési idővonal | RÉSZBEN | az AI `timelineCard` egy recepthez (lépés-percekből), menühöz/eseményhez összesített idővonal nincs |
| menü → ital | TELJES | főfogás italpárosítás a menüoldalon és az etteremben |

### 4.4 ital → Bár

| Lépés | Állapot | Bizonyíték |
|---|---|---|
| ital → napló (kcal, szénhidrát) | TELJES | `drank` -> gyors bejegyzés `s: snack`, e2e |
| ital ↔ recept párosítás | TELJES (szabályalapú) | `catalogPairings`; italok a Bárban megnyithatók |
| ital hozzávalók → kamra/lista | **HIÁNYZIK** | az ital `items` szabad szöveges tömb (VERIFIED: `typeof drinks[0].items[0] === 'string'`), nincs alapanyag-azonosító |
| Home Bar → elérhető italok | RÉSZBEN | csak az `base` mezőt (232 érték) hasonlítja, a többi hozzávalót nem |
| bulikalkulátor → lista | HIÁNYZIK | a számok megjelennek, de nem kerülnek bevásárlólistára; a bulisnack receptek külön link |

### 4.5 Egyéb integrációs hézagok

- A **Gasztroútlevél** manuális pipák, a főzés nem jelöli.
- A **Szakácskönyvek** és **Kedvencek** két külön gyűjtemény-mechanizmus.
- A **Meal Prep** és **Budget Chef** nem tud tervet építeni vagy módosítani; csak olvassák.
- **Kamra → AI:** működik ("Mi van a hűtőmben?").
- **Profil → minden:** a `okRecipes()` szűrés konzisztens (VERIFIED: katalógus, tervező, ajánlók, stúdiók mind használják), kivéve a helyettesítést (3.4).

## 5. A legfontosabb megállapítások (súlyozva)

1. **Helyettesítés megkerüli a profilszűrőket** (3.4, 3.4a): vegetáriánus/sertésmentes/vérnyomás-profilra sonkát ajánl; nincs teszt. Rövid javítás, nagy bizalmi kockázat.
2. **A főzés lánc megszakad** (4.2): a "Kész" nem naplóz, nem von le a kamrából, nincs értékelés. Ez az app fő értékajánlatának (főzés a tervből) legfontosabb hiányzó lépése.
3. **Az időzítők nem megbízhatók valós főzésnél** (3.10): memóriában élnek, nincs hang/rezgés/értesítés, két párhuzamos rendszer.
4. **Duplikált számítási logika** (3.3, 3.7, 3.8): 3 alapanyag-aggregáció, 5 kamra-rangsor, 3 helyettesítő, 3 szövegnormalizáló, 2 percértelmező (`ai.js:21` és `app.js:421`); a számok eltérhetnek (Meal Prep vs Lista). Javasolt: `core/` modul (aggregate, rank, substitute, parseMinutes).
5. **A tesztelt kód és a futó kód eltér**: `dailyOffers` (tesztelt) halott, `viewPremiumLab` (nagy halott blokk) bent maradt; a logikát hordozó `app.js`-nek nincs egységtesztje.
6. **12 "stúdió" valójában szűrt lista vagy link-elosztó** (BBQ, Breakfast, Street, Dessert, Family, Date Night, Shopping Optimizer, Sauce, Coffee, Magazin, Remix, Közösség): a Funkciótérkép és a PREMIUM-AUDIT "Ellenőrzött" felirata túlértékeli őket.
7. **A szerveres rész nincs bekötve** (`data/backend.json`: `origin: null`): AI-séf (generatív), fotóelemzés, URL-import, felhőszinkron mind letiltva; kód és Worker-teszt kész, élő próba nincs (NOT_VERIFIED).
8. **Adat-integráció:** 862/1000 alapanyag nincs egyetlen receptben sem; 165/1000 recepthez van fotó; az italok hozzávalói szövegek. A mennyiségi bővítés megelőzte a strukturális integrációt.
9. **Automatikus tervező rejtett küszöbei** (`fitnessMeal`): a felhasználó szénhidrátplafonját és étrendjét felülírják; vegán profilnál 7/28 slot üresen marad.
10. **DOM-méret**: 5 oldal 1000+ elemmel, lapozás nélkül; elfogadott asztali gépen, mobilon (NOT_VERIFIED valós eszközön) teljesítmény-kockázat.

## 6. Nem ellenőrizhető / blokkolt

- **Éles környezet** (jtdevzero.github.io/onismeret/etrend/): BLOCKED, a proxy tiltja; minden "éles-igazolt" mező NOT_VERIFIABLE, 5-ös szint egy funkcióra sem adható.
- **Offline/Service Worker tényleges futása:** NOT_VERIFIED (a böngészőteszt `serviceWorkers: 'block'`-ot használ); a precache-lista statikusan ellenőrizve (`sw.js`).
- **Valós mobil (iOS/Android), hang- és mikrofon-API, Wake Lock:** NOT_VERIFIED (csak Chromium/Playwright).
- **Szerveroldal** (Cloudflare Worker, Durable Object, OpenAI): csak tesztválaszokkal (unit) ellenőrzött; élő szolgáltatói próba BLOCKED (nincs kulcs, nincs hálózat).
- **Beszédfelismerés pontossága, AI-válasz minősége:** NOT_VERIFIED.
- **Az árak/tápértékek külső helyessége** (kézzel megadott bolti átlagárak): nincs forrás, nem összevethető.
