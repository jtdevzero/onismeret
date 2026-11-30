# Az első új kiadás javasolt terjedelme és prioritásai

Ez a 2. fázis bemenete. A fázis nem hoz létre új alkalmazást, és nem kezd teljes újraírásba. A végső publikus átállás előtt a meglévő játékok lefedése és adatátvétele külön kapu.

## R1 — kipróbálható új alap

**Cél:** baráti társaság és egy pár egyaránt végig tudjon játszani egy teljes, következetes folyamatot az új keretben. A felület magyar, a Társasest és a Páros est felismerhetően külön hangulatú, a kezelés rokon.

### A mintafolyamatba kerül

- Közös alap: világos/sötét téma, elérhető fókuszok, hang/haptika preferencia, hibák/üres állapotok, visszalépés, explicit játékfolytatás.
- Társasest kezdőlap és katalógus: az összes jelenlegi játék feltüntetve, pontos játékosszám/idő/mód; a még át nem emelt játék a saját működő útvonalára vezet.
- Egységes, plakátszerű bemutató és játékbeállítás: rövid szabály, szükséges eszközök, köridő/nehézség, egyértelmű indítás.
- Kvízaréna teljes folyamat: TV-n kérdés + négy válasz; telefonos vagy közös képernyős mód; 15/30 mp; 1000 pontos időarányos szerverpontozás; lobby, kód/meghívó, egyszeri válasz, felfedés, ranglista, végső eredmény és reconnect.
- Páros est: Közelebb hozzád egy beszélgetőcsomaggal és Flörtradar egy titkos válaszadó csomaggal. A két eltérő mechanika szükséges ahhoz, hogy az új keret ne csak egyszerű kártyanézegetőként legyen kipróbálva.
- Adatátvételi prototípus: nevek, preferenciák, mintamentések és opt-in jelölések olvasása; a személyes válasz nem kerül tartós tárolóba. Az át nem emelt játék eredeti mentése használható marad.

### Későbbi átemelési hullámok

1. Egyszerű kártya- és szófolyamatok: Én még soha nem…, Ki a legvalószínűbb?, Szóbomba; további beszélgetős páros csomagok.
2. Privát átadás és szerepek: Impostor, Kamulexikon, Sztorilánc, Álomképek, Vérfarkas; páros összevetés/titkos kívánság.
3. Csapat-/tippmechanikák: Kódnevek, Kerülőút, Mutasd!, Skála, Becsüld meg!, Activity, Homlok.
4. Speciális nézetek: jackpot 3D, generált páros kockák/pörgető, Arcade, 5 másodperc, dilemma és HP. A sorrend függhet a használattól és a megőrzendő magok újrahasználhatóságától.

Az első hullámok sorrendje tervezési javaslat, nem játékok elhagyása. A Páros est kéttelefonos módja, a kosárra dobás és egy új általános profil/felhőszinkron új funkció, külön specifikációval.

## Prioritásos backlog

| ID | P | Feladat / elfogadás | Állapot | Fő bizonyíték / érintettség |
|---|---|---|---|---|
| QA-01 | P0 | A fix 400 pontos képes kvízteszt az új pontozást és a képhibakezelést ellenőrizze; célzott futás zöld | Feltárt, javításra vár | `tarsas/tests/visual-feedback-flow.cjs`, CI `46476608276` |
| MERGE-01 | P0 | #127 minden tartalmi és UI-változását összevetjük a friss mainnel; jó elemek megmaradnak | Tervezett | Nyitott `content/hungarian-tone-audit` ág |
| DATA-01 | P0 | Verziózott importtérkép a játékos/preferencia/eredmény/kör és privát adatokra | Tervezett | A leltár tárolási táblája; régi kvízverziók, Páros opt-in |
| PRIV-01 | P0 | A privát válaszok memóriában maradnak, takarás/Állj működik; nincs negatív válaszfelfedés | Tervezett, meglévő szabály megőrzése | `paros/app.js`, privát játékok és regressziók |
| IA-01 | P1 | Társasest/Páros est navigáció és főfolyamatok képernyőről képernyőre | A 2. fázis fő feladata | 20 katalógustétel + aréna + 14 páros játék |
| DS-01 | P1 | Két vizuális identitás, közös komponensállapotok; elkülönülő világos/sötét mód | Tervezett | 8/2/4 jelenlegi stílusbetöltés, meglévő képállomány |
| FLOW-01 | P1 | Kvíz + beszélgető + titkos válasz végigjátszható új keretben | Tervezett | Online Worker, local-logic, Páros állapotfolyamat |
| SAVE-01 | P1 | Leállítás/folytatás, visszalépés és hibás tároló érthető; mentésvesztés nincs | Tervezett | Több jelenlegi tárolási modell, memóriás minijátékok |
| A11Y-01 | P1 | 320–1440 px, landscape, safe area, billentyűzet, screen reader, reduced motion; fizikai mobilpróba | Tervezett | Jelenlegi Playwright/axe + kézi átvételi lista |
| CONTENT-01 | P2 | Szövegek/tények/kategóriák/korhatárok és darabszám-definíciók egységesek | Részben auditált | 5000 rekord; #127; 1472 kártya + 12 jelenet |
| PERF-01 | P2 | Kezdő betöltés és körváltás tényleges mérése; képi költségkeret | Tervezett | 85 asset / 4,91 MB összesen; nincs Web Vitals-baseline |
| ROOM-01 | P2 | Kvíz és HP adapterének közös felületi fogalmai, protokolljuk megőrzésével | Tervezett | 6 és 8 karakteres szobák, eltérő token/pontozás |
| RELEASE-01 | P0 kiadáskor | Visszaállítható, lépcsős átállás régi linkekkel, cache-próbával és éles visszaméréssel | Tervezett | Meglévő main/Pages/Sites kiadási lánc |

## R1 elfogadási kapu

- Három mintafolyamat elejétől végéig játszható, érthető hibával és visszatéréssel.
- A két termék navigációja és indítási nyelve következetes, a játék saját mechanikája megmarad.
- Nincs megkerülhető köridő/dupla pont/illetéktelen körváltás, privát válaszfelfedés vagy kényszerű tartós tárolás.
- Régi mentések tesztpéldái olvashatók, az átvétel megszakításakor az eredeti adatok visszaállíthatók.
- A megnevezett UI- és jogosultsági tesztek sikeresek, a fizikai készülékes és éles vizsgálat külön bizonyítékot kap.
- A vizuális koncepció már megmutatható működő képernyőkön; a teljes átállási kiadás előtt minden további játék átemelése külön lezárandó.

## Mit döntünk el a 2. fázisban?

Pontos képernyőtérkép, az öt legfontosabb felhasználói út, játéktípusonkénti közös/egyedi lépések, adatmegőrzési szerződés és az R1 végleges határa. Ezek után készül a vizuális koncepció és a konkrét fejlesztési prompt. A keretrendszer és backend topológia a termékfolyamatokból következő döntés lesz.
