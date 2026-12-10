# Prompt: az alapanyagok bővítése 500-ig

Másold be egy új munkamenet elejére (repó: `jtdevzero/onismeret`, mappa: `etrend/`).

---

**Feladat.** A SPARHELT (`etrend/`) alapanyag-adatbázisát bővítsd a jelenlegi 226-ról **500 alapanyagra** (kb. 274 új). Csak az `etrend/` mappát módosítsd; más alkalmazáshoz ne nyúlj. Dolgozz a `claude/…` munkaágon, ne a `main`-en. Ne hozz létre PR-t, amíg nem kérem.

**Előzetes olvasás (kötelező, kód írása előtt).**
1. `AGENTS.md`, `etrend/docs/BOVITES.md`, `etrend/docs/DESIGN-SYSTEM.md` (csak az adatokra vonatkozó részek).
2. `etrend/data/ingredients.json` (séma, stílus: soronként egy bejegyzés), `etrend/data/ingredient-notes.json`.
3. `etrend/tests/core.test.mjs` (adatvalidáció) és `etrend/js/core/shopping.js` (`CATS`, `sources()`).
4. Listázd, mely kategóriákban mennyi alapanyag van, és melyek hiányoznak a magyar és a nemzetközi konyhából (a 22 országkonyha: `etrend/js/core/cuisines.js`). A hiánylistát mentsd a munkakönyvtárba, ne az `etrend/docs/` mappába.

**Séma (pontosan követendő).** Minden alapanyag egy objektum:
`{id, name, cat, kcal, p, c, f, fiber, allergens[], flags[], pack:{g,label,ft}, emoji, piece?, staple?}`
- `id`: kisbetűs ASCII, kötőjel megengedett, egyedi (ne ütközzön meglévővel és receptazonosítóval).
- `cat`: `hus, hal, tej, novenyi, zoldseg, gyumolcs, mag, zsir, kamra, fuszer`.
- `kcal, p, f`: 100 g nyers (vagy a névben jelzett állapotú) termékre. `fiber` a rost; **`c` a nettó szénhidrát = összes szénhidrát − rost**. `kcal` ≈ 4·p + 4·c + 9·f + 2·fiber (a teszt ±20%-ot enged, 40 kcal fölött).
- `allergens`: csak ezekből: `gluten, tej, laktoz, tojas, hal, rak, puhatestu, dio, foldimogyoro, szoja, szezam, mustar, zeller`.
- `flags`: `meat, redmeat, pork, animal, fish, processed, sodium, purine, spicy`. Állati eredetűre (hús, hal, tej, tojás, méz) `animal`; húsra és halra `meat` / `fish`; sertéshúsra/zsírra `meat`+`pork`.
- `pack`: realisztikus magyar bolti kiszerelés (g, felirat), `ft` ≥ 100 (becsült forintár; a kommentben/jelentésben jelezd, hogy becslés).
- `staple: true` és `kcal: 0` csak száraz fűszerekre, amelyeket kis mennyiségben használunk (mint az oregánó).
- `piece`: egy darab tömege grammban, ha darabra szokás mérni.
- `emoji`: egy emoji.

**Adatminőség (nem alku).** Tápértékhez csak ismert, általános táblázati értéket (USDA/MÉTI-szintű) használj; ha nem vagy biztos egy értékben, hagyd ki az alapanyagot, ne találj ki számot. Ne ismételj meglévő alapanyagot más névvel (pl. „tej" és „tej 2,8%" csak ha érdemben különbözik). Ne vegyél fel márkanevet. Allergént és diétás jelölést (`animal`, `meat`, `gluten`, `szoja`) gondosan állítsd be: tévedés itt egészségügyi kockázat.

**Hangsúlyos hiányok (a kategóriák bővítendő területei).**
- Hús/hal: több darabolt hús, belsőség, vadhús, kolbászáru, hal- és tengeri herkentyű, konzervek.
- Tej: sajtok (puha, kemény, kék, füstölt), joghurt-, aludttej-, vajfélék.
- Növényi: hüvelyesek, szójatermékek, növényi tejek, gabonaalapú fehérjék.
- Zöldség/gyümölcs: gyökér-, levél-, hagymafélék, gombák, szezonális és egzotikus gyümölcsök, aszalt és fagyasztott változatok.
- Mag: dió- és magfélék, olajos magvak, vajak, krémek.
- Kamra: lisztek, gabonák, tészták, rizsfajták, kenyerek, konzervek, szószok, édesítők, sütőalapanyagok, instant alapok.
- Fűszer: egyfajta fűszerek, keverékek, friss zöldfűszerek, ecetek, szószok, paszták (a keleti, latin, közel-keleti konyhából is).

**Leírás minden új alapanyaghoz** (`ingredient-notes.json`, kulcs = az alapanyag `id`-ja):
`{ "l": leírás (1–2 mondat), "h": tipp (felhasználás/hibák), "t": tárolás, "z": íz (rövid), "m": [2–6 elkészítési/felhasználási mód] }`.
Magyarul, tegezve, tömören és tényszerűen. Ne írj konkrét szavatossági napszámot, ha bizonytalan vagy: „néhány nap", „a címke szerint". Gyógyászati, „gyógyító" állítás tilos. Ne másold szóról szóra más forrás szövegét; a leírások saját megfogalmazásúak.

**Folyamat (batch-ekben).**
1. Dolgozz 40–60 alapanyagos kötegekben kategóriánként. Minden köteg után futtasd:
   `python3 etrend/build.py && node --test etrend/tests/*.test.mjs`
   (a tesztek kikényszerítik: egyedi id, érvényes `cat`/allergén, kalória-makró egyezés, kiszerelés, leírás+íz+módok minden alapanyaghoz, bolti/online beszerzési lehetőség).
2. A köteg végén ellenőrizd: `node etrend/tests/browser.cjs` (zöld, nincs konzolhiba) és nézd meg böngészőben az Akadémia → Alapanyag-ismertető oldalt és egy alapanyag részletlapját (screenshot, 390 és 1440 px).
3. Commitold kötegenként logikusan (magyar üzenet; a rendszer által megadott `Co-Authored-By` és `Claude-Session` sorokkal). Csak a kijelölt munkaágra pushold.
4. A teszt `ingredients.length >= N` küszöbét emeld az új darabszámra.
5. Hiányzó adatot ne szimulálj; ha egy kötegben kételkedsz, dokumentáld a kihagyás okát.

**Kész, ha:** 500 alapanyag van; minden teszt zöld (egység + böngészős); a meglévő 226 alapanyag változatlan (`JSON.stringify(régi) === JSON.stringify(új.slice(0,226))`); az új szövegeknél nincs `undefined`, hiányzó mező vagy ismétlődő id; az új allergén/flag jelölések kereszt-ellenőrzöttek (pl. minden `szoja` allergénű terméknél a szója szerepel; minden `animal` termék állati eredetű).

**Végső jelentés (rövid):** hány új alapanyag kategóriánként; milyen források/általános értékek alapján vetted a tápértéket; mely árak becsültek; mely alapanyagokat hagytad ki és miért; teszt- és böngésző-eredmény; commitok listája. Ne állíts olyat, amit nem futtattál le.
