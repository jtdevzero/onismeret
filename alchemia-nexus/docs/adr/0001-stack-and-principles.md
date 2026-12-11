# ADR-0001: Stack és alapelvek

Állapot: elfogadva (2026-12-11)

- **Kliens:** TypeScript PWA (React + Vite), Three.js a 3D módhoz, titkosított IndexedDB offline tároláshoz.
- **Backend:** Python FastAPI + SQLite (opcionális; az app nélküle is működik – local-first).
- **Csomagolás később:** Tauri (desktop), Capacitor (mobil).
- **Közös mag:** `@alchemia/core` – domain-modell, validáció, Interaction Shield motor; UI-tól független, tesztelt.
- **Tudás = adat, nem kód:** szabályok verziózott JSON-ban, kötelező forrással és review-állapottal.
- **Biztonsági elv:** nincs találat ≠ biztonságos; `unreviewed` szabály mindig jelölt; "reviewed" csak reviewer+dátum megadásával.
- **Nincs kitalált orvosi adat:** a seed adat `unreviewed`, a források `verified:false` – emberi/szakmai ellenőrzés kell éles használat előtt.
