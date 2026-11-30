# A meglévő kvíz Sites-backendjének kiadása

A fő forrás az `onismeret` repó `tarsas/kozos-kviz/` könyvtára. Ugyanaz a Worker futtatható saját Cloudflare-fiókban vagy a már meglévő Sites-projekt DB-kötésével. Az utóbbihoz nem kell saját Cloudflare-fiók, de a Sites maga is szerveroldali futtatást és D1-tárolást ad. A telefonok 1,8 másodperces REST-lekérdezéssel szinkronizálnak; ez nem WebSocket/P2P.

## Megőrzött adatok és jogosultságok

- Meglévő Site: `appgprj_6b0c142de9588191abe81a532f5c2af1`; DB-kötés: `DB`.
- A v7 forrása: `4cfb9604e720a66e274012ef2cdcb2ade9b6f995`.
- A régi 5000 rekord sorrendje megegyezett a fő repó forrásbankjával; a normalizálás az indexet/helyesválasz-indexet megőrzi. A régi numerikus szobasorrendek tovább olvashatók, a 368 régi összeállítás a `legacy-packs.json` fájlban marad.
- Az új szobák verziózott, stabil kérdés-ID-ket tárolnak. A szerver sorsol és pontoz; a kliens nem küldhet helyes megoldást/pontszámot.
- Nincs adattörlés vagy régi migráció átírása. A `0002_api_limits.sql` új, önálló kérésszámláló táblát hoz létre. A 24 órás szobalejárat megmarad; lejárt szobák fizikai törlése külön feladat.
- Játékos- és házigazdatoken kizárólag a helyes szerepkör műveleteit engedi. Minden játékos külön megerősíti a 18+ szobába lépést.
- 2026-11-30: a felhasználó külön jóváhagyta a nyilvános megnyitást és a Pages-bekötést. A meglévő Site közönsége `public`; a szobaműveletekhez továbbra is külön játékos- és házigazdatoken szükséges.

## Ellenőrizhető kiadás

1. Ellenőrizd a Site aktuális közönségét és a forrás/migrációk változásait. Soha ne hozz létre második Site-ot a meglévő helyett.
2. A fő repóban: `npm run build`, `npm run test:tarsas`, `node --test tarsas/kozos-kviz/*.test.mjs`, `node tarsas/kozos-kviz/managed-browser.mjs`. Node 22.13+ és a meglévő Playwright szükséges.
3. Commitold a fő forrást, majd `node tarsas/kozos-kviz/managed/stage.mjs /abszolut/meglevo-sites-checkout`. A script ellenőrzi a projektazonosítót és DB-kötést, rögzíti a fő forrás commitját, megőrzi a korábbi migrációkat.
4. A Sites-checkoutban: `npm run build`, `npm test`, `node --check dist/server/index.js`. Nincs új buildfüggőség. A helyi, függőségmentes bundler a Worker és a statikus állományok zárt halmazát csomagolja.
5. Commit és push a meglévő Sites-forrásba. Az ideiglenes forrástoken kizárólag memóriában, rejtett stdin-en kerüljön a push-segédhez; sem fájlba, sem argumentumba, sem naplóba ne kerüljön.
6. A pusholt commitból épített csomaghoz futtasd a fő repóban: `node tarsas/kozos-kviz/managed/package.mjs /abszolut/sites-checkout /tmp/quiz-release.tar`. Az archívum gyökerében `.openai/hosting.json`, `dist/server/index.js` és `drizzle/` szerepel; a `server/index.js` gyökérre lapított útvonalat a szolgáltatás nem fogadja el. A `save_site_version` pontosan a pusholt SHA-t és a buildarchívumot kapja.
7. Friss `get_site` alapján válassz telepítési műveletet: a jelenlegi nyilvános Site-hoz `deploy_site_version`, tulajdonosi privát Site-hoz `deploy_private_site_version`. A telepítéshez önmagában ne változtass közönséget. Csak sikeres státusz után állíts publikálást.
8. Éles ellenőrzés: `/api/health`, `/api/catalog`, host+vendég, válasz/felfedés/következő/ranglista, jogosulatlan műveletek. A privát szolgáltatási hozzáférés titka kizárólag a pontos Site originnek küldhető, átirányítás követése nélkül; nem kerülhet a böngészőbe vagy a Pages HTML-be.
9. A nyilvános Pages `quiz-api-origin` konfigurációját csak barátok számára ténylegesen elérhető és tesztelt API-ra állítsd. Titkos platform-hozzáféréssel ne kerüld meg a látogatók hozzáférési korlátját.

## Tartalom és mérések

5000 forrásrekord: 4186 tudáskvíz-rekord, tisztítás után 4106 külön kérdésszöveg; 814 külön kezelt szavazókártya. További 8 illusztrált személyportré. A 368 régi összeállítás nem 368 független kérdésbank. Minden új forduló nyolc külön kérdést sorsol a választott kategóriából/nehézségből; a 18+ szavazás időkorlát és pontverseny nélkül fut.

A helyi tesztmátrix 2/5/8 külön tokennel, mindkét online módban vizsgálja a nyolckörös játékot. A Chromium-ellenőrzés emuláció; fizikai iPhone/Safari és valódi telefonos hálózati QA még külön szükséges. A tesztfutás időtartama nem LCP/INP-mérés.

## V72 pontozás

Az új kvízekben 15 vagy 30 másodperc választható (alapértelmezés: 30). Helyes válaszért `round(1000 × (1 − eltelt_ms / teljes_ms))` pont jár; hibás vagy lejárt válaszért 0. A többtelefonos szerver saját beérkezési idejéből számol. Félidőben 500 pont jár mindkét módban. Az új helyi játékok ugyanazt a képletet használják; a korábbi mentések és régi klienssel indított szobák korábbi szabályukat őrzik. A szavazás továbbra is időkorlát és pont nélkül fut.
