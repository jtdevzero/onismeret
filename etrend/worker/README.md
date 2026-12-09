# Étrend szerver

A GitHub Pages továbbra is kiszolgálja az Étrend felületét és a helyi adatokat. Ez a különálló Cloudflare Worker az AI-séf, a Food Scanner, az étlapfotó, a receptáttekintés, a heti AI-javaslatok, a receptimport és a háztartási felhőmentés végpontjait adja. Az alkalmazás alapértelmezett konfigurációjában a Worker címe üres, így az Étrend sem receptlinket, sem képet, sem háztartási adatot nem küld ki.

## Ellenőrzés és éles bekötés

A repó gyökeréből futtatható a `node --test etrend/tests/cloud.test.mjs`, illetve a teljes `node etrend/tests/browser.cjs`. A tesztek a Worker végpontjait, a titkosított készülékközi adatcserét és a böngészőből mentett importált receptet ellenőrzik. A külső AI-szolgáltató válaszát a tesztben rögzített válaszok helyettesítik.

Későbbi bekötéskor a Cloudflare-fiókban hozd létre az Étrend Workert a `wrangler.toml` alapján. A `HOUSEHOLDS` Durable Object a titkosított mentések tárolója, a `LIMITER` korlátozza az egy IP-ről indított kéréseket. A telepített Worker HTTPS eredetét a `data/backend.json` `origin` mezőjében add meg, útvonal és záró perjel nélkül, majd generáld újra az oldalt a `python3 etrend/build.py` paranccsal. A CSP ilyenkor csak ezt az eredetet adja hozzá a kapcsolatengedélyekhez. Ha a frontend más eredeten fut, az `ALLOWED_ORIGINS` értékét is módosítani kell.

A Cloudflare titkai között két külön érték van.

- `APP_ACCESS_KEY` egy hosszú, véletlen belépőkód az AI és a receptimport használóinak. Az alkalmazás a megadott kódot csak az adott kéréshez használja.
- `OPENAI_API_KEY` az OpenAI szolgáltatókulcsa. Ez kizárólag a Workerben szerepel. A `MODEL` változóhoz képbevitelre és strukturált JSON-válaszra képes modell szükséges. A szolgáltató számlázása és kvótája a bekötő fiókhoz tartozik.

Az `IMPORT_HOSTS` a támogatott külső webhelyeket sorolja fel. A receptoldalnak publikus `schema.org/Recipe` JSON-LD leírást kell biztosítania. A Worker az átirányítások minden állomását ugyanazzal a listával ellenőrzi. Az importálóban a forrás hozzávalói szövegesek, a mentés előtt az egy adaghoz tartozó mennyiségeket és a katalógus megfelelő alapanyagait a felhasználó erősíti meg.

A háztartási kódot a böngésző hozza létre. A mentés AES-GCM titkosítást kap még a készüléken, a Workerhez elkülönített hozzáférési azonosító és titkosított adat jut el. A verzióellenőrzés megakadályozza, hogy két készülék észrevétlenül felülírja egymás módosítását. A napló, a személyes egészségi beállítások, a képek és a szolgáltatói kulcs kívül maradnak a megosztott mentésen. A háztartási kód birtokosai a közös mentéshez hozzáférnek, ezért a kódot a résztvevők között oszd meg.


## Intelligence kérések

- A `/v1/menu` étlapfotó olvasható fogásneveit és a bizonytalanságot adja vissza. A böngésző mérethatáron belüli JPEG-et küld.
- A `/v1/quality` kizárólag a kiválasztott receptből készít opcionális visszajelzést.
- A `/v1/report` számértékeket kap a heti tervről és a kosárról. Helyben a jelentés szerver nélkül is működik.

A szerver a konfigurált képértésre képes modellel, szigorú JSON-sémával küldi a kéréseket. Az OpenAI végpont referencia és a képbemenet formátuma a hivatalos dokumentációban ellenőrizhető. [Chat Completions](https://platform.openai.com/docs/api-reference/chat/create) · [Képbemenet](https://platform.openai.com/docs/guides/images-vision)


## Privát csoportok

A Social csoportok ugyanazt a `HOUSEHOLDS` kötést használják elkülönített `group:` névtérrel. Új csoportot szerver-hozzáféréssel lehet nyitni, a tagok egyszer használatos, hét napig érvényes meghívóval csatlakoznak. A tulajdonos visszavonhatja a meghívót és a tagságot. A tagsági tokennek csak a SHA-256 lenyomata kerül a Durable Object tárolójába.

A csoportnak kifejezetten megadott bevásárlólistát, szavazásokat, szakácskönyveket, kihívásokat és eseményeket a Worker dolgozza fel, TLS kapcsolaton. A meglévő kézi háztartási mentés külön névtérben marad, és továbbra is a böngésző titkosítja. A csoportművelet ID-ja a hálózati próbálkozások megismétlését, a revízió a konfliktusok felismerését teszi lehetővé. Az előtérben nyitott Social nézet 20 másodpercenként frissül. A helyi várólista újracsatlakozáskor folytatódik.

A csoportszolgáltatás a telepített Worker és a `data/backend.json` konfigurálása után érhető el. A tesztcsomag két külön böngészőprofillal, szimulált Durable Object tárolóval ellenőrzi a végpontokat.


A `/v1/fridge` külön, képalapú felismerést végez. A válasz javaslat: a kamra csak a felületen jóváhagyott tételekkel bővül. A `/v1/barcode` ellenőrzi a GTIN ellenőrzőszámát, majd a nyilvános forrásból olvassa a termék nevét, márkáját és kiszerelését. [Open Food Facts API](https://openfoodfacts.github.io/openfoodfacts-server/api/ref-v2/)


## Professional mentés

A Professional kézi mentés ugyanazon a verziózott tárolóvégponton működik, saját HKDF névtérrel és külön kóddal. Az árnapló, a mentett étlapok és a technológiai lépések állapotai kerülhetnek bele. Visszatöltéskor a böngésző ellenőrzi a formátumot, majd felhasználói megerősítésre egyetlen helyi mentésben cseréli az adatokat.
