# Vizuális és interakciós átadás

## Tokenek és hierarchia

A pontos értékek egyetlen forrása a [tokens.css](tokens.css). Négy paletta van: klub világos/sötét, páros világos/sötét. A `canvas`, `surface`, `surface-alt`, `ink`, `muted`, `line`, `accent`, `on-accent`, `highlight`, `on-highlight`, `positive`, `danger`, `focus` szerepekhez kötöttek; az új keretben nem szabad képernyőnként új sötét háttérre régi sötét betűt örökíteni.

| Szerep | Klub nappal | Klub este | Páros nappal | Páros este |
|---|---|---|---|---|
| Háttér | `#f5efe5` | `#20182e` | `#fff0e7` | `#301b2a` |
| Felület | `#fffaf2` | `#30243f` | `#fff9f1` | `#422636` |
| Fő szöveg | `#2c213a` | `#fff7ed` | `#452432` | `#fff2e8` |
| Akcentus | `#6335d3` | `#c7aaff` | `#a72d4a` | `#ffb1ba` |

Térközök: 4/8/12/16/24/32/48/64 px. Lekerekítés: 12 px vezérlő, 24 px kártya, teljes chip. Fókusz: 3 px, 4 px eltartás; a kvíz kiválasztási/helyességjelölése nem helyettesíti a billentyűzetfókuszt. Finom hover/active 140 ms, nagyobb váltás legfeljebb 220 ms. `prefers-reduced-motion` esetén nincs animáció.

Töréspontok: 600 px mobilkártyarendezés, 900 px alatt mobil/tablet alsó navigáció, felette asztali felső navigáció, 1440 px TV-méretezés, legfeljebb 550 px magas fekvő képernyőn külön tömörítés. Rétegek: alap tartalom; 10 navigáció; 20 bemutatósáv; natív dialog a böngésző felső rétegén. A tokenek tervezési alapok, a futó termék még nem használja őket.

## Navigáció és képernyőtér

- Mobilon öt feliratos cél a Társasestben, négy a Páros estben. Safe area + tartalmi alsó ráhagyás. Asztalon felső navigáció.
- Aktív körben a böngésző terméknavigációja eltűnik. Egy kompakt fejléc, kérdés, válaszok és a szükséges visszajelzés marad.
- A galéria bemutatósávja nem termékkomponens. A tényleges méretezési tesztek `focus=1` nézetben futnak.
- A normál méretű aktív kvíz elfér egy képernyőn a tesztelt viewportokon. Szövegnagyításnál a vágás helyett olvasható függőleges görgetés engedhető; a fizikai Safari eszköztárának, billentyűzetének és dinamikus viewportjának vizsgálata külön átvételi feladat.

## Komponensszerződés

| Komponens | Kötelező megjelenés / állapot |
|---|---|
| Gomb | primary/secondary, hover, 1 px active, fókusz, disabled; loading szöveggel, nem csak forgóval |
| Játékkártya | egy saját borító, cím, rövid mondat, létszám/idő/nehézség, teljes kártya indítható; nincs képnyújtás |
| Játékbemutató | poszter, rövid hangulati mondat, három szabály, egy kiemelt következő lépés; hosszú cím és 18+ olvasható |
| Avatárválasztó | a 12 figura névvel felolvasható; egy kiválasztott elem; lobbyban/ranglistán ugyanaz a karakter |
| Kódmező | hat számjegy, mobilon numerikus billentyűzet, címke és szöveges hiba, nem csak piros keret |
| Kvízválasz | A–D a felső sarokban; szöveg a mezőben; gomb telefonon, csak olvasható lista TV-n; felfedés külön címkével |
| Óra | látható szám és gyűrű; a tényleges kliens nem jelenti be másodpercenként screen readernek; itt rögzített mintaidő |
| Visszajelzés | küldés / visszaigazolás / várakozás / hiba külön állapot; helyes választ csak felfedéskor |
| Ranglista | személy, karakter, helyezés és pont; TV nem versenyző; új parti a befejezés után |
| Privát lap | explicit megnyitás, külön takart nézet; takaráskor az előző titkos tartalom nincs a DOM-ban |
| Modal | natív dialog, fókuszcsapda, Esc, kilépés és maradás; Páros titkos nézetben a Takarás azonnali |
| Üres/hiba | rövid ok, adatokra gyakorolt hatás, konkrét következő lépés; nincs kitalált siker |

## Képek és betűk

| Megőrzött forrás | Használat / vágás |
|---|---|
| `tarsas/images/club-hero-v2.webp` | nyitóillustráció; `object-fit:cover`, mobil 74% közép; külön HTML-szöveg, sötétített alátét |
| `tarsas/images/club-pairs-v2.webp` | Páros saját nyitóképe és ajánló; mobil alulról sötétített vágás |
| `tarsas/images/covers/cover-{00,01,03,05,06,12}.webp` | hat külön borító; katalógus 16:10; poszter `cover`, az arány megtartásával |
| `tarsas/images/club-avatars-v2.webp` | 4×3 atlasz; körbevágott 42/56 px-es karakterek. Nagyításkor a szélek színes maradványai láthatók: teljes képes avatárlaphoz tisztítás/csere szükséges |
| `tarsas/kozos-kviz/images/person-curie.webp` | képes kérdés; `contain`, teljes portré; semleges alt |
| `parliamo/fonts/` Figtree, Young Serif | meglévő helyi OFL betűk, latin + magyar kiterjesztés; `font-display:swap`; a keretbe később saját közös betűútvonal kerülhet |

A galéria nem növeli a jelenlegi alkalmazások offline csomagját. Az elsődleges hero azonnal töltődik, az alkalmazásba történő bekötéskor a hajtás alatti képeket késleltetve kell kérni. Nem keletkezett új kép vagy új licencigény.

**2026-12-01-i pontosítás:** a `tarsas/images/club-covers/*.svg` húsz fájljának közvetlen XML-feldolgozása sikeres. A korábbi, literális escape-ekre alapozott hibamegállapítás a megjelenített kimenet téves értelmezése volt; az eredeti SVG-k érvényesek és változatlanul megőrzendők. A `studio-avatars.webp` korábbi képnézőhibája önmagában szintén nem bizonyít hibás fájlt. A galéria a külön WebP-borítókat használja.

## Átadás a 4. fázisnak

1. A tokenek és szemantikus komponensek átemelése a közös keretbe, nem a galéria teljes `design.js`-ének termékkódba másolása.
2. Katalógus a meglévő 35 játékleírásból/adapterből; valódi célútvonal, mentett szűrők, teljes szűrőmátrix és tartalom. A hat példakártya nem új tartalomforrás.
3. Az órát, pontot, egyszeri választ és helyességet a tényleges backend-szerződés vezérli. A mintaképernyőn látható 13 mp / 567 pont nem számítás.
4. `BACKEND-ROLE-01` és `BACKEND-CLOSE-02`: a galéria külön TV-t és lezárt szobát mutat; a terv szerinti szerep/zárás API még nincs megvalósítva.
5. Valódi Pair memória/határlista/eredménypolicy, háttérbe váltás és BFCache teljes regresszióval. A galéria takarási mintája nem a működő Pair lecserélése.
6. Hang/rezgés/állandóan látható feedback a meglévő beállítások tiszteletben tartásával. Fizikai iPhone/Android szükséges; böngészőemuláció nem bizonyít hardverjelzést.
7. QA-01 elavult 400 pontos teszt és MERGE-01/#127 tartalomösszefésülés rendezése, cache/adatmigráció, majd az éles átállás külön ellenőrzése.
