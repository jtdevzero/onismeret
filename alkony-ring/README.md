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

## Checkpoint (ha megszakadna a munka)

- Játszható: mindkét mód, menük, beállítások, mentés. Minden módosítás a `claude/optimistic-franklin-svqfq8` ágon van.
- Folytatás: `cd alkony-ring && node --test tests/*.test.mjs && node tests/browser.cjs`, majd a „Következő lépések”.

## Következő lépések (fontossági sorrendben)

1. Próba valódi eszközökön: fizikai kontroller (rezgés, kiosztás), telefon és a TV/projektor böngészője; a hangolás
   (drift íve, tapadás, ellenfelek tempója) emberi játék alapján.
2. Vezetési élmény finomítása: sebességcsíkok, gazdagabb motorhang, egyedi alkonyati zene, szellem elleni időkülönbség kapunként.
3. Könnyebb kartmodellek könnyű módban (kb. 18 ezer háromszög kartonként), majd második pálya és bajnokság.
