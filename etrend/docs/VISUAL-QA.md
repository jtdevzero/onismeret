# Vizuális és funkcionális QA

## Koncepciók (docs/prototypes)
Három önálló prototípus (A Szerkesztőségi gasztronómia, B Kortárs kulináris stúdió, C Filmszerű konyha) 8–8 nézettel, világos/Noir témában, képernyőképekkel (`prototypes/shots/`). A pontszámok a prototípusok megnyitása/képernyőképei és az implementációs tapasztalat alapján **szakmai becslések**, nem mért adat:

| Szempont (súly) | A | B | C |
|---|---|---|---|
| Vizuális minőség (25%) | 8 | 7 | 9 |
| Mobil használhatóság (25%) | 7 | 8 | 7 |
| Hierarchia (15%) | 8 | 9 | 7 |
| Márka (15%) | 8 | 6 | 8 |
| Hozzáférhetőség (10%) | 8 | 8 | 6 |
| Teljesítmény (10%) | 8 | 9 | 7 |
| **Súlyozott** | **7,75** | **7,70** | **7,55** |

**Döntés: hibrid.** B rendszere (sűrű, bento, tokenes stúdió-UI a Konyha/Tervező/Pro nézetekhez), A szerkesztőségi fotózása (Felfedezés, receptoldal), C filmszerű sötét hangulata a Noir témához és a Bár Studióhoz.

## Képernyőképek (`docs/qa/after/`)
Világos és Noir, mobil 390×844 és asztali 1440×900: kezdőlap, receptek, recept (shakshuka), AI-séf, Tervező, Konyha, Táplálkozás, Bár, Pro, Élmények, Akadémia, Közösség, Kamra, Lista. A „before" képek: `docs/qa/before/`. A képek megnyitás után ellenőrizve, a hibák (kereső-ikon átfedés, láthatatlan keret kontraszt, nagy képek a stúdiónézetekben, nyers listák) javítva.

## Kontraszt
`python3 tools/contrast.py` – minden szöveg/felület és adatszín pár megfelel (világos és Noir): szöveg ≥4,5:1, adatszín és mezőkeret ≥3:1. A mezőkeret eredetileg 1,6:1 volt → új `--field-line` token (3,8 / 4,4:1).

## Teljesítmény (Chromium, localhost, `docs/qa/perf-*.json`)
| Nézet | LCP előtte → utána | Letöltés | Kérések | CLS |
|---|---|---|---|---|
| Kezdőlap | 564 → ~940 ms | 1422 → ~1690 KB | 32 → 52 | 0,024 → 0 |
| Receptek | 708 → ~700 ms | 3667 → 2479 KB | 68 → 74 | 0,024 → 0 |
| Recept | 728 → ~600 ms | 1479 → 1706 KB | 30 → 46 | 0,024 → 0 |

A kezdőlap **lassabb lett** (LCP): nagy fotós hero (960 px-es WebP) és sok képes sín. Mérsékelés: 480 px-es bélyegképek a kártyákhoz (`assets/img/t/`, 3,9 MB összesen), a képernyőn kívüli sínek `content-visibility:auto`, lazy loading. CSS: 72 → 78 KB (15,6 KB gzip). A hero kisebb változata további nyereség lehet.

## Funkcionális regresszió
Lásd REDESIGN-RELEASE.md (tesztek eredménye, ismert hiányok).
