# Komponenskönyvtár

Minden komponens egyetlen helyen él: markup a `js/ui/` nézeteiben és `cards.js`-ben, stílus a `src/css/20-components.css`-ben (ahol nincs más jelölve).

| Komponens | Osztály / függvény | Megjegyzés |
|---|---|---|
| Gomb | `.btn` `.btn-accent` `.btn-quiet` `.btn-sm` `.btn-xl` | 44 px, kitöltött gombok kontrasztos tokennel |
| Mezők | `input, select, textarea`, `.field`, `.search` | `--field-line` 3:1 keret |
| Szegmens | `.seg` + `aria-pressed` | Nap/Hét/Hónap, rendezés |
| Chip | `.chip` `.catalog-choice` | lekerekített téglalap, nem pirula |
| Léptető | `.stepper` | adag, vendégszám |
| Panel / widget | `.panel` `.widget` `.bento` | bento a Konyhában és Közösségben |
| Receptkártya | `recipeCard(c, r, {variant})` | grid, tall, wide, row; kedvenc gomb |
| Italkártya | `.dc` (Bár) | 3:4 |
| Országkártya | `cuisineCard` | |
| Szekciófej | `sectionHead` | |
| Gyűrű / sáv / trend | `ring()`, `trend()`, `.nd*` | Táplálkozás-dashboard |
| KPI | `.kpis .kpi` | Pro, Konyha |
| Táblázat | `.table-wrap .table`, `.matrix` | Pro, allergénmátrix |
| Idővonal | `.timeline` | AI-séf válasz |
| Fiók / sheet | `#more` (Még), `dialog#dlg` | alsó lap mobilon |
| Főzőmód | `dialog.cook-dlg` | teljes képernyő |
| Toast | `#toast` | `role=status` |
| Üres/hiba állapot | `.empty` `.alert` `.state` | |
| Skeleton | `.skeleton` | |
| Avatar | `.avatar` | Közösség |
| Progress | `<progress>` | Akadémia, Gasztroútlevél |

Állapotok: hover, `:focus-visible`, `[aria-pressed]`, `:disabled`, `.is-done`, `.is-banned`.
