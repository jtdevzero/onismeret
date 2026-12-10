# Prompt: alapanyagok 500 → 1000 és italok 200 → 400

> Másold be egy új munkamenetbe a repó gyökerében. Az italok a mostani állapotban már 200-an vannak
> (`drinks.json` 28 + `drinks-extra.json` 172), ezért az „+200 ital" itt 400-ra bővítést jelent.

---

**Feladat:** a SPARHELT (`etrend/`) adatbázisát bővítsd két ütemben: (A) alapanyagok 500 → 1000, (B) italok 200 → 400. Csak az `etrend/` mappában dolgozz, a kijelölt munkaágon (nem `main`), PR-t ne hozz létre, amíg nem kérem. Más appot ne módosíts.

## Közös szabályok
- Először olvasd el: `AGENTS.md`, `etrend/docs/BOVITES.md`, `etrend/docs/ALAPANYAG-BOVITES-PROMPT.md` (az alapanyag-szabályok ott részletesek, itt is mind érvényesek), `etrend/tests/core.test.mjs`, `etrend/js/core/party.js`, `etrend/js/core/drinks.js`.
- Generált fájlt (`index.html`, `sw.js`, `styles.css`) kézzel ne szerkessz: `python3 etrend/build.py`.
- Nem találhatsz ki táplálkozási adatot. Csak megbízható, ismert táblázati érték mehet be; ha bizonytalan, hagyd ki és jegyezd fel az okot. Márkanevet ne használj.
- Minden szöveg magyar, tegező, tömör; orvosi állítás nincs; megőrzési időt csak biztos esetben írj.
- A meglévő elemek maradjanak bájtra változatlanok, az új elemek a végükre kerüljenek.
- Dolgozz 40–60 elemes kötegekben; minden köteg után: `python3 etrend/build.py && node --test etrend/tests/*.test.mjs`. Kötegenként külön magyar nyelvű commit a szokásos két trailerrel. Csak a kijelölt ágra pusholj.
- Segédfájlokat (hiánylista, validátor, köztes JSON) a munkakönyvtárban tarts, ne az `etrend/docs/`-ban.

## A) Alapanyagok: 500 → 1000
1. Készíts kategóriánkénti darabszám- és hiánylistát (jelenleg: fűszer 92, kamra 86, zöldség 79, gyümölcs 53, tej 50, hús 43, növényi 34, mag 27, hal 24, zsír 12), majd tűzz ki kategóriacélokat, ami összesen 1000. Arányosan bővíts: a kis kategóriák (zsír, mag, hal, növényi, hús) kapjanak jelentős részt, de ne tölts fel kényszeresen ismétlődő elemekkel.
2. Séma: `{id, name, cat, kcal, p, c, f, fiber, allergens[], flags[], pack:{g,label,ft}, emoji, piece?, staple?}`. Az id kisbetűs ASCII, egyedi (alapanyag-, recept- és italazonosítók között is). `c` = nettó szénhidrát (összes − rost). A kcal ≈ 4p+4c+9f+2·rost (±20%, ha kcal > 40). Allergén csak: `gluten, tej, laktoz, tojas, hal, rak, puhatestu, dio, foldimogyoro, szoja, szezam, mustar, zeller`. Jelölő csak: `meat, redmeat, pork, animal, fish, processed, sodium, purine, spicy`. `pack.ft` ≥ 100 (becsült ár; a végén jelezd, hogy becsült). `staple:true` és kcal 0 csak szárított fűszernél.
3. Minden új alapanyaghoz `ingredient-notes.json`-bejegyzés `{l,h,t,z,m}` (m: 2–6 elem).
4. Kerüld a duplikációt más néven (pl. ugyanaz az alapanyag másik névvel, ugyanaz friss/szárított csak ha táplálkozásilag eltér). Allergén- és étrendi jelölők kézi kereszt-ellenőrzése kötelező (hús/hal/tej → `animal`, `pork`⇒`meat`, `redmeat`⇒`meat`, tenger gyümölcsei → `fish` + `rak`/`puhatestu`).
5. A teszt `ingredients.length >= 500` küszöbét emeld 1000-re. A szűrés/lista teljesítményét ellenőrizd (1000 sor az Akadémia → Alapanyag-ismertetőben): ha lassú vagy nehéz a görgetés, csoportosítsd vagy lapozd, de a keresés/kategóriaszűrés maradjon.

## B) Italok: 200 → 400
1. Készíts hiánylistát: jelenleg koktél 92, alkoholmentes (`mentes`) 108; erős italok: strength 0: 108, 1: 7, 2: 43, 3: 42. Gyengén fedett: sör/bor/prosecco-alapú, hot (meleg) italok, shake/smoothie, tea/kávé variációk, szörpös, fermentált, forró ünnepi italok, lágy/alacsony alkoholos (strength 1). Kb. fele alkoholmentes, fele koktél.
2. Séma (a `data/drinks-extra.json` mintájára, az új elemek oda kerüljenek): `{id, name, kind: "koktel"|"mentes", base, strength 0–3, vibe, items[], steps[], kcal, c, light:{tip,kcal,c}}`. Szabályok a teszt szerint: id és normalizált név egyedi; `items` ≥ 2 és a tételek rendezett listája minden italnál különböző (`uniqueAmounts`); `steps` ≥ 2; `kind === "mentes"` akkor és csak akkor, ha `strength === 0`; `0 ≤ kcal ≤ 400`; `light.kcal ≤ kcal`, `light.c ≤ c`, `light.tip` nem üres.
3. Mennyiségek cl-ben vagy teáskanálban/darabban, hagyományos, ismert receptek alapján; ne találj ki "híres" koktélt, ne tulajdoníts neki eredetet. A kcal/c értékeket az összetevők kalóriájából számold, kerekítve, és írd le a módszert a végső jelentésben.
4. Ne adj hozzá `img` mezőt, kivéve ha valódi, licencelt Wikimedia Commons-képet is letöltesz az `assets/img/`-be a tesztelt formában (szerző, licenc, forrás). Kép nélkül is teljes az ital.
5. Egészségi állítás ne legyen. Alkoholos italnál a UI meglévő figyelmeztetését ne gyengítsd.
6. A `drinks.length >= 200` küszöböt emeld 400-ra. Ellenőrizd a `party.js` szűrőit és a bulikalkulátort (a meglévő tesztek zöldek maradjanak), és hogy a lista 400 elemmel is gyors.

## Kész, ha
- 1000 alapanyag és 400 ital; mindhez teljes mezők, nincs `undefined`, nincs duplikált id/név.
- A korábbi 500 alapanyag és 200 ital változatlan (`JSON.stringify(régi) === JSON.stringify(új.slice(0, régi.length))`).
- Unit tesztek és `node etrend/tests/browser.cjs` zöld; böngészőben megnézted az Akadémia alapanyag-listát, egy alapanyag-részletet, az Italok/Buli oldalt és egy ital részletét (390 és 1440 px, vízszintes túlcsordulás nélkül).
- Rövid záró jelentés: új darabszám kategóriánként/típusonként, a tápérték forrása, melyek a becsült árak, kihagyott elemek és okuk, tesztek eredménye, commitok. Csak azt állítsd, amit ténylegesen lefuttattál.
