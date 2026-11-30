# 1. fázis — Társasest és Páros est hiteles leltára

**Állapot: elkészült.** Dátum: 2026-11-30. Alap: az `onismeret` main `2d8c40e888ca27cfb064955873240e7d2b771cd9` commitja. Az audit során csak dokumentáció és leltárgyűjtő segédprogram készült; a termék és a felhasználói adatok működése nem változott.

## A három átadható eredmény

1. **[Hiteles leltár](LELTAR.md):** a két termék minden azonosított játéka, funkciói, útvonalai, tárolási modellje, képei, függőségei, éles backendje és QA-állapota.
2. **[Megtartási térkép](MEGTARTASI_TERKEP.md):** megőrzendő érték, továbbvihető kód, új alapot igénylő szerkezet, feltételes kivezetési jelöltek és átadási kapuk.
3. **[Első kiadás és prioritások](ELSO_KIADAS.md):** az R1 kipróbálható új alap, átemelési hullámok és azonosított, elfogadási feltételes backlog.

A dokumentumok a 2. fázis bemenetei. Az új felhasználói folyamatok, végleges látvány és technológiai döntések még nem készültek el.

## Legfontosabb következtetések

- Társasest: 14 belső játék + 6 önálló link = 20 katalógustétel; a kiemelt Kvízaréna és Páros est külön célpont. Páros est: 14 játék. A meglévő játékok átfedéseit külön típus/mód/csomag szinten kell rendezni.
- A Páros est számlálója 1472 kártyát/feladatot ad; ezen kívül 12 szerepjáték-jelenet létezik. A kvíz 5000 forrásrekordja 4106 külön tudáskérdés-szöveget tartalmaz, 814 külön kezelt szavazókártyával és további 8 képes kérdéssel.
- A fő szerkezeti kockázat a globális állapot és a nézeteket egymásra építő bővítők, többféle mentés és stílusréteg. Több tiszta játékmag, működő backend és saját grafika továbbvihető.
- A Páros est személyes válaszainak memóriában tartása és opt-in tárolása megtartandó adatvédelmi szerződés. Közös profil/store ezt nem írhatja felül.
- A Kvízaréna és a HP külön szervert/protokollt használ. Mindkettő nyilvános health-próbája sikeres volt; ez nem teljes online végigjátszás.
- A main egyik QA-futása elavult fix 400-as pontelváráson bukik. **QA-01 nyitott**; az audit nem állít teljes zöld CI-t. A #127 nyitott tartalmi munkáját az átépítés előtt egyeztetni kell.

## Ebben a fázisban ténylegesen elvégzett ellenőrzések

| Ellenőrzés | Eredmény | Mit bizonyít? |
|---|---|---|
| Main/munkafa/AGENTS és PR/CI-leltár | Ellenőrzött | Egyetlen releváns gyökér-AGENTS; a meglévő `test-artifacts/` fájlokhoz nem nyúltunk |
| Futó katalógus kiolvasása, friss tesztkörnyezetben | 20 társas katalógustétel, 14 páros játék | Bővítőkkel együtt ténylegesen összeállított regiszter |
| Belső nézetek megnyitása | Társas 14/14; Páros 14/14 kirenderel | Beállítóképernyő elérhető, nem teljes végigjátszás |
| `npm run test:tarsas` | Sikeres | Meglévő portál/új minijáték/Activity regresszió |
| Kvíz `test.mjs` + `*.test.mjs` | Sikeres | Meglévő helyi/bank/szerver/pontozási regressziók |
| `npm run test:paros` | Sikeres | Tartalom + szabálymag; 334 funkcionális, 72 jackpot-böngészős, 60 accessibility ellenőrzés |
| `npm --prefix tarsas/homlok test` | 38 sikeres | Homlok tiszta mag és állapot/történet tesztek |
| `npm run test:hp` | 2 sikeres, **1 kihagyott** | Egyéni játék és tartalom; közös módhoz `HP_BACKEND_ROOT` forrásfeltétel hiányzott ebben a futásban |
| Nyilvános Pages HTML-ek | 200; Társas/kvíz v73, Páros app35 | Ténylegesen kiszolgált frontendverzió |
| Kvíz/HP health Node fetch-csel | 200/DB ready mindkettő | Aktuális szolgáltatás és DB elérhető a vizsgált kliensből |
| Fizikai telefon/TV, teljes emberi tartalomreview, Web Vitals | **Nem végzett** | Külön későbbi átvételi feladat |

## Géppel olvasható mellékletek

- [runtime-snapshot.json](runtime-snapshot.json): tényleges katalógus, metaadatok, páros csomagazonosítók és darabszámok. Nem tartalmaz személyes válaszokat.
- [content-snapshot.json](content-snapshot.json): kvíz, Activity, Homlok, gyorsjáték és HP tényleges tartalomszámai.
- [file-snapshot.json](file-snapshot.json): a két termékkönyvtár fájljai, méretei, assetek és közvetlen belépőfüggőségek. Teszt/vendor fájlok is szerepelnek benne; a 257-es darabszám e körre vonatkozik.
- [verification.json](verification.json): alapcommit, ellenőrzési szintek, nézetlista, Sites-identitások és korlátok.

### A futó katalógus újrafelvétele

A repó gyökerében az egyik terminálban:

```sh
python3 -m http.server 8765 --bind 127.0.0.1
```

Másik terminálban, a meglévő Playwright-függőséggel:

```sh
node docs/tarsas-development/phase-1/collect-runtime.mjs
```

Más helyi origin az `AUDIT_ORIGIN` változóval választható. A script friss böngészőkörnyezetben olvas metaadatokat, a saját `runtime-snapshot.json` mellékletét írja. Nem olvas a felhasználó személyes böngészőprofiljából és nem hoz létre éles szobát. Új baseline esetén a pillanatkép eltérését felül kell vizsgálni; a fázis rögzített számait ne írjuk át bizonyíték nélkül.

## Az 1. fázis lezárási feltételei

- [x] A két termék tényleges játék- és útvonalleltára elkészült.
- [x] A mentések, privát adatok, tartalom és használható assetek védendő köre rögzített.
- [x] A forrás, teszt és éles olvasási bizonyíték külön van jelölve.
- [x] A megtartási/átalakítási döntések és a nyitott kockázatok dokumentáltak.
- [x] Az első új kiadás javasolt terjedelme és prioritásai átadhatók a 2. fázisnak.

Következő fázis: képernyőtérkép, fő felhasználói utak, közös/egyedi játékfolyamatok, adatmegőrzési szerződés és az R1 végleges határa. A mostani eredmény egy ellenőrzött tervezési alap.
