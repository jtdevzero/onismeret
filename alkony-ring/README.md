# Alkony-ring

Böngészős 3D kartjáték egy 640 méteres, alkonyati versenypályán. Két mód: **Időfutam** mentett legjobb körrel és
szellemgokarttal, valamint **Gyors verseny** 3 körrel, 3 gépi ellenféllel, tárgydobozokkal. Billentyűzettel,
szabványos kontrollerrel és érintőgombokkal is játszható. Nincs telepítés, nincs build, internet sem kell hozzá.

A játék a KartLab-prototípus (2D-s álperspektíva, kör alakú tesztpálya) folytatása: a neve, az alkonyati
színvilága, a 640 m-es hossz és a kezelés onnan jön, a fizika, a pálya- és versenylogika pedig a repó
`kart-racer/` játékának tesztelt szimulációs magjából. A `kart-racer/` mappa érintetlen.

## Indítás

    cd alkony-ring
    python3 -m http.server 3000 --bind 127.0.0.1

Utána: http://localhost:3000/ (Windows alatt `py -3 -m http.server …`). Belépési pont: `index.html` → `src/game/main.js`.

## Irányítás

| Művelet | Billentyűzet | Kontroller |
|---|---|---|
| Gáz / fék (állva tolatás) | ↑ / ↓ vagy W / S | RT vagy A / LT vagy B |
| Kormány | ← → vagy A / D | bal kar vagy D-pad |
| Drift (kanyarban tartsd, töltés után engedd el) | szóköz vagy Shift | RB |
| Tárgy használata | E vagy X | X vagy LB |
| Visszahelyezés az utolsó kapuhoz | R | Y |
| Szünet | Esc vagy P | Start |
| Azonnali újrakezdés | T | Back / Select |
| Menü | nyilak, Enter, Esc | D-pad / bal kar, A, B |

A drift menete: belépés (kis ugrás) → tartás → a turbósáv feltöltődik (kék, majd arany szint) → elengedés → rövid
turbó kipufogópukkanással. Töltés nélkül az elengedés nem ad turbót. A visszaszámlálás „2”-je és „1”-e között
nyomott gáz rajtturbót ad, a korábbi lefullaszt.

A Beállításokban külön állítható a fő, a motor-, az effekt- és a zenehangerő; kikapcsolható a kamerarázás, az erős
villanás és a mozgásos effekt (táguló látószög); választható könnyű grafikai mód; állítható a kontroller holtzónája.

## Több játékos és telefonok

Főmenü → **Játékosok és telefonok**. Legfeljebb 8 ember versenyezhet egy gépen.

- **2–4 játékos:** osztott képernyő (2: fent/lent, 3–4: negyedek), a mezőnyt gépi ellenfelek egészítik ki négy főre.
- **5–8 játékos:** egy közös, felülről néző kamera, amely annyira távolodik, hogy mindenki képben maradjon; a kartok
  fölött névcímke, a bal szélen állástábla. Gépi ellenfél ilyenkor nincs. Aki nagyon lemarad, kicsinek látszik –
  a saját helyezését, körét és tárgyát a telefonja is kiírja.

- **Billentyűzet**: az 1. játékos (a váróban kikapcsolható, ha csak telefonok/kontrollerek játszanak).
- **Kontroller**: a váróban az Ⓧ gombbal száll be vagy ki külön játékosként. Amelyik nem szállt be, az az 1. játékost vezérli.
- **Telefon**: a „Telefonok fogadása” gomb szobakódot és QR-kódot ad. A telefon a `play/` oldalt nyitja meg, beírja a nevét,
  és kontrollerré válik: döntéssel (vagy érintőcsúszkával) kormányoz, GÁZ / FÉK / DRIFT / TÁRGY gombok, visszahelyezés, szünet.
  Menüben a telefon távirányító (▲▼◀▶, OK, Vissza), így a futam a kanapéról is indítható.
- A telefon csak bemenetet küld; a szabályokról a gép dönt. Minden beérkező értéket ellenőrzünk és tartományra vágunk.
- Ha egy telefon vagy beszállt kontroller verseny közben leválik, a futam szünetel, és a képernyő megmondja, kié vált le.
  A visszatérő telefon ugyanazt a kartot kapja vissza.

Amit tudni kell a telefonos kapcsolatról:

- A kapcsolat WebRTC (PeerJS, a `vendor/` mappából); a párosításhoz a nyilvános `0.peerjs.com` közvetítő kell, tehát
  **internet szükséges** a gépen és a telefonon is. A PeerJS csak a telefonok bekapcsolásakor töltődik be.
- A döntéses kormányzáshoz a böngészők **HTTPS**-t kérnek (iPhone-on külön engedélyt is). HTTP-n vagy engedély nélkül
  az érintőcsúszka marad.
- A `localhost` cím a telefonról nem érhető el: telefonos próbához a játéknak a hálózaton elérhető HTTPS-címen kell futnia.
- `?net=local` a címben: internet nélküli tesztmód, a „telefon” ugyanannak a böngészőnek egy másik lapja.

## Saját skinek (helyi fájlból)

Főmenü → **Saját skinek** → „Skin betöltése fájlból (.glb)”. A betöltött modell a kartban ülő figura helyére kerül;
a méretét a játék igazítja, a „Forgatás” sorral 90 fokonként elfordítható, ha rossz irányba néz.

- **Helyi skincsomag megnyitása (.zip):** a böngésző helyben olvassa be a ZIP tartalomjegyzékét, a benne lévő .glb
  modellek név szerint választhatók, és csak a kiválasztott csomagolódik ki és töltődik be. A csomag más fájljai
  (más formátumú modellek, képek, szöveg) kimaradnak; titkosított és 4 GB-nál nagyobb (ZIP64) csomagot nem olvas.
- A fájlok **a böngészőben maradnak** (IndexedDB, eszközönként és böngészőnként külön). A játék sehová nem tölti fel őket,
  és a repóba sem kerülnek. Törlés: „A kiválasztott skin törlése”, vagy a böngésző webhelyadatainak törlése.
- Csak **.glb** (bináris glTF) tölthető be, fájlonként legfeljebb 25 MB, összesen 40 darab. Más formátumot (FBX, OBJ, DAE)
  előbb GLB-be kell alakítani, például Blenderrel, beágyazott textúrákkal – a külső textúrafájlra hivatkozó modell
  szürkén jelenik meg, és a játék ezt jelzi.
- Nagyon részletes modellnél (60 ezer háromszög fölött) a játék figyelmeztet, mert lassíthat.
- Az első játékos a kiválasztott skint kapja; „A többi játékos is skint kap” bekapcsolásával a többiek sorban a többi
  betöltött skint. A statok és a kart az alapkarakteré maradnak.
- **Csak olyan modellt tölts be, amelynek a használatához jogod van.** A repóba és a nyilvános oldalra kizárólag saját vagy
  CC0 asset kerülhet; a helyben betöltött fájlokért az felel, aki betölti.

## Szabályok

- A kör csak akkor számít, ha a 8 ellenőrzőpontot sorrendben érintetted. Visszafelé áthaladás és pályavágás nem ad kört.
- A visszahelyezés az utolsó érintett kapuhoz tesz, álló helyzetből. A kör ettől még kör, de rekord és szellem nem lesz belőle.
- A helyezés: kör + a pályán mért előrehaladás. A gépi ellenfelek kanyar előtt fékeznek, előznek, néha hibáznak,
  elakadásból tolatással szabadulnak ki. Gumiszalag nincs; a könnyebb fokozat rosszabb ív és hosszabb reakcióidő.
- A rekord, a szellem és a beállítások a böngészőben tárolódnak (`alkony.v1.*`); sérült mentésnél alapértékek jönnek.

## Tesztek

    node --test tests/*.test.mjs      # szabályok, fizika, mentés (Node 20+)
    node tests/browser.cjs            # böngészős végigjátszás (Playwright + Chromium); SHOT_DIR=<mappa> képekhez

A böngészőteszt gamepadje **emulált** (felülírt `navigator.getGamepads`); fizikai kontrollerrel nem volt próba.

Saját skinek: `node tests/skins.browser.cjs`. Több játékos és telefon: `node tests/phone.browser.cjs` (gép + „telefon” lap helyi átvitellel, emulált kontroller).

## Mért állapot (2026-12-05)

Mérési környezet: felhős Linux-konténer, 4 magos Xeon 2,1 GHz, **videókártya nélkül** (fej nélküli Chromium,
szoftveres GL). A képkockaidők ezért nem a valós gépekre jellemzők; a rajzolási hívások és a háromszögszám igen.

- Köridők: tesztpilóta drift nélkül kb. 28,6–30 s; gépi ellenfél legjobb köre könnyű 28,6 s, közepes 24,5 s, nehéz 23,3 s.
- Verseny közben 4 karttal: könnyű módban kb. 117 rajzolási hívás és 118 ezer háromszög, normál módban kb. 165–175 hívás és 135 ezer háromszög.
- Szoftveres rendereléssel, a javítás után: 640×360-on könnyű 20,6 fps (átlag 48,6 ms, 95. percentilis 66,7 ms), normál 15,4 fps;
  1280×720-on mindkét mód 8,5 fps (átlag 117 ms; 95. percentilis könnyű 133 ms, normál 183 ms). Az automatikus felbontás itt 0,6-ra állt be.
- A szimuláció fix 60 Hz-es, ezért a köridők és a szabályok lassú megjelenítésnél is ugyanazok (teszt ellenőrzi 30, 60, 144 fps-re és akadozó képkockákra).
- A mérés alapján javítva: a könnyű mód rögzített felbontása lassabb volt, mint a normál mód alkalmazkodó felbontása
  (1280×720-on 5,0 fps a 8,9-cel szemben) – most a könnyű mód is alkalmazkodik. A zászlók példányosítva vannak (116 → 2 hívás).

## Assetek és licencek

- Kartok: Kenney Car Kit (CC0) – `assets/models/kenney/License.txt`
- Sofőrök: Quaternius Ultimate Monsters (CC0) – `assets/models/quaternius/License.txt`
- Three.js 0.187.0 (MIT) – `vendor/three/LICENSE`
- Hangok és zene: kódból generálva (Web Audio), hangfájl nincs.
- Nintendo-modell, -karakter, -pálya, -hang vagy -név nincs a játékban, és nem is kerülhet bele.

## Változásnapló

- **2026-12-05** – Első játszható változat: Alkony-ring pálya (Célegyenes, Nagy Ív, Sikán, Napnyugta-kanyar, Alkony-kapu),
  időfutam szellemmel, gyors verseny, tárgyak (szikragömb, olajfolt, turbó, pajzs), menük, beállítások, mentés.
  Javított örökölt hibák: tolatás után a gáz nem fogott; a drift íve túl szűk volt a hosszú kanyarhoz.
- **2026-12-05 (2.)** – Több játékos: osztott képernyő legfeljebb 4 embernek, külön kontrollerek, telefon mint kontroller
  (QR-kódos csatlakozás, döntés vagy csúszka, távirányító a menükhöz), játékosonkénti visszahelyezés, leválás kezelése.
- **2026-12-05 (3.)** – 8 játékosig bővítve: 4 fő fölött közös kamera névcímkékkel és állástáblával; a levált telefon
  kikerül a játékoslistából.
- **2026-12-06** – Saját skinek helyi GLB-fájlból (a böngészőben tárolva, feltöltés nélkül), forgatással és törléssel.
- **2026-12-06 (2.)** – Helyi skincsomag (ZIP) megnyitása saját, függőség nélküli ZIP-olvasóval; teszt kódból előállított modellel.

## Checkpoint (ha megszakadna a munka)

- Játszható: mindkét mód, menük, beállítások, mentés, több játékos (billentyűzet, kontrollerek, telefonok): 4-ig osztott képernyő, 8-ig közös kamera.
  Minden módosítás a `claude/optimistic-franklin-svqfq8` ágon van.
- Folytatás: `cd alkony-ring && node --test tests/*.test.mjs && node tests/browser.cjs && node tests/phone.browser.cjs`,
  majd a „Következő lépések”.

## Következő lépések (fontossági sorrendben)

1. Próba valódi eszközökön, HTTPS-címről: telefon a nyilvános közvetítőn át (csatlakozás, késleltetés, döntéses kormányzás
   iPhone-on és Androidon), 2–4 fizikai kontroller, TV-böngésző. Ez a homokozóban nem volt kipróbálható.
2. Osztott képernyő teljesítménye gyenge gépen (4 nézet = négyszeres rajzolás): nézetenkénti egyszerűsítés, minitérkép
   a képrészekbe, a hangolás (drift íve, ellenfelek tempója) emberi játék alapján.
3. Vezetési élmény: sebességcsíkok, gazdagabb motorhang, saját zene; utána második pálya és bajnokság.
