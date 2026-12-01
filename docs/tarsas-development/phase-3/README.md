# 3. fázis — közös vizuális rendszer

**Feladat:** a [2. fázis képernyőtervéből](../phase-2/README.md) konkrét, vizsgálható mobilos, asztali és TV-s látványtervek készítése. Ez a fázis a megjelenést és az interakciók mintáit adja át a megvalósításnak. Nem új játékalkalmazás, és nem az éles játékok lecserélése.

**Megnézhető:** [kattintható galéria](index.html). Felül választható a képernyő és a világos/sötét téma. A „Teljes nézet” elrejti a bemutató vezérlősávját, így a játék a tényleges viewportot használja. Telefonon a böngésző saját eszköztára továbbra is helyet foglal; az emuláció ezt nem helyettesíti.

## Egy közös rendszer, két saját karakter

- **Társasest:** meleg papír, karakteres lila, vajsárga; esti változatban szilvalila háttér és világos szöveg. A smaragdzöld kikerül a márkapalettából.
- **Páros est:** barackos krém, korall/bordó; esti változatban meleg mályva. Saját hang, ugyanaz a gomb-, térköz-, fókusz- és navigációs logika.
- **Kvízaréna:** élénk vörös, kék, sárga, ibolya válaszmezők. Csak A–D jelölés a felső sarokban; sárgán sötét betű a kontrasztért. A szín mellett szöveg és felfedéskor kifejezett helyességjelzés is van.
- **Tipográfia:** helyi Figtree a kezelőfelületen és a kvízben; Young Serif a rövid, szerkesztett címekben. Nem kerül díszbetű a válaszokra, kódokra vagy hosszú szabályokra.
- **Képek:** megőrzött klubfigurás hero, külön Páros-illusztráció, hat különálló játékborító és a meglévő 12 karakteres avatáratlasz. A kép nem tartalmaz beégetett feliratot. Nem történt új képgenerálás.

## Mit lehet kipróbálni?

A galéria képernyőválasztójában a fázis 2 logikai azonosítóival ellátott változatok láthatók. A választó teljes listája a `design.js` `screens` táblájában van; a teszt ezt olvassa ki, így új képernyő nem marad ki csendben a mátrixból.

| Terület | Konkrét változatok | Átadás |
|---|---|---|
| Társasest | kezdőlap mentett játékkal / üres társasággal; katalógus / nulla találat; beállítások, avatárválasztó | T_HOME, T_LIBRARY, T_CREW/G_SETUP, T_SETTINGS |
| Játékbemutató | hat eltérő cím/borító/leírás; hosszú cím és 18+ jelzés | G_INTRO |
| Kvíz belépés | módválasztó, hibás kód, lobby, külön TV-szerep jelölése | T_ARENA, Q_SETUP, Q_JOIN, Q_LOBBY |
| Kvíz telefon | kérdés, hosszú kérdés/válasz, küldés, szerverre várás, felfedés, 18+ szavazás, végeredmény | Q_PHONE, Q_WAIT, Q_REVEAL, Q_RESULT |
| Kvíz TV | csak olvasható kérdés + mind a négy válasz; képes kérdés; felfedés | Q_TV, Q_REVEAL |
| Páros est | kezdőlap, alap/felnőtt csomag, hosszú beszélgetőkártya, titkos átadás/válasz, privát határok, azonnali takarás, elfogyott pakli, közös eredmény, üres közös lista, beállítások | P_HOME, P_INTRO/P_SETUP, P_TALK, P_COVER, P_SECRET, P_LIMITS, P_RESULT, P_LIST, P_SETTINGS |
| Közös állapotok | kapcsolatvesztés, lejárt szoba, képhiba, importhiba; kilépési modal és komponenslap | hiba / üres / disabled / loading / focus / active / hover |

**Kipróbálható minták:** név szerinti katalóguskeresés, a kiválasztott játékhoz tartozó bemutató, témaváltás, válasz→küldés→várakozás→felfedés, kódformátum-hiba, beleegyezési kapu, privát takarás, kilépési ablak, választóchipek. A katalógus összetett szűrői elrendezési minták; nem állítjuk késznek a teljes keresőrendszert. A beállításkapcsolók minták, nem adnak hangot/rezgést és nem írnak éles beállítást. A példaeredményt nem a mintaválasz alapján számoljuk.

## Az összes játék újratervezésének helye

Mind a 35 meglévő játékleírásra ugyanaz a bemutató/beállítás/kör/eredmény szerződés vonatkozik. A galéria a különböző mechanikákat reprezentáló képernyőket mutatja, nem állít 35 újraimplementált játékot. A következő fázis a közös keret és a mentésadapterek megépítése; aztán a teljes kvíz és két páros mechanika bekötése. A többi játék meglévő útvonala és adatkezelése az átállásig megmarad.

## Fájlok és ellenőrzés

- [design system és asset-döntések](DESIGN_SYSTEM.md)
- [QA, valódi eredmények és korlátok](QA.md)
- `index.html`: szemantikus héj, önálló CSP; `connect-src 'none'`.
- `tokens.css`: a későbbi közös rendszer tervezési tokenjei, még nincs importálva a futó játékokba.
- `design.css`, `design.js`: a statikus bemutató saját, csak itt használt elrendezése és mintanavigációja.
- `verify.cjs`: reprodukálható Playwright + axe vizsgálat a meglévő devfüggőségekkel. Nincs új függőség.

Helyi futtatás a repó gyökeréből, két terminálban:

```sh
python3 -m http.server 8765 --bind 127.0.0.1
node docs/tarsas-development/phase-3/verify.cjs
```

A képek és gépi riport alapértelmezésben `/tmp/tarsas-phase3/` alá készülnek. `PHASE3_BASE` és `PHASE3_ARTIFACTS` felülírható. Az axe forrását a teszt saját, azonos eredetű böngészős route-ja szolgálja ki; a termék CSP-jét nem kapcsoljuk ki és nem lazítjuk.

Nincs API-hívás, szobakód-generálás, valódi meghívó, személyes mentés, service worker vagy analitika a galériában. Képfelismerésnél a tesztportré alternatív szövege nem árulja el a nevet. A nem működő kép és hálózat külön, kifejezetten megnyitható mintanézet.
