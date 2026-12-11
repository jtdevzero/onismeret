# Alchemia Nexus

Személyes egészség-ökoszisztéma – **oktatási és információs eszköz**, nem helyettesíti az orvost.

    cd alchemia-nexus
    npm ci && npm test
    npm run typecheck
    npm -w @alchemia/web run build && npm -w @alchemia/web run e2e   # Playwright kell

- `packages/core` – domain-modell, validáció, Interaction Shield
- `data/` – seed adatok (**nem átnézett**, nem klinikai használatra)
- `docs/` – ADR-ek, kockázati nyilvántartás, backlog
