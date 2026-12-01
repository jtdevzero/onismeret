# 2. fázis — termékterv és felhasználói folyamatok

**Állapot: a tervezési csomag elkészült.** 2026-11-30. Alap: az [1. fázis ellenőrzött leltára](../phase-1/README.md), main `96e3770b4c08a14a0024c0ff7839e5d3c0fd0380`. A döntések az új alap célállapotát írják le; nem kész UI-t, új backendképességet vagy végrehajtott adatátvitelt jelentenek.

## Átadható eredmények

1. **[Képernyőtérkép és információarchitektúra](KEPERNYOTERKEP.md):** két termék navigációja, 33 logikai képernyő, öt fontos tartalmi vázlat, hiba-/üres-/betöltési állapotok és régi útvonalak megtartása.
2. **[Öt fő felhasználói út](FELHASZNALOI_UTAK.md):** helyi indítás/folytatás; tévés kvíz; saját telefonos kvíz/reconnect; páros beszélgetés; privát páros válasz és biztonságos lezárás.
3. **[Játék- és adatszerződés](JATEK_ES_ADATSZERZODES.md):** közös és egyedi felelősségek, mechanikacsaládok, adatmegőrzés, migráció, páros eredménypolicy és szükséges API-képességek.
4. **[R1 és elfogadási mátrix](R1_ELFOGADAS_ES_ATADAS.md):** véglegesített első kipróbálható terjedelem, 24 mérhető elfogadási forgatókönyv, fejlesztési kapuk és átadás a vizuális tervezésnek.
5. **[Gépi képernyő- és játéktérkép](screen-map.json):** 33 képernyő, 5 út és a 35 azonosított játékleírás; célállapot, nem runtime-konfiguráció. A feltételes útvonalak külön szerepelnek, a fő irány nem helyettesíti a játék állapotgépét.

## Rögzített termékdöntések

| ID | Döntés | Következmény |
|---|---|---|
| D-01 | Társasest és Páros est külön karakter, közös kezelési alap | Együtt használható preferenciák és komponensek, két értelmes navigáció; intim válasz nem társas profiladat |
| D-02 | Böngészés és aktív játék külön felületi kontextus | Játék közben nincs katalógusnav/új parti gomb; kilépés és folytatás a játékképességet követi |
| D-03 | A meglévő útvonalak és játékok elérhetők maradnak | Fokozatos átemelés a meglévő repóban; nincs üres vagy működés nélküli katalóguskártya |
| D-04 | A tévé vezérlő/megjelenítő, a telefonos résztvevő versenyző | Új szobában a TV nem torzítja a válaszszámot/ranglistát; backend-szerepszétválasztás kell |
| D-05 | A helyi és online autoritás külön, a pontszabály rögzített | Online szerveróra és szerverpont; régi körök változatlan szabállyal fejeződnek be |
| D-06 | A Páros eredmény megengedése játék- és csomagfüggő | Alapradar, felnőtt radar, közös igen és tipp eredménye külön policy, nyers privát válasz nem általános mentés |
| D-07 | Egy keretben is többféle megőrzés van | Tartós helyi kvíz, session-kör és privát memória nem kap azonos „Mentés” ígéretet |
| D-08 | R1: teljes kvíz + beszélgető és titkos páros mintamechanika | Közelebb hozzád és Flörtradar új keretben; többi játék működő adapterrel |
| D-09 | A meglévő statikus hosting és a két backend továbbvihető | Megőrzött API-adapterek, nincs kötelező backend- vagy jogosultságcsere |
| D-10 | Az új közös kód típusos, moduláris határokat kap | TypeScript irány; konkrét statikus buildeszköz kis próbája a 4. fázisban, új függőség itt nem települt |

## Megvalósítás előtt rendezendő tételek

- **QA-01:** a meglévő képes kvíz vizuális tesztjének fix 400-as elvárása. A 2. fázis nem javítja csendben a termék-/tesztkódot.
- **MERGE-01:** a #127 tartalmi ág egyeztetése, mielőtt a tartalom-ID-k/migráció véglegesedik. Az ág nem olvad be automatikusan a tervezéstől.
- **BACKEND-ROLE-01 és BACKEND-CLOSE-02:** a TV külön szerepe és az explicit szerveres lezárás még nem jelenlegi képesség. Ezek R1-fejlesztési kapuk, a UI nem állíthatja késznek őket.
- Az adatmegőrzés és privát eredmény szerződése itt specifikált; a tényleges migrátorok és szerep-/privacy tesztek későbbi implementációk.

## Ebben a fázisban végzett ellenőrzés

A gépi terv ID-hivatkozásait, mind az öt út létező képernyőit, az első fázis teljes 20+1+14 játékának egyszeri lefedését, a meglévő útvonalak azonosságát és a dokumentumlinkeket ellenőriztük. A repó buildjét futtatjuk a lezárás előtt. A megvalósítandó 24 forgatókönyv nem kapott „tesztelve” jelölést: nincs új felületen lejátszott usability-, fizikai eszközös, accessibility- vagy teljesítménymérés ebben a tervezési fázisban.

## A 2. fázis lezárása és a következő lépés

- [x] Képernyőtérkép és navigáció, prioritásos tartalmi vázlatok.
- [x] Öt fő út, megszakítás/visszatérés és hibaágak.
- [x] A közös keret és játékspecifikus mechanikák határa.
- [x] Adatmegőrzési, privát eredmény- és migrációs szerződés.
- [x] R1-terjedelem, elfogadási mátrix és új backendfüggőségek.
- [x] Átadási brief a 3. fázis vizuális tervezéséhez.

**Következő fázis:** a briefben megnevezett mobilos, asztali és tévés képernyőváltozatok tényleges látványterve, két márkakarakterrel, világos/sötét témával és komponensállapotokkal. A fejlesztési prompt a terméktervből és a későbbi látványtervből áll majd össze.
