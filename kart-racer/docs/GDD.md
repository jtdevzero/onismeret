# Kart Racer – Game Design Doc és MVP-terv

2026. december 2.

## Összefoglaló

Kanapés, 3D kart racer Three.js-ben: a játék a TV-n vagy a projektoron fut, a kontrollerek pedig a játékosok telefonjai. Nem kell hozzá alkalmazást telepíteni. A telefonnal beolvasod a TV-n megjelenő QR-kódot, és már vezethetsz is. Egyszerre 1–4 ember játszhat osztott képernyőn, a mezőnyt AI-sofőrök töltik fel 8 versenyzőre.

- **Munkacím:** Kart Racer. A sofőrcsapat neve Turbó Brigád, a végleges játéknév még nyitott.
- **Képernyő (host):** egy böngészőoldal, ami a TV-n fut. Biztos megoldás: laptop HDMI-n vagy tükrözéssel. Ha a TV vagy a projektor saját böngészője elég erős a WebGL-hez, akkor közvetlenül azon (a Hisense VIDAA böngészőt külön ki kell próbálni).
- **Kontroller:** bármilyen modern telefonos böngésző (iPhone Safari, Android Chrome). A kormányzás döntéssel (giroszkóp) vagy érintéssel megy.
- **Saját IP:** minden karakter, pálya, tárgy, hang és név saját. Nincs Nintendo-elem, nincs utánzott karakter, és nincs lemásolt pálya.
- **Cél:** 3 perces futamok, amiket egy baráti társaság 10 másodperc alatt el tud indítani, és jó érzés vezetni őket.

## Alapjáték és telefonos irányítás

Egy este menete: a TV-n megnyitod a játékot → megjelenik egy QR-kód és egy 4 betűs szobakód → mindenki csatlakozik a telefonjával és sofőrt választ → az első csatlakozó (a házigazda) választ pályát és módot → visszaszámlálás → 3 kör → eredmények a TV-n és minden telefonon → visszavágó egy gombnyomással.

**Core loop:** vezess, driftelj a kanyarokban boostért, vegyél fel tárgydobozt, lőj az előtted lévőkre, és kerüld el a feléd jövő támadásokat.

**Telefon mint mozgásvezérlő (fekvő helyzetben, két kézzel, mint egy kormányt):**

| Mozdulat vagy gomb | Mit csinál | Szenzor |
| --- | --- | --- |
| Telefon döntése balra/jobbra, mint egy kormányt | kormányzás, arányosan a döntés szögével | giroszkóp + gyorsulásmérő (DeviceOrientation) |
| Gyors felfelé rántás („kipattintás”) | ugrás, ami drifttel folytatódik, ha közben kormányzol | gyorsulásmérő csúcs (DeviceMotion) |
| Gyors előre lökés a telefonnal | tárgy előre lövése | gyorsulásmérő, a képernyőre merőleges tengely |
| Gyors hátra rántás | tárgy hátra dobása | gyorsulásmérő, ugyanaz a tengely, ellentétes előjel |
| Jobb hüvelykujj, nagy gomb | gáz (vagy automata gáz) | érintés |
| Bal hüvelykujj, gomb | fék / tolatás; nyomva tartva drift (gesztus helyett) | érintés |
| Kis gomb felül | tárgy (gesztus helyett) és szünet | érintés |

Minden gesztusnak van gombos megfelelője, és a beállításokban három mód közül lehet választani: **Mozgás** (döntés + gesztusok, alapértelmezett), **Vegyes** (döntés + gombok) és **Érintés** (csúszka + gombok, mozgás nélkül).

- **Rezgés:** találatnál, boostnál és célba éréskor. Androidon működik, iPhone-on a Safari nem támogatja, ott csak a képernyő villan.
- **Osztott képernyő a TV-n:** 1 játékosnál teljes kép, 2-nél felső/alsó osztás, 3–4-nél négy negyed.
- **Fejlesztéshez:** a hoston billentyűzet és gamepad is működik, hogy telefon nélkül is lehessen tesztelni.
- **Rajt és terep:** rajtboost, ha a gázt a „2” és „1” között nyomod meg (túl korán: lefullad a motor). A pályáról lehajtva (fű, homok) erősen lassul az autó. Ha leesel, 1,5 mp alatt visszakerülsz a legutóbbi checkpointhoz.

## Technikai stack, hálózat és szenzorok

Két statikus weboldal fut ugyanabból a GitHub Pages repóból: a **host** (TV) futtatja a teljes játékot, a **kontroller** (telefon) csak bemenetet küld. Szerver nem kell, csak egy ingyenes kapcsolódási (signaling) szolgáltatás az első kézfogáshoz.

Architektúra: a telefon (1–4 db) WebRTC-n kb. 60-szor másodpercenként küldi a bemenetet a hostnak. A host (TV böngésző) futtatja a 60 Hz-es szimulációt (fizika, AI, tárgyak, helyezés) és az osztott képernyős renderelést, és 5–10-szer másodpercenként visszaküldi a helyezést, a tárgyat és a rezgésparancsokat. A PeerJS szerver csak a csatlakozáskor köti össze őket, utána a játék forgalma közvetlenül az otthoni wifin megy.

**Renderelés és játék**

- **Three.js** import mapen keresztül CDN-ről, build lépés nélkül, vanilla JS ES modulokkal.
- **Stílus:** low-poly, toon/flat shading, egy irányfény korlátozott árnyékkal. Így gyenge gépen is gyors, és primitívekből is jól néz ki.
- **Osztott képernyő:** egy renderer, játékosonként saját kamera, `setViewport` + `setScissor`.
- **Fizika:** saját arcade fizika, fizikai motor nélkül. A kart magasságát és dőlését a pályára lefelé küldött raycast adja, a falakat pedig a pályagörbétől mért távolság.
- **Játékciklus:** fix 60 Hz-es szimuláció, a renderelés requestAnimationFrame-mel.
- **Cél-fps:** 1 játékosnál 60, 4 játékos osztott képernyőjénél legalább 45 egy átlagos laptopon, 1080p-ben.

**Hálózat (telefon → TV)**

- **WebRTC DataChannel a PeerJS könyvtárral.** A host egy szobakódhoz tartozó peer-azonosítót nyit, a telefon erre csatlakozik. A kézfogáshoz a PeerJS ingyenes nyilvános szervere kell, utána a forgalom közvetlenül megy a telefon és a TV között az otthoni wifin.
- **A host dönt mindenről:** a telefon csak bemenetet küld, kb. 60-szor másodpercenként, kis csomagokban (kormány −1..1, gáz, fék, drift, tárgy, gesztus-események). A host 5–10-szer másodpercenként visszaküldi a helyezést, a tárgyat és a rezgésparancsokat.
- **Két csatorna:** egy megbízhatatlan, sorrendet nem tartó a folyamatos bemenetnek (a régi csomag úgyis értéktelen), és egy megbízható az eseményeknek (tárgy, csatlakozás, menü).
- **Újracsatlakozás:** ha a telefon kijelzője elalszik, ugyanabba a helyre lép vissza (sessionStorage-azonosító). Verseny közben a képernyő ébren tartása Wake Lock API-val történik.
- **Cél-késleltetés:** 50 ms alatt otthoni wifin. Ha a nyilvános szerver megbízhatatlannak bizonyul, saját PeerServer vagy egy kis WebSocket-relay (pl. Cloudflare Workers) a tartalékterv.

**Szenzorok (mozgásvezérlés)**

- **Kormányzás:** DeviceOrientation, fekvő helyzetben a dőlésszög. Csatlakozáskor kalibrálás („tartsd egyenesen”) ad nullpontot, ±35° jelenti a teljes kormányzást, kb. 3° holtjátékkal és enyhe simítással (low-pass szűrő), hogy ne remegjen.
- **Gesztusok:** DeviceMotion gyorsulás, gravitáció nélkül. Egy gesztus akkor számít, ha egy tengelyen kb. 150 ms-on belül küszöbérték feletti csúcs érkezik. Utána 400 ms szünet jön, hogy egy mozdulat ne süssön el kétszer. A küszöbök állíthatók.
- **Kormányzás vs. gesztus:** amikor gesztus indul, a kormányérték 200 ms-ra befagy, hogy egy rántás ne rántsa félre a kartot.
- **Engedélyek:** iPhone-on a szenzorhoz egy gombnyomásra kért engedély kell (`DeviceOrientationEvent.requestPermission`), és HTTPS (ezt a GitHub Pages adja). Ez a csatlakozási képernyő „Mehetsz!” gombjára kerül.

Javasolt fájlstruktúra:

```
kart-racer/
  index.html              // host (TV): lobby, QR, játék
  play/index.html         // kontroller (telefon)
  src/
    shared/protocol.js    // üzenettípusok, kódolás, verzió
    shared/config.js      // minden hangolható paraméter
    host/main.js          // játékciklus, lobby, versenyfolyamat
    host/net.js           // PeerJS host, játékos-slotok
    host/physics.js       // arcade fizika, drift, ütközés
    host/track.js         // spline → pályamesh, checkpointok, haladás
    host/kart.js          // kart entitás (ember, AI)
    host/ai.js
    host/items.js
    host/characters.js    // Turbó Brigád modellek primitívekből
    host/render.js        // jelenet, osztott képernyő, kamerák
    host/hud.js
    host/audio.js
    controller/main.js    // UI, gombok, csatlakozás
    controller/sensors.js // döntés, gesztusfelismerés, kalibrálás
    controller/net.js
  assets/tracks/track01.json
  assets/models/  assets/sfx/  assets/music/
```

## Autófizika

Arcade fizika, nem szimuláció: a cél az, hogy jól lehessen irányítani, nem a valósághűség. Minden paraméter egy config objektumban legyen, hogy játék közben is lehessen hangolni (debug panel, `?debug=1`).

- **Modell:** pozíció a pálya síkján, irány és sebességvektor; a magasság és a dőlés a pályára küldött raycastból jön (ugratókhoz rövid levegőben töltött idő). Kanyarban az oldalirányú sebesség tapadással csillapodik. Kevés tapadás = csúszás, sok tapadás = sínen fut az autó.
- **Gyorsulás:** gyorsan éri el a végsebesség 80%-át, utána lassabban tornázza fel magát a maximumra.
- **Kormányzás:** nagy sebességnél kisebb a fordulókör, de soha ne legyen nulla. Állva nem fordul az autó.
- **Drift:** nyomva tartott drift gombbal (vagy felfelé rántással) a kart kisebb ugrást tesz, és a kormány iránya felé beáll. Drift közben a kormány csak szűkíti vagy tágítja az ívet, nem vált irányt. A drift ideje tölti a boostot: kb. 0,7 mp kék, kb. 1,5 mp narancs.
- **Boost:** ideiglenesen megemelt végsebesség és gyorsulás, vizuális effekttel (lángnyelv, FOV/kamera-húzás).
- **Felületek:** aszfalt 1,0×, fű/homok 0,45× végsebesség-szorzó, boostmező 1,6× rövid ideig. A felülettípust a pályagörbétől mért távolság adja (útszél után padka, majd fű).
- **Ütközés:** a falak visszalöknek és lassítanak (nem állítják meg teljesen az autót). Kart–kart ütközésnél kör alakú hitboxok, a könnyebb kart jobban lepattan.

Kezdő paraméterek, hangolásra (1 egység = 1 méter; az aktuális értékek a `src/shared/config.js`-ben):

| Paraméter | Érték | Megjegyzés |
| --- | --- | --- |
| maxSpeed | 28 m/s (~100 km/h) | alap végsebesség |
| accel | 16 m/s² | a végsebesség 80%-áig teljes erővel |
| brake | 34 m/s² | |
| turnRate | 2,3 rad/s | végsebességen 42%-kal kevesebb |
| grip | 8,0 | oldalirányú csillapítás |
| driftGrip | 2,5 | drift közben (M2) |
| boostMult | 1,35× | maxSpeed szorzó (M2) |
| boostTime | 0,6 / 1,2 mp | kék / narancs (M2) |
| offroadMult | 0,45× | fű |

## Pálya

A pálya kódból generálódik: a JSON-ban kontrollpontok vannak, ezekből egy zárt Catmull–Rom görbe születik, abból pedig az út, a padka, a falak és a fű. Ehhez nem kell 3D-modellező program, így a Claude Code egyedül is fel tudja építeni, és egy új pálya csak egy új JSON.

- **Kontrollpont:** pozíció (x, y, z: emelkedők), útszélesség, döntés (bedöntött kanyar) és felületi címkék (boostmező, ugrató).
- **Haladás és helyezés:** a görbe mentén megtett távolság plusz a körök száma. A checkpointok 30 méterenként automatikusan kerülnek a görbére, ez megakadályozza a levágást.
- **AI-vonal:** maga a görbe, a kanyarok belső íve felé eltolva, a sebességkorlát a görbületből számolódik.
- **Dekoráció:** instanced mesh (pálmák, sziklák, közönség, zászlók) a pálya mellé szórva, fix seeddel, hogy mindig ugyanolyan legyen.
- **Később:** Blenderben készített, glTF-be exportált pálya is betölthető ugyanezzel a felülettel.

JSON-váz:

```json
{
  "name": "Napfény-öböl",
  "laps": 3,
  "theme": "beach",
  "points": [
    { "x": 0, "y": 0, "z": 0, "width": 14 },
    { "x": 120, "y": 0, "z": 10, "width": 14, "bank": 0.15 },
    { "x": 160, "y": 4, "z": 90, "width": 12, "tags": ["jump"] }
  ],
  "itemRows": [0.18, 0.62],
  "boostPads": [0.40]
}
```

Az `itemRows` és a `boostPads` a kör arányában adja meg a helyet (0–1).

**Első pálya: „Napfény-öböl”.** Tengerparti kör, kb. 50 mp-es köridővel. Van rajta hosszú célegyenes, két tág bedöntött kanyar driftelésre, egy szoros hajtű, egy ugrató a móló felett, egy S-kanyar homokos levágással és egy boostmező.

## A Turbó Brigád és az AI ellenfelek

Nyolc saját karakter, mindegyik saját színnel, karttípussal és személyiséggel. A súlyosztályok egyformán vannak elosztva. A statok az alapparaméterek szorzói (sebesség / gyorsulás / tapadás), a különbségek kicsik, de érezhetők.

| Karakter | Ki ő | Kart és szín | Osztály | Seb. / Gyors. / Tap. |
| --- | --- | --- | --- | --- |
| Rézi mama | nyugdíjas rallylégende, kötött sapka, pilótaszemüveg; minden előzésnél megtapsolja magát | mézsárga, kerek, kétajtós retró kisautó | közepes | 1,00 / 1,00 / 1,02 |
| Bundás | kuvasz ételfutár, aki még sosem késett el egy rendelésről | hófehér robogós kart, hűtődoboz hátul | könnyű | 0,96 / 1,10 / 1,05 |
| Neon | axolotl DJ, LED-es fejhallgatóval; a kartja a zene ütemére villog | pink–lila neonkart, hangfalakkal | könnyű | 0,97 / 1,08 / 1,04 |
| Hekk | kapucnis hacker mosómedve, laptop a motorháztetőn | mátrixzöld, szögletes, lapos kart | könnyű | 0,96 / 1,09 / 1,06 |
| Csavar | robotmacska szerelő, villám alakú farok, csavarkulcs a füle mögött | acélkék, összecsavarozott hot rod | közepes | 1,01 / 0,99 / 1,00 |
| Paprika | forró fejű csilipaprika-szellem, lángoló frizurával | tűzpiros, lángmintás sportkart | közepes | 1,02 / 1,00 / 0,97 |
| Mamut Marcsi | barátságos gyapjas mamut építőmunkás, sisákkal | narancssárga dömperkart | nehéz | 1,05 / 0,90 / 0,94 |
| Báró Füst | cilinderes, monoklizó rozmár iparbáró, a csapat örök riválisa | fekete–arany, gőzhajtású mozdonykart | nehéz | 1,06 / 0,88 / 0,95 |

**Modellek:** az MVP-ben a Claude Code a karaktereket Three.js-primitívekből rakja össze (chibi arányok: nagy fej, kis test, egyedi kiegészítők). Egy közös kart-alapra karakterenként más karosszéria és szín kerül. Animációk: kormányzáskor bedőlés, driftnél szikrák, találatnál pörgés, győzelmi gesztus. A végleges modellek glTF-ben jönnek később (Blender vagy AI-os 3D-generálás, saját stílusban).

**AI-viselkedés:**

- Az AI-sofőrök mindig kitöltik a mezőnyt 8 versenyzőre, és a nem választott karaktereket kapják.
- A versenyvonalat egy előrébb lévő célpont követésével tartják, a görbületből számolt sebességkorláttal, egyéni oldaleltolással és zajjal.
- Tárgyat is használnak: előre lőnek, ha van célpont előttük egy szűk kúpon belül, csapdát tesznek hátra, ha közel van valaki mögöttük, a boostot pedig egyenesben használják.
- Enyhe rubber banding: legfeljebb +5% végsebesség hátul, −3% elöl. Kikapcsolható.
- Nehézségi szintek: könnyű, normál, nehéz (a zaj, a reakcióidő és a sebességszorzó változik).

## Tárgyak

Az MVP-ben három saját tárgy van: egy támadó, egy csapda és egy gyorsító. Egyszerre egy tárgy lehet a játékosnál, és mindegyik a telefonnal is elhasználható gesztussal (előre lökés vagy hátra rántás).

| Tárgy | Használat | Hatás | Találat után |
| --- | --- | --- | --- |
| Pattogó bomba | előre lökés; egyenesen repül, a falról kétszer visszapattan | a talált kart megpördül | 1,2 mp irányíthatatlanság, utána lassú gyorsulás |
| Olajfolt | hátra rántás; a kart mögé kerül, előre lökve kis ívben előre repül | aki belehajt, megcsúszik | 0,9 mp pörgés |
| Nitrokanna | bármelyik gesztus vagy gomb, azonnal hat | 1,5 mp boost, ami a terep lassítását is felülírja | – |

**Tárgydobozok:** sorokban állnak a pályán. Felvétel után eltűnnek, és 3 mp múlva újra megjelennek. A tárgy-rulett 1 mp-ig pörög a TV-n és a telefonon is.

**Kiosztás helyezés szerint** (a hátul lévők jobb tárgyat kapnak):

| Helyezés | Bomba | Olajfolt | Nitrokanna |
| --- | --- | --- | --- |
| 1–2. | 20% | 70% | 10% |
| 3–4. | 40% | 35% | 25% |
| 5–6. | 45% | 15% | 40% |
| 7–8. | 40% | 5% | 55% |

A tárgyak egy közös `Item` interfészt valósítanak meg (`use`, `update`, `onHit`, `render`), így egy új tárgy hozzáadása egy fájl és egy sor a táblában.

## HUD, menük, hang, vizuális stílus

Színes, napfényes, low-poly toon világ, egész este nézhető színekkel. A TV-n csak az látszik, ami a versenyhez kell, minden személyes infó a telefonra kerül.

- **TV, minden képernyőrészben:** helyezés, kör (1/3), tárgyablak és a drift töltöttsége szikrák formájában. Középen egy közös minitérkép, színes pöttyökkel.
- **Telefon:** saját szín és karakter, helyezés, tárgy, rezgés. A menüben sofőrválasztás, a házigazdánál pálya- és módválasztás is.
- **Lobby a TV-n:** nagy QR-kód, szobakód, a csatlakozott játékosok karakterei forognak a képernyőn, és jelölve van, ki áll készen.
- **Beállítások:** irányítási mód (Mozgás, Vegyes, Érintés), érzékenység, gesztusküszöb, automata gáz, hangerő, nehézség, rubber banding.
- **Hang a TV-n:** motorhang sebességfüggő hangmagassággal, csikorgás, boost, találat, visszaszámlálás. Zenének saját vagy CC0 licencű loop.
- **Visszajelzés:** kamerarázás, lángnyelv, por, sebességcsíkok, telefonrezgés. Ezek adják a játékérzés felét.
- **Assetek:** csak saját, AI-val saját stílusban generált vagy CC0. Más játékból kivágott modell vagy hang nem kerülhet bele.

## MVP scope és mérföldkövek

Hét egymásra épülő mérföldkő. Mindegyik végén van egy játszható verzió GitHub Pages-en. A telefonos irányítás már a harmadik lépésben jön, mert ez a legkockázatosabb rész, és minél előbb ki kell derülnie, hogy jól működik-e.

1. **M1 – Vezetés 3D-ben.** Spline-ból generált pálya, egy kart, követő kamera, billentyűzetes irányítás a hoston, falak és terep.
   - Elfogadás: 60 fps laptopon, a kart nem akad be a falba, és a fű érezhetően lassít.
2. **M2 – Jó érzés vezetni.** Drift két boostszinttel, boostmező, ugrató, effektek, debug panel a paraméterekhez.
   - Elfogadás: egy kör driftekkel láthatóan gyorsabb, mint anélkül.
3. **M3 – Telefon mint mozgásvezérlő.** Lobby QR-kóddal és szobakóddal, PeerJS-kapcsolat, döntéses kormányzás kalibrálással, gesztusok (ugrás, előre lökés, hátra rántás), gombos tartalék, újracsatlakozás, Wake Lock.
   - Elfogadás: iPhone-on és Androidon is működik, otthoni wifin nem érezni késleltetést, és 20 egymás utáni gesztusból legalább 18-at helyesen ismer fel, téves indítás nélkül.
4. **M4 – Verseny és osztott képernyő.** 1–4 játékos, checkpointok, körök, visszaszámlálás, rajtboost, eredmények a TV-n és a telefonokon, visszavágó.
   - Elfogadás: 4 telefonnal egy teljes futam végigmegy, 45 fps felett.
5. **M5 – Turbó Brigád és AI.** A 8 karakter primitívekből, karakterválasztás a telefonon, az AI 8 versenyzőre tölti fel a mezőnyt, nehézségi szintek.
   - Elfogadás: normál szinten egy átlagos játékos az 1–2. próbálkozásból nem nyer, a 4–5.-re igen.
6. **M6 – Tárgyak.** Tárgydobozok, a 3 tárgy gesztussal és gombbal, kiosztási tábla, AI-tárgyhasználat, rezgés találatkor.
   - Elfogadás: mindhárom tárgy működik játékosnál és AI-nál is.
7. **M7 – Csiszolás és TV-teszt.** Menük, hangok, zene, lobby-animáció, teszt a TV/projektor saját böngészőjén (Hisense VIDAA) és laptop + HDMI útvonalon.
   - Elfogadás: egy baráti este elejétől a végéig lemegy segítség nélkül.

**Nincs benne az MVP-ben:** internetes játék különböző háztartások között, kupa, kartfejlesztés, végleges glTF-modellek. Ezek a v2-be kerülnek.

**Elkészült az MVP fölött:** két további pálya (Fenyves-hágó, Kaktusz-kanyon), pálya- és módválasztás, időfutam pályarekordokkal, saját chiptune zene.

## Munkamódszer Claude Code-dal

- Mindig csak egy mérföldkövet adj ki egyszerre, soha ne az egész játékot.
- Mérföldkövenként: terv → implementáció → kipróbálás → visszajelzés („a kormány túl érzékeny”, „a lökés néha nem sül el”) → commit és push.
- A host a `/`, a kontroller a `/play/` címen lesz elérhető GitHub Pages-en.
- **Telefonos teszt:** a szenzorokhoz HTTPS kell, ezért a telefont a GitHub Pages-es címen próbáld ki. Ha lokálisan dolgozol, használj HTTPS-alagutat.
- Az M2 hangolásához és az M3 gesztusfelismeréséhez érdemes erősebb modellt választani.

**Kezdő prompt az M1-hez:**

```
Olvasd el a docs/GDD.md-t és a CLAUDE.md-t. Implementáld az M1 mérföldkövet:
Three.js jelenet, a pálya a track01.json kontrollpontjaiból Catmull–Rom görbével
generálva (út, padka, falak, fű), egy kart egyszerű primitív modellel,
követő kamera, billentyűzetes irányítás, arcade fizika raycastos talajkövetéssel.
Kövesd a GDD fájlstruktúráját, a paraméterek a config.js-be kerüljenek.
Először írd le röviden a tervet, csak utána implementálj. A végén írd le,
hogyan próbáljam ki, és mit ellenőrizzek az elfogadási kritérium alapján.
```

## Nyitott döntések és v2 ötletek

- [ ] Min fusson a host: laptop HDMI-n, vagy közvetlenül a Hisense projektor böngészője (az M7-ben derül ki)
- [ ] Elég-e a nyilvános PeerJS-szerver, vagy kell saját relay
- [ ] Végleges játéknév; maradnak-e a Turbó Brigád nevei és figurái
- [ ] Ki készíti a végleges 3D-modelleket (Blender, AI-generálás vagy megbízott grafikus)

**V2 ötletek:** online játék távoli barátokkal, 4 pályás kupa pontozással, csatamód arénában, szellemautó időfutáshoz, további tárgyak (pajzs, villám, hármas bomba), karakterenkénti egyedi dudálás és győzelmi tánc, pályaszerkesztő telefonról.
