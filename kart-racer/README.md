# Kart Racer

Kanapés 3D kart racer Three.js-ben: a játék a TV-n fut, a telefonok a mozgásvezérlők.
Specifikáció: [docs/GDD.md](docs/GDD.md) · Szabályok ügynököknek: [CLAUDE.md](CLAUDE.md)

- Host (TV): https://jtdevzero.github.io/onismeret/kart-racer/
- Garázs (a karakterek bemutatója): https://jtdevzero.github.io/onismeret/kart-racer/garage.html (egy karakter: `?char=neon`)
- Kontroller (telefon, az M3-tól): https://jtdevzero.github.io/onismeret/kart-racer/play/

## Így játszd

1. Nyisd meg a host oldalt a TV-n (vagy laptopon, HDMI-n a TV-re kötve). Megjelenik egy QR-kód és egy 4 betűs szobakód.
2. Mindenki beolvassa a QR-kódot a telefonjával (vagy megnyitja a `/play/` címet és beírja a kódot), majd megnyomja a **Mehetsz!** gombot. iPhone-on ekkor engedélyt kér a mozgásérzékelőhöz.
3. A telefonon karaktert választ. Az első csatlakozó a házigazda: ő választ pályát (Napfény-öböl, Fenyves-hágó, Kaktusz-kanyon) és módot (Verseny vagy Időfutam), állítja a nehézséget, az AI-t és a zenét, és ő indítja a versenyt.
4. Kalibrálás után a telefon kormány: döntéssel kormányzol, a jobb oldali gombokkal gázolsz, driftelsz és használod a tárgyat. Mozgás módban felrántással ugrasz és driftelsz, előre lökéssel előre, hátra rántással hátra dobod a tárgyat. A beállításokban Vegyes vagy Érintés módra is válthatsz.

Telefon nélkül: a host oldalon **K** = billentyűzetes játékos, T = pálya, M = mód, N = zene, Enter = indítás; vezetés nyilakkal, Szóköz = drift, E/Q = tárgy előre/hátra, R = vissza a pályára. Hangolópanel: `?debug=1`. Rögzített felbontás: `?quality=1` (különben a játék gyenge gépen magától csökkenti).

A telefon és a TV a PeerJS ingyenes nyilvános szerverén keresztül talál egymásra (WebRTC), utána közvetlenül az otthoni wifin kommunikálnak. Egy gépen, több lapon szerver nélkül is kipróbálható: `?net=local` a host és a kontroller címén is.

## Futtatás helyben

A repó gyökeréből: `python3 -m http.server 8000`, majd http://localhost:8000/kart-racer/.
Build lépés nincs; a Three.js, a QR-kód és a PeerJS CDN-ről jön. A telefonos mozgásérzékelőhöz HTTPS kell, ezért telefonon a GitHub Pages-es címen próbáld ki.

## Tesztek

- Pálya, fizika, drift, ugrató, szenzorok, verseny, AI, tárgyak (Node): `node --test kart-racer/tests/*.test.mjs`
- Végponttól végpontig (Playwright, a repó gyökeréből): `node kart-racer/tests/browser.cjs` – TV + két telefon egy böngészőben, `local` kapcsolattal.
  Opcionális: `NPM_DIR` a CDN-csomagok helyi kiszolgálásához, `CHROME` rendszer-Chrome-hoz, `SHOT_DIR` képernyőképekhez.

## Változásnapló

### Modern látvány és új karaktermodellek (2026-12-02)
- Fizikai alapú anyagok: lakkozott karosszéria, króm, gumi, bársonyos szövet és bőr; környezeti tükröződés, semleges tónusleképezés a telített színekért.
- Valódi, lágy árnyékok a nap felől, a játékosok körül képkockánként egyszer számolva; gyenge gépen automatikusan kikapcsolnak.
- Új kart: profilból kihúzott, lekerekített karosszéria, oldaldobozok, króm kipufogócsövek, áramvonalas hátsó szárny, küllős króm felnik, lekerekített gumik, rajtszám-korong.
- Új karakterek: sima formák, kifejező arcok (szemfehérje, írisz, pupilla, csillanás, szemhéj, szemöldök, mosoly), kesztyűs kezek a kormányon; minden karakter saját kiegészítőkkel.
- Szemcsés út- és fűtextúra; a körvonalas rajzfilmes stílus megszűnt.
- Garázs oldal a karakterek megtekintéséhez.

### Pályák, módok, zene, teljesítmény (2026-12-02)
- Két új pálya: **Fenyves-hágó** (hegyi út fenyőkkel, 12 m szintkülönbség, havas csúcsok) és **Kaktusz-kanyon** (sivatagi szerpentin két ugratóval, kaktuszokkal, asztalhegyekkel). Pályatémák: talaj, háttér, dekoráció, földszínű rézsű a magasan futó szakaszok alatt.
- Pálya- és módválasztás a házigazda telefonján (és T/M billentyűvel a TV-n); a lobby mutatja a pálya leírását és rekordját.
- **Időfutam** mód: AI, tárgyak és kart-ütközés nélkül, futó idővel; pályarekordok (legjobb kör és teljes idő) mentése a TV böngészőjében, „rekord!” jelzés célba éréskor.
- Saját, kódból generált chiptune zene (basszus, arpeggio, dallam, dob), ki-be kapcsolható.
- Teljesítmény: a kartok mozdulatlan részei anyagonként egy geometriába vonva (sokkal kevesebb rajzolási hívás), automatikus felbontás-csökkentés gyenge gépen.

### M2–M7 – Drift, telefonos mozgásvezérlés, verseny, Turbó Brigád, tárgyak, hangok (2026-12-02)
- **Látvány:** rajzfilmes arcade stílus: toon-árnyalás, fekete körvonalak, telített színek, színátmenetes ég felhőkkel, rajtkapu felirattal, zászlók, piros-sárga-kék falak.
- **M2:** drift két boostszinttel (kék és narancs szikra), boostmezők görgetett nyilakkal, ugrató levegőben töltött idővel és árnyékkal, láng és szélesebb látószög boostnál, rugózás leérkezéskor, kamerarázás, hangolópanel.
- **M3:** lobby a TV-n QR-kóddal és szobakóddal; telefonos kontroller: csatlakozás, karakterválasztás, házigazda-beállítások, kalibrálás, kormányzás döntéssel, gesztusok (felrántás, előre lökés, hátra rántás), gombos tartalék, Érintés mód csúszkával, rezgés, Wake Lock, újracsatlakozás ugyanarra a helyre.
- **M4:** rajtrács, 3-2-1 visszaszámlálás rajtboosttal és lefulladással, 3 kör, levágás elleni ellenőrzőpontok, élő helyezés, osztott képernyő 1–4 játékosnak, minitérkép, eredmények a TV-n és a telefonon, visszavágó.
- **M5:** a Turbó Brigád 8 saját karaktere primitívekből (egyedi fejek és kiegészítők), AI-ellenfelek görbület alapú sebességgel, drifttel, enyhe rubber bandinggel és három nehézséggel.
- **M6:** arany-zafír tárgykristályok, rulett, kiosztás helyezés szerint; pattogó bomba, olajfolt, nitrokanna; az AI is használja őket.
- **M7:** hangok a Web Audio API-val (motor, boost, találat, visszaszámlálás, felvétel, kör, cél).
- Ismert korlátok: zene még nincs; élő telefonos teszt (iPhone, Android) és a projektor böngészőjén futó teszt még hátravan; a kapcsolat a PeerJS nyilvános szerverén múlik.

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

### Neon világ és szörny-sofőrök
- Virtuális neonvilág: a három pálya új témát kapott (Neon Nexus – éjszakai neonváros, Kristályhágó – világító kristályok, Szintwave-sivatag – retró nap és neon kaktuszok). Rácsos padló, világító falcsík, hologram-reklámok, csillagos ég; az égbolt, köd és fények a pálya témájából jönnek.
- Tíz animált szörny-sofőr saját neon kartokban (Neon Nyx, Byte Béla, Kód-Nindzsa, Turbó Cápa, Glitch, Zorg kapitány, Bitmágus, Jeti Józsi, Turbó Tyúk, Ork Oszkár): ütéskor összerezzennek, célba érve táncolnak. Plusz öt űrkadét kész kartmodellel.
- Digitális tárgyak: Pixelbomba, Glitch-folt, Turbó-chip.
- Assetek (mind CC0): Kenney Car Kit (assets/models/kenney/), Quaternius Ultimate Monsters (assets/models/quaternius/). A licencfájlok a mappákban.

### Egyjátékos telefonon, új telefonos képernyők
- Egyjátékos mód TV nélkül: a kontroller nyitóképernyőjén „Nincs TV? Játssz egyedül ezen a telefonon”, vagy a játék címe `?solo=1`-gyel. A játék a telefonon fut, a kormány a telefon döntése (ha nincs mozgásérzékelő, nyílgombok), a gáz automatikus vagy gombos; FÉK, DRIFT, TÁRGY érintőgombok, Menü gomb.
- Új nyitó- és karakterválasztó képernyő a telefonon: renderelt portrék minden versenyzőről, kiemelt kártya statisztikákkal, ragadós „Kész vagyok” gomb.
- Az eredménytáblán Visszavágó és Menü gomb (egérrel vagy érintéssel is).
- Telefonon alacsonyabb felbontásplafon és kisebb HUD fekvő kijelzőn.
- A Quaternius-modellek bináris adata és textúrája külön fájlban van, így a szigorú CSP maradhatott (nincs data:/blob: kivétel).
- Új teszt: `node kart-racer/tests/solo.cjs`.
