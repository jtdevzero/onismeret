# TASKS

## Következő (javasolt sorrend)
0. [ ] Több mese és entitás (cél: 240; most 38), FastAPI backend, IndexedDB tartalomcsomagok, Lighthouse-mérés
1. [ ] Szakmai review a 3 entitásra (forráselérés ellenőrzése, tardigrade-hez szakirodalmi forrás, licencek tisztázása) – **emberi szakértő**
2. [ ] IndexedDB-re váltás nagyobb mentésekhez; verziózott tartalomcsomagok + letöltési menedzser + integritásellenőrzés
3. [ ] FastAPI backend váz (`/api/v1/health`, `/entities`), OpenAPI, Alembic migráció, pytest
4. [ ] 240 entitásra bővítés (jelenleg 25), további karakterek
5. [ ] Lighthouse/Core Web Vitals mérés, kézi akadálymentességi audit (képernyőolvasó, billentyűzet) – jelenleg **nincs mérve**
6. [ ] Visual regression (Playwright) a három témára
7. [ ] Tartalomcsomag-integritás (aláírt manifest) tervezése

## Kész
- [x] MicroQuest, nyomtatható kártyák, 10 mese, 38 entitás (117 teszt)
- [x] Sötét mód, MicroAcademy, Daily Wonder, 32 entitás (110 teszt, axe 0 találat)
- [x] MicroLab 15 téma, Immune Nexus, MicroStories (99 teszt, axe 0 találat)
- [x] MicroScope első változat, MicroLab 5 szimuláció (85 teszt, axe 0 találat)
- [x] 25 entitás (HU/EN, 5 korosztály), kategóriaszűrő, összehasonlító nézet, 7 karakter, 12 kvízkérdés
- [x] PWA: manifest + Service Worker, offline e2e teszt
- [x] Automatizált axe-core ellenőrzés (WCAG 2.x A/AA szabályok), 0 találat a 3 téma × 2 nyelv × 7 oldal mátrixon; ez a talált kontrasztprobléma javítása után lett zöld
- [x] Phase 0 dokumentumok (ADR-0001/0002, adatmodell, fenyegetésmodell-vázlat)
- [x] Vertikális szelet: kezdőképernyő, HU/EN, 3 téma, 3 entitás, 3 karakter, adatlapok, méretskála, kvíz, helyi mentés, tesztek
