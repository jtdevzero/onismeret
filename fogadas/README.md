# Hidegfej – fegyelmezett fogadási segéd

Önálló, offline is működő webapp a `fogadas/` könyvtárban. Nem tippet ad, hanem
fegyelmet: kiszámolja, van-e érték egy oddsban, mekkora tét fér bele a saját
szabályaidba, naplóz, visszamér, és megállít, ha kell.

## Funkciók

- **Kalkulátor:** implikált esély, várható érték (EV), Kelly, ajánlott tét (alapból negyed Kelly, max. a bankroll 2%-a), legalacsonyabb elfogadható odds, döntés (FOGADÁS / KIHAGYÁS). Árrés és fair odds 2–3 kimenetelre, kötés (halmozódó árréssel), fedezés és cash-out fair értéke.
- **Esélybecslő modellek:** foci Poisson a várható gólokból (1X2, gólvonal, mindkét csapat szerez gólt), kosár normál közelítés (győzelem, hendikep, összpontszám), tenisz Elo. Az eredmény egy gombbal átvehető a kalkulátorba; kiindulópont, nem végeredmény.
- **Új tipp:** foci, tenisz, kosárlabda sportágspecifikus piacokkal. A „Miért tévedne a piac?” mező kötelező. Rögzíthető fogadásként, kihagyásként vagy várólistára (a célodds a becslésből és az EV-küszöbből számolódik). A tételek utólag szerkeszthetők; azonos típusnál az eredmény és a záró odds megmarad.
- **Fegyelmi ellenőrzés:** a tipp űrlap mutatja a napi keret maradékát; tétplafon, napi keret (6%), veszteségkergetés-jelzés, három vesztes egymás után, késő éjjeli fogadás, túl sok fogadás egy napon. Szabályellenes fogadás csak tudatos felülbírálással rögzíthető, és ez látszik a statisztikában. Ha a bankroll a kiinduló érték 70%-a alá esik, vagy szünetet kértél (24 óra / 7 nap / 30 nap, nem vonható vissza), fogadás nem rögzíthető.
- **Napló:** függő, lezárt, kihagyott és várólistás tételek; eredmény (félig nyert/vesztett is) és záró odds. Kihagyásnál beírható, mi lett volna. Sáv figyelmeztet, ha egy függő fogadás meccse már lement.
- **Statisztika:** bankroll, profit, ROI, találati arány, CLV, EV szerinti várható profit, legnagyobb visszaesés, széria, a kihagyások utólagos mérlege 1 egységgel; bontás hónap, sportág, piac és odds-sáv szerint; kalibráció; bankrollgörbe; kis minta figyelmeztetés 50 fogadás alatt.
- **AI:** profi prompt a saját küszöbeiddel: meccselemzés, napi szűrés (a napi kínálatból 3–5 meccs), napló-áttekintés, rendszerprompt Claude-projekthez. Az AI válaszának „Naplósor” sora visszailleszthető, és előtölti az Új tipp űrlapot (adatként kezelve, ellenőrzött, hosszra vágott mezőkkel). Az app nem küld adatot sehova, a promptot te másolod át.
- **Beállítások:** küszöbök, új időszak, JSON-mentés és -visszatöltés, CSV-kivitel, felelős játék.

## Adatvédelem és biztonság

- Minden adat a böngésző `localStorage`-ában, `hidegfej.v1` kulcs alatt. Nincs szerver, fiók, analitika vagy külső kérés.
- Szigorú CSP (`script-src 'self'`, `connect-src 'self'`), minden megjelenített szöveg `esc()`-en megy át.
- Az importált fájl minden mezőjét típus- és hosszellenőrzés tisztítja (`HF.cleanState`). A CSV-kivitel védett a táblázatkezelős képletinjekció ellen.

## Felépítés

- `core.js` – tiszta számítási mag (`window.HF`, Node-ban `module.exports`): oddsmatek, tét, döntés, fegyelmi ellenőrzés, statisztika, import, CSV, prompt.
- `app.js` – felület, hash-alapú nézetek (`#kalk`, `#tipp`, `#naplo`, `#stat`, `#ai`, `#beall`).
- `sw.js` – `/fogadas/` hatókörű service worker, `hidegfej-` gyorsítótár. Fájl módosításakor emeld a `?v=` számot az `index.html`-ben és az `sw.js`-ben is (a teszt ellenőrzi).

Nincs generált kód, a fájlok közvetlenül szerkeszthetők. Helyben: `python3 -m http.server 8000` a repó gyökeréből, majd `http://localhost:8000/fogadas/`.

## Teszt

`npm run test:fogadas` (a mag egységtesztjei és a Playwright végpontteszt 320 és 900 px szélességen).
