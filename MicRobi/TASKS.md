# TASKS

## Következő (javasolt sorrend)
1. [ ] Szakmai review a 3 entitásra (forráselérés ellenőrzése, tardigrade-hez szakirodalmi forrás, licencek tisztázása) – **emberi szakértő**
2. [ ] IndexedDB-re váltás nagyobb mentésekhez; verziózott tartalomcsomagok + letöltési menedzser + integritásellenőrzés
3. [ ] FastAPI backend váz (`/api/v1/health`, `/entities`), OpenAPI, Alembic migráció, pytest
4. [ ] Entitás-összehasonlító nézet; 24 entitásra bővítés (Phase 1 cél)
5. [ ] Lighthouse/Core Web Vitals mérés, kézi akadálymentességi audit (képernyőolvasó, billentyűzet) – jelenleg **nincs mérve**
6. [ ] Visual regression (Playwright) a három témára
7. [ ] Tartalomcsomag-integritás (aláírt manifest) tervezése

## Kész
- [x] PWA: manifest + Service Worker, offline e2e teszt
- [x] Automatizált axe-core ellenőrzés (WCAG 2.x A/AA szabályok), 0 találat a 3 téma × 2 nyelv × 7 oldal mátrixon; ez a talált kontrasztprobléma javítása után lett zöld
- [x] Phase 0 dokumentumok (ADR-0001/0002, adatmodell, fenyegetésmodell-vázlat)
- [x] Vertikális szelet: kezdőképernyő, HU/EN, 3 téma, 3 entitás, 3 karakter, adatlapok, méretskála, kvíz, helyi mentés, tesztek
