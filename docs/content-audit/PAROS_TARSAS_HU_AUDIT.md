# Páros Est és Társasest – magyar tartalmi audit

Állapot: **részleges, nem lezárt audit**, 2026-11-29. Kiinduló commit: `addcbb5`. Fejlesztői ág: `content/hungarian-tone-audit`. A teljes feladat befejezési feltételei még nem teljesültek.

## Hatókör és bizonyíték

A `automated-inventory.json` fájlonként megadja a 84 leltározott alkalmazás-, adat- és manifestfájlt és az ellenőrzés státuszát. A leltár nem teljes szerkesztői átolvasás. A vendorok, képek és tesztkódok nem felhasználói szövegforrások.

Az AGENTS.md elolvasva. A `paros/README.md` szerint a Páros Est alkalmazáskódja közvetlen forrás, nincs saját buildje. A Társasest közvetlen forrásai közé tartoznak az alkalmazás- és játékmodulok, a `data.js`, valamint a különálló játékok HTML-, JS- és adatfájljai. Külön ellenőrzési egység a Homlok, Activity18, Harry Potter, Quickfive, az Elátkozott és a Közös kvíz; teljes kézi átvizsgálásuk nyitott.

A `tarsas/kozos-kviz/questions.js` külön, 100 kérdéses forrás: **nem az 5000 rekordos bank generátora**. Az 5000-es bank importált állomány. Eredete: `bank/provenance.json`, külső forráscommit `4cfb9604e720a66e274012ef2cdcb2ade9b6f995`. A külső eredeti checkout nincs jelen. A helyi szerkesztői forrás most a `quiz-corrections.json`; a bank módosítása az `apply-quiz-corrections.mjs` futtatásával készült. Az importáló is alkalmazza a javításokat, és ismeretlen vagy megváltozott rekord esetén hibával leáll. Az azonosítókat nem számítjuk újra.

## Ellenőrzési körök

| Kör | Darab | Eredmény |
| --- | ---: | --- |
| Bank mérete, azonosítók egyedisége | 5000 | megfelelt |
| Négy nem üres, egymástól különböző válasz, típus, kategória, nehézség | 5000 | megfelelt |
| Tudáskérdések válaszindexe | 4186 | érvényes; ez nem bizonyítja a választ |
| Szavazások helyes válaszának hiánya | 814 | megfelelt |
| Célzott szerkesztői javítás | 43 | javítva, eredeti és új szöveg rögzítve |
| Kedvezményszámítás újraszámolása | 13 | a kijelölt válasz az ár tizede |
| Teljes külső forrásos tényellenőrzés | 0 | nyitott |
| Páros Est célzott alkalmazásszöveg | 2 | javítva, működéssel összevetve |

## Javítások

A `quiz-corrections.json` minden bankjavítás azonosítóját, prioritását, eredeti és új kérdését, válaszait és indoklását tartalmazza. Ez a részletes változásjegyzék az audit része.

- **P1, 30 tétel:** „Mi lenne a legjobb partijátékos megoldás…” és az állandó, helyzettől független válaszok. Egyedileg szerkesztett kérdések és helyzethez illő alternatívák váltották őket. Példa: „A házigazda elfelejtett vacsorát rendelni. Mi legyen a mentőakció?” – pizzarendelés, rögtönzött lakoma, büfé, szendvics.
- **P2, 13 tétel:** „10%-os akciós” → „10% kedvezménnyel kapható”. A számadat és a helyes index változatlan; a helyes válasz számítással ellenőrzött.
- **P2, Páros Est, Igazság vagy kihívás:** „A megjelenő ötletet közösen mérlegeljétek; érintés csak külön, kölcsönös beleegyezéssel történjen.” → „Beszéljétek meg, hogy mindkettőtöknek van-e kedve hozzá. Érintéshez is mindig közös igen kell.” Természetesebb megszólítás, azonos szabály.
- **P2, Páros Est, Titkos kívánság:** „különben senki nem látja” → „különben az eredménynél rejtve marad”. Az `A.wishSave` eltérő témánál üres eredménysorokat készít, majd törli a kívánságokat. A szöveg így a tényleges eredménynézetre vonatkozik.

Nincs megváltoztatott eseménykezelő, adatkulcs, pontozás vagy játékszabály. A felnőtt tartalmak nyelvezetét nem cenzúráztuk.

## Ismétlődési leltár

A hat megadott sablon egyenként 44, összesen **264** kérdést érint. Az érintett azonosítók a gépi leltárban szerepelnek. **Átdolgozásuk még nem történt meg.**

288 válaszkészlet több kérdésben is megjelenik. Ezek jelöltek: számtani vagy azonos témájú kérdésnél ez indokolt is lehet. Szemantikai duplikációvizsgálat még szükséges.

Az írásjeleket elhagyó normalizálás egy egyezést jelzett („mennyi 9 9”). Matematikai operátorok elvesztése miatt ez nem bizonyított duplikátum; automatikusan nem töröltük. Szó szerinti ismétlés és mechanikus tartalomgyártás külön fogalom.

## Újrafuttatható ellenőrzések

- `node tarsas/tools/apply-quiz-corrections.mjs` – bank előállítása a helyi javításokból; ismételt futáskor változatlan eredmény.
- `npm run test:content:hu` – teljesbank-leltár, szerkezet, javítások újraimportálhatósága és a 13 számítás.
- `npm run test:paros`, `npm run test:tarsas`, `npm run test:tarsas:browser`.
- `node --test tarsas/kozos-kviz/*.test.mjs`.
- `npm test`, `npm run build`.

Az első böngészős próbák környezeti hibái: localhost `EPERM`, illetve hiányzó Chromium. A meglévő lockfile függőségei és a hozzájuk tartozó Chromium telepítve; új függőség nincs. Az újrafuttatások eredménye külön alább.

## Nyitott munkacsomagok és korlátok

- **P1:** 264 sablonos kérdés egyedi átdolgozása; további sabloncsaládok szerkesztői vizsgálata.
- **P0 ellenőrzési kockázat, nem igazolt hiba:** a 4186 tudáskérdés helyes válaszának, kizárólagosságának és tényszerűségének egyenkénti ellenőrzése. Bizonytalan, időfüggő tételek forrásolása.
- Minden leltározott játék teljes szöveges átolvasása és szabályainak működéssel való összevetése.
- Teljesbank-szemantikai ismétlésvizsgálat és a játékok közötti átfedések vizsgálata.
- A Páros Est teljes kártyabankjának kézi lektorálása; az automatizált kártyateszt nem helyettesíti ezt.
- A teljes játékindítási mátrix és minden titkos választási útvonal kézi ellenőrzése.

Külön funkcionális hiba ebben a célzott körben nem igazolódott. Ez nem általános hibamentességi állítás. A felülvizsgálatlan területeket nem értékeljük késznek, és az 5000 kérdés tényszerű ellenőrzését nem állítjuk.

## Teszteredmények

| Parancs / csomag | Eredmény |
| --- | --- |
| `npm run build` | sikeres; nem változtatott további generált fájlt |
| `npm run test:content:hu` | sikeres; 5000 rekord és két tesztfájl |
| `npm run test:paros` | sikeres; 298 alkalmazás-, 72 jackpot- és 60 akadálymentességi ellenőrzés |
| `npm run test:tarsas` | sikeres; 28 regressziós ellenőrzés, új játékok és Activity18 |
| `npm run test:tarsas:browser` | sikeres; 150 ellenőrzés |
| `node --test tarsas/kozos-kviz/*.test.mjs` | sikeres; öt tesztfájl |
| Homlok négy tesztfájlja | sikeres |
| `npm run test:hp` | 2 sikeres, 1 kihagyott; online integrációhoz nincs `HP_BACKEND_ROOT` |

A Harry Potter solo első sandboxos futása sikertelen volt; a jogosultsággal újrafuttatott csomag sikeres. A kihagyott online teszt nem tekinthető sikeres ellenőrzésnek.

A helyi kvíz böngészős tesztje (`local-browser.cjs`) sikeres: hét képernyőméret, két játékos, 16 kérdés, holtverseny, mentés, időtúllépés és offline folytatás. Első futáskor a szükséges 8765-ös statikus szerver még nem futott; indítása után az ellenőrzés sikeres.

A kiinduló commit bankjával végzett összevetés szerint pontosan 43 rekord változott, kizárólag `text` és `answers` mezőkben. Minden azonosító, helyesválasz-index, besorolás és rekordsorrend változatlan. A `main` helyi mutatója továbbra is `addcbb536f3eb240f2265898162de497f86b027f`.

A teljes repóteszt (`npm test`) újrafuttatása is sikeres: **547 rendben, 0 hiba**. A kezdeti hiányzó Chromium miatti hiba feloldva. `git diff --check`: sikeres.
