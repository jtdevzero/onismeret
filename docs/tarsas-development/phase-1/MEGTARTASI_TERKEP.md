# Megtartási térkép az új alaphoz

Alap: [hiteles leltár](LELTAR.md), main `2d8c40e888ca27cfb064955873240e7d2b771cd9`. Ez tervezési döntési javaslat, nem törlési lista vagy kész új architektúra.

## 1. Megőrzendő termékérték

| Terület | Mi marad? | Az átvétel elfogadása |
|---|---|---|
| 20 társas katalógustétel | Azonosítható játékok, jelenlegi elérési útvonalak, szabályok és tartalom | Régi hash/link helyes új célra vezet; a végső átálláskor minden játékhoz működő megfelelő tartozik |
| 14 páros játék | Saját intimebb karakter, két emberre szabott ritmus és titkos átadás | A játékok beállíthatók, játszhatók és lezárhatók; személyes válasz nem lesz automatikusan tartós |
| Játékosok és mentések | Nevek, kedvencek, kizárások, saját csomagok, folyamatban lévő körök, eredmények | Verziózott import, érthető hiba, visszaállítható eredeti adatok; régi pontozású parti nem vált szabályt menet közben |
| Kvíz | Teljes bank, képes és szavazós külön mód; TV+telefon és telefonos mód; szerverpontozás | Azonos kérdéssorrend/ranglista, 15/30 mp, 1000 pontos arány, lejárat/dupla/jogosulatlan művelet védett |
| Kódnevek | Kódhoz kötött kulcs és szólistasorrend | Azonos régi kód azonos kulcsot ad; szólista és verzió együtt migrálható |
| Szóbomba / időzített játékok | Hang/haptikus API-hívás/vizuál és tiltási kapcsolók; háttér- és timeoutkezelés | Némítás ténylegesen néma, érintés után működő hang, nincs futva maradó óra/animáció |
| Páros adatvédelem | 18+ megerősítés, privát határok, passz/Állj/takarás, kölcsönös eredmény | Egyéni negatív/talán vagy privát kívánság nem kerül a közös eredménybe; személyes válasz nincs automatikusan localStorage-ban |
| PWA / offline | Jelenlegi önálló hatókörök és a helyi játékok offline használata | Telepített régi verzióból frissítés, cache és mentés együtt ellenőrzött; az online mód offline állapota érthető |

## 2. Jó alapként továbbvihető kód és adatok

| Forrás | Döntés | Miért / feltétel |
|---|---|---|
| `kozos-kviz/worker.js`, D1-séma, tesztek | Megtartás + explicit API-adapter | Szerverhiteles pontozás/jogosultság már létezik; az új frontend nem írhat saját pontot a szerver helyett |
| `kozos-kviz/scoring.mjs`, `local-logic.mjs`, `local-sessions.mjs` | Megtartás, stabil szabály- és mentéshatár | A pontképlet közös; legacy v1/v2/v3 kompatibilitás tesztelt |
| `paros/jackpot-core.js` | Megtartás | Leválasztott, teljes dobásteret vizsgáló szabálymag; a 3D-felület külön cserélhető |
| `quickfive/logic.mjs`, `arcade/logic.mjs`, Activity/Homlok tiszta mag | Megtartás + új felületi adapter | A működő mechanika és pontozás új kinézet mellett is ellenőrizhető |
| Bank- és tartalomfájlok | Megtartás, szerkesztői/azonosító-rendezéssel | A #127 módosításait előbb felül kell vizsgálni; sem a darabszám, sem a duplikációteszt nem teljes tényellenőrzés |
| Saját avatarok, SVG-borítók, atlaszok, képes kvízportrék | Megtartandó assetjelöltek | Új vizuális irányban ellenőrizni kell a kivágást, méretet, olvashatóságot és a forrás/licenc leírását |
| Existing Playwright/axe és játékmag-tesztek | Megtartás, elvárt viselkedés pontosításával | A korábbi „TV-n nulla .option” elvárás hibás termékfeltevést erősített; mindig a játékos célját kell tesztelni |

## 3. Új alapot igénylő szerkezet

| Terület | Javasolt változás | Mitől lesz jobb? |
|---|---|---|
| `V.home` és nézetdekorátorok lánca | Egyetlen felelős navigáció/katalógus és deklarált játékregiszter | Egy funkció célja és tulajdonosa egy helyen látszik; nincs betöltési sorrendre épülő rejtett felülírás |
| Nyolcrétegű portálstílus | Közös tokenek és állapotkezelt komponensek, két termék saját témáival | Szöveg/felület kontrasztja és mobilmérete közösen ellenőrizhető; kevesebb utólagos felülírás |
| `S`/`R` és különálló store-ok | Verziózott, játékos/preferencia/eredmény/kör/privát adat szerinti szerződés | A nevek és ártalmatlan pontok megoszthatók, az intim válaszok megőrzése külön szabály marad |
| Páros monolitikus `app.js` | Ajánló, tartalom, privát átadás, szabály és nézet külön felelősséggel | Egy UI-változtatás nem módosítja észrevétlenül a határlistát vagy az adatvédelmet |
| Játékonként eltérő főfolyamat | Közös bemutató/beállítás/kör/eredmény-keret, mechanikánként eltérő tartalom | Ismerős kezelés mellett megmarad az egyes játékok saját ritmusa |
| Eltérő név- és pontfogalmak | Dokumentált profil- és eredménymodell | Az 1 pontos feladat, 1000 pontos kvíz és közös igen nem összeadható egy értelmetlen globális versenyszámmá |
| Tartalmi kategóriák | Verziózott taxonómia és stabil tartalomazonosítók | Régi kedvencek és témamentések átvehetők; a hasonló címkék érthetővé válnak |
| Két külön szobaprotokoll | Közös kliensoldali felület, külön backend-adapterek | A HP 8 karakteres/memberToken rendszere és a kvíz 6 karakteres/player+host rendszere kezdetben együtt élhet |

A technológiai választás a 2. fázis döntése. TypeScript jó jelölt a szabály- és mentési szerződésekhez; a már működő tiszta JavaScript-magok köré adapter is építhető. Új keretrendszer, függőség vagy teljes backendcsere itt nincs jóváhagyott megvalósításként megkezdve.

## 4. Kivezetési jelöltek, ellenőrzés után

- Egymást felülíró régi CSS-/hero-/home-rétegek: az aktív hivatkozások és a vizuális eredmény egyeztetése után konszolidálhatók. Nem minden régi fájl felesleges.
- Történeti auditok és elavult README-részek: új állapotindexszel megőrzendők; friss tényként ne kerüljenek az új promptba.
- Dupla fotó: csak a két PWA offline csomagjának függőségelemzése után közösíthető.
- Véletlenszerűen újra feltalált, már meglévő játék: a katalógusban maradjon egyértelmű, a variánsok pedig csomagként/módként legyenek leírva, ha a 2. fázis ezt igazolja.

**Nincs azonnal törölhetőnek kijelölt működő játék, kérdésbank, mentéskulcs vagy éles szolgáltatás.**

## 5. Kötelező átadási kapuk a megvalósítás előtt

1. #127 tartalmi ág és a leltár baseline-jának tételes összefésülése; a még nyitott munka nem veszhet el.
2. QA-01: az időarányos pontozástól elavult, fix 400-as vizuális teszt rendbetétele és célzott újrafuttatása.
3. A mentési szerződés minden fenti adattípusra; opt-in adatok és memóriában tartandó titkok külön listája.
4. A közös keret kipróbálása eltérő mechanikákkal: online kvíz, beszélgetőkártya és titkos páros válasz.
5. Csak bizonyított funkcióegyezés és visszaállítható migráció után végső útvonalcsere.
