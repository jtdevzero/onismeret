# 10 – Adatarchitektúra és adatminőség

Audit fázis F (adat). Dátum: 2026-12-10. Hatókör: `etrend/data/*`, `etrend/js/ui/store.js`, `etrend/js/core/*`, `etrend/js/ui/cloud-studio.js`, `etrend/worker/*`. Éles adat nem volt elérhető és nem is migráltam: minden mérés a repó katalógusán és tiszta Chromium-profilokon, szintetikus állapottal futott. A mérőszkriptek a `/tmp/claude-0/s/332131126910/scratchpad/audit/` alatt vannak (`data_audit.py`, `state_size.mjs`, `tabs.cjs`), a gépi kimenet `data_audit.json`.

Jelölések: VERIFIED (ebben az auditban mérve/futtatva), INFERRED (kódból következtetve, nem futtatva), PROPOSED (javaslat), NOT_VERIFIED.

## 1. Összefoglaló (a lényeg)

1. A katalógus belső következetessége **jó**: 1000 recept, 1000 alapanyag, 600 ital; 0 törött recept→alapanyag hivatkozás, 0 duplikált azonosító, 0 duplikált recept-összetevőlista, 0 hiányzó kép-fájl (VERIFIED, §4).
2. A felhasználói állapot egyetlen JSON-blob (`etrend.v1`, 28 mező), **séma-verzió nélkül** (`v` mindig 1, a betöltő figyelmen kívül hagyja, `store.js:17,67`). Nincs migrációs lánc; az egyetlen migráció három régi kulcs beolvasása (`store.js:8-10,156-175`).
3. A betöltő (`sanitize`) **csendben eldobja** minden olyan azonosítót, amely nincs a katalógusban. Katalógus-átnevezés/törlés = a felhasználó kedvencei, terve, naplója észrevétlenül elvész a következő mentéskor (VERIFIED, §5.2).
4. **Sérült mentés felülíródik** biztonsági másolat nélkül; **két böngészőlap egymás adatát felülírja** (utolsó írás nyer, nincs `storage` esemény) (VERIFIED, §5.3–5.4).
5. A felhasználói fotók (IndexedDB `etrend-media`) **kívül esnek** a fájlmentésen és a felhőszinkronon; az export/import csak a `localStorage`-blobot viszi (INFERRED a kódból: `app.js:1330`, `cloud-studio.js:5`).
6. Hiányzó entitások: értékelés, jegyzet, esemény/előzmény, főzési munkamenet-történet (csak 1 aktív `cookDraft` van), saját bevásárlólista mint entitás (levezetett), időbélyegek (egyetlen entitáson sincs `createdAt/updatedAt`).
7. A katalógus 1000 alapanyagából **862-t (86,2 %) egyetlen recept sem használ** (VERIFIED): az alapanyag-adatbázis inkább enciklopédia/kamra-kiegészítés, mint recept-gerinc. Az italok hozzávalói szabad szöveg, nincs kapcsolat az alapanyagokhoz.

Pontszám (0–10): **adatarchitektúra 6/10**. Indoklás: erős betöltés-érvényesítés, determinisztikus levezetett tápérték, titkosított szinkron verzióellenőrzéssel (+); de nincs séma-verzió, csendes adatvesztés, nincs többlapos védelem, nincs entitás-életciklus (időbélyeg, törlési jel) (–). Érettség (0–5): **3** (helyben tesztelt; éles környezetben nem igazolt).

## 2. Tárolási térkép

| Tároló | Tartalom | Méret/korlát | Mentés/szinkron |
|---|---|---|---|
| `localStorage["etrend.v1"]` | teljes felhasználói állapot (lásd §3) | alapállapot 1 024 B; legrosszabb eset a `sanitize` korlátai szerint **2,03 M karakter** (VERIFIED: `state_size.mjs`), tipikus böngészőkvóta ~5 M karakter | fájlmentés (`etrend-mentes.json`), felhő: csak 6 mező |
| régi kulcsok: `etrend-premium-cookbooks-v1`, `etrend-studio-passport`, `etrend-studio-bar` | szakácskönyvek, útlevél, bár-készlet | – | egyszeri beolvasás után törlődik (`store.js:156-175`) |
| IndexedDB `etrend-media` / `drink-photos` | saját fotók (`recipe:<id>`, ital-id) data-URL-ként, max 1200 px WebP | 15 MB/feltöltés | **sehol nincs mentve** |
| Cache Storage `etrend-shell-<hash>`, `etrend-img-<hash>` | előgyorsítótárazott váz+adatok (52 elem), képek lustán | ~1,6 MB adat + ~0,4 MB kód/CSS + képek | SW (`sw.js`) |
| Felhő (Cloudflare Durable Object, **nincs bekötve**: `data/backend.json` `origin: null`) | AES-GCM titkosított pillanatkép, `revision` számláló | 550 000 B | `/v1/sync` GET/PUT |
| `data/*.json` (statikus) | katalógus: receptek, alapanyagok, italok, alapanyag-jegyzetek | 1,6 MB nyers / ~270 KB gzip | csak olvasás |

## 3. A felhasználói állapot (`etrend.v1`) szerkezete

Forrás: `store.js:19-31` (`defaults`), `store.js:34-150` (`sanitize`). Mezők és érvényesítésük (VERIFIED a kódból és a legrosszabb-eset futtatásból):

| Mező | Típus | Érvényesítés / korlát | Megjegyzés |
|---|---|---|---|
| `v` | szám | mindig 1, bemenetből nem olvasva | séma-verzió helyett nincs |
| `people` | [{name, share}] | max 8, név ≤30, share 0,25–3 | háztartás |
| `weight, kcal, proteinPerKg, carbMax, age, height, sex, activity, goal` | skalár | tartományellenőrzés, egyébként alapérték | **egység implicit** (kg, kcal, g/kg, g, év, cm) |
| `profile` | {allergens, diets, conditions, banned} | kulcs ∈ szótár; `banned` ∈ alapanyag-id | allergén-szótár: 13 kulcs |
| `pantry`, `pantryDetails` | [id], {id:{grams, expiry}} | id ∈ alapanyag; grams ≤ 100 000; expiry érvényes `YYYY-MM-DD` | dátum helyi napként, időzóna nélkül |
| `plan` | 7×4 rács, id\|null | id ∈ katalógus∪saját | nincs dátum: „általános hét", nem naptári terv |
| `custom` | saját receptek | max 100, id `^sajat-\d{1,15}$`, ≤100 tétel, 1–5000 g | forrás-URL csak https |
| `checked`, `listExtras` | [id] | alapanyag-id / recept-id, ≤30 | a bevásárlólista **levezetett**, csak a pipák tárolódnak |
| `favoriteRecipes`, `favoriteDrinks` | [id] | id ∈ katalógus | nincs időbélyeg, nincs rendezés |
| `cookbooks` | [{name, ids}] | max 50, `ids` ∈ katalógus∪saját | legrosszabb esetben ez a legnagyobb mező (1,41 MB) |
| `log`, `water` | {`YYYY-MM-DD`: [bejegyzés]} | max 120 nap, napi ≤40 bejegyzés; típusok `r` (recept), `i` (alapanyag), `q` (gyors) | a napló az egyetlen „esemény-szerű" adat; a kulcs helyi dátum (`log.js:5`) |
| `cookDraft` | {id, index, servings, checked, endsAt, timerStep, pausedLeft} | `endsAt` ≤ most+180 perc | **egyetlen** aktív főzés, nincs előzmény |
| `countryMenus`, `guestSettings`, `passport` | konyha→[id], vendégszám | `validCountryMenu`, `MAX_MENU_GUESTS` | |
| `plateDraft`, `academy`, `barStock`, `theme`, `focus`, `seed` | vegyes | | `barStock` szabad szöveg alapnevek (≤60 kar.) |

**Egységek:** minden mennyiség gramm (`items: [[id, g]]`), idő perc, energia kcal/100 g (alapanyag) és kcal/adag (levezetett). Az egységek a mezőnevekből nem derülnek ki, sehol nincs dokumentálva a sémában. Italok: `items` **szabad szöveg** („4,5 cl gin", „fél lime"): nem gépi feldolgozható, a „Home Bar" ezért csak az `base` mezőre tud készletet számolni.

**Időbélyegek:** csak `cookDraft.endsAt` (epoch ms), `pantryDetails.expiry` (`YYYY-MM-DD`) és a napló napkulcsai. Nincs `createdAt/updatedAt/deletedAt` – ez a hiány teszi lehetetlenné a mező-szintű szinkron-összefésülést (§6).

## 4. Tényleges adatminőség (mérve, VERIFIED)

Mérés: `audit/data_audit.py` → `data_audit.json`.

| Vizsgálat | Eredmény |
|---|---|
| Receptek száma / egyedi id | 1000 / 1000 (128 alap + 872 extra; 0 átfedés) |
| Italok | 600 / 600 egyedi id (28 + 572); 290 koktél, 310 alkoholmentes; mind a 600-nak van `kcal`, `c`, `strength`, `steps`, `light` |
| Alapanyagok | 1000 / 1000 egyedi id; 0 duplikált név; mindnek van `kcal,p,c,f,fiber,allergens,flags,pack,emoji`; 1000/1000 `ingredient-notes` bejegyzés, 0 árva jegyzet |
| Recept→alapanyag hivatkozás | **0 törött** a 1000 receptben |
| Alapanyag használat | 138 alapanyag szerepel receptben, **862 nem** (86,2 %); olívaolaj 654, citromlé 296, petrezselyem 184 recepttel a leggyakoribb |
| Duplikált receptek | 0 azonos nevű, 0 azonos összetevő-halmazú; **80 csoport (219 recept) azonos lépéssorral** (sablonos változatok, pl. csirke/pulyka/sertés „citromos-bazsalikomos" tál) |
| Recept-mezők | `steps`≥2 mind; `time`>0 mind; 23 konyha (10–328 recept/konyha; fitnesz 328); 204-nek `tags` (`buli` 147, `desszert` 57); 128-nak `video` (mind YouTube) |
| Tétel-tartomány | 1–500 g; 0 recept duplikált alapanyaggal |
| Tápérték-ellenőrzés (4p+4c+9f vs kcal) | 11 alapanyag ±25 %-on kívül; mind rostos/szárított (sárgaborsó, lóbab, borlotti, rozmaring, maracuja …) → rost-energia magyarázza, **nem hiba** |
| Közel-duplikált alapanyagok (azonos makró) | 29 csoport; többségük jogos (olajok), de gyanús: `sargaborso`/`hasitott-borso`/`zoldborso-szaraz`, `meggy`/`meggy-friss`, `szeder`/`fagy-szeder`, `torma`/`torma-gyoker`, `borecet`/`feherborecet`, `etelecet`/`szeszecet`, `libazsir`/`csirkezsir` |
| Azonosító-forma | recept és ital: mind `[a-z0-9-]+`; **alapanyag `babérlevel`** egy ékezetes azonosító (`babérlevel`, `ingredients.json` + `ingredient-notes.json`) – az egyetlen eltérés |
| Allergén-szótár | 13 kulcs; `tej` 90, `laktoz` 84, `gluten` 74, `hal` 47, `dio` 29, `szoja` 24, `tojas` 20 … |
| Allergén ↔ jelző-konzisztencia | 0 ellentmondás: minden `tej/tojas/hal/rak/puhatestu/laktoz` allergénű alapanyag `animal`; minden hús `animal`; 0 `fish` jelző nélküli hal-allergén. Kivétel: `etcsoki` (`tej`, de nincs `animal`) → vegán szűrő átengedheti |
| Allergén ↔ név heurisztika | 102 gyanús találatból kézi átnézés után **valódi hiány nem igazolható**; a találatok többsége hamis pozitív (kókusztej, szerecsendió, rizstészta, csicseriliszt, halloumi). Szemantikai rés: `parmezan`, `pecorino`, `ghi` `tej`-allergénű, de **nem** `laktoz` – laktózérzékeny profil átengedi (szakmailag vitatható, nincs dokumentálva) |
| Recept-allergén | nincs eltárolva, **levezetett** az alapanyagokból (jó: nincs szinkron-hiba). Eloszlás: 123 recept allergénmentes, 250 egy, 245 kettő, 234 három, 148 négy+ |
| Lépés↔összetevő (heurisztika) | 0 érdemi eltérés (6 „rizs" találat: karfiolrizs, hamis pozitív) |
| Kép-metaadat | 165/1000 recepthez (16,5 %) és 32/600 italhoz (5,3 %) van `img{file,author,license,source}`; 0 hiányzó fájl, 0 hiányzó licenc/szerző/forrás mező; **1 duplikált kép** (`caprese-csirke`=`caprese-nyars`, azonos md5); nincs `alt`/leírás mező; árva fájl: `ital-uborkas-limonade.webp` (nincs rekord) |

Értelmezés: a katalógus **adatszinten megbízható**. A kockázat a *folyamatban* van (nincs kényszer a séma betartatására a CI-ben a kép-metaadaton és a duplikált képfájlokon túl; a `tests/core.test.mjs` az azonosítókat és duplikációt ellenőrzi, az allergén-szemantikát nem).

## 5. Hibák és kockázatok (súlyosság szerint)

### 5.1 Nincs séma-verzió és migrációs lánc – KÖZEPES
`defaults().v = 1`, a `sanitize` nem olvassa a `raw.v`-t. Ha bármely mező jelentése megváltozik (pl. `plan` naptári tervvé), a régi mentések csendben értelmetlenné válnak, vagy az eldobó szűrő tönkreteszi őket. Ellenpélda a jó mintára: a három régi kulcs egyszeri migrációja működik, de ad hoc.

### 5.2 Csendes adateldobás ismeretlen azonosítónál – MAGAS (adatvesztés)
VERIFIED (`tabs.cjs`): mentett `favoriteRecipes:["removed-recipe-id","shakshuka"]` + egy művelet után a tárolt érték `["shakshuka","nizzai-salata"]` – az eltűnt azonosító nyom nélkül elveszett. Ugyanez igaz a tervre (`ok.has`), a naplóra (`entry`), a szakácskönyvekre, a kamrára. Egy katalógus-karbantartás (id-átnevezés, duplikátum-összevonás, pl. a fenti `caprese-*` kép- vagy `sargaborso`-csoportok) ezért **visszafordíthatatlan felhasználói adatvesztést** okozhat. Nincs alias/átirányítási tábla (a felhőoldali `combineHouseholdRecipes` csak a `sajat-` id-ütközést kezeli).

### 5.3 Sérült mentés felülírása biztonsági másolat nélkül – MAGAS
VERIFIED: sérült JSON a `etrend.v1` alatt → `load()` `defaults()`-t ad vissza (`store.js:176-178`), az első művelet felülírja; a `localStorage` végén csak az új kulcs marad. Javaslat: a sérült nyers értéket `etrend.v1.corrupt.<ts>` kulcsra másolni és értesíteni.

### 5.4 Több lap = utolsó írás nyer – KÖZEPES
VERIFIED: A lapon kedvencet jelölök, B lapon (újratöltés nélkül) másikat → a tárolt lista csak B-ét tartalmazza. Nincs `storage` esemény, `BroadcastChannel`, `navigator.locks`. Telepített PWA + böngészőlap egyszerre ténylegesen előfordul.

### 5.5 Képek nincsenek a mentésben – KÖZEPES
A „Saját fotó" (IndexedDB) a fájl-exportból és a felhőből kimarad; a „Minden helyi adat törlése" viszont törli (`app.js:1333`). Eszközcsere = fotóvesztés. A felület szövege ezt a felhőnél kimondja („a fotók ezen az eszközön maradnak"), a fájlmentésnél nem látszik.

### 5.6 `storage.persist()` hiánya – ALACSONY
Nincs `navigator.storage.persist()` kérés; szűkös tárhelyen a böngésző kiürítheti a `localStorage`-t (iOS Safari 7 napos szabály a nem telepített oldalakra: DOCUMENTED_ONLY). Az export az egyetlen védelem, de nincs emlékeztető.

### 5.7 Fogalmi inkonzisztenciák – ALACSONY
- `plan` nem naptári: a „Hét" nem kötődik dátumhoz, így nincs „múltbeli terv" és nincs terv-előzmény.
- A napló `r` bejegyzése recept-id-ra hivatkozik tápértékkel levezetve: a recept későbbi módosítása **visszamenőleg átírja** a napló kalóriaszámait (nincs pillanatkép).
- `custom` id: régi `sajat-<sorszám>`, új `sajat-<véletlen>`; a két forma azonos regexszel él; sorszámos id-k több eszközön ütközhetnek (kezelt: `combineHouseholdRecipes`, teszt: `cloud.test.mjs`).
- Alapanyag-id `babérlevel` ékezetes (§4).

### 5.8 Felhőszinkron-konfliktus – KÖZEPES (kód+teszt kész, éles: NOT_VERIFIED)
A Worker egyetlen titkosított pillanatképet tárol `revision` CAS-szal (`worker/index.mjs:Household.fetch`), eltérő revíziónál 409. A kliens ilyenkor törli a `revision`-t, és „olvasd be a közös mentést a küldés előtt" üzenetet ad. Következmény: **nincs összefésülés**, csak „teljes lecserélés" (`confirm(... lecseréli ...)`, `cloud-studio.js`), a két készülék közti párhuzamos szerkesztés egyik oldalon elveszik. Nincs előzmény/visszaállítás a szerveren. A szinkronizált 6 mező (`people, plan, pantry, pantryDetails, checked, custom`) nem tartalmaz kedvenceket/szakácskönyveket – a „közös háztartás" fogalma szűk.

## 6. Egységes doménmodell (PROPOSED)

Cél: egy verziózott, entitás-alapú séma, amely a mai blobból **migrálható** (az éles adatot nem migráltam; a terv csak javaslat).

```
Catalog (csak olvasható, kiadáshoz kötött, catalogVersion)
  Ingredient {id, name, cat, nutrition100:{kcal,p,c,f,fiber}, allergens[], flags[], pack, piece?, aliases[], supersededBy?}
  Recipe     {id, name, cuisineId, meals[], timeMin, servings=1, items:[{ingredientId, grams}], steps[], tags[], media?:MediaRef, aliases[], supersededBy?}
  Drink      {id, name, kind, baseId, strength, items:[{ingredientId?, text, qty, unit}], steps[], nutrition, media?:MediaRef}
  MediaRef   {file, author, license, licenseUrl, source, alt, retrievedAt, verifiedAt}
  Cuisine    {id, name, country?}

User (verziózott gyökér: schemaVersion, deviceId, updatedAt)
  Profile      {people[], body:{weightKg, heightCm, age, sex}, goal, activity, targets, restrictions:{allergens, diets, conditions, bannedIngredientIds}}
  OwnRecipe    {id=uuid, ...Recipe mezői, createdAt, updatedAt, source?}
  Favorite     {kind, refId, addedAt}
  Collection   {id, name, refs[], updatedAt}              // ma: cookbooks
  MealPlan     {id, weekStart(ISO), slots:[{date, meal, refId, servings}]}   // naptárhoz kötött
  PantryItem   {ingredientId, grams?, expiry?, addedAt}
  ShoppingList {id, weekPlanId?, derivedAt, checked:[ingredientId], extras[]}
  LogEntry     {id, date, meal, kind, refId?, snapshot:{kcal,p,c,f}, servings, createdAt}   // snapshot = visszamenőleges átírás ellen
  CookSession  {id, recipeId, startedAt, finishedAt?, servings, stepIndex, timers[]}      // történet, nem csak 1 draft
  Rating       {recipeId, stars, note?, updatedAt}
  Note         {refKind, refId, text, updatedAt}
  Tombstone    {kind, id, deletedAt}                       // szinkronhoz
Media (IndexedDB) {ownerRef, blob/dataUrl, width, height, updatedAt}   // része a mentésnek (külön tömörített csomag)
```

Szabályok:
- **Azonosítók:** katalógus-id = stabil ASCII slug (`^[a-z0-9-]+$`), **soha nem használható újra**; átnevezés/összevonás `supersededBy` aliasszal; a betöltő alias-t old fel eldobás helyett. Felhasználói id = UUID v4/v7 (a `sajat-<szám>` megszűnik, a régi id-k aliasként élnek).
- **Verziózás:** `schemaVersion` + egymás után futó tiszta migrációs függvények (`migrate_1_to_2`…), minden futás előtt nyers pillanatkép a `etrend.v1.backup.<ts>` kulcsra; ismeretlen jövőbeli verziónál **írásvédett mód**, nem felülírás.
- **Időbélyegek:** ISO 8601 UTC (`updatedAt`), naptári nap külön `date` (helyi nap) mező; epoch ms csak ephemeralis időzítőnél.
- **Egységek:** mezőnévben (`grams`, `timeMin`, `kcal100`), a sémában dokumentálva; italoknál (`qty`, `unit` ∈ cl, ml, g, db, tk, ek) gépi feldolgozás.
- **Pillanatkép a naplóban** (`snapshot`), hogy a katalógus javítása ne írja át a múltat.
- **Szinkron:** bejegyzésenkénti `updatedAt` + `deviceId`, törlésnél `Tombstone`; összefésülés utolsó-írás-nyer entitásonként, nem pillanatkép-cserével. A szerver továbbra is csak titkosított csomagot lát (a CAS megtartható, de a kliens összefésül a 409 után).
- **Többlap:** `BroadcastChannel`/`storage` esemény + újraolvasás mentés előtt (vagy `navigator.locks`).
- **Mentés:** export tartalmazza a Media-t is (zip vagy base64 szakasz), séma-verzióval; import előtt szimulált szűrés „ennyi elem esne ki" jelentéssel.
- **Validáció helye:** egy közös, tesztelt `validate(entity)` a UI-n, az importon és a szinkron-alkalmazáson át (ma: csak a `sanitize`).

## 7. Javasolt tesztek és ellenőrzések (PROPOSED, nem implementáltam)
1. CI: `supersededBy` láncok, id-újrafelhasználás tiltása a katalógus korábbi kiadásához képest.
2. CI: kép-duplikátum (md5 + forrás-URL), kötelező `alt`, licenc-szótár.
3. Betöltési tesztek: sérült JSON, jövőbeli `schemaVersion`, ismeretlen id → „karantén" ág.
4. Többlapos teszt (két Playwright-lap, mint `tabs.cjs`).
5. Allergén-szemantikai szabálylista (pl. `parmezan` ↔ `laktoz`) szerkesztői döntéssel dokumentálva.

## 8. Nem ellenőrizhető
- Éles `localStorage` méretek és böngészőkvóták valós eszközökön (NOT_VERIFIED).
- Éles felhőszinkron (Durable Object) viselkedése – a Worker csak a repó tesztjeiben és a saját szimulált próbámban futott (BLOCKED: nincs telepített környezet).
- YouTube-linkek élősége (128 db), Wikimedia-forrásoldalak élősége (BLOCKED: nincs hálózat).
