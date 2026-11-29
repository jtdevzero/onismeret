# Társasest — első fejlesztési kör és audit (2026-11-29)

## Ellenőrzött állapot

- A portál GitHub Pages alatt statikus alkalmazás, játékállapotot `localStorage`/`sessionStorage` kezel; a különálló élő kvíz saját Site és szerveroldali D1 adatbázist használ.
- A portálon 14 belső játék mellett különálló játékok is elérhetők. A navigációt több egymásra épülő `V.home` dekorátor generálja az `enhancements.js` fájlban.
- A kvízben két mód (`stage`, `phones`), hatkarakteres szobakód, szerveroldali jogosultság, kérdéssorrend és pontozás működik a vizsgált forrás szerint.
- A kvíz jelenlegi adatbázisa **100 kérdést** és **100 variált, 8 kérdéses fordulót** tartalmaz. Ez nem 100 független, egyedi kérdésbankkal rendelkező kvíz.
- A kvízkliens 1,8 másodperces HTTP-lekérdezéssel frissít; valódi push / WebSocket szinkron jelenleg nincs.

## Prioritási mátrix

| Prioritás | Megfigyelés | Állapot / következő lépés |
| --- | --- | --- |
| P0 | Teljes körű éles, többeszközös szobateszt nincs igazolva; a regressziós teszt nem helyettesíti a produkciós tesztet | Nyitott: 2/5/8 eszköz, reconnect, versenyhelyzetek, terhelés |
| P0 | A szerveroldali JOIN ellenőrzésében számlálás és beszúrás külön lépés volt; egyidejű belépéseknél a 24 fős korlát versenyhelyzetet kaphatott | Javítva: íráskori atomikus ellenőrzés; terheléspróba még szükséges |
| P1 | A kezdőképernyő elsődleges CTA-ja a játékkatalógus böngészése volt; a kvíz belépése mélyen található | Javítva: külön launchpad, közvetlen élő mód és kódos belépés |
| P1 | Hosszú kezdőlap, többször egymásra épített portálmodulok | Nyitott: információarchitektúra egyszerűsítés, modulok konszolidálása |
| P1 | Külső kvíz és statikus portál külön kontextusban fut, nincs közös hitelesített játékosprofil | Nyitott: közös profil és biztonságos session szerződés |
| P1 | Élő ranglista frissítésének késleltetését polling befolyásolja | Nyitott: push vagy SSE megoldás mérés alapján |
| P2 | A 100 forduló elnevezése összetéveszthető 100 önálló kvízzel | Auditálva, a termékfelületen pontosabb megjelölés szükséges |
| P2 | Emoji-avatarok nem teljesítik a 2.5D karakterrendszer vizuális célját | Nyitott: saját, optimalizált avatarok és fallback |
| P2 | Sok meglévő CSS réteg és nem egységes design token | Nyitott: fokozatos token-konszolidáció |
| P3 | Motion, átmenetek, kategóriaborítók további finomítása | Nyitott, teljesítménymérés után |

## Megvalósítva

- `launcher.js`: a főoldal elejére csatolt gyorsindító, kvízaréna-link és szobakódos csatlakozás; a korábbi `V.home` és játékállapot változatlan.
- `launcher.css`: új reszponzív, billentyűzettel használható prémium belépőfelület, 320 px-ig kezelt elrendezés, reduced-motion szabály.
- `index.html`, `sw.js`: egységes `v39` asset-verzió, friss cache-shell, az új fájlok offline előtöltése. Az élő kvíz maga internetet igényel.
- `kozos-kviz/worker.js`: a 24 fős korlát és névütközés ellenőrzése az adatbázisba történő beszúrás feltételében is megtörténik.

## Ellenőrzés

- `node --check tarsas/launcher.js`: sikeres.
- `node --test tarsas/kozos-kviz/test.mjs`: 5/5 sikeres, beleértve a szobakorlátot ellenőrző tesztet.
- `npm run test:tarsas`: 28 portálregressziós + 69 Activity-teszt sikeres.
- `npm run build`: sikeres.
- Valós iPhone, Android, TV és többeszközös éles próbát **nem** végeztünk; LCP/INP/CLS mérés **nincs**.

## Következő kiadás feltételei

1. Valós mobil- és TV-képernyőteszt, vizuális QA.
2. Backend JOIN versenyhelyzet megszüntetése; negatív jogosultsági tesztek kibővítése.
3. Kvíz és portál közös navigációjának, avatarainak és tipográfiájának összehangolása.
4. Kérdések szerkesztői ellenőrzése; 100 önálló kvíz csak külön tartalmi munkával állítható.
5. Publikálási engedély és éles deploy utáni ellenőrzés.

**Kiadási státusz:** helyben megvalósított és automatizált tesztekkel ellenőrzött első lépés, **nem publikált** teljes redesign.

## Második, öt feladatos fejlesztési kör

1. A főoldali kétszeres hero megszüntetve a régi belépőblokk eltávolításával; a katalógus és a játékok maradnak.
2. A játékkatalógus magyar keresőmezőt, találatszámot és azonnali szűrést kapott, kategóriaváltás után is megőrzi a keresést.
3. A szobakódos gyorsbelépéshez pozitív és negatív automatizált tesztek készültek.
4. A backend válaszrögzítése az adatbázis-beszúráskor is ellenőrzi a szoba körének azonosságát és a határidőt.
5. A kvízkliens időzítője folyamatos, szerveridőhöz korrigált visszaszámlálást kapott; a szerveridő változása önmagában már nem indít teljes képernyő-újrarajzolást.

Az új portálverzió `v40`. A külön Site backend- és klienskódjának éles közzététele külön, még ellenőrizendő művelet.

## Harmadik fejlesztési kör — katalógus szűrői

1. Játékosszám-szűrés a játékok min/max létszáma alapján.
2. Időtartam szerinti szűrés.
3. Nehézségi szint szerinti szűrés.
4. 18+ játékok elrejtése családbarát nézetben (a játék szintjén; az opcionális pikáns paklik külön beállítások alatt maradnak).
5. Keresés és szűrők kombinálása, találatszám és üres találati állapot visszajelzése.

A szűréshez a kártyák strukturált `data-*` metaadatot kaptak; a katalógus `v41` offline verziója tartalmazza az új felületet. Automatizált szűrőteszt készült, valós eszközön még ellenőrizendő.

## Negyedik kör — helyi játékosprofilok, v42

1. A korábbi játékosnévsor változtatás nélkül megmarad.
2. A 12 kért avatar-karakterből választható, egyelőre emoji-alapú helyi profil-azonosító készül.
3. A választás névhez kötött beállításként kerül a meglévő `tarsas.v1` tárolóba.
4. Aktív játékos jelölhető ki a különálló játékok által is használt `tarsas.shared.activePlayer.v1` kulcson.
5. Az elérhető helyi eredményekből profilonként játék-, elsőhely- és pontszámösszesítés látszik; automatizált regressziós tesztek védik az adatkapcsolatot.

**Korlát:** az emoji-avatarok csak funkcionális első körös elemek, nem minősülnek kész, saját prémium 3D/2.5D illusztrációnak. Az eredmények jelenleg a meglévő session-adatforrást tükrözik, nem teljes, eszközök között szinkronizált profilok.

## Ötödik kör — Studio arculat és tartós eredmények, v43

- Teljes, egységesített Studio vizuális CSS-réteg a kezdőlap, katalógus, játékborítók, mobilnavigáció, profilok és panelkomponensek számára; adaptív 360/620/800/1120 px töréspontok, kontrasztos fókuszjelzés és reduced-motion.
- Duplikált kezdőlap-hero és élő kvízajánló eltávolítása a megjelenítésből; játékok és állapotok megmaradnak.
- Az eredményadatok a meglévő session mellett `tarsas.results.v1` helyi tartós tárolóba kerülnek, régi session-adatokkal azonosító alapján egyesítve.
- A játékosstatisztika a különálló játékok `tarsas.shared.results.v1` helyi naplóját is összesíti.
- Eredménynapló JSON-export és kifejezett megerősítést kérő törlési lehetőség.

**Korlát:** a Studio egy egységes vizuális réteg a jelenlegi CSS-architektúra felett, nem az összes különálló játék teljes képernyőszintű újratervezése. Eszközön végzett vizuális ellenőrzés és teljes WCAG-audit még szükséges.

## Hatodik–nyolcadik kör — Studio v44–v47

- A mobilos katalógus keskeny kijelzőn egyoszlopos kártyákat használ; a szobakódmező és a CTA-k új elrendezést kaptak.
- Saját generált `studio-hero.webp` látványvilág váltja a stockfotó-alapú hero bemutatót (63 KB).
- Tizenhat különböző játéktémához `studio-covers.webp` (281 KB) borítóatlasz készült; a régi ismétlődő képeket lecseréltük.
- Tizenkét saját karakterből álló, átlátszó hátterű `studio-avatars.webp` (329 KB) atlasz került a profil-, esti ranglista- és játékközpont-felületekre.
- A mobilos navigáció már nem fedi le fix elemként a katalógust.
- Tesztek: portál-, Activity-, profil-, játékindító-regresszió és build sikeres. A különálló kvíz Site éles backendjének teljes szinkronizációja továbbra sem igazolt.

## Kilencedik kör — v48, tíz célzott javítás

1. Új PWA-verzió megjelenésekor érthető frissítési értesítés.
2. A várakozó service worker csak kifejezett kattintás után aktiválódik.
3. Az oldal csak a felhasználó által indított worker-váltás után tölt újra.
4. Online/offline állapot egyértelmű visszajelzése.
5. Frissítésellenőrzés az alkalmazás újbóli előtérbe kerülésekor.
6. Ékezetfüggetlen magyar játéknévkeresés.
7. A szűrők egyetlen művelettel visszaállíthatók.
8. A szobakódmező már gépeléskor kizárja a félreolvasható karaktereket, és státuszt ad.
9. Üres társaságnál kompakt kezdő állapot váltja a túlméretezett, nullaadatokat mutató panelt.
10. Mobilos játékkártyák nagyobb leírás- és metaadat-betűmérettel.

**Publikációs korlát:** a GitHub `main` ágba olvasztás nem azonos a GitHub Pages sikeres deployjával. A CI és az éles mobilos megjelenés külön ellenőrzendő.

## Tizedik kör — Studio Arena v49, tíz belső játékfelület-fejlesztés

1. Külön, képernyőmérethez igazított játékelrendezés mobilon és tableten.
2. Erősebb címsor- és információhierarchia a játékbeállító paneleken.
3. Egységes, tapintható visszajelzésű elsődleges, másodlagos és inaktív gombok.
4. Legalább 44 px-es interaktív chipcélok és keskeny kijelzőn tördelődő gombsorok.
5. Szín mellett pipával is jelzett kijelölt chipállapot.
6. Olvashatóbb, szélességhez alkalmazkodó feladvány- és titok-kártyák.
7. Nagyméretű, stabil számjegyszélességű időzítő projektorhoz és TV-hez.
8. Erősebb fókusz és olvashatóbb Kódnevek-kártyák 320 px-től.
9. Egységes pont-, kör- és eredménymegjelenítő stílus.
10. Látható billentyűzetfókusz, reduced-motion és megnövelt kontraszt támogatása.

Az új `gameplay.css` kizárólag a nem kezdőlap típusú nézetekben érvényesül. A játéklogika, kérdések és a mentési formátum nem változott. A célzott tesztek stílus- és csomagolási invariánsokat ellenőriznek; valós iPhone/Android/TV vizuális QA külön feladat.
