# QA (futásonként bővül)

| Kapu | Eredmény |
|---|---|
| Egységteszt (`node --test tests/*.test.mjs`) | 64 / 64 |
| Böngészőteszt (`tests/browser.cjs`, axe, túlcsordulás 12 szélesség × 16 útvonal) | zöld a W1 tokenekkel és kártyákkal |
| Képernyőképek | `screenshots/before` (régi, sötét) és `screenshots/after` (390×844 és 1440×900): kezdőlap, receptek, receptoldal, AI, Bár |

**Korlátok:** böngészőemuláció ≠ fizikai iPhone; az éles oldal a sandboxból nem érhető el; Lighthouse/LCP nem mérhető itt; kép-generáló eszköz nincs (lásd TRACKER.json „blocked”).
