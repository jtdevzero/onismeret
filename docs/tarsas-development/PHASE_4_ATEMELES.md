# 4. fázis — önálló Társasest-repó

## Felhasználói döntés és forrás

2026-12-01: az új termék külön `jtdevzero/tarsasest` repóba kerül, a felhasználó kifejezett választása szerint **nyilvánosan**. Ez felülírja a 2. fázis monorepóban maradásra vonatkozó technikai keretét; a játék-, adat- és adatvédelmi szerződések megmaradnak.

A friss forrás-main `8bc797da6ee6976587e1d5e536f011eeaa8f548f`. Az önálló munkapéldány `/workspace/tarsasest`. Az eredeti repó és minden jelenlegi éles alkalmazás változatlanul megmarad. Az átemelés nem költöztet személyes adatbázist, böngészős titkos választ vagy tokent.

## Konkrét megvalósítás

| ID | Prioritás | Elfogadási feltétel | Állapot / bizonyíték |
|---|---|---|---|
| EXT-01 | P0 | A teljes tarsas/paros forrás és függőségi zárás bájtpontosan visszaellenőrizhető | Implementált: 296 forrásfájl, SHA-256 manifest; az eltérések külön patch-manifestben |
| EXT-02 | P0 | A külön HP API forrása és helyi integrációs tesztje is megvan | Implementált: a meglévő Site 34. verziójának 12 fájlos szerverfüggőségi zárása, saját provenance; frontend/adat/titok nincs átvéve |
| EXT-03 | P1 | 35 valós játékleírásból működő indítás; nincs kétszer betöltött runtime | Implementált: 20 társas, 14 páros, külön aréna, teljes dokumentumadapterek |
| FRAME-01 | P1 | Közös kezdőlap/katalógus, téma, szűrés és saját névsor | Implementált; külön új modulok, eredeti játékkörök megőrizve |
| DATA-01 | P0 | Támogatott adatok új célba, validált visszaolvasással; régi adatok megmaradnak | Implementált: nevek/téma/kvíz v1-v2-v3, két páros opt-in tár; idempotencia, tárhelyhiba és közben visszavont hozzájárulás tesztelve |
| BUILD-01 | P1 | Statikus többbelépős build három prefixre, külön cache-scope-ok megmaradnak | Implementált és tesztelt: `/`, `/tarsasest/`, `/onismeret/`; új runtime-függőség nincs |
| CONTENT-01 | P1 | Az 5000 forrásrekord hiánytalanul átkerül | Megőrzött MJS és belőle készült CSV: 4186 tudáskvíz-rekord + 814 szavazókártya; nem 5000 külön tudáskérdés |
| QA-01 | P0 | Elavult fix 400 pont helyett determinisztikus új pontozási próba | Az új repóban és e dokumentációs ág teszt-backportjában javítva: 30 mp-es kör, 7,5 mp alatt adott válasz 750 pont, négy találat/fő 3000; a teljes kétfős képes kör sikeres |
| REPO-01 | P1 | Új nyilvános GitHub repó létrejön és a forrás feltöltve | Blokkolt: az integráció `createRepository` művelete jogosultsághiányt jelez. A helyi Git-repó és átadási csomag készül; remote-push nem állítható késznek |
| RELEASE-01 | P5 | Új CI és Pages éles kiadás bizonyított | Nem történt meg. A régi éles oldalak és háttérszolgáltatások változatlanok |

## Ellenőrzések és hatókör

Az új repó saját `docs/phase-4/QA.md` fájlja tartalmazza a futások végső eredményét. A közös magban tényleges adatvédelmi, hibás importot/tárhelyet, idempotenciát és szabálymegőrzést ellenőrző tesztek vannak. A közös keret első teljes böngészős futása 112 elrendezési és 28 axe vizsgálaton ment át; a szemrevételezéskor talált túl magas kártyaképeket külön képarányteszt védi. A HP online integráció a külön, valódi forrásból futó SQLite-os API-t használja, már nem átugrott teszt. Fizikai készülékes/screen reader QA és új Web Vitals-mérés nincs késznek jelölve.

A `.d.ts` fájl szerződésdeklaráció, nem lefuttatott TypeScript-fordítás. A jelenlegi build ES-modulokat szolgál ki; új tsc/Vite/React csomag nem lett telepítve. Az importált csomagok végleges új körfolytatása, az új kvíz/páros körképernyők, a szerver TV-szerep és explicit szobalezárás a következő kapuk. Az aktuális #127 tartalmi ágat nem olvasztottuk be csendben.

## Auditpontosítás

A 3. fázisban hibásnak jelzett 20 SVG közvetlen XML-ellenőrzése sikeres volt. A hiba a megjelenített kimenet escape-jeinek értelmezésében volt, nem a fájlokban. Ez az auditmegállapítás visszavonva; az eredeti SVG-k változatlanok. A páros játékokhoz ettől függetlenül ténylegesen létrejött 14 különálló vektorborító.

## Következő szükséges lépés

A jogosult GitHub-felhasználónak létre kell hoznia az üres, nyilvános `jtdevzero/tarsasest` repót, és hozzáférést kell adnia a használt integrációnak. Ezután a helyben commitolt, csomagként is átadott forrás normál pushsal feltölthető. Nincs szükség a régi repó vagy éles adat törlésére.
