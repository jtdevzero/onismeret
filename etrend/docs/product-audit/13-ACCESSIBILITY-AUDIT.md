# 13 – Akadálymentesség audit (WCAG 2.2 AA irányban)

Audit fázis J. Dátum: 2026-12-10. Környezet: Playwright + Chromium 158 (headless, Linux VM), axe-core 4.14.1, statikus kiszolgálás (a szigorú CSP ugyanúgy él, mint élesben). Szkriptek: `/tmp/claude-0/s/332131126910/scratchpad/audit/` (`axe_all.cjs`, `axe_dlg.cjs`, `kb.cjs`, `kb2.cjs`, `obscured2.cjs`, `shot_obs.cjs`), gépi kimenet: `axe_all.json`, `kb.json`, `kb2.json`.

**Fontos korlát:** az automata eszköz (axe) a WCAG-kritériumoknak csak egy részét tudja megítélni (általában a becslések szerint a hibák kb. harmada-fele; DOCUMENTED_ONLY). **Ez az audit NEM állít WCAG 2.2 AA megfelelést.** Képernyőolvasós (NVDA/JAWS/VoiceOver/TalkBack) tesztelés nem történt (NOT_VERIFIED), valódi mobil-eszközön végzett érintéses próba sem (a `isMobile+hasTouch` emuláció nem helyettesíti).

Jelölések: VERIFIED (mért/futtatott), INFERRED (kódból), NOT_VERIFIED.

## 1. Összefoglaló

Pontszám: **akadálymentesség 7/10** (alap- és szerkezeti szint jó; három konkrét, javítható AA-hiba és az emberi tesztek hiánya levon). Érettség: **3** (helyben ellenőrzött, éles/valós felhasználói teszt nélkül).

| # | Megállapítás | Súly | Kritérium | Bizonyíték |
|---|---|---|---|---|
| A1 | A mobil „Még" gomb látható szövege „Még", de a hozzáférhető neve „További funkciók" → a látható címke nincs benne a névben | **serious** | 2.5.3 Label in Name (A) | axe `label-content-name-mismatch`, `#more-open`, 44 útvonalon (mind a 4 téma×méret kombinációban), `nav.js:38` |
| A2 | Billentyűzettel fókuszba kerülő elem **teljesen a fix alsó tabsor alá csúszik** (mobil) → a fókuszjelző nem látszik | **serious (AA új a 2.2-ben)** | 2.4.11 Focus Not Obscured (Minimum) | `obscured2.cjs`: a vizsgált mobil oldalakon 3–9/45 tabulátor-megállóból; képernyőkép: `screenshots/13-focus-obscured-mobile.webp` („Összes recept" a Kamra oldalon, y=800 px a 844 px-es nézetben). Ok: nincs `scroll-padding-bottom` a tabsor magasságára (`10-base.css:2` csak `scroll-padding-top`) |
| A3 | Az alapanyag-részletek párbeszédablakban a görgethető terület (`.ing-detail`) nem billentyűzettel elérhető/fókuszálható | **serious** | 2.1.1 Billentyűzet (A) | axe `scrollable-region-focusable`, Akadémia → alapanyag-modal, 390 és 1280 px |
| A4 | `#/elmeny`: címsor-sorrend ugrás (h3 „Olasz vacsoraest" h2 nélkül) | moderate | 1.3.1 (best-practice) | axe `heading-order` |
| A5 | `#/pro`: két azonos nevű görgethető táblázat-régió (`role=region`, `aria-label="Táblázat, görgethető"`) | moderate | best-practice landmark-unique | axe `landmark-unique` |
| A6 | A mobil tabsor feliratai 11 px-esek | alacsony | 1.4.4/olvashatóság (nem kritérium-sértés, de kicsi) | `30-shell.css:14` |
| A7 | A képek mind `alt=""` (dekoratív), a recept hero is | alacsony | 1.1.1 (megítélhető) | `kb2.json`: 47/47 kép üres alt |

Ami **jó** (VERIFIED): `lang="hu"`, útvonalankénti egyedi `<title>`, pontosan 1 `h1` minden vizsgált útvonalon, 0 címsor-ugrás a 14 vizsgált kulcsútvonalon, látható „Ugrás a tartalomra" hivatkozás (fókuszra előbukkan) amely a `<main tabindex=-1>`-re visz, útvonalváltáskor a fókusz a `main`-re kerül (`app.js:1099`), a navigáció elnevezett landmarkokkal (`aside/nav` aria-label), 3 px-es magas kontrasztú fókuszkeret (`10-base.css:15`, kék `rgb(31,95,191)`), natív `<dialog>` modálok (fókusz belép, Esc zár, fókusz visszatér a kiváltó gombra: VERIFIED a főzőmód és a tervhez-adás párbeszédablaknál), `aria-pressed` a kedvenc-gombon, `aria-live` a toast-on és az AI-beszélgetésen (`role=log aria-live=polite`), `prefers-reduced-motion` kezelés (`00-tokens.css:53`), az érintési célok 44–48 px-esek, reflow 320 px-en és 200 %-os betűméretnél és a WCAG szövegtávolság-felülírásnál **0 px vízszintes túlfutás** (VERIFIED, `kb.json`/`kb2.json`, 12 útvonal 320 px-en).

## 2. Automata (axe-core) eredmények

Beállítás: tagek `wcag2a, wcag2aa, wcag21a, wcag21aa, wcag22aa, best-practice`; **44 útvonal × {világos, Noir} × {390, 1440 px} = 176 oldalfutás** (receptek, recept, terv, konyha, AI, napló, bár, élmények, akadémia, Pro, közösség, funkciótérkép, kamra, lista, profil, szerveres stúdió, menük, tányér, szakácskönyvek, időzítők, mealprep, foodmatch, homebar, gasztro, budget chef, étterem, magazin, szezon, leftover, datenight, bbq, breakfast, street, dessert, sauces, coffee, academy, shoppingoptimizer, remix, family, vendégmenü).

| Szabály | Hatás | Útvonalak | Megjegyzés |
|---|---|---|---|
| `label-content-name-mismatch` | serious | 44 | csak a `#more-open` gomb (A1) |
| `heading-order` | moderate | 1 (`elmeny`) | A4 |
| `landmark-unique` | moderate | 1 (`pro`) | A5 |
| `color-contrast` | – | **0 megsértett** | de **116 „incomplete"** (axe nem tudta eldönteni): a mobil tabsor feliratai az aktív elem ::before háttere miatt, és fedett elemek – ezeket kézzel/tokenekkel kellett megítélni |

Kontraszt kézi/token-szinten: a repó `tools/contrast.py` táblázata mind a kulcspárra megfelel (szöveg ≥4,5:1, nem-szöveg ≥3:1) mindkét témában, pl. `muted/surface` 5,95 (Világos) és 7,27 (Noir), `field-line/surface` 3,76 / 4,40, `focus/bg` 5,79 / 9,34 (VERIFIED a script kimenetén). A tabsor tényleges pixel-kontrasztja NOT_VERIFIED.

Állapot-alapú axe-futtatás (390 / 1280 px): főzőmód-párbeszéd, tervhez adás, alapanyag-részlet, ital-részlet, AI-beszélgetés prompt után, üres találati állapot, kamra bejelölve, mobil „Még" lap. Egyetlen új szabálysértés: **A3** (`scrollable-region-focusable`, alapanyag-modal) + A1 ismétlődése. Egy átmeneti `color-contrast` jelzést a főzőmód-modalon (1280 px, `ul > li > .num`) **nem sikerült reprodukálni** (ismételt futtatás 0 – átmeneti animációs állapot, NOT_VERIFIED).

## 3. Kézi billentyűzet-, fókusz- és célméret-ellenőrzés (VERIFIED)

| Vizsgálat | Eredmény |
|---|---|
| Első Tab a kezdőlapon | „Ugrás a tartalomra" (skip link), utána kereső, téma, profil, oldalsáv – logikus sorrend |
| Skip link | Enter → `MAIN#main` fókuszban |
| Tab-megállók a tartalom előtt (desktop, receptek) | 19 a 30-ból az oldalsáv/fejléc – a skip link ezt ellensúlyozza |
| Főzőmód modal | megnyitáskor a fókusz a lépésszövegre (`#cook-mode-step`, `tabindex=-1`) kerül; Tab körbejár a modalon belül (Időzítő, Felolvasás, Leállítás, Hangparancs, Ébren tartás, Hozzávalók, Következő, Bezárás), majd a böngésző kezelőszervére lép (natív modál viselkedés); Esc zár, fókusz visszatér a „Főzés folytatása" gombra |
| „Következő" lépés | a fókusz az új lépésszövegre ugrik (jó; képernyőolvasónak megfelelő), állapotsor `#chef-status` (aria-live), `progressbar` |
| Tervhez adás modal | Bezárás gomb → nap → étkezés → Hozzáadás; Esc után fókusz a „Tervhez adom" gombon; címke `aria-labelledby` megfelel |
| Kedvenc-gomb | Enter/Szóköz kapcsol, `aria-pressed` frissül, a fókusz a gombon marad |
| Kereső | gépelés közben a fókusz a mezőben marad (újrarenderelés után visszaállítva); találatszám `#count` élő régió |
| Mobil „Még" lap | megnyitás → fókusz a lapon belül; Esc → fókusz visszakerül a `#more-open` gombra |
| Célméret (WCAG 2.5.8 min. 24×24) – mobil, 11 útvonal | 0 elem <24 px, kivéve: a jelölőnégyzetek (22×22), de azok **48 px magas címkesorban** vannak (a tényleges kattintási felület 306×48; VERIFIED), és egy futószövegbe ágyazott, 22 px magas hivatkozás az AI oldalon (szövegen belüli kivétel) |
| Célméret <44 px (belső elvárás) | kezdőlap 6, receptek 21, recept 43 (nagyrészt jelölőnégyzetek és kisebb szöveges hivatkozások), terv 5 – tájékoztató adat |
| Reflow (320 px, WCAG 1.4.10) | 0 px túlfutás 12 útvonalon |
| Szövegméret 200 %, szövegtávolság-felülírás | 0 px túlfutás, 0 levágott gomb a vizsgált recept-oldalon (`bypassCSP` mellett injektált stílussal) |
| Húzás (2.5.7) | a heti terv sorai `draggable`, de van gombos alternatíva („Áthelyezés" párbeszéd, `moveto`) – INFERRED a kódból, kézzel nem végigpróbálva |
| Fókusz takarása (2.4.11) | **HIBA** (A2), mobil; desktopon 0 eset |
| Autentikáció (3.3.8) | a háztartási kód jelszó-mező, beillesztés engedett; nincs kognitív teszt – megfelel (INFERRED) |

## 4. Nem fedett vagy nem ellenőrizhető
- Képernyőolvasós működés (bejelentések sorrendje, az élő régiók ténylegesen felolvasott szövege, a `role=log` AI-szál, a főzőmód időzítő-lejáratjelzése): NOT_VERIFIED.
- A főzőmód **hangparancs** és a **felolvasás** (Web Speech API) böngészőfüggő; headless Chromiumban nem tesztelhető (NOT_VERIFIED).
- Windows nagy kontraszt/`forced-colors`, `prefers-contrast`: nincs CSS-támogatás (`forced-colors` nincs a stíluslapokban, grep) → várhatóan hiányos; nem teszteltem.
- Villogás: a lejárt időzítő `blink` animációja (`50-catalog-recipe.css:49`) 1 Hz alatti, reduced-motionnél kikapcsol – INFERRED, nem mértem.
- Valódi érintőképernyős/mozgássérült kezelés, hangvezérlés (Voice Control) nem tesztelt.

## 5. Javasolt javítások (PROPOSED)
1. **A1:** a „Még" gomb `aria-label`-je legyen „Még – további funkciók" vagy az `aria-label` kerüljön el és a látható szöveg adjon nevet (a nevet `Még`-gel kell kezdeni).
2. **A2:** `html { scroll-padding-bottom: calc(var(--tabbar-h) + var(--safe-b) + 12px); }` mobilon (a tabsor megjelenése szerint) – a böngésző a fókuszt a tabsor fölé görgeti. Regressziós teszt: Playwright `elementFromPoint` ellenőrzés (mint `obscured2.cjs`).
3. **A3:** `.ing-detail` kapjon `tabindex="0"`, `role="region"` és `aria-label`, vagy ne legyen önálló görgethető régió (a modál görgessen).
4. **A4/A5:** címsor-szintek javítása az `elmeny` nézetben; egyedi `aria-label` a Pro táblázatokon.
5. Axe-futtatás beépítése a `tests/browser.cjs`-be a kulcsútvonalakra (0 új hiba kapu), valamint modál-állapotokra.
6. Rendszeres kézi képernyőolvasós menet (NVDA+Chrome, VoiceOver+Safari iOS) a kulcsfolyamatokra: keresés → recept → főzés; heti terv; kamra; lista.
7. `forced-colors` és `prefers-contrast` támogatás; a tabsor feliratainak méretnövelése (≥12 px).
8. Receptképek: informatív `alt` az adatmodellben (lásd 12. dokumentum), vagy tudatos döntés a dekoratív kezelésről a hero-képnél.
