# 12 – Képaudit (receptek és italok)

Audit fázis F/J (fotó). Dátum: 2026-12-10. Hatókör: `etrend/assets/img/*.webp` (198 fájl + `t/` bélyegképek 198 db), `img` mezők a `data/recipes.json`, `recipes-extra.json`, `drinks.json`, `drinks-extra.json` fájlokban.

**Két bizonyítási szint szigorúan elkülönítve:**
- **METAADAT** – az adatfájlokból/fájlrendszerből gépileg mért állítás (méret, felbontás, licenc-mező, md5, élesség).
- **VIZUÁLIS** – a képet valóban megnyitottam és megnéztem. Mind a 197 hivatkozott képet megnéztem **kontaktlapokon** (20 db/lap, 320×240 px bélyeg, `audit/sheet00–09.jpg`), négyet (sertesszuz-zoldbab, teriyaki-lazac, ital-cosmopolitan, pho-leves) teljes méretben is. A kontaktlap-szintű megítélés a *tartalom* (mit ábrázol) és a durva minőség megállapítására alkalmas; a finom élesség/zaj megítélése a teljes méretű nézetet igényelne (csak 4 kép kapott ilyet).
- **Nem ellenőrizhető:** a licenc és a szerző **valódi** egyezése a Wikimedia Commons oldalával (BLOCKED: nincs hálózat) – a licenc-állítások végig METAADAT-szintűek, UNVERIFIED_ORIGIN-ként kezelendők, amíg valaki a forrásoldalt nem nézi meg.

Bizonyíték-képernyőképek (relatív útvonal a `product-audit/` alatt):
- `screenshots/12-image-wrong-dish-duplicate.webp` – az összes WRONG_DISH és DUPLICATE kép (19 db).
- `screenshots/12-image-low-quality.webp` – az összes LOW_QUALITY kép (20 db).
- `screenshots/12-image-premium-sample.webp` – PREMIUM minta (20 db).
- Teljes osztályozás soronként: `/tmp/claude-0/s/332131126910/scratchpad/audit/image_classification.csv` (197 sor; id, osztály, jelölők, indoklás, felbontás, KB, élesség, fényerő, licenc).

## 1. Lefedettség (METAADAT, VERIFIED)

| Terület | Fotóval | Összes | Arány |
|---|---|---|---|
| Receptek | **165** | 1000 | **16,5 %** (alap 128/128, extra 37/872) |
| Italok | **32** | 600 | **5,3 %** |
| Alapanyagok | 0 | 1000 | 0 % (emoji-ikon; ez szándékos) |
| Receptek étkezés szerint | reggeli 27/100, ebéd 104/642, vacsora 120/626, snack 44/217 | | 27 % / 16 % / 19 % / 20 % |
| Kiemelt (FEATURED_RECIPES) | 17/17 | 17 | 100 % (a szerkesztői sín mind fotós) |

Konyhánként a legalacsonyabb lefedettség: **fitnesz 15/328 (4,6 %)**, izraeli 1/11, vietnami 2/22, brit 3/32, marokkói 3/29, svéd 3/24, francia 7/51, libanoni 5/35, perui 2/13, német 3/19; a legjobb magyar 23/51, olasz 14/67, mexikói 14/42.
A felület nem hazudik hiányzó fotónál: kulturált helykitöltőt rajzol (`cards.js:media`, „soha nem hamis ételfotó"), a rendezés a fotós recepteket előre tolja (`app.js:297`). Ezért a hiány **UX-ben kezelt**, de a katalógus 83,5 %-a vizuálisan üres, és a legnagyobb recept-konyha (fitnesz) szinte fotó nélküli.

## 2. Technikai metaadatok (VERIFIED)

- Formátum: mind WebP; teljes méretű 7–249 KB (medián 59 KB, összesen 13,9 MB), egyetlen sem >300 KB; `t/` bélyegek 480 px, összesen 3,88 MB.
- Felbontás: a modális méret 960 px széles (57 db 960×720, 23 db 960×640, 12 db 960×960 …). **21 kép keskenyebb 800 px-nél** (12 recept, 9 ital): csirke-curry 330×219, toltott-cukkini 330×229, tofu-wok/gombas-csirke/zeller-mogyorovaj/mustaros-csirke/cobb-salata/tikka-masala/husleves/buffalo-csirkefalatok 500 px, mojito, daiquiri, pina-colada, bloody-mary, tequila-sunrise, frocs, gyomberes-szoda 500 px, gin-tonic 706, arnold-palmer 634.
- Képarány: vegyes (4:3, 3:2, 1:1, álló 3:4 és 500×889); a kártyák `object-fit` vágással kezelik – a stílus-egység hiánya a *tartalmi* kompozícióban látszik (§4).
- Élességmutató (Laplace-variancia): medián 496; legalacsonyabb: americano 5, jeges-proteinkave 8, cosmopolitan 13, french-75 14, nojito-eper 22, leves-pore-burgonya 30, avokados-csokimousse 37 (mindegyiket vizuálisan is életlennek láttam).
- Fényerő-szélsőségek: gin-tonic (átlag 29), brassoi (52), old-fashioned (58) sötét; feherjeturmix (228), kofta (213), tonhal-cottage-tal (211), pestos-pulyka (202) kiégett/fehér hátterű.
- Duplikátum: **`caprese-csirke` és `caprese-nyars` azonos fájl** (md5 `372f1604…`, azonos Commons-forrás `File:Caprese-1.jpg`); a recept-szintű duplikáció-teszt nem fogja meg (különböző fájlnév). Más md5-azonos pár nincs.
- Árva fájl: `ital-uborkas-limonade.webp` (nincs rekord, nincs hivatkozás).
- `alt` mező nincs sehol; a megjelenítés `alt=""` (dekoratív) minden receptképen (47/47 a receptlistán, VERIFIED, `kb2.json`) – a kártyán a név szövegben ott van, a receptoldal hero-képén is `alt=""`; ez elfogadható, de a kép információt hordoz (hogyan néz ki az étel).
- Töröttnek vélt kép: 0 (minden `img.file` létezik; a Chromium offline-teszt sem talált betöltetlen, előbb látott képet).

## 3. Forrás és licenc (METAADAT, nem ellenőrzött)

- 165+32 mind `commons.wikimedia.org` forrás (VERIFIED a mezőkből); mezők: `file, author, license, source` – 0 hiányzó. A felületen a receptlap és az italadatlap megjeleníti: „Fotó: szerző, licenc, Wikimedia Commons" + „A kép illusztráció, az étel ettől eltérhet" (`app.js:487,629`).
- Licenc-megoszlás (receptek): CC BY-SA 4.0 ×40, CC BY 2.0 ×34, CC BY-SA 2.0 ×29, CC BY-SA 3.0 ×24, CC0 ×11, Public domain ×8, CC BY 3.0 ×5, CC BY-SA 2.5 ×4, CC BY 4.0 ×3, GFDL 1.2 ×3, egyéb ×4. **A 197 képből 120 CC BY-SA/GFDL (copyleft)**: a kép átméretezése/kivágása *adaptáció*; a ShareAlike-feltételek teljesítése (ugyanazon licenc megjelölése, módosítás jelzése) jogi kérdés, nincs a UI-ban „módosítva" jelzés és nincs licenc-URL (PROPOSED: jogi áttekintés; ez nem jogi tanács).
- **UNVERIFIED_ORIGIN / nem szabványos licenc-jelölés (4 db):** `csirke-curry` („Attribution", verzió nélkül), `toltott-cukkini` („Copyrighted free use"), `taco-salatalevelben` („CC BY-SA 2.0 kr"), ital `cosmopolitan` („Copyrighted free use", szerző „ismeretlen szerző"). A „Copyrighted free use" Commons-jelölés konkrét feltételeit meg kell nézni.
- Nincs `licenseUrl`, `retrievedAt`, `verifiedAt`, `alt` mező; a `BOVITES.md` szerint AI-generált kép tilos – ennek betartása METAADAT alapján nem igazolható, vizuálisan nem találtam nyilvánvaló AI-generált képet (a kontaktlapokon nem).
- Nincs saját/szerkesztői fotó: a stílus-egység így eleve nem érhető el (a források ~150 különböző amatőr fotós).

## 4. Osztályozás (VIZUÁLIS + METAADAT)

Osztályok: PREMIUM, ACCEPTABLE, LOW_QUALITY, WRONG_DISH, DUPLICATE, MISSING, BROKEN, INCONSISTENT_STYLE (jelölő), UNVERIFIED_ORIGIN (jelölő). Az elsődleges osztály a *legsúlyosabb* igaz osztály.

| Osztály | Receptek | Italok | Összes (197 képből) |
|---|---|---|---|
| PREMIUM | 34 | 8 | **42** |
| ACCEPTABLE | 98 | 18 | **116** |
| LOW_QUALITY | 14 | 6 | **20** |
| WRONG_DISH (nem azt mutatja / részben nem) | 18 | 0 | **18** |
| DUPLICATE | 1 | 0 | **1** |
| BROKEN | 0 | 0 | 0 |
| MISSING (nincs kép) | 835 | 568 | 1 403 |
| Jelölő: INCONSISTENT_STYLE | 9 | – | 9 (kivágott/stúdióképek vs. éttermi/otthoni fotók) |
| Jelölő: UNVERIFIED_ORIGIN | 3 | 1 | 4 |
| Jelölő: alacsony felbontás (<800 px, METAADAT) | 12 | 9 | 21 |

A PREMIUM-ot szigorúan adtam: helyes étel, ≥900 px, éles, étvágygerjesztő, kompozíciója kártyán/hero-ként is működik. Lista (42): joghurtos-tal, chia-puding, shakshuka, gorog-csirkesalata, lazac-sparga, pulykas-chili, toltott-paprika, cukkini-bolognai, steak-rukkola, garnela-cukkini, padlizsan-parmigiana, gyomberes-marha, thai-garnelaleves, tandoori-csirke, spanyol-tortilla, kung-pao-csirke, larb, bulgogi-tal, bibimbap, pho-leves, menemen, moqueca, nizzai-salata, aguachile, steak-tojas, turotorta-poharban, csokis-bogres, joghurtos-panna-cotta, tiramisu-pohar, guacamole-zoldseggel, hummusz-zoldseggel, cilbir-tojas, pico-de-gallo, cacio-e-pepe; italok: margarita, aperol-spritz, negroni, caipirinha, mai-tai, pisco-sour, tom-collins, mint-julep.

**WRONG_DISH (18, VIZUÁLIS; METAADAT egyáltalán nem jelzi):** a recept neve és a kép tartalma eltér.
| Recept | Mit mutat a kép | Súly |
|---|---|---|
| sertesszuz-zoldbab | nyers zöldbab-kupac (teljes méretben megnézve) – nem étel | teljes |
| tonhalsalata | tojássaláta (forrás: `Egg_salad_01.jpg`) | teljes |
| parmezanchips | tzatziki és pita (forrás: `Tzatiki…jpg`) | teljes |
| pestos-pulyka | egy tál pesto (forrás: `BasilPesto.JPG`) | teljes |
| fajita-tal | salátalevél-tál, nincs csirke/avokádó | teljes |
| lazac-quinoa-tal | ahi-tonhal poke (forrás: `Ahi_tuna_Poke.jpeg`), nincs quinoa/edamame | teljes |
| csicseri-salata | fehérbab-saláta (forrás: `Colourful_bean_salad.jpg`) | teljes |
| makrela-salata | egész füstölt hal (`Kipper.JPG`), nincs saláta/tojás | teljes |
| tonhal-cottage-tal | zöld saláta, nincs tonhal/cottage cheese | teljes |
| tojasmuffin | quiche/pite, nem muffin | részleges |
| teriyaki-lazac | kivágott sima lazacszelet fehér háttéren (teljes méretben megnézve), nincs brokkoli/teriyaki | részleges |
| halloumi-salata | sült halloumi, saláta nem látszik | részleges |
| tonhalas-avokado | avokádós pirítós, tonhal nem látszik | részleges |
| sonkatekercs | felvágott-tál, nem tekercs | részleges |
| angol-hal | egész sült hal; a recept: tőkehal-filé zöldbabbal | részleges |
| tokehal-spenot | hal zöldbabbal, spenót nem látszik | részleges |
| csirke-rizs-brokkoli | bento (rizs, tojás), brokkoli/csirke nincs | részleges |
| caprese-csirke | caprese saláta csirke nélkül (és **ugyanaz a fájl** mint a caprese-nyars) | részleges+DUP |

A `README`/UI „illusztráció, az étel ettől eltérhet" felelősségkizárása ezt részben fedi, de az első 9 sor **nem hasonló étel, hanem más étel/alapanyag** – bizalomrontó, és allergén-/étrendi szempontból is félrevezethet (pl. halat mutat salátánál). 

**LOW_QUALITY (20):** cottage-tal (műanyag doboz), skyr-dio (márkás csomagolás), csirke-mole (kar a képen), taco-salatalevelben (kéz a képen, kis felbontás), mustaros-csirke (kollázs), husleves (álló, zajos), csirke-curry és toltott-cukkini (330 px), csirke-brokkoli (vignettált), brassoi (sötét), brazil-feketebabos-salata, avokados-csokimousse, fokhagymas-spanyol-gomba, leves-pore-burgonya (életlen/nem azonosítható); italok: gin-tonic (sötét), cosmopolitan (szoft közeli), jeges-proteinkave, nojito-eper, french-75, americano (nagyon életlen).

**INCONSISTENT_STYLE:** a katalógus egésze stílus-inkonzisztens (állapotfotók, éttermi felvételek, kivágott stúdióképek, különböző fehéregyensúly és vágás); 9 kép kirívó (teriyaki-lazac, makrela-salata, mustaros-csirke kollázs, feherjeturmix, kofta, pestos-pulyka, frikadella, tojas-mandula, csirke-tazsin). Ez a „Premium" pozicionálás (BRAND-IDENTITY) legkézzelfoghatóbb vizuális hiánya, és a licencfeltételek miatt nem oldható meg egyszerű utómunkával.

## 5. Prioritásos csere-sor (PROPOSED)

| Prioritás | Mi | Darab | Miért |
|---|---|---|---|
| **P0** | A WRONG_DISH „teljes" sorok (9 db) azonnali cseréje vagy a kép leszedése (a kulturált helykitöltő jobb, mint egy másik étel) | 9 | félrevezető; allergén/étrend szempontból kockázat |
| **P0** | DUPLICATE: `caprese-nyars` kapjon önálló képet, vagy kerüljön ki | 1 | azonos kép két receptnél |
| **P0** | UNVERIFIED_ORIGIN: a 4 jelölt forrásoldal és licenc kézi ellenőrzése, szükség esetén csere | 4 | jogi kockázat |
| **P1** | WRONG_DISH „részleges" sorok (9 db) cseréje | 9 | |
| **P1** | LOW_QUALITY receptek (14) cseréje – elsőként a kis felbontásúak és a márkás/kézzel/karral készültek | 14 | |
| **P1** | Az összes ShareAlike/GFDL kép forrás- és „módosítva" jelzésének jogi felülvizsgálata, `licenseUrl` mező | 120 | jogi megfelelőség |
| **P2** | Italok: LOW_QUALITY (6) + <800 px (9) cseréje | ~12 | |
| **P2** | Fitnesz konyha (328 recept, 4,6 % fotó): a legnépszerűbb ~40 recept fotózása/forrás-keresése; reggeli (27 %) | ~60 | legnagyobb hiányzó terület |
| **P3** | Italok lefedettsége 5,3 % → legalább a nyitóoldali ~100 ital | ~70 | |
| **P3** | Stílus-egységesítés: **saját, egységes fotózás/képgenerálás nélküli** forrás (megrendelt szerkesztői fotók) a PREMIUM sávra; az AI-generált kép tilalmát (`BOVITES.md`) a döntéshozónak újra kell mérlegelnie vagy tartania | – | |

CI-javaslat (PROPOSED): md5-duplikátum tiltása, `alt` mező kötelező, minimális szélesség (≥800 px), licenc-szótár (szabványos SPDX-azonosítók), `licenseUrl`, kép-fájl↔rekord árva-ellenőrzés (jelenleg `ital-uborkas-limonade.webp` árva).

## 6. Nem ellenőrizhető
- Commons-oldalak élősége, szerző/licenc valódi egyezése, a „Copyrighted free use" feltételei (BLOCKED).
- Finom képminőség (zaj, tömörítési műtermékek) a 193 csak kontaktlapon látott képnél (NOT_VERIFIED teljes méretben).
- Az „AI-generált kép nincs a készletben" állítás teljes körű bizonyítása (csak vizuális szúrópróba/átnézés).
