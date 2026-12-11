# Ismert korlátozások (0.1.0)

- **Tudományos tartalom nincs szakmailag jóváhagyva.** 3 entitás, `draft`. A források hivatkozásai nincsenek elérésre ellenőrizve (`accessed: null`), a licencmezők részben „ellenőrzendő”. A tardigrade adatlaphoz csak az NCBI Taxonomy van megadva; szakirodalmi forrás pótlandó.
- A méretskála referencia-objektumainak értékei **közelítők**, forrásuk még nincs rögzítve.
- Nincs backend, adatbázis, API, OpenAPI-kliens. A tartalom a buildbe csomagolt JSON.
- Nincs offline mód (Service Worker), PWA-telepítés, mobil/desktop csomag.
- A mentés `localStorage`-ban van (kvóta ~5 MB); nincs titkosítás. Az ellenőrzőösszeg sérülést jelez, **nem** védelem manipuláció ellen.
- Felolvasás a böngésző beépített TTS-ére épül; magyar hang nem minden eszközön van.
- Teacher Mode csak szintválasztó; a Teacher Studio nincs kész.
- A karakterek stilizált SVG-k, nem méretarányosak; a 14 animációs állapotból 7 van meg (idle, happy, curious, surprised, sleeping, dancing, talking).
- Teljesítmény (LCP/INP/CLS), WCAG 2.2 AA és eszközkompatibilitás **nincs mérve/auditálva**; a billentyűzet- és fókuszkezelés, kontraszt és célméret tervezési szándék, nem igazolt megfelelőség.
- A jogi megfelelőség (GDPR, gyermekvédelem) nincs vizsgálva.
- Kamera, mikrofon, AR, digitális mikroszkóp, multiplayer, licenc, CMS, opcionális AI: nincs implementálva.
