# ADR-0002: Ellentmondások feloldása a Master Prompt alapján (125. szakasz szerint)

A biztonság, adatvédelem, engedélyezés és bizonyíték elsőbbséget élvez a funkció-teljességgel szemben.

| Ellentmondás | Döntés |
|---|---|
| Az 54. szakasz szerint "ne tegyél ki nem validált interakciós/diagnosztikai funkciót", korábbi szeletben a Shield és a Symptom Explorer nyitott volt | v0.2-től mindkettő feature flag mögött, **alapból KI**; bekapcsolva is "csak oktatási mód" sávval. Szakmai review után lehet a státuszuk `reviewed`. |
| 19.: hiányzó interakcióadat nem lehet automatikusan biztonságos | A hiányzó pár `unknown` találatot ad; a találat leírással, forrással, dátummal, joghatósággal, korlátokkal és következő lépésekkel jár. |
| 44. szerinti stack (FastAPI/PostgreSQL) vs. local-first, offline PWA elsőbbség | Először a kliensoldali local-first mag készül (core + PWA). A backend (FastAPI, SQLite/PostgreSQL) későbbi szelet, a `core` szerződései újrahasznosíthatók. |
| 102.: állapotfájlok `*.json` a repó gyökerében javasolva | `docs/state/` alatt, sémavalidációval a teszt között (`platform.test.ts`). |
| Seed adatok vs. "ne találj ki orvosi adatot" | A seed adat minden bejegyzése `unreviewed`, forrásai `verified:false`; a UI minden helyen jelzi. Termékadat és hivatkozás nincs kitalálva. |
