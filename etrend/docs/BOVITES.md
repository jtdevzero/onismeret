# Receptek és italok bővítése (embernek és más AI-nak)

Az Étrend adatai sima JSON-fájlok. Új recepthez nem kell a kódhoz nyúlni: elég egy bejegyzés és egy kép.

## Hová írj

| Mit | Hová | Ki szerkeszti |
|---|---|---|
| új recept | `etrend/data/recipes-extra.json` | külső bővítő (másik AI, kézi szerkesztés) |
| új ital, koktél | `etrend/data/drinks-extra.json` | külső bővítő |
| kép | `etrend/assets/img/<id>.webp` (italnál `ital-<id>.webp`) | külső bővítő |
| `recipes.json`, `drinks.json`, `ingredients.json`, `js/`, `styles.css` | – | **ne nyúlj hozzá** (ezeken a fő fejlesztés dolgozik) |

A két `-extra` fájl azért külön van, hogy párhuzamosan lehessen dolgozni ütközés nélkül. Az app mindkettőt betölti.

## Recept formátuma

Egy recept egy sor a JSON-tömbben:

```json
{"id": "csirke-fajita", "name": "Csirkefajita salátalevélben", "cuisine": "mexikoi", "meals": ["ebed", "vacsora"], "time": 25,
 "items": [["csirkemell", 180], ["paprika", 120], ["hagyma", 40], ["olivaolaj", 8], ["komeny", 1]],
 "steps": ["Első lépés.", "Második lépés.", "Harmadik lépés."],
 "tags": ["buli"],
 "video": {"url": "https://www.youtube.com/results?search_query=csirkefajita+recept"},
 "img": {"file": "csirke-fajita.webp", "author": "Szerző neve", "license": "CC BY-SA 4.0", "source": "https://commons.wikimedia.org/wiki/File:Pelda.jpg"}}
```

- `id`: kisbetű, ékezet nélkül, kötőjellel; egyedi a két receptfájlban együtt.
- `cuisine`: csak a `js/core/cuisines.js`-ben szereplő azonosító (magyar, olasz, gorog, spanyol, francia, nemet, brit, sved, torok, libanoni, izraeli, marokkoi, indiai, kinai, japan, thai, koreai, vietnami, mexikoi, amerikai, peru, brazil, fitnesz). Új konyha kell? Jelezd, ne vedd fel magad.
- `meals`: `reggeli`, `ebed`, `vacsora`, `snack` közül egy vagy több.
- `items`: `[alapanyag-azonosító, gramm]` párok **egy adagra**. Csak az `ingredients.json`-ban létező azonosító használható; fűszerből 1–5 g. A makrókat és az árat az app számolja ezekből, ne írd be kézzel.
- `steps`: legalább 2 rövid, magyar, felszólító módú lépés.
- `tags` (elhagyható): `desszert` vagy `buli`.
- `video` (elhagyható): YouTube-videó (`https://www.youtube.com/watch?v=...`, ekkor `title` és `channel` is kell) vagy YouTube-keresés.
- `img` (elhagyható, de ajánlott): lásd lent.

### Adagár és automatikus tervezés

Az alapanyagokból számolt adagár legyen 150 Ft fölött és 4500 Ft alatt.

A recepttár hagyományos fogásokkal is bővíthető. Az automatikus heti tervező olyan adagot választhat, amelyben legfeljebb **45 g szénhidrát** van. Reggelinél, ebédnél és vacsoránál legalább **17 g fehérje** is szükséges. Ha egy fogás ebédként és snackként is szerepel, a fehérjeminimum csak az ebédhez számít. A receptet a profilod kizárásain belül kézzel is beteheted a tervbe.

## Ital formátuma

```json
{"id": "paloma", "name": "Paloma", "kind": "koktel", "base": "tequila", "strength": 2, "vibe": "mexikói",
 "items": ["5 cl tequila", "10 cl grépfrútszóda", "jég"], "steps": ["Első lépés.", "Második lépés."],
 "kcal": 170, "c": 12, "light": {"tip": "Friss grépfrútlé és szóda a cukros üdítő helyett", "kcal": 135, "c": 5},
 "img": {"file": "ital-paloma.webp", "author": "Szerző", "license": "CC BY 2.0", "source": "https://commons.wikimedia.org/wiki/File:Pelda.jpg"}}
```

- `kind`: `koktel` vagy `mentes`; `strength`: 0 (alkoholmentes) és 3 (erős) között; `mentes` italnál 0.
- `kcal`, `c`: egy pohárra, hozzávetőleg. A `light` a könnyített változat: nem lehet több kalória vagy szénhidrát, mint az eredeti.

## Képek

- **Külső forrásból csak szabad licencű kép** kerülhet be (Wikimedia Commons: CC BY, CC BY-SA, CC0, közkincs). TikTokról, Pinterestről, Google-képtalálatból, éttermi oldalról **nem** lehet képet átvenni: azok szerzői jog alatt állnak. Inspirációnak jók, forrásnak nem.
- **AI-generált ételillusztráció** ellenőrzött recepthez, a receptben szereplő hozzávalókkal kerülhet be. Az `img.origin` értéke `ai`. Add meg a generátort (`generator`), a dátumot (`date`), az alternatív szöveget (`alt`), a méreteket (`width`, `height`) és a 480 px széles változatot (`small`). A receptlap AI-illusztrációként jelöli. A Wikimedia forrás- és licencmezők kizárólag Wikimedia-fényképekhez tartoznak.
- Formátum: WebP, 960 képpont széles (ha az eredeti kisebb, akkor a legnagyobb elérhető), kb. 74-es minőség.
- A szerzőt, a licencet és a Commons-oldal címét az `img` mezőben fel kell tüntetni.
- Ha nincs jó szabad kép, hagyd el az `img` mezőt: az app ilyenkor színes helykitöltőt mutat.

### Ellenőrzött AI-illusztráció rögzítése

A már vizuálisan átnézett forrásképet a Pillow-t használó eszköz alakítja át két WebP-méretre, és az azonosítóhoz rendeli. Ha az azonosítóhoz már van kép vagy a fájlnév foglalt, a parancs leáll.

```bash
python3 etrend/docs/prepare_illustration.py RECEPT-ID FORRASKÉP --alt "Az étel leírása" --generator "OpenAI képgenerálás" --date YYYY-MM-DD
python3 etrend/docs/image_audit.py
```

A képaudit ellenőrzi a fájltípust, méretet és ujjlenyomatokat, valamint jelzi a SHA-256-egyezést és a dHash alapján közeli találatokat. A vizuális ellenőrzés után állítsd az érintett sorok QA-mezőjét `VISUAL_CHECKED` értékre az IMAGE-MANIFEST nyilvántartásban. Egy módosult fájl új ellenőrzést igényel.

## Ellenőrzés beküldés előtt

```bash
python3 etrend/build.py              # index.html és sw.js újragenerálása (kötelező, a CI ellenőrzi)
node --test etrend/tests/*.test.mjs  # adatok és számítások
node etrend/tests/browser.cjs        # böngészős végigjárás
```

Mindháromnak hiba nélkül kell lefutnia. A generált `index.html`-t és `sw.js`-t is commitold.

## Kész prompt másik AI-nak

Másold be az alábbit a másik AI-nak (a szögletes zárójeles részt írd át):

```text
A jtdevzero/onismeret repó etrend/ mappájában dolgozol, egy magas fehérjetartalmú, alacsony szénhidráttartalmú
étkezéstervező appon. A feladatod: adj hozzá [20 új receptet ebből a témából: ...].

Először olvasd el az etrend/docs/BOVITES.md fájlt, és pontosan kövesd.

Kötött szabályok:
1. Csak ezekhez a fájlokhoz nyúlhatsz: etrend/data/recipes-extra.json, etrend/data/drinks-extra.json,
   etrend/assets/img/ (új képek), valamint a build által generált etrend/index.html és etrend/sw.js.
   Minden más fájl tilos, mert azokon egy másik fejlesztő párhuzamosan dolgozik.
2. Receptben csak az etrend/data/ingredients.json-ban létező alapanyag-azonosítót használj, grammban,
   egy adagra. Ha egy ételhez hiányzik alapanyag, válassz másik ételt, és a végén sorold fel, mi hiányzott.
3. Az adagár legyen 150 Ft fölött és 4500 Ft alatt. Ha a fogást az automatikus heti tervbe is szánod,
   adagonként legfeljebb 45 g szénhidrátot tervezz, reggelihez, ebédhez és vacsorához pedig legalább
   17 g fehérjét. A makrókat az app számolja az alapanyagokból.
4. Az id legyen egyedi: előbb nézd meg az etrend/data/recipes.json és a recipes-extra.json azonosítóit.
5. Kép csak Wikimedia Commonsról jöhet, szabad licenccel, szerzővel, licenccel és forráscímmel az img mezőben;
   WebP, 960 képpont széles, etrend/assets/img/<id>.webp néven. TikTok-, Pinterest-, Google- vagy éttermi kép
   képet ne vegyél át. Az AI-generált illusztrációkat a fenti séma szerint jelöld. Ha nincs megfelelő kép, hagyd el az img mezőt.
6. A szöveg magyar, természetes, felszólító módú, legalább 2 lépéssel.
7. A végén futtasd: python3 etrend/build.py && node --test etrend/tests/*.test.mjs && node etrend/tests/browser.cjs
   Csak akkor commitolj, ha mind hibátlan.
8. Külön ágon dolgozz (például receptek-bovites-1), és nyiss pull requestet; a main ágra ne tölts fel közvetlenül.

A végén írd le: hány recept került be, melyikhez nincs kép, és milyen alapanyag hiányzott.
```
