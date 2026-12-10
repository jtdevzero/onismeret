# 02 – Vizuális audit (C fázis)

Dátum: 2026-12-10. Hatókör: `etrend/` (SPARHELT PWA), helyi kiszolgálás, Playwright + Chromium. Az app forrását nem módosítottam. Minden képhivatkozás relatív a `docs/product-audit/` mappához. Gépi lista: `visual-findings.json` (a scratchpad `audit/` mappájában, lásd a végén).

Jelölés: VERIFIED = saját méréssel/képpel igazolt; INFERRED = a megfigyelésből következtetett; PROPOSED = javaslat; NOT_VERIFIED / BLOCKED = oka megadva.

## 0. Módszer és lefedettség

- 46 útvonalat/nézetet jártam be (`ROUTES` a `js/ui/app.js:1044`-ben + `recept/<id>`, `receptek/magyar`, `naplo/ma`, hosszú recept, főzési mód). Kulcsútvonalak (főoldal, receptek, recept, terv, konyha, kamra, lista, napló, főzési mód, bár, akadémia, élmények, pro, közösség, profil) mind a 8 viewporton (320×568, 375×812, 390×844, 430×932, 768×1024, 1024×1366, 1440×900, 1920×1080) × világos/Noir. A többi útvonal 390 és 1440 px, mindkét téma.
- Mappaszerkezet: `screenshots/<útvonal>/<viewport>/<téma>.jpg` (első képernyő) és `...-full.jpg` (teljes oldal, 390 és 1440 px; a hosszú oldalak 5000 px-nél levágva). Állapotok: `screenshots/_allapotok/<állapot>/<név>-<viewport>-<téma>.jpg`.
- Alapadat: „visszatérő, kitöltött” állapot (generált heti terv, 23 kamra-tétel, 3 napi napló, kedvencek, szakácskönyv, egy hosszú nevű saját recept). „Első látogatás/üres”: üres localStorage (`_allapotok/ures-elso-latogatas/`).
- Állapotok, amelyek elkészültek: első látogatás/üres (11 útvonal × 2 vp × 2 téma), keresés találattal és nélkül (receptek, bár, kamra), nyitott szűrőpanel, nyitott modal (alsó lap: akadémia-alapanyag, terv-slot, „Még” lap), toast, hibaállapot (ismeretlen recept/útvonal), hosszú tartalom, billentyűfókusz, aktív főzés időzítővel, offline.
- Eszközbeállítások és korlátok: a képek JPEG-ek (q34–40); a 1440 és 1920 px-es képek 75%-ra kicsinyítve (1080 / 1440 px széles), hogy a mappa mérete kezelhető legyen (saját rész kb. 30 MB; a mappában a többi fázis `positioning/` és `ux/` almappái további kb. 23 MB-ot adnak). A teljes oldalas képeknél a `content-visibility:auto` szakaszok kényszerített megjelenítésével és `bypassCSP` (csak a tesztkörnyezetben) dolgoztam; a rögzített alsó sáv a teljes oldalas képeken a tartalom közepére „csúszik”, ez a felvétel műterméke, nem hiba.
- Offline: a service worker csak `https:` alatt regisztrál (`js/ui/app.js:1641`), ezért helyi HTTPS-kiszolgálóval (saját tanúsítvánnyal) és `context.setOffline(true)`-val mértem (VERIFIED: aktivált SW, az újratöltés sikeres, 0 törött kép). Nincs látható offline-jelzés (`_allapotok/offline/`).
- A képeket a legfontosabb útvonalakon megnéztem (főoldal 390/320/1440, recept 390/1024, terv, konyha, bár, elmények, kamra, profil, napló, akadémia, pro, receptek 768, datenight, AI, főzési mód, toast, modal, keresés, offline). Nem néztem meg egyenként mind a ~620 fájlt; a metrikákat (`metrics-all.json`: 364 útvonal×viewport×téma mérés) gépi úton gyűjtöttem.
- NOT_VERIFIED: valódi eszközön (iOS Safari, Android) a renderelés, a dátummező-nyelv (headless Chromiumban a `type=date` angol `mm/dd/yyyy`-t mutat; ez a környezet, nem az app hibája), és hogy a 95 CSS nélküli osztálynév közül melyik látható hiba (lásd 6.).

## 1. Összkép (rövid)

A SPARHELT kiforrott tokenrendszerű, következetes alkalmazás: egy betűcsalád (Manrope), terrakotta akcentus, bézs/elefántcsont alap, tiszta kontrasztok, működő Noir téma, valódi ételfotók. A gyengeségei nem a „csúnyaságban”, hanem a **sűrűségben, a hosszban és a rendszeren kívüli szigetekben** vannak: kontrollálatlanul hosszú oldalak (a Bár 131 képernyőnyi), három eltérő látványvilág (világos magazin / sötét „Bar Studio” sziget / admin-táblázat Pro), generikus placeholder-ek, emoji és vonalikon keveredése, és néhány valódi elrendezési hiba (recept 900–1099 px-en vízszintes túlcsordulás, napló szöveg-összecsúszás).

## 2. Arculat

### 2.1 Logó, monogram, favicon, ikonok
- Monogram: „S” egy arany gyűrűben, terrakotta ponttal, sötétzöld lekerekített négyzeten (`icons/logo-mark.svg`, `icons/icon-512.png`). A forma karakteres, de a gyűrű+pont jelentése nem olvasható (tányér? óra?), és a pont az S-hez „lóg”. VERIFIED (kép: lásd 512-es ikon megnyitva).
- Favicon (32 px, `icons/favicon-32.png`): a vékony arany gyűrű és a pont 32 px-en elmosódik, csak a világos S marad; kis méretben gyenge. VERIFIED (kép megnézve).
- Wordmark (`logo-wordmark-*.svg`): kisbetűs-szélesített nagybetűs „SPARHELT”, az „A” egyedi (belső csúcsa vágott). A fejlécben 99×16 px: olvasható, de a mobil fejléc bal oldalán a 22 px-es monogram + 99 px wordmark vékony; `screenshots/fooldal/390x844/light.webp`.
- Dupla wordmark-img (`.wm-light` / `.wm-dark`) mindkét témához betöltődik (`src/shell.html:5`), csak CSS rejti el.
- Ikonrendszer: Lucide (ISC), `js/ui/icons.js`, 24 px, egységes vonalvastagság – egységes és jó. **De** emoji is keveredik: a profil „🧮 Makrókalkulátor”, tiltott-alapanyag listák 🥩/🥓 stb. (ingredient `emoji` mező), a naplóban 🌅/🍎/🌙 az étkezés neve előtt, egyes ikonok levágva (`screenshots/naplo/390x844/light-full.webp`, `screenshots/profil/390x844/light-full.webp`). Az emoji platformfüggő és eltér a Lucide-stílustól. VERIFIED.
- Alkalmazásikon-manifest rendben van (SVG + 192/512 + maskable), `theme_color` = `#faf9f6` (világos); Noirban a böngésző-sáv színe nem követi a témát (INFERRED a manifestből; a `<meta name=theme-color>` dinamikus kezelését nem néztem).

## 3. Tipográfia

Forrás: `src/css/00-tokens.css:24-31`, `10-base.css:3-6`. Mérés: 364 útvonal×viewport×téma, kb. 190 000 szövegelem.

| Elem | Érték |
|---|---|
| Betűcsaládok | Manrope (változó, 200–800) – **a szövegelemek 99,99%-a**; Fraunces (serif, változó, 100–900) – összesen 16 mért elem (a „kiemelt” szezonális szekció h2-je, `.serif`) |
| Fraunces költsége | 2 fájl, 59+67 KB (126 KB), 2 betöltési tartomány; használata alig látszik → a rendszer „második hangja” nincs kihasználva (VERIFIED) |
| Mért méretek (px, gyakoriság szerint) | 14 (86 640), 16 (42 266), 12 (32 680), 13,33 (17 448 – ez a böngésző alap `button`/`input` méret, azaz nem tokenizált), 13 (6 620), 18, 20, 22, 24, 26, 28, 40, 64 + ~20 clamp-eredetű köztes érték (20,2…57,6) |
| Mért súlyok | 400 (71 316), 600 (58 328), 700 (58 230), 800 (1 792), 500 (176) |
| Tokenek | `--fs-display` clamp(2.25–4rem), `--fs-h1` clamp(1.75–2.5rem), `--fs-h2` clamp(1.25–1.625rem), h3 1.125, h4 1, lg 1.0625, body 1, sm .875, label .8125, cap .75, num clamp(1.75–2.5rem) |
| Sormagasság | body 1,55; címsor 1,15 (h3 1,25); a CSS-ben 12 különböző érték (1; 1,02; 1,08; 1,1; 1,15; 1,2; 1,25; 1,28; 1,3; 1,35; 1,5…) |
| Betűköz | címsor −.015/−.025em; nagybetűs kicker .06–.08em (3 féle) |
| Kis/nagybetű | `.kicker` / „eyebrow” sorok NAGYBETŰSEK (pl. „DECEMBER 10., CSÜTÖRTÖK”, „MA EBÉDRE · GÖRÖG”); ez magyar ékezetes szövegeknél rontja az olvashatóságot (Ő/Ű, hosszú szavak). Csak 4 szabály használ `text-transform:uppercase` |
| Magyar karakterek | Az ő/ű (hosszú hullámos ékezet) a Manrope latin-ext részhalmazában benne van (`unicode-range`: U+0100–02BA tartalmazza U+0150/0151/0170/0171); a képeken (pl. „Húsleves csirkéből”, „Főzési akadémia”) hibátlan. VERIFIED |
| Szám | `font-variant-numeric: tabular-nums` a táblázatoknál/`.num`-nál |
| Hibák | 772 szövegelem 12 px alatti (9–11,67 px: `font-size:10px/11px/11.5px/.78rem` szabályok; naplóban 22, profilban 10, főoldalon 6 elem). A `--faint` (#8a928b) világos témán 3,04:1 a háttéren: ha szövegnél használják, kudarc (a CSS-ben 6 helyen szerepel: elsősorban ikon/üres állapot/áthúzott szöveg – utóbbi szöveg: `50-catalog-recipe.css:28`) |

Értékelés: **a rendszer egyszerű és következetes, de „generikus-fintech” hangulatú**: egyetlen geometrikus groteszk, 800-as súlyú címsorok, nagy kerek számok. A serif ígéret (Fraunces) szinte nem jelenik meg, így hiányzik a gasztronómiai hang. Túl sok köztes clamp-méret (~20 eltérő px-érték).

### 3.1 Javasolt koherens skála (PROPOSED)
Alap: 1,2-es (minor third) arány mobilon, 1,25 (major third) asztalon; a méretek `clamp()` helyett két kontrollpontú (≤767 / ≥1100 px) érték, a köztes átmenet egyetlen `clamp` tokenből.

| Token | Mobil (px / sormagasság) | Asztali (px / sormagasság) | Súly | Használat |
|---|---|---|---|---|
| display | 36 / 1,08 | 56 / 1,04 | 800 (vagy serif 600) | főoldali hero, élmény-hero |
| h1 | 28 / 1,15 | 40 / 1,1 | 800 | oldalcím |
| h2 | 22 / 1,2 | 28 / 1,2 | 700 | szekciócím |
| h3 | 18 / 1,3 | 20 / 1,3 | 700 | kártyacím, panel |
| h4 / lead | 16 / 1,4 | 17 / 1,45 | 600 | lead, alcím |
| body | 16 / 1,55 | 16 / 1,55 | 400 | törzs, **soha ne legyen kisebb** |
| small | 14 / 1,45 | 14 / 1,45 | 400–600 | metaadat, meta-sor |
| caption / label | 12,5 / 1,35 | 13 / 1,35 | 600 | címke, tag, **minimum 12 px**; a 9–11 px-es szabályok törlendők |
| num-lg | 32 / 1,0 | 44 / 1,0 | 800, tabular | KPI-számok |
| kicker | 12 / 1,3, +.06em, NAGYBETŰ csak ≤ 24 karakterig; különben mondatkezdő nagybetű | | 700 | felső címke |

Szabályok: (1) egy `font-size` szabály csak tokenből; a böngésző-alap 13,33 px `button/input` felülírása `font: inherit`-tel. (2) Serif (Fraunces) csak a display/h1 szintre (+ idézet/kiemelt receptcím), így a 126 KB tényleges értéket ad; ha nem kell, eltávolítható (−126 KB). (3) Sormagasság csak 4 érték: 1,1 / 1,25 / 1,4 / 1,55. (4) A hosszú összetett szavakhoz (`fehérjepalacsinta`) `hyphens:auto; lang="hu"` és `overflow-wrap:anywhere` a display-címsorokra (lásd VF-001).

## 4. Színrendszer

Forrás: `src/css/00-tokens.css`. `python3 tools/contrast.py`: a 23 ellenőrzött pár mind megfelel (VERIFIED).

### 4.1 Mai tokenek (világos / Noir)
bg `#faf9f6`/`#101211`, surface `#fff`/`#1d211f`, ink `#18251f`/`#f5f2eb`, muted `#5d665f`/`#a8afa9`, accent `#d85d39`/`#ff8055`, accent-strong `#c24d2a` (a gombok háttere), accent-ink `#b0401d` (szöveg), gold `#e9b96e`, primary = ink. Adatszínek: protein zöld, carb borostyán, fat lila, hydration kék, inventory kékeszöld, budget barna. Szemantika: success/warning/error/info + soft háttér.

Kiegészítő számolt kontrasztok (a tools/contrast.py nem fedi, saját számítás, `pal.py`):

| Pár | Világos | Noir |
|---|---|---|
| faint / bg | **3,04** (szövegnél ✗) | 5,09 |
| accent `#d85d39` / bg | **3,60** (szövegnél ✗; csak nagy/dekor) | 7,59 |
| fehér / accent `#d85d39` | **3,79** (✗ szöveges gombnál; a valós gomb accent-strong-ot használ: 4,78 ✓) | 7,67 |
| line / bg | **1,17** (kártya-keret alig látszik; nem-szöveges 3:1-et nem teljesít, de dekor) | 1,50 |
| gold / bg | **1,72** (csak dekor) | 10,41 |

### 4.2 Megfigyelések
- A világos téma felülete: bg `#faf9f6` + fehér kártya = 1,05:1 – a kártyákat csak a halvány keret és az árnyék választja el. Bézs/barna dominancia: a világos oldal a krémes-elefántcsont háttér + sötétzöld ink + terrakotta akcentus; a fotók adják az egyetlen színt. A hatás „meleg, de visszafogott és kissé unalmas” (INFERRED, szubjektív). A 390 px-es főoldalon mért szövegszínek: 15 különböző, de 86% ink/muted/accent-ink (`metrics-all.json`).
- Hardcoded színek a tokenrendszeren kívül: 20 db hex csak a `70-bar-studios.css`-ben (pl. `#0d1210`, `#17201c`, `#212b26`, `#2c3731`, `#e9b96e`, `#f3cb8a`); 1–2 db egyéb fájlban (`#fff`, `#000` nyomtatáshoz). A **Bár** így mindkét témán sötét sziget (`screenshots/bar/390x844/light.webp`, VERIFIED): világos témában sem világos, a témaváltó ott hatástalan.
- Noir: konzisztens, jól olvasható (ink/bg 16,8; muted 8,4), az akcentus `#ff8055` kellemes; a Noir az egyik legjobb része az appnak (`screenshots/fooldal/390x844/dark.webp`). Hiányosság: a manifest `theme_color` fix világos.
- A színhez minden helyen szöveg/ikon is társul (a tokenek leírása szerint); a makró-sávok színe + felirat együtt jelenik meg (VERIFIED a képeken).

### 4.3 Három+ alternatív színirány (PROPOSED, a kontrasztok számoltak)
A kontrasztok WCAG 2.1/2.2 relatív luminanciából, szöveg ≥ 4,5:1 (✓/✗ jelölve; az „accent/tint” a kiemelt háttéren lévő akcentusszöveg).

#### A Tinta es Borkorso
Mély bor/szilva elsődleges, hideg elefántcsont háttér, rozmaring-zöld másodlagos

| Token | Világos | Noir |
|---|---|---|
| bg | `#f7f6f3` | `#141218` |
| surface | `#ffffff` | `#1e1b24` |
| ink | `#1c1b22` | `#f3eff4` |
| muted | `#5a5866` | `#aaa5b3` |
| accent | `#8c2f4b` | `#e48aa5` |
| on_accent | `#ffffff` | `#2a0d17` |
| secondary | `#2f6b57` | `#6fcfae` |
| line | `#e3e1e6` | `#2f2b38` |
| tint | `#f0e6ea` | `#2d1c24` |

Kontraszt (WCAG 2.2, számolt):

| Pár | Világos | Noir |
|---|---|---|
| ink/bg | 15.81 ✓ | 16.35 ✓ |
| ink/surface | 17.08 ✓ | 14.92 ✓ |
| muted/bg | 6.43 ✓ | 7.74 ✓ |
| muted/surface | 6.95 ✓ | 7.06 ✓ |
| accent/bg | 7.41 ✓ | 7.51 ✓ |
| accent/surface | 8.01 ✓ | 6.85 ✓ |
| on_accent/accent | 8.01 ✓ | 7.26 ✓ |
| secondary/bg | 5.78 ✓ | 9.93 ✓ |
| accent/tint | 6.56 ✓ | 6.51 ✓ |

#### B Kobalt es Citrom
Hideg, friss: kobaltkék akcens, élénk citromsárga kiemelés, majdnem fehér háttér (szupermarket-/étterem-hibrid)

| Token | Világos | Noir |
|---|---|---|
| bg | `#f8f9fb` | `#0b1020` |
| surface | `#ffffff` | `#141b2e` |
| ink | `#101828` | `#eef2fb` |
| muted | `#4f5b6e` | `#a1acc2` |
| accent | `#1d4ed8` | `#7aa2ff` |
| on_accent | `#ffffff` | `#0b1020` |
| secondary | `#8a6a00` | `#ffd34d` |
| line | `#e2e6ee` | `#24304a` |
| tint | `#e8eefc` | `#1a2547` |

Kontraszt (WCAG 2.2, számolt):

| Pár | Világos | Noir |
|---|---|---|
| ink/bg | 16.85 ✓ | 16.89 ✓ |
| ink/surface | 17.75 ✓ | 15.28 ✓ |
| muted/bg | 6.53 ✓ | 8.29 ✓ |
| muted/surface | 6.88 ✓ | 7.5 ✓ |
| accent/bg | 6.36 ✓ | 7.61 ✓ |
| accent/surface | 6.7 ✓ | 6.88 ✓ |
| on_accent/accent | 6.7 ✓ | 7.61 ✓ |
| secondary/bg | 4.81 ✓ | 13.23 ✓ |
| accent/tint | 5.77 ✓ | 6.03 ✓ |

#### C Zold Mediterran
Olívazöld + terrakotta, fehér alapok: fényképközpontú, kevés bézs

| Token | Világos | Noir |
|---|---|---|
| bg | `#fbfbf8` | `#0e1510` |
| surface | `#ffffff` | `#17211a` |
| ink | `#14231a` | `#f2f5ee` |
| muted | `#566158` | `#a5b2a7` |
| accent | `#2d6a3e` | `#7fd29a` |
| on_accent | `#ffffff` | `#07210f` |
| secondary | `#b5472a` | `#ff9a78` |
| line | `#e4e8df` | `#27342b` |
| tint | `#e6f0e7` | `#1b2e21` |

Kontraszt (WCAG 2.2, számolt):

| Pár | Világos | Noir |
|---|---|---|
| ink/bg | 15.76 ✓ | 16.83 ✓ |
| ink/surface | 16.34 ✓ | 15.03 ✓ |
| muted/bg | 6.24 ✓ | 8.4 ✓ |
| muted/surface | 6.47 ✓ | 7.51 ✓ |
| accent/bg | 6.25 ✓ | 10.22 ✓ |
| accent/surface | 6.48 ✓ | 9.13 ✓ |
| on_accent/accent | 6.48 ✓ | 9.39 ✓ |
| secondary/bg | 5.19 ✓ | 8.95 ✓ |
| accent/tint | 5.55 ✓ | 7.94 ✓ |

#### D Grafit es Narancs
Semleges grafit-szürke felületek, erős narancs akcens (a mai márkaszín, tisztább háttérrel)

| Token | Világos | Noir |
|---|---|---|
| bg | `#f6f6f5` | `#121212` |
| surface | `#ffffff` | `#1c1c1c` |
| ink | `#1a1a1a` | `#f4f4f2` |
| muted | `#575757` | `#a9a9a6` |
| accent | `#b83a08` | `#ff8a4c` |
| on_accent | `#ffffff` | `#1a0a00` |
| secondary | `#0f766e` | `#5fd3c7` |
| line | `#e4e4e2` | `#2e2e2c` |
| tint | `#fdeadd` | `#2e1c10` |

Kontraszt (WCAG 2.2, számolt):

| Pár | Világos | Noir |
|---|---|---|
| ink/bg | 16.09 ✓ | 17.01 ✓ |
| ink/surface | 17.4 ✓ | 15.48 ✓ |
| muted/bg | 6.68 ✓ | 7.95 ✓ |
| muted/surface | 7.23 ✓ | 7.23 ✓ |
| accent/bg | 5.33 ✓ | 8.02 ✓ |
| accent/surface | 5.76 ✓ | 7.3 ✓ |
| on_accent/accent | 5.76 ✓ | 8.27 ✓ |
| secondary/bg | 5.06 ✓ | 10.37 ✓ |
| accent/tint | 4.93 ✓ | 6.97 ✓ |

Ajánlás: **A (bor + rozmaring)** a legjobban megkülönböztető és „gasztronómiai” (étterem-, magazinhangulat), a mai Bár-szigetet is magába tudja olvasztani; **C (olíva + terrakotta)** a legkisebb változtatás a mai márkához képest és a fotókhoz a legbarátibb; **D** a legkevésbé kockázatos (csak a bézs → semleges szürke, az akcentus mélyebb). B hideg, „tech-app” irány: legnagyobb szakítás a márkával.

## 5. Layout, térköz, sűrűség, fold, görgetési hossz

Mért oldalmagasságok (390 px, világos; `metrics-all.json`) – képernyők száma = magasság / 844:

| Útvonal | Magasság | Képernyő | Megjegyzés |
|---|---|---|---|
| bár | 111 258 px | **131,8** | 600 ital egyszerre a DOM-ban (12 953 elem) |
| akadémia | 82 013 px | 97,2 | 1000 alapanyag-gomb, nincs lapozás (390-en; 1440-en 23 112 px) |
| kamra | 50 656 px | 60,0 | 1000 sor |
| profil | 44 984 px | 53,3 | 1000 alapanyag a „Amit nem szeretek” listában + kizárások |
| homebar | 17 192 px | 20,4 | |
| coffee | 11 346 px | 13,4 | |
| mealprep | 10 429 px | 12,4 | |
| lista | 9 684 px | 11,5 | |
| főoldal | 5 190 px | 6,1 | 53 kép, 8 szekció |
| terv | 4 493 px | 5,3 | |
| élmények | 3 832 px | 4,5 | 9 db teljes szélességű fotókártya |

Képek: `screenshots/bar/390x844/light.webp`, `screenshots/kamra/390x844/dark-full.webp`, `screenshots/profil/390x844/light-full.webp`.

- **Fold**: 390×844-en a főoldal első képernyője a „Mai ebéd” hero-kártya + „Főzés indítása” gomb – a fő akció a fold fölött van (jó, `screenshots/fooldal/390x844/light.webp`). 320×568-on a hero fotó és a címsor tölti ki a képet, a CTA a fold alatt (`screenshots/fooldal/320x568/light.webp`). Receptek: keresés/szűrők/konyhasín után csak ~1,5 recept látszik a fold-on; találat nélküli keresésnél a „Nincs találat” üzenet a fold alá kerül, mert a konyhasín (3 nagy kártya) megmarad felette (`_allapotok/kereses-talalat-nelkul/receptek-390x844-light.webp`).
- **Asztali**: 1440 px-en a fix 248 px-es oldalsáv + maximum 1200 px tartalom; a főoldalon a jobb oszlop („Mai egyenleg”) alatt nagy üres terület marad (`screenshots/fooldal/1440x900/light.webp`). A Konyha/Terv/Pro oldalak jól használják a rácsot (`screenshots/konyha/1440x900/light.webp`, `screenshots/terv/1440x900/light.webp`). A Bár a többi oldalnál 32 px-szel beljebb kezdődik (312 vs 280 px, `screenshots/bar/1440x900/dark.webp`), tehát nem a közös `.page` margót követi.
- **Töréspontok**: a `styles.css` 23 különböző `@media` feltételt használ (359, 360, 420, 480, 520, 599, 600, 640, 700, 767, 768, 800, 799, 900, 1000, 1100, 1280, 1500, 1560 px stb.); a tokenek csak 768/1100-at ismernek. 1024 px-en (iPad álló) a 84 px-es ikonsáv + 900 px-es receptrács-töréspont ütközik: **VF-001**.
- **Kártyasűrűség**: a főoldalon több vízszintes sín (`Neked ajánljuk`, `Világkonyhák`, `Hétvégi élmények`, tematikus chipek, gyorsgombok, Prémium menüsorok); a 2 oszlopos receptrács 390-en kényelmes. Az Élmények oldal minden kártyája egyforma, teljes szélességű 3:2 fotóval – 9 kártya = 4,5 képernyő információ nélkül (`screenshots/elmeny/390x844/light-full.webp`).
- **Térköz**: a `--s1…--s10` skála következetes; a gombok minimális magassága 44 px, de 48/52/64 px is előfordul (4 féle min-height).
- **Tap-méret** (mért, látható interaktív elemek 390 px-en, világos): terv: 89/132 elem < 44 px; lista: 258/337; profil: 1036/1068 és kamra: 1000/1070 (ezek zömmel 22×22 px-es jelölőnégyzetek 40 px-es `.chip` címkében – a tényleges érintési felület a 40 px-es label, tehát kisebb a kockázat, de 44 px alatt marad). 24×24 px alatti: kamra 1000 elem, profil 1024 (jelölőnégyzet maga; WCAG 2.2 2.5.8 miatt a label-felület számít, INFERRED).

## 6. Komponens-audit (`src/css/*.css`, `js/ui/*.js`)

Összesített: 379 CSS-osztály; a JS-sablonokban 412 osztálynév szerepel, ebből **95-nek nincs CSS-szabálya** (egy része JS-hook vagy dinamikus előtag: `arc-`, `bar-`, `avatar-`; a többi lehet formázatlan: pl. `guest-card`, `guest-paper`, `guest-layout`, `library-hero`, `drink-tile`, `log-repeat`, `log-frequent`, `homelist`, `dislike`, `have`). A 26 különböző `guest-*` osztálynév alapján a Vendégmenü-nézet kinyomtatott/előnézeti oldala valószínűleg stílus nélküli (NOT_VERIFIED: a mentett vendégmenü nélkül csak az üres állapotot rendereltem: `screenshots/vendegmenu/390x844/light.webp`). Inline `style=""` attribútum a JS-ben nincs (CSP-kompatibilis, jó).

| Komponens | Variánsok a forrásban | Észrevétel |
|---|---|---|
| Gomb | `.btn` + `primary`, `accent`, `quiet`, `sm`, `lg`, `xl`, `block`; `.icon-btn`; `.tabbar-ai`; chip-gombok (`.chip`, `.catalog-choice`, `.seg`) | 3 magassági lépcső + 4 min-height; az „elsődleges” akció néha `btn-primary` (sötét), néha `btn-accent` (terrakotta) – egy képernyőn is (recept: „Főzés indítása” accent, „Mentés” soft-accent, „Tervhez adom” kontúr, `screenshots/recept/390x844/light.webp`). Állapotok: hover/active (scale .97) megvan; `disabled` és betöltés állapot nem látszik a CSS-ben külön tokenként |
| Input | `.field` + natív `input/select/textarea`, `.search` (ikonnal); `input[type=search]` | A Pro keresőmezője üres, placeholder nélkül (`screenshots/pro/1440x900/light.webp`); a kamra minden tételénél két üres mező (gramm + dátum) ismétlődik 23×, ami 5000 px-es oldalt ad (`screenshots/kamra/390x844/dark-full.webp`) |
| Kártya | `.rc` (+`rc-tall`, `rc-wide`, `rc-row`, `rc-noimg`), `.panel`, `.ai-card`, `.hero`/`.feature`/`.bar-hero`/`.rp-hero`, statisztikai csempék | legalább 4 „hero” és 3 kártyafajta; a „KPI-csempe” (nagy szám + felirat) a főoldalon, a tervben, a Konyhán és a Pro-ban eltérő padding/méret – összevonható egy `.stat`-ba |
| Placeholder | `.ph-none` (ferde csíkozás + villa-kés ikon) | ez jelenik meg a ~835 fotó nélküli receptnél (a katalógus 1000 receptjéből csak 165-nek van fotója): a terv és a konyha `screenshots/terv/1440x900/light.webp` oldalán a látható kártyák többsége placeholder – generikus, „kitöltetlen” hatású |
| Tag/jelvény | `.tag` + `ok/warn/err/info/no` | rendben; szín + szöveg együtt |
| Modal / lap | `#dlg` (központi/alsó lap), `#more` (`.sheet`), `#photo-dlg`; natív `<dialog>` | működik, fogantyúval és bezárógombbal (`_allapotok/modal-nyitva/akademia-alapanyag-390x844-dark.webp`); háromféle dialógus-sablon (`dlg-h/dlg-b`, `more-grid`, fotódialógus) |
| Toast | `#toast` egyetlen példány, 2,6 s | mobilon a tabbar fölött középen, **eltakarja az alatta lévő CTA-gombokat** (`_allapotok/toast/recept-listahoz-390x844-light.webp`); nincs akció („Visszavonás”), nincs `role=status` ellenőrizve (NOT_VERIFIED) |
| Táblázat | `.table` csak a Pro-ban | tiszta, egyszerű admin-stílus; 390 px-es viselkedését külön nem vizsgáltam (NOT_VERIFIED) |
| Szűrők | `.recipe-refine` (`<details>`), konyha-sín, chip-sor | a chip-sor jobb oldalon levágva („Fotós rece…”), nincs vizuális görgetésjelző (`screenshots/receptek/768x1024/light.webp`) |
| Üres/hibaállapot | `.empty`, `.state` (ikon + cím + szöveg) | egységes; ismeretlen recept: jó „Nincs ilyen recept” állapot (`_allapotok/hiba/ismeretlen-recept-390x844-light.webp`); ismeretlen útvonal csendben a főoldalra esik vissza (`ROUTES[''] ` fallback), nincs „nem található” jelzés |
| Időzítők | `.cook-timer` (futó/szünet), konyhai időzítő-lista, `quicktimer` gyorsgombok | két külön vizuális nyelv (főzési módban nagy 8:59-es számlap, a Konyhán kis chip); a „Leállítás” felirat két jelentésben szerepel (felolvasás vs. időzítő) egy képernyőn (`_allapotok/aktiv-fozes/fozesi-mod-idozitovel-390x844-dark.webp`) |
| Navigáció | `tabbar` 4+Még, `side-nav` (84 px ikonsáv ≥768, 248 px ≥1100), `more` lap | 10 termékterület, a mobil alsó sávban csak 4 + „Még”; a „Még” lap 6 területet + 3 kiegészítő linket (Táplálkozás, Bevásárlás, Funkciótérkép) ad – az „AI-séf” külön stílusú ikon (terrakotta) a sávban |
| Progress/diagram | `donut`, `ring`, `bar`, `weekBars`, `trend` (`js/ui/charts.js`) | SVG, szín + felirat; a Napló „Mai” sávja három kis gyűrű + gyűrű egymás alatt, mobilon sok |

### 6.1 Duplikációk / inkonzisztenciák
1. Három vizuális dialektus: világos „szerkesztőségi” (főoldal, recept), sötét „stúdió” (Bár, `70-bar-studios.css`), „admin” (Pro táblázat).
2. Kétféle fő gomb (sötét `btn-primary` vs terrakotta `btn-accent`) szerepe nincs rögzítve.
3. Több „hero” (főoldal, recept, élmény, bár, kamra-fotó) eltérő arányokkal és szövegelhelyezéssel.
4. Dátumnavigáció a naplóban három, egymás alatt teljes szélességű sáv (←, „Ma”, →), nem egy sorban (`screenshots/naplo/390x844/light-full.webp`).
5. A napló bejegyzéseinél szöveg-összecsúszás („…eperrel1,00 adag · 44 g”, „Kávé tejjelkézzel beírva”), kirívóan hiányzó térköz: **VF-003**.
6. Töréspontok kaotikusak (23 féle).

## 7. Fotók használata
- Valódi, szabad licencű ételfotók (165 receptnél), 480 px-es bélyegek (`assets/img/t/`), jó minőségűek, változatos tányérokkal. Nyers, nem egységes stílusú (különböző fehéregyensúly, háttér, kivágott lazacfilé az Élmények kártyán – `screenshots/elmeny/390x844/light-full.webp`), így a nagy kártyákon „stock-szerű” kevert hatás. 
- A fotók **gyakran nem a témához illenek**: a Kamra hero „Mi van otthon?” babsaláta-fotó; a Profil oldal tetején egy zabkása-fotó; az Élmények „Mexikói fiesta” kártyán salátatál; a főoldal 320 px-en csak a fotót mutatja fold-on. (VERIFIED képekkel.)
- A 835 fotó nélküli recept `ph-none` helyettesítőt kap (lásd fent); a terv-kártyák többsége így fotótlan.
- Alt-szövegek, `loading=lazy`: megvan (0 törött kép 364 mérésen; offline is 0).
- A főoldal teljes oldalas méréséből: 53 kép egy oldalon (`metrics-all.json`) – a QA dokumentum szerint LCP 940 ms (VISUAL-QA.md, nem újramértem).

## 8. Mi tűnik elavultnak / generikusnak / zsúfoltnak / inkonzisztensnek
- **Generikus**: egybetűs terrakotta-bézs paletta + egy sans betűcsalád + kerek kártyák – bármelyik wellness-app lehetne; a Fraunces serif nincs kihasználva; a `ph-none` villa-kés ikon; Pro admin-tábla alapértelmezett stílusban.
- **Zsúfolt / túl hosszú**: Bár (132 képernyő), Akadémia (97), Kamra (60), Profil (53), mind egy oldalon, lapozás/gyűjtés nélkül; főoldal 9 szekció, több vízszintes sín.
- **Inkonzisztens**: Bár sötét sziget világos témában; Bár belső margó; emoji vs Lucide; gombhierarchia; toast pozíció; naplósorok formázatlansága.
- **Elavultnak ható**: natív `<input type=date>` (kamra) és natív `<select>` kontrollok formázatlanul; a profilban teljes alapanyag-lista jelölőnégyzetekkel (admin-űrlap), nem keresős kiválasztó; emoji-fejlécek.

## 9. Főbb megállapítások (részletek: `visual-findings.json`)
VF-001 recept: vízszintes túlcsordulás 900–1099 px (BUG, high) · VF-002 Bár/Akadémia/Kamra/Profil kontrollálatlan hossz (high) · VF-003 napló-bejegyzések szöveg-összecsúszása és háromsoros dátumnav (medium-high) · VF-004 Bár sötét sziget, hardcoded színek (medium) · VF-005 Fraunces 126 KB, szinte nem látszik (medium) · VF-006 emoji/ikon keveredés (medium) · VF-007 `--faint`/accent szövegkontraszt világos témán (low-medium) · VF-008 töréspontok kaotikusak (medium) · VF-009 toast eltakarja a CTA-t (medium) · VF-010 főzési mód: alsó sáv levágja az „Ébren tartás” gombot, kettős „Leállítás” (medium) · VF-011 placeholder-kártyák (medium) · VF-012 offline működik, de nincs jelzés (low) · VF-013 fotó–téma eltérések (medium) · VF-014 95 CSS nélküli osztály, `guest-*` (NOT_VERIFIED).

## 10. Képindex (válogatás)
- Főoldal: `screenshots/fooldal/{320x568,375x812,390x844,430x932,768x1024,1024x1366,1440x900,1920x1080}/{light,dark}.jpg`, teljes: `.../390x844/light-full.webp`, `.../1440x900/light-full.webp`
- Ugyanez a minta: `receptek`, `recept`, `recept-hosszu`, `terv`, `konyha`, `kamra`, `lista`, `naplo`, `fozesi-mod`, `bar`, `akademia`, `elmeny`, `pro`, `kozosseg`, `profil`.
- Csak 390 és 1440: `ai`, `online`, `remix`, `datenight`, `bbq`, `breakfast`, `street`, `dessert`, `family`, `gasztro`, `foodmatch`, `etterem`, `magazin`, `szezon`, `szakacskonyvek`, `idozitok`, `premium`, `mealprep`, `budgetchef`, `shoppingoptimizer`, `leftover`, `tanyer`, `menuk`, `vendegmenu`, `homebar`, `coffee`, `academy`, `sauces`, `receptek-magyar`, `naplo-ma`.
- Állapotok: `screenshots/_allapotok/{ures-elso-latogatas,kereses-talalattal,kereses-talalat-nelkul,szuro-nyitva,modal-nyitva,toast,hiba,hosszu-tartalom,fokusz,aktiv-fozes,offline}/`.
- Mért adat: a scratchpad `audit/c/metrics-all.json` (nem a repóban).
