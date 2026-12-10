# 09 – SPARHELT Design System v2 (H/I fázis)

Dátum: 2026-12-10. Az ajánlott irány (`08-DESIGN-CONCEPTS.md` §4): **A alap + B szűk serif-hang + C főzési mód (téma-követő)**. Ez a dokumentum specifikáció, nem implementáció: az alkalmazás forrásához nem nyúltam, nem commitoltam. A jelenlegi rendszer leírása: `etrend/docs/DESIGN-SYSTEM.md`, tokenek: `etrend/src/css/00-tokens.css`.

**Jelölések.** VERIFIED = itt futtattam/olvastam (kontrasztok Pythonnal újraszámolva, kód olvasva). DOCUMENTED_ONLY = a prototípus-jegyzet vagy auditdokumentum állítása, itt nem ellenőriztem újra. INFERRED = következtetés. **PROPOSED = javaslat, nem létezik az appban.** NOT_VERIFIED / BLOCKED = oka megadva. Ahol nincs jelölés, a szöveg leíró/specifikációs (azaz PROPOSED v2-szabály); a mai állapotra vonatkozó állítások forráshivatkozással szerepelnek.

**Ami nem ellenőrizhető:** a méretek (pl. 64 px főzési gomb, 48 px lépésszöveg) konvencióhoz és WCAG-minimumhoz mért javaslatok, **valódi konyhai használatban nem tesztelt**; Safari/Firefox/valódi eszköz nem volt; képernyőolvasós teszt nem volt; a Fraunces teljesítményhatását nem mértem.

## 1. Alapelvek

1. **Egy akcentus, egy fő művelet.** Az agyag-akcentus a nézet egyetlen elsődleges műveletéé (Főzés indítása, Következő lépés), a linkeké, az aktív navigációé és a folyamatjelzőé. (02 §6.1: ma kétféle fő gomb, nincs rögzített szerep.)
2. **A szín sosem egyedüli jelentéshordozó.** Mellette szöveg, ikon vagy forma áll (a mai szabály megmarad: `00-tokens.css` fejléc).
3. **Fotó nélkül is teljes.** Minden komponens a fotó nélküli állapotra méretezett; a fotó jutalom (08 §4.2).
4. **Kevés érték, szabálytalanság nélkül.** Zárt skálák: ≈10 betűméret, 4 sormagasság, 13 térköz, 5 töréspont, 6 z-index réteg (02 §3, §5: ma ~20 clamp-méret, 12 sormagasság, 23 töréspont).
5. **Szemantika, nem érték.** A komponens csak szemantikus tokent használ; a világos/sötét témát kizárólag a szemantikus réteg értékei különböztetik meg.
6. **Nincs rendszeren kívüli sziget.** A Bár/Pro/Akadémia ugyanezt a tokenkészletet használja (VF-004).
7. **Minimum 13 px**, kivéve a mobil tab-címkét (12 px, szándékos kivétel); nincs `text-transform: uppercase` (magyar ékezetes szöveg, 02 §3).
8. **Mozgás csak jelent valamit** (állapotváltás, térbeli kapcsolat); minden mozgásnak van `prefers-reduced-motion` megfelelője.

## 2. Token-architektúra

### 2.1 Három réteg

| Réteg | Előtag | Tartalom | Ki használhatja |
|---|---|---|---|
| **Primitív** | `--c-*`, `--ff-*`, `--fw-*`, `--sp-*`, `--dur-*` | Nyers értékek (hex, px, ms). Nincs jelentésük. | Csak a szemantikus réteg |
| **Szemantikus** | `--bg`, `--surface`, `--ink`, `--accent`, `--fs-h1`, `--s4`, `--r-md`, `--shadow-2`, `--dur-base` … | Jelentés + téma-függés: a sötét téma **csak ezeket** írja felül | Komponensek, oldalak |
| **Komponens** | `--btn-*`, `--card-*`, `--input-*`, `--tab-*`, `--toast-*`, `--timer-*` … | Egy komponens belső testreszabása szemantikus tokenekből (`--btn-bg: var(--accent)`) | Csak az adott komponens és variánsai |

**Szabályok:** (1) komponens CSS-ben nincs nyers hex vagy `px` méret tokenskálán kívül (a Bár ma 20 db hardcode-olt hex, `70-bar-studios.css`: 02 §4.2); (2) szemantikus token neve szerepet nevez, nem színt (`--accent`, nem `--clay`); (3) témaváltás = a szemantikus réteg újradefiniálása `html[data-theme='dark']` alatt, egyetlen helyen; (4) új token csak PR-ban, dokumentált szereppel; (5) a komponens-token alapértéke szemantikus, így a variáns csak a komponens-tokent írja át (a mai `.btn { --b-bg … }` minta már ezt teszi: `20-components.css:2`, VERIFIED).

**Hol él (PROPOSED):** a `src/css/00-tokens.css` marad az egyetlen tokenfájl (három blokk: primitívek, szemantika világos, szemantika sötét); a komponens-tokenek a komponens saját fájljában (`20-components.css`, …) a szelektor tetején. A build (`python3 etrend/build.py`) változatlan.

**Névkonvenció:** `--{kategória}-{szerep}[-{állapot}]`, kisbetű, kötőjel. Mai nevek, ahol lehet, **megmaradnak** (migrációs költség: 9. szakasz).

**Töréspontok és CSS-változó:** a `@media` feltételben a `var()` nem használható (böngészőmegkötés, DOCUMENTED_ONLY), ezért a töréspont-„tokenek" dokumentált állandók (2.5), és egy lint-ellenőrzés (PROPOSED) a stíluslapokban csak ezeket az értékeket engedi.

### 2.2 Teljes tokenlista (a színeket és tipográfiát lásd 3–4. szakasz)

**Térköz** (4 px alap; **a mai `--s1…--s10` skála megmarad** (02 §5: következetes), kiegészítve):

| Token | Érték | Használat |
|---|---|---|
| `--s0` | 2 px | finom igazítás (ikon-szöveg) |
| `--s1` / `--s2` / `--s3` / `--s4` | 4 / 8 / 12 / 16 px | belső távolság, ikon-szöveg, kártya-belső |
| `--s5` / `--s6` / `--s7` | 20 / 24 / 32 px | szekció-belső, panel-belső |
| `--s8` / `--s9` / `--s10` | 40 / 48 / 64 px | szekció közötti, üres állapot |
| `--s11` | 96 px (PROPOSED) | oldaltetején hero előtti levegő asztalon |

**Méretek (elemmagasság és ikon):**

| Token | Érték | Használat |
|---|---|---|
| `--h-compact` | 36 px | másodlagos vezérlő asztalon, `.btn-sm`, szegmens |
| `--h-control` | 44 px | alap vezérlő (gomb, input, sor), minimális érintési cél |
| `--h-control-lg` | 52 px | elsődleges CTA mobilon, keresőmező |
| `--h-cook` | 64 px | főzési mód fő gombjai (72 px asztalon) |
| `--h-chip` | 40 px | szűrő-chip |
| `--tabbar-h` / `--appbar-h` | 56 / 52 px | a mai értékek (`00-tokens.css:36`) |
| `--icon-xs/sm/md/lg/xl` | 16 / 20 / 24 / 32 / 48 px | Lucide, vonalvastagság 1,75 (A prototípus) |
| `--hit-min` | 44 px | érintési cél hatókör (vizuálisan lehet kisebb, pl. 40 px ikongomb fotón) |

**Sugár:** `--r-xs` 4 (jelölőnégyzet), `--r-sm` 6 (tag, szegmens), `--r-md` 10 (gomb, input, kártya), `--r-lg` 16 (panel, modal), `--r-xl` 20 (hero), `--r-pill` 999. (A mai: 6/10/14/20; az A prototípus 6/10/16. Az egyszerűsítés 6-ról 4-re és 14-ről 10-re a vizuális QA-ban ellenőrzendő.)

**Keret:** `--bw-hair` 1 px (kártya, elválasztó, vezérlő), `--bw-strong` 2 px (kiemelt/aktív keret, aktív tab-vonal), `--ring` fókuszgyűrű: `0 0 0 2px var(--bg), 0 0 0 4px var(--focus)` (2 px résszel; a mai: `outline: 3px solid var(--focus)`, `10-base.css:15`: a 13-as audit szerint magas kontrasztú, VERIFIED). A v2 gyűrű színe az `--ink` (A prototípus: 15,14:1); inverz felületen `--focus-inverse`.

**Árnyék:** `--shadow-0` none (kártya, hajszálvonalas stílus); `--shadow-1` ragadós/lebegő elem (tabbar, ragadós sáv, toast): `0 1px 2px rgb(28 27 24 / .08), 0 4px 16px rgb(28 27 24 / .08)`; `--shadow-2` modal/sheet/popover: `0 8px 32px rgb(28 27 24 / .18)`. Sötét témában az árnyék gyenge jelző, ezért a szintet a felület-emelés adja (`--surface` → `--surface-2` → `--surface-3`) + `--line`; az árnyék alfa-értékei sötétben ×2 (a mai sötét: .4/.6, `00-tokens.css:49`).

**Átlátszóság:** `--op-disabled` .45 (a letiltott elem, WCAG-mentes, de hover/fókuszállapot nélkül), `--op-hover` 6% és `--op-press` 10% (ink-alapú fedés), `--scrim-modal` `rgb(20 19 17 / .55)` (modal hátter), `--scrim-photo` `rgb(20 19 17 / .72)` (szöveg fotón, 3.5 szabály).

**Mozgás:** 6. szakasz.

**Töréspontok (5, a mai 23 helyett: VF-008):**

| Token (állandó) | Érték | Mi vált |
|---|---|---|
| `bp-xs` | 360 px | csak a rács 1 oszlopra (a mai `max-width:359px`, `40-cards-home.css:26`) |
| `bp-sm` | 600 px | kártyarács 3 oszlop, két mezős űrlapsor |
| `bp-md` | 768 px | 84 px-es ikon-oldalsáv, `--pad` 24 px, modal középre (nem alsó lap), toast lejjebb |
| `bp-lg` | 1100 px | 248 px-es oldalsáv, `--pad` 32 px, kétoszlopos receptlap és hero-split |
| `bp-xl` | 1440 px | 4 oszlopos rács, 3 oszlopos főzési nézet |

Szabály (VF-001): **kétoszlopos elrendezés csak `bp-lg` fölött**; 768–1099 px között (ikon-sáv) egy oszlop. Vízszintes túlfutás 8 viewporton (320, 375, 390, 430, 768, 1024, 1440, 1920) kapu a vizuális QA-ban.

**Z-index (6 réteg):** `--z-base` 0, `--z-raised` 1 (kártya fölé lebegő jelvény, ikongomb fotón), `--z-sticky` 10 (appbar, ragadós szűrősor, ragadós műveletsor), `--z-nav` 20 (tabbar, oldalsáv, FAB), `--z-overlay` 40 (legördülő, popover), `--z-toast` 60. A natív `<dialog>` a böngésző felső rétegében (top layer) van, `z-index` nélkül; a toast ezért dialógus alatt is látható marad, ha `popover="manual"` (Chrome 114+, Safari 17+, Firefox 125+: DOCUMENTED_ONLY háttértudás, NOT_VERIFIED a támogatott böngészőkre itt) vagy a dialógusba renderelt másolat (PROPOSED, 7.10). A mai `#toast` `z-index:90`, a tabbar 40 (`20-components.css:95`, `30-shell.css:13`, VERIFIED).

**Tartalomszélességek:** `--w-read` 68ch (≈ 640 px, hosszú szöveg: lépések, leírás), `--w-narrow` 640 px (űrlap, modal), `--w-content` 1200 px (a mai `--maxw`), `--w-cook` 1280 px (főzési mód asztali).

**Rács:** oldalszél `--pad` 20 / 24 / 32 px (mobil / ≥768 / ≥1100; a mai 16/24/32, az A prototípus 20 px mobilon), 4 oszlop mobil, 8 oszlop ≥768, 12 oszlop ≥1100; oszloköz (`--gap`) 16 / 20 / 24 px. Kártyarács: 2 oszlop (<600), 3 (≥600), 4 (≥1440; a mai 1500 → 1440, `40-cards-home.css:25`).

**Képarányok:** `--ar-card` 4/3 (receptkártya; a képek 57×960×720, 23×3:2, 12×1:1: `12-IMAGE-AUDIT` §2), `--ar-hero-m` 3/2 (mobil hero), `--ar-hero-d` ≈1,55/1 (asztali hero-split, fotó + panel), `--ar-thumb` 1/1 (sorok, lista, 44–64 px), `--ar-wide` 16/9 (gyűjtemény-borító, csak PREMIUM), `--ar-noimg` 16/7 (**fotó nélküli kártya média-sávja**, a mai `.rc-noimg`, `40-cards-home.css:13`). Minden `<img>`-hez `width`/`height` (CLS) és `object-fit: cover`.

## 3. Szín és kontraszt

### 3.1 Primitív paletta (`--c-*`)

Alap: az A prototípus „meleg kő" palettája (DOCUMENTED_ONLY → újraszámolva, 3.3). **Eltérések A-tól** (PROPOSED, mind kiszámolt): (a) a sötét felület `#1C1B18` (A: `#1D1B18`) és a sötét szöveg `#F3F0EA` (A: `#F3EFE7`), hogy a világos tinta és a sötét felület / a világos háttér és a sötét tinta **azonos primitív** legyen (kevesebb érték); (b) a világos `--line-strong` `#857F72` (A: `#8A8478`), mert az A-érték **2,93:1**-et ad a `--surface-2`-n (3:1 követelmény alatt, VERIFIED); (c) új: `surface-3`, hover/pressed árnyalatok, `info`, `water`, a státusz-tintek.

| Rámpa | Lépés → hex |
|---|---|
| **stone** (meleg semleges) | 000 `#FFFFFF` · 050 `#FBFAF7` · 100 `#F3F0EA` · 200 `#E9E4DA` · 250 `#DDD6C9` · 300 `#CFC9BD` · 400 `#BDB6A8` · 450 `#A8A194` · 500 `#857F72` · 550 `#7D7769` · 650 `#615D54` · 750 `#45413A` · 800 `#3C382F` · 825 `#332F29` · 850 `#282520` · 900 `#1C1B18` · 950 `#141311` |
| **clay** (akcentus) | 100 `#F0DACE` · 200 `#F2A585` · 300 `#E8916B` · 700 `#9A3716` · 800 `#7F2C10` · 900 `#6A240D` · 950 `#3B241A` · 980 `#1B0D06` |
| **moss** (siker, fehérje) | 100 `#DCEBE2` · 300 `#7FCB9E` · 700 `#2B6648` · 900 `#1D3327` |
| **amber** (figyelmeztetés, szénhidrát) | 100 `#F3E4C3` · 300 `#E2B65A` · 700 `#8A5A00` · 750 `#7F5A10` · 900 `#38290F` |
| **brick** (hiba) | 100 `#F5DAD7` · 300 `#F08A8C` · 700 `#A3262A` · 900 `#3B1F21` |
| **slate** (információ, víz) | 100 `#DCE7F2` · 300 `#8DB8F0` · 700 `#24639E` · 900 `#1B2A3C` · water: 650 `#1F6A94`, 300 `#7CC0E8` |
| **plum** (zsír) | 300 `#BFA2E6` · 700 `#6A4A8C` |

(A stone 500 a világos `line-strong`, az 550 a sötét. A paletta 70 körüli érték; ebből a témák csak a szemantikus táblában szereplőket használják.)

### 3.2 Szemantikus színek (világos / sötét, azonos nevek)

| Token | Világos | Sötét | Szerep |
|---|---|---|---|
| `--bg` | stone-100 `#F3F0EA` | stone-950 `#141311` | oldalháttér |
| `--surface` | stone-050 `#FBFAF7` | stone-900 `#1C1B18` | kártya, panel, bemenet |
| `--surface-2` | stone-200 `#E9E4DA` | stone-850 `#282520` | beágyazott felület, sáv-sín, tag háttér, hover |
| `--surface-3` | stone-250 `#DDD6C9` | stone-825 `#332F29` | nyomott állapot, skeleton árnyalat, toast (sötét) |
| `--ink` | stone-900 `#1C1B18` | stone-100 `#F3F0EA` | elsődleges szöveg |
| `--ink-2` | stone-750 `#45413A` | stone-300 `#CFC9BD` | másodlagos szöveg |
| `--muted` | stone-650 `#615D54` | stone-450 `#A8A194` | segédszöveg, metaadat (**szöveg**, ≥4,5:1) |
| `--line` | stone-300 `#CFC9BD` | stone-800 `#3C382F` | dekoratív elválasztó, kártyakeret (nem hordoz információt, 1,45:1 / 1,59:1) |
| `--line-strong` | stone-500 `#857F72` | stone-550 `#7D7769` | vezérlőkeret (nem szöveges 3:1) |
| `--accent` | clay-700 `#9A3716` | clay-300 `#E8916B` | link, elsődleges gomb háttér, aktív jelző |
| `--accent-hover` / `--accent-press` | clay-800 / clay-900 | clay-200 / `#F7BBA0` | állapotok |
| `--on-accent` | stone-000 `#FFFFFF` | clay-980 `#1B0D06` | szöveg az akcentuson |
| `--accent-tint` | clay-100 `#F0DACE` | clay-950 `#3B241A` | kiemelt tag, kijelölt sor |
| `--ok` / `--ok-tint` | moss-700 / moss-100 | moss-300 / moss-900 | siker |
| `--warn` / `--warn-tint` | amber-700 / amber-100 | amber-300 / amber-900 | figyelmeztetés |
| `--err` / `--err-tint` | brick-700 / brick-100 | brick-300 / brick-900 | hiba |
| `--info` / `--info-tint` | slate-700 / slate-100 | slate-300 / slate-900 | tájékoztatás |
| `--protein` / `--carb` / `--fat` / `--water` | moss-700 / amber-750 / plum-700 / slate-650 | moss-300 / amber-300 / plum-300 / slate-300(water 300) | adatszínek (mindig felirat mellett) |
| `--focus` | stone-900 | stone-100 | fókuszgyűrű színe |
| `--inverse-bg` / `--inverse-ink` / `--inverse-muted` | stone-900 / stone-100 / stone-400 | ugyanaz | sötét panel **mindkét témában** (hero infópanel, banner, toast világosban) |
| `--inverse-accent` / `--inverse-on-accent` | clay-300 / clay-980 | ugyanaz | gomb és link a sötét panelen |
| `--focus-inverse` | stone-100 | stone-100 | gyűrű sötét panelen |

Eltávolítandó a mai rendszerből (migráció 9.2): `--faint` (3,04:1 szövegként, VF-007; csak dekoratív ikonhoz maradhat `--line-strong`), `--accent-strong`/`--accent-ink` (egyesül `--accent`-be), `--gold*` (a `--warn`/`--inverse-accent` váltja), `--primary*` (a sötét „primary" gomb megszűnik fő CTA-ként: 7.1).

**Használati szabályok:** (1) a `--accent` szövegként csak `--bg`/`--surface`/`--surface-2`/`--accent-tint`/`--inverse-bg` felületen; (2) `--muted` szöveg legfeljebb `--surface-3`-ig (4,54:1 világosban: ez a határ); (3) vezérlőkeret `--line-strong` csak `--bg`, `--surface`, `--surface-2` alatt (surface-3-on 2,76:1: ott nincs vezérlő); (4) adatszín mindig felirattal és számmal; (5) státusz mindig ikon + szöveg + szín.

**Szöveg fotón (3.5):** alapértelmezés: **nincs szöveg fotón**: a szöveg tömör panelen áll (A hero-split, kártya a fotó alatt). Kivétel a filmes C-féle átlapolás, csak `--scrim-photo` alatt.

### 3.3 Számolt WCAG 2.2 AA kontrasztok (VERIFIED, Python)

Képlet: WCAG relatív fénysűrűség (sRGB linearizálás, 0,2126/0,7152/0,0722), arány = (L1+0,05)/(L2+0,05); küszöb: normál szöveg 4,5:1, nem szöveges UI-elem 3:1 (`[UI]` jelölés). Script: `/tmp/claude-0/s/332131126910/scratchpad/audit/ds/ds_contrast.py` (a repón kívül), nyers kimenet: `ds_contrast.json`. **48/48 pár megfelel mindkét témában.** Az A jegyzet értékeit újra kiszámolva egyeznek (pl. világos ink/bg 15,14; ink/surface 16,50; ink-2/bg 8,92; muted/bg 5,77; muted/surface-2 5,18; accent/bg 6,30; accent/surface 6,86; accent/tint 5,33; on-accent/accent 7,16); a sötét téma értékei az egységesített primitívek miatt kissé eltérnek A-tól (pl. ink/bg 16,32, A: 16,19).

| Pár | Küszöb | Világos | Sötét |
|---|---|---|---|
| ink/bg | 4.5 | 15.14 (#1C1B18 / #F3F0EA) | 16.32 (#F3F0EA / #141311) |
| ink/surface | 4.5 | 16.50 (#1C1B18 / #FBFAF7) | 15.14 (#F3F0EA / #1C1B18) |
| ink/surface-2 | 4.5 | 13.59 (#1C1B18 / #E9E4DA) | 13.42 (#F3F0EA / #282520) |
| ink/surface-3 | 4.5 | 11.92 (#1C1B18 / #DDD6C9) | 11.69 (#F3F0EA / #332F29) |
| ink-2/bg | 4.5 | 8.92 (#45413A / #F3F0EA) | 11.27 (#CFC9BD / #141311) |
| ink-2/surface-2 | 4.5 | 8.01 (#45413A / #E9E4DA) | 9.26 (#CFC9BD / #282520) |
| muted/bg | 4.5 | 5.77 (#615D54 / #F3F0EA) | 7.24 (#A8A194 / #141311) |
| muted/surface | 4.5 | 6.28 (#615D54 / #FBFAF7) | 6.72 (#A8A194 / #1C1B18) |
| muted/surface-2 | 4.5 | 5.18 (#615D54 / #E9E4DA) | 5.95 (#A8A194 / #282520) |
| muted/surface-3 | 4.5 | 4.54 (#615D54 / #DDD6C9) | 5.19 (#A8A194 / #332F29) |
| accent/bg (link) | 4.5 | 6.30 (#9A3716 / #F3F0EA) | 7.69 (#E8916B / #141311) |
| accent/surface | 4.5 | 6.86 (#9A3716 / #FBFAF7) | 7.13 (#E8916B / #1C1B18) |
| accent/surface-2 | 4.5 | 5.65 (#9A3716 / #E9E4DA) | 6.32 (#E8916B / #282520) |
| accent/accent-tint (címke) | 4.5 | 5.33 (#9A3716 / #F0DACE) | 5.98 (#E8916B / #3B241A) |
| on-accent/accent (gomb) | 4.5 | 7.16 (#FFFFFF / #9A3716) | 7.85 (#1B0D06 / #E8916B) |
| on-accent/accent-hover | 4.5 | 9.25 (#FFFFFF / #7F2C10) | 9.48 (#1B0D06 / #F2A585) |
| on-accent/accent-pressed | 4.5 | 11.22 (#FFFFFF / #6A240D) | 11.36 (#1B0D06 / #F7BBA0) |
| ok/surface | 4.5 | 6.50 (#2B6648 / #FBFAF7) | 8.97 (#7FCB9E / #1C1B18) |
| ok/ok-tint | 4.5 | 5.50 (#2B6648 / #DCEBE2) | 7.03 (#7FCB9E / #1D3327) |
| warn/surface | 4.5 | 5.68 (#8A5A00 / #FBFAF7) | 9.08 (#E2B65A / #1C1B18) |
| warn/warn-tint | 4.5 | 4.71 (#8A5A00 / #F3E4C3) | 7.42 (#E2B65A / #38290F) |
| err/surface | 4.5 | 7.02 (#A3262A / #FBFAF7) | 7.15 (#F08A8C / #1C1B18) |
| err/err-tint | 4.5 | 5.54 (#A3262A / #F5DAD7) | 6.21 (#F08A8C / #3B1F21) |
| info/surface | 4.5 | 6.00 (#24639E / #FBFAF7) | 8.40 (#8DB8F0 / #1C1B18) |
| info/info-tint | 4.5 | 5.00 (#24639E / #DCE7F2) | 7.10 (#8DB8F0 / #1B2A3C) |
| ok/bg | 4.5 | 5.96 (#2B6648 / #F3F0EA) | 9.67 (#7FCB9E / #141311) |
| warn/bg | 4.5 | 5.21 (#8A5A00 / #F3F0EA) | 9.79 (#E2B65A / #141311) |
| err/bg | 4.5 | 6.44 (#A3262A / #F3F0EA) | 7.71 (#F08A8C / #141311) |
| protein/surface | 4.5 | 6.50 (#2B6648 / #FBFAF7) | 8.97 (#7FCB9E / #1C1B18) |
| carb/surface | 4.5 | 5.97 (#7F5A10 / #FBFAF7) | 9.08 (#E2B65A / #1C1B18) |
| fat/surface | 4.5 | 6.77 (#6A4A8C / #FBFAF7) | 7.81 (#BFA2E6 / #1C1B18) |
| water/surface | 4.5 | 5.67 (#1F6A94 / #FBFAF7) | 8.66 (#7CC0E8 / #1C1B18) |
| inverse-ink/inverse-bg | 4.5 | 15.14 (#F3F0EA / #1C1B18) | 15.14 (#F3F0EA / #1C1B18) |
| inverse-muted/inverse-bg | 4.5 | 8.55 (#BDB6A8 / #1C1B18) | 8.55 (#BDB6A8 / #1C1B18) |
| clay-300 (link)/inverse-bg | 4.5 | 7.13 (#E8916B / #1C1B18) | 7.13 (#E8916B / #1C1B18) |
| inverse-on-accent/clay-300 | 4.5 | 7.85 (#1B0D06 / #E8916B) | 7.85 (#1B0D06 / #E8916B) |
| [UI] line-strong/bg | 3 | 3.50 (#857F72 / #F3F0EA) | 4.17 (#7D7769 / #141311) |
| [UI] line-strong/surface | 3 | 3.81 (#857F72 / #FBFAF7) | 3.87 (#7D7769 / #1C1B18) |
| [UI] line-strong/surface-2 | 3 | 3.14 (#857F72 / #E9E4DA) | 3.43 (#7D7769 / #282520) |
| [UI] accent/bg (aktív jelző, gyűrű) | 3 | 6.30 (#9A3716 / #F3F0EA) | 7.69 (#E8916B / #141311) |
| [UI] accent/surface-2 (időzítő-gyűrű sáv) | 3 | 5.65 (#9A3716 / #E9E4DA) | 6.32 (#E8916B / #282520) |
| [UI] focus/bg | 3 | 15.14 (#1C1B18 / #F3F0EA) | 16.32 (#F3F0EA / #141311) |
| [UI] focus/surface-2 | 3 | 13.59 (#1C1B18 / #E9E4DA) | 13.42 (#F3F0EA / #282520) |
| [UI] focus-inverse/inverse-bg | 3 | 15.14 (#F3F0EA / #1C1B18) | 15.14 (#F3F0EA / #1C1B18) |
| [UI] protein/surface-2 (sáv a sínen) | 3 | 5.35 (#2B6648 / #E9E4DA) | 7.95 (#7FCB9E / #282520) |
| [UI] carb/surface-2 | 3 | 4.91 (#7F5A10 / #E9E4DA) | 8.05 (#E2B65A / #282520) |
| [UI] fat/surface-2 | 3 | 5.58 (#6A4A8C / #E9E4DA) | 6.92 (#BFA2E6 / #282520) |
| [UI] accent/inverse-bg (gomb a panelen) | 3 | 7.13 (#E8916B / #1C1B18) | 7.13 (#E8916B / #1C1B18) |


**Megjegyzések:**
- A legkisebb szövegarány: világos `warn/warn-tint` 4,71 és `muted/surface-3` 4,54; ezek határesetek: ne kerüljenek még halványabb felületre.
- **A C-jegyzet figyelmeztetése átvéve:** sötét `muted` surface-3-on 5,19 (a C-ben 4,89): rendben, de felület-emelésnél (surface-4) újra kell mérni.
- Letiltott állapot (nem WCAG-hatókör): `ink` 45% átlátszósággal a `surface`-en 2,83:1 világosban, 4,07:1 sötétben (VERIFIED): ezért a letiltott elem **nem hordoz információt színnel egyedül**, és a „miért letiltott" szöveg külön látható (7.1).

### 3.4 Szöveg fotón: scrim-küszöb (VERIFIED, legrosszabb eset: tiszta fehér fotópixel)

Számítás: `#F3F0EA` szöveg a `#141311` scrim α-val keveredett fehéren; másodlagos szöveg `#BDB6A8`.

| Scrim α | Eredő háttér | Elsődleges szöveg | Másodlagos szöveg |
|---|---|---|---|
| .55 | `#7E7D7C` | 3,61 ✗ | 2,04 ✗ |
| .60 | `#727170` | 4,28 ✗ | 2,42 ✗ |
| .65 | `#666664` | 5,06 ✓ | 2,86 ✗ |
| **.70** | `#5B5A58` | **6,06 ✓** | 3,42 ✗ |
| **.72** | `#565554` | **6,54 ✓** | 3,69 ✗ |
| .75 | `#4F4E4C` | 7,31 ✓ | 4,12 ✗ |
| **.80** | `#434241` | 8,82 ✓ | **4,98 ✓** |

**Szabály:** szöveg fotón csak ott, ahol az effektív scrim-α ≥ .72 (elsődleges szöveg, 6,54:1); másodlagos szöveg fotón csak α ≥ .80 mellett; a gradiens szélénél, ahol az α .72 alá esik, nincs szöveg. A C jegyzet értékeivel egyezik az irány (.55 bukik, .70 megfelel; a számok eltérnek, mert a tokenek mások). Csak a legrosszabb esetre számolt; a pontos eredmény a gradiens helyétől függ (NOT_VERIFIED minden fotóra).

## 4. Tipográfia

**Családok:** `--font-display`: Fraunces (serif, a repó `assets/fonts` változó fájljai, 100–900), tartalék `'Iowan Old Style', Georgia, serif`; `--font`: Manrope (változó 200–800), tartalék `ui-sans-serif, system-ui, …` (a mai `--font`/`--font-serif`, `00-tokens.css:25-26`). A `--font-display` **egyetlen sorban** átállítható Manrope-ra (`--font-display: var(--font)` + súly 800), ha a Fraunces teljesítményköltsége (126 KB, NOT_VERIFIED mért hatás) nem vállalható (08 §4.4/1).

**Szabályok:** serif csak Display és H1 szinten, a receptcímen és a főzési lépésszámon (2 szint + 2 használati hely); minden más Manrope; számok **mindig** Manrope `font-variant-numeric: tabular-nums`; nincs NAGYBETŰS szöveg; `hyphens: auto` + `lang="hu"` a címsorokra és `overflow-wrap: anywhere` a Display/H1-re (hosszú összetett szavak, VF-001 javaslat); sormagasság csak 4 érték: **1,1 / 1,25 / 1,4 / 1,55**; `text-wrap: balance` a címeken, `pretty` a lépésszövegen (a mai `10-base.css:5` már használja a `balance`-t).

### 4.1 Skála (mobil 390 px / asztali ≥1100 px)

| Szerep | Család · súly · betűköz | Mobil px / sormagasság | Asztali px / sormagasság | Token (folyamatos érték 390→1100 px) | Használat |
|---|---|---|---|---|---|
| **Display** | Fraunces 600 · −.02em | 40 / 1,1 | 60 / 1,1 | `--fs-display: clamp(2.5rem, 1.81rem + 2.82vw, 3.75rem)` | főoldali hero, „Jó étvágyat!" |
| **H1** | Fraunces 600 · −.015em | 30 / 1,1 | 40 / 1,1 | `--fs-h1: clamp(1.875rem, 1.53rem + 1.41vw, 2.5rem)` | oldalcím, receptcím |
| **H2** | Manrope 700 · −.015em | 22 / 1,25 | 26 / 1,25 | `--fs-h2: clamp(1.375rem, 1.24rem + .56vw, 1.625rem)` | szekciócím |
| **H3** | Manrope 700 · −.01em | 18 / 1,25 | 20 / 1,25 | `--fs-h3: clamp(1.125rem, 1.06rem + .28vw, 1.25rem)` | kártyacím (nagy), panelcím |
| **H4** | Manrope 700 | 16 / 1,25 | 16 / 1,25 | `--fs-h4: 1rem` | kártyacím (kis), alcím |
| **Body large** | Manrope 400 | 18 / 1,55 | 18 / 1,55 | `--fs-lg: 1.125rem` | receptlépés, felvezető, főzési hozzávalók |
| **Body** | Manrope 400 | 16 / 1,55 | 16 / 1,55 | `--fs-body: 1rem` | törzsszöveg (soha kisebb) |
| **Body small** | Manrope 400–600 | 14 / 1,4 | 14 / 1,4 | `--fs-sm: .875rem` | metaadat, súgó, táblázat |
| **Caption** | Manrope 600 | 13 / 1,4 | 13 / 1,4 | `--fs-cap: .8125rem` | címke, tag, fotó-forrásmegjelölés; **minimum** |
| **Label** | Manrope 700 | 13 / 1,25 | 13 / 1,25 | `--fs-label: .8125rem` | mező-címke, kicker (mondatkezdő nagybetű, nem NAGYBETŰS) |
| **Button** | Manrope 700 | 14 / 1,25 (lg: 16; sm: 13) | 14 / 1,25 (lg: 16; sm: 13) | `--fs-btn: .875rem` | gombfelirat |
| **Numerical data** | Manrope 800 · tabular · −.03em | 32 / 1,1 | 40 / 1,1 | `--fs-num: clamp(2rem, 1.73rem + 1.13vw, 2.5rem)` | KPI-szám (egyenleg, ár) |
| Numerical medium | Manrope 700 · tabular | 20 / 1,25 | 20 / 1,25 | `--fs-num-md: 1.25rem` | kártya-szám, makró-érték |
| **Cook step** | Manrope 700 · −.015em | 28 / 1,25 | 48 / 1,25 | `--fs-cook: clamp(1.75rem, 1.06rem + 2.82vw, 3rem)` | főzési lépésszöveg (a mai: 26→48, 50-catalog-recipe.css:45) |
| **Cook timer** | Manrope 800 · tabular | 56 / 1 | 96 / 1 | `--fs-timer: clamp(3.5rem, 2.13rem + 5.63vw, 6rem)` | főzési időzítő számlap (a mai: 40→72) |
| Tab label | Manrope 700 | 12 / 1,25 | 13 / 1,25 | `--fs-tab: .75rem` | mobil alsó sáv (**szándékos kivétel a 13 px alól**, a mai 11 px helyett: 13-A6) |

A clamp-értékek a mobil (390 px) és asztali (1100 px) pontot illesztik; a köztes méretek folytonosak, nincs további lépcső. A mai ~20 köztes clamp-méret és 12 sormagasság ezzel megszűnik (02 §3). Ellenőrzés: a clamp a megadott két pontban a táblázat értékét adja (kiszámolva: pl. Display 390 px → 40,0 px, 1100 px → 60,0 px).

## 5. Téma-rendszer (világos / sötét)

- **Egy szemantikai rendszer, két érték-készlet.** A `html[data-theme='dark']` blokk **ugyanazokat** a szemantikus neveket definiálja újra (3.2 táblázat); komponens CSS-ben nincs `[data-theme]` szelektor (a mai `.btn-accent:hover` sötét kivétele `#ff946f` hardcode: `20-components.css:9`, ezt a `--accent-hover` váltja).
- **Három beállítás:** Világos / Sötét / Rendszer szerint (03 §5.2: a mai „Light/Noir" ne legyen beállításnév); alapértelmezés: **Rendszer szerint** (`prefers-color-scheme`), mert a mai alapérték „Light" (03 wf22). `color-scheme: light|dark` a natív vezérlők miatt (a mai tokenek már beállítják).
- **`<meta name="theme-color">`** a témához igazítva (02 §2.1: a manifest fix világos; INFERRED, a meta dinamikus kezelését nem néztem).
- **Sötét panelek mindkét témában:** `--inverse-*` tokenek (hero infópanel, banner, toast világosban). Ezzel a hero szövege a fotótól független kontrasztú.
- **Főzési mód:** az app témáját követi (világos = a C „napfényes" változata, sötét = A/C sötét), a fejlécben egy koppintásos váltó (PROPOSED). Alapérték: az app témája; sötét alapértelmezés csak tesztek után (08 §4.4/3).
- **Nyomtatás:** `@media print` a mai szabály szerint (`10-base.css:34`): világos tokenek, nincs navigáció.
- **`forced-colors` / `prefers-contrast: more`:** ma nincs támogatás (13 §4); v2: `@media (forced-colors: active)` alatt a vezérlők kerete `ButtonText`, a fókusz `Highlight`, az ikon-gombok kerete látható; `prefers-contrast: more` alatt `--line` = `--line-strong` és az `--op-disabled` .6 (PROPOSED, nem tesztelt).
- **Képek sötét témában:** nincs képszűrés; a fotó nélküli sáv (`--surface-2`) és a placeholder-ikon `--muted` mindkét témában kontrasztos (5,18 / 5,95).

## 6. Mozgásrendszer

**Tokenek:** `--dur-instant` 80 ms (nyomás-visszajelzés), `--dur-fast` 120 ms (hover, chip, jelölőnégyzet), `--dur-base` 200 ms (modal be, szegmens, kedvenc), `--dur-slow` 320 ms (bottom sheet be, haladás), `--dur-emph` 480 ms (siker-jelzés, főzés lezárása); `--ease` `cubic-bezier(.2, .7, .2, 1)` (belépés/általános; a mai érték), `--ease-in` `cubic-bezier(.4, 0, 1, 1)` (kilépés). A mai `--t-fast/med/slow` 120/200/320 ms és az `--ease` **változatlan marad** (`00-tokens.css:34`), kiegészül a két szélső értékkel.

| Átmenet | Mozgás | Idő · görbe | Megjegyzés |
|---|---|---|---|
| Útvonalváltás (hash) | tartalom `opacity` .0→1, nincs elmozdulás | `--dur-fast` | a fókusz a `main`-re kerül (mai, `app.js:1099` a 13 szerint); a mozgás nem késleltetheti a fókuszt |
| Modal (≥768 px) | `opacity` + `translateY(12px)` + `scale(.98)` → nyugalmi | `--dur-base`, `--ease` | a mai `pop` (`20-components.css:102`); kilépéskor `--dur-fast`, `--ease-in` |
| Bottom sheet (<768 px) | alulról `translateY(100%)` → 0; háttér `opacity` | be `--dur-slow` `--ease`; ki `--dur-base` `--ease-in` | a mai modal egyszerűen „pop"-ol (PROPOSED: tényleges lap-mozgás); húzásra zárás opcionális, a Bezárás gomb kötelező |
| Kedvenc (szív) | kitöltés-váltás + `scale 1→1,18→1`, a szín `--accent` | `--dur-base` | a váltás állapotát `aria-pressed` + toast („Kedvenc") közli; nincs részecske-effekt |
| Főzési lépésváltás | szöveg `opacity` + `translateX(±24px)` az irány felé; haladáscsík-szegmens szélessége tölt | `--dur-base`, `--ease` | a fókusz az új lépésszövegre ugrik azonnal (mai viselkedés, 13 §3) |
| Időzítő futás | gyűrű `conic-gradient`/`stroke-dashoffset` **másodpercenként frissül**, nincs folyamatos tween | – | a szám változik, nem animáció; így reduced-motionnél sincs eltérés |
| Időzítő vége | a gyűrű és a szám 2× `opacity 1→.35→1` impulzus, **max. 1 Hz** (nem több mint 3 villanás/s: WCAG 2.3.1); hang és rezgés (PROPOSED: ma nincs, 03 §3 sor 7); az állapot végleges szöveg+ikon („Lejárt"), nem csak animáció | `--dur-emph` ×2 | a mai `blink` 1 Hz (`50-catalog-recipe.css:49`) |
| Betöltés | skeleton `background-position` csúszó csillanás | 1,2 s, lineáris, ismétlődő | a mai `.skeleton` (`20-components.css:89`); a váz **ugyanazt a helyet foglalja**, mint a tartalom (CLS) |
| Siker | pipa `stroke-dashoffset` rajzolás a toastban / gombban | `--dur-emph` | csak megerősítés; nincs konfetti |
| Gomb nyomás | `scale(.97)` | `--dur-instant` | a mai `.btn:active` (VERIFIED) |
| Fókusz | gyűrű azonnal (nincs átmenet) | 0 ms | a fókusz soha ne késsen |

**`prefers-reduced-motion: reduce`:** (1) a `--dur-*` tokenek 0 ms-ra (a mai megoldás elve: `00-tokens.css:53`); (2) az elmozdulás-alapú átmenetek (`translate`, `scale`) helyett azonnali vagy legfeljebb `opacity` váltás; (3) a skeleton csillanása leáll, a váz állandó `--surface-2` (a mai: `20-components.css:91`); (4) a spinner marad, de lassított (2 s/kör, a mai `is-loading` megoldás); (5) az időzítő-lejárat **nem villog**: statikus `--err` szín + ikon + „Lejárt", a hang/rezgés a felhasználói beállítás szerint; (6) nincs `scroll-behavior: smooth`. **Alapszabály:** a mozgás sosem az egyetlen információhordozó.

## 7. Komponens-specifikációk

Minden blokk mezői: **Cél · Anatómia · Méretek · Tipográfia · Színek (tokenek) · Állapotok · Interakció · Reszponzív · Akadálymentesség · Tartalmi szabályok · Példa · Anti-minta.** A szövegmintákat (példák) a magyar UX-útmutató (8.) szerint írtam; a mai komponensekre a forrásfájl:sor hivatkozik.

### 7.1 Gombok

- **Cél.** Művelet indítása. Szerepek: **Elsődleges** (accent kitöltés; **egy darab nézetenként**), **Másodlagos** (kontúr), **Csendes** (átlátszó), **Veszélyes** (err kontúr; kitöltött csak megerősítő párbeszédben). Ez rögzíti a 02 §6/6.1 hiányzó szabályát (ma `btn-primary` sötét és `btn-accent` terrakotta ugyanazon a képernyőn: `recept/390x844/light.webp`).
- **Anatómia.** [ikon 20 px] + felirat (ige + tárgy) + opcionális betöltés-jelző; ikon-felirat köz `--s2`.
- **Méretek.** `lg` 52 px (mobil CTA; 56 asztalon is 48), `md` 44 px (alap; asztalon 40), `sm` 36 px (asztali másodlagos), `cook` 64 px (főzési mód; 72 px asztalon); vízszintes belső `--s4` (lg: `--s6`); sugár `--r-md`; **min. szélesség** nincs, de a gomb nem törhet két sorba (szöveg hosszkorlát: lásd tartalmi szabály).
- **Tipográfia.** Button (14 px, lg: 16, sm: 13), 700.
- **Színek.** Elsődleges: `--btn-bg: var(--accent)`, `--btn-fg: var(--on-accent)`; hover `--accent-hover`, pressed `--accent-press`. Másodlagos: háttér `--surface`, keret `--line-strong`, szöveg `--ink`; hover `--surface-2`. Csendes: háttér átlátszó, szöveg `--ink-2`; hover `--surface-2`. Veszélyes: szöveg+keret `--err`. Kiválasztott (toggle, `aria-pressed=true`): háttér `--ink`, szöveg `--bg` (a mai `.btn[aria-pressed=true]`, `20-components.css:14`).
- **Állapotok.** alap · hover · fókusz (gyűrű 2+2 px `--focus`, offset a `--bg`-vel) · nyomott (`scale(.97)`) · letiltott (`--op-disabled`, `aria-disabled`, **és látható ok** a gomb alatt/mellett) · betöltés (spinner a felirat helyén vagy előtt, a gomb szélessége állandó, `aria-busy=true`, kattintás tiltva; a mai `.is-loading`, `20-components.css:15`).
- **Interakció.** Egy kattintás = egy művelet; a hosszú művelet betöltést mutat; a veszélyes művelet megerősítést kér (de a „Kamra ürítése" és „Hét ürítése" azonos megerősítési szintet kapjon: 03 §5.4 következetlenség).
- **Reszponzív.** Mobilon az elsődleges CTA teljes szélességű vagy a ragadós műveletsorban; asztalon tartalom-szélességű.
- **Akadálymentesség.** Natív `<button>`/`<a>`; a hozzáférhető név **tartalmazza** a látható feliratot (2.5.3: a „Még" gomb hibája, 13-A1); célméret ≥ 44 px; kontraszt lásd 3.3 (on-accent/accent 7,16 / 7,85).
- **Tartalmi szabályok.** Ige + tárgy, ≤ 3 szó: „Főzés indítása", „Hozzáadás a tervhez", „Lista másolása". Nincs önálló „Mentés" (kedvenc = „Kedvenc", fájl = „Biztonsági mentés": 03 §6/2).
- **Példa.** Receptoldal: [Főzés indítása] (elsődleges) + [Tervbe] [Listára] (másodlagos) + [Kedvenc] (ikon-gomb).
- **Anti-minta.** Két elsődleges gomb egy nézeten; sötét kitöltött „primary" a fő CTA mellett; gomb, ami csak ikon, `aria-label` nélkül; letiltott gomb magyarázat nélkül (pl. szerveres funkció: „A felhős funkciók ebben a verzióban még nem érhetők el.").

### 7.2 Ikon-gomb

- **Cél.** Ismert, egyértelmű műveletek (kedvenc, bezárás, keresés, téma, törlés). Csak akkor ikon-gomb, ha az ikon egyértelmű, különben szöveges gomb.
- **Anatómia.** 24 px ikon (Lucide, 1,75 vonal) egy négyzetes/kerek tárolóban.
- **Méretek.** 44×44 px (alap), 40 px vizuális + 44 px találati terület fotón (`::after`; A prototípus 40 px-es fotó-gombja a találati területtel egészül ki), 48 px a főzési módban (C), 36 px asztali sűrű sorban (≥24 px: 2.5.8).
- **Színek.** Keret `--line-strong`, háttér `--surface`; **fotón**: tömör `--surface` háttér + `--shadow-1`, nincs átlátszó háttér (a szöveg/ikon kontrasztja nem függhet a fotótól); aktív (kedvenc): ikon `--accent`, kitöltött forma.
- **Állapotok.** mint a gomb; `aria-pressed` a kapcsolható ikonon.
- **Akadálymentesség.** `aria-label` kötelező, és kapcsolónál **az állapot nem a címke**, hanem az `aria-pressed` („Kedvenc" + pressed); tooltip nem az egyetlen név.
- **Tartalmi szabályok.** A címke a művelet neve („Kedvenc", „Bezárás", „Keresés").
- **Anti-minta.** Dupla szív-gomb egy kártyán (03 wf04); ikon-gomb a fotón átlátszó háttérrel.

### 7.3 Input és kereső

- **Cél.** Szöveg/szám bevitel, kereső.
- **Anatómia.** Címke (felül, mindig látható) · mező · súgó · hibaüzenet (ikon + szöveg) · opcionális kiegészítő (egység, törlés-gomb). A placeholder **nem helyettesíti** a címkét (Pro kereső placeholder nélkül: 02 §6).
- **Méretek.** Mező 44 px (`--h-control`), kereső 52 px (`--h-control-lg`), sugár `--r-md`, belső `--s3` (kereső: bal oldalt 42 px az ikonnak), textarea min. 96 px. A mai: `20-components.css:28-32`.
- **Tipográfia.** Body 16 px (**nem kisebb**: iOS nagyítás elkerülése, INFERRED), címke Label 13/700 `--ink-2`, súgó Body small `--muted`, hiba Body small `--err` + ikon.
- **Színek.** Keret `--line-strong` (3,50:1), háttér `--surface`, fókusz: gyűrű + keret `--focus`; hiba: keret `--err` 2 px + ikon + szöveg.
- **Állapotok.** alap · hover (keret `--ink-2`) · fókusz · kitöltve · hiba · letiltott · csak olvasható.
- **Interakció.** Kereső: gépelés közben **debounce 150 ms** és a találatszám `aria-live=polite` régióban (a mai: nincs debounce, minden billentyűre teljes újrarenderelés: 14 §4); az **ikon-gombról érkezve a fókusz a mezőre kerül** (03 wf02: ma a `main`-re); „Törlés" gomb a kitöltött keresőben; Esc törli.
- **Reszponzív.** Teljes szélesség mobilon; asztalon a tartalom-oszlop szélessége, a kereső max. `--w-narrow`.
- **Akadálymentesség.** `<label for>` vagy `aria-labelledby`; hiba `aria-describedby` + `aria-invalid`; automatikus kitöltés-attribútumok (`autocomplete`) ahol van; szám-mezőkön `inputmode`.
- **Tartalmi szabályok.** Placeholder példa, nem utasítás: „Étel, konyha vagy alapanyag". Hibaüzenet: mi a hiba + hogyan javítható: „Adj meg 1–720 közötti egész percet." (nem csak toast: 03 §5.4).
- **Példa.** Időzítő-perc mező: címke „Perc", érték 12, hibánál a mező alatt a javítási szöveg.
- **Anti-minta.** Csak placeholder-címke; hiba kizárólag toastban; 1000 elemű natív `<select>` (03 wf15; helyette kereshető választó 7.4).
- **Adag-léptető (PROPOSED kiegészítés).** `[−] 2 adag [+]` 44 px gombok, a szám **szerkeszthető** mező is (a ±0,25 lépés 2,25→4,25 között 8 koppintás: 03 §2.4); gyors-érték chipek (1, 2, 4).

### 7.4 Választók és kapcsolók

- **Cél.** Jelölőnégyzet (több választás), rádió (egy a sokból), kapcsoló (azonnali be/ki), legördülő/kereshető választó, chip (szűrő-kapcsoló).
- **Anatómia / méretek.** Jelölőnégyzet/rádió: 22 px vizuális elem **a 44–56 px magas, egész soron kattintható `<label>`-ben** (a mai megoldás: 22 px elem 48 px-es címkében, 13 §3 VERIFIED: a találati felület 306×48); kapcsoló: 44×26 px sín, 22 px gomb; chip: 40 px magas, `--r-pill`, belső `--s3`; kereshető választó (combobox): mező 44 px + lista (max. 8 látható sor, 44 px/sor, virtuális/lapozott 1000 elemnél).
- **Tipográfia.** Body 16 (sor), chip: 14/600.
- **Színek.** Kijelölt jelölőnégyzet: `--accent` kitöltés + `--on-accent` pipa; keret `--line-strong` (3:1); chip alap: `--surface`, keret `--line-strong`; **chip kijelölt**: `--ink` háttér + `--bg` szöveg **és pipa-ikon** (nem csak szín); kapcsoló be: `--accent` sín + ikon/„Be" felirat.
- **Állapotok.** nincs · hover · fókusz · kijelölt · részleges (`indeterminate`) · letiltott · hiba.
- **Interakció.** A sor egésze a célfelület; a chip-sor vízszintesen görgethető, **vizuális jelzéssel** (széli halványítás/`mask-image`; 02 §6 szűrők: levágott „Fotós rece…", nincs görgetésjelző); a kereshető választó billentyűzettel: nyíl fel/le, Enter, Esc (ARIA combobox mintázat).
- **Reszponzív.** Mobilon a legördülő natív `<select>` marad rövid listánál (≤ 12 elem), hosszúnál alsó lapban keresős lista; asztalon popover.
- **Akadálymentesség.** Natív `input[type=checkbox|radio]` stílusozva; kapcsolónak `role=switch` + `aria-checked`; chip `aria-pressed`; a címke látható szövege egyezik a névvel.
- **Tartalmi szabályok.** A kapcsoló felirata az állapotot **nem** ismétli („Hangparancs", nem „Hangparancs be").
- **Példa.** Kamra: kereshető alapanyag-választó „Alapanyag keresése" + „Alapkészlet hozzáadása" gyorsművelet (03 wf10: 10 alapanyag ≈ 20 interakció).
- **Anti-minta.** 22 px-es célfelület címke nélkül; 1000 jelölőnégyzet egy oldalon (profil/kamra: 45 000 px, 02 §5); natív `<input type=date>` formázatlanul (02 §8).

### 7.5 Fülek és szegmentált vezérlők

- **Cél.** **Fülek** (`role=tablist`): egy oldal egyenrangú paneljei (Hozzávalók / Elkészítés / Tápérték). **Szegmentált vezérlő**: ugyanazon adat nézetei vagy egy terület almenüje mobilon (Terv: Hét / Lista / Napló; Konyha: Készlet / Időzítők / Saját étel; Nap / Hét / Naptár) — ez a 07 A modell **mobil almenü-megoldása** (N2).
- **Anatómia.** Szegmentált: sín `--surface-2` (sugár `--r-md`, belső 3 px) + szegmensek (`--r-sm`); kijelölt szegmens `--surface` + `--shadow-0`, **kiemelt keret `--bw-hair` `--line-strong`** és félkövér szöveg (nem csak háttérszín). Fül: szöveg + alatta 2 px vonal `--accent` az aktívnál.
- **Méretek.** Szegmens 36 px (asztal) / 40 px (mobil); 3–4 elemig; teljes szélességű mobilon; a fül magassága 44 px.
- **Tipográfia.** Button 14/700; szám-jelvény Caption.
- **Színek.** Aktív szöveg `--ink`, inaktív `--ink-2`; hover `--surface-3` a szegmensen.
- **Állapotok.** inaktív · hover · fókusz · aktív · letiltott.
- **Interakció.** Nyilak váltanak a fülek közt (roving tabindex), a panel azonnal vált; az állapot az URL-ben (`#/terv/lista`) megmarad, vissza gombbal kezelhető (INFERRED a hash-útvonalakból).
- **Reszponzív.** 5+ fül mobilon görgethető fülsor; szegmentált ≤ 4 elem.
- **Akadálymentesség.** `role=tablist/tab/tabpanel`, `aria-selected`, `aria-controls`; szegmentált, ha útvonalat vált, linkek `aria-current=page`.
- **Tartalmi szabályok.** Rövid főnevek, ≤ 12 karakter („Hét", „Lista", „Napló").
- **Anti-minta.** 5+ szegmens; a váltás elveszíti a görgetési pozíciót vagy a szűrőt; fül használata navigációra tab-bar helyett.

### 7.6 Recept-, ital- és alapanyag-kártya

- **Cél.** Egy elem bemutatása a listákban: gyors döntés (mi ez, mennyi idő, mennyire illik hozzám) és egy koppintásos belépés.
- **Variánsok.** (1) **Fotós kártya** (alap, ha van fotó); (2) **Fotó nélküli kártya** (7.18); (3) **Kompakt sor** (terv, lista, keresési találat: 64 px-es 1:1 bélyeg vagy ikon + két sor szöveg); (4) **Sín-kártya** (vízszintes sín: `min(62vw, 232px)` szélesség, a mai `.rail > .rc`, `40-cards-home.css:30`); (5) **Ital-kártya** (mint a recept, a „kcal" helyett az alkohol-jelölés és a fő alapanyag); (6) **Alapanyag-csempe** (alapanyag-ismertető; 40 px-es avatar + név + kategória).
- **Anatómia (fotós).** Média (`--ar-card` 4/3, `--r-md` sarok) · kedvenc ikon-gomb a média jobb felső sarkán (40 px, tömör háttér) · cím (H4, max. 2 sor, `line-clamp`) · metasor: konyha · idő (Body small `--muted`) · **legfeljebb 3 adat**: idő, kcal, fehérje (A elv: „kártyán legfeljebb 3 adatsor") · opcionális jelvény (Tag, 7.19: „Kamrából", „Szezon").
- **Méretek.** Szélesség a rácsé (2/3/4 oszlop); a teljes kártya egy `<a>` (≥ 44 px bármely irányban); a kedvenc külön 44 px találati terület.
- **Tipográfia.** Cím H4 (Manrope 700, 16/1,25); meta Body small; **hosszú receptnevek** 2 sorra vágva `…`-tal, a teljes név a `title`/részletben és a `aria-label`-ben.
- **Színek.** `--card-bg: var(--surface)`, `--card-border: var(--line)` (1 px), nincs árnyék; hover: keret `--line-strong`, ne emelkedjen.
- **Állapotok.** alap · hover · fókusz (gyűrű a teljes kártyán) · nyomott (`--surface-2`) · kedvenc (ikon kitöltve) · betöltés (skeleton azonos arányokkal).
- **Interakció.** A kártya megnyitja a részletet; a kedvenc külön művelet (nem nyit); hosszú nyomás nincs. **A rács a fotós recepteket előre rangsorolja** (mai viselkedés, 12 §1), és a hosszú lista **lapozott/szakaszos** (nem 600 kártya egyszerre: a Bár 13 231 DOM-elem, 14 §2; VF-002).
- **Reszponzív.** 2 oszlop mobilon (≥360 px; 1 oszlop <360), 3 (≥600), 4 (≥1440); asztalon a hero-kártya kétoszlopos.
- **Akadálymentesség.** A kártya neve = a recept neve + meta; a fotó **alt**: a mai `alt=""` (dekoratív) elfogadható kártyán, mert a név ott van szövegben (12 §2), de a **receptlap hero-képén** javasolt informatív `alt` (adatbővítés, 13-A7); a jelvény szöveg is.
- **Tartalmi szabályok.** Nincs hamis fotó (a kép illusztráció: a receptlapon a „Fotó: szerző, licenc, Wikimedia Commons. A kép illusztráció, az étel ettől eltérhet" sor marad, `app.js:487` a 12 szerint); az ital-kártya **bélyegképet** használjon (ma teljes méretű képet tölt: 14 §3; PROPOSED `t/` változat generálása a 32 italképhez).
- **Példa.** „Moqueca – brazil kókuszos halragu · Brazil · 30 perc · 473 kcal · 39 g fehérje".
- **Anti-minta.** 4+ adatsor a kártyán; árnyék + keret + háttér együtt; a kártyán belül két teljes értékű elsődleges gomb; WRONG_DISH vagy LOW_QUALITY kép (12 §4) kiemelt kártyán; kép szöveggel átfedve scrim nélkül.

### 7.7 Dashboard-widget

- **Cél.** Egy összegző adat gyors áttekintése (Mai egyenleg, Következő étkezés, Futó időzítők, Hűtőkészlet, Heti költség).
- **Anatómia.** Fejléc (H3 + opcionális jelvény „Minta adat" csak a prototípusban + „Kezelés" link) · fő adat (Numerical data) + egység (Caption) · vizualizáció (gyűrű/sáv) · alsó művelet (max. 1). Az `.stat` csempe egyesítendő egy komponensbe (a mai főoldal/terv/konyha/Pro eltérő padding-gel: 02 §6).
- **Méretek.** Panel: `--r-lg`, belső `--s5` (mobil `--s4`); csempe: min. 150 px; bento: 2 oszlop mobilon, 4 oszlop ≥1440 (A prototípus).
- **Tipográfia.** Cím H3; szám Numerical data (32→40) vagy `--fs-num-md` (20); egység Caption `--muted`.
- **Színek.** `--surface`, keret `--line`; makró-sáv: protein/carb/fat a **sínen** `--surface-2` (≥4,91:1 világosban, 3.3 `[UI]` sorok), a felirat és az érték **mindig** a sáv mellett (szín + felirat + szám); túllépés: `--warn` ikon + szöveg („120 g fölött").
- **Állapotok.** üres („Még nincs adat" + művelet) · betöltés (váz) · hiba (7.14) · adat.
- **Interakció.** A widget egésze vagy egyetlen „Részletek" link vezet a forrás-nézetbe; nincs beágyazott szerkesztés.
- **Reszponzív.** Mobilon egy oszlop, a Mai egyenleg a hero alatt; asztalon jobb oldali ragadós sáv (A: `Mai egyenleg`; C: `Folytatás`, `Időzítők`).
- **Akadálymentesség.** A gyűrű/sáv `role=img` + szöveges alternatíva („1 240 a 2 000 kcal-ból") **vagy** `role=progressbar` értékkel; az érték ne csak a vizualizációban legyen.
- **Tartalmi szabályok.** „Napi kalória" a „Mai egyenleg" helyett (03 §5.3: pénzügyi metafora; PROPOSED, lektorálandó); mértékegység nem törhető szóközzel („1 240 kcal").
- **Példa.** „Napi kalória: 1 240 / 2 000 kcal · Fehérje 78 / 160 g".
- **Anti-minta.** Több hero-méretű csempe egy képernyőn; diagram felirat nélkül; kitalált minta-adat éles felületen (a prototípusban „Minta adat" jelölés kötelező volt).

### 7.8 Navigáció

**Mobil alsó sáv.**
- **Cél.** Az 5 fő terület (Ma · Receptek · Terv · Konyha · Még; 07 A modell, PROPOSED) állandó elérése.
- **Anatómia.** Ikon (22–24 px) + címke; az aktív: `--ink` címke + ikon `--accent` + 2×20 px `--accent` vonal (A prototípus), nem csak színváltás.
- **Méretek.** Magasság 56 px + `--safe-b`; elem ≥ 48 px magas, ≥ 64 px széles 320 px-en (5 elem).
- **Tipográfia.** Tab label 12/700 (a mai 11 px helyett: 13-A6).
- **Színek.** Háttér `--surface` (96% + `backdrop-filter` ma: `30-shell.css:13`; v2: **tömör `--surface`**, mert a C prototípus is kerüli a blurt teljesítmény miatt: DOCUMENTED_ONLY, és a 14 audit nem mért blur-költséget → a döntés INFERRED); felső keret `--line`; inaktív `--muted` (6,28:1 a surface-en).
- **Állapotok.** alap · aktív (`aria-current=page`) · fókusz · nyomott (ikon `scale(.88)`, mai) · jelvény (pont, pl. lejáró készlet a Konyha tabon: PROPOSED).
- **Interakció.** Az aktív tabra koppintás görget a lap tetejére; váltáskor a fókusz a `main`-re kerül (mai, VERIFIED a 13-ban).
- **Reszponzív.** Csak <768 px; ≥768 px oldalsáv.
- **Akadálymentesség.** `<nav aria-label="Fő navigáció">`; a „Még" gomb **látható szövege a név eleje**: `aria-label="Még: további funkciók"` vagy az `aria-label` elhagyása (13-A1: label-content-name-mismatch, 44 útvonalon); `html { scroll-padding-bottom: calc(var(--tabbar-h) + var(--safe-b) + 12px) }` mobilon, hogy a fókusz ne csússzon a sáv alá (13-A2, 2.4.11).
- **Tartalmi szabályok.** Egy szavas címkék, egyezés a nav ↔ `document.title` ↔ h1 között (03 §6/5).
- **Anti-minta.** Külön kiemelt (accent-színű) AI-tab, amíg az AI helyi szabálymotor (`tabbar-ai`, `30-shell.css:20`; 01 §1/7: a hierarchia nagyobbat ígér); 6. elem; tab, ami csak mobilon létezik.

**Asztali oldalsáv.**
- **Cél.** Ugyanaz az 5 elem + „Gyorsan" csoport (Bevásárlólista, Időzítők, Napló: A prototípus) + téma/profil; **nem tud többet, mint a mobil** (07 elv 4).
- **Méretek.** 84 px ikonsáv 768–1099 px, 248 px teljes ≥1100 px (mai: `00-tokens.css:51-52`); elem 40 px magas, belső `--s2`; ragadós, teljes magasság.
- **Tipográfia.** Body small 14/600; csoportfejléc Caption `--muted` (nem NAGYBETŰS).
- **Színek.** Háttér `--bg`, jobb oldali `--line`; aktív: `--surface-2` háttér + `--ink` + accent ikon; hover `--surface-2`.
- **Akadálymentesség.** `<nav aria-label>`, `aria-current=page`; a skip-link („Ugrás a tartalomra") az első fókuszálható elem (mai, VERIFIED 13 §1); az ikonsávon az elem neve `aria-label`-ben és tooltipben.
- **Tartalmi szabályok.** Az aktív terület almenüje (Terv: Hét/Lista/Napló) alatta, behúzva.
- **Anti-minta.** Az oldalsáv, ami több funkciót ér el, mint a mobil tabsor + Még lap.

**Még lap és appbar.** A „Még" **csoportosított lista** (Vendégek · Italok · Tanulás · Profi eszközök · Magazin · Minden funkció), nem 9 egyforma csempe (07 §5 A modell); sheet 7.9 szerint. Appbar: monogram + wordmark, keresés, téma, profil; 52 px; a keresés ikon a mezőre fókuszál (7.3).

### 7.9 Modal és bottom sheet

- **Cél.** Modal: rövid, kötelező döntés vagy önálló feladat (Tervhez adás, alapanyag-részlet, megerősítés). **Bottom sheet** (mobil): kontextuális választás, szűrők, „Még" lap, nem-kritikus feladat. **Teljes képernyős mód**: csak a Főzési mód (7.16).
- **Anatómia.** Natív `<dialog>`; fejléc (ragadós: cím H3 + Bezárás ikon-gomb) · tartalom (görgethető) · lábléc (ragadós műveletsor: másodlagos balra, elsődleges jobbra; mobilon teljes szélesség egymás alatt). Sheet: fogantyú (36×4 px, `--line-strong`, **dekoratív**, a bezárás gombbal párosítva).
- **Méretek.** Modal `min(640px, 100vw − 24px)`, max. magasság `min(86dvh, 860px)` (a mai: `20-components.css:99`), sugár `--r-lg`; sheet: szélesség 100% (<768) / `min(560px, 100vw)`, felső sarkok `--r-lg`, max. 86dvh; belső `--s5`; biztonsági sáv `--safe-b`.
- **Tipográfia.** Cím H3; törzs Body; lábléc gombok Button.
- **Színek.** `--surface`, `--shadow-2`, háttér `--scrim-modal`; sötét témában keret `--line`.
- **Állapotok.** nyitás · nyitva · zárás; a háttér-tartalom `inert`.
- **Interakció.** Nyitáskor a fókusz a címre/első mezőre (főzési módban a lépésszövegre, mai); Esc és a háttér-koppintás zár (kivéve nem mentett szerkesztésnél: megerősítés); zárás után a fókusz a kiváltó elemre tér vissza (mai, VERIFIED 13 §3); a hátsó görgetés zárolva (`overscroll-behavior: contain`, mai).
- **Reszponzív.** <768 px: alsó lap; ≥768 px: középre igazított modal. Rövid viewporton (landscape, <520 px magas) a lábléc nem tapad (mai szabály: `50-catalog-recipe.css:57` a főzési módra).
- **Akadálymentesség.** `aria-labelledby` a címre; a görgethető belső régió (pl. `.ing-detail`) **fókuszálható** (`tabindex=0`, `role=region`, `aria-label`) vagy a modál maga görgessen (13-A3: `scrollable-region-focusable`, Akadémia-alapanyag modal).
- **Tartalmi szabályok.** Cím = a művelet tárgya („Tervhez adás"); a gomb a következményt nevezi („Hozzáadás"); megerősítés: mi történik + ellenkezője nem lehet: „Kamra ürítése? 23 tétel törlődik."
- **Példa.** Tervhez adás: Nap · Étkezés · [Hozzáadás] · [Mégse].
- **Anti-minta.** Modal a modalban; háromféle dialógus-sablon (`dlg-h/dlg-b`, `more-grid`, fotódialógus: 02 §6 → egyesítendő); a modalban futó, nem visszavonható művelet megerősítés nélkül.

### 7.10 Toast és figyelmeztetés

- **Toast.** **Cél:** egy művelet visszaigazolása, ha nincs inline jele. **Anatómia:** ikon (siker/info) + egy mondat + opcionális **művelet** („Visszavonás") + (nem kötelező) bezárás. **Méretek:** max. `min(92vw, 460px)`, belső `--s3 --s4`, sugár `--r-md`. **Színek:** világos téma `--inverse-bg` + `--inverse-ink` (akcentus-gomb `--inverse-accent` 7,13:1); sötét téma `--surface-3` + `--ink` (11,69:1), akció-link `--accent` (5,50:1 a surface-3-on), `--shadow-1` + `--line`. **Időtartam:** 3,5 s szöveg-csak, **7 s ha van művelet**, és hover/fókusz alatt szünetel (a mai fix 2,6 s, `app.js` toast; WCAG 2.2.1 időkorlát: INFERRED, nem teljes elemzés). **Pozíció:** a tabbar és a ragadós műveletsor **fölött** (`bottom: calc(var(--tabbar-h) + var(--safe-b) + var(--sticky-actions-h, 0px) + var(--s4))`; asztalon jobb alul): így **nem takarja a CTA-t** (VF-009: ma a tabbar fölött középen az alatta lévő gombokat eltakarja). **A11y:** `role=status` + `aria-live=polite` (a mai toast `aria-live`: 13 §1); hibánál `role=alert`. **Egyszerre egy**, a következő a régit váltja. **Tartalom:** múlt idejű, E/3, ≤ 1 mondat: „Menü mentve.", „Kedvenc.", „Törölve. [Visszavonás]" (03 §6/1, /11).
- **Inline figyelmeztetés (banner/callout).** **Cél:** tartós, a kontextushoz kötött üzenet (offline, nem mentett adat, szerver hiánya, allergén-szűrés tájékoztatás). **Anatómia:** ikon + cím (opcionális) + szöveg + opcionális művelet; színes **bal sáv 4 px + tint háttér**. **Színek:** `--ok/--warn/--err/--info` szöveg+ikon a `*-tint` háttéren (≥4,71:1, 3.3). **Állapot:** elvethető (×) vagy tartós. **Offline-jelzés** (VF-012: ma nincs): „Offline vagy: a mentett receptek elérhetők, a képek részben hiányozhatnak." (PROPOSED). **Anti-minta:** színnel egyedül jelzett állapot; hosszú hiba toastban; „Szerver nincs bekötve" fejlesztői szöveg (03 §5.3).

### 7.11 Folyamatjelző

- **Cél.** Haladás, várakozás: **lineáris sáv** (makró, költség), **lépés-szegmensek** (főzés: 4 szegmens, C/A), **gyűrű** (időzítő, kcal), **spinner** (határozatlan).
- **Méretek.** Sáv 6–8 px magas (`--r-pill`), szegmens 4–5 px + 4 px köz; gyűrű 132 px (főzés mobil), 48–56 px (widget), vonal 8–10 px; spinner 16–20 px.
- **Színek.** Sín `--surface-2`, kitöltés `--accent` (főzés: kész szegmens `--ink`, aktuális `--accent`: a mai `.cook-seg`, `50-catalog-recipe.css:43`); az adatszínek 7.7 szerint. Nem-szöveges kontraszt ≥ 3:1 a sínen (5,65:1 az accent/surface-2).
- **Állapotok.** határozott (érték) · határozatlan (spinner) · kész · hiba (`--err`).
- **Interakció.** Nem interaktív; a lépés-szegmensek tájékoztatnak (nem ugrógombok), a főzési lépésre a lista gomb (asztalon a bal oldali lépéslista) ugrik.
- **Akadálymentesség.** `role=progressbar` + `aria-valuenow/min/max` + szöveges érték (a mai főzési mód `progressbar` + `#chef-status`: 13 §3, VERIFIED); a határozatlan `aria-busy` a régión.
- **Tartalmi szabályok.** Mindig mellette szám vagy szöveg („2. lépés / 4", „1 240 / 2 000 kcal").
- **Anti-minta.** Csak szín jelzi a haladást; végtelen spinner időkorlát nélkül (7.14 hiba-állapot).

### 7.12 Táblázat

- **Cél.** Összehasonlítható, soros-oszlopos adat (Pro: food cost, allergénmátrix).
- **Anatómia.** `<caption>` · fejléc (ragadós) · sorok · számoszlopok jobbra igazítva `tabular-nums` · opcionális összegző sor.
- **Méretek.** Sor 44 px (kényelmes), 36 px (sűrű asztali); cella belső `--s3`.
- **Tipográfia.** Body small 14; fejléc 14/700 `--ink-2`.
- **Színek.** Keret `--line`, fejléc `--surface-2`, páros sor-sáv nincs (hajszálvonal); hover sor `--surface-2`.
- **Állapotok.** alap · hover · fókusz (görgetési régió) · rendezett (ikon + `aria-sort`) · üres (7.14).
- **Reszponzív.** Mobilon vízszintes görgetés a `.table-wrap`-ban **jelzéssel** (széli árnyék/„tovább" jel) és ragadós első oszloppal; 5+ oszlop esetén kártya-lista nézet (PROPOSED: a Pro 390 px-es viselkedését nem vizsgáltam, NOT_VERIFIED: 02 §6).
- **Akadálymentesség.** A görgethető régió `tabindex=0`, `role=region` + **egyedi** `aria-label` táblázatonként („Beszállítói árak, görgethető"), nem két azonos („landmark-unique": 13-A5); `<th scope>`; billentyűzettel görgethető.
- **Tartalmi szabályok.** Mértékegység a fejlécben; „—" üres cellára; Ft: „12 500 Ft".
- **Anti-minta.** Táblázat elrendezésre; oszlopfejléc nélküli számtáblázat; színnel egyedül jelzett különbség.

### 7.13 Szűrők

- **Cél.** Katalógus szűkítése (Receptek: étkezés, idő, rendezés, kamra, „legfeljebb 2 alapanyag hiányzik", kollekciók).
- **Anatómia.** **Gyors chip-sor** (Összes · 20 percen belül · Fehérjedús · …) + **„Szűrők és rendezés"** kinyitó (aktív-szám jelvénnyel: `1 aktív`) + **eredményszám** + „Szűrők törlése".
- **Méretek.** Chip 40 px (7.4); kinyitó 44 px; mobilon a teljes szűrőpanel **alsó lapban** (7.9) „Eredmények mutatása (153)" gombbal.
- **Színek.** Aktív chip `--ink` háttér + pipa; jelvény `--accent-tint` + `--accent`.
- **Állapotok.** alap · aktív · nulla találat (7.14) · betöltés.
- **Interakció.** Az aktív-jelvény **minden** szűrőt számol (03 wf03: ma nem); a szűrés közben a **görgetési pozíció megmarad**; „Szűrők törlése" mindig elérhető; keresés-gépelés debounce 150 ms (7.3).
- **Reszponzív.** Mobilon chip-sor + egy gomb, asztalon egy sorban a rendezéssel.
- **Akadálymentesség.** `role=group` + `aria-label="Szűrők"`; az eredményszám `aria-live=polite`; a kinyitó `aria-expanded`.
- **Tartalmi szabályok.** „153 találat"; „Nincs találat. Szűrők törlése" + javaslat (03 wf02).
- **Anti-minta.** Alapból összecsukott, számolatlan szűrők; találat nélkül hónapokra elrejtve a „Törlés"; a konyha-sín, ami nulla találatnál elnyomja az üzenetet (02 §5 fold).

### 7.14 Üres, betöltő és hibaállapotok

Közös felépítés: **ikon (24–36 px, `--muted`) · cím (H3) · magyarázat (Body, `--ink-2`) · egy elsődleges művelet**; a szöveg a 8. szakasz sablonját követi.

| Állapot | Mikor | Megjelenés | Szöveg-példa |
|---|---|---|---|
| **Üres (első használat)** | nincs adat | ikon + cím + 1 CTA, nem büntetés | „Még nincs terved." [Töltsd ki a hetet] |
| **Üres (szűrés)** | 0 találat | a szűrősor megmarad, alatta az üzenet **a fold fölött** | „Nincs találat a „zzzxq" keresésre." [Szűrők törlése] |
| **Betöltő (váz)** | adat/kép töltődik | skeleton a végleges elrendezés méretével (CLS ≈ 0: a mai mért 0–0,006, 14 §1); >1 s után szöveges jelzés | – |
| **Hiba (adat)** | betöltés/mentés sikertelen | ikon `--err`, + **mi történt + mi nem veszett el + mit tehetsz** | „Nem sikerült menteni. A böngésző tárhelye megtelt. Ments biztonsági másolatot, majd szabadíts fel helyet." |
| **Nem található** | ismeretlen recept/útvonal | cím + „Vissza a receptekhez" | „Nincs ilyen recept." (a mai jó minta); **az ismeretlen útvonal ne essen csendben a főoldalra** (02 §6) |
| **Offline** | nincs hálózat | tartós inline banner (7.10) | „Offline vagy…" |
| **Letiltott funkció** | szerver nincs bekötve | a funkció **nem látszik** vagy magyarázott állapot, nem sok letiltott gomb (03 wf19) | „A felhős funkciók ebben a verzióban még nem érhetők el." |

- **Akadálymentesség.** Hibánál `role=alert` vagy fókusz a hiba-szövegre; üres állapot `role=status`-szal, ha dinamikusan jelenik meg.
- **Anti-minta.** Hamis üres-állítás (Konyha: üres tervnél „A heti tervhez minden megvan": 03 §5.4); hibás üres-linkek (lista üres → „Ugrás a heti tervhez" a kezdőlapra: 03 N8); üres állapot elsődleges művelet nélkül.

### 7.15 Időzítő

- **Cél.** Egyetlen, tartós időzítő-szolgáltatás (`endsAt` alapú, több időzítő), amelyet a főzési mód és a Konyha **ugyanúgy** mutat (03 §3 sor 7, N5: ma két rendszer, a konyhai memóriában vész el).
- **Variánsok.** (1) **Főzési időzítő-kártya**: gyűrű + nagy számlap + név + „Időzítő törlése" (C); (2) **Konyhai időzítő-sor**: név · hátralévő idő (Numerical medium, `--accent` futva) · gyors gombok (5/10/15 perc); (3) **Globális mini-sáv** minden oldalon, ha fut időzítő (PROPOSED; a tabbar fölött/oldalsávban).
- **Méretek.** Gyűrű 132 px (mobil főzési mód), 180 px (asztali); számlap `--fs-timer` 56→96 px; sor 56 px; gyors gombok 40–44 px.
- **Tipográfia.** Numerical (Manrope 800, tabular); név Body small `--muted`; a kiemelt időtartam a lépésszövegben **félkövér + `--accent`** (nem csak szín: a félkövér megkülönbözteti).
- **Színek.** Sín `--surface-2`, futó kitöltés `--accent`, szünet `--muted`, lejárt `--err` + ikon + „Lejárt".
- **Állapotok.** nincs · indítható (javaslat a lépésből: „Indítás 10:00") · fut · szünet · lejárt · törölve.
- **Interakció.** Indítás egy koppintás; **hang + rezgés a lejáratkor** (PROPOSED: a mai kód nem tartalmaz `vibrate`/`Notification`/`Audio`-t: 03 §3 sor 7), az értesítés kérése csak felhasználói művelet után; az időzítő túléli az újratöltést.
- **Reszponzív.** Asztalon jobb oldali sávban a futó időzítők; mobilon a főzési módban a lépés alatt, a Konyhán sor.
- **Akadálymentesség.** `role=timer`; **nincs másodpercenkénti `aria-live`** (zajos): csak a lejáratkor `role=alert` („Szósz főzése: lejárt"); a számlap `aria-label` az hátralévő idő szöveges alakja („8 perc 42 másodperc"), frissítve 10–30 s-onként vagy kérésre; mozgás reduced-motionben 6. szakasz.
- **Tartalmi szabályok.** „Időzítő törlése" (a mai „Leállítás" kettős jelentése kerülendő: VF-010); a felolvasás gomb „Felolvasás leállítása".
- **Anti-minta.** Két külön időzítő-rendszer; villogás 3 Hz felett; csak hanggal jelzett lejárat; „Leállítás" felirat két jelentésben egy képernyőn (02 VF-010).

### 7.16 Főzési lépés (Főzési mód)

- **Cél.** Egy lépés, olvasható távolról, kéz nélküli vagy félig-kéz nélküli használat. A C prototípus felülete az alap (08 §4.1), a mai képernyőn mért viselkedés megmarad (13 §3: fókusz a lépésszövegre, `progressbar`, `#chef-status`).
- **Anatómia (mobil).** Fejléc (Bezárás + recept-név + lista) · haladás-szegmensek · lépésszám (Fraunces) + **lépésszöveg** · időzítő-kártya (ha a lépéshez van idő) · **„Ehhez a lépéshez"** hozzávaló-csipek mennyiséggel · vezérlősor (Felolvasás, Hangparancs, Ébren tartás) · „Következő lépés" előnézet · **ragadós láb**: Előző (másodlagos) + Következő (elsődleges).
- **Anatómia (asztal ≥1440).** Három oszlop: lépéslista (kész pipa / jelenlegi kiemelve / hátralévő) · lépés + időzítő + gombok · hozzávalók pipálható listával (kész = áthúzva **és** pipa ikon) + következő lépés.
- **Méretek.** Lépésszöveg `--fs-cook` 28→48 px/1,25; időzítő 7.15; gombok 64 px magas (72 asztalon), köz 12 px; hozzávaló-csip 56 px; tartalom-max `--w-cook` (a szöveg `--w-read`); **a ragadós láb mindig látható** (a B prototípus nem ragadós gombjai az első képernyőn levágva: VERIFIED a képen).
- **Tipográfia.** Lépésszám Fraunces 600 (Display méret), lépésszöveg Manrope 700 (`--fs-cook`), hozzávaló Body large, vezérlő Button.
- **Színek.** A téma szerint (`--bg`/`--surface`/`--ink`); kiemelt időtartam `--accent` + félkövér; kész szegmens `--ink`, aktuális `--accent`; a szöveg kontrasztja ink/bg 15,14 / 16,32:1.
- **Állapotok.** előkészítés · lépés (időzítő nélkül / időzítővel: fut, szünet, lejárt) · utolsó lépés · **elkészült** („Jó étvágyat!" Fraunces + [Naplóba (398 kcal)] + [Vissza a konyhához]: C; megoldja N6-ot) · megszakított (a „Főzés folytatása" kártya a Ma képernyőn és asztalon a jobb sávban: N7).
- **Interakció.** Előző/Következő; az új lépésre a fókusz ugrik (mai); billentyűzet: ←/→ lépés, Szóköz időzítő; az **Előkészítés** (mise en place; PROPOSED új képernyő) pipálható hozzávalólista a főzés előtt; lépésenként tartott **ébren tartás** (Wake Lock; böngészőfüggő, NOT_VERIFIED headlessben: 13 §4); a hangparancs és felolvasás a mai funkciók (nem új).
- **Reszponzív.** <1440 px egy oszlop; fekvő mobil (<520 px magas): a láb nem ragadós (mai szabály); téma-váltó a fejlécben.
- **Akadálymentesség.** `<dialog>` + `aria-labelledby`; fókuszcsapda a natív módon; a „Hozzávalók" (és a lépéslista) billentyűzettel elérhető; célméret ≥ 56 px; a nagy szöveg 200%-os nagyításnál is törik, nem csúszik ki (13 §3: reflow 0 px túlfutás a mai oldalon, a v2-re újra ellenőrizendő).
- **Tartalmi szabályok.** 1 utasítás/képernyő, felszólító mód, rövid mondat (03 §6/12); az irányító gombok a következő/előző **lépést** nevezik („Következő lépés"); a hozzávaló-mennyiség a lépéshez rendelve (**adatbővítés**: ma `steps` szöveglista és `items`, nincs kapcsolat: C jegyzet §2; amíg nincs, a lépés alatt a teljes lista).
- **Példa.** „2. lépés: Öntsd fel a passzírozott paradicsommal, és főzd **8–10 percig**." + [Passzírozott paradicsom 200 g] + időzítő 08:42.
- **Anti-minta.** Navigáció/reklám/ajánló a főzési módban; két lépés egy képernyőn; az „Ébren tartás" gombot levágó alsó sáv (02 VF-010); a „Kész" gomb után zsákutca.

### 7.17 Bevásárlólista-elem

- **Cél.** Egy megvásárolandó tétel kipipálása a boltban, egy kézzel.
- **Anatómia.** Jelölőnégyzet (24 px vizuális, a **sor 56 px**) · név (Body) · mennyiség (Body, tabular, jobbra) · opcionális megjegyzés (Body small `--muted`: „megvan a kamrában −120 g", „csomag: 500 g") · opcionális fotó/ikon 40 px.
- **Méretek.** Sor min. 56 px (a mai 44–48), belső `--s3 --s4`; csoportfejléc (kategória) 40 px, ragadós.
- **Tipográfia.** Body 16 / mennyiség Body 16 tabular; megjegyzés Body small.
- **Színek.** Kész tétel: **áthúzás + `--muted` szöveg + pipa** (nem csak szín; áthúzott szöveg kontrasztja ≥4,5: `--muted` 6,28:1 a surface-en; **nem `--faint`**: a mai `50-catalog-recipe.css:28` áthúzott szöveg `--faint`, VF-007: 3,04:1 ✗).
- **Állapotok.** nyitott · kész · fókusz · szerkesztés (mennyiség) · „kamrából levonva" jelvény.
- **Interakció.** Koppintás a sor bármely pontján kapcsol; a kész tételek a lista alján összecsukhatók („Kész (7)"); „Jelölések törlése" (03 §5.3: nem „Pipák törlése"); „Lista másolása" a lista tetején (nem alul rejtve).
- **Reszponzív.** Egy oszlop mobilon; asztalon két oszlop kategóriánként (≥1100).
- **Akadálymentesség.** `<label>` az egész soron; csoportok `<fieldset><legend>`/`role=group`; a kész/nyitott számlálás `aria-live=polite` („3 tétel maradt").
- **Tartalmi szabályok.** „megvenni való"/„Bevásárlólista" (03 §5.2); mennyiség és mértékegység nem törhető szóközzel.
- **Példa.** „☐ Tőkehalfilé — 380 g · megvan 0 g".
- **Anti-minta.** 22 px-es egyedüli célfelület; teljesen elrejtett kész tételek visszavonás nélkül; három különböző „Lista" belépő ugyanahhoz az oldalhoz.

### 7.18 Fotó nélküli recept helykitöltő

- **Cél.** A 835 fotó nélküli recept (83,5%) méltó megjelenítése, **hamis fotó nélkül**. Kiindulás a mai `.rc-noimg` (16:7 média, `40-cards-home.css:13`) és `.ph-none` (ferde csíkozás + villa-kés ikon, `20-components.css:87`), amelyet a 02 „generikus, kitöltetlen hatású"-nak ítél (VERIFIED képeken).
- **Anatómia.** Tonális média-sáv (`--ar-noimg` 16/7, `--surface-2`, sugár `--r-md`) · **étkezés-ikon** 32 px (Lucide: reggeli/ebéd/vacsora/nasi; `--muted`) · a **konyha neve** a sávban (Caption `--ink-2`, pl. „Koreai") · cím, meta és jelvény mint a fotós kártyán.
- **Méretek.** Szélesség a rácsé; a média-sáv magassága a kártya szélességének 7/16-a (≈ 80–110 px), tehát a fotó nélküli kártya **alacsonyabb**; a rács a sort a magasabb szomszédhoz nyújtja (`align-items: stretch`), ezért a fotós és fotó nélküli kártyák vegyítése vizuálisan elfogadható-e: **NOT_VERIFIED, rács-teszt szükséges** (08 §4.4).
- **Tipográfia.** Mint a kártyáé; a sávban csak ikon + konyhanév.
- **Színek.** Háttér `--surface-2`; ikon/szöveg `--muted`/`--ink-2` (≥5,18:1); a ferde csíkozás **megszűnik**; nincs színcsík receptenként (ne keltsen hamis jelentést).
- **Állapotok.** mint a fotós kártya.
- **Reszponzív.** A **fotó-rangsor megmarad** (a fotós receptek előre: 12 §1), így a hosszú rács első képernyőin többnyire fotós kártyák állnak; a keresési/szűrési eredményben vegyes.
- **Akadálymentesség.** A sáv dekoratív (`aria-hidden`), az információ a szövegben van.
- **Tartalmi szabályok.** Nincs „Nincs fotó" felirat (a hiányt nem hirdetjük); a fotót a receptlapon a „Fotó hamarosan" sem; a **hero/kiemelt modulba fotó nélküli recept nem kerül**.
- **Példa.** „[🍴 sáv: Fitnesz] Csirkés quinoa-tál · Fitnesz · 25 perc · 412 kcal · 38 g fehérje" (az ikon Lucide, nem emoji).
- **Anti-minta.** Generikus szürke téglalap; véletlen stock-fotó; kitalált ételfotó; AI-generált kép (a `BOVITES.md` tiltja: 12 §3); a fotó nélküli kártya ugyanakkora hely, mint a fotós, üres tonális dobozzal.

### 7.19 Tag és jelvény (kiegészítő)

- **Cél.** Rövid státusz/attribútum: „Kamrából", „Szezon", „Holnap lejár", „Gluténmentes".
- **Méretek.** 24 px magas, belső `--s2`, `--r-sm`; Caption 13/600.
- **Színek.** Alap: `--accent-tint` + `--accent` (5,33:1); státusz: `*-tint` + `*` (≥4,71:1); **ikon + szöveg** (nem csak szín).
- **A11y.** Nem interaktív; ha szűrőt vált, chip (7.4). Anti-minta: ≤ 2 jelvény/kártya.

### 7.20 Hero („Ma estére") (kiegészítő)

- **Cél.** Egy ajánlat, az első képernyőn a CTA-val (a 01 audit első CTA-ja: „Főzés indítása"; **a CTA mindig az első képernyőn**: B hibája).
- **Anatómia.** Mobil: fotó (`--ar-hero-m`) → kicker (Label) → cím (**Display/H1**, Fraunces) → meta (idő · kcal · fehérje) → [Főzés indítása] (lg) + [Kedvenc] ikon-gomb → (opcionális, **csak PREMIUM**) receptlépésből vett idézet. Asztal (≥1100): hero-split, fotó + `--inverse-bg` infópanel (a szöveg a panelen, nem a fotón).
- **Szabály.** Csak PREMIUM fotós recept lehet hero (08 §4.2); a „Folytatás" kártya (7.16) elsőbbséget élvez, ha van félbehagyott főzés. A „Neked ajánljuk" friss profilnál nem személyes (01 §1/3), ezért a hero címkéje „Mai ajánlat", nem „Neked".
- **A11y.** A hero cím h1 helyett az oldalcím alatt h2 is lehet (03: ma a h1 a recept neve, nem oldalcím: PROPOSED: a nézet h1-je „Ma").

## 8. Magyar UX-szöveg útmutató (összefoglaló)

A 03-UX-AUDIT.md §6 (12 szabály) és §5.2 (szószedet) alapján, a komponensekre vetítve. Teljes indoklás és példák: ott. **PROPOSED; anyanyelvi lektor nélkül.**

1. **Megszólítás:** tegező, nem hivalkodó; a program **nem beszél E/1-ben** („Menü mentve.", nem „Elmentettem").
2. **Gombok:** ige + tárgy („Hozzáadás a tervhez", „Lista másolása"); egy művelet egy neve; nincs önálló „Mentés" (Kedvenc / Biztonsági mentés / Menü mentése).
3. **Egy fogalom, egy szó (kötelező szószedet):** Napló · Készlet (kamra+hűtő) · Bevásárlólista · Időzítők · Italok · Tanulás · Tervbe (a párbeszédben „Hozzáadás a tervhez") · Étkezés (reggeli/ebéd/vacsora/nasi), **Fogás** csak menün · Kedvenc.
4. **Angol szó csak bevett magyar használatban** (nem: Meal Prep, Budget Chef, Smart Fridge, Chef Mode, Date Night; igen: grill). Beállítás: Világos / Sötét / Rendszer szerint.
5. **Címek:** nav = `document.title` = h1.
6. **Hibaüzenet-sablon:** *mi történt* + *mi nem veszett el* + *mit tehetsz*; mezőhiba a mező mellett (`aria-describedby`).
7. **Üres állapot:** miért üres + egy elsődleges művelet („Még nincs terved. [Töltsd ki a hetet]").
8. **Számok:** tizedesvessző, **nem törhető szóköz** érték és mértékegység közt („2,25 adag", „450 kcal", „12 500 Ft"); dátum „2026. december 10."; a kicker forrásszövege mondatkezdő nagybetű, **CSS-ből sem NAGYBETŰS**.
9. **Magyarázat a használat helyén:** „adag" és „fő" (2 fő = 2,25 adag), „heti terv" (sablon, minden héten ugyanaz).
10. **Állítás-fegyelem:** nincs „Smart Fridge", „AI" ahol szabálymotor, „Prémium" fizetős szint nélkül, „minden megvan" üres tervnél; az egészség/allergén szövegnél a meglévő „Tájékoztató jellegű szűrés, nem orvosi tanács" marad.
11. **Toast:** ≤ 1 mondat, múlt idejű állapot, törlésnél „Visszavonás".
12. **Főzési hang:** 1 utasítás/képernyő, felszólító mód, rövid mondatok; irányító gomb = „Következő lépés"/„Előző lépés".

**Tipikus komponens-szövegek (PROPOSED):**

| Hely | Szöveg |
|---|---|
| Fő CTA (hero, receptlap) | Főzés indítása |
| Másodlagos műveletek | Tervbe · Listára · Naplóba · Kedvenc |
| Kereső placeholder | Étel, konyha vagy alapanyag |
| Nulla találat | Nincs találat. [Szűrők törlése] |
| Üres terv | Még nincs terved. [Töltsd ki a hetet] |
| Üres bevásárlólista | A listád üres. [Tovább a heti tervhez] (a **terv** oldalra, nem a kezdőlapra) |
| Mentés-hiba | Nem sikerült menteni. A böngésző tárhelye megtelt. Ments biztonsági másolatot, majd szabadíts fel helyet. |
| Importhiba (jó minta, megmarad) | Ez a fájl nem olvasható SPARHELT-mentésként; az adataid nem változtak. |
| Letiltott szerveres funkció | A felhős funkciók ebben a verzióban még nem érhetők el. |
| Alkohol-figyelmeztetés | Alkoholt csak mértékkel. (a „Fogyaszd felelősséggel." tükörfordítás helyett) |
| Időzítő vége | Lejárt: Szósz főzése. [Időzítő törlése] |
| Főzés vége | Jó étvágyat! [Naplóba (398 kcal)] [Vissza a konyhához] |

## 9. Migrációs stratégia a jelenlegi komponensekről

Alapelv: **fokozatos, a mai osztályneveket megtartó** átállás; a `tests/browser.cjs` (~70 route-hivatkozás) és a vizuális QA szelektorai így nem törnek (A jegyzet §8 kockázata). Az app szerkezete (`render()` sablonok, `data-act`, hash-útvonalak) nem változik a tokenfázisban.

### 9.1 Fázisok

| Fázis | Tartalom | Kockázat | Kapu (ellenőrzés) |
|---|---|---|---|
| **0 – Alias-réteg** | A v2 tokenek bevezetése **mellé**, a mai nevekre aliasokkal (`--accent-strong: var(--accent)`, `--field-line: var(--line-strong)`, `--accent-ink: var(--accent)`, `--faint: var(--muted)` átmenetileg) | alacsony | `tools/contrast.py` bővítve a 3.3 pár-listával; `node --test`, `browser.cjs` |
| **1 – Értékcsere + skálák** | Szín-értékek (3.2), tipó-skála (4.1), töréspontok 23 → 5 (VF-008), sormagasság 12 → 4, 9–11 px szabályok törlése (772 elem), `--faint` szövegként kivezetve (VF-007) | közepes (vizuális regresszió) | VISUAL-QA: 8 viewport × 2 téma; vízszintes túlfutás 0 (VF-001); axe a kulcsútvonalakon |
| **2 – Alapkomponensek** | Gomb (7.1), ikon-gomb, input, jelölő/chip, tag, szegmens/fül, tabbar, kártya, panel | közepes | komponens-galéria (PROPOSED belső oldal) + a 13 tesztjei (A1–A3) |
| **3 – Összetett komponensek** | Modal/sheet, toast, szűrők, üres/hiba/betöltő, időzítő, bevásárlólista-elem | közepes | `obscured2.cjs` (2.4.11), toast/CTA ütközés |
| **4 – Főzési mód** | C-féle felület, lépés–hozzávaló (adat), Elkészült → Naplóba, Előkészítés | magas (új adat/funkció) | helyszíni használati teszt, böngésző-mátrix |
| **5 – Szigetek beolvasztása** | Bár (`70-bar-studios.css`), Pro-táblázat, Akadémia, Profil/Kamra hossza | közepes | a témaváltó hat a Bárra is |
| **6 – Tisztítás** | 95 CSS nélküli osztály (VF-014), holt kód, régi tokenek aliasai törlése | alacsony | grep + teszt |

### 9.2 Token-megfeleltetés (mai → v2)

| Mai token | v2 | Megjegyzés |
|---|---|---|
| `--bg`, `--surface`, `--surface-2`, `--surface-3` | azonos név, új érték (3.2) | világos bg `#FAF9F6` → `#F3F0EA`; **a kártya/háttér különbség nő** (02 §4.2: ma 1,05:1) |
| `--ink`, `--ink-2`, `--muted` | azonos név, új érték | `--muted` 5,77:1 a bg-n |
| `--faint` | **megszűnik** (szövegre `--muted`; ikonra `--line-strong`) | VF-007, 3,04:1 |
| `--line`, `--line-strong`, `--field-line` | `--line`, `--line-strong` (a `--field-line` beolvad) | `--line` dekoratív marad (1,45:1) |
| `--accent`, `--accent-strong`, `--accent-ink`, `--accent-soft`, `--on-accent` | `--accent`, `--accent-hover`, `--accent-tint`, `--on-accent` | három accent-árnyalat helyett egy + állapotok |
| `--gold`, `--gold-soft`, `--gold-ink` | **megszűnik** | `--warn`/`--inverse-accent` |
| `--primary`, `--on-primary`, `--primary-hover` | **megszűnik fő CTA-ként**; a „kiválasztott" állapot `--ink`/`--bg` | gomb-hierarchia (7.1) |
| `--success/-soft`, `--warning`, `--error`, `--info` | `--ok/-tint`, `--warn/-tint`, `--err/-tint`, `--info/-tint` | átnevezés alias-szal |
| `--protein/--carb/--fat/--hydration/--inventory/--budget` | `--protein/--carb/--fat/--water`; `--inventory`/`--budget` komponens-token | |
| `--fs-*` | 4.1 | |
| `--r-xs/sm/md/lg/pill` (6/10/14/20/999) | 4/6/10/16/20/pill | |
| `--t-fast/med/slow`, `--ease` | `--dur-*`, `--ease` | marad + 2 új |
| `--s1…--s10`, `--pad`, `--maxw` | azonos + `--s0`, `--s11`; `--pad` 20/24/32 | |
| `--scrim`, `--shadow-1/2` | `--scrim-modal`/`--scrim-photo`, `--shadow-0/1/2` | |

### 9.3 Komponens-migráció a VF/13/14 leletekre hivatkozva

| Mai komponens / lelet | v2 teendő | Hivatkozás |
|---|---|---|
| `.btn-primary` (sötét) vs `.btn-accent` | Egy elsődleges (accent); `.btn-primary` kiváltó csak a „kiválasztott" állapot | 02 §6/6.1; 7.1 |
| Receptoldal 900–1099 px vízszintes túlfutás | Kétoszlopos elrendezés csak ≥1100 px; töréspont-egységesítés | **VF-001**, VF-008 |
| Bár/Akadémia/Kamra/Profil 53–132 képernyőnyi oldal | „Szakaszos" lista (lapozás/„Továbbiak"), kereshető választó a 1000 elemű listákra; csoportosított Profil-szekciók | **VF-002**, 14 §2, 7.4, 7.6 |
| Napló: szöveg-összecsúszás, háromsoros dátumnav | Kártya/sor 7.6/7.17 mintája; dátumnav egy sorban (← Ma →) szegmensként | **VF-003** |
| Bár sötét sziget, 20 hardcode hex | `70-bar-studios.css` → tokenek; a Bár a témát követi | **VF-004** |
| Fraunces 126 KB, 16 elemen | Display/H1/receptcím/lépésszám: valódi használat; `--font-display` kapcsoló; mérés a 14 szerint | **VF-005**, 4 |
| Emoji + Lucide keveredés (🧮, 🌅/🍎/🌙, 🥩/🥓) | Címkékben/fejlécekben **csak Lucide**; emoji csak az adatból jövő alapanyag-avatarban (dekoratív) | **VF-006** |
| `--faint` szövegként, áthúzott szöveg (`50-catalog-recipe.css:28`) | `--muted` + áthúzás + pipa | **VF-007**, 7.17 |
| Toast eltakarja a CTA-t | Pozíció a ragadós sávok fölött, művelet-gombbal, 3,5/7 s | **VF-009**, 7.10 |
| Főzési mód: alsó sáv levágja az „Ébren tartás" gombot, kettős „Leállítás" | C-féle ragadós láb, külön feliratok („Időzítő törlése", „Felolvasás leállítása") | **VF-010**, 7.15–7.16 |
| `.ph-none` (csíkozás + villa-kés) | Tonális média-sáv + étkezés-ikon + konyhanév (7.18) | **VF-011** |
| Offline működik, nincs jelzés | Inline offline banner | **VF-012**, 7.10 |
| Fotó–téma eltérések (Kamra hero babsaláta, Profil zabkása, Élmények salátatál) | Kiemelt helyre csak PREMIUM, **helyes** recept–kép pár; a hero/oldalfej fotó témához kötött vagy ikonos | **VF-013**, 12 §4 |
| 95 CSS nélküli osztály, `guest-*` | Audit + törlés / stílus; a Vendégmenü nyomtatási nézete külön ellenőrzés | **VF-014** (NOT_VERIFIED) |
| „Még" gomb név (A1), fókusz a tabbar alatt (A2), görgethető modal-régió (A3), címsor-sorrend (A4), duplikált landmark (A5), 11 px tab-címke (A6), `alt=""` (A7) | Komponens-szabályokba építve: 7.8, 7.9, 7.12, 4.1 (12 px), 7.6 | **13-A1…A7** |
| Mai `.tabbar-ai` kiemelt AI-tab | Megszűnik tabként (07 A modell: Ma · Receptek · Terv · Konyha · Még) | 01 §1/7, 07 |
| Mai `.cook-needed h3 { text-transform: uppercase }`, 4 uppercase szabály | Törlés (nincs NAGYBETŰS) | 02 §3 |
| 1000-receptes lista teljes újrarenderelés minden billentyűre | Debounce + szakaszos render (komponens-szintű elvárás: 7.3) | 14 §4 |

### 9.4 Teszt- és minőségkapuk (PROPOSED)

- **Kontraszt-CI:** a `tools/contrast.py` bővítése a 3.3 táblázat pár-listájával (a repóban már van, `tools/contrast.py`: VERIFIED létezik); tokenmódosítás nem mehet át, ha egy pár bukik.
- **Vizuális QA:** a `VISUAL-QA.md` mátrixa (8 viewport × 2 téma) + a főzési mód 3 viewportja × 2 téma; kritikus állapotok: üres, hiba, fotó nélküli rács, hosszú név, 200% nagyítás.
- **Akadálymentesség:** axe a kulcsútvonalakra és modál-állapotokra (13 §5/5), kézi billentyűzet-, NVDA/VoiceOver-menet.
- **Teljesítmény:** Fraunces-mérés (LCP/CLS a `14` módszerével), ital-bélyegképek, `fetchpriority="high"` a hero-n.

## 10. Nyitott kérdések, nem ellenőrizhető, kockázat

| # | Tétel | Állapot |
|---|---|---|
| 1 | Valós konyhai olvashatóság (méretek: 64 px gomb, 28–48 px lépésszöveg, 56–96 px időzítő), tükröződés, kéz/gőz | NOT_VERIFIED (nincs fizikai eszköz, felhasználói teszt) |
| 2 | Fraunces teljesítményhatása a mobil LCP-re; szükség-e `preload` | NOT_VERIFIED (nincs mérés a v2-n) |
| 3 | Fotós és fotó nélküli kártyák vegyítése a rácsban (7.18) | NOT_VERIFIED (nincs rács-prototípus) |
| 4 | A tabbar tömör háttere és a `backdrop-filter` elhagyása teljesítmény-előnye | INFERRED, nem mért |
| 5 | Safari/Firefox/valódi mobil (Wake Lock, `popover`, `color-mix`, `conic-gradient`, `scroll-snap`) | NOT_VERIFIED |
| 6 | A sötét téma alapértelmezése a főzési módban | Nyitott döntés (08 §4.4/3) |
| 7 | Lépés–hozzávaló adatkapcsolat, `photoGrade`, `alt`, `width/height` az adatmodellben | PROPOSED adatbővítés (10-DATA-ARCHITECTURE) |
| 8 | Szövegek nyelvi lektorálása | NOT_VERIFIED (anyanyelvi lektor nélkül) |
| 9 | A kontrasztok a tokenekből számoltak, nem renderelt pixelmérések; a fotók feletti szöveg pixelenkénti kontrasztja nem mérhető | A 3.3/3.4 jelölés szerint |
| 10 | A komponens-méretek (36/44/52/64) és a töréspont-szabály (két oszlop csak ≥1100) a mai tesztekkel való összeegyeztetése | Fázis 2–3 kapuja |

## 11. Bizonyíték-index

- Újraszámolt kontrasztok: `/tmp/claude-0/s/332131126910/scratchpad/audit/ds/ds_contrast.py`, `ds_contrast.json` (a repón kívül; futtatás: `python3 ds_contrast.py`).
- Prototípus-jegyzetek és kontrasztok: `prototypes/a/NOTES.md`, `a/contrast.json`, `prototypes/b/NOTES.md`, `prototypes/c/NOTES.md`, `c/tools/contrast*.json`.
- Auditok: `01-PRODUCT-AUDIT.md`, `02-VISUAL-AUDIT.md` (§3–§6, VF-001…014), `03-UX-AUDIT.md` (N1–N12, §5–§6), `07-INFORMATION-ARCHITECTURE.md`, `08-DESIGN-CONCEPTS.md`, `12-IMAGE-AUDIT.md`, `13-ACCESSIBILITY-AUDIT.md`, `14-PERFORMANCE-AUDIT.md`.
- Kód (csak olvasva): `etrend/src/css/00-tokens.css`, `10-base.css`, `20-components.css:2-15, 28-32, 87-102`, `30-shell.css:13-22`, `40-cards-home.css:13, 25-26, 30`, `50-catalog-recipe.css:28, 40-57`, `etrend/tools/contrast.py`.
- Képek: `prototypes/{a,b,c}/screens/*.png` (a hivatkozott képek listája: `08-DESIGN-CONCEPTS.md` §5).
