# Kanyar – sí- és snowboard-oktató és elemző PWA

Telefonra telepíthető webapp két részből:

- **Felkészülés a szezon előtt:** nyolc kamerás mozgásfelmérő teszt (köztük leérkezés-teszt: beesik-e a térd érkezéskor, ami a keresztszalag-sérülés ismert kockázati jele), ebből személyre szabott 6 hetes program, a felvett gyakorlatokon ismétlésszámlálás és formaértékelés, gyakorlatonként belinkelt bemutató videó, és 25 gyakorlathoz saját ábra (pálcikafigura a kiinduló és a végső helyzetről, `data/figures.json`), ami offline is látszik, a vezetett edzés közben is.
- **Magától igazodó program:** edzés után gyakorlatonként jelezheted, hogy könnyű, rendben vagy nehéz volt; a következő edzéseken ehhez igazodik az ismétlésszám és az idő (lépcsőnként 10%, fájdalomnál nincs emelés).
- **Pályanap:** vezetett, hangos bemelegítés sícipőben (sízőknek és snowboardosoknak külön), napi napló (hó, látás, fáradtság, lesiklások, jegyzet), és az aznapi elemzések egy helyen. Nagy fáradtságnál figyelmeztet.
- **Biztonság:** a pálya tíz magatartási szabálya (a FIS szabályainak saját szavas összefoglalása), kvíz azonnali visszajelzéssel, felszerelés, és figyelmeztetés a pályán kívüli csúszásról.
- **Snowboard beállítás-segéd:** kiinduló állásszélesség és kötésszög a testmagasság és a stílus alapján, nagy cipőméretnél figyelmeztetéssel (ökölszabály, nem mérés).
- **Előtte–utána:** tesztenként az első és a legutóbbi mérés összevetése (mi javult, mi romlott) a Felkészülés oldalon.
- **Két lesiklás egymás mellett:** közös óra, lassítás (0,5× és 0,25×), képkockánkénti léptetés, igazítás az első kanyar kezdetére, és vonal rajzolása a dőlésszöggel. Videó nélkül a tárolt testpontokból rajzolt csontváz fut.
- **Összefoglaló az oktatónak:** nyomtatható (PDF-be menthető) lap és szöveges megosztás a felmérésről, a fejlődésről és a legutóbbi elemzésekről; a telefonon készül, videó és kép nélkül.
- **Mentés és visszatöltés:** a Beállításokban a mentésfájl vissza is tölthető (például telefoncserénél). A beolvasott adat mezőnként ellenőrizve kerül be, a hibás bejegyzés kimarad, az AI-szerver beállítása nem változik; a videók nincsenek a mentésben.
- **Kalibrációs csomag:** a Beállításokban egy gombbal az összes havas mérés (testpontok és mutatók) egy fájlba menthető, videó, kép és beállítás nélkül, a határértékek valódi felvételekhez igazításához.
- **Célok és jelvények:** heti edzéscél és 13 jelvény a naplóból számolva.
- **Kezdő mód** (1–2. szinten a kezdőlapon kiemelve): első napom lépésről lépésre (kipipálható), esés és felállás, liftiskola (futószalag, tányéros, csákányos, ülőlift, snowboardos külön tippekkel), az első 5 nap terve önellenőrzéssel és szintlépés-javaslattal, kölcsönzős lista, pályák és táblák (melyik pálya való neked), kereshető szótár, tanácsok félelem ellen, és nagybetűs, felolvasható tippkártya a pályára (a legutóbbi elemzés tippjével kezd).
- **Felszerelés és öltözet:** hőmérséklet, időjárás és „hamar fázom” alapján rétegek, mire figyelj a kabátnál és a nadrágnál (vízoszlop, lélegzés, varratok, hófogó, kapucni, szellőzők), síszemüveg-lencse (S1–S3), kesztyű, védőfelszerelés, léc- vagy deszkahossz és cipőtanácsok, valamint kipipálható csomagolási lista. Ökölszabályok, márkát nem ajánl.
- **Időjárás a síterepen** (a Pályanap oldalon): helykeresés név szerint, 7 napos előrejelzés (hőmérséklet, friss hó, széllökés, UV), síeléshez fontos jelzések (viharos szél, sok friss hó, nagy hideg, olvadás), és egy gombbal átadja a napot a felszerelésajánlónak. A pálya magassága megadható. Az utolsó előrejelzés a készüléken marad, térerő nélkül is látszik. Forrás: Open-Meteo (CC BY 4.0); kereséskor csak a beírt helynév és a koordináták mennek el.
- **Havas elemzés:** a csúszásról készült 10–30 másodperces videóból testtartás-mérés, kanyarfelismerés, mutatók, és visszajelzés: mi megy jól, mi a fő hiba, melyik gyakorlat javítja.

A videó a készüléken marad. A pózbecslés (MediaPipe Pose Landmarker) a böngészőben fut, a `vendor/` mappából.

## Állapot: mit tud és mit nem

- A mutatók **szintetikus mozgásadatokon** vannak tesztelve. Valódi sí- és snowboardvideón még senki nem próbálta ki; a sávhatárok (`js/core/snow.js`, `js/core/exercise.js`) szakmai becslések, kalibrálásra várnak.
- A tananyagot, a hibakatalógust és a gyakorlatokat **szakember még nem lektorálta** (`"reviewed": false` a `data/` fájlokban).
- A bemutató videók YouTube-keresésből, cím alapján kerültek be; a tartalmukat senki nem nézte át. A gyakorlatábrák szemléltetők, nem szakember rajzolta őket.
- Tananyag mind az öt szinthez van (sí és snowboard, szintenként 4–5 lecke). A felület magyar.
- AI-szerver nélkül a helyi, szabályalapú edző válaszol; a `worker/` telepítése után az AI-edző.
- Az otthoni gyakorlatoknál van élő ismétlésszámlálás kamerával, hangos számolással; a formaértékelés a sorozat végén jön.
- Emlékeztetők: a 6 hetes program naptárfájlként (.ics) letölthető a választott három napra és időpontra; a telefon naptára minden edzés előtt 15 perccel jelez, szerver nélkül.
- Több ember a képen: a pózbecslő képkockánként három alakot keres, és az app azt követi végig, aki a legtovább, a legnagyobban és a kép közepéhez legközelebb látszik (a filmező a csúszót követi). Élőben az előzőleg követett alakon marad.
- Nézetellenőrzés: sínél jelzi, ha a megadott kameraállás ellentmond a testtartásnak, és a tárolt testpontokból videó nélkül újraszámol.
- A böngészős teszt axe-core-ral (WCAG 2 A/AA) ellenőrzi a fő képernyők akadálymentességét.
- Napi terv a hegyre: az utolsó elemzés fő hibájára épülő bemelegítés és három gyakorlat, kipipálható, a végén újrafilmezés.
- Haladás a naplóban: heti aktivitás és a havas mutatók alakulása elemzésről elemzésre; megosztható eredménykártya (kép).
- Filmező mód: felvétel az appban a hátsó kamerával; közben jelzi, ha a telefon ferde, vagy ha a csúszó túl messze van, lelóg a képről vagy nem látszik.
- Vezetett edzés: a program edzéseit lépésről lépésre viszi időzítővel, pihenővel és hangos bemondással; a végén naplóz.
- Egy havas elemzés mérési adatai (testpontok és mutatók, videó nélkül) letölthetők a határértékek hangolásához.
- Az elemzés oldala összeveti az eredményt az előző, azonos nézetű elemzéssel; a gyakorlatoknál látszanak a korábbi eredmények.
- Beállítások → Eszközpróba: megméri a pózbecslő sebességét, és megnézi a kamerát, a magyar hangot és a tárhelyet. Hibajelentéshez az eredmény kimásolható.
- Nincs benne: csúszás közbeni élő visszajelzés, szenzoros követés, fiók és szinkron, élszög és sebesség mérése.

## Felépítés

| Hely | Mi van benne |
| --- | --- |
| `src/shell.html` | Az oldal váza. Ebből és a `build.py`-ból lesz az `index.html`. |
| `js/core/` | Az elemzőmag: tiszta függvények, DOM és hálózat nélkül, Node alatt tesztelve. |
| `js/ui/` | Képernyők, tárolás (IndexedDB), a pózbecslő futtatása, az AI-kliens. |
| `data/` | Gyakorlatok, leckék, hibakatalógus. Szerkeszthető kódolás nélkül. |
| `vendor/mediapipe/` | A vendorolt pózbecslő és modell (Apache-2.0), kb. 16 MB. |
| `worker/` | Cloudflare Worker: AI-edző a Claude API-val, a kulcs csak ott van. |
| `tests/` | Egységtesztek, böngészős végpontteszt, pózbecslő-füstteszt. |

Generált fájl az `index.html` és az `sw.js`: ne szerkeszd kézzel, futtasd a buildet.

## Parancsok

```
python3 kanyar/build.py                      # index.html és sw.js
node --test kanyar/tests/*.test.mjs          # elemzőmag, tartalom, build
node kanyar/tests/browser.cjs                # böngészős végpontteszt (Playwright)
node kanyar/tests/pose-smoke.cjs             # a valódi pózbecslő betöltése
cd kanyar/worker && npm ci && npm test       # AI-szerver
python3 -m http.server 8765                  # helyi kipróbálás: http://localhost:8765/kanyar/
```

## AI-szerver telepítése (nem kötelező)

```
cd kanyar/worker && npm ci
npx wrangler secret put ANTHROPIC_API_KEY
npx wrangler secret put APP_PASSWORD        # legalább 12 karakter
npx wrangler deploy
```

Az `ALLOWED_ORIGINS` a `wrangler.toml`-ban azt az eredetet sorolja fel, ahonnan az app hívhatja a szervert. Az appban a Beállítások → AI-edző alatt add meg a szerver címét és a belépőkódot. A szerver nem tárol és nem naplóz semmit a kérésből.

## Biztonság és adatvédelem

- Szigorú CSP: nincs beágyazott szkript és stílus; hálózati kérés csak a saját eredetre és `*.workers.dev`-re mehet.
- Minden megjelenített szöveg `textContent`; az AI-válasz formáját a kliens és a szerver is ellenőrzi, és csak a felkínált azonosítókat fogadja el.
- A videó és a teljes felbontású képkockák nem hagyják el a készüléket. Az AI-szervernek a mutatók és legfeljebb 6 lekicsinyített képkocka megy.
- A külső videólinkek új lapon nyílnak, `noopener noreferrer`-rel.

## Következő lépések

1. Kipróbálás 20 valódi csúszós és 10 otthoni videón: stabil-e a csontváz, stimmel-e a kanyarszám.
2. A sávhatárok kalibrálása ezek alapján, oktatóval.
3. A tananyag, a hibakatalógus, a gyakorlatok és a videók lektorálása.

## Képek
A kezdőlap és a szekciók fotói (`img/*.webp`) erre az appra AI-val generált, saját képek: nem valódi személyt, márkát vagy logót ábrázolnak. WebP-ben, összesen nagyjából 270 KB, és a service worker előtárolja őket (offline is látszanak).

## Tárolt adatok verziója
A tárolt adatok formátumának van verziószáma (`js/core/migrate.js`, `DATA_VERSION`). Ha az adatok alakja megváltozik, növeld a számot, és vegyél fel egy átállító lépést a `MIGRATIONS` listába: induláskor sorban lefutnak. Ha a tárolt adat újabb, mint amit a futó kód ismer, az app frissítést kér, és nem ír az adatokra.

## Kódformázás
A `kanyar/` JavaScript- és CSS-fájljait a Prettier formázza (`kanyar/.prettierrc.json`, 120 karakteres sorhossz). Formázás: `npm run format:kanyar` a repó gyökeréből; a CI ellenőrzi (`npm run format:kanyar:check`). A generált fájlok, a `vendor/`, a `data/` és a `worker/` kimarad (`kanyar/.prettierignore`).

## Megjelenés
Az alap az éjszakai (sötét) téma narancs kiemeléssel, az egész appban egységesen. A Beállítások → Megjelenés alatt világos téma választható erős napfényhez (`html[data-theme='light']`). A böngészőteszt mindkét témában ellenőrzi a kontrasztot (axe, WCAG 2 A/AA).

## Külső szolgáltatás
Az app egyetlen külső szolgáltatást hív: az időjáráshoz az Open-Meteót (`api.open-meteo.com`, `geocoding-api.open-meteo.com`), és csak akkor, ha a felhasználó keres vagy frissít. A CSP `connect-src` listája pontosan ezt a két gépnevet és a saját AI-szervert (`*.workers.dev`) engedi; teszt ellenőrzi. A válasz mezőnként ellenőrizve kerül feldolgozásra (`js/core/weather.js`), és szövegként jelenik meg.
