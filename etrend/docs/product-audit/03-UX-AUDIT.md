# 03 – UX-audit: navigáció, útvonalak, mikroszöveg (E fázis)

Hatókör: az `etrend/` SPARHELT PWA tényleges, futó állapota (statikus kiszolgálás, Playwright + Chromium), forráshivatkozásokkal. Az alkalmazás forrását nem módosítottam. A javaslatokat külön jelölöm (PROPOSED). A személyek, a Jobs-to-be-Done és a navigációs modellek a `07-INFORMATION-ARCHITECTURE.md` fájlban vannak; itt csak hivatkozom rájuk.

Jelölések: VERIFIED (futtatva vagy forrásból ellenőrizve), INFERRED (a bizonyítékokból következtetett), PROPOSED (javaslat), NOT_VERIFIED / BLOCKED (nem ellenőrizhető, ok megadva).

Bizonyíték-konvenciók: a képernyőképek relatív útvonala a `product-audit/` mappához képest (`screenshots/ux/…`). Forráshivatkozás: `fájl:sor` az `etrend/` alatt. A vizsgálati szkriptek a repón kívül vannak (`/tmp/claude-0/s/332131126910/scratchpad/audit/ux/`); a nyers mérés az ott lévő `results.json`, `crawl.json`, `offline.json`.

## 1. Módszer

- **Útvonal-bejárás (VERIFIED):** mind a 41 `ROUTES` kulcsot (`js/ui/app.js:1044`) és a `#/recept/<id>` útvonalat megnyitottam 390x844 érintős nézetben, kigyűjtöttem a `main` belső linkjeit, gombjait, címsorait (`crawl.json`). A bejövő linkekből és a `nav.js` konfigurációból számoltam az elérési távolságot (koppintásszám a kezdőlaptól, a mobil globális elemeivel: 5 tab + „Még” lap + appbar).
- **25 munkafolyamat-teszt (VERIFIED):** minden tétel külön, tiszta böngészőkontextusban (üres `localStorage`), 390x844 érintős nézetben, magyar területi beállítással; a kiindulási tesztadatot csak a böngészőkontextusban hoztam létre (UI-n keresztül vagy `localStorage`-ba). Az interakciószámot a szkript számolta (koppintás, mezőkitöltés, választás); az előkészítő lépéseket külön jelöltem és nem számoltam. Ahol a szkript kevesebbet mért, mint egy valódi felhasználó tenne, a „valós becslés” oszlopban jeleztem.
- **Mérési korlát:** a Chromium emulált érintése nem helyettesít valódi eszközt (görgetés, billentyűzet, rendszer-megosztólap). Valódi eszközön végzett tesztet nem végeztem (NOT_VERIFIED). Felhasználói tesztet nem végeztem; ami „zavaró”, az szakértői megítélés, nem mért felhasználói adat.
- **Célméret:** a 44 px a WCAG 2.5.5 (AAA) ajánlása, a 24 px a 2.5.8 (AA) minimuma; a szkript a kattintott elem befoglaló dobozát mérte.

## 2. Navigáció-audit

### 2.1 A jelenlegi struktúra (VERIFIED: `js/ui/nav.js`, `js/ui/app.js:1044-1096`)

- **9 terület + Profil** (`AREAS`, `nav.js:6-28`): Felfedezés, Tervezés, Konyha, AI-séf (ezek a mobil tabok), Élmények, Bár, Akadémia, Professional, Közösség, Profil.
- **Mobil:** 4 tab + „Még” gomb (`buildTabbar`, `nav.js:33-36`); a „Még” lap 9 csempét mutat (Élmények, Bár, Akadémia, Professional, Közösség, Profil, Táplálkozás, Bevásárlás, Funkciótérkép) és egy témaváltót (`buildMore`, `nav.js:46-52`). Képernyőkép: `screenshots/ux/wf18-more-open.webp`.
- **Mobil almenü nincs:** az almenüt (`sub`) csak az asztali oldalsáv rendereli, és csak az aktív területnél (`buildSidebar`, `nav.js:38-44`). Mobilon egy területen belül a testvéroldalakhoz csak az oldalakba ágyazott linkek vezetnek.
- **Appbar:** Keresés ikon (`#/receptek?kereses`), témaváltó, Profil (`app.js:71-80`).
- **Asztal:** oldalsáv minden területtel, az aktív terület almenüjével (`screenshots/ux/wfD-desktop-kitchen.webp`).
- **Útvonalak:** 41 `ROUTES`-kulcs + `#/recept/<id>`. Közülük 18 útvonal címe (document.title / h1) angol, lásd 5. szakasz.

### 2.2 Útvonal-leltár és elérhetőség (VERIFIED, `crawl.json`)

Az „Elérés” oszlop a legkevesebb koppintás a kezdőlaptól (globális mobil elemekkel). A „Tab/Még/Appbar” jelöli, ha a globális navigáció közvetlenül elvezet; „csak linkkel” az, ami nincs a menükben. A „Menü” oszlop: szerepel-e a `nav.js` `sub` listájában (asztali oldalsáv almenü).

| Útvonal | Cím (nav / title / h1) | Elérés (koppintás) | Bejövő belső link | Menü | Megjegyzés |
|---|---|---|---|---|---|
| `#/` | Felfedezés / Felfedezés / recept neve | 0 (Tab) | 3 oldal | nem | A h1 az aznapi ajánlott recept neve, nem oldalcím |
| `#/receptek` | Receptkatalógus / Receptek / Receptek | 1 (Appbar keresés vagy szekció-link) | 4 | igen | **Nem tab**: a fő katalógus mobilon nem látszik menüpontként |
| `#/recept/<id>` | – | 2+ | kártyák | – | 6 szekció, 3853 px hosszú |
| `#/menuk` | Országmenük | 1 (kezdőlap szekció-link) | 5 | igen | Mobilon sem tab, sem „Még” |
| `#/vendegmenu/<ország>` | Vendégmenü | 3 (menü mentése után) | 0 (feltételes) | nem | Csak mentett menüből érhető el |
| `#/szezon` | Szezonális konyha | 1 | 2 | igen | |
| `#/magazin` | SPARHELT Magazin | 3 (Még → Funkciótérkép) | **1 (premium)** | igen (csak asztal) | Mobilon csak a Funkciótérképről |
| `#/terv` | Heti terv | 1 (Tab) | 3 | igen | |
| `#/lista` | Bevásárlólista | 1 (kezdőlap gyorslink) | 6 + Még csempe | igen | Legtöbb duplikált belépő |
| `#/naplo` | Táplálkozás / Napló / Mai napló | 1 (kezdőlap „Részletek”) vagy Még | 2 + Még csempe | igen | Négy különböző név |
| `#/mealprep` | Meal Prep / Meal Prep Studio / Heti főzési előkészületek | 2 | 3 | igen | Három név |
| `#/budgetchef` | Költségkeret / Budget Chef / Budget Chef | 2 | 3 | igen | Vékony oldal (6. szakasz) |
| `#/shoppingoptimizer` | Bevásárlás-optimalizáló / Shopping Optimizer | 3 | **1 (premium)** | igen | Három linket tartalmazó oldal |
| `#/konyha` | Konyhai vezérlőpult / Konyha | 1 (Tab) | 1 | igen | |
| `#/kamra` | Kamra és hűtő / Kamra / Mi van otthon? | 1 (gyorslink „Hűtőm”) | 5 | igen | Négy név |
| `#/idozitok` | Időzítők / Főzési időzítők | 2 | 4 | igen | „Chef Mode” kicker |
| `#/tanyer` | Saját tányér / Tányér / Rakd össze… | 2 | 3 | igen | |
| `#/leftover` | Maradékok / Leftover Chef | 2 | 2 | igen | Vékony oldal |
| `#/ai` | AI-séf | 1 (Tab) | 2 | igen | Szabályalapú helyi motor |
| `#/online` | Szerveres stúdió | 2 | 3 | igen | Minden művelet letiltva (szerver nincs bekötve) |
| `#/remix` | Recept-remix / Recipe Remix | 3 | **1 (premium)** | igen | Duplázza a „Kapcsolódó receptek” szekciót |
| `#/elmeny` | Élménystúdió / Élmények | 1 (Még) | 2 | igen | |
| `#/datenight` | Date Night | 2 | 2 | igen | Két linkből álló oldal |
| `#/bbq`, `#/breakfast`, `#/street`, `#/dessert`, `#/family` | BBQ Master, Breakfast Club, Street Food, Dessert Studio, Family Kitchen | 2 | 1–2 (Élmények csipek) | **nem** | Szűrt receptlisták (regex), nincs menüpont |
| `#/gasztro` | Gasztroútlevél | 2 | 2 | igen | Kézi jelölőnégyzet-lista |
| `#/foodmatch` | Food Match | 2 | 4 | igen | Kétjátékos szavazás, nem ment |
| `#/etterem` | Vacsora otthon / Restaurant at Home | 2 | 3 | igen | Nem ment (6. szakasz) |
| `#/bar` | Itallap / Bár / Itallap | 2 (Még) | 2 | igen | 600 kártya lapozás nélkül |
| `#/homebar` | Home Bar | 3 | 2 | igen | |
| `#/coffee` | Kávé / Coffee Lab | 3 | 2 | igen | Regex-szűrt itallista |
| `#/akademia` | Akadémia / Főzési akadémia | 2 (Még) | **1 (premium)** | igen | |
| `#/academy` | – / Kitchen Academy / Kitchen Academy | – | **0** | nem | **Árva, duplikált oldal** (3 lenyíló szöveg, 1 link) |
| `#/sauces` | Szószkönyvtár / Sauce Library | 3 | 2 | igen | Regex-szűrt lista |
| `#/pro` | Professional Studio / Food cost és adatlapok | 2 (Még) | 1 (premium) | igen | |
| `#/kozosseg` | Háztartás és közösség | 2 (Még) | 1 (premium) | igen | Nagyrészt a Profil duplikátuma |
| `#/szakacskonyvek` | Szakácskönyvek | 3 | 2 | igen | A receptoldalról nem érhető el hozzáadás |
| `#/profil` | Profil | 1 (Appbar) | 2 | – | 44 984 px hosszú |
| `#/premium` | Funkciótérkép | 2 (Még) | 1 | – | A teljes térkép; az egyetlen hely, ahol a mobil minden területet lát |

Összegzés (VERIFIED):
- **Legnagyobb mélység: 3 koppintás** a kezdőlaptól, tehát az útvonalak nem „mélyek”. A gond a **felfedezhetőség**: a Receptek, az Országmenük, a Magazin, a Bevásárlás-optimalizáló, a Recipe Remix, a Szakácskönyvek mobilon nincs a tab-sávban és nincs „Még” csempe; a Receptek csak a keresés ikonon vagy egy kezdőlapi szekció-linken át érhető el.
- **Árva oldal:** `#/academy` (0 bejövő link, nincs menüben); `#/vendegmenu/<ország>` feltételesen elérhető. Kvázi-árva (csak a Funkciótérképről mobilon): `#/magazin`, `#/shoppingoptimizer`, `#/remix`.
- **Holt kód:** `viewPremiumLab()` (`app.js:872`) nincs bekötve a `ROUTES`-ba; régi stúdiócímkéket (Cocktail Lab, Party & Hosting, Fitness Kitchen) hordoz (VERIFIED: nincs hivatkozás).
- **Zsákutcák (VERIFIED):** (a) a főzés „Kész” gombja után a felhasználó a receptoldalon marad, nincs naplózási vagy következő lépés felajánlás (wf14); (b) a Szerveres stúdió összes gombja letiltva („Az éles SPARHELT-szerver még nincs bekötve”), az AI-séf mégis ide irányít a szabad szöveges kérdésekhez (wf19); (c) a Date Night két linkből áll, a Restaurant at Home eredménye sehová nem menthető (wf17); (d) az üres bevásárlólista „Ugrás a heti tervhez” linkje a kezdőlapra (`#/`) visz a tervoldal helyett (`app.js:797`, wf09, `screenshots/ux/wf09-list-empty-link-result.webp`).
- **Rejtett funkciók (VERIFIED):** a bevásárlólista link a heti tervben a „Műveletek” lenyíló alatt van (`<details>`); a „Rendszer szerint” téma csak a Profilban érhető el; az adatmentés/visszatöltés a 44 984 px hosszú Profil alján; a Recept „Link másolása” gombja a 3 853 px hosszú receptoldal legalján; a Kedvencek csak szűrőgombként létezik a Receptek oldalon (nincs önálló belépő); a szűrők alapból összecsukottak.

### 2.3 Duplikált belépési pontok (VERIFIED, `crawl.json`)

| Funkció | Belépési pontok (mobil) | Szám |
|---|---|---|
| Bevásárlólista | kezdőlap gyorslink, Heti terv „Műveletek”, Konyha widget, Kamra, Bevásárlás-optimalizáló, Funkciótérkép, „Még” csempe („Bevásárlás”), Tervezés almenü (asztal) | 8 |
| Kamra/készlet | gyorslink „Hűtőm”, Konyha „Kamra és hűtő” gomb és „Hűtőkészlet” widget, Meal Prep, Leftover, AI chip „Mi van a hűtőmben?”, Funkciótérkép, Receptek (kamra szerinti rendezés) | 8 |
| Napló/Táplálkozás | kezdőlap „Részletek”, „Még” csempe, Heti terv havi nézet cellái, receptoldal „Megettem ma”, Funkciótérkép | 5 |
| Receptek keresése | Appbar ikon, kezdőlap szekció-linkek, Receptkatalógus almenü (asztal), AI-séf szabad szöveg, Kamra „Összes recept”, Országmenük | 6 |
| „Mit főzzek ma?” | kezdőlap hero, kezdőlap gyorslink (AI), AI chip, Konyha „Következő étkezés”, Konyha „Ajánlott maradékfelhasználás” | 5 |
| Téma | Appbar ikon, „Még” lap gomb, Profil legördülő | 3 |
| Időzítő | Konyha gyorsgombok, Időzítők oldal, receptlépés-gomb, főzőmód időzítő (külön rendszer) | 4 |

Kettős mentés-fogalom (VERIFIED): „Mentés” a szív ikon (kedvenc), „Mentés fájlba” (adatmentés), „Menü mentése”, „Mentés saját ételként” – négy különböző jelentés ugyanazzal a szóval.

### 2.4 Interakciószám a gyakori feladatokra (VERIFIED/INFERRED)

A számok koppintások a kezdőlapról indulva, görgetés nélkül; „m” = a Playwright-szkript mérte, „b” = becslés a mért lépésekből.

| Feladat | Ma | Megjegyzés |
|---|---|---|
| Főzés indítása az ajánlott receptből | 1 (m) | A hero gombja; másik ajánlat +1 |
| „Mit főzzek ma?” gyorslinkről válasz | 2 (m) | A link csak kitölti a beviteli mezőt („mit fozzek”, ékezet nélkül), nem küldi el: +1 „Küldés” (`home.js:53`, `ai.js:84`, `screenshots/ux/wf19-ai-from-home.webp`) |
| Recept keresése névre | 3 (b) | ikon (1), mező megérintése (2), gépelés (3); az ikon után a fókusz a `main`-en van, nem a mezőn (m) |
| Heti terv automatikus kitöltése | 2 (m) | Tervezés tab + „Töltsd ki a hetet” |
| Bevásárlólista megnyitása a tervből | 3 (m) | Műveletek → Bevásárlólista; a kezdőlap gyorslinkjével 1 |
| Egy tétel kipipálása | 1 (m) | |
| Kamra: 1 alapanyag bejelölése | 2 (m) | Keresés + jelölőnégyzet; 10 alapanyag ≈ 20 interakció, nincs tömeges vagy „alapkészlet” mód |
| 5 perces időzítő | 2 (m) | Konyha tab + „5 perc”; egyedi névvel 5 (Konyha → Időzítők → név → perc → Indítás) |
| Étel naplózása recept oldaláról | 1 (m) | „Megettem ma” (a receptoldal alján) |
| Gyors kalóriabevitel a naplóba | 6 (b) | Még → Táplálkozás → Gyors bevitel fül → név → kcal → Naplózom |
| Recept adagjának 2,25 → 4,25 | 8 (m) | ±0,25 lépés, nincs számbevitel |
| Recept tervbe tétele | 3 (m) | Tervhez adom → (nap, étkezés előválasztva) → Hozzáadás |
| Vendégmenü + lista + link | 5 (m) | Országmenü → Menü mentése → Vendégmenü → vendégszám → Menülink másolása; a belépés a kezdőlap „Prémium menüsorok” szekcióján át |
| Koktél keresése | 4 (m) | Még → Bár → keresés → megnyitás |
| Adatmentés fájlba | 2 + hosszú görgetés (m) | Profil → (a lap végére) → Mentés fájlba |
| Téma váltása | 1 (m) | |

### 2.5 Navigációs megállapítások, súlyosság szerint

| ID | Megállapítás | Súly | Bizonyíték |
|---|---|---|---|
| N1 | A **Receptek** (a termék magja, 1000 recept) mobilon nem tab és nem „Még” csempe; a „Felfedezés” tab a kezdőlapra, nem a katalógusra visz. | Magas | `nav.js:8`, `wf04`, `wf05` |
| N2 | A mobilon **nincs terület-almenü**: a testvéroldalak (Heti terv ↔ Lista ↔ Napló, Konyha ↔ Kamra ↔ Időzítők) csak oldalba ágyazott linkeken át érhetők el, ezért 3 oldal (Magazin, Shopping Optimizer, Recipe Remix) mobilon csak a Funkciótérképről érhető el. | Magas | `nav.js:38-44`, `crawl.json` |
| N3 | **16–17 vékony „stúdió” útvonal** (egy szűrt lista, 2–3 link vagy egy jelölőnégyzet-lista) önálló menüpontként/oldalként, a mélyebb funkciók mellett azonos súllyal. | Magas | `app.js:987-1043` |
| N4 | Az **elnevezések** menü, oldalcím és h1 között eltérnek (Napló/Táplálkozás/Mai napló; Kamra/Mi van otthon?/Smart Fridge; Költségkeret/Budget Chef…). | Közepes | 5. szakasz |
| N5 | **Két időzítő-rendszer** (főzőmód: tartós, egy darab; konyhai időzítők: memóriában, több) nincs összekötve. | Magas | wf13, `app.js:892`, `app.js:1184` |
| N6 | A főzés befejezése után nincs „Naplózom / Megettem / Értékelem” lépés; a megfőzött étel nem kerül a naplóba. | Közepes | wf14 |
| N7 | A **Folytatás** (félbehagyott főzés) csak a Konyha oldalon jelenik meg, a kezdőlapon nem. | Közepes | wf12, wf25 |
| N8 | **Üres állapot hibás linkje** és félrevezető szöveg: lista üres → „Ugrás a heti tervhez” a kezdőlapra visz; Konyha: üres tervnél „A heti tervhez minden megvan”. | Közepes | wf09, `screenshots/ux/wfD-desktop-kitchen.webp` |
| N9 | **A heti terv sablon, nem naptár** (hétfő…vasárnap, hétről hétre ismétlődik); a „Hónap” nézet ugyanezt mutatja. A „Tervhez adom: Csütörtök” minden csütörtökre vonatkozik. Ezt a UI nem mondja ki a tervbe tételkor. | Közepes | wf07, wf08, `app.js:111-119` (`monthView`) |
| N10 | Az **adatmentés** a Profil alján, ~45 000 px-es oldalon; nincs horgony (`#/profil/izles` létezik, mentésre nem). | Közepes | wf21, wf23 |
| N11 | A **keresés** csak a receptekben működik; nincs globális kereső (italok, leckék, alapanyagok külön listák). | Alacsony | wf02 |
| N12 | Egy `#/academy` árva duplikátum és holt `viewPremiumLab` kód. | Alacsony | `app.js:872`, `1039` |

## 3. Modul-konszolidációs elemzés

Besorolás: **önálló modul** (saját adat/munkafolyamat), **alfunkció**, **megosztott motor** (közös logika több felületen), **kontextuális művelet** (a tárgyánál, nem külön oldalon), **szűrő/kollekció**, **háttérszolgáltatás**. A javasolt cél-struktúra a `07` fájlban.

| # | Átfedés | Mai állapot (bizonyíték) | Ítélet (PROPOSED) |
|---|---|---|---|
| 1 | **Okos hűtő vs kamra vs készlet** | Egyetlen adat: `S.pantry` + `S.pantryDetails` (`store.js`); négy felület: Kamra oldal („Smart Fridge · Készletáttekintés” panel, `app.js:758`), Konyha „Hűtőkészlet” widget, AI „Mi van a hűtőmben?”, Leftover Chef. Nincs szenzor vagy eszközkapcsolat, a „Smart Fridge” csak címke. Lejárati dátum és gramm az elemhez köthető. | **Egy önálló modul: „Készlet”** (kamra és hűtő egy fogalom). A „Smart Fridge” címke törlendő. „Ebből főzhetsz” **szűrő/nézet** a Készleten belül és a Receptekben („Kamra szerint”). A lejárat-figyelés **háttérszolgáltatás** (jelvény a Konyha/Készlet tabon, kezdőlapi kártya). |
| 2 | **Bevásárlás-optimalizáló vs lista** | A Shopping Optimizer oldal három linkből áll (Meal Prep, Lista, Budget Chef; `app.js:1040`). A lista már tartalmaz költségpanelt, csomagolás-kerekítést, kamra-levonást (`viewList` `app.js:783`, `costPanel` `app.js:800`). Meal Prep ugyanabból a tervből számol igényt. | **Megszüntetendő önálló modulként.** A lista az egyetlen bevásárlási felület; a költség és a csomagolási optimalizálás **alfunkció/panel** a listán; a Meal Prep a lista **nézete** („Főzési adagok”). Megosztott motor: `shoppingList()` (`core/shopping.js`). |
| 3 | **AI-séf vs Budget Chef vs Leftover Chef** | Ugyanaz a motor, három felület: AI `cheap` = Budget Chef (`ai.js`: vacsora költség szerint), AI `fridge` = Leftover Chef (`pantryMatch`), `rescue`. A Budget Chef és Leftover Chef 1–2 sornyi szűrt lista (`app.js:1003`, `1036`). A Receptek már tud „Alacsonyabb ár” és „Kamra szerint” rendezést és „Legfeljebb 2 alapanyag hiányzik” szűrőt. | **Megosztott motor + szűrők.** Az AI-séf marad a beszélgetős/célvezérelt belépő (kontextuális gyorsműveletek); a Budget Chef és a Leftover Chef **nem önálló modul**, hanem a Receptek **szűrő-előbeállításai** („Olcsón”, „Ami megvan”) és az AI gyorscsipek. A „keretösszeg” bemenet a Receptek szűrőjébe/az AI-ba kerül. |
| 4 | **Restaurant at Home vs Date Night** | Date Night: két link (Food Match, Menütervezés→Restaurant at Home; `app.js:1043`). Restaurant at Home: háromfogásos választó, **nem ment**, nincs vendégkártya (`app.js:987-1002`). Az Országmenük + Vendégmenü ugyanazt jobban csinálja: mentés, menükártya, bevásárlólista, link. | **Egy modul: „Vendégvacsora”** (az Országmenük + Vendégmenü motorjára). A Date Night **sablon/előbeállítás** (2 vendég, desszert, Food Match közös választás), a Restaurant at Home **szabad összeállítás mód** ugyanabban. Önálló Date Night/Restaurant oldal megszűnik. |
| 5 | **Party Studio vs Vendégmenü** | A „Party Studio” mint UI-elem nem létezik; ennek megfelelője a Bár oldali **Bulikalkulátor** (vendég, óra, ital) és a „Bulisnackek” lista (`app.js:707-733`), a Funkciótérképen „Party & Hosting” a holt kódban. A Vendégmenü ételre, a Bulikalkulátor italra szól, de külön vendégszám-állapottal (`ui.guests` vs `S.guestSettings`). | **Egy „Vendégség” modul két alfunkcióval:** étel (Vendégmenü) és ital (Bulikalkulátor), **megosztott vendégszám**. A Bulikalkulátor kontextuális művelet a Vendégmenün („Italok mennyisége”). |
| 6 | **Gasztroútlevél vs országmenük** | Az útlevél kézi jelölőnégyzetek listája (`S.passport`), semmilyen főzési/naplózási adathoz nem kötött (`app.js:1004`); az Országmenük menti a kiválasztott országmenüt (`S.countryMenus`). | **Alfunkció/háttérszolgáltatás:** a „bejárt konyhák” automatikusan származhat a megfőzött/naplózott receptekből és a mentett országmenükből; a kézi jelölés opció marad. Helye a Világkonyhák nézetben (Receptek), nem külön menüpont. |
| 7 | **Főzési mód vs időzítők** | Két rendszer: főzőmód-időzítő `S.cookDraft.endsAt` (tartós, 1 db), konyhai időzítők memóriában (`kitchenTimers` Map, több, elvesznek frissítéskor; `app.js:892`); a főzőmódbeli időzítő nem jelenik meg az Időzítők oldalon (wf13). Lejáratkor csak toast/szöveg, nincs hang/rezgés/értesítés (`grep vibrate|Notification|Audio` nulla találat). | **Megosztott motor + háttérszolgáltatás:** egyetlen, tartós időzítő-szolgáltatás (`endsAt` alapú), a főzőmód ennek **kontextuális nézete**; globális mini-sáv minden oldalon, az „Időzítők” nem külön menüpont (a Konyha tabon belül nézet). Hang/rezgés a lejáratkor kötelező elvárás (PROPOSED). |
| 8 | **Akadémia** | Valós tartalom: 8 lecke 2 útvonalban + 1000 alapanyagos ismertető (`studios.js` `viewAcademy`); emellett a **duplikált** Kitchen Academy (3 lenyíló, árva), Szószkönyvtár (regex-szűrt receptek) és az alapanyag-ismertető, ami a receptoldalról is megnyílik (`ingopen`). | **Önálló „Tanulás” modul** csak a leckékkel és alapanyag-ismertetővel; a tippek **kontextuális műveletek** (lépés mellett „Technika”, alapanyag mellett „Info” – már létezik). A Kitchen Academy törlendő, a Szószkönyvtár **szűrő** a Receptekben („Szószok”). |
| 9 | **Heti vs havi terv** | Egy adat (`S.plan`, 7x4 sablon); a „Hónap” az ugyanazon sablon ismétlése + naplózott kcal (`monthView`). | **Nézet** („Nap/Hét/Hónap”), nem külön terv. Átnevezés: „Hónap” → „Naptár”, és kimondani, hogy a hét sablon. (Valódi dátumos tervezés = új funkció, nem navigációs kérdés.) |
| 10 | **Tematikus stúdiók** (BBQ, Breakfast Club, Street Food, Dessert, Family Kitchen, Sauce Library, Coffee Lab) | Mind regex/tag-szűrt lista (`studioThemes`, `app.js:1030-1035`, `1037-1038`). | **Szűrő/kollekció** a Receptekben/Bárban („Kollekciók” sáv már létezik: `COLLECTIONS`). Önálló route-ok átirányítással megmaradhatnak a mélylinkekhez. |
| 11 | **Recipe Remix** | „Hasonló receptek” lista egy kiválasztott receptből (`app.js:1041`); a receptoldalon már van „Kapcsolódó receptek”. | **Kontextuális művelet** a receptoldalon; az önálló oldal megszűnik. |
| 12 | **Food Match** | Kétjátékos szavazás, nem ment (`app.js:1007`). | Alfunkció a Vendégvacsorán belül („Közös választás”). |
| 13 | **Közösség vs Profil** | A Közösség oldal a Profil háztartási listáját ismétli, + Szakácskönyvek összefoglaló + Food Match link + szerver-státusz; „Szavazások, események… még nincsenek megvalósítva” (`studios.js` `viewSocial`). | A **Háztartás** a Profilba, a Szakácskönyvek a Receptekbe (Gyűjtemények), a szinkron a Profilba. A „Közösség” menüpont megszűnik, amíg nincs valódi közösségi funkció. |
| 14 | **Kedvencek vs szakácskönyvek** | Két mentési fogalom (`favoriteRecipes`, `cookbooks`), nincs kapcsolat; szakácskönyvhöz receptoldalról nem adható hozzá (wf16). | **Egy „Gyűjtemények”** fogalom: a Kedvencek az alapértelmezett gyűjtemény; „Mentés gyűjteménybe” kontextuális művelet a receptoldalon. |

Összefoglaló: a 41 útvonalból **kb. 18 értékes önálló felület** marad (7 `07`-beli fő terület), a többi szűrő, nézet, kontextuális művelet vagy megosztott motor. A **mélylinkek megtartása** átirányítással kötelező (a `tests/browser.cjs` ~70 route-hivatkozást tartalmaz, `grep -o '#/[a-z]*'`).

## 4. Végpontok közötti útvonalteszt (25 munkafolyamat)

Környezet: Chromium, 390x844, érintés, `hu-HU`, Europe/Budapest; alapértelmezésben üres `localStorage`; az app statikusan kiszolgálva (`http://127.0.0.1:<port>/`), a tényleges `etrend/` build. A nyers eredmények: `results.json` (szkript: `e2e.cjs`). Konzolhiba vagy `pageerror` **egyik munkafolyamatban sem** keletkezett (VERIFIED, 25/25).

Eredmény-jelölés: ✔ sikeres és érthető · ◐ sikeres, de súrlódással/hiányossággal · ✖ nem teljesíthető vagy hibás.

### 4.1 Összesítő

| ID | Munkafolyamat | Interakció (mért / valós) | Eredmény | Fő probléma |
|---|---|---|---|---|
| wf01 | Első látogatás / onboarding | 1 / 1 | ◐ | Nincs onboarding; csendes alapértelmezések (2 fő, 2,25 adag, 2000 kcal) |
| wf02 | Recept keresése | 2 / 3 | ◐ | A keresés ikon nem fókuszálja a mezőt; csak receptek között keres |
| wf03 | Szűrés | 4 / 4 | ◐ | Összecsukott szűrők; a „aktív” jelvény nem számol minden szűrőt; görgetés elvész; nincs „Szűrők törlése” |
| wf04 | Kedvenc | 4 / 4 | ◐ | Dupla szív-gomb, „Mentés” szó; Kedvencek csak szűrő; nincs visszajelzés |
| wf05 | Recept megnyitása | 1 / 1 | ◐ | Másodlagos gombok a tab-sáv mögé csúsznak; hozzávalók a hajtás alatt |
| wf06 | Adag módosítása | 9 / 9 | ◐ | ±0,25 lépés, 8 koppintás 2 adagnyi változáshoz; 2,25 kiindulás |
| wf07 | Tervbe tétel | 3 / 3 | ◐ | A terv heti sablon (nap, nem dátum); három eltérő címke |
| wf08 | Heti terv | 5 / 2 | ✔ | Jó 1 koppintásos kitöltés; „Műveletek” rejti a Listát |
| wf09 | Bevásárlólista | 4 / 4 | ✖→◐ | Üres állapot linkje rossz helyre vezet |
| wf10 | Kamra kezelése | 4 / 2 per tétel | ◐ | 1000 jelölőnégyzet, 45 774 px; nincs tömeges bevitel; „Ebből főzhetsz” hiányzó fő alapanyaggal |
| wf11 | Bevásárlás kipipálása | 2 / 2 | ✔ | Jó; a cél kicsi vizuális elem, de a címke 44 px |
| wf12 | Főzési mód | 3 / 3 | ✔ | Jó teljes képernyős mód; Folytatás nem a kezdőlapon |
| wf13 | Időzítők | 8 / 8 | ✖→◐ | Két külön rendszer, memóriában vész el, nincs hang/rezgés |
| wf14 | Főzés befejezése | 5 / 5 | ◐ | Zsákutca: nincs naplózás/következő lépés |
| wf15 | Napló | 7 / 7 | ◐ | Négyféle név; 1000 elemű legördülő; gyors bevitel makró nélkül |
| wf16 | Szakácskönyv | 4 / 4 | ◐ | A receptoldalról nem érhető el; külön koncepció a kedvencektől |
| wf17 | Vacsora-esemény | 5 / 5 | ◐ | Két egymást átfedő útvonal; Restaurant at Home nem ment |
| wf18 | Koktél keresése | 4 / 4 | ◐ | 600 kártya lapozás nélkül; Home Bar nem kapcsolódik a Kamrához |
| wf19 | AI-séf | 3 / 3 | ◐ | Gyorslink csak kitölt; szerveres rész teljesen letiltva |
| wf20 | Megosztás | 3 / 3 | ◐ | Lista jó; recept-link a lap alján; terv nem osztható |
| wf21 | Háztartási adatok | 3 / 3 | ◐ | 45 000 px-es Profil; nincs háztartás-onboarding |
| wf22 | Téma | 2 / 1 | ✔ | Alapértelmezés „Light”, nem „Rendszer szerint” |
| wf23 | Export / import | 3 / 2 + görgetés | ◐ | Működik, hibakezelés jó; fotók nincsenek a mentésben; alul rejtett |
| wf24 | Offline | – | ◐ | SW csak https-en regisztrál; nincs offline jelzés; kép hiányzik |
| wf25 | Visszatérés | – | ◐ | Nincs „Folytatás” és „Mai terv” a kezdőlapon |

### 4.2 Részletes eredmények

Mezők: **Kiinduló állapot · Lépések · Várt / Tényleges · Interakció · Hibák · Zavaró címkék · Felesleges döntések · Adatmegmaradás · Mobil · Javaslat · Bizonyíték.**

#### wf01 – Első látogatás / onboarding
- **Kiinduló:** tiszta böngészőkontextus, `localStorage` üres.
- **Lépések:** megnyitás `#/` → a hero „Főzés indítása” megérintése.
- **Várt / Tényleges:** várt: rövid bevezető vagy a kulcsbeállítások (kik esznek, mit kerülsz) felajánlása. Tényleges: azonnal tartalom, **nincs onboarding, nincs allergia-/célkérdés**; a főzés azonnal elindul 2,25 adaggal.
- **Interakció:** 1. **Hibák:** nincs (konzol tiszta).
- **Zavaró címkék:** „Gasztro / Fitnesz / Háztartás / Profi” fókuszválasztó magyarázat nélkül (`home.js:13-18`); „Neked ajánljuk” (a személyre szabás alapja nem kimondott); „Prémium menüsorok” (nincs fizetős szint, INFERRED).
- **Felesleges döntések:** a kezdőlap 8 szekciója, 4430 px; a felhasználónak nem kell választania, de nem is irányítja semmi.
- **Adatmegmaradás:** az első betöltés után a `etrend.v1` kulcs **nem létezik**, csak az első módosításkor jön létre (`state: null`).
- **Alapértelmezések (VERIFIED, `store.js:20-28`):** 2 fő („Én” 1,25×, „Társam” 1,00×), 2000 kcal, férfi, 35 év, 80 kg, 178 cm; ezek a Mai egyenleg widgetben „napi célként” jelennek meg, mintha a felhasználó állította volna be.
- **Mobil:** nincs vízszintes túlcsordulás; a kezdőlap tab-sávja olvasható.
- **Javaslat (PROPOSED):** kihagyható 2 lépéses „Kik főznek? / Mit kerülsz?” első indításkor; az alapértelmezett adagok kimondása a hero mellett („2,25 adag – módosítás”).
- **Bizonyíték:** `screenshots/ux/wf01-home-top.webp`, `wf01-home-scrolled.png`, `wf01-first-cook.png`.

#### wf02 – Recept keresése
- **Kiinduló:** kezdőlap.
- **Lépések:** appbar keresés ikon → mező kitöltése „csirke”.
- **Várt / Tényleges:** várt: a mező fókuszban, azonnal gépelhető. Tényleges: az ikon `#/receptek?kereses` útvonalra visz, de a **fókusz a `main` elemen** marad, nem a `#q` mezőn → +1 koppintás. Találatok: „csirke” 153, „csirkee” 43 (elírás-tolerancia csak ≥5 betűnél, `app.js` `nearRecipeWord`), „paradicsom” 161, „zzzxq” → „Nincs találat… Szűrők törlése”.
- **Interakció:** mért 2, valós 3. **Hibák:** nincs.
- **Zavaró címkék:** a placeholder „Étel, konyha vagy alapanyag” jó; a gomb ikonja csak ikon (aria-label van).
- **Adatmegmaradás:** a keresés a memóriában marad vissza-navigáció után (`queryKeptAfterBack: "csirke"`), újratöltéskor törlődik.
- **Mobil:** jó; a találatok kártyák.
- **Javaslat:** a `?kereses` paraméter fókuszálja a mezőt; globális kereső (receptek + italok + leckék, N11).
- **Bizonyíték:** `screenshots/ux/wf02-search-csirke.webp`, `wf02-search-empty.png`.

#### wf03 – Szűrés
- **Kiinduló:** `#/receptek`.
- **Lépések:** Szűrők megnyitása → Vacsora → ≤ 30 perc → „30 g+ fehérje” kollekció → recept megnyitása → vissza → újratöltés.
- **Várt / Tényleges:** szűrők alapból **összecsukva** (1 extra koppintás); Vacsora+≤30: 325 találat; +kollekció: 268. A „2 aktív” jelvény csak a `meal/tag/time/onlyPantry/showBanned` mezőket számolja, a kollekciót, a konyhát, a Kedvenceket és a keresést **nem** (`app.js:308`) → félrevezető. Visszanavigálás után a szűrők megmaradtak (268), de a **görgetési pozíció 0-ra esett**. Újratöltés után minden szűrő törlődik (1000). **Nincs „Szűrők törlése” gomb** találatok mellett (csak üres állapotban).
- **Interakció:** 4–5. **Hibák:** nincs.
- **Zavaró címkék:** „Fogás: Mind / Desszert / Bulisnack” (a „Fogás” és az „Étkezés” keveredik), „Kamra szerint” rendezés (nem kamra-szűrő).
- **Felesleges döntések:** két szűrőréteg: kollekciók (chipek) és „Szűrők és rendezés” (összecsukott) ugyanazt a találatot szűkítik.
- **Adatmegmaradás:** csak memóriában.
- **Mobil:** a gombok 38 px magasak (77x38, 86x38, 113x40; 44 px alatt).
- **Javaslat:** aktív szűrők összesítő sora „Törlés” gombbal; nyitott szűrőpanel kézi tömörítésig; görgetés-visszaállítás.
- **Bizonyíték:** `screenshots/ux/wf03-filters-closed.webp`, `wf03-filters-open.png`, `wf03-filters-applied.png`.

#### wf04 – Kedvenc mentése és visszakeresése
- **Lépések:** recept megnyitása → „Mentés” → vissza a katalógushoz → „Kedvencek” szűrő.
- **Tényleges:** a mentés 1 koppintás, `aria-pressed=true`, **visszajelzés (toast) nincs**; a receptoldalon **két szív-gomb** van (fotón és az akciósoron), mindkettő felirata „Mentés”. A kedvencek csak szűrőként érhetők el a Receptek oldalon (`#recipe-favorites`), önálló belépő/oldal nincs; a találatszám „1 találat”.
- **Interakció:** 4. **Hibák:** nincs. **Zavaró címke:** „Mentés” (négy jelentés, 2.3).
- **Adatmegmaradás:** `favoriteRecipes` a `localStorage`-ban marad újratöltés után (VERIFIED).
- **Mobil:** a „Kedvencek” szűrő 126x40.
- **Javaslat:** „Kedvenc” felirat, „Gyűjteményeim” belépő (14. átfedés).
- **Bizonyíték:** `screenshots/ux/wf04-fav-saved.webp`, `wf04-fav-filter.png`.

#### wf05 – Recept megnyitása
- **Lépések:** kezdőlap hero cím → receptoldal.
- **Tényleges:** 6 szekció (Alapanyagok, Elkészítés, Tápérték, Helyettesítések, Italpárosítás, Kapcsolódó), 3853 px. Az első képernyőn: fotó, cím, tény-sor, „Főzés indítása” (y=672), de a **„Listára” (y=784) a fix tab-sáv mögé kerül**, a „Mentés/Tervhez adom” (y=732) a sáv határán. A hozzávalók csak görgetéssel látszanak.
- **Interakció:** 1. **Hibák:** nincs; vízszintes túlcsordulás nincs.
- **Zavaró címke:** „Nehézség: Közepes/Könnyű” becslés (tooltip: „Becslés a lépésszámból és az időből”) – nem kimondott a kártyán.
- **Adatmegmaradás:** –. **Mobil:** a fotó ~290 px a hajtás fölött.
- **Javaslat:** rögzített akciósáv (Főzés / Terv / Lista) vagy a hozzávalók előrébb hozása; a tab-sáv ne takarjon akciót (alsó `padding`).
- **Bizonyíték:** `screenshots/ux/wf05-recipe-top.webp`, `wf05-recipe-mid.png`, `wf24-offline-recipe.png` (ugyanaz az elrendezés).

#### wf06 – Adag módosítása
- **Tényleges:** kiindulás „2,25 adag” (2 főből: 1,25+1,00), a stepper ±0,25. **8 koppintás** 2,25 → 4,25; a mennyiségek helyesen skálázódnak (416 g → 786 g). A lépésszövegek adagja nem változik (statikus szöveg). Az adagszám újratöltés után visszaáll 2,25-re.
- **Interakció:** 9. **Zavaró:** „2,25 adag” magyarázat nélkül; a „Kevesebb adag / Több adag” felirat csak aria-label.
- **Javaslat:** számmező vagy gyors választók (1, 2, 4, 6); „2 fő” felirat „2,25 adag” helyett (a háztartási szorzó magyarázva).
- **Bizonyíték:** `screenshots/ux/wf06-servings-8taps.webp`, `app.js:1250` (`serv`).

#### wf07 – Recept tervbe tétele
- **Lépések:** „Tervhez adom” → párbeszéd (Nap, Étkezés) → „Hozzáadás a heti tervhez”.
- **Tényleges:** párbeszéd a mai nappal előválasztva; az étkezés a recept első `meals` eleme („Snack” egy uborkasalátánál); toast: „Bekerült a tervbe: Csütörtök, Snack.” Tervben `[0,0,0,1,0,0,0]`.
- **Interakció:** 3. **Zavaró címkék:** „Tervhez adom” (gomb) / „Tervhez adás” (párbeszéd címe) / „Hozzáadás a heti tervhez” (gomb) / „Tervbe teszem” (kezdőlap) / „bekerült a mai tervbe” (toast) – öt megfogalmazás ugyanarra.
- **Felesleges döntés:** a nap neve (hétfő…vasárnap) **minden hétre** ismétlődik (N9); ezt a párbeszéd nem mondja ki.
- **Adatmegmaradás:** igen. **Mobil:** rendben.
- **Bizonyíték:** `screenshots/ux/wf07-planadd-dialog.webp`, `wf07-plan-after-add.png`.

#### wf08 – Heti terv összeállítása
- **Kiinduló:** üres terv (28 „Választás” hely).
- **Lépések:** „Töltsd ki a hetet” → áthelyezés párbeszéd megnyitása/bezárása → Hónap nézet → Műveletek.
- **Tényleges:** 1 koppintás kitölti mind a 28 helyet (napi átlag 2001 kcal, fehérje 174 g, heti költség ≈ 81 720 Ft); toast: „A heti terv minden helye ki van töltve.” A „Műveletek” lenyíló rejti az „Új hét tervezése”, „Hét ürítése”, „Bevásárlólista” elemeket. A „Hónap” a sablon ismétlését mutatja, a leírás magyarázza. A „Hét ürítése” és az újratervezés megerősítést kér (`app.js:1203-1204`).
- **Interakció:** mért 5 (a felfedező lépésekkel), alapfeladat 2. **Hibák:** nincs.
- **Zavaró:** „Töltsd ki a hetet” jó, de a „Műveletek” általános; a „Hónap” nézet nem hónap.
- **Adatmegmaradás:** 28 hely újratöltés után (VERIFIED).
- **Mobil:** Áthelyezés ikon 36x44, Hónap gomb 68x38 (kicsi).
- **Bizonyíték:** `screenshots/ux/wf08-plan-empty.webp`, `wf08-plan-auto.png`, `wf08-plan-move-dialog.png`, `wf08-plan-month.png`.

#### wf09 – Bevásárlólista
- **Lépések:** üres lista → „Ugrás a heti tervhez” → terv kitöltése → Műveletek → Bevásárlólista.
- **Tényleges:** üres állapot: „A heti terv még üres… Ugrás a heti tervhez”, de a link `#/`, a **kezdőlapra** visz (`app.js:797`, VERIFIED: landing `#/ | Fasolada…`). Kitöltött tervvel: 69 tétel, „0 / 69 tétel a kosárban”, ≈ 114 290 Ft, 9 823 px.
- **Interakció:** 4. **Hiba:** hibás link (közepes).
- **Zavaró címke:** „Amit erre a hétre venni kell” (h1) vs menü „Bevásárlólista”.
- **Adatmegmaradás:** a lista a tervből számolt; a pipák külön (`S.checked`).
- **Javaslat:** az üres állapot `#/terv` linkkel és „Töltsd ki a hetet” gombbal.
- **Bizonyíték:** `screenshots/ux/wf09-list-empty.webp`, `wf09-list-empty-link-result.png`, `wf09-list-filled.png`.

#### wf10 – Kamra kezelése
- **Tényleges:** az oldal 1000 jelölőnégyzetet renderel 10 kategóriában (45 774 px); a keresés szűr; jelölés után megjelenik tételenként gramm és lejárati dátum mező. 4 névre keresett alapanyag (csirkemell, tojás, paradicsom, hagyma első találata) bejelölése után az „Ebből főzhetsz” 8 receptet ajánl, **köztük olyat, amelynek a fő alapanyaga hiányzik** (pl. „Mustáros lazac…: Hiányzik: Lazacfilé, Csiperkegomba”) – az „Ebből főzhetsz” cím és a „Hiányzik” sor ellentmond. Nincs tömeges bevitel vagy „alapkészlet” sablon. „Kamra ürítése” **megerősítés nélkül** töröl (`app.js:1252`, nincs `confirm`, nincs visszavonás).
- **Interakció:** tételenként 2 (keresés + jelölés).
- **Zavaró címkék:** „Kamra” / „Mi van otthon?” / „Smart Fridge · Készletáttekintés” / „Hűtőkészlet” / „Kamra és hűtő”; „Konyhai stúdiók” gomb (a holt `viewPremiumLab` címe) a Funkciótérképre mutat.
- **Mobil:** a jelölőnégyzet 22x22, de a címke-felület 358x44 (a koppintható terület rendben, wf11 mérés).
- **Adatmegmaradás:** `S.pantry` (VERIFIED, 3 tétel mentve).
- **Bizonyíték:** `screenshots/ux/wf10-pantry-top.webp`, `wf10-pantry-search.png`, `wf10-pantry-recommend.png`.

#### wf11 – Bevásárlás kipipálása
- **Tényleges:** 2 tétel kipipálva → „2 / 69 tétel a kosárban”, `is-done` stílus, a pipák újratöltés után megmaradnak; a sorrend nem változik. Címke-felület 358x44.
- **Interakció:** 2. **Hibák:** nincs. **Zavaró:** „kosárban” a pipa jelentésére (ide: „megvettem”); „Pipák törlése” bizalmas stílus.
- **Mobil:** kényelmes; a lista hosszú (9 823 px), **rögzített folyamatjelző** nincs (NOT_VERIFIED, nem találtam).
- **Bizonyíték:** `screenshots/ux/wf11-list-checked.webp`.

#### wf12 – Főzési mód
- **Tényleges:** teljes képernyős párbeszéd, szegmentált folyamatjelző, nagy lépés-szöveg, előre kitöltött időzítő (a lépés szövegéből vagy 5 perc), „Következő” 56 px magas nagy gomb, „Összes hozzávaló” lenyíló, eszközök: Felolvasás / Leállítás / Hangparancs / Ébren tartás. A bezárás (X) megőrzi a piszkozatot (`cookDraft.index=1`). Folytatás: Konyha oldalon („Aktív főzés / Főzés folytatása”), **a kezdőlapon nincs**.
- **Interakció:** 3 (recept, indítás, következő). **Hibák:** nincs.
- **Zavaró:** „Leállítás” (mit állít le? a felolvasást); „Hangparancs”, „Ébren tartás” kiegészítők magyarázat nélkül; a lépés mellett nem látszik az adag/hozzávaló összefoglaló, csak a lenyílóban.
- **Mobil:** jó, a legjobb képernyő a teszt során.
- **Javaslat:** „Leállítás” → „Felolvasás leállítása”; Folytatás a kezdőlapra.
- **Bizonyíték:** `screenshots/ux/wf12-cook-step1.webp`, `wf12-cook-step2.png`, `wf12-kitchen-resume.png`.

#### wf13 – Időzítők
- **Tényleges:** a Konyha „5 perc” gombja elindít egy memóriabeli időzítőt (megjelenik az Időzítők oldalon is), az Időzítők oldalon név+perc+Indítás több időzítőt indít. **Újratöltés után az összes elvész** (`(üres)`; az oldal ezt kimondja: „A lap bezárásakor az időzítők elvesznek”). A főzőmód időzítője **külön, tartós rendszer** (`cookDraft.endsAt`), és **nem jelenik meg** az Időzítők oldalon (`timersPageShowsCookTimer: nem jelenik meg`). A receptlépés „N perces időzítő” gombja a memóriabeli rendszerbe ír. Lejáratkor **csak toast/szöveg**; hang, rezgés, Notification API nincs (`grep`: 0 találat).
- **Interakció:** 8 (a felfedező lépésekkel); 5 perces gyors időzítő 2.
- **Hibák:** a funkció megbízhatósága (mobilon a lapot az OS elaltathatja → időzítő elvész). Súly: magas.
- **Zavaró címkék:** „Chef Mode” kicker, „Főzési időzítők” / „Időzítők”.
- **Mobil:** a gyorsgomb 89x36.
- **Javaslat:** egy tartós, `endsAt` alapú szolgáltatás, hang/rezgés, globális mini-sáv (3. szakasz, 7. sor).
- **Bizonyíték:** `screenshots/ux/wf13-kitchen.webp`, `wf13-timers-two.png`, `wf13-cook-timer.png`.

#### wf14 – Főzés befejezése
- **Tényleges:** az utolsó lépésben „Kész” gomb; megnyomás után a párbeszéd bezárul, a `cookDraft` törlődik, a felhasználó a receptoldalon marad, **nincs naplózás-felajánlás, értékelés vagy következő lépés**; a napló üres (`log: {}`).
- **Interakció:** 5 (3 lépéses receptnél). **Hiba (UX-zsákutca):** a „Megettem ma” gomb a receptoldal alján van, a „Kész” után nem emeli ki semmi.
- **Zavaró:** „Kész” (a főzés vagy a napló kész?).
- **Javaslat:** a „Kész” után kis lap: „Naplózod? / Értékeled? / Maradék a Készletbe?”.
- **Bizonyíték:** `screenshots/ux/wf14-cook-last.webp`, `wf14-after-done.png`.

#### wf15 – Napló
- **Tényleges:** a napi gyűrű, makrók, víz; gyors bevitel („éttermi ebéd”, 750 kcal) → „1250 kcal maradt”; víz +1 pohár; az adat újratöltés után megmarad. A „Recept” fül egy **~1000 elemű natív legördülő** (kereshetetlen). Gyors bevitelnél a makrók 0 g-ként kerülnek mentésre (P/C/F nincs megadva).
- **Interakció:** 7. **Hibák:** nincs.
- **Zavaró címkék:** nav „Táplálkozás”, title „Napló”, h1 „Mai napló”, kicker „Táplálkozás”; gombok „Naplózom” / „Megettem” / „Megettem ma”.
- **Mobil:** „Gyors bevitel” fül 111x38.
- **Javaslat:** kereshető választó a receptekhez; egy elnevezés („Napló”).
- **Bizonyíték:** `screenshots/ux/wf15-log-top.webp`, `wf15-log-entry.png`.

#### wf16 – Szakácskönyv
- **Tényleges:** a szakácskönyv létrehozható (név + Létrehozás), recept hozzáadható egy ~1000 elemű legördülőből; a **receptoldalon nincs „Hozzáadás szakácskönyvhöz”** (VERIFIED: `recipePageHasCookbookButton: false`). Mobilon 3 koppintás távolság (Még → Közösség → Szakácskönyvek).
- **Interakció:** 4. **Zavaró:** két párhuzamos mentési fogalom (Kedvencek vs Szakácskönyvek).
- **Javaslat:** „Mentés gyűjteménybe” a receptoldalon (14. átfedés).
- **Bizonyíték:** `screenshots/ux/wf16-cookbooks-empty.webp`, `wf16-cookbook-added.png`.

#### wf17 – Vacsora-esemény
- **Útvonal A (Országmenük):** a menü a kezdőlap „Prémium menüsorok” szekcióján át érhető el (nem tab/Még) → „Menü mentése” → „Vendégmenü” (meghívó) → vendégszám → „Menülink másolása” (toast: „A menülink a vágólapra került.”); a vendégoldal menükártyát, italpárosítást és bevásárlólistát ad (13 alapanyag 6 főre). **Útvonal B (Date Night → Menütervezés → Restaurant at Home):** három legördülő + vendégszám → eredmény, **nem menthető**, nincs menükártya, nincs link.
- **Interakció:** A: 5. **Hibák:** nincs.
- **Zavaró:** két párhuzamos eszköz ugyanarra a feladatra; „Vacsora otthon” (menü) vs „Restaurant at Home” (cím); toast „A menüt elmentettem.” E/1 (a rendszer beszél).
- **Mobil:** a vendégkártya szövegsorai sűrűek („Kezdőfogás Caprese-nyársak” egy sorban, `wf17-guest-menu.png`) és az italgombok szövege duplázódik („Hibiszkuszos fizz” gomb + félkövér szöveg) – vizuális minőség, a 02/DESIGN fázis tárgya.
- **Javaslat:** egy „Vendégvacsora” belépő (3. szakasz, 4–5. sor).
- **Bizonyíték:** `screenshots/ux/wf17-more-sheet.webp`, `wf17-menuk.png`, `wf17-menu-saved.png`, `wf17-guest-menu.png`, `wf17-datenight.png`, `wf17-etterem.png`.

#### wf18 – Koktél keresése
- **Tényleges:** Még → Bár → keresés „gin” → 60 ital (a keresés az összetevőkre is illeszkedik: „virgin” is „gin”-t tartalmaz → a 60 találat nem mind gin-alapú; a találat-relevancia NOT_VERIFIED) → ital megnyitása (Gin Tonic: 170 kcal, 13 g szénh., Naplózom/Mentés/Új kép). Az alaplista **600 kártyát lapozás nélkül** rendel (a receptek 24-esével lapoznak). A Home Bar (`#/homebar`) az „italalapokat” listázza ismétlődő, nem normalizált elemekkel (Campari / Campari és prosecco / Campari és vermut / alkoholmentes…) és **nem kapcsolódik a Kamra készletéhez** (`S.barStock` külön).
- **Interakció:** 4. **Zavaró címkék:** „Bár” (menü) / „Itallap” (h1) / „Bar Studio” (kicker); „Kávé” / „Coffee Lab”; „Bulikalkulátor”.
- **Javaslat:** lapozás vagy virtualizálás; „Mit tudok kikeverni a meglévőkből” a Készlet adataiból (JTBD 9, `07`).
- **Bizonyíték:** `screenshots/ux/wf18-more-open.webp`, `wf18-bar-search.png`, `wf18-drink-dialog.png`.

#### wf19 – AI-séf
- **Tényleges:** a kezdőlap „Mit főzzek ma?” gyorslinkje az AI-séf oldalra visz és a beviteli mezőt **„mit fozzek” szöveggel (ékezet nélkül, slug) tölti ki, de nem küldi el** (`screenshots/ux/wf19-ai-from-home.webp`). A „Mi van a hűtőmben?” üres kamránál érthető választ ad és a Kamra felé terel. A szabad szöveg („mivel helyettesíthetem a tejfölt”) **működik** (alapanyag-helyettesítés a katalógusból). Ismeretlen kérdésre: „Erre a kérdésre a helyi receptmotor nem tud válaszolni… a szerveres AI-séf szükséges” + link. A **Szerveres stúdió összes gombja letiltva** („Az éles SPARHELT-szerver még nincs bekötve”, toast ugyanez).
- **Interakció:** 3. **Átláthatóság:** az oldal kimondja, hogy „Helyi receptmotor… generatív AI a szerveres stúdióban” (jó). Ugyanakkor az **„AI-séf” név és az „AI” ikon a tab-sávban kiemelt helyen** (`tabbar-ai`) szabályalapú, nem generatív rendszert jelöl: elvárás-eltérés (INFERRED).
- **Javaslat:** a gyorslink azonnal futtassa a „today” szándékot; a szerveres rész elrejtése, amíg nincs bekötve; az „AI” címke csak a szerveres módhoz.
- **Bizonyíték:** `screenshots/ux/wf19-ai-from-home.webp`, `wf19-ai-fridge-empty.png`, `wf19-ai-freetext.png`, `wf19-online-studio.png`, `wf19-online-result.png`.

#### wf20 – Megosztás
- **Tényleges:** a lista „Megosztás” `navigator.share`-t használ (szimulált: cím „Bevásárlólista”, 3 356 karakter, kategóriák szerint csoportosítva), egyébként vágólapra másol (VERIFIED: a vágólap tartalma). A „Másolás” gomb külön. A recept „Link másolása” (`shareRecipe`) a receptoldal **legalján** van. A vendégmenü-link működik (wf17). A heti terv és a szakácskönyv **nem osztható**.
- **Interakció:** 3. **Zavaró:** „Megosztás” és „Másolás” két gomb ugyanarra, ha a böngésző nem tud megosztani.
- **Mobil:** a valódi rendszer-megosztólap NOT_VERIFIED (emulált `navigator.share`).
- **Bizonyíték:** `screenshots/ux/wf20-recipe-share-buttons.webp`.

#### wf21 – Háztartási adatok
- **Tényleges:** a Profil az appbar ikonjáról 1 koppintás; „Kik esznek?” a lap tetején (név, adagszorzó 0,25 lépésben, hozzáadás/törlés, max 8 fő); új fő alapértelmezett szorzója 1, a teszt után 0,75; az összesítés „3,00 adag étkezésenként”. Allergia bejelölése → „803 recept választható a 1000-ből”. A Profil **44 984 px hosszú** (ezer kizárható alapanyag-chip). A Közösség oldal ugyanezt a listát olvasásra mutatja, a szinkron „Szerver nincs bekötve”.
- **Interakció:** 3. **Zavaró:** „adagszorzó” kifejezés magyarázata hosszú; „Amit nem szeretek” (kizárás) vs „Kizárások”.
- **Adatmegmaradás:** igen (people, allergens).
- **Mobil:** az allergia-jelölő input 22x22 (a chip-címke mérete NOT_VERIFIED).
- **Javaslat:** háztartás-lépés az onboardingban; a „Nem szeretem” lista kereshető/összecsukott.
- **Bizonyíték:** `screenshots/ux/wf21-profile-top.webp`, `wf21-profile-people.png`, `wf21-community.png`.

#### wf22 – Téma váltása
- **Tényleges:** az appbar hold/nap ikon 1 koppintással vált világos↔sötét, ez **felülírja a rendszerbeállítást**; a „Rendszer szerint” csak a Profil legördülőjében van. Alapértelmezett téma `light` (`store.js:27`), nem „rendszer”: sötét módú eszközön is világos indul (VERIFIED forrásból, vizuálisan nem mértem). A témanevek: „SPARHELT Light / SPARHELT Noir / Rendszer szerint”; a gomb aria-felirata „Sötét téma”.
- **Interakció:** 1 (appbar). **Adatmegmaradás:** `theme: "system"` megmarad újratöltés után.
- **Bizonyíték:** `screenshots/ux/wf22-dark-home.webp`.

#### wf23 – Export / import
- **Tényleges:** „Mentés fájlba” letölti az `etrend-mentes.json`-t (33 kulcs, 2 020 bájt egy kitöltött tervvel); „Minden adat törlése” natív `confirm()`; „Visszatöltés fájlból” helyreállítja a tervet (28 hely); hibás fájlra: „Ez a fájl nem olvasható SPARHELT-mentésként; az adataid nem változtak.” (jó hibaüzenet). A mentés `JSON.stringify(S)` (`app.js:1330`) → a **saját fotók (IndexedDB `etrend-media`) nincsenek benne** (VERIFIED forrásból), erről a felület nem tájékoztat.
- **Interakció:** 2 + a Profil alja (~45 000 px). **Hibák:** nincs.
- **Javaslat:** horgony `#/profil/mentes`; figyelmeztetés a fotókról; „Mentés” menüpont a Még lapon.
- **Bizonyíték:** `screenshots/ux/wf23-profile-backup.webp`, `wf23-after-import.png`, `wf23-bad-import.png`.

#### wf24 – Offline használat
- **Kiinduló és módszer:** az alkalmazás csak **https** alatt regisztrál service workert (`app.js:1641`), ezért http-n (a teszt fő környezete) nincs offline mód (VERIFIED). Külön, önaláírt tanúsítványú https helyi szerveren (`offline.cjs`) manuálisan regisztráltam az `sw.js`-t; a **gyártási automatikus regisztráció ellenőrzése itt BLOCKED** (nincs hozzáférés az éles környezethez, a proxy tiltja).
- **Tényleges (SW aktív):** offline újratöltés 200, `Receptek / 1000 találat`; a heti terv (28 hely) offline is látszik; főzési mód nyílik; a víz-napló offline is ment. A gyorsítótár: 52 shell-elem, 43 kép (csak a már megnézett fotók). **Egy korábban nem látott recept fotója offline hiányzik** (törött kép ikon a fotó helyén). **Nincs offline jelzés** (nincs sáv/figyelmeztetés). A Szerveres stúdió a kapcsolattól függetlenül le van tiltva.
- **Interakció:** –. **Mobil:** valódi mobilböngészőn NOT_VERIFIED.
- **Javaslat:** offline jelzés; a törött kép helyett helyőrző; az első indításkor opcionális „Képek letöltése offline-hoz”.
- **Bizonyíték:** `screenshots/ux/wf24-offline-recipes.webp`, `wf24-offline-plan.png`, `wf24-offline-recipe.png`, `wf24-offline-online-studio.png`; nyers adat: `offline.json`.

#### wf25 – Visszatérés (másnap)
- **Módszer:** ugyanabban a böngészőkontextusban a rendszeridőt +1 nappal eltoltam (`addInitScript`), a `localStorage` megmaradt: kitöltött terv, kedvenc, félbehagyott főzés (2. lépés).
- **Tényleges:** a kezdőlapon új hero („Gulyásleves burgonya nélkül · MA EBÉDRE · MAGYAR”), „Mai egyenleg” nullázva (0 kcal, 2000 maradt), **nincs „Főzés folytatása” és nincs „Mai terv”** a kezdőlapon (a Heti terv „Péntek” napot jelöli „Ma”-ként). Nincs sorozat/emlékeztető/újdonság-jelzés.
- **Javaslat:** „Ma” blokk a kezdőlapon: mai terv, folytatás, lejáró készlet.
- **Bizonyíték:** `screenshots/ux/wf25-return-home.webp`, `wf25-return-plan.png`.

#### Kiegészítés: asztali nézet
1440x900: az oldalsáv az aktív terület almenüjét mutatja, így az asztali elérés 2 kattintás; az árva és kvázi-árva oldalak asztalon sem érhetők el menüből (`wfD-desktop-home.png`, `wfD-desktop-kitchen.png`, `wfD-desktop-recipes.png`, `wfD-desktop-plan.png`). Asztali teljesen végigmért munkafolyamatot nem futtattam (NOT_VERIFIED).

### 4.3 A tesztek összesített tanulságai
1. A **fő útvonalak mélysége jó** (1–3 koppintás), a hibák a **felfedezhetőségben, a zsákutcákban és a következetlenségben** vannak.
2. A **három legerősebb élmény:** 1 koppintásos heti terv kitöltés (wf08), főzési mód (wf12), bevásárlási pipálás (wf11).
3. A **három legsúlyosabb hiba:** időzítők elvesznek és nincs jelzésük (wf13); főzés befejezése zsákutca (wf14); az üres lista linkje a kezdőlapra visz (wf09).
4. A **terv sablon-jellege** (N9) és az **adag 2,25** (wf06) az első perctől félreérthető.

## 5. Mikroszöveg-audit (magyar, rövid)

Forrás: a `main` szövegei, `TITLES` (`app.js:1045`), `nav.js`, toastok (`grep toast(`), valamint a bejárt oldalak. Szöveges (nyelvészeti) ellenőrzést anyanyelvi lektor nélkül végeztem; a javaslatok PROPOSED.

### 5.1 Felesleges angol címkék (VERIFIED, 18 útvonalcím + 5 egyéb)

| Jelenlegi | Hol | Magyar javaslat |
|---|---|---|
| Budget Chef | title, h1 (menü: „Költségkeret”) | Olcsó fogások / Költségkeret |
| Leftover Chef | title, h1 (menü: „Maradékok”) | Maradékból főzök |
| Shopping Optimizer | title, h1 (menü: „Bevásárlás-optimalizáló”) | (megszűnik; lista) |
| Recipe Remix | title, h1 | Hasonló receptek |
| Kitchen Academy | title, h1 (árva duplikátum) | (megszűnik) |
| Sauce Library | title, h1 (menü: „Szószkönyvtár”) | Szószok |
| Coffee Lab | title, h1 (menü: „Kávé”) | Kávék |
| Family Kitchen | title, h1 | Családi konyha (a tematikus chipben már magyar) |
| Restaurant at Home | title, h1 (menü: „Vacsora otthon”) | Vendégvacsora |
| Date Night | title, h1, menü | Randivacsora / Vacsora kettesben |
| Food Match | title, h1, menü | Közös választás (a Közösségben már így hívják) |
| BBQ Master, Breakfast Club, Street Food, Dessert Studio | title, h1 | Grill, Reggeli, Utcai étel, Desszert |
| Home Bar | title, h1 | Házi bár |
| Meal Prep Studio / Meal Prep | title, menü | Heti előkészítés |
| Professional Studio | title, „Még” lap | Profi eszközök |
| Smart Fridge · Készletáttekintés | Kamra panel (`app.js:758`) | Készlet (a „Smart Fridge” félrevezető, nincs szenzor) |
| Chef Mode | Időzítők kicker (`app.js:896`) | (törlendő) |
| Bar Studio, Food Scanner, AI Food Scanner | Bár kicker, AI oldal | Itallap, Ételfotó-elemzés |
| „Prémium menüsorok” | kezdőlap | Menüsorok (nincs fizetős szint) |

### 5.2 Következetlen terminológia (VERIFIED)

| Fogalom | Változatok | Javasolt egy név |
|---|---|---|
| Napló | Táplálkozás, Napló, Mai napló | **Napló** |
| Készlet | Kamra, Kamra és hűtő, Mi van otthon?, Hűtőkészlet, Hűtőm, Készlet, Smart Fridge | **Készlet** (kamra és hűtő) |
| Mentés | Mentés (kedvenc), Mentés fájlba, Menü mentése, Mentés saját ételként | **Kedvenc**; **Biztonsági mentés**; „Menü mentése” marad |
| Tervbe tétel | Tervhez adom, Tervhez adás, Hozzáadás a heti tervhez, Tervbe teszem, Választás | **Tervbe** (+ „Hozzáadás a tervhez” a párbeszédben) |
| Vásárlás | Bevásárlólista, Bevásárlás, beszerzendő tétel, bevásárolandó alapanyag, „venni kell” | **Bevásárlólista**; „megvenni való” |
| Időzítő | Időzítők, Főzési időzítők, Időzítő (perc), Chef Mode | **Időzítők** |
| Étkezés | Étkezés, Fogás, Snack, Bulisnack | **Étkezés** (reggeli/ebéd/vacsora/nasi); **Fogás** csak menün (előétel/főétel/desszert) |
| Adag | adag, adagszorzó, „2,25 adag”, „fő” | „fő” és „adag” külön mutatása |
| Italok | Bár, Itallap, Bar Studio, Cocktail Lab | **Italok** |
| Tanulás | Akadémia, Főzési akadémia, Kitchen Academy | **Tanulás** / Akadémia |

### 5.3 Szó szerinti fordítás és kellemetlen megfogalmazás (INFERRED, lektorálandó)
- „Fogyaszd felelősséggel.” (a „drink responsibly” tükörfordítása; megszokott: „Mértékkel fogyaszd.” vagy „Alkoholt csak mértékkel.”) – `app.js` bár figyelmeztetés.
- „Segíts megmenteni ezt az ételt.” (AI gyorscsip, a „rescue” tükörfordítása; jelentése: maradék felhasználása) → „Mit főzzek a maradékból?”.
- „Nem fér bele a profilodba.” → „Nem felel meg a beállításaidnak.”
- „A menüt elmentettem.” – E/1 (a program beszél); a többi toast E/3, tárgyias → „Menü mentve.”
- „Pipák törlése” → „Jelölések törlése”.
- „Átadás” (Food Match: a készülék átadása) → „Tovább a második játékosnak”.
- „Töltsd ki a hetet” – jó, természetes.
- „Szerver nincs bekötve”, „Az éles SPARHELT-szerver még nincs bekötve” – fejlesztői szóhasználat → „A felhős funkciók ebben a verzióban még nem érhetők el.”
- „Mai egyenleg” (a kalóriamérleg pénzügyi metaforája) – érthető, de a „Napi kalória” egyszerűbb.

### 5.4 Hibaüzenetek és üres állapotok (VERIFIED)
- **Jó példa:** „Ez a fájl nem olvasható SPARHELT-mentésként; az adataid nem változtak.” (mi történt + mi nem romlott el).
- **Gyenge:** „Adj meg 1–720 egész percet.” jó, de a mező nincs jelölve hibaállapotban (toast, nem mezőközeli); „Érvénytelen dátum.” (nincs javítási útmutatás); „A mentés nem sikerült: a böngésző tárhelye nem érhető el.” (nincs teendő: pl. „Szabadíts fel helyet, vagy ments fájlba”).
- **Félrevezető üres állapot:** Konyha, üres terv: „A heti tervhez minden megvan” (0 beszerzendő tétel) – üres tervnél nem igaz állítás (`screenshots/ux/wfD-desktop-kitchen.webp`).
- **Hibás üres állapot linkje:** lista (wf09).
- **Megerősítés:** „Kamra ürítése” megerősítés nélkül; „Hét ürítése” megerősítéssel (következetlen).

## 6. Magyar UX-írási útmutató (PROPOSED)

1. **Megszólítás:** tegező, de nem hivalkodó; a program ne beszéljen E/1-ben („elmentettem”), hanem állapotot közöljön: „Menü mentve.”
2. **Gombfeliratok:** ige + tárgy, a művelet eredményét előlegezve („Hozzáadás a tervhez”, „Lista másolása”); egy művelet egy neve az egész appban. Nincs „Mentés” önmagában; a kedvenc „Kedvenc”, a fájl „Biztonsági mentés”.
3. **Egy fogalom, egy szó:** a 5.2 táblázat a kötelező szószedet (Készlet, Napló, Bevásárlólista, Időzítők, Italok, Tanulás, Tervbe).
4. **Angol szó csak akkor, ha a magyar használatban is bevett** (pl. „meal prep” NEM az; „grill” igen). Márkaszintű címkét (Noir, Light) ne használjunk beállításnévként: „Világos / Sötét / Rendszer szerint”.
5. **Címek:** az oldalcím = a menüpont neve (egyezés a nav, a `document.title` és a h1 között); a recept-ajánló oldal h1 helyett „Ma ebédre” stb.
6. **Hibaüzenet-sablon:** *Mi történt* + *mi nem veszett el* + *mit tehetsz*. Példa: „Nem sikerült menteni. A böngésző tárhelye megtelt. Ments biztonsági másolatot, majd szabadíts fel helyet.” A mezőhibák a mező mellett, `aria-describedby`-vel.
7. **Üres állapot:** mondd meg, miért üres, és adj egy elsődleges műveletet: „Még nincs terved. Töltsd ki a hetet egy koppintással.” [Töltsd ki].
8. **Számok és mértékegységek:** tizedesvessző, nem törhető szóköz az érték és a mértékegység között („2,25 adag”, „450 kcal”, „12 500 Ft”); dátum „2026. december 10.”; a nagybetűs kicker (CSS) forrásszövege legyen normál kisbetűs.
9. **Fogalmak magyarázata a használat helyén:** „adag” és „fő” (2 fő = 2,25 adag az adagszorzók miatt), „heti terv” (sablon: minden héten ugyanaz).
10. **Állítás-fegyelem:** ne állítson olyat, ami nincs (Smart Fridge, AI, „Prémium”, „minden megvan”); kritikus (egészség, allergén) szövegnél a meglévő „Tájékoztató jellegű szűrés, nem orvosi tanács” típusú mondat marad.
11. **Értesítés/Toast:** max. 1 mondat, múlt idejű állapot („Menü mentve.”), mellette `Visszavonás` ahol törlés történik.
12. **Hang és irányítás:** főzési módban 1 utasítás/képernyő, felszólító mód, rövid mondatok; az irányító gombok szó szerint a következő/előző lépést nevezik.

## 7. Korlátok és ami nem ellenőrizhető
- Valódi eszközös (iOS/Android) teszt, rendszer-megosztólap, értesítések, képernyő-ébren-tartás, hangfelolvasás: NOT_VERIFIED (emulált Chromium).
- Az éles https környezet SW-regisztrációja és a GitHub Pages kiszolgálás: BLOCKED (a proxy tiltja az elérést); az offline működést helyi https szerveren, kézi regisztrációval mértem.
- Felhasználói tesztelés nem történt; a „zavaró” és „felesleges” megjelölések szakértői megítélések (INFERRED).
- A hangulat- és vizuális minőség (kontraszt, tipográfia) nem e dokumentum tárgya.
