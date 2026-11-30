# Képernyőtérkép és információarchitektúra

Állapot: tervezési specifikáció, nem megvalósított felület. Alap: [1. fázis](../phase-1/README.md). A 33 képernyő-ID logikai nézetet jelent; több játék ugyanazt a keretet használja. Az azonosító nem új publikus URL.

## Navigációs döntések

- Társasest böngészés közben: **Kezdőlap · Játékok · Kvízaréna · Játékosok · Beállítások**. Mobilon öt kompakt, feliratozott célpont, safe-area-val és előre fenntartott tartalomhellyel; desktopon ugyanez felső/oldalsó elrendezéssel.
- Páros est: **Kezdőlap · Játékok · Közös lista · Beállítások**. A nevek kétfős beállításban érhetők el; nincs társasági ranglista-fül a páros intim térben.
- A két termék a saját kezdőlapjáról átjárható. Aktív körből termékváltás ugyanazt a kilépési döntést kéri, mint más navigáció; nincs rejtett körvesztés.
- Játék közben a globális böngészőnavigáció eltűnik. Kompakt körfejlécben kilépés/állapot, szükség esetén idő és pont, egyetlen elsődleges körművelet. Böngésző-vissza és frissítés szabálya az adatmegőrzési szerződést követi.
- A rendszer visszaútja mindig a tényleges előző értelmes nézet; bezárt modal nem indít új játékot, és az eredménylapról visszalépés nem küld be választ újra.

## Áttekintés

```mermaid
flowchart TD
  HOME[Kezdőlap] --> START[Gyors indítás]
  HOME --> LIB[Játékok és szűrők]
  HOME --> JOIN[Csatlakozás kóddal]
  HOME --> RESUME[Valódi mentés folytatása]
  LIB --> INTRO[Játékbemutató]
  START --> INTRO
  INTRO --> SETUP[Beállítás]
  SETUP --> LOCAL[Helyi kör vagy átadás]
  SETUP --> LOBBY[Online várakozószoba]
  JOIN --> LOBBY
  LOBBY --> ONLINE[TV és telefon / saját telefonok]
  LOCAL --> RESULT[Játékspecifikus eredmény]
  ONLINE --> RESULT
  HOME --> PAIR[Páros est saját kezdőlappal]
```

## Képernyőjegyzék

| ID | Nézet | Kontextus | Elsődleges cselekvés | Kötelező tartalom |
|---|---|---|---|---|
| `T_HOME` | Kezdőlap | Böngészés | Játék indítása | 3 fő cselekvés; mentett parti; társaság; Páros est és ajánlott játékok |
| `T_START` | Gyors játékindítás | Böngészés | Ezt választom | Helyi játék / online kvíz / páros; jelenlegi társasághoz illő ajánlat |
| `T_LIBRARY` | Játékkatalógus | Böngészés | Játék megnyitása | Kereső, összevonható szűrők, teljes meglévő kínálat; visszalépés megőrzi a szűrést |
| `T_ARENA` | Kvízaréna belépő | Böngészés | Kvíz indítása | Egy készülék / közös képernyő / mindenki telefonon; csatlakozás és bank külön cél |
| `T_CREW` | Játékosok | Böngészés | Kész | Nevek, avatarok, aktív társaság; az éppen futó kör névsora nem módosul |
| `T_SETTINGS` | Beállítások | Böngészés | Beállítások mentése | Téma, hang/rezgés, akadálymentesség; mentések kezelése külön szakasz |
| `G_INTRO` | Játékbemutató | Böngészés | Beállítás és indítás | Plakát, rövid ígéret/szabály, eszközök, létszám, becsült idő, korhatár |
| `G_SETUP` | Játékbeállítás | Beállítás | Játék indítása | Csak a választott mechanikához szükséges mezők; érvényesítés, nincs automatikus indítás |
| `G_READY` | Készenlét / átadás | Játék | Készen állok | A következő résztvevő neve; a titok/kérdés az indulásig rejtett |
| `G_ROUND` | Helyi játékkör | Játék | Válasz / körművelet | Mechanikafüggő tartalom, idő és hozzáférhető vezérlés; nincs katalógusnavigáció |
| `G_FEEDBACK` | Köreredmény | Játék | Következő kör | Csak az adott játéknál megengedett felfedés/pont; nincs új játék gomb |
| `G_RESULT` | Végeredmény | Eredmény | Még egy parti | Játékspecifikus eredmény; holtverseny/összegzés; külön játék választása |
| `Q_SETUP` | Kvízbeállítás | Beállítás | Szoba létrehozása / helyi indítás | Játéktípus, kategória, nehézség, 15/30 mp; szavazásnál nincs idő/pont |
| `Q_JOIN` | Csatlakozás | Beállítás | Csatlakozom | 6 karakteres kvízkód, név, avatar; meghívó előtölti a kódot; 18+ külön megerősítés |
| `Q_LOBBY` | Várakozószoba | Lobby | Játék indítása — csak házigazda | Kód/meghívó, szerepek, csatlakozók, készülékek; indítás a választott mód kérdésnézetére |
| `Q_TV` | Közös képernyő | Játék | Válaszok felfedése — házigazda | Kérdés + négy olvasható, azonos sorrendű A–D válasz; szerveridő, beküldők száma; nincs szavazógomb |
| `Q_PHONE` | Telefonos válasz | Játék | Válasz beküldése | Teljesen telefonos módban kérdés is látszik; közös képernyős módban azonos válaszok; egyszeri beküldés |
| `Q_WAIT` | Válasz rögzítve / várakozás | Játék | Nincs új beküldés | Sikeres szerveres rögzítés jelzése; a felfedést és következő kört szerverállapot vezérli |
| `Q_REVEAL` | Felfedés | Játék | Következő kérdés — házigazda | Helyes megoldás és pontváltozás, vagy névtelen szavazás; TV-n megmaradó válaszkártyák |
| `Q_RESULT` | Közös végeredmény | Eredmény | Új parti | Közös ranglista és holtverseny; szavazásnál beszélgetős lezárás, nincs győztes |
| `Q_BANK` | Kérdésbank | Böngészés | Szűrés / vissza | Tudás/kép/18+ szavazás elkülönítve, pontos rekord- és kérdésszám |
| `P_HOME` | Páros kezdőlap | Böngészés | Kezdjünk bele | Rövid esti ajánló, két név, hangulat/idő; munkameneti folytatás csak valós állapotra |
| `P_LIBRARY` | Páros játékválasztó | Böngészés | Játék megnyitása | Mind a 14 játék; beszélgetős/titkos/játékos szűrés, alap és 18+ csomag jelölve |
| `P_INTRO` | Páros játékbemutató | Böngészés | Pakli és beállítás | Saját karakterű borító, rövid szabály, átadási és adatmegőrzési magyarázat |
| `P_SETUP` | Pakli és közös beállítás | Beállítás | Kezdhetjük | Két név, csomag, körhossz/mélység; felnőtt csomagnál megerősítés és privát határok |
| `P_COVER` | Privát átadás / takarás | Játék | Nálam a telefon | Címzett neve; előző személy válasza rejtett; explicit nyitás szükséges |
| `P_TALK` | Beszélgetőkártya | Játék | Következő kártya | Egy kérdés; passz, jelölés és lezárás; nincs kényszerű pontozás |
| `P_LIMITS` | Privát határlista | Játék | Határaim készen vannak | Csak az aktuális személy határai látszanak; a partner listája nem olvasható |
| `P_SECRET` | Titkos válasz | Játék | Válasz rögzítése | Egyéni választás csak ezen a nézeten, utána takarás; később szűrt közös eredmény |
| `P_RESULT` | Közös lezárás | Eredmény | Másik pakli / este folytatása | Játékspecifikus megengedett eredmény, privát nyers válaszok nélkül |
| `P_SPECIAL` | Különleges páros játéknézet | Játék | Dobás / körművelet | Jackpot, pörgető vagy más speciális mechanika saját vezérléssel; privát határok érvényesek |
| `P_LIST` | Közös lista | Böngészés | Vissza az estéhez | Csak a választott közös elemek; megjegyzés külön kapcsolóval |
| `P_SETTINGS` | Páros beállítások | Böngészés | Kész | Téma, munkameneti visszajelzés, saját lap/jelölés opt-in; adatfajtánkénti törlés |

A `Q_LOBBY` után a mód és szerep választ: közös képernyős házigazda `Q_TV`, minden versenyző `Q_PHONE`. Helyi kvíz esetén `Q_SETUP` után `G_READY` következik, lobby nélkül. A `P_SETUP` beszélgetős játéknál `P_TALK`-ra lép, titkos/határlistás szakasznál takarásra. A gépi jegyzék fő irányai nem írják felül ezeket az elágazásokat.

## Öt fontos képernyő tartalmi vázlata

Ezek elrendezési prioritások a 3. fázishoz, nem végleges grafikai tervek.

**Társasest kezdőlap, 390 px:** kompakt márkafejléc és témaváltás → rövid karakteres nyitómondat → Játék indítása → Csatlakozás kóddal / Játékok felfedezése → ha van, valódi mentés folytatása → aktuális társaság → Páros est és Kvízaréna → rövid ajánlás/kategóriák. A három fő cselekvés az első képernyőn, ajánlóhoz görgetni lehet. Nincs kötelező névmegadás a böngészés előtt.

**Játékbemutató, 390 px:** saját borító helyes képaránnyal → cím és egy mondat → létszám / becsült idő / szükséges eszköz / tartalmi jelzés → három rövid szabálylépés → indítás. A borító szöveg nélküli asset, a cím HTML. A részletes szabály kinyitható. A teljes kép vagy dísz nem tolhatja több képernyővel lejjebb az indítást.

**Páros kezdőlap, 390 px:** saját márka és hangulat → Kezdjünk bele → rövid hangulat/idő választás → egy konkrét ajánlás azonnali nyitással → paklik. Az ajánló lépései kihagyhatók; a 18+ nem alapértelmezés. A közös lista külön elérhető, soha nem privát előző válaszok előnézete.

**Kvíztelefon, 390 px:** kör / saját név / kilépés → kérdés és szükséges kép (telefonos módban) → négy jól megnyomható A–D válasz → szerveróra és beküldési állapot. Egy képernyő, legalább 44 px-es vezérlők, nincs játék közbeni katalógus vagy új parti gomb. Közös képernyős módban a teljes válaszszöveg a telefonon is olvasható.

**Kvíztévé, 1920×1080:** szoba/kör és visszaszámlálás → nagy kérdés és szükséges kép → ugyanaz a négy válasz 2×2 rácsban → beküldött versenyzők száma és házigazdai felfedés. A megjelenítő nem válaszol. Felfedéskor a kártyák megmaradnak, a helyes szöveges jelölést kap; szavazáskor összesítés jelenik meg. A szín mellett A–D is azonosít. Olvashatóságot kanapétávolságból később fizikai TV-n is vizsgálni kell.

## Általános állapotok és navigációs részletek

| Állapot | Felhasználói jelzés | Megengedett művelet |
|---|---|---|
| Betöltés | A tényleges tartalomhoz illő helyfoglalás, „Betöltés…” | Vissza; hálózati művelet nem küldhető végtelenszer |
| Üres szűrés | „Ehhez most nincs találat.”, aktív szűrők | Szűrők törlése; nincs véletlen másik játék indítása |
| Hibás név/kód | Mezőhöz kapcsolt magyar hiba, korábbi érték megmarad | Javítás; fókusz az első hibás mezőre |
| Beküldés folyamatban | Látható „Küldés…” és foglaltság | Újabb beküldés letiltva; sikert nem jelzünk szerveres válasz előtt |
| Kapcsolatvesztés | Utolsó ismert állapot + újracsatlakozás | Saját beküldés bizonytalansága jelölve; idempotens szerverlekérdezés |
| Kép betöltési hiba | Érthető hiba és újrapróbálás, válasz nem lepleződik le altban | Helyi órát nem indítunk kép nélkül; online órát kliens nem állíthatja át |
| Kilépési döntés | Játékhoz igazított megőrzési üzenet | Folytatás / menthető parti elhagyása / privát kör törlése |
| Privát takarás | Csak címzett és explicit nyitás | Háttérből vagy history-ból visszaérve is új takarás |
| Lejárt/elveszett szoba | „Ez a szoba már nem folytatható.” | Vissza a beállításhoz; nem töröljük más játék mentését |

Kereső/szűrő/pozíció visszalépéskor megmarad. A módváltás és kategóriakártya új választást nyit; mentett játékot csak a Folytatás nyit meg. Véletlen játék az aktuális létszám/korhatár/eszköz szerint választhat, a beállítás még megjelenik.

## Útvonalmegőrzés és tartalmi azonosítás

Az R1-ben a jelenlegi `tarsas/`, `paros/`, `kozos-kviz/`, `helyi.html`, `kerdesek.html`, a 14 társas hash és 14 páros hash, valamint a hat önálló játékmappa megmarad. A még át nem emelt játék a saját működő képernyőjét nyitja; a felületen eszköz/mód/szabály szerepel, belső implementációs jelző nem szükséges. A HP 8 karakteres meghívója közvetlenül a HP csatlakozási felületére érkezik, nem próbáljuk a 6 karakteres kvízkód-mezőben értelmezni.

A `screen-map.json` 35 játékleírása a 20 társas katalógustételt, a külön arénát és a 14 páros játékot fedi. A Páros est gyűjteményét nem számolja még egy játéknak. Minden játéknál az aktuális útvonal és az R1-ben tervezett új keret / meglévő adapter szerepel. Ez tervezési lefedés, nem implementációs készültség.
