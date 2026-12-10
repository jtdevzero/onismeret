# 14 – Teljesítményaudit

Audit fázis J. Dátum: 2026-12-10. Szkriptek és nyers kimenet: `/tmp/claude-0/s/332131126910/scratchpad/audit/` (`perf.cjs` → `perf.json`, `perfgz.cjs` → `perf-gzip.json`, `search.cjs` → `search.json`, `sw2.cjs`, `srv.cjs`/`srvgz.cjs`, szintetikus katalógus: `audit/scale/`).

## 0. Mérési környezet (kötelező figyelembe venni)

- Helyi **headless Chromium 158.0.8127.88**, Linux VM (4 vCPU, 16 GB RAM), **loopback** statikus node-szerver. Nincs hálózati késleltetés, nincs valós eszköz, nincs GPU-profil. Az abszolút értékek **laborértékek**, nem mezőadatok (CrUX/RUM): éles teljesítmény **NOT_VERIFIED** (az éles URL tiltott).
- „Asztali" profil: 1440×900, nincs fojtás, tömörítés nélküli szerver (a GitHub Pages gzip-et ad: lásd a gzip-méretek, INFERRED a szerver beállításáról).
- „Mobil, fojtott" profil: 390×844, DPR 2, érintés, **CPU 4× lassítás**, hálózat 1,6 Mbit/s le, 150 ms RTT (≈ „lassú 4G"). Két futás: tömörítetlen kiszolgálással (`perf.json`, elméleti legrosszabb eset) és gzip-es kiszolgálással (`perf-gzip.json`, valószerűbb).
- Minden szám egy futás értéke (útvonalanként 1 hideg betöltés, +2,5 s várakozás), nem mediánja több ismétlésnek → ±10–20 % szórás elképzelhető.
- Jelölés: **MÉRT** = ebben az auditban mért; **BECSÜLT** = számított/extrapolált, külön jelölve.

## 1. Összefoglaló

Pontszám: **teljesítmény 7/10**. Érettség: **3**. Indoklás: kis, függőségmentes kód, azonnali első festés, kiváló gyorsítótárazás és offline működés; de a teljes adatkészlet (1,6 MB, ~278 KB gzip) előre betöltődik, a kód 25 külön modul-kérés, és három nézet (Bár, Kamra/Profil, Akadémia) az összes elemet egyszerre rendereli (4–13 ezer DOM-csomópont). A skálázás 5000 receptre még működik, de a keresés lineárisan lassul, és a teljes oldal-újrarenderelés a gépelés minden billentyűjére lefut.

Kulcsmérések:
- **LCP asztali: 308–868 ms** (medián ≈ 420 ms), **CLS 0–0,006**, FCP 308–868 ms (MÉRT).
- **LCP mobil (fojtott, gzip): 4,4–7,0 s** (a hero/kártyakép és az adatbetöltés együtt); FCP ≈ 0,72 s (a vázképernyő gyorsan megjelenik). Tömörítetlen kiszolgálásnál 11–14 s (MÉRT, elméleti legrosszabb).
- Kezdeti letöltés (nyers → gzip): HTML 4,2 KB → 1,5 KB; CSS 80,1 KB → 16,0 KB; JS 25 modul 308,6 KB → ~96–114 KB; JSON 1 599 KB → ~278 KB; betűtípus 25–108 KB (útvonalfüggő); összesen vázképernyőhöz **~2,05 MB nyers (~0,45 MB gzip)**, képek nélkül (MÉRT/számított).
- Kérések: 38 (képmentes útvonalak) – 81 (receptek, 24 kártyakép + …) (MÉRT).
- Memória (JS heap): 4–8 MB (MÉRT), 5000 receptnél 23,5 MB (szintetikus, MÉRT).
- Offline: a váz és az adatok a SW-ből töltődnek, a már látott képek is (MÉRT); a nem látott képek offline hiányoznak.

## 2. Útvonalankénti mérés (asztali, fojtás nélkül, MÉRT)

| Útvonal | FCP ms | LCP ms | LCP elem | CLS | Kérések | DOM elem | JS heap MB | Script ms | Layout ms | Letöltés KB (nyers) | ebből kép KB |
|---|---|---|---|---|---|---|---|---|---|---|---|
| `#/` kezdőlap | 560 | 564 | IMG.ph (hero) | 0 | 68 | 945 | 6,9 | 6 | 104 | 2 913 | 797 |
| `#/receptek` | 532 | 760 | IMG.ph | 0 | 81 | 906 | 6,2 | 25 | 64 | 3 750 | 1 701 |
| `#/recept/shakshuka` | 576 | 580 | hero IMG | 0 | 47 | 878 | 7,8 | 12 | 118 | 2 467 | 419 |
| `#/terv` | 308 | 308 | H1 | 0 | 38 | 533 | 6,1 | 7 | 36 | 2 049 | 0 |
| `#/konyha` | 360 | 360 | P | 0 | 38 | 364 | 6,1 | 9 | 25 | 2 049 | 0 |
| `#/ai` | 400 | 400 | P | 0 | 38 | 337 | 5,2 | 10 | 33 | 2 049 | 0 |
| `#/naplo` | 552 | 552 | P | 0 | 38 | 1 414 | 6,1 | 8 | 121 | 2 049 | 0 |
| `#/bar` | 868 | 868 | IMG | 0 | 50 | **13 231** | 4,2 | 24 | **460** | 2 854 | 805 |
| `#/akademia` | 416 | 416 | H1 | 0 | 38 | **4 375** | 4,0 | 9 | 242 | 2 049 | 0 |
| `#/lista` | 416 | 416 | IMG (fejléc) | 0 | 38 | 295 | 6,1 | 6 | 22 | 2 078 | 45 |
| `#/kamra` | 356 | 388 | IMG (fejléc) | 0 | 39 | **4 346** | 7,0 | 15 | 116 | 2 093 | 44 |
| `#/profil` | 496 | 548 | IMG (fejléc) | 0,006 | 39 | **4 568** | 7,2 | 8 | 154 | 2 160 | 111 |

(A „Letöltés" oszlop tömörítetlen, mert a mérő szerver nem tömörít; a 2 049 KB alap = 1 599 KB JSON + 316 KB JS + 80 KB CSS + 4 KB HTML + betűtípusok.)

Mobil, fojtott (CPU 4×, 1,6 Mbit/s, 150 ms RTT), **gzip-es kiszolgálás** (MÉRT, 1 futás):

| Útvonal | FCP ms | LCP ms | Kérés | Letöltés KB | Script ms | Layout ms |
|---|---|---|---|---|---|---|
| `#/` | 744 | 5 908 | 50 | 823 | 61 | 213 |
| `#/receptek` | 740 | 5 524 | 44 | 864 | 62 | 123 |
| `#/recept/shakshuka` | 728 | 4 364 | 39 | 639 | 45 | 219 |
| `#/bar` | 712 | 7 028 | 45 | 1 038 | 50 | **2 117** |

Megjegyzés: az FCP gyors (a `skeleton` vázképernyő a HTML-ből jön), az LCP viszont megvárja az összes adatot (7 JSON) **és** a hero-képet; a sávszélesség-fojtás mellett a 278 KB adat + 371–585 KB kép dominál. Mobil CLS: 0 (kezdőlap, receptek, recept, bár); a tömörítetlen futásban a `#/profil` 0,0707, a `#/lista` 0,0203 (mindkettő <0,1, de nem nulla – a fejléc-kép és a lista utólagos rendezése valószínű ok, INFERRED).

## 3. Betöltési költség bontása

| Elem | Nyers | gzip | Kérés | Megjegyzés |
|---|---|---|---|---|
| `index.html` | 4,2 KB | 1,5 KB | 1 | szigorú CSP |
| `styles.css` (generált, 8 forrásfájl) | 80,1 KB | 16,0 KB | 1 | mind az oldalra, kritikus CSS nincs külön |
| JS (`js/**`, 25 modul, `app.js` 162 KB) | 308,6 KB | ~96 KB egyben / ~114 KB modulonként | **25** | bundler nincs → modulvízesés (importlánc) |
| `data/recipes*.json` | 729,8 KB | 93,7 KB | 2 | `steps` a gzip-méret 40 %-a (35 KB), `video` 4,5 KB |
| `data/ingredients.json` | 242,0 KB | 36,6 KB | 1 | |
| `data/ingredient-notes.json` | 324,0 KB | **87,7 KB** | 1 | csak az alapanyag-részletnél kell, **induláskor betöltődik** |
| `data/drinks*.json` | 302,5 KB | 53,7 KB | 2 | `steps` 13,9 KB gzip |
| Betűtípusok (Fraunces, Manrope woff2) | 25–108 KB | – | 1–4 | útvonalfüggő |
| Receptfotó bélyeg (480 px) | átlag ~20 KB | – | 24/oldal | `t/` mappa összesen 3,9 MB |
| Receptfotó teljes (960 px) | medián 59 KB, max 249 KB | – | | hero/modális; **ital-kártyák teljes méretű képet töltenek** (nincs `t/` verzió, átlag ~56 KB) |

Ami **nem** kell az első festéshez, de betöltődik: ingredient-notes (88 KB gzip), italadatok (54 KB gzip) és a receptek lépései (35 KB gzip) ≈ **177 KB gzip ≈ 63 %** az adat 278 KB-jából az összes útvonalon, még a `#/terv`-en is (MÉRT: minden útvonalon azonos 1 599 KB JSON).

## 4. Keresési késleltetés (MÉRT, asztali, fojtás nélkül)

Módszer: a receptkereső mezőbe `input` esemény, mérés az eseménytől két `requestAnimationFrame`-ig (a teljes oldal-újrarenderelés és festés).

| Katalógus | `csirke` | `csirkemell sajt` | `a` | `paradicsom` | `xyzzy` (0 találat) |
|---|---|---|---|---|---|
| **Valós (1000 recept / 600 ital)** | 63 ms | 27 ms | 35 ms | 35 ms | 28 ms |
| **Szintetikus (5000 recept / 1000 ital)** | 133 ms | 58 ms | 113 ms | 52 ms | 48 ms |

Kódelemzés (`app.js:281-300, 1483`): minden billentyűre (`input` esemény, **nincs debounce**) a teljes `main.innerHTML` újraépül; a lista előtt **minden** receptre számolódik `mac()`, `why()`, `pantryMatch()`, és a keresés minden receptre újraépít egy normalizált szöveget (`recipeMatches`, nincs előre számolt index). Az idő tehát O(N), a mobil (4× CPU) becslése 1000 receptnél ≈ 100–250 ms, 5000 receptnél ≈ 200–530 ms billentyűnként (BECSÜLT: 4× szorzás, nem mért).
Útvonalváltás (hash → render → 2 rAF): valós/szintetikus: `#/bar` 420 / 646 ms, `#/receptek` 31 / 89 ms, `#/kamra` 92 / 91 ms, `#/terv` 40 / 36 ms (MÉRT).

## 5. Memória és service worker

- JS heap 4–8 MB útvonalanként (MÉRT, `Performance.getMetrics`); szintetikus 5000 recept/1000 ital: **23,5 MB** (a keresőoldalon). Szivárgás-vizsgálat nem történt (NOT_VERIFIED; a teljes újrarenderelés a DOM-ot cseréli, az eseménykezelők delegáltak – nincs ismert szivárgás).
- **Service worker** (`sw.js`, hash-elt gyorsítótárnév, `skipWaiting` + `clients.claim`): 52 elemet előgyorsítótáraz telepítéskor (váz, kód, adatok; ~2,0 MB nyers), a képeket lustán (`etrend-img-<hash>`), cache-first.
  - **MÉRT** (`sw2.cjs`): regisztráció + újratöltés után a lap vezérelt; offline újratöltés → a váz, a 24 receptkártya és 46 már látott kép betöltődik, JS-hiba 0; a korábban nem látott receptlap szövege megjelenik, de a hero-kép offline hiányzik (0 px).
  - Az alkalmazás csak `https:` alatt regisztrálja a SW-t (`app.js:1641`), `localhost`/`127.0.0.1`-en nem; a teszt manuálisan regisztrált.
  - Hiányosságok (INFERRED a kódból): nincs frissítés-értesítés (az új változat a következő betöltéskor él), nincs navigációs előbetöltés, a képgyorsítótárnak **nincs felső korlátja/kiürítési szabálya** (ma ≤ ~18 MB, de több ezer képnél korlátlanul nő), nincs háttérszinkron a szerveres hívásokhoz.
  - Éles SW-viselkedés (GitHub Pages fejlécek, `Cache-Control`, a sw.js frissülése): NOT_VERIFIED.

## 6. Skálázás: 5000 recept / 1000 ital / 1000 alapanyag / 50 konyha / több ezer kép

| Dimenzió | Ma (MÉRT) | Cél | Becslés / mérés | Következmény |
|---|---|---|---|---|
| Receptek | 1000: JSON 730 KB (94 KB gzip) | 5000 | **MÉRT** szintetikus: JSON 2,77 MB nyers / ~474 KB gzip; boot (nav látható) 345 ms vs 290 ms; heap 23,5 vs 6,5 MB; keresés 48–133 ms vs 27–63 ms | működik, de az előbetöltés ~0,5 MB gzip; a mobil LCP-t tovább rontja |
| Italok | 600: 303 KB (54 KB gzip) | 1000 | **MÉRT** szintetikus: 482 KB nyers / 82 KB gzip; `#/bar` útvonalváltás 420 → 646 ms | a Bár **nincs lapozva** (13 231 DOM-elem 600-nál, `app.js:724`); 1000 italnál ≈ 22 ezer elem **BECSÜLT**, mobil layout 2,1 s → ~3,5 s |
| Alapanyagok | 1000: 242 KB + 324 KB jegyzet (124 KB gzip) | 1000 (+növekedés) | a Kamra és a Profil 1000 jelölőnégyzetet renderel (4,3–4,6 ezer elem, MÉRT); az Akadémia 1000 sort | 1000 körül még elfogadható, 2–3 ezer fölött virtualizálás kell (BECSÜLT) |
| Konyhák | 23 | 50 | **BECSÜLT**: a konyhasáv (`cuisine-shelf`) és az országmenük egy görgethető sáv, 50 elemnél tovább nő a DOM és a hero-szintű kártyák képe; a szerkezet lineáris, nem mért | alacsony hatás |
| Képek | 197 (+198 bélyeg) = 13,9 + 3,9 MB, a repóban | „több ezer" | **BECSÜLT**: 5000 recept-kép × ~59 KB medián = ~295 MB + ~100 MB bélyeg (a repó mérete, a Pages-telepítés ideje); a `img` gyorsítótár kiürítés nélkül nő | a lazy-loading és a bélyegképek jók; kell: CDN + `srcset` + gyorsítótár-kiürítés |
| localStorage | legrosszabb eset 2,03 MB | – | **MÉRT** (lásd 10. dok.) | az 5 MB kvótán belül |
| Teljes előbetöltött adat | 278 KB gzip | 5000/1000/1000 | ≈ **0,45 (recept) + 0,09 (ital) + 0,04 + 0,09 (alapanyag+jegyzet) ≈ 0,67 MB gzip** BECSÜLT | a mobil LCP-t ~+1,5–2 s-sal rontaná a mért 1,6 Mbit/s profilon |

Összegzés: a jelenlegi architektúra (mindent előre betöltő statikus JSON + teljes DOM-újrarenderelés) **5000 receptig technikailag működik**, de felhasználói élményben a mobil keresés és a mobil első betöltés romlik; **1000 ital** a Bár nézetet törné meg (lapozás nélkül).

## 7. Legnagyobb hatású optimalizálások (PROPOSED, hatás szerint rendezve)

| # | Intézkedés | Várható hatás | Becsült erőfeszítés |
|---|---|---|---|
| 1 | **Adat szétbontása**: induláskor csak a recept-/ital-*index* (név, konyha, étkezés, idő, tételek, kép), a `steps`/`video`, az `ingredient-notes` és az italok lépései igény szerint | −177 KB gzip (−63 %) az első betöltésből minden útvonalon; 5000 receptnél relatíve többet | közepes |
| 2 | **Lapozás/virtualizálás** a Bárban (600 → 24+/oldal), a Kamrában, a Profilban, az Akadémián | DOM 13 ezer → ~1 ezer, mobil layout 2,1 s → <0,3 s (BECSÜLT), a Bár LCP javul | alacsony–közepes (a Receptek már lapozott: `PAGE_SIZE = 24`) |
| 3 | **Keresés**: előre számolt normalizált keresőindex (egyszer, idle), 120–150 ms debounce, részleges DOM-frissítés (csak a lista) a teljes `main` helyett | billentyűnkénti költség ~ nagyságrendet csökken; 5000 receptnél is <30 ms (BECSÜLT) | közepes |
| 4 | **JS csomagolás** egy (vagy két: mag + stúdiók) modullá, `modulepreload` vagy bundler + lusta stúdió-nézetek | 25 → 1–3 kérés; a modulvízesés megszűnik (mobil RTT 150 ms × mélység) | közepes |
| 5 | **Kép**: `srcset`/AVIF, ital-bélyegképek (`t/`), a hero `fetchpriority=high` + előtöltés, a kép-gyorsítótár kiürítése (LRU, max N MB) | −300–600 KB mobilon a Bárban/receptek oldalon; LCP −1–2 s mobilon (BECSÜLT) | alacsony |
| 6 | **Tömörítés és fejlécek** az éles szerveren: Brotli, `Cache-Control: immutable` a hash-elt eszközökre | a gzip → Brotli ≈ −10–15 % (BECSÜLT); ellenőrizendő, hogy a Pages mit ad (NOT_VERIFIED) | alacsony |
| 7 | **SW**: frissítés-értesítés („Új verzió elérhető"), navigációs előtöltés | UX, nem sebesség | alacsony |
| 8 | **Betűtípus**: a latin-ext fájlok csak szükség esetén (unicode-range) – ma 2–4 woff2 / útvonal | −30–70 KB | alacsony |
| 9 | Kritikus CSS inline az első festéshez; a 80 KB CSS ma teljesen blokkoló | FCP −100–200 ms mobilon (BECSÜLT) | alacsony |
| 10 | RUM (web-vitals) hozzáadása opt-in alapon, hogy az éles LCP/INP mérhető legyen | adat | alacsony |

## 8. Nem mért / BLOCKED
- Éles hálózati teljesítmény, CDN, HTTP/2–3, tömörítés, valós mobil eszköz, INP (interaktivitás-metrika nincs mérve; a keresés késleltetése közelítő proxy) – NOT_VERIFIED.
- Több ismétlés/medián és variancia; hideg vs meleg gyorsítótár összehasonlítás csak a SW-teszt szintjén.
- Energiafogyasztás, akkumulátor, hosszú távú memória-szivárgás.
- 50 konyha és több ezer kép **nincs ténylegesen szimulálva**, csak becsült.
