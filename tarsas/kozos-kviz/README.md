# Társasest közös kvíz — éles szobaszerver

A webes felület a GitHub Pages-en marad. A szobák, válaszok és pontszámok
Cloudflare Worker + D1 alatt futnak, nem böngészős `localStorage`-ban.

A működő, nyilvánosan megnyitott backend a meglévő Sites-projekt: `https://tarsasest-kozos-kviz.turcsi.chatgpt.site`. A fő felület `quiz-api-origin` beállítása ezt használja. Saját Cloudflare-fiók nem szükséges; az alábbi sajátfiókos telepítés alternatíva. Részletek: [kezelt backend](managed/README.md).

## Alternatív üzembe helyezés saját Cloudflare-fiókkal

1. A GitHub repó Actions titkai között legyen `CLOUDFLARE_API_TOKEN`
   (Workers és D1 hozzáféréssel) és `CLOUDFLARE_ACCOUNT_ID`.
   A folyamat ezeket nem írja a repóba, és értéküket nem jeleníti meg.
2. Actions → **Társasest élő szobaszerver telepítése** → Run workflow.
   Ez megkeresi vagy létrehozza a `tarsasest-quiz-rooms` D1 adatbázist,
   idempotens sémával inicializálja, teszteli, majd telepíti a Workert.
3. A telepítési napló által visszaadott `https://…workers.dev` URL-en
   ellenőrizd: `/api/health` → `{ "status":"ok", "storage":"ready" }`.
4. A `tarsas/kozos-kviz/index.html` `head` részébe add hozzá ezt a sort
   a **ténylegesen telepített** Worker URL-jével:

   `<meta name="quiz-api-origin" content="https://YOUR-WORKER.workers.dev">`

5. A commit GitHub Pages publikálása után két külön telefonról ellenőrizd
   a szobalétrehozást és a csatlakozást.

Az API címe nyilvános konfiguráció; **ne kerüljön** a HTML-be Cloudflare
API-token vagy más titok. A kvízfelület szándékosan letiltja a szobaindítást
GitHub Pages-en, amíg az API cím nincs beállítva.

## Nem elhagyható ellenőrzések

- A szerveroldali `host_token` csak a házigazdának ad körvezérlést.
- A válaszok egyediségét az adatbázis kulcsa biztosítja.
- A szerver számolja a pontokat, nem a kliens.
- A helyes válasz csak a felfedett körben kerül a válaszba.
- A CORS a Társasest GitHub Pages eredetére korlátozott.
- Az eltárolt sessionnel frissítés után visszacsatlakozhat a játékos.
- A 24 óránál régebbi szobák lejárnak; a kliens a lejárt sessionből visszatér a belépőképernyőre.
- A lejárt kérdésnél a válaszgombok azonnal letiltódnak, a szerver is elutasítja az elkésett választ.
- A holtversenyek azonos helyezést és közös győzelmi visszajelzést kapnak.
- A jelenlegi állapotfrissítés lekérdezéses (1,8 másodperc), nem WebSocket.

## Korlátok

A 100 forduló **100 kérdésből kombinált 8-kérdéses összeállítás**, nem
100 független kérdésbank. A szolgáltatás nyilvános használata előtt
szükséges a végponti terheléskorlátozás és az adatbázisbeli takarítási szabály,
az adatbázis tényleges telepítésének ellenőrzése és valós telefonos QA.
Az időkorlát jelenleg az elérhetőséget szabályozza; a lejárt szobák fizikai
adatbázis-takarítása külön, későbbi feladat.

## Meglévő Sites-szobaszerver

A külön kvíz 5000 rekordos bankjához, a régi 368 összeállítás megőrzéséhez és a saját Cloudflare-fiók nélküli telepítéshez lásd a [kezelt backend kiadási leírását](managed/README.md). A fenti 100-kérdéses korlát az eredeti Worker alapcsomagját írja le; az új bankos szobák a teljes normalizált bankot használják. A nyilvános Pages-integráció készültségét külön kell igazolni.

## V72 pontozás

Az új kvízekben 15 vagy 30 másodperc választható (alapértelmezés: 30). Helyes válaszért `round(1000 × (1 − eltelt_ms / teljes_ms))` pont jár; hibás vagy lejárt válaszért 0. A többtelefonos szerver saját beérkezési idejéből számol. Félidőben 500 pont jár mindkét módban. Az új helyi játékok ugyanazt a képletet használják; a korábbi mentések és régi klienssel indított szobák korábbi szabályukat őrzik. A szavazás továbbra is időkorlát és pont nélkül fut.
