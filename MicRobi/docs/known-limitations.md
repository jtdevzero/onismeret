# Ismert korlátozások (0.1.0)

- **Tudományos tartalom nincs szakmailag jóváhagyva** (személyes használatra ez a döntés). 25 entitás, `draft`; a szöveg általánosan ismert tényekre épül, de AI írta, forrással egyenként nem lett ellenőrizve. A méretek és számok (pl. 120 nap, 3 milliárd bázispár) tájékoztatók. A források hivatkozásai nincsenek elérésre ellenőrizve (`accessed: null`), a licencmezők részben „ellenőrzendő”. A tardigrade adatlaphoz csak az NCBI Taxonomy van megadva; szakirodalmi forrás pótlandó.
- A méretskála referencia-objektumainak értékei **közelítők**, forrásuk még nincs rögzítve.
- Nincs backend, adatbázis, API, OpenAPI-kliens. A tartalom a buildbe csomagolt JSON.
- Az offline mód csak az app-shellre és a buildbe csomagolt tartalomra terjed ki: nincs letölthető tartalomcsomag, letöltési menedzser, inkrementális frissítés. Az SW-t csak Chromiumban próbáltam; a telepíthetőséget (ikon: csak SVG) más böngészőkben/iOS-en nem. Nincs mobil/desktop csomag.
- A mentés `localStorage`-ban van (kvóta ~5 MB); nincs titkosítás. Az ellenőrzőösszeg sérülést jelez, **nem** védelem manipuláció ellen.
- Felolvasás a böngésző beépített TTS-ére épül; magyar hang nem minden eszközön van.
- Teacher Mode csak szintválasztó; a Teacher Studio nincs kész.
- A karakterek stilizált SVG-k, nem méretarányosak; a 14 animációs állapotból 7 van meg (idle, happy, curious, surprised, sleeping, dancing, talking).
- Teljesítmény (LCP/INP/CLS) és eszközkompatibilitás **nincs mérve**. Az automatikus axe-core ellenőrzés 0 találatot ad, de az automata eszközök a WCAG-problémáknak csak egy részét fogják meg: képernyőolvasós és kézi billentyűzetes audit nem történt, így WCAG 2.2 AA megfelelőséget nem állítok.
- A jogi megfelelőség (GDPR, gyermekvédelem) nincs vizsgálva.
- MicroScope: a preparátumok generáltak (nem valódi felvételek), a módok vizuális utánzatok egyszerűsített optikai modellel; nincs elektronmikroszkóp, konfokális mód, felvétel-összehasonlítás, annotáció. A képélesség-elmosás a böngésző canvas-szűrőjére épül (Safari-ban tartalék, gyengébb hatás), nem tesztelt minden böngészőben. A kép-letöltés a claude.ai-beágyazott példányban tiltott lehet.
- MicroLab: 5 a 15 tervezett szimulációból; a modellek szándékosan egyszerűek (lásd az oldalakon a „modell korlátai” részt). Genetikai szimuláció nem alkalmas egészségügyi vagy családi kockázat becslésére.
- Kamera, mikrofon, AR, digitális mikroszkóp, multiplayer, licenc, CMS, opcionális AI: nincs implementálva.
