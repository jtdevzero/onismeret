# A különálló kvíz integrációjának ellenőrzése

Dátum: 2026-11-29. Főprojekt: `8604d32` main. Külön Site: Társasest · Közös kvíz, mentett és sikeresen telepített **7. verzió**, forráscommit `4cfb9604e720a66e274012ef2cdcb2ade9b6f995`.

## Következtetés

**A teljes különálló alkalmazás még nincs integrálva.** A fő repóban lévő 100 kérdéses Kvízaréna és a külön Site 5000 elemes bankja két eltérő forrásállapot. A korábbi 100 kérdéses jelentések a fő repóra vonatkoztak, nem az eredeti Site teljes tartalmára.

A kapcsolt Sites-eszközök tulajdonosi hozzáféréssel megtalálták a Site-ot. A publikáció tulajdonosra korlátozott (`custom`); a nyilvános HTTP 401 önmagában nem hiányzó forrást vagy hibás alkalmazást jelent. A hozzáférést nem változtattuk meg. A mentett archívum közvetlen letöltése nem sikerült; az eredeti Git-forrás hitelesített, csak olvasásra használt klónozása sikeres. A hitelesítés nem került fájlba, Git-konfigurációba vagy a fő repóba. A forrás helyi auditpéldánya `/workspace/quiz-original-audit`, a fő checkouton kívül.

## Funkciómátrix

| Funkció | Főprojekt állapota | Külön Site forrása |
|---|---|---|
| Közös képernyő / saját telefon | Kliens + Worker `stage` / `phones`, az éles saját API nincs igazolva | Mindkét mód megvan |
| Szobakód, lobby, élő válasz | Megvan forrásban; 1,8 mp polling, nem WebSocket | Megvan forrásban |
| Időalapú pontozás | Szerveroldali 100 pont + gyorsasági bónusz; helyi mód külön, fix 100 pont | Szerveroldali gyorsasági bónusz |
| Közös ranglista | Megvan, helyi mód élesben ellenőrzött | Megvan |
| Állatos / mesés avatar | 12 saját képes karakter a főfelületen és online kliensben | 12 emoji-avatar |
| Kategóriák | Kis bank és 100 fordulócímke, nem 100 önálló kvíz | 368 csomag, témák és szavazások |
| Nehézség | Nincs teljes kvízszintű választás/szűrés | Részleges rekordmetaadat; 4427/5000 rekordnál 1–3 érték; nincs teljes szerveroldali szűrés |
| 5000 elemű bank | **Hiányzik a fő repóból**, ott 100/100 egyedi kérdés van | **Megtalálva**, 5000 normalizáltan eltérő kérdésszöveg |
| Eredeti 5000 kérdéses CSV | Nem található | CSV nem található; 2000 rekordos JSON-import található |
| Felnőtt és szavazós mód | A Kvízarénából hiányzik; más társasjátékok felnőtt funkciói nem ezt helyettesítik | Megvan, de szavazás/korhatár-jelölés összekeveredik |
| Egységes navigáció és design | Portál + saját Kvízaréna részben összehangolt | A teljes régi funkciókészlet még külön Site-on él |

## Tartalmi számok

- `QUESTIONS`: 2136 alap/importált kérdés.
- `NEW_QUESTIONS`: 2464 további bejegyzés.
- `AFTER_DARK`: 400 kártyaszöveg **200 helyzet két nézőpontjából**, 8 felnőtt témában.
- `GAME_QUESTIONS`: összesen **5000**, 5000 eltérő normalizált kérdésszöveg. Ez nem 5000 független, tényellenőrzött tudáskérdés: generált változatok és szavazókártyák is vannak benne.
- Összesen 814 rekord `adult: true` helyes válasz nélkül; ebből 400 az AFTER_DARK bankban és 414 a további bankban. Ezeket nem szabad hagyományos tudáskvízként pontozni.
- A JSON-import 2000 rekordjából 1981 elfogadott, 19 kizárt, 5 javított. Az importáló **JSON-t olvas, nem CSV-t**. A `review: structure_checked` nem teljes szerkesztői tényellenőrzés.
- Nehézségmező 4427 rekordban, `timeLimit` mező 2037-ben. A Worker `CLOCK = 25000` értéke figyelmen kívül hagyja a rekordonkénti időlimitet.

## Integráció előtt javítandó P0/P1 tételek

| ID | Prioritás | Elfogadási feltétel | Állapot |
|---|---|---|---|
| QI-01 | P0 | `kind: quiz/poll` és `audience: family/adult` külön mező; 18+ rekord nem kerülhet családi pakliba; szerver ellenőrizze a beleegyezést | Feltárt |
| QI-02 | P0 | Az eredeti API átvétele megőrzi a main atomikus válaszrögzítését, körhöz kötött felfedését, csatlakozási korlátját és lejáratát | Tervezett |
| QI-03 | P0 | A bankindexek változása nem rontja el a mentett köröket; stabil kérdésazonosító és bankverzió | Tervezett |
| QI-04 | P1 | Az 5000 elem validált és szerkesztett importja, forrás és duplikációs jelentés; eredeti CSV esetén valódi CSV-parser és mintateszt | Forrás megtalálva, import nincs kész |
| QI-05 | P1 | Kategória + nehézség választása ténylegesen befolyásolja a szerver sorsolását; hiányzó metaadatok rendezettek | Feltárt |
| QI-06 | P1 | Online avatarok, módválasztó, szavazási eredmények és közös navigáció a meglévő keretben, helyi mód megőrzésével | Tervezett |
| QI-07 | P0 | 2/5/8 kliens, jogosultság, dupla/lejárt válasz, reconnect, felnőtt beleegyezés és eredményfelfedés tesztelve, éles API igazolva | Nem tesztelt teljes integráció |

QI-01 reprodukció: a 268-as „Parti szavazás · 1. kör” csomagon nincs `adult` jelölés, miközben `questionsForPack(268, () => 0.5)` mind a nyolc helyen `adult: true` kártyát ad. A szerver szobalétrehozáskor és JOIN-nál csak `PACKS[pack].adult` alapján kér megerősítést. A szavazás és a korhatár közös jelölése ezért nem használható változtatás nélkül.

QI-02: a külön Site API-ja az answer INSERT és reveal/next UPDATE esetén a mainben már javított versenyhelyzeti védelmek előtti állapotot tartalmazza. Az egész `worker/api.js` felülíró átvétele regressziót okozna.

## Megtalált forrásfájlok; hiányzó bemenet

A frontend `public/index.html`, `public/app.js`, `public/style.css`; backend `worker/api.js`; bank `worker/questions.js`, `extra-questions.js`, `imported-questions.js`, `new-questions.js`, `after-dark.js`; import `worker/imported-bank.json`, `import-report.json`, `scripts/import-questions.mjs`; séma `drizzle/0000_rooms.sql`, `0001_avatars.sql`; ellenőrzés/build `scripts/test-questions.mjs`, `scripts/build.mjs`. Ezekhez **nem kell a felhasználótól új feltöltés**.

Hiányzik az eredeti CSV és annak oszlopleírása/forrásadata. A meglévő bank megőrzése és integrációja elindítható a megtalált JS/JSON forrásból; kifejezetten az eredeti CSV-import hiteles visszaállításához szükséges a CSV. Nem kérünk tokeneket, `.env` fájlt vagy élő játékosadatbázis-exportot.

## Elvégzett ellenőrzések

- Eredeti `scripts/test-questions.mjs`: sikeres; struktúra, válaszok, egyediség és 368 × 50 = 18 400 paklisorsolás. Ez **nem** élő játékmeneti vagy teljes tartalmi teszt.
- Külön számlálás: 5000 normalizált egyedi szöveg, 814 szavazó/felnőtt jelölés, nehézség- és időlimit-lefedettség; QI-01 reprodukálva.
- A main Worker regressziós tesztjei és a helyi kvíz logikai tesztje sikeresek.
- A külön Site deploy státusza sikeres, de teljes többklienses működési próbát a jelen audit nem végzett.
- A jelen ciklus **audit**, nem kész integráció. Sem a Site, sem a játékbank, sem az adatbázis vagy a publikált játékok nem lettek módosítva.
