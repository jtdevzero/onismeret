# Hidegfej – fegyelmezett fogadási segéd

Önálló, offline is működő webapp a `fogadas/` könyvtárban. Nem tippet ad, hanem
fegyelmet: kiszámolja, van-e érték egy oddsban, mekkora tét fér bele a saját
szabályaidba, naplóz, visszamér, és megállít, ha kell.

## Funkciók

- **Kalkulátor:** implikált esély, várható érték (EV), Kelly, ajánlott tét (alapból negyed Kelly, max. a bankroll 2%-a), legalacsonyabb elfogadható odds, döntés (FOGADÁS / KIHAGYÁS). Árrés és fair odds 2–3 kimenetelre, kötés (halmozódó árréssel), fedezés és cash-out fair értéke.
- **Esélybecslő modellek:** foci Poisson a várható gólokból (1X2, gólvonal, mindkét csapat szerez gólt), kosár normál közelítés (győzelem, hendikep, összpontszám), tenisz Elo. Az eredmény egy gombbal átvehető a kalkulátorba; kiindulópont, nem végeredmény.
- **Új tipp:** foci, tenisz, kosárlabda sportágspecifikus piacokkal. A „Miért tévedne a piac?” mező kötelező. Rögzíthető fogadásként, kihagyásként vagy várólistára (a célodds a becslésből és az EV-küszöbből számolódik). A tételek utólag szerkeszthetők; azonos típusnál az eredmény és a záró odds megmarad.
- **Fegyelmi ellenőrzés:** a tipp űrlap mutatja a napi keret maradékát; tétplafon, napi keret (6%), veszteségkergetés-jelzés, három vesztes egymás után, késő éjjeli fogadás, túl sok fogadás egy napon. Szabályellenes fogadás csak tudatos felülbírálással rögzíthető, és ez látszik a statisztikában. Ha a bankroll a kiinduló érték 70%-a alá esik, vagy szünetet kértél (24 óra / 7 nap / 30 nap, nem vonható vissza), fogadás nem rögzíthető.
- **Pénzmozgások:** befizetés és kifizetés rögzítése a naplóban; a bankrollt módosítja, a ROI-t és a statisztikát nem. A 70%-os megállási szabály a kezdő összeg és a nettó befizetés összegéhez mér, hogy egy befizetés ne fedje el a veszteséget. Havi befizetési limit: fölötte csak tudatos megerősítéssel rögzíthető, és meg is jelöli.
- **Automatikus hűtési idő (bekapcsolható):** ha egy napon 3 fogadás vesztes, 12 óra vissza nem vonható szünet indul.
- **Napló:** keresés (csapat, bajnokság, iroda, megjegyzés) és sportági szűrő, tétel duplikálása; függő, lezárt, kihagyott, várólistás tételek és pénzmozgások; eredmény (félig nyert/vesztett is) és záró odds. Kihagyásnál beírható, mi lett volna. Sáv figyelmeztet, ha egy függő fogadás meccse már lement.
- **Statisztika:** bankroll, profit, ROI, találati arány, CLV, EV szerinti várható profit, legnagyobb visszaesés, széria, a kihagyások utólagos mérlege 1 egységgel; bontás hónap, sportág, piac és odds-sáv szerint; kalibráció; bankrollgörbe; kis minta figyelmeztetés 50 fogadás alatt.
- **AI:** profi prompt a saját küszöbeiddel: meccselemzés, napi szűrés (a napi kínálatból 3–5 meccs), napló-áttekintés, rendszerprompt Claude-projekthez. Az AI válaszának „Naplósor” sora visszailleszthető, és előtölti az Új tipp űrlapot (adatként kezelve, ellenőrzött, hosszra vágott mezőkkel). Az app nem küld adatot sehova, a promptot te másolod át.
- **Beállítások:** küszöbök, új időszak, JSON-mentés és -visszatöltés, CSV-kivitel, felelős játék.

- **Főoldal:** bankroll, a mai keret maradéka, függő és várólistás tételek, ROI, fegyelmi pontszám (szabálykövetés, záró odds rögzítése, kihagyási arány; nem a nyereséget méri), legutóbbi tételek. Lebegő „+” gomb minden nézetben az Új tipphez.
- **Heti áttekintés:** az utolsó 7 nap eredménye, CLV, felülbírálások, veszteségkergetés-gyanú, napi keret túllépése, automatikus tanulságok és heti AI-prompt (főoldali kártya, `#het` nézet).
- **Szinkron több eszköz között (nem kötelező):** végpontok közötti titkosítással; a jelmondatból PBKDF2 (310 000 kör) + AES-GCM 256 kulcs készül a böngészőben, a szerver csak titkos szöveget lát. Tételenként a később módosított nyer, a törlések nem támadnak fel, a szünet a hosszabb marad.
- **Értesítések (nem kötelező):** web push a saját szerverről: a meccs után az eredményre és a záró oddsra, a szünet végén, és ha egy várólistás meccs a kezdés előtt 2 órával eléri a célt. Az app csak az időpontot és a típust küldi, a szöveg fix sablon, meccsnév és tét nélkül.
- **Mozgás:** felpörgő számok, animált fegyelmi gyűrű, csúszó menüjelző, nézetváltó és belépő animációk, kirajzolódó grafikonok, húzással lezárás a naplóban (jobbra Nyert, balra Vesztett), rezgő visszajelzés. Csökkentett mozgás beállításnál minden animáció kikapcsol.
- **Megjelenés:** világos és sötét téma (alapból a rendszer szerint), döntéskártya, egy érintéses Nyert/Vesztett a naplóban, CLV-trend és kalibrációs grafikon.
- **Saját szerver (nem kötelező):** a saját Cloudflare Worker a szinkront és az értesítéseket OddsPapi-kulcs nélkül is adja; a kulccsal (`worker/`) az OddsPapi v4 API-ból hozza az oddsokat. Az Új tipp űrlapon meccs választható, egy árra koppintva kitöltődik az űrlap (több irodánál a legjobb ár kiemelve). A záró odds a kezdés után automatikusan betölthető, egyesével vagy egyszerre. A várólistán egy gombbal ellenőrizhető, elérte-e az odds a célt.

## Telefonra telepítés

Az app PWA: a böngészőből a kezdőképernyőre tehető, saját ikonnal, teljes képernyőn és offline is fut.
- **Android (Chrome):** nyisd meg a címet → menü (⋮) → „Alkalmazás telepítése” vagy „Hozzáadás a kezdőképernyőhöz”.
- **iPhone (Safari):** nyisd meg a címet → Megosztás → „Főképernyőhöz adás”.

Az adatok a telefon böngészőtárában vannak: időnként ments JSON-t a Beállításokban, és telefoncsere előtt mindenképp.

## Odds-szerver telepítése

1. (Csak az oddsokhoz.) Ingyenes fiók: oddspapi.io → Account, onnan az API-kulcs (havi 250 kérés; az ártörténet nem fogy a keretből).
2. A GitHub repó Settings → Secrets and variables → Actions oldalán: `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID` (ugyanaz, mint a Parliamónál), `HIDEGFEJ_APP_PASSWORD` (belépőkód, legalább 12 karakter), és ha oddsot is szeretnél: `ODDSPAPI_KEY`.
3. Actions → „Hidegfej odds-szerver telepítése” → Run workflow. A szerver címe: `https://hidegfej-odds.<fiókod>.workers.dev`.
4. A Hidegfej Beállításainál add meg a címet és a belépőkódot, majd válaszd ki az irodákat (a lista a kulcsod csomagjából jön). Ugyanott kapcsolható be a szinkron (jelmondattal, minden eszközön ugyanazzal) és az értesítések (iPhone-on csak a kezdőképernyőre tett appból).

A szerver csak a `https://jtdevzero.github.io` eredetről fogad kérést (`ALLOWED_ORIGINS`), belépőkódot kér, a hibás próbálkozásokat IP-címenként korlátozza, és gyorsítótáraz (sportlista és piackatalógus hetekig, meccslista 30 percig, odds 90 másodpercig), hogy a havi keret kitartson. Az API-kulcs nem jut el a böngészőig. Az app CSP-je ehhez a `https://*.workers.dev` címeket engedi pluszban (a Parliamóval azonos módon). Az iroda oldalát az app nem olvassa és nem lép be sehova: az oddsot egy hivatalos adatszolgáltató adja, a fogadást te adod le.

## Adatvédelem és biztonság

- Minden adat a böngésző `localStorage`-ában, `hidegfej.v1` kulcs alatt. Az odds-szerver belépőkódja külön (`hidegfej.oddskey`), a mentésfájlba nem kerül. Analitika nincs; külső kérés csak a saját odds-szerveredhez megy, ha beállítod.
- Szigorú CSP (`script-src 'self'`, `connect-src 'self' https://*.workers.dev`), minden megjelenített szöveg `esc()`-en megy át.
- Az importált fájl minden mezőjét típus- és hosszellenőrzés tisztítja (`HF.cleanState`). A CSV-kivitel védett a táblázatkezelős képletinjekció ellen.

## Felépítés

- `core.js` – tiszta számítási mag (`window.HF`, Node-ban `module.exports`): oddsmatek, tét, döntés, fegyelmi ellenőrzés, statisztika, import, CSV, prompt.
- `app.js` – felület, hash-alapú nézetek (`#home`, `#kalk`, `#tipp`, `#naplo`, `#stat`, `#ai`, `#beall`).
- `fx.js` – mozgás és visszajelzés; `odds.js` – az odds-szerver kliense; `sync.js` – titkosított szinkron és értesítések (mind az `app.js` előtt töltődik be).
- `worker/` – a Cloudflare Worker (`npm test` a könyvtárban), telepítés: `.github/workflows/hidegfej-odds.yml`.
- `sw.js` – `/fogadas/` hatókörű service worker, `hidegfej-` gyorsítótár. Fájl módosításakor emeld a `?v=` számot az `index.html`-ben és az `sw.js`-ben is (a teszt ellenőrzi).

Nincs generált kód, a fájlok közvetlenül szerkeszthetők. Helyben: `python3 -m http.server 8000` a repó gyökeréből, majd `http://localhost:8000/fogadas/`.

## Teszt

`npm run test:fogadas` (a mag egységtesztjei és a Playwright végpontteszt 320 és 900 px szélességen, széles betűvel és utánzott odds-szerverrel is), valamint `cd fogadas/worker && npm test`.
