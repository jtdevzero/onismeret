# Backlog

## Kész (v0.1)
- [x] Domain-modell, validáció, Interaction Shield motor (osztály alapú, duplikáció, allergia)
- [x] Seed adat (5 szabály, `unreviewed`) + 13 teszt

- [x] Web app v0.1 (React+Vite): Command Center, My Pharmacy, Interaction Shield UI, HU/EN, sötét/világos/high-contrast, reduced motion, 112-es figyelmeztetés; böngészős füstteszt OK

- [x] Titkosított helyi tároló (PBKDF2-SHA256 600k + AES-256-GCM, jelszó nélkül nincs adat), zárolás, adattörlés; 6 crypto teszt
- [x] PWA: manifest + offline app shell service worker; Playwright e2e füstteszt (`npm -w @alchemia/web run e2e`)

- [x] Symptom Explorer vészjelzés-motor (7 `unreviewed` szabály, ragozás-tűrő egyezés, HU: 112/104/116-123 – számok ellenőrzendők), UI
- [x] Data and Backup: titkosított mentés/visszatöltés, jelszóváltoztatás
- [x] CI workflow (`.github/workflows/ci.yml`, a távoli repó csatolása után fut)

- [x] Herbarium + PharmaVault: séma, validáció (nincs köznév-alapú összevonás, ATC-ellenőrzés, `authorized` csak ellenőrzött forrással), 5 növény + 5 hatóanyag seed, UI, polchoz kapcsolás; 42 core teszt
- [x] `docs/MODULES.md`: modulonkénti valós állapot

## Következő
1. CI (GitHub Actions) a teszt+typecheck+e2e futtatásához; jelszóváltoztatás és exportált, titkosított biztonsági mentés (Data and Backup Center)
2. Cinzel/Inter betűtípus csomagolása (jelenleg rendszer-fallback), design system bővítése
3. Sürgősségi vészjelzés-szabályok (Symptom Explorer) – szakmai review-val; HU: 112
4. Titkosított helyi tároló, profilok (Family Profiles)
5. Herbarium/PharmaVault adatséma, taxonómiai azonosítók, forrásimport
6. Perzival AI adapter (szolgáltatófüggetlen, forrásalapú)
7. 3D Immersive mód, AR
