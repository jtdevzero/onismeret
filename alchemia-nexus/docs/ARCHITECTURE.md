# Architektúra (Phase 0 alap – tervezet és tény elkülönítve)

## Ami ma létezik (ellenőrizve tesztekkel)
- **Moduláris monorepo (npm workspaces):** `packages/core` (TS, UI-tól független domain + motorok), `packages/web` (React+Vite PWA).
- **Local-first:** minden felhasználói adat a böngészőben, profilonként külön AES-256-GCM tárolóban (PBKDF2-SHA256, 600k iteráció). Nincs backend, nincs hálózati küldés.
- **Tudás = verziózott adat** (`data/*.json`), kötelező forrással és review-állapottal; a motorok determinisztikusak, nem LLM-alapúak.
- **Feature flagek:** klinikailag nem átnézett funkciók alapból KI; kötelező biztonsági kontrollok (sürgősségi sáv, felelősségkizárás, forráscímkék) nem kapcsolhatók ki.

## Amit a prompt kér, de MÉG NINCS (backlogban)
FastAPI/PostgreSQL backend, szinkronizáció, Tauri/Capacitor csomagolás, AI gateway és privacy gateway, RAG, tudásgráf, 3D/AR, wearable-integráció, ingesztiós connectorok.

## Döntések
- ADR-0001: stack és alapelvek. ADR-0002: lásd `docs/adr/0002-resolved-contradictions.md`.
