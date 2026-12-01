# Játék-, adat- és technikai szerződés

Tervezési specifikáció. A sémák és új backend-képességek még nincsenek implementálva. A meglévő kulcsok és protokollok forrása az [1. fázis tárolási leltára](../phase-1/LELTAR.md).

## 1. Közös keret, játékspecifikus szabályok

A keret felel a navigációért, érthető beállításért, státusz/fókusz kezelésért, témáért, hang/haptika kapcsolókért és a megengedett kilépésért. Az adott játékmag határozza meg a résztvevőket, köröket, titkokat, beküldést, pontozást, időt és a folytathatóságot.

| Mechanikacsalád | Meglévő játékok | Saját állapot / kötelező eltérés |
|---|---|---|
| Kártya/beszélgetés | Én még soha nem…, Közelebb hozzád, Emlékösvény, Jövőnk mozaikja, Szexről őszintén | Pakli, szűrés, sorrend; a beszélgetést nem kell eltárolni; nincs általános pontkényszer |
| Közös választás | Ki a legvalószínűbb?, Átkozott döntések | Társasági választás vagy A/B összesítés; a felfedés/pont játékfüggő |
| Időzített helyi/csapat | Szóbomba, Kerülőút, Mutasd!, Activity, 5 másodperc | Játékhoz tartozó óra, háttérkezelés, pontelfogadás és passz; nem online szobaprotokoll |
| Gesztus/ügyesség | Homlok, Mini Arcade | Döntésengedély/érintés/billentyű; animáció és erőforrások lezárása; időmérés saját szabállyal |
| Kooperatív | Közös hullám | Közös cél és próbálkozások, eltérő körvég |
| Privát szerep/kártya/írás | Impostor, Vérfarkas, Sztorilánc, Kamulexikon, Álomképek | Címzett és takarás, privát kiosztás/nyom/írás, csak engedélyezett felfedés |
| Titkos cél/tipp/tábla | Kódnevek, Skála, Becsüld meg! | Determinisztikus kulcs vagy privát cél/tipp; a segédnézet nem új játék |
| Kvíz | Kvízaréna, HP | Külön pontozó és transport adapter; helyi és online idő/eredmény hiteles forrása külön |
| Titkos páros válasz | Flörtradar, Igen/nem/talán, Mennyire ismersz?, Közös bakancslista, Titkos kívánság | Játékonként eltérő megengedett közös eredmény; a nyers válasz nem általános profiladat |
| Páros speciális | Igazság/kihívás, pörgető, kocka, szerepjáték, jackpot | Kihívás/passz/Állj, saját körhossz és generálás; különleges megjelenítés adapterrel |

Minden játék azonosítója a `screen-map.json` fájlban szerepel. A család nem kényszerít minden játékra azonos belső állapotgépet. Az R1-ben az át nem emelt játék saját szabálya és jelenlegi útvonala működik tovább.

### Tervezett játékleírás

A leírás minimális mezői: stabil `gameId`, termék, cím, módszerek/eszközök, játékosszám, becsült idő, korhatár csomagonként, bemutató, szabályverzió, tartalomverzió és képességek. Képesség például: `resume: persistent | session | none`, `privacy: public | turn-private | pair-private`, `authority: client | server`, `timer: none | local | server`, `scoring: saját egység`, `supportsPause`, `supportsPass`, `supportsCloseRoom`.

A keret csak igazolt képességet jelenít meg. Egy helyi Pause gomb nem állíthatja meg a szerverórát; egy memóriás játékhoz nincs tartós Folytatás ígéret. A név/névsor a kör indulásakor rögzített pillanatkép, így egy globális játékosszerkesztés nem rendeli más emberhez a régi titkos szerepet vagy pontot.

## 2. Adatok osztályai

| Adatfajta | Megengedett tartalom | Alap megőrzés | Megosztás / export |
|---|---|---|---|
| Katalógus/tartalom | Játékleírások, beépített kártyák, asset-hivatkozások | Verziózott alkalmazásadat | Nyilvános forrás; a szobában a helyes megoldás API-n csak felfedéskor jelenhet meg |
| Közös preferencia | Világos/sötét választás, hozzáférhetőségi preferenciák | Helyi, korábbi választás átvételével | Nincs szükség szerveres profilra |
| Termékspecifikus preferencia | Társas hang/rezgés és Páros munkameneti visszajelzés | A jelenlegi megőrzési szintet követi | Társas hangkapcsoló nem kapcsolja be automatikusan a Páros intim visszajelzését |
| Helyi névsor | Név, avatar és stabil helyi játékos-ID | Helyi; Párosnál két név külön | A szobába csak az adott játékos csatlakozási adata kerül, nem a teljes névjegyzék |
| Helyi kör | Szabály, tartalom-ID, kör/fázis, pont, szükséges időadat | Játék képessége szerint session vagy localStorage | Szerep/titok érzékenysége külön; általános exportból kizárva, amíg külön biztonságos specifikáció nincs |
| Online csatlakozás | Backend-azonosító, szobakód, saját member-/hosttoken, lejárat | Ezen a készüléken a szoba életéhez kötve | Nem URL, nem analitika, nem hibanapló, nem általános export; másik ember nevéből nem állítható elő |
| Ártalmatlan eredmény | Játék, szabályverzió, egység, név/ID, pont/helyezés, időpont | Korábbi helyi szabály/hozzájárulás szerint | Eltérő játékegységek nem adódnak globális pontszámmá |
| Páros privát kör | Egyéni válaszok, határlisták, személyes kívánság/piszkozat | Csak memória, lejárat/kilépés/frissítés után nincs helyreállítás | Nincs automatikus szerver, localStorage, sessionStorage, screenshot, log vagy analitika |
| Páros közös lista/jelölés/saját lap | Csak megengedett közös elem, kedvenc/kizárt lap, saját szöveg | Külön adatkörönkénti opt-in | Saját szöveg is lehet személyes; exporthoz külön tartalomválasztás kell, nincs automatikus „minden adat” mentés |
| Részvételi megerősítés | Az adott felnőtt kör vállalása és szükséges privát szűrés | Kör/munkamenet; nem globális életkorigazolás | Nem öröklődik termékek és emberek között |

A helyi tároló nem titkosított széf. A képernyőtakarás megosztott telefonon történő betekintés ellen segít. Új fiók, felhőmentés, kéttelefonos Páros mód vagy hozzáférési szint változtatása nem része az R1-nek.

### Megengedett közös páros eredmény

| Játék | Megjelenhet a közös eredményben | Kizárt / törlendő |
|---|---|---|
| Beszélgetés / kihívás | Kártyák/passzok száma, kifejezetten választott játékpont | A kimondott személyes beszélgetés rekonstrukciója |
| Flörtradar alap | Közösen megválaszolt kérdések két választott nézőpontja, egyezésszám | Passzolt vagy nem közösen válaszolt tétel; tartós nyers válaszvektor |
| Flörtradar 18+ | Csak az egyező válaszok | Eltérő egyéni válaszok |
| Igen/nem/talán és bakancslista | Csak kölcsönös igen | Egyéni nem/talán/passz |
| Mennyire ismersz? | Az értékelhető kérdésre saját válasz/tipp és játékon belüli pont | A másik által passzolt kérdésre pont vagy rejtett válasz |
| Titkos kívánság | Egyező választott kategóriánál a vállalt szövegek, memóriában | Eltérő kategóriánál mindkét szöveg |

A Flörtradar alap eltérő nézőpontja nem ugyanaz az adatvédelmi eset, mint egy felnőtt csomag privát eltérése. A policy-t játéktípus és csomag választja; univerzális eredménysablon nem írhatja felül.

## 3. Mentési szerződés és átvétel

Tervezett mentési boríték: `schemaVersion`, `gameId`, `rulesVersion`, `contentVersion`, `mode`, `createdAt`, `updatedAt`, `participantSnapshot`, `phase`, `payload`. Ez nem kész séma: a játékmag saját `validate/restore` függvénye kötelező. Hiányzó/hibás/túl új verziónál nem próbáljuk találgatással játszhatóvá tenni a mentést.

Az átvétel menete:

1. Csak a dokumentált, termékhez tartozó kulcsokat olvassuk; nincs teljes localStorage-törlés vagy más monorepó-alkalmazás adatainak beolvasása.
2. Régi verzió és hozzájárulás felismerése; adatfajtánként előnézet: „2 név, 1 menthető parti, 8 jelölt kártya”. Privát válasz vagy token előnézetben sem jelenik meg.
3. Az eredeti adatot megőrizzük, az új formátumot másik verziózott kulcsba írjuk, majd visszaolvassuk és validáljuk. Tárhelyhiba esetén nincs sikerjelző vagy régi kulcstörlés.
4. Az importnak stabil forrásazonosítója van: ismételt indítás nem dupláz játékost, eredményt vagy saját lapot. A régi névsor sorrendje és játékoshoz kötése nem esik szét.
5. A még nem támogatott játék mentése az eredeti adapterrel folytatható; az új keret nem állítja, hogy átkonvertálta. A visszaállás az eredeti tároló és útvonal segítségével lehetséges.
6. A migrációs jelző csak sikeres validálás után íródik. A régi kulcsok tényleges kivezetése későbbi, külön átvételi kapu, nem importmellékhatás.

Külön adapter kell a `tarsas.v1`, `tarsas.run.v1`, két eredménymodell, témaválasztás, kvíz v1/v2/v3 + témamentések, Activity scope-os kulcsok, Homlok történet/kizárás és a négy opt-in Páros adattár számára. A kvíz korábbi 25 mp-es/+100 vagy legacy szerveres pontszabálya a mentésben/szobában megmarad. A kódneves szólista sorrendje és verziója, a kérdés-ID-k és saját csomag-ID-k védett kompatibilitási adat.

A jelenlegi Páros jelölések részben szövegalapúak. Új stabil ID-re téréskor verziózott szöveg→ID megfeleltetés és kétértelmű találatnál felülvizsgálat kell; nincs néma eltűnés vagy automatikus másik kártyára illesztés. A #127 tartalmi változásait a megfeleltetés előtt egyeztetni kell.

## 4. Kilépés, vissza és folyamatállapot

| Jelenlegi állapot | Kilépési szöveg / cselekvés | Következmény |
|---|---|---|
| Menthető helyi kvíz | „A parti ezen az eszközön folytatható.” / Mentés és kilépés | Az adott témamentés megmarad; másik téma nem törlődik |
| Csak memóriában élő kör | „Ez a kör a lap bezárásakor elveszik.” / Maradok vagy Kör befejezése | Csak a ténylegesen nyitott munkamenet folytatható |
| Online vendég | „Kilépsz erről a készülékről.” / Maradok vagy Kilépés | A többiek szobája megmarad; a saját helyi csatlakozás törlését külön következetes szabály jelzi |
| Online házigazda | Maradok / Kilépés erről a készülékről / Szoba lezárása, ha a szerver támogatja | A szobaszintű lezárás szerveres, jogosult és minden kliensnek jelzett művelet |
| Privát Páros kör | „A titkos válaszok kilépéskor törlődnek.” / Vissza a takart körhöz vagy Kör törlése | Nincs mentésnek álcázott személyes válasznapló |
| Végleges eredmény | Új parti vagy másik játék | Új állapot és szabály csak explicit indításkor keletkezik |

A böngésző által nem garantálható `beforeunload` figyelmeztetésre nem épül adatbiztonság. A menthető játék állapota a sikeres körműveleteknél frissül, a privát kör pedig szándékosan nem él túl egy valódi újratöltést. BFCache-visszatéréskor privát takarás ellenőrzendő. Függő régi hálózati válasz nem állíthatja vissza az időközben elhagyott szobát.

## 5. Online hatáskör és hiányzó képességek

| Szerep | Válaszolhat? | Indít/felfed/léptet? | Bekerül a pontversenybe? |
|---|---|---|---|
| TV-megjelenítő / vezérlő | Nem | Saját hostjoggal igen | Nem |
| Házigazda, mindenki telefonon módban | Egyszer, saját játékosazonosítóval | Saját hostjoggal igen | Igen |
| Versenyző | Egyszer, saját azonosítóval | Nem | Igen |
| Régi szoba / régi kliens | A korábbi szerződése szerint | Csak korábbi hostjoggal | Korábbi szabály szerint |

Új R1-szobában két–24 versenyző, TV esetén ezen felüli megjelenítő a cél. **BACKEND-ROLE-01 szükséges:** a jelenlegi API hostot is a players táblába ír; hiteles szerepszétválasztás és a résztvevőszám/ranglista javítása kell. Csak a frontendből elrejteni a hostot nem elfogadható. A régi, folyamatban lévő szobákat nem alakítjuk át menet közben.

**BACKEND-CLOSE-02 szükséges:** a jelenlegi kvíz-API nem ad általános szobalezáró műveletet. Az R1 vezérlői lezárásához külön jogosult szerverművelet és minden kliens által kezelhető lezárt állapot kell. A lezárt szoba megszakított eredményváltozatot mutat: nincs győztesnek állított félbehagyott menet, csak a korábban felfedett körök pontja. Nyitott kérdés helyes megoldása és rejtett szavazata nem válik lezáráskor automatikusan nyilvánossá; új beküldés/léptetés elutasítandó. A lezárt állapot revíziója nem léphet vissza egy későn beérkező régi válasz miatt. A szerepet a szerver adja; a join kérésben küldött szerepnév nem jogosultság. A lezárás nem fizikai adatbázis-törlés; a meglévő megőrzési/lejárati szabályt követi. A gomb csak a backend által jelzett képességnél engedélyezhető.

A backend írja elő a kérdéssorrendet, kör-ID-t, határidőt, pontot, egyszeri választ és hiteles szerepkört. Helyes megoldást a kör API-válasza felfedés előtt nem közöl. Az asset-hivatkozás nem rejtett megoldás; titok vagy helyes válasz nem kerül a portré altjába. A publikus statikus kérdésbank nem ígér csalásbiztos titkos tartalmat.

Az R1 megtartja a meglévő 1,8 mp-es lekérdezéses szinkront és külön HTTP-adaptert a 6 karakteres kvízhez, illetve a 8 karakteres HP-hoz. WebSocket/Durable Object váltás csak mért igényből következő későbbi döntés. A kapcsolatjelző és a beküldés-visszaigazolás valós állapotot mutat; választ nem pontozunk optimistán a telefonon.

## 6. Technikai irány és felelősségi határok

**Rögzített:** meglévő monorepó, GitHub Pages statikus frontend, a meglévő nyilvános Sites/Worker/D1 szolgáltatások, külön domain-játékmagok, UI-komponensek, tárolási és transport adapterek. A döntés a jelenlegi működő telepítést és offline használatot viszi tovább.

**Az új közös kód iránya:** TypeScript szerződések és komponensekre bontott, szemantikus HTML/ES-modulos felület. A meglévő jó JavaScript-magok adapterrel tovább használhatók; teljes átírásuk nem belépési feltétel. Nem szükséges szerveroldali HTML-renderelés vagy új felhasználói fiókrendszer.

**Korlátozott technikai próba a 4. fázisban:** TypeScript-fordítás és egy statikus többbelépős build (Vite jelölt) igazolja a `/onismeret/` base pathot, a régi játékútvonalakat, külön PWA-scope-okat, verziózott asseteket és a meglévő CI-t. Új UI-keretrendszer csak konkrét állapotkezelési/karbantartási előnnyel választható; a termékterv nem teszi függővé a folyamatokat egy csomagtól. A pontos buildeszköz és függőségtelepítés itt még nem történt meg.

Egy dokumentumban egyszerre egy játék-/páros runtime aktív. A még át nem emelt játék teljes saját nézetének átadása elfogadható; két globális alkalmazásállapot egyidejű egymásra töltése nem megfelelő adapter. Azonos megőrzött útvonalon a megfelelő implementációt a közös belépő választja.

A hibakezelés, fókusz-visszaadás és általános keret közös komponens; a személyes adatok megőrzésének szabálya, a pontozás és a jogosultság nem kerül általános UI-helperbe. Automatizált bizonyíték minden új játékszerződés és adatátvételi adapter mellett szükséges.
