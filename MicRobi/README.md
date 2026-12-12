# MICROVITA NEXUS

*Fedezd fel a láthatatlan világot! / Discover the Invisible. Explore the Extraordinary.*

Interaktív, kétnyelvű (HU/EN) mikrobiológiai oktató-felfedező alkalmazás. A teljes termékleírás: [`MICROVITA_NEXUS_MASTER_PROMPT.md`](MICROVITA_NEXUS_MASTER_PROMPT.md).

## Állapot: 0.8.0

Ez **nem a teljes termék**: a mester-prompt számos része (backend, tartalomcsomagok, 240 adatlap, Teacher Studio stb.) tervezett, nem implementált. Részletek: [`ROADMAP.md`](ROADMAP.md), [`TASKS.md`](TASKS.md), [`docs/known-limitations.md`](docs/known-limitations.md), [`CHANGELOG.md`](CHANGELOG.md).

Elkészült és működik (`apps/web`):

- HU/EN váltás; Wonder, Science és Nexus téma; világos/sötét/automatikus mód; `prefers-reduced-motion` támogatás
- MicroDex: 100 adatlap, kategóriaszűrő, keresés (szinonima, elgépeléstűrés), korosztályi szövegek, források, felolvasás, kedvencek; összehasonlító nézet
- MicroZoo: 44 interaktív SVG-karakter (18 testforma), 7 animációs állapot, mesés elemek jelölése
- MicroZoom (méretskála), MicroScope (virtuális fénymikroszkóp, 4 mód, Rayleigh-felbontás)
- MicroLab: 15 téma absztrakt modellekkel (diffúzió, ozmózis, fotoszintézis, ragadozó–zsákmány, genetika, sejtosztódás, sejtszerkezet, fermentáció, kézhigiénia, szelekció, diverzitás, tápanyagkörforgás, kristályképződés)
- Immune Nexus, MicroStories (10 elágazó mese), MicroAcademy (5 útvonal), MicroQuest (12 küldetés), nyomtatható kártyák, Daily Wonder, Felfedezőnapló
- Kvíz (20 kérdés), XP, rangok
- offline-first PWA (Service Worker, telepíthető); verziózott helyi mentés, import/export, törlés; nincs követés, regisztráció vagy külső szolgáltatás

**Fontos:** minden entitás `draft` státuszú (személyes használatra ez elég; az app így jelzi). Szakmai (tudományos) jóváhagyás még nem történt, ezért az app is vázlatként jelzi őket. Lásd [`docs/science/sources.md`](docs/science/sources.md).

## Futtatás

```bash
cd MicRobi/apps/web
npm ci
npm run dev          # fejlesztői szerver
npm test             # 191 teszt
npm run test:coverage
npm run typecheck
npm run e2e:offline  # böngészős offline teszt (build + Playwright kell)
npm run e2e:a11y     # axe-core témák × módok × nyelvek × 30+ oldalon
npm run build        # statikus kimenet: dist/ (relatív útvonalak, bármely alútvonalra telepíthető)
```

## Közzététel (GitHub Pages)

A kész, statikus build a repó gyökerében a `microbi/` mappában van, így a repó Pages-beállításával a `https://jtdevzero.github.io/onismeret/microbi/` címen érhető el. Frissítés: `cd MicRobi/apps/web && npm run publish:pages`, majd commit.

## Szerkezet

```
MicRobi/
  apps/web/        React + TypeScript (strict) + Vite alkalmazás
  content/         entitások, karakterek, kvíz, források, méretskála (JSON, a tudás adatként él)
  docs/            ADR-ek, architektúra, tudományos és biztonsági dokumentáció
```

A mester-prompt 29. pontjának teljes monorepo-struktúrája a fázisok haladtával jön létre (lásd ADR-0002).
