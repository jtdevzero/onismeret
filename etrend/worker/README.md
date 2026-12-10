# Étrend szerver

A GitHub Pages továbbra is kiszolgálja az Étrend felületét és a helyi adatokat. Ez a különálló Cloudflare Worker az AI-séf, a Food Scanner, a receptimport és a háztartási felhőmentés végpontjait adja. Az alkalmazás alapértelmezett konfigurációjában a Worker címe üres, így az Étrend sem receptlinket, sem képet, sem háztartási adatot nem küld ki.

## Ellenőrzés és éles bekötés

A repó gyökeréből futtatható a `node --test etrend/tests/cloud.test.mjs`, illetve a teljes `node etrend/tests/browser.cjs`. A tesztek a Worker végpontjait, a titkosított készülékközi adatcserét és a böngészőből mentett importált receptet ellenőrzik. A külső AI-szolgáltató válaszát a tesztben rögzített válaszok helyettesítik.

Későbbi bekötéskor a Cloudflare-fiókban hozd létre az Étrend Workert a `wrangler.toml` alapján. A `HOUSEHOLDS` Durable Object a titkosított mentések tárolója, a `LIMITER` korlátozza az egy IP-ről indított kéréseket. A telepített Worker HTTPS eredetét a `data/backend.json` `origin` mezőjében add meg, útvonal és záró perjel nélkül, majd generáld újra az oldalt a `python3 etrend/build.py` paranccsal. A CSP ilyenkor csak ezt az eredetet adja hozzá a kapcsolatengedélyekhez. Ha a frontend más eredeten fut, az `ALLOWED_ORIGINS` értékét is módosítani kell.

A Cloudflare titkai között két külön érték van.

- `APP_ACCESS_KEY` egy hosszú, véletlen belépőkód az AI és a receptimport használóinak. Az alkalmazás a megadott kódot csak az adott kéréshez használja.
- `OPENAI_API_KEY` az OpenAI szolgáltatókulcsa. Ez kizárólag a Workerben szerepel. A `MODEL` változóhoz képbevitelre és strukturált JSON-válaszra képes modell szükséges. A szolgáltató számlázása és kvótája a bekötő fiókhoz tartozik.

Az `IMPORT_HOSTS` a támogatott külső webhelyeket sorolja fel. A receptoldalnak publikus `schema.org/Recipe` JSON-LD leírást kell biztosítania. A Worker az átirányítások minden állomását ugyanazzal a listával ellenőrzi. Az importálóban a forrás hozzávalói szövegesek, a mentés előtt az egy adaghoz tartozó mennyiségeket és a katalógus megfelelő alapanyagait a felhasználó erősíti meg.

A háztartási kódot a böngésző hozza létre. A mentés AES-GCM titkosítást kap még a készüléken, a Workerhez elkülönített hozzáférési azonosító és titkosított adat jut el. A verzióellenőrzés megakadályozza, hogy két készülék észrevétlenül felülírja egymás módosítását. A napló, a személyes egészségi beállítások, a képek és a szolgáltatói kulcs kívül maradnak a megosztott mentésen. A háztartási kód birtokosai a közös mentéshez hozzáférnek, ezért a kódot a résztvevők között oszd meg.

## AI napi költséghatár

Az AI-végpontok (`/v1/chef`, `/v1/scan`) csak akkor működnek, ha a `QUOTA` Durable Object be van kötve (`wrangler.toml`, `v2` migráció). A napi számláló IP-nként (`AI_IP_DAILY_LIMIT`, alapértelmezés 20) és globálisan (`AI_DAILY_LIMIT`, alapértelmezés 200) korlátoz; a határ elérésekor a Worker 429-et ad, a `QUOTA` hiánya esetén 503-at (nincs kontrollálatlan költés). A kliens az AI-küldés előtt kifejezett beleegyezést kér.
