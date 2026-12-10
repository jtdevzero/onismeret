# Concept A – Contemporary Culinary Studio (prototípus-jegyzet)

Audit fázis H. Statikus HTML + CSS, JS nélkül; a vezérlők nem működnek (minden oldal tetején: "Prototípus – a vezérlők nem működnek"). Belépő: `index.html`. Az alkalmazás forrásához nem nyúltam.

## 1. Fájlok
| Képernyő | Fájl | Képernyőkép (`screens/`) |
|---|---|---|
| Mobil főoldal 390 px | `mobile-home.html`, `mobile-home-dark.html` | `mobile-home[-dark]-390[-full].webp` |
| Asztali főoldal 1440 px | `desktop-home.html`, `desktop-home-dark.html` | `desktop-home[-dark]-1440[-full].webp` |
| Receptfelfedezés | `discover.html` (reszponzív) | `discover-390/1440[-full].webp` |
| Receptrészlet | `recipe.html` (Bibimbap karfiolrizzsel) | `recipe-390/1440[-full].webp` |
| Konyha-vezérlőpult | `kitchen.html`, `kitchen-dark.html` | `kitchen[-dark]-390/1440[-full].webp` |
| Főzési mód | `cook.html`, `cook-dark.html` | `cook[-dark]-390/1440[-full].webp` |

Közös: `tokens.css` (tokenek, @font-face), `proto.css` (komponensek), `contrast.py` + `contrast.json` (kontrasztszámítás). A `-full` képek teljes oldalasak; a mobil alsó tabsáv (`position:sticky`) a teljes oldalas felvételen a tartalom közepére "csúszik", ez a felvétel műterméke. A 390×844 / 1440×900 képek az első képernyőt mutatják. Készítés: Playwright + Chromium, deviceScaleFactor 1, `file://`.

## 2. Koncepció
Egy önbizalmas, "stúdió"-jellegű, szerkesztői recepttár: a fotó az egyetlen nagy színfelület, minden más meleg semleges és tinta. A keret csendes (hajszálvonalas kártyák, nincs árnyék, kis sugarak), az akcentus kizárólag az elsődleges művelethez (Főzés indítása), a linkekhez, az aktív tabhoz és a folyamatjelzőhöz tartozik. A hierarchia: 1 hero-ajánlat, alatta rövid, tabulált számadatok (idő, kcal, fehérje), majd sínek. A navigáció a 07-INFORMATION-ARCHITECTURE.md **A modelljét** mutatja (Ma · Receptek · Terv · Konyha · Még; PROPOSED, a mai app tabjai mások), az asztali oldalsáv ugyanazt a 5 elemet tartalmazza (az IA 4. elve).

Nem hoztam létre nem létező funkciót: minden vezérlő a mai kódból ismert (szűrők: étkezés, idő ≤15/≤30, rendezés, "legfeljebb 2 alapanyag hiányzik", válogatások; adaglépték; Főzés indítása, Tervhez adom, Listára, Megettem ma; időzítő, felolvasás, hangparancs, ébren tartás; Konyha-widgetek: következő étkezés, időzítők, hűtőkészlet, bevásárlás, heti költség, maradékfelhasználás). A kijelölt vizuális változtatások: a 02-VISUAL-AUDIT javaslatai (kisebb tokenskála, nincs NAGYBETŰS kicker, min. 13 px, kicsi tokenizált sormagasság-készlet, Fraunces elhagyása).

## 3. Valós tartalom és képek
- Receptek, idők, kcal/fehérje/szénhidrát/zsír (`macrosOf` az alapanyagokból, a `js/core/nutrition.js` függvényével számolva), becsült költség (`costOf`), nehézség (`difficulty` szabály), mennyiségek (`fmtAmount`, 2 adag): `data/recipes*.json`, `ingredients.json`; konyha-nevek `js/core/cuisines.js`; konyha-darabszámok az adatból (pl. koreai 29, thai 27, 1000 recept, 22 ország, 165 fotós recept a 12-IMAGE-AUDIT szerint).
- Képek: csak a 12-IMAGE-AUDIT.md PREMIUM listájából, helyes recept–kép párral: moqueca, tandoori-csirke, thai-garnelaleves, bibimbap, pho-leves, shakshuka, lazac-sparga, steak-rukkola, kung-pao-csirke, padlizsan-parmigiana, nizzai-salata, cilbir-tojas, pulykas-chili, cacio-e-pepe, gorog-csirkesalata, menemen, bulgogi-tal, larb (a főoldali asztali "Reggelire és desszertnek" sín kártyái: menemen, chia-puding, cilbir-tojas, tiramisu-pohar, szintén PREMIUM). Relatív hivatkozás: `../../../../assets/img/` (kártyán `t/` 480 px-es bélyeg, heróként az eredeti 960 px). A WRONG_DISH/LOW_QUALITY/DUPLICATE képek nincsenek használva. A receptlap alján a fotó-forrásjelölés ugyanazt a szöveget adja, mint az app ("Fotó: szerző, licenc, Wikimedia Commons. A kép illusztráció…").
- **Szemléltető minta-adat** (nem a valós profilból, jelölve a felületen "Minta adat" / a bannerben): Mai egyenleg (1 240 / 2 000 kcal), futó időzítők, hűtőkészlet-lejáratok, heti költség (18 400 Ft), a főzési mód futó időzítője (04:37) és kipipált hozzávalói. A "Bevásárlás" tételei a Moqueca valós alapanyagai.
- Nincs `alt` (a mai app is dekoratívnak kezeli, lásd 12-IMAGE-AUDIT); éles bevezetésnél `alt` mező javasolt.

## 4. Tipográfia
Egyetlen család: **Manrope** (a repóban: `assets/fonts/manrope-latin(-ext)-wght-normal.woff2`, változó 200–800, OFL), fallback `system-ui`. Nincs letöltés. Kortárs geometrikus groteszk; a "stúdió" érzést a szoros betűköz és a súlykontraszt adja, nem a második betűcsalád (Fraunces nincs használva: a 02-VISUAL-AUDIT szerint 126 KB-ot kérne alig látható hatásért).

| Token | Érték | Használat |
|---|---|---|
| `--fs-display` | clamp 40→60 px, 800, −.035em, sormagasság 1,08 | hero, főzési lépés (asztali: 52 px) |
| `--fs-h1` | 36 px, 800 | oldalcím |
| `--fs-h2` | 26 px, 700, −.02em | szekciócím |
| `--fs-h3` | 20 px, 700 | kártyacím, nagy cím |
| `--fs-lead` | 18 px | lépések szövege, bevezető |
| `--fs-body` | 16 px, 1,55 | törzs |
| `--fs-small` | 14 px | metaadat, gomb |
| `--fs-caption` | 13 px | címke (minimum; 12 px alatt nincs, a 02 audit 772 hibás elemével szemben) |
| `--fs-num` | 32 px, 800, tabular | KPI-számok |

Kisbetűs/mondatkezdő kicker (nincs `text-transform:uppercase`: magyar ékezetes szövegnél jobb). `font-variant-numeric: tabular-nums` minden számon.

## 5. Színek és kontrasztok (WCAG 2.2, relatív luminancia, `contrast.py` → `contrast.json`, 55 pár, mind megfelel)
Világos téma "meleg kő": bg `#F3F0EA`, surface `#FBFAF7`, surface-2 `#E9E4DA`, ink `#1C1B18`, ink-2 `#45413A`, muted `#615D54`, accent (kiégett agyag) `#9A3716`, accent-tint `#F0DACE`, vezérlő-keret `#8A8478`. Sötét: bg `#141311`, surface `#1D1B18`, ink `#F3EFE7`, accent `#E8916B`, on-accent `#1B0D06`. Adatszínek (fehérje/szénhidrát/zsír): zöld `#2B6648` / borostyán `#7F5A10` / lila `#6A4A8C` (sötétben világosabb változat). Szín mindig szöveggel is társul.

| Pár | Világos | Sötét |
|---|---|---|
| ink / bg | 15,14 | 16,19 |
| ink / surface | 16,50 | 14,98 |
| ink-2 / bg | 8,92 | 11,64 |
| muted / bg | 5,77 | 7,24 |
| muted / surface-2 | 5,18 | 5,95 |
| accent / bg (link) | 6,30 | 7,69 |
| accent / surface | 6,86 | 7,11 |
| accent / accent-tint (címke) | 5,33 | 5,98 |
| on-accent / accent (gomb) | 7,16 | 7,85 |
| fehérje / szénh. / zsír a surface-en | 6,50 / 5,97 / 6,77 | 8,95 / 9,06 / 7,79 |
| err / warn a surface-en | 7,02 / 5,68 | 7,13 / 9,06 |
| vezérlő-keret / bg (nem szöveges, 3:1) | 3,27 | 4,17 |
| fókuszgyűrű (ink) / bg | 15,14 | 16,19 |

Sötét hero-panel és banner (mindkét témában): szöveg `#F3EFE7` / `#1C1B18` 15,02; másodlagos `#BDB6A8` 8,55; CTA szöveg `#1B0D06` az `#E8916B`-on 7,85. A legalacsonyabb szöveg-pár: warn a surface-2-n, világos, 4,68 (≥ 4,5). A hajszálvonalas elválasztó (`--line` 1,45:1) szándékosan dekoratív; vezérlők (input, chip, szegmens) a 3:1-es `--line-strong`-ot használják. Szöveg fotón nincs (a hero szöveg tömör sötét panelen / a fotó alatt), így a kép tartalmától független a kontraszt. Nem mértem: a Chromium-renderelt tényleges pixelkontrasztot (a számítás a tokenekből történt), valódi eszközt.

## 6. Elrendezési elvek
- **Mobil:** egy oszlop, 20 px oldalszél, alsó tabsáv (5 elem, aktív: tinta + akcentus-vonal), a hero fotó teljes szélességben, alatta a cím és egy 52 px-es elsődleges gomb + mentés ikon. Sínek vízszintesen görgethetők (CSS scroll-snap, nincs JS).
- **Asztal:** 248 px oldalsáv (IA A modell, mobillal azonos 5 elem), a főoldal hero kétoszlopos (fotó 1,55 : sötét infópanel), jobb oldali sticky "Mai egyenleg" sáv; receptek 4 oszlopos rács; recept: kétoszlopos (sticky alapanyag-panel + lépések); Konyha: 4 oszlopos bento; Főzés: lépésszöveg 52 px balra, időzítő + hozzávalók jobbra, rögzített lábléc nagy Előző/Következő gombokkal.
- **Kompakt interakció:** elsődleges gomb 44–52 px (mobil), 40–48 px (asztal); chip 40 px, másodlagos 36 px (WCAG 2.2 2.5.8 minimum 24 px teljesül); szűrők mobilon `<details>`-ben (összecsukva), asztalon egy sorban.
- Sűrűség-szabály: oldalanként 1 hero/fókusz, kártyán legfeljebb 3 adatsor, szekciónként egy "Mind" link.

## 7. Erősségek / gyengeségek
Erősségek: a fotók a legvonzóbbak (nagy, vágott keretek), igen tiszta hierarchia és kevés szín; a fő CTA mindenhol egyértelmű; a Főzési mód sötétben jól olvasható (lépésszöveg 30–52 px, 7,85:1 időzítő); egyetlen betűcsalád, nulla extra betöltés; a meglévő token-struktúrával (bg/surface/ink/accent, Noir) szinte 1:1 megfeleltethető.
Gyengeségek: a koncepció **a fotóminőségre épül** – a katalógus 83,5%-ának nincs fotója, 42/197 kép PREMIUM, és a stílusuk heterogén (12-IMAGE-AUDIT); a fotó nélküli kártyákat (kulturált helykitöltő) ebben a prototípusban nem terveztem meg (nem használtam fotó nélküli receptet): a rács üres kártyákkal jóval gyengébb lenne. A hajszálvonalas, nagyon visszafogott stílus kevésbé "gasztro-melegséget" ad, mint a mai serif-hang igénye (BRAND-IDENTITY); az akcentus agyagbarna a mai terrakottához közeli, így a márka-folytonosság jó, de a megkülönböztethetőség kicsi. A teljes oldalas képeken látszik, hogy a főoldal mobilon hosszú (1 876 px). Nem készült: fotó nélküli állapot, hibaállapot, üres állapot, Noir a recept/felfedező képernyőre (a tokenek megvannak).

## 8. Megvalósíthatóság a jelenlegi kódbázisban
Magas. A tokenek a `src/css/00-tokens.css` neveivel egyező szerkezetűek (bg/surface/ink/muted/accent, `[data-theme=dark]`), tehát átváltás: értékcsere + `--fs-*`, `--s-*`, `--r-*` skála szűkítése (a mai ~20 clamp-méret és 12 sormagasság egyesítése). A komponensek a meglévő sablonokkal egyeznek (`recipeCard`, `viewRecipe`, `viewKitchen` bento, `.cook-*`), a HTML-struktúra nagyrészt megmarad, a módosítás elsősorban CSS (`src/css/*.css`, utána `python3 etrend/build.py`). Új markup: asztali hero-split a főoldalon, a Mai egyenleg jobb sávja már létezik, "Konyhák" chip-sor a felfedezőn (az app `cuisine` kártyákat már ismeri). A mobil navigáció (Receptek mint tab) a 07 IA A modell migrációja; ez nem CSS, hanem `nav.js AREAS` + aliasok. Kockázat: a `tests/browser.cjs` és a vizuális QA szelektorai (osztálynevek) ha változnak, frissítendők.

## 9. Teljesítmény- és karbantartási hatás (becslés, nem mérés)
- Betűtípus: Manrope marad (a repóban már betöltött 2 fájl); Fraunces (126 KB, 2 kérés) elhagyható → kb. −126 KB első betöltésnél (a 02 audit adata).
- CSS: a prototípus teljes CSS-e 28 KB nyers (proto.css) + 3 KB token; az app mai CSS-ével nem összemérhető (nem azonos funkciókészlet), nem becsülök arányt.
- Képek: kártyán a `t/` bélyeg (480 px), hero az eredeti – megegyezik a mai gyakorlattal; a nagyobb, szerkesztői fotókeret (hero 960 px) a főoldalon +~60–130 KB (a mai hero is eredeti kép). `loading="lazy"` a kártyákon, `fetchpriority="high"` a hero képen.
- JS: nincs szükség új JS-re a vizuális réteghez.
- Karbantartás: kevesebb tokenérték (≈10 betűméret, 4 sormagasság, 9 térköz) → egyszerűbb; a kontrasztellenőrzés (`contrast.py`) CI-be köthető (a repóban már van `tools/contrast.py`, azt kell bővíteni a fenti párokkal). Egy betűcsalád, nincs két hang → a márka kevésbé differenciált, de olcsóbb.

## 10. Nem ellenőrizhető / korlátok
Valódi eszközök és Safari renderelése (NOT_VERIFIED); felhasználói teszt nem volt; a "szebb/jobb" megítélés szubjektív. A kontrasztok számítottak, nem képernyő-pixel mérések. A szemléltető számok (egyenleg, időzítők, lejáratok) kitaláltak és jelölve vannak.
