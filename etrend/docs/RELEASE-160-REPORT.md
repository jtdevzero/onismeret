# SPARHELT · kiadási jelentés

A 160 pontos program részleges átadása 2026. december 9-én. A fejlesztés az `etrend-optimization-20261209` ágon, a [#167-es pull requestben](https://github.com/jtdevzero/onismeret/pull/167) található. A jelentés a kiadási ellenőrzésre összeállított `ed12a128ccc60d21cc1471be5aa1a7596a97ffe3` funkciócommitot írja le.

Az audit kiinduló ágcsúcsa `6a3204aa0e4e6080f0d43699d8123b5d1abb4a1e`, az összehasonlított `main` `ac32520543494d5bd1bdf18dfc5aee55a4aa56cc`. Az eltérést csak az `etrend/` alatt ellenőriztem. A jelentést rögzítő külön commit a PR commitlistáján jelenik meg.

## Kiadási állapot

- A Python build és a helyi Chromium végigjárás sikeres. A Node tesztcsomag **51 sikeres tesztet** adott.
- GitHub Actions. Az `e47d07e` revízióhoz tartozó [Ellenőrzés](https://github.com/jtdevzero/onismeret/actions/runs/48399745470) generáltfájl- és Étrend-lépése zöld. A későbbi `8704b57` revízió [Ellenőrzés](https://github.com/jtdevzero/onismeret/actions/runs/48403828038) munkafolyamatának újabb eredménye követhető. A legutóbbi nyomtatási javítás teljes helyi regressziója sikeres.
- Az éles GitHub Pages oldal és a backend konfigurációs fájl **HTTP 200** választ adott. Az élő oldal a korábban publikált buildet szolgálja ki. A nyilvános konfigurációban a Worker originje üres. [GitHub Pages](https://jtdevzero.github.io/onismeret/etrend/)
- Merge commit SHA: nincs. A #167 nyitva maradt. Az éles többeszközös Cloudflare és OpenAI ellenőrzés nem végezhető el a jelenlegi hozzáféréssel, és a 160 pontos program tartalmi és funkcionális tételei is nyitottak.

## Igazolt fejlesztések

- Determinisztikus PWA build, új service worker cache, hálózat nélküli recept és kép, valamint hálózati visszatérés.
- Mediterranean Atelier és Midnight Bistro, a nyolc alkalmazásterületet összefogó navigáció, mobil- és tabletelrendezés, PWA ikonok és konyhai kijelzőmód.
- Helyi heti Intelligence jelentés, mért készletből számolt hiány, szezonális kosárcsere, elkülönített pazarlásnapló, receptvalidálás és alapanyag-adatokból számított tápérték.
- Nettósított beszállítói árak és egységárgrafikon, árnapló-műveletek, kihozatal és árazás, menthető étlapok, nyomtatható technológiai lap és konyhai feladatállapot.
- A Workerrel összekapcsolt privát csoportok, egyszeri meghívók, visszavonható tagság, szavazás, közös bevásárlólista, offline várólista, helyben mentett vendégmeghívó és külön böngészőben olvasható menükártya.
- Ízlésprofil, receptértékelés és jegyzet, főzési napló, Wrapped, tízleckés Academy, 22 országos atlasz, önálló mártások, többfogásos menüstúdiók és nyomtatható szakácskönyv.
- Ételfotó és étlapfotó, hűtőfotó és jóváhagyott kamrafelvétel, vonalkód, opcionális receptáttekintés és heti AI-javaslat. A szolgáltatói hívások a tesztekben mockoltak.

## Katalógus és képanyag

| Mutató | Darab |
|---|---:|
| Fő ételrecept-katalógus | 1002 |
| Külön mártásrecept | 6 |
| Italrecept | 200 |
| Strukturált alapanyag | 138 |
| Országkonyha | 22 |
| Képpel rendelkező ételrecept | 174 |
| Képpel rendelkező ital | 32 |
| A programban hozzárendelt AI-illusztráció | 10 |
| A programban elkészült WebP-méretek összesen | 20 |

A tíz új illusztrációból kilenc első hozzárendelés, egy a Caprese csirkemell duplikált képének cseréje. Mindegyikhez 960 px és 480 px széles változat, egyedi fájlnév, alternatív szöveg és AI-eredetjelölés tartozik. A fájlok megnyithatók. A fő képek SHA-256 és dHash ellenőrzése egyezést vagy közeli találatot nem adott a meghatározott küszöbön. Az `ital-uborkas-limonade.webp` meglévő fájlhoz nincs katalógushivatkozás. A régi képek tételes vizuális és licencellenőrzése nyitott. [Képnyilvántartás](IMAGE-MANIFEST.csv)

A fő katalógusban 219 bejegyzés lépéssora legalább egy másik recept teljes lépéssorával egyezik. Az azonosító-, név- és összetevőlista-tesztek sikeresek. Az 1000 minőségi receptet a rekordok darabszáma önmagában nem igazolja. A végső számszerű célhoz 3998 ételrecept, 800 italrecept, 862 alapanyag-rekord és 28 országkonyha hiányzik. A már meglévő adatok szerkesztői és forrásvalidációs feladata külön nyitott.

## Felhő és adatvédelem

- A meglévő Cloudflare Worker és Durable Object szolgálja ki a mockolt integrációkat. A titkosított kézi háztartási mentés és a tagságvezérelt csoportadat eltérő tárolói névtérben van. A csoportjogosultságot és az ütközést az API ellenőrzi.
- Háztartási, csoport- és AI-műveletekhez a frontend csak a szükséges mezőket küldi. A helyi étkezési napló, egészségi profil, saját ételfotók és receptjegyzetek nem kerülnek automatikus szinkronba.
- A szerveroldali API-kulcs, az engedélyezett origin, a korlátozott kérésméret és a szigorú JSON-válaszséma ellenőrzött. Az éles környezethez nincs konfigurált Worker origin és nincs elérhető Cloudflare- vagy OpenAI-telepítési hitelesítés. [A Worker bekötése](../worker/README.md)
- A CSP, a felhasználói és külső szövegek escape-je, az elkülönített csoporthozzáférés, a meghívó visszavonása, a hibás helyi mentés és a visszafelé kompatibilis adatok ellenőrzése a tesztekben szerepel.
- A Professional allergénmátrix 14 uniós kategóriát használ. Az ismeretlen mezők és a konyhai keresztszennyeződés láthatók. Tételes beszállítói címke- és allergénnyilatkozat-ellenőrzés hiányzik.

## Regressziós ellenőrzések

- `python3 etrend/build.py` és a generált fájlok reprodukciója.
- `node --test etrend/tests/*.test.mjs`, 51 sikeres teszt.
- `node etrend/tests/browser.cjs` rendszer-Chromiummal, mobil, tablet és desktop nézetben. Külön próba az offline PWA-ra, két külön csoporttagra, a mentésekre, a hangfelismerés mockolt eseményeire, a nyomtatási előnézetre és a tíz AI-illusztrációra. A technológiai lap és az olvasható allergénjelölést tartalmazó étlap egyoldalas A4-es PDF-ben is ellenőrzött.
- A képaudit reprodukálható. `python3 etrend/docs/image_audit.py`.
- Fizikai mikrofon, éles Durable Object, éles OpenAI-válasz és az új kiadás éles smoke tesztje hátravan.

## Még nyitott követelmények

A részletes állapot és az ellenőrzés minden sorban szerepel. A külső hozzáférés miatt blokkolt követelmények: `11`, `26`, `28`, `29`, `37`, `52`, `59`, `61`, `62`, `91`, `94`, `157`. A Professional titkosított mentés éles próbája, a tételes alapanyag-validáció, valamint a táblázatban jelölt tartalmi és funkcionális feladatok nyitottak.

| Állapot | Feladatok |
|---|---:|
| NOT_STARTED | 8 |
| PARTIAL | 40 |
| IMPLEMENTED | 20 |
| TESTED | 57 |
| VERIFIED | 23 |
| BLOCKED | 12 |

## Mind a 160 fejlesztési pont

| # | Követelmény | Állapot | Bizonyíték vagy hiány |
|---:|---|---|---|
| 1 | 1000 minőségi recept | PARTIAL | 1002 egyedi azonosítójú rekord, de 219 recept legalább egy másikkal teljesen azonos elkészítési lépéseket használ. Tételes minőségi QA nyitott. |
| 2 | 200 italrecept | TESTED | 200 azonosító; katalógusteszt. |
| 3 | Receptfotók | PARTIAL | 174/1002 recepthez rendelt kép. A tíz új illusztráció vizuálisan és Chromiumban ellenőrzött. |
| 4 | Alapanyagtörzs | TESTED | 138 strukturált rekord és adatteszt. |
| 5 | Receptduplikációk | TESTED | Azonosító, név és összetevőlista szerinti ellenőrzés. Tartalmi átfedés külön QA. |
| 6 | Tápértékvalidáció | PARTIAL | Számított receptmakrók és tesztelt italtartományok. A forrásadatok tételes ellenőrzése nyitott. |
| 7 | Világos és sötét téma | VERIFIED | Mediterranean Atelier és Midnight Bistro, mentett váltással és rendszerkövetéssel. |
| 8 | Mobilnavigáció | VERIFIED | Öt fő mobilgomb és nyolc megnevezett menücsoport, 360 és 390 képponton ellenőrizve. |
| 9 | Receptkártyák | IMPLEMENTED | Kép, konyha, idő, makrók és kedvenc. |
| 10 | Intelligens kereső | IMPLEMENTED | Ékezetfüggetlen keresés, elütéstűrés és szűrők. |
| 11 | AI-séf | BLOCKED | Kliens és mockolt Worker létezik. Éles backend origin és OpenAI hozzáférés hiányzik. |
| 12 | Meal Prep Studio | IMPLEMENTED | Heti adag- és alapanyag-összesítés. |
| 13 | Smart Fridge | IMPLEMENTED | Kézi mennyiség, dátum és ajánló. |
| 14 | Koktélstúdió | IMPLEMENTED | Katalógus, keresés és kóstolópárok. |
| 15 | Party kalkulátor | TESTED | Személyszám és italmennyiség tesztelve. |
| 16 | Fitness receptek | TESTED | Katalógusküszöbök és tervező tesztelve. |
| 17 | Gasztronómiai atlasz | VERIFIED | Országonkénti atlasz, receptek, menük és útlevél. A térképes kiválasztás tesztelt. |
| 18 | Költségoptimalizálás | TESTED | Heti kosár szintű csereajánlat és alkalmazás, táplálkozási és kizárási feltételekkel. |
| 19 | Helyettesítés | PARTIAL | Statikus ötletek; mennyiségi és tápérték-újraszámolás nyitott. |
| 20 | Adagkalkulátor | TESTED | Recept-, háztartás- és vendégadag. |
| 21 | Hangvezérelt főzés | TESTED | Magyar lépésváltás, felolvasás és időzítő. Böngészőesemények tesztelve, fizikai mikrofon nyitott. |
| 22 | Főzési időzítők | IMPLEMENTED | Párhuzamos helyi időzítők és lépésidőzítő. |
| 23 | Saját szakácskönyvek | IMPLEMENTED | Helyi mentés és törlés. |
| 24 | Szezonális receptek | TESTED | Közép-európai szezonalitási szabályok. |
| 25 | Étel–ital párosítás | TESTED | Katalógusitalok és megnyitható ajánlók. |
| 26 | Receptimport URL-ről | BLOCKED | Worker és kliens tesztelve mockkal; éles origin hiányzik. |
| 27 | Saját ételfotók | IMPLEMENTED | Helyi képek, eltávolítás és visszaállítás. |
| 28 | Felhőszinkron | BLOCKED | Titkosított kézi mentés mockolt tárolóval; éles origin hiányzik. |
| 29 | Közös háztartás | BLOCKED | Közös kód és megosztott mentés; éles tároló és tagsági modell nyitott. |
| 30 | Tablet és desktop | TESTED | Mindkét téma böngészős túlcsordulás-ellenőrzése 360, 768 és 1280 képponton. |
| 31 | Chef Studio | IMPLEMENTED | Lépések, alapanyaglista, időzítő és mentett állapot. |
| 32 | Sparhelt Journal | PARTIAL | Tematikus receptválogatás; önálló szerkesztett cikkek hiányoznak. |
| 33 | Restaurant at Home | TESTED | Háromfogásos házi étterem és tágabb öt- és hétfogásos menüstúdió, adag- és alapanyag-összesítéssel. |
| 34 | Food Match | IMPLEMENTED | Két játékos egy eszközön. |
| 35 | Home Bar | PARTIAL | Italalapok készlete; többi hozzávaló kezelése hiányzik. |
| 36 | Gasztroútlevél | IMPLEMENTED | Konyhák helyi megjelölése. |
| 37 | AI Food Scanner | BLOCKED | Mockolt ételfotó-becslés; éles hozzáférés hiányzik. |
| 38 | Budget Chef | IMPLEMENTED | Adagonkénti árkeret. |
| 39 | Leftover Chef | PARTIAL | Kamraegyezés; maradék mennyiség és állapot hiányzik. |
| 40 | Date Night | PARTIAL | Food Match és éttermi tervező hivatkozás. |
| 41 | BBQ Studio | PARTIAL | Grillrecept-válogatás. |
| 42 | Breakfast Studio | PARTIAL | Reggeliválogatás. |
| 43 | Street Food Studio | PARTIAL | Receptválogatás. |
| 44 | Dessert Studio | PARTIAL | Desszertválogatás. |
| 45 | Sauce Studio | VERIFIED | Hat külön elkészíthető mártás, a böngésző ellenőrzi az adagméretezést. |
| 46 | Coffee Studio | PARTIAL | Kávés italkártyák. |
| 47 | Kitchen Academy | VERIFIED | Tíz gyakorlati lecke, kérdések, visszajelzés és újratöltés után megmaradó haladás. |
| 48 | Shopping Optimizer | VERIFIED | A Shopping Optimizer a teljes kosarat újraszámolja, a kiválasztott cserét menti. |
| 49 | Recipe Remix | PARTIAL | Hasonló receptek ajánlása. Közvetlen átdolgozás hiányzik. |
| 50 | Family Kitchen | PARTIAL | Családi ételválogatás. |
| 51 | Személyre szabott AI-receptek | PARTIAL | AI-séf és kézi preferenciák, tartós személyre szabás nélkül. |
| 52 | AI ételfotó-felismerés | BLOCKED | Food Scanner mockolva; éles szolgáltató nincs bekötve. |
| 53 | Heti étrendtervezés | TESTED | Célok, kizárások és meglévő tervhelyek. |
| 54 | Optimalizált bevásárlás | TESTED | Mért mennyiség, kiszerelés, árbecslés és idényjelölés szerinti csere. |
| 55 | 500 alapanyag | PARTIAL | 138/500. |
| 56 | 2000 recept | PARTIAL | 1002/2000. |
| 57 | Prémium képek és kártyák | PARTIAL | Kártyák elérhetők; 174 képpel rendelkező recept. |
| 58 | Autentikus nemzetközi receptek | PARTIAL | 22 ország és Fitnesz. Autentikusság tételes QA-ja nyitott. |
| 59 | Megosztott háztartási profil | BLOCKED | Az éles háztartási Worker bekötése hiányzik. |
| 60 | Többtelefonos Food Match | TESTED | Két elkülönített böngészőprofil szavaz közös fogásokra. Éles tároló bekötése nyitott. |
| 61 | Hűtőfotó-felismerés | BLOCKED | Hűtőfotó-alapú felismerés és jóváhagyott kamrafelvétel mockolt végigjárással. Éles AI és Worker hiányzik. |
| 62 | Vonalkódos termékkeresés | BLOCKED | GTIN-ellenőrzés és Open Food Facts keresés tesztelt mintaválasszal. Éles Worker hiányzik. |
| 63 | Maradékfelhasználás | PARTIAL | Készletalapú rangsorolás, külön maradékmodell nélkül. |
| 64 | Heti főzési ütemterv | TESTED | A heti jelentés napokra bontja az ismert időket és elkülöníti a hiányzókat. |
| 65 | Interaktív főzési asszisztens | IMPLEMENTED | Lépésnavigáció és időzítés a receptlapról. |
| 66 | Személyes kezdőlap | IMPLEMENTED | Mai terv, kamra és ajánló. |
| 67 | Prémium receptoldalak | IMPLEMENTED | Editorial receptlap, fotó, műveletek és tápérték. |
| 68 | Tálalási útmutatók | TESTED | Tálalási útmutató fókuszpontról és textúrákról, gyakorlati feladattal. |
| 69 | Menthető vacsoraélmények | VERIFIED | Élményhez illő menü építhető, menthető és később újranyitható. |
| 70 | Önálló szószreceptek | VERIFIED | Hat önálló, strukturált mártásrecept számított tápértékkel és adagváltással. |
| 71 | 500 italrecept | PARTIAL | 200/500. |
| 72 | Kávé- és teakultúra | PARTIAL | Kávés italkatalógus. |
| 73 | Pékség és sütés | PARTIAL | Katalógusfogások, dedikált modul nélkül. |
| 74 | Air fryer receptek | NOT_STARTED | Nincs ellenőrzött eszköztípusos válogatás. |
| 75 | Fermentálás | NOT_STARTED | Nincs tananyag vagy elkülönített recepttár. |
| 76 | Gasztronómiai kihívások | PARTIAL | Három kézzel teljesíthető helyi kihívás. |
| 77 | Interaktív világtérkép | VERIFIED | 22 országponttal bejárható világatlasz, billentyűzetes kiválasztással és helyi adatokkal. |
| 78 | Eszközalapú ajánlás | NOT_STARTED | Hiányzik az eszközmodell. |
| 79 | Személyes statisztikák | PARTIAL | Táplálkozási és víznapló összesítése. |
| 80 | Digitális szakácskönyv | IMPLEMENTED | Helyi könyvek és receptek. |
| 81 | SPARHELT logó | VERIFIED | Saját SPARHELT vektorjel a fejlécben és a PWA-ban, mindkét témában. |
| 82 | PWA ikonrendszer | TESTED | Vektor, 192 és 512 px PWA ikon, maskable ikon és 180 px Apple ikon. Az ikonok bekerültek az offline cache-be. |
| 83 | Egységes képanyag | PARTIAL | Vegyes eredetű illusztrációk és több száz hiányzó kép. |
| 84 | Cinematic kezdőlap | TESTED | Fotós nyitóoldal, elsődleges műveletek és ellenőrzött vizuális elrendezés. |
| 85 | Fotóalapú kategórianavigáció | IMPLEMENTED | Fotós konyhaválasztó. |
| 86 | Editorial receptoldalak | IMPLEMENTED | Képes nyitóblokk és tagolt lépések. |
| 87 | Ikonrendszer | PARTIAL | Egységes főnavigációs ikonok és PWA jel. Több tematikus terület régi jelöléseket használ. |
| 88 | Oldalátmenetek | TESTED | Rövid oldalátmenet új útvonal megnyitásakor, a csökkentett mozgás beállításának tiszteletben tartásával. |
| 89 | Optimalizált mobilnavigáció | VERIFIED | Nyolc funkcióterület, mobil menü és közvetlen belépési pontok. |
| 90 | Konyhai kijelző mód | TESTED | A használat közben kapcsolható nagybetűs konyhai kijelzőmód megmarad a lépésváltások során. |
| 91 | AI-séf személyiség | BLOCKED | Van Worker prompt. Éles AI nincs bekötve. |
| 92 | Beszélgetéses menütervező | NOT_STARTED | Az AI-séf egyszeri kérést kezel. |
| 93 | Készletalapú receptgenerálás | PARTIAL | Kamraajánló és AI-séf külön érhető el. |
| 94 | Fotóalapú alapanyag-felismerés | BLOCKED | Fénykép alapanyag-javaslatokkal és külön jóváhagyással, mockolt tesztben. Éles AI és Worker hiányzik. |
| 95 | AI receptadaptáció | NOT_STARTED | Nincs recepthez kapcsolódó AI munkafolyamat. |
| 96 | Ízpárosítás | PARTIAL | Étel–ital párosítás, alapanyagok közötti modell nélkül. |
| 97 | Eszközalapú ajánlás | NOT_STARTED | Nincs eszköztörzs. |
| 98 | Főzési munkafolyamat | PARTIAL | Receptlépések és időzítők; feladatfüggőségek hiányoznak. |
| 99 | Ajánlórendszer | TESTED | Kizárások, készlet és szezon mellett az ízlésprofil és a receptértékelések is alakítják az ajánlót. |
| 100 | Tanuló ízlésprofil | TESTED | A saját értékelések az összetevők preferenciapontjait alakítják. |
| 101 | Fine Dining Studio | TESTED | Fine Dining menüstúdió egymást követő fogásokkal és vendégszámmal. |
| 102 | Öt- és hétfogásos menük | VERIFIED | Az öt- és hétfogásos választó, mentés és újranyitás Chromiumban ellenőrzött. |
| 103 | Degusztációs menük | TESTED | Degusztációs sor öt vagy hét fogással, 0,25–1 adag/fő skálával. |
| 104 | Plating Academy | TESTED | Két Plating Academy lecke és ellenőrző kérdés. |
| 105 | Tematikus vacsoraestek | TESTED | Tematikus menü elmenthető, és a vendégmeghívó külön Social munkafolyamatból készíthető. |
| 106 | Street Food Festival | TESTED | Tekercs-, tál- és harmadik állomás összeállítása kis adagokkal. |
| 107 | Gasztronómiai utazás | TESTED | Térkép, regionális ismertető, országmenü és gasztroútlevél összekapcsolva. |
| 108 | Szezonális magazin | PARTIAL | Külön szezonális lista és magazinválogatás. |
| 109 | Brunch Studio | TESTED | Háromfogásos brunch szerkesztése, vendégre skálázott menüvel. |
| 110 | Ünnepi menük | TESTED | Ünnepi háromfogásos menü a katalógusból, mentési és nyomtatási lehetőséggel. |
| 111 | 5000 különböző recept | PARTIAL | 1002/5000. A minőségi ellenőrzés nyitott. |
| 112 | 1000 italrecept | PARTIAL | 200/1000. |
| 113 | 1000 ellenőrzött alapanyag | PARTIAL | 138/1000; tételes forrásvalidáció nyitott. |
| 114 | 50 nemzetközi konyha | PARTIAL | 22 országkonyha és Fitnesz. |
| 115 | Fűszerenciklopédia | NOT_STARTED | Vannak alapanyagrekordok, külön szócikkek nélkül. |
| 116 | Sajtenciklopédia | NOT_STARTED | Nincs külön tartalom. |
| 117 | Bor–étel párosítás | PARTIAL | Általános italajánló. |
| 118 | Konyhatechnológiai tudástár | TESTED | Konyhai munkafolyamat, szósz, tálalás, sütés és kávé témák az Academyben. |
| 119 | Nyomtatható szakácskönyv | VERIFIED | A teljes könyv egyadagos hozzávalókkal és elkészítéssel, külön nyomtatási előnézetben. |
| 120 | Professzionális food cost | PARTIAL | Nettósított helyi költségmodell és elkülönített titkosított Professional mentés tesztelt mockolt tárolóval. Éles üzemi próba nyitott. |
| 121 | Gasztronómiai profil | VERIFIED | Helyi ízlésprofil és ajánló, működő űrlap és böngészős teszt. |
| 122 | Kedvenc ízek és alapanyagok | VERIFIED | Ízvilág és legfeljebb 25 kedvenc alapanyag menthető. |
| 123 | Ízlésfelmérés | TESTED | Öt ízvilágot lefedő ízlésfelmérés változtatja az ajánlásokat. |
| 124 | Napi személyes ajánlás | TESTED | A napi ajánló készletet, szezont és ízlésprofilt vesz figyelembe. |
| 125 | Intelligens kedvencek | TESTED | Elmentett receptek ízlés szerinti rangsorral. |
| 126 | Főzési napló | VERIFIED | A receptlap és a főzőmód rögzítése, újratöltés és törlés ellenőrizve. |
| 127 | Receptértékelések | VERIFIED | 1–5-ös helyi értékelés, mentéssel és újratöltéssel. |
| 128 | Receptjegyzetek | VERIFIED | Helyi, újratölthető és escape-elt receptjegyzet. |
| 129 | Személyes statisztikák | TESTED | Év és hónap szerinti főzésszám, egyedi fogások és konyhák. |
| 130 | Sparhelt Wrapped | VERIFIED | Az éves Wrapped böngészőben a ténylegesen rögzített főzéseken alapul. |
| 131 | Receptönköltség | VERIFIED | Az önköltség és a tételes árforrás a kalkulátorban lekérhető, tesztelt veszteséggel. |
| 132 | Food cost és fedezet | TESTED | Kiadási ár, food cost és fedezet számítása, Chromiumban eredményellenőrzéssel. |
| 133 | Nettó és bruttó ár | TESTED | Beszerzési és értékesítési áfa külön kezelve. Az ismeretlen eredeti áralap szerkesztésig kizárt. |
| 134 | Beszállítók | TESTED | Helyi árbejegyzés, szerkesztés és törlés Chromiumban. Beszállítóátnevezés és JSON-export elérhető. |
| 135 | Beszállítói ártörténet | VERIFIED | Nettósított Ft/kg egységár, dátumos grafikon és korábbi ársor. |
| 136 | Nagyüzemi adagkalkuláció | TESTED | Tíz adag és veszteségi szorzó végigtesztelve. |
| 137 | Technológiai receptúrák | TESTED | Kalkulációból elkészítési lépések és veszteséget tartalmazó beszerzési lista. Nyomtatási cél ellenőrizve. |
| 138 | Allergénmátrix | PARTIAL | Az EU II. melléklet 14 kategóriája, jelölt és ismeretlen adatok, opcionális beszállítói nyomok. A nyomtatás fogásonként jelöl. Tételes termékcímke- és konyhai felmérés hiányzik. |
| 139 | Konyhai munkafolyamatok | TESTED | Receptlépéshez tervezett idő, feladatállapot, kezdési idő és későbbi visszaolvasás. |
| 140 | Nyomtatható étlap | TESTED | Helyben menthető, visszanyitható és nyomtatható étlap, böngészős regresszióval. |
| 141 | Megosztott szakácskönyvek | IMPLEMENTED | Tagok közös könyveket hozhatnak létre és katalógusrecepteket adhatnak hozzá. Éles próba nyitott. |
| 142 | Családi szavazás | TESTED | Szavazás két böngészőprofilból, tagonként egy válasz és cserélhető szavazat. |
| 143 | Közös bevásárlólista | TESTED | Közös lista, módosítás, offline várólista, visszacsatlakozás és verziókezelés. |
| 144 | Vendégmeghívók | VERIFIED | Helyben mentett, megnyitható és linkkel megosztható meghívó, két böngészővel ellenőrizve. |
| 145 | Digitális menükártyák | TESTED | Mobilon olvasható vendégkártya és elkülönített nyomtatási mód. |
| 146 | Közös kihívások | IMPLEMENTED | Csoportos teljesítés és összesítés. Éles szolgáltatói próba nyitott. |
| 147 | Recept- és menümegosztás | TESTED | A meghívó menüje és a nyilvános recept linkkel megnyitható. |
| 148 | Privát csoportok | TESTED | Csoportizoláció, egyszeri lejáró meghívó, tulajdonosi visszavonás. Éles Worker nincs bekötve. |
| 149 | Vacsoraest-szervező | TESTED | Mentett helyi és csoportos események. A helyi meghívó újranyitható és megosztható. |
| 150 | Valós idejű szinkron | TESTED | 20 másodperces lekérdezés és online eseményre feldolgozott helyi várólista. Éles próba nyitott. |
| 151 | Receptminőség-ellenőrzés | TESTED | Szabályalapú ellenőrzés és választható AI receptáttekintés, escape-elt mock válasszal böngészőben. Éles próba függőben. |
| 152 | Tápértékbecslés | TESTED | Az alapanyag-adatokból számított értéket jelöli, a hiányos adatoknál elhagyja. Külön mockolt AI becslés. |
| 153 | Bevásárlási ajánlások | TESTED | A helyi előrejelzés a tervet, mért készletet, kiszerelést és katalógusárat használja. |
| 154 | Szezonális költségoptimalizálás | TESTED | Közép-európai szezon és rögzített katalógusár. A becsült megtakarítás a teljes kosárra vonatkozik. |
| 155 | Pazarlási statisztika | VERIFIED | Külön pazarlásnapló, hét napos összesítés, hozzáadás, megőrzés és törlés Chromiumban. |
| 156 | Főzési idő optimalizálása | PARTIAL | Szabadon választható független főzőhelyek, receptenkénti ütemezéssel. Receptlépés-függőség még nincs. |
| 157 | Étlapfotó-elemzés | BLOCKED | Az étlapfotó-végpont és a teljes mockolt űrlap tesztelt. Éles Worker és OpenAI hozzáférés hiányzik. |
| 158 | Hangvezérelt asszisztens | TESTED | Magyar indítás és leállítás, engedélyhiba, megszakítás és időzítő. Fizikai mikrofon nyitott. |
| 159 | Készlet-előrejelzés | TESTED | A készletjelentés kimutatja a mért készletet, a hiányt, a maradékot és az ismeretlen mennyiséget. |
| 160 | Heti AI-jelentés | TESTED | Helyi jelentés és opcionális, számszerű összesítőből dolgozó AI-kiegészítés. Éles próba függőben. |

## Funkciócommitok

```text
bb100fc Stabilize Sparhelt build, navigation and responsive forms
633c52b Add recipe-specific illustrations and auditable image metadata
fac4114 Connect weekly Intelligence, stock forecast and food-waste tracking
684b508 Complete local supplier pricing, technical sheets and saved menus
e897160 Add optional AI recipe review, weekly advice and menu photo analysis
9866b27 Connect private groups, offline shopping and shareable guest invitations
b26ca0b Verify offline PWA and handle voice permissions and timers
598d22a Sync the generated entry point with the voice module
e2cd6ed Add personal taste preferences, recipe notes and cooking history
441e280 Organize Sparhelt navigation around eight product areas
9828ab5 Optimize seasonal recipe swaps against the whole shopping basket
e47d07e Add practical Academy lessons and saved learning progress
29daa97 Track timed kitchen tasks from the professional technical sheet
1d6160f Connect fridge photo recognition and barcode product lookup
d23aaea Add standalone sauce recipes and two curated catalogue dishes
d3f629c Complete a second reviewed batch of recipe illustrations
0e74193 Add the interactive food atlas and kitchen display mode
2f5b783 Save multi-course menus and encrypted Professional backups
8704b57 Document all 160 delivery statuses and release evidence
ed12a12 Make printed allergen declarations readable on A4
```

## Az audit kezdete óta módosított fájlok

```text
M	etrend/README.md
A	etrend/assets/img/caprese-csirke-480.webp
M	etrend/assets/img/caprese-csirke.webp
A	etrend/assets/img/fish-shrimp-ceviche-cooked-480.webp
A	etrend/assets/img/fish-shrimp-ceviche-cooked.webp
A	etrend/assets/img/francia-mustaros-lazac-480.webp
A	etrend/assets/img/francia-mustaros-lazac.webp
A	etrend/assets/img/japan-kaposztas-okonomiyaki-480.webp
A	etrend/assets/img/japan-kaposztas-okonomiyaki.webp
A	etrend/assets/img/kefta-tajine-tojassal-480.webp
A	etrend/assets/img/kefta-tajine-tojassal.webp
A	etrend/assets/img/libanoni-petrezselymes-tabbouleh-480.webp
A	etrend/assets/img/libanoni-petrezselymes-tabbouleh.webp
A	etrend/assets/img/marokkoi-csirke-tajine-olivaval-480.webp
A	etrend/assets/img/marokkoi-csirke-tajine-olivaval.webp
A	etrend/assets/img/meat-pork-panko-bowl-480.webp
A	etrend/assets/img/meat-pork-panko-bowl.webp
A	etrend/assets/img/oven-frittata-potato-asparagus-480.webp
A	etrend/assets/img/oven-frittata-potato-asparagus.webp
A	etrend/assets/img/vietnami-limeos-pulykasalatalevel-480.webp
A	etrend/assets/img/vietnami-limeos-pulykasalatalevel.webp
M	etrend/build.py
A	etrend/data/academy.json
A	etrend/data/atlas.json
M	etrend/data/recipes-extra.json
M	etrend/data/recipes.json
A	etrend/data/sauces.json
M	etrend/docs/BOVITES.md
A	etrend/docs/IMAGE-MANIFEST.csv
M	etrend/docs/IMAGE-QUEUE-002.md
A	etrend/docs/IMPLEMENTATION-160.md
A	etrend/docs/RELEASE-160-REPORT.md
A	etrend/docs/image_audit.py
A	etrend/docs/prepare_illustration.py
A	etrend/icons/apple-touch-icon.png
A	etrend/icons/icon-192.png
A	etrend/icons/icon-512.png
A	etrend/icons/icon-maskable.png
M	etrend/index.html
M	etrend/js/core/cloud.js
A	etrend/js/core/experiences.js
A	etrend/js/core/kitchen-workflow.js
M	etrend/js/core/offers.js
A	etrend/js/core/personal.js
M	etrend/js/core/professional.js
M	etrend/js/core/recipe-quality.js
A	etrend/js/core/shopping-optimizer.js
M	etrend/js/core/shopping.js
A	etrend/js/core/social-events.js
A	etrend/js/core/voice.js
M	etrend/js/core/weekly-insights.js
A	etrend/js/ui/academy.js
M	etrend/js/ui/app.js
A	etrend/js/ui/atlas.js
M	etrend/js/ui/cloud-studio.js
A	etrend/js/ui/experiences.js
A	etrend/js/ui/group-workspace.js
A	etrend/js/ui/intelligence.js
A	etrend/js/ui/personal.js
A	etrend/js/ui/professional-storage.js
A	etrend/js/ui/professional.js
A	etrend/js/ui/sauces.js
A	etrend/js/ui/shopping-optimizer.js
A	etrend/js/ui/social.js
M	etrend/js/ui/store.js
M	etrend/manifest.webmanifest
M	etrend/src/shell.html
M	etrend/styles.css
M	etrend/sw.js
A	etrend/tests/academy.test.mjs
A	etrend/tests/atlas.test.mjs
M	etrend/tests/browser.cjs
M	etrend/tests/cloud.test.mjs
M	etrend/tests/core.test.mjs
A	etrend/tests/experiences.test.mjs
A	etrend/tests/groups.test.mjs
A	etrend/tests/intelligence.test.mjs
A	etrend/tests/personal.test.mjs
M	etrend/tests/professional.test.mjs
A	etrend/tests/sauces.test.mjs
A	etrend/tests/shopping-optimizer.test.mjs
A	etrend/tests/social-events.test.mjs
M	etrend/worker/README.md
A	etrend/worker/groups.mjs
M	etrend/worker/index.mjs
A	etrend/worker/product.mjs
```
