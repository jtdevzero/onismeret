# Concept C – Cinematic Kitchen OS (prototípus-jegyzet)

Audit fázis H. Izolált, statikus prototípus: sima HTML + CSS, külső könyvtár nélkül, nincs JS. Az app forrásához nem nyúltam. Minden oldal tetején feltűnő sáv: „Prototípus – a vezérlők nem működnek".

Jelölések: VERIFIED = itt mértem/megnéztem; INFERRED = következtetés; PROPOSED = javaslat; NOT_VERIFIED = nem ellenőrzött (ok megadva).

## 1. Fájlok

| Fájl | Mit mutat | Képernyőkép (`screens/`) |
|---|---|---|
| `home-mobile.html` | Mobil főoldal (390 px): fotós hero, kontextuális „Főzés folyamatban" kártya, mai egyenleg (gyűrű+sávok), sínek | `home-mobile-390.webp` + `-full.webp` |
| `home-desktop.html` | Asztali főoldal (1440 px): oldalsáv, hero + jobb oldali „konyhapult" (folytatás, egyenleg, időzítők) | `home-desktop-1440.webp` + `-full.webp` |
| `discover.html` | Receptfelfedezés: kereső, szűrőcsipek, konyhák (valós darabszámmal), fotós rács | `discover-390/1440` |
| `recipe.html` | Receptrészlet: filmes hero, tápérték, energiaeloszlás-sáv, hozzávalók, lépések, allergének, fotó-forrásmegjelölés | `recipe-390/1440` |
| `kitchen.html` | Konyha-vezérlőpult: következő étkezés, aktív időzítők, készlet, „ebből főzhetsz" | `kitchen-390/1440` |
| `cook.html` | **Főzési mód**, 2. lépés, futó időzítővel (sötét) | `cook-390/1440` |
| `cook-step3.html` | Főzési mód, 3. lépés, még el nem indított időzítővel | `cook-step3-390/1440` |
| `cook-ingredients.html` | Főzési mód előkészítés: hozzávaló-ellenőrzőlista | `cook-ingredients-390/1440` |
| `cook-done.html` | Elkészült: Naplóba / vissza | `cook-done-390/1440` |
| `cook-daylight.html` | Ugyanaz, mint `cook.html`, de a világos „napfényes" tokenkészlettel (`.theme-daylight`) | `cook-daylight-390/1440` |
| `tokens.css`, `c.css` | Saját tokenek és komponensek | |
| `tools/contrast.py`, `tools/contrast2.py`, `tools/contrast*.json` | A kontrasztszámítás és eredménye (sötét / napfényes) | |

Az oldalak a `file://` alatt is megnyithatók (relatív hivatkozások: képek `../../../../assets/img/`, betűk `../../../../assets/fonts/`). A HTML-t egy generátorral állítottam elő (a scratchpadben, nem a repóban); a kimenet kézzel is szerkeszthető sima HTML.

## 2. Valós tartalom

- Receptek: `etrend/data/recipes.json` (név, idő, hozzávalók, lépések, kép-metaadat). A tápértékeket nem írtam be kézzel: az alapanyag-adatokból számoltam (`items` × `ingredients.json` per 100 g), ahogy az app is. Pl. Shakshuka: 398 kcal, 22 g fehérje, 18 g szénhidrát, 24 g zsír.
- Képek: csak olyan recept-kép pár, amelyet a `12-IMAGE-AUDIT.md` a PREMIUM sávba sorol (42 közül 16-ot használok): shakshuka, lazac-sparga, tandoori-csirke, bibimbap, thai-garnelaleves, pho-leves, steak-rukkola, moqueca, padlizsan-parmigiana, kung-pao-csirke, toltott-paprika, menemen, nizzai-salata, spanyol-tortilla, aguachile, joghurtos-tal. Nem használtam WRONG_DISH, LOW_QUALITY vagy DUPLICATE képet. A kártyákon a 480 px-es `assets/img/t/` bélyeg, a hero-n a teljes méretű fájl van.
- A receptoldal az app szövegével azonos forrásmegjelölést ad („Fotó: szerző, licenc, Wikimedia Commons. A kép illusztráció, az étel ettől eltérhet").
- Konyhák darabszáma valós (az adatból számolva, 1000 recept: fitnesz 328, olasz 67, …; az oldalon látható értékek: koreai 29, vietnámi 22, brazil 10 …).
- **Minta-adat** (nem valós, `MINTA-ADAT` címkével jelölve): mai egyenleg (1 240/2 000 kcal stb.), a kamra mennyiségei és lejáratai, az „ebből főzhetsz" hányadok. Ezek az UI-vizualizáció illusztrációi; a valós app adataival nem azonosak.
- A „Ehhez a lépéshez" hozzávalókat a lépés szövege alapján rendeltem a lépésekhez (hagyma, paprika, fokhagyma, fűszer → 1. lépés; passata → 2.; tojás → 3.; feta → 4.). Az app receptadatában nincs lépés–hozzávaló kapcsolat (`steps` szöveglista, `items` lista), ezért ez **PROPOSED** adatbővítés vagy kézi/heurisztikus hozzárendelés.
- Időzítők: a lépés szövegéből („8–10 percig", „5–6 percig"). Az appban a lépéshez `stepMinutes()` rendel perceket, `startTimer`-rel indít; az itt mutatott 08:42 állapot illusztráció.

Nem mutatok olyan vezérlőt, amelyhez az appban nincs megfelelő funkció: nincs szünet/folytatás, +1 perc, hangvezérlés, AI-javaslat, vonalkód. A mutatott műveletek mind léteznek az appban (főzés indítása, tervbe, listára, naplóba, időzítő indítása/törlése) vagy az IA-ajánlás (`07`, A modell) része (tabok: Ma · Receptek · Terv · Konyha · Még). A „Gyors (≤20 perc)", „Fehérjedús" stb. szűrőcsipek a meglévő szűrők közé tartoznak/tartozhatnak; az „Előkészítés" (mise en place) képernyő **PROPOSED**, új funkció. A „Kamrából / Ebből főzhetsz" a meglévő kamra-rangsorra épül, a konyhai megjelenítés új.

## 3. Koncepció

„A konyha mint prémium, sötét, fókuszált munkafelület." Az étel fotója az egyetlen színes, nagy elem; a felület semleges, meleg feketéből áll, hogy a fotó világítson. Három elv:

1. **Filmes bemutatás.** A hero egész szélességű fotó, a szöveg kizárólag sötét scrimen ül. Egyetlen főcselekvés (Főzés indítása) egy képernyőn.
2. **Kontextuális műveletek.** A főoldalon a folyamatban lévő főzés külön, parázs-keretes kártyán jelenik meg (folytatás), a konyhán a „következő étkezés" kártya viszi a fő gombot. A műveletek ott jelennek meg, ahol a tárgyuk van (IA-javaslat 5.5 pont).
3. **Fókuszált főzési felület.** A főzési módban nincs navigáció és szórakoztató elem: lépés, időzítő, az adott lépés hozzávalói, két nagy gomb.

Adatvizualizáció: gyűrű (CSS `conic-gradient`) az energiához és az időzítőkhöz, vízszintes sávok a makrókhoz, egy összetett sáv az energiaeloszláshoz (fehérje 23 % / szénhidrát 19 % / zsír 57 % a Shakshukánál; 4/4/9 kcal/g). A makrószínek (narancs, sárga, kék) a színvakság miatt felirattal és értékkel együtt jelennek meg, soha nem csak színnel.

## 4. Tipográfia

Csak a repóban lévő, OFL licencű betűk (`etrend/assets/fonts/`), semmit nem töltöttem le; rendszerbetűtípus-tartalék: `system-ui`, `Georgia`.

| Szerep | Betű | Méret | Súly |
|---|---|---|---|
| Display (hero, „Jó étvágyat!") | Fraunces | clamp 34 → 56 px | 600, sormagasság 1,12 |
| Oldalcím (h1) | Fraunces | clamp 28 → 40 px | 600 |
| Szekciócím (h2) | Fraunces | 22 px | 600 |
| UI, törzsszöveg | Manrope | 16 px (kártyák 13–14 px) | 400–800 |
| **Főzési lépés** | Manrope | clamp 26 → 40 px, sormagasság 1,4 | 600 |
| **Időzítő számlap** | Manrope, tabuláris számok | clamp 56 → 96 px | 800 |
| Kicker | Manrope | 13 px, nagybetű, .06em | 800 |

A Fraunces használata a „gasztronómiai hang" (a `02-VISUAL-AUDIT.md` 3. pontja szerint az app ma szinte csak Manrope-t használ, a Fraunces költsége 126 KB, használata alig látszik): a prototípus a serifet a hero-ban, a címekben és a lépésszámokban használja. Hatás: a két betűtípus mindkét latin és latin-ext fájlja kell (4 fájl, ~250 KB; az app már most is tölti őket). A magyar ő/ű a latin-ext fájlokban van (az `unicode-range` lefedi), a képernyőképeken hibátlan (VERIFIED). A nagybetűs kicker csak rövid címkéknél van (az audit szerint a hosszú nagybetűs magyar szöveg rontja az olvashatóságot).

## 5. Színek (`tokens.css`)

| Token | Érték | Szerep |
|---|---|---|
| `--c-bg` / `--c-s1` / `--c-s2` / `--c-s3` | #0f0e0d / #181614 / #221f1c / #2c2824 | felületek négy emelési szinten |
| `--c-text` / `--c-text-2` / `--c-text-3` | #f5f0e9 / #c3b9ac / #9d9488 | elsődleges / másodlagos / halvány szöveg |
| `--c-ember` / `--c-ember-text` / `--c-on-ember` | #ff8f55 / #ffa070 / #1c0e06 | akcentus (gomb, grafika) / akcentus-szöveg / gombszöveg |
| `--c-ok`, `--c-warn`, `--c-danger` | #86d6a0, #f4c95d, #ff8a80 | állapotok |
| `--c-line-strong` | #7a7064 | vezérlők kerete |
| `.theme-daylight` | bg #fbf7f0, szöveg #1a1511, akcentus #c2410c | napfényes változat |

## 6. Kontrasztok (WCAG 2.2 AA, python)

Képlet: WCAG relatív fénysűrűség (sRGB linearizálás, 0,2126/0,7152/0,0722), arány = (L1+0,05)/(L2+0,05). Küszöb: normál szöveg 4,5:1, nem szöveges elem/UI-keret 3:1. Teljes lista: `tools/contrast.json` (sötét), `tools/contrast-daylight.json`; újraszámolás: `python3 tools/contrast.py` / `contrast2.py`. (VERIFIED: a számítást lefuttattam; minden érték a lenti tokenekből jön.)

**Sötét (alap)**

| Szöveg / felület | Arány | AA |
|---|---|---|
| Elsődleges #f5f0e9 / bg #0f0e0d | 17,01 | igen |
| Elsődleges / s1 / s2 / s3 | 15,92 / 14,46 / 12,90 | igen |
| Másodlagos #c3b9ac / bg, s1, s2, s3 | 9,97 / 9,33 / 8,48 / 7,56 | igen |
| Halvány #9d9488 / bg, s1, s2, s3 | 6,45 / 6,04 / 5,49 / 4,89 | igen (s3-on csak 4,89: ne menjen ennél világosabb felületre) |
| Akcentus-szöveg #ffa070 / bg, s1, s2, s3 | 9,66 / 9,04 / 8,21 / 7,32 | igen |
| Gombszöveg #1c0e06 / akcentus #ff8f55 | 8,35 | igen |
| Akcentus (grafika, fókuszgyűrű) / bg, s2 | 8,55 / 7,27 | igen (≥3) |
| Siker #86d6a0 / chip #1d3326 | 7,81 | igen |
| Figyelmeztetés #f4c95d / chip #3a2f12 | 8,37 | igen |
| Hiba #ff8a80 / bg | 8,45 | igen |
| Vezérlő-keret #7a7064 / bg, s1, s2 | 3,98 / 3,72 / 3,38 | igen (≥3) |
| Prototípus-sáv #1c1403 / #f4c95d | 11,61 | igen |

**Szöveg fotón.** A szöveg csak a `--c-scrim` gradiensen ül (alul .88, 38 %-nál .78 opacitás). Legrosszabb eset: teljesen fehér háttérfotó. Számolva a scrim alfájára: .55 → 3,77 (**bukik**), .70 → 6,45, .78 → ≈8, .82 → 10,15 (igen). Szabály: fotón szöveg csak ≥ .70 effektív scrim-alfa mellett. A hero-k szövege a scrim ≥ .78 sávjában van (VERIFIED a képeken; a pontos alfa a gradiens helyétől függ, ez nem pixelszintű mérés minden fotóra: NOT_VERIFIED minden lehetséges fotóra).

**Napfényes (`.theme-daylight`)**: szöveg #1a1511 / bg #fbf7f0 16,96; másodlagos 9,46; halvány #6a5e51 / bg 5,90 (s3-on 4,64); akcentus-szöveg #a8380a / bg 6,08; gombszöveg #fff / #c2410c 5,18; akcentus grafika 4,85; keret #8a7d6d / bg 3,76 (s2-n 3,38). Mind AA.

**Automata ellenőrzés.** axe-core (wcag2a/2aa/21aa/22aa címkék) mind a 18 nézetre (10 oldal × 390 és 1440 px, a mobil-/asztali-only főoldal 1–1 nézettel) 0 szabálysértést adott a végső változaton (VERIFIED). Egy korábbi futás `scrollable-region-focusable` hibát talált a vízszintes sínen: javítva `tabindex="0"`-val. Nincs vízszintes oldal-túlcsordulás egyik nézeten sem, és minden kép betöltődik. axe a kontrasztot ott méri, ahol a háttér pontosan meghatározható; képre ültetett szöveget nem tud megbízhatóan mérni (a fenti kézi számítás pótolja).

**Érintési célok.** Főzési mód gombjai 64–72 px magasak, ing-csipek 56 px, listasorok 56–60 px, ikongombok 48 px, tabbar 56 px; a WCAG 2.2 AA 2.5.8 minimum 24 px, a 2.5.5 (AAA) javaslat 44 px. A kisebb (36 px-es) elemek csak információs chipek (nem interaktívak). Mért: a kattintható elemek minden nézeten ≥ 44 px (VERIFIED a futtatott méréssel; az interaktív elemekre nem találtam kivételt a végső változatban).

## 7. Elrendezési elvek

- Egy oszlop, egy főcselekvés képernyőnként mobilon; 1024 px felett oldalsáv + többpaneles „konyhapult" (12 oszlopos rács a Konyha oldalon).
- A navigáció az `07-INFORMATION-ARCHITECTURE.md` A modellje: Ma · Receptek · Terv · Konyha · Még (alsó tabbar mobilon, bal oldalsáv asztalon). A Főzési mód kivétel: nincs navigáció (fókusz).
- Négyszintű felületemelés kerettel; árnyék csak a lebegő elemeken. Nincs üveg-/blur-effekt (teljesítmény miatt).
- **Főzési mód mobilon:** felül zárás és haladáscsík (4 szegmens), lépésszám, 26–40 px-es lépésszöveg (kulcs-időtartam kiemelve parázs-színnel), időzítő-kártya (132 px-es gyűrű + 56–96 px-es számlap), az adott lépés hozzávalói nagy csipekben mennyiséggel, „Következő lépés" előnézet, alul tapadó 64 px-es Előző/Következő gombpár a hüvelykujj zónájában.
- **Főzési mód asztalon:** bal oldalon lépéslista (kész / jelenlegi / hátralévő), középen a 40 px-es lépésszöveg és a 96 px-es időzítő (távolról, a pultnál is olvasható), jobb oldalon az összes hozzávaló pipálható listával (kész = áthúzva), alul 72 px-es nagy gombok.
- Állapotok szín + ikon + szöveg hármassal jelennek meg (pipa, „Holnap lejár"), nem csak színnel.

## 8. Erősségek és gyengeségek

**Erősségek**
- A fotó a főszereplő; a sötét felület minden ételfotón jól „tartja" a színeket, a parázs-akcentus egyetlen, következetes jelzés (gomb, folyamatjelző).
- Főzésnél a nagy, magas kontrasztú tipó és gombok távolról, sütés-főzés közben (kéz, gőz, távolság) is használhatók; a kontraszt-tartalék nagy (a lépésszöveg 17:1).
- A kontextuális folytatás-kártya megoldja az `01-PRODUCT-AUDIT` „a főzés láncot mélyíteni kell" és a `07` „Főzés folytatása" igényét.
- Az adatvizualizáció (gyűrű, sáv, egy összetett sáv) tisztán CSS, nincs diagram-könyvtár.
- A sötét téma AMOLED-en kevesebb fogyasztás (INFERRED, mérés nincs).

**Gyengeségek / kockázatok**
- **Napfény, világos konyha:** a sötét felület erős külső fényben tükröződik és „elmosódik" (kijelzőfüggő; INFERRED, valódi eszközön NOT_VERIFIED: itt nincs fizikai eszköz és fényviszony). A kontraszt-arány önmagában nem véd a tükröződéstől. Ellenszer: `cook-daylight.html` (világos tokenkészlet, AA), automatikus/kézi váltás a főzési módban (PROPOSED); a fényérzékelő API-t nem javaslom (nem széles körben támogatott).
- **Fotóminőség:** a hero nagyítja a forrásfotó hibáit. A 12-es audit szerint a katalógus 83,5 %-a fotó nélküli, a fotók stílusa vegyes (a Shakshuka-képen kávéscsésze és pirítós is látszik, a pho-leves álló kép). A filmes elrendezés csak a PREMIUM sávú képeknél működik (42 kép); a többinél helykitöltő kell, ami sötét felületen gyorsan „üresnek" hat. A fotós rács mindenképp előnyben részesíti a fotós recepteket (az app ezt már teszi).
- **Sötét-only a márkára:** a mai app világos alapú (Noir téma opció). A koncepció sötétet tesz alapértelmezetté; a nyomtatott/megosztott nézetek és a „friss, könnyű" márkaérzet (BRAND-IDENTITY) átgondolást igényel.
- **Hosszú recept szövege** sötéten, kis méretben (14 px) fárasztóbb hosszan olvasni; a prototípus a fő olvasnivalót 16–17 px-en tartja.
- **Sűrűség:** a Konyha-vezérlőpult asztalon 5–6 csempét mutat; mobilon ez hosszú oldal (1736 px). Az IA 5.5 szerinti alnavigáció (Készlet / Időzítők / Saját étel) a prototípusban csak szegmenssáv, nem működő váltás.
- A minta-adatok illusztrációk; a valós adatokkal (üres profil, kamra nélkül) az első benyomás üresebb lesz.

## 9. Megvalósíthatóság a jelenlegi kódbázisban

- **Alap (INFERRED a `02-VISUAL-AUDIT` és a forrás alapján):** az app tokenrendszerrel és működő Noir témával rendelkezik (`src/css/00-tokens.css`), tehát egy sötét alapkészlet nagyrészt tokencsere. A `.theme-daylight` megközelítés ugyanazzal a mechanizmussal (tokenfelülírás) megy. Nem ellenőriztem, hogy a meglévő komponensek mind kizárólag tokent használnak (az audit 95 CSS nélküli osztályt és hardcode-olt értékeket jelzett).
- **Komponensek:** a hero, kártya, sín, csip, gyűrű, sáv a meglévő `cards.js`/`charts.js` mintáira épülhet. A gyűrű és a sávok CSS-sel megoldhatók (a prototípus bizonyítja); az élő időzítő-gyűrűhöz a JS-nek csak egy CSS-változót (`--pct`) kell frissítenie másodpercenként.
- **Főzési mód:** a meglévő képernyő bővítése: lépés-hozzávaló kapcsolat (új adat vagy heurisztika, lásd 2. pont), 3 oszlopos asztali nézet, előkészítő képernyő (új). A teljes képernyős mód, időzítő és felolvasás már létezik (`01-PRODUCT-AUDIT`).
- **Becslés (nem mérés):** token- és témafrissítés kicsi; a főoldal/recept/konyha átrendezése közepes; a főzési mód asztali elrendezése és az előkészítő képernyő közepes; a tesztek (`tests/browser.cjs` útvonal-hivatkozások) a route-ok változatlansága esetén nem törnek. Szigorú CSP mellett nincs inline stílus az appban; a prototípus `<style>` blokkja csak egy asztali főoldali felülírás, a megvalósításba a CSS-fájlba kell menni.
- **Adatvédelem/offline:** nincs új hálózati igény; a képek az `assets/img/` alól jönnek (a service worker már előgyorsítótárazza a recepteket, INFERRED).

## 10. Teljesítmény- és karbantartási hatás

- **Betűk:** a prototípus Manrope + Fraunces (latin + latin-ext) = 4 fájl; a repóban lévő fájlok mérete: ~59–67 KB-os latin darabok (lásd 02-VISUAL-AUDIT 3. pont: 126 KB a Fraunces). A Fraunces szélesebb használata nem növeli a letöltést (már most töltődik), de értelmet ad neki. `font-display:swap` beállítva.
- **Képek:** a hero a teljes méretű fájl (a Shakshuka 1440×1440, a többi 960 px széles, 7–249 KB), a kártyák 480 px-es bélyegek (`loading="lazy"`). A nagy hero kép LCP-jelölt: `fetchpriority`/előtöltés, megfelelő `srcset` ajánlott (PROPOSED; a repóban csak egy méret van a teljes képből).
- **Renderelés:** nincs `backdrop-filter`, nincs animáció; a gyűrű `conic-gradient`, olcsó. A `scroll-snap` sínek natív CSS.
- **Mérés:** valódi Lighthouse/LCP mérést nem végeztem a prototípuson (NOT_VERIFIED), mert az nem reprezentálná az app teljesítményét; a `14-PERFORMANCE-AUDIT.md` az irányadó.
- **Karbantartás:** egy tokenfájl (`tokens.css` ~60 sor) vezérli mindkét témát; a kontrasztellenőrző python a CI-ba tehető (PROPOSED), hogy a tokenmódosítás ne rontsa el az AA-t. Kockázat: két téma × minden komponens = dupla vizuális regresszió-felület (a `VISUAL-QA` már ma is 8 viewport × 2 téma).

## 11. Nem ellenőrizhető

- Valódi eszközön, napfényben, különböző kijelzőkön (OLED, matt/fényes, alacsony fényerő) való olvashatóság: NOT_VERIFIED (nincs fizikai eszköz).
- Felhasználói teszt, főzés közbeni használhatóság (kéz nedves/ragacsos, 60–80 cm távolság): NOT_VERIFIED; a méretek (64 px gomb, 40 px szöveg) a WCAG-minimumhoz és konvencióhoz mért javaslatok, nem tesztelt értékek.
- Fotók licencének valós egyezése a Commons-szal: BLOCKED (nincs hálózat; lásd 12-IMAGE-AUDIT).
- A képre ültetett szöveg kontrasztja minden lehetséges fotón: csak a legrosszabb esetre (fehér háttér) számoltam.
- Böngészők: csak Chromium (Playwright); Safari/Firefox NOT_VERIFIED (a `conic-gradient`, `clamp()`, `scroll-snap` széles körben támogatott).
