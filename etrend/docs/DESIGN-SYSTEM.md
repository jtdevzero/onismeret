# SPARHELT design system

Forrás: `src/css/*.css` (rendezett összefűzés → generált `styles.css`; ne szerkeszd kézzel, `python3 build.py`).

## Fájlok
`00-tokens` · `10-base` · `20-components` · `30-shell` · `40-cards-home` · `50-catalog-recipe` · `60-planner-kitchen-ai` · `70-bar-studios` (Bar, stúdiók, régi nézetek egységesítése).

## Témák
`html[data-theme='light'|'dark']`; „Rendszer szerint" a `prefers-color-scheme`-ből. SPARHELT Light (alap) és SPARHELT Noir. A Bár Studio mindkét témában önálló sötét „színpad" (`.bar-stage` tokenfelülírás).

## Tokenek
- **Felület/szöveg:** `--bg --surface --surface-2 --surface-3 --ink --ink-2 --muted --faint --line --line-strong --field-line`
- **Márka:** `--accent --accent-strong --accent-ink --accent-soft --gold --primary`
- **Szemantika:** `--success --warning --error --info` (+ `-soft`), adatszínek `--protein --carb --fat --hydration --inventory --budget` (szöveggel együtt használva, ≥3:1)
- **Tipográfia:** Manrope (változó, OFL), Fraunces csak szerkesztőségi kiemelésre. `--fs-display … --fs-cap`, `--fs-num` fluid `clamp()`.
- **Térköz:** `--s1…--s10` = 4, 8, 12, 16, 20, 24, 32, 40, 48, 64 px. **Sarok:** 6/10/14/20 px.
- **Mozgás:** `--t-fast/med/slow`; `prefers-reduced-motion` esetén 0.
- **Shell:** `--appbar-h:52px`, `--tabbar-h:56px`, `--side-w` 0/84/248 px (<768 / ≥768 / ≥1100).

## Ikonok
97 Lucide-ikon (ISC licenc) a generált `js/ui/icons.js`-ben (`tools/make-icons.py`), magyar kulcsokkal; `icon(name)` → `<svg class="ic">`. Emoji nincs a navigációban.

## Reszponzív
Mobil-first. Alsó tabsáv (<768), kompakt ikonsín (768–1099), teljes oldalsáv (≥1100). Biztonságos sávok (`env(safe-area-inset-*)`). Tesztelt szélességek: 320, 375, 390, 430, 768, 1024, 1440, 1920.

## Hozzáférhetőség
44 px célméret, látható fókusz (`--focus`), skip link, `aria-pressed/-current/-label`, bottom sheet és dialógusok fókuszkezeléssel, minden szöveg `esc()`-en át.
