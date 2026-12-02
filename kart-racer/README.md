# Kart Racer

Kanapés 3D kart racer Three.js-ben: a játék a TV-n fut, a telefonok a mozgásvezérlők.
Specifikáció: [docs/GDD.md](docs/GDD.md) · Szabályok ügynököknek: [CLAUDE.md](CLAUDE.md)

- Host (TV): https://jtdevzero.github.io/onismeret/kart-racer/
- Kontroller (telefon, az M3-tól): https://jtdevzero.github.io/onismeret/kart-racer/play/

## Futtatás helyben

A repó gyökeréből: `python3 -m http.server 8000`, majd http://localhost:8000/kart-racer/.
Build lépés nincs; a Three.js az import mapen keresztül CDN-ről jön.

## Tesztek

- Pálya és fizika (Node): `node --test kart-racer/tests/*.test.mjs`
- Böngészős füstteszt (Playwright, a repó gyökeréből): `node kart-racer/tests/browser.cjs`
  Opcionális: `THREE_DIR` helyi Three.js-hez, `CHROME` rendszer-Chrome-hoz, `SHOT_DIR` képernyőképekhez.

## Változásnapló

### M1 – Vezetés 3D-ben (2026-12-02)
- A pálya a `assets/tracks/track01.json` kontrollpontjaiból generálódik centripetális Catmull–Rom görbével: út szaggatott felezővonallal, piros-fehér padka, füves sáv, kék-fehér fal arany tetőléccel, rajtvonal, homokos part, tenger, pálmák és sziklák.
- Első pálya: Napfény-öböl, kb. 1020 m, enyhe emelkedőkkel, bedöntött kanyarokkal és egy szoros hajtűvel.
- Arcade fizika (`src/host/physics.js`): gyors gyorsulás a végsebesség 80%-áig, sebességfüggő kormányzás (állva nem fordul), tapadás, felületfüggő végsebesség (aszfalt 100%, padka 88%, fű 45%).
- Falak: kemény ütközésnél lassít, de a fal mentén csúszni lehet, és a kart a fal irányába fordul, így nem akad be.
- Talajkövetés: a kart magassága, lejtése és bedőlése a pályából jön.
- Fix 60 Hz-es szimuláció, a renderelés külön ütemben, interpolációval.
- Követő kamera, amely nem kerül a falon kívülre.
- Irányítás a hoston: billentyűzet (nyilak/WASD, R = vissza a pályára) és gamepad.
- Saját service worker a mappára, hogy a főoldal gyorsítótára ne adjon régi játékfájlt.
- A GDD fizikai táblázata a valós pályamérethez igazítva (1 egység = 1 méter).
