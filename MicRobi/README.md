# MICROVITA NEXUS

*Fedezd fel a láthatatlan világot! / Discover the Invisible. Explore the Extraordinary.*

Interaktív, kétnyelvű (HU/EN) mikrobiológiai oktató-felfedező alkalmazás. A teljes termékleírás: [`MICROVITA_NEXUS_MASTER_PROMPT.md`](MICROVITA_NEXUS_MASTER_PROMPT.md).

## Állapot: Phase 0 + Phase 1 első vertikális szelete

Ez **nem a teljes termék**. A mester-prompt 43. pontja szerinti első szelet készült el és tesztelt; a többi modul tervezett, nem implementált. A részletes állapot: [`ROADMAP.md`](ROADMAP.md), [`TASKS.md`](TASKS.md), [`docs/known-limitations.md`](docs/known-limitations.md).

Elkészült és működik (`apps/web`):

- kezdőképernyő (interaktív mikrokozmosz), HU/EN váltás
- Wonder, Science és Nexus téma (világos/sötét hatású, `prefers-reduced-motion` támogatás)
- MicroDex: 25 adatlap (vírusok, baktériumok, gombák, egysejtűek, algák, apró állatok, sejtek, sejtalkotók, pollen, DNS), kategóriaszűrő, keresés (szinonima, elgépeléstűrés), korosztályi szövegek, források, felolvasás (böngésző TTS), kedvencek
- Összehasonlító nézet: két adatlap egymás mellett, méretaránnyal
- MicroZoo: 7 interaktív SVG-karakter, 7 animációs állapot, előre írt párbeszédek, mesés elemek jelölése
- MicroZoom: logaritmikus méretskála (görgetés, csippentés, csúszka), vonalzó, összehasonlítás, sematikus jelölés
- MicroScope: virtuális fénymikroszkóp (3 generált preparátum, 4 objektív, durva/finom fókusz, megvilágítás, kontraszt, világos/sötét látótér, fáziskontraszt, fluoreszcencia, mozgatás, két pontos méréssel, vonalzó, képrögzítés); a felbontás–nagyítás különbség a Rayleigh-kritériumból számolva (a ≈100 nm-es vírus mindig a határ alatt marad)
- MicroLab: 5 absztrakt szimuláció (diffúzió, ozmózis, fotoszintézis/korlátozó tényezők, ragadozó–zsákmány, Punnett/öröklődés) tanulási céllal, magyarázattal, modellkorlátokkal, grafikonnal, kvízzel, visszaállítással, rögzített véletlen maggal
- Kvíz (determinisztikus pontozás), XP, rangok, felfedezési napló
- offline-first PWA: manifest, Service Worker (build-időben generált, tartalom-hash verziós precache), telepíthető; offline újratöltés böngészőben tesztelve
- helyi mentés: verziózott formátum, ellenőrzőösszeg, import/export, migráció (v1→v2), sérült mentés felismerése, teljes törlés

**Fontos:** minden entitás `draft` státuszú (személyes használatra ez elég; az app így jelzi). Szakmai (tudományos) jóváhagyás még nem történt, ezért az app is vázlatként jelzi őket. Lásd [`docs/science/sources.md`](docs/science/sources.md).

## Futtatás

```bash
cd MicRobi/apps/web
npm ci
npm run dev          # fejlesztői szerver
npm test             # 85 teszt
npm run test:coverage
npm run typecheck
npm run e2e:offline  # böngészős offline teszt (build + Playwright kell)
npm run e2e:a11y     # axe-core a 3 témán × 2 nyelven × 7 oldalon
npm run build        # statikus kimenet: dist/ (relatív útvonalak, bármely alútvonalra telepíthető)
```

## Szerkezet

```
MicRobi/
  apps/web/        React + TypeScript (strict) + Vite alkalmazás
  content/         entitások, karakterek, kvíz, források, méretskála (JSON, a tudás adatként él)
  docs/            ADR-ek, architektúra, tudományos és biztonsági dokumentáció
```

A mester-prompt 29. pontjának teljes monorepo-struktúrája a fázisok haladtával jön létre (lásd ADR-0002).
