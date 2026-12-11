# ADR-0003: Backend váz (FastAPI) – nyilvános tudásbázis, nincs privát adat

Állapot: elfogadva (2026-12-11)

**Döntés.** A `services/api` egy kis, csak olvasható FastAPI-szolgáltatás a **nyilvános** tudásbázishoz (`/api/v1/health`, `/plants`, `/drugs`, `/interactions/check`). Privát egészségadatot nem fogad és nem tárol: az local-first, a kliensen titkosítva él. Ezért ezen a szinten nincs felhasználói hitelesítés; nincsenek `profiles`, `measurements`, `documents` végpontok (teszt ellenőrzi).

**Biztonság.** Az interakció-ellenőrzés alapból `403 feature_disabled`, csak `ALCHEMIA_ENABLE_CLINICAL=1`-gyel kapcsolható be (a kliens feature flagjével azonos elv). Hibás tudásbázis esetén a szerver nem indul el. Egységes hibaformátum, lapozás (max 100), bemenet-korlátok, biztonsági fejlécek, nincs CORS.

**Drift-védelem.** A Shield logika két nyelven él (TS és Python); a `data/contract/shield-cases.json` közös fixture-t mindkét tesztkészlet futtatja, így az eltérés tesztet bukik.

**Nincs még:** hitelesítés/jogosultság (privát adat bevezetésekor kötelező), rate limiting, adatbázis (SQLAlchemy/Alembic), szinkronizáció, OpenTelemetry, termelési tárolóképek. Backlog: T-012.

**Futtatás.** `cd services/api && python -m venv .venv && . .venv/bin/activate && pip install -r requirements-dev.txt && python -m pytest -q`, szerver: `uvicorn --factory app.main:create_app --port 8000`.
