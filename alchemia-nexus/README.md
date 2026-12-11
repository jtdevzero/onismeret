# Alchemia Nexus

Személyes egészség-ökoszisztéma – **oktatási és információs eszköz**, nem helyettesíti az orvost.

    cd alchemia-nexus
    npm ci && npm test
    npm run typecheck
    npm -w @alchemia/web run build && npm -w @alchemia/web run e2e   # Playwright kell

- `packages/core` – domain-modell, validáció, Interaction Shield, Health Journal, készlet, keresés
- `services/api` – FastAPI váz a nyilvános tudásbázishoz
- `data/contract` – közös TS↔Python teszt-fixture
- `data/` – seed adatok (**nem átnézett**, nem klinikai használatra)
- `docs/` – ADR-ek, kockázati nyilvántartás, backlog

## Backend (nyilvános tudásbázis, csak olvasás)

    cd services/api && python -m venv .venv && . .venv/bin/activate
    pip install -r requirements-dev.txt && python -m pytest -q
    uvicorn --factory app.main:create_app --port 8000   # /docs: OpenAPI

Az interakció-ellenőrző végpont alapból kikapcsolt (`ALCHEMIA_ENABLE_CLINICAL=1` kell). Lásd `docs/adr/0003-backend.md`.
