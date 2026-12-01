# 3. fázis — ellenőrzés és kiadási státusz

## Hatókör

Kizárólag a dokumentációba ágyazott, statikus látványtervek vizsgálata. A `tarsas/`, `paros/`, backend, kérdésbank, éles cache és személyes tárolók nem változnak ebben a fázisban. A mintaképernyő sikeres vizsgálata nem jelent új játékfunkciót, új online szerepkezelést vagy új pontozást.

## Elvégzett ellenőrzések

| Vizsgálat | Eredmény |
|---|---|
| `npm run build` | Sikeres; nem okozott változást a generált termékfájlokban |
| `npm test` | 547 sikeres ellenőrzés, 0 hiba; engedélyezett Chromium-futtatással |
| `node --check design.js` | Sikeres |
| Galéria Chromium elrendezési mátrix | 608 sikeres eset; 37 képernyő × 8 méret × 2 téma + 4 TV-nézet × 2 TV-méret × 2 téma |
| Méretek | 320×568, 375×667, 390×844, 430×932, 768×1024, 1024×768, 1440×900, 844×390; TV 1920×1080 és 3840×2160 |
| Vízszintes túlcsordulás, hibás kép | Egyik tesztelt nézetben sincs |
| Mobil/tablet/desktop navigáció | A katalógus/kezdőlap/beállítás típusú nézeteken minden tesztméretben látszik teljes navigáció; nincs 600–900 px közötti rés |
| Aktív kvíz | Kérdés/hosszú kérdés/TV/kép/felfedés/szavazás: normál szövegmérettel nincs függőleges görgetés vagy levágott válasz |
| axe WCAG 2 A/AA, 2.1 AA, 2.2 AA szabályok | 148 vizsgálat, 0 automatikusan észlelt sértés: 37 képernyő × 390/1440 px × 2 téma; nem teljes WCAG-tanúsítás |
| TV | 4 teljes, csak olvasható válasz; nincs válaszgomb; helyes jelölés csak a felfedési mintán |
| Mintafolyamat | Válasz→küldés→várakozás→felfedés; aktív körben nincs új parti |
| Titkos lap | Esc után a privát választó eltűnik a DOM-ból, az átadási nézet látszik |
| Beleegyezés | A felnőtt határlista továbbgombja külön jóváhagyásig letiltott |
| Mezőhiba | Rövid szobakód `aria-invalid` és szöveges hiba; 6 számjegyből minta lobby |
| Billentyűzet/modal | Ugrólink, Esc bezárás, fókuszjelzés; natív dialog |
| Téma/keresés | Témaváltás és név szerinti példakeresés sikeres |
| Végső fejléc és közvetlen linkek | További 40 célzott ellenőrzés sikeres; Páros 4, Társasest 5 cél a logóval együtt; href és kattintási cél egyezik |
| Személyes tárolás | Új böngészőkörnyezetben a próba után localStorage=0 és sessionStorage=0 |
| 200% alapszöveg | A páros beszélgetőkártya nem lóg ki vízszintesen; az első futáson talált grid-hibát javítottuk |
| Csökkentett mozgás | A loading-forgó animációja `none` |
| Képernyőképek | 22 Chromium-kép; a főoldal mobil/desktop, a kvíz mobil/TV, valamint a páros titkos nézet megnyitva is ellenőrizve |

A részletes sikeres gépi összesítés a [verification.json](verification.json) fájlban szerepel. A teszt nem támaszkodik valódi szobára, valós pontszámra vagy személyes névre. A CSP változatlanul tiltja a hálózati adatkapcsolatot. Az axe-t a tesztben azonos eredetű route szolgálja ki.

## Nem igazolt / következő fázis

- Fizikai iPhone, Android, TV/projektor; Safari/Firefox; mobil billentyűzet és dinamikusan összehúzódó böngészősáv; VoiceOver/TalkBack/NVDA teljes kézi átvétel.
- Minden képernyő minden elemének kézi kontrasztmérése, 200%-os szövegnagyítás és 400%-os reflow teljes mátrixa. Az axe automatikus kontrasztvizsgálata nem helyettesíti a képes hátterek kézi ellenőrzését.
- Valódi hang, haptika, időzítő, pontozás, multiplayer, offline játék és adatátvétel: a galéria nem implementálja. A `Q_TV` tervezett nem versenyzői szerepe és a lezárt szoba új backend-munka.
- Az avatáratlasz körbevágott kisméretű használata elfogadható a mintában; nagy avatárképnél a színes szélmaradványokat javítani kell. A régi SVG-család hibájára vonatkozó állítást a 2026-12-01-i közvetlen XML-ellenőrzés visszavonta; a fájlok érvényesek.
- QA-01: az örökölt teljes Társasest QA fix 400 pontos elvárásának javítása; MERGE-01: #127 tartalmi összeegyeztetése. Ez a fázis ezeket nem jelöli lezártnak.

## Teljesítmény

A galéria saját HTML+CSS+JS forrása körülbelül 61 kB tömörítés nélkül, a meglévő képek és helyi fontok nélkül. Ez fájlméret, nem betöltésiidő-mérés. Nincs új runtime-függőség vagy külső betű-/képkérés. LCP, INP, CLS és valós készülékes reakcióidő nem lett megmérve; a statikus mintán mért számok amúgy sem bizonyítanák a későbbi játékalkalmazás teljesítményét.

## Nyilvántartás

| ID | Prioritás | Elfogadási feltétel | Állapot | Fájlok / ellenőrzés | Publikálás |
|---|---|---|---|---|---|
| VIS-01 | P1 | Két termék, két téma, közös tokenek | Implementált, tesztelt | tokens.css, design.css; 148 axe | Galéria, nem runtime |
| VIS-02 | P1 | Mobil/desktop főoldal és katalógus, filmplakátos bemutató | Implementált, tesztelt | design.js; 608 elrendezési eset része | Galéria, nem runtime |
| VIS-03 | P1 | Egylapos kvíz, élénk A–D mezők, olvasható TV | Implementált, tesztelt | design.css/js; külön TV-mátrix | Galéria, nem runtime |
| VIS-04 | P1 | Páros csomag/kártya/privát/határ/üres/eredmény | Implementált, tesztelt | design.js; takarási és beleegyezési minta | Galéria, nem runtime |
| VIS-05 | P5 | Reprodukálható vizuális és a11y QA, dokumentált hatókör | Implementált, tesztelt | verify.cjs, verification.json, QA.md | Kiadási hivatkozás lent |
| VIS-06 | P2 | Teljes avatáratlasz széleinek vizuális felülvizsgálata | Tervezett | meglévő assetek, DESIGN_SYSTEM.md | Nincs késznek jelölve |
| FRAME-01 | P1 | Valódi közös keret, adattartás és adapterek | Tervezett — 4. fázis | 2. fázis szerződései | Nincs késznek jelölve |

**Kiadás:** [#141 PR](https://github.com/jtdevzero/onismeret/pull/141). A commitkori állapot implementált/helyben tesztelt; publikálás csak merge és tényleges Pages-ellenőrzés után állítható. A változó CI/kiadási bizonyítékot a PR leírása és az ott hivatkozott Actions-futások rögzítik. A galéria cél-URL-je: `https://jtdevzero.github.io/onismeret/docs/tarsas-development/phase-3/`. A futó játékok cache-verziója változatlan.

A `.github/workflows/tarsas-design.yml` a galéria és a használt assetek változásakor automatikusan megismétli a teljes `verify.cjs` mátrixot, és elmenti a képeket/riportot. Az eredeti termékfolyamatok QA-ja ettől külön fut.
