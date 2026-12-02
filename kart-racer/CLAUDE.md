# Kart Racer
- Specifikáció: docs/GDD.md. Ettől csak kérdés után térj el.
- Three.js import mapen keresztül, vanilla JS ES modulok, build lépés nélkül.
- Host: index.html (TV). Kontroller: play/index.html (telefon). Közös kód: src/shared/.
- A host dönt mindenről; a telefon csak bemenetet küld (protocol.js).
- Minden hangolható paraméter (fizika, szenzorküszöbök) a src/shared/config.js-ben legyen.
- Fix 60 Hz-es szimuláció, a renderelés ettől külön fusson.
- Mindig csak egy mérföldkövet implementálj; a végén legyen futtatható állapot és egy rövid changelog a README-ben.
- Csak saját vagy CC0 assetet használj; semmilyen Nintendo-név, -karakter vagy -elem nem lehet benne.
