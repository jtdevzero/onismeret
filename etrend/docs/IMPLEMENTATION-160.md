# SPARHELT · 160 pontos fejlesztési nyilvántartás

Auditbázis: 2026-12-09, fejlesztői ág `6a3204aa0e4e6080f0d43699d8123b5d1abb4a1e`, `main` `ac32520543494d5bd1bdf18dfc5aee55a4aa56cc`. A #167-es PR az audit kezdetén 33 committal előrébb járt, az eltérés mind a 13 fájlja az `etrend/` alatt volt. Kapcsolódó feladatok: #163 és #168.

- A statikus PWA forrása a `src/shell.html`, a `styles.css`, a `js/ui/`, a `js/core/` és a JSON-törzs. A build állítja elő az `index.html` és az `sw.js` fájlt. Az előtöltési listát a belépési pont importjai, a cache kulcsát a fájltartalmak határozzák meg.
- Az `app.js` 1712 soros, több dokumentumszintű eseménykezelővel. A Social és Professional külön localStorage kulcsokat használ. A `recipeQuality` és a `professionalCost` be van kötve, a `weeklyInsights` nem volt importálva. A szintaxisellenőrzés sikerült.
- A Cloudflare Worker AI, receptimport és háztartási végpontokat használ. Durable Object tároló és rátaellenőrzés van konfigurálva. A kliens originje `null`. A megosztás kézi, AES-GCM titkosított és verziózott. Visszavonható tagság és valós idejű állapotszinkron nincs.
- 1000 recept, 200 ital, 138 alapanyag és 22 országkonyha plusz Fitnesz. A katalógus 165 recepthez és 32 italhoz rendel képet. 198 képfájl, 197 hivatkozott fájl és egy pontos SHA-256 duplikációcsoport. Hiányzó hivatkozott fájl nincs.
- Alapállapot: build sikeres, a két generált fájl eltér a commitban tárolttól. Az egységteszt 30 sikeres és 1 sikertelen, az üres kosár kibővített sémája miatt. A #167-es GitHub Actions ugyanezeket a hibákat jelzi. A böngészőteszt alapértelmezett Playwright binárisa helyben hiányzott.

Stabilizálás: a generált állományok újraépültek. A kosárteszt ellenőrzi a készletbizonytalanságot és a többletértéket. A három új stúdió elérhető a stúdiómenüből. A Professional táblázat vízszintesen görgethető, a mezők elférnek 360 képponton. Az egységteszt 31/31, a Chromium végigjárás sikeres 360, 390, 768 és 1280 képpontos ellenőrzésekkel.

Képcsomag: öt ellenőrzött AI-illusztráció (négy új hozzárendelés, egy Caprese-csere), összesen tíz WebP a reszponzív változatokkal. Jelenleg 169 recepthez és 32 italhoz tartozik kép. A SHA-256- és dHash-audit a főváltozatoknál nem jelzett egyezést vagy közeli találatot. Az öt kép vizuális QA-ja, böngészős betöltése és a hiányzó fájl kezelése sikeres. A régi képek tételes vizuális QA-ja nyitott.

Intelligence: helyi heti jelentés, készlet-előrejelzés, független főzőhelyekre számolt idő és külön pazarlásnapló. A receptellenőrzés a szerkezeti problémákat és a tápértékadatok teljességét külön vizsgálja. Az egységteszt 34/34, a Chromium végigjárás sikeres.

Professional: külön felületi modul, egyetlen kalkulátor-űrlaphandler, nettó és bruttó beszállítói árak, dátumos árdiagram, verziózott helyi mentés, technológiai lap és nyomtatható étlap. Az allergénkategóriák forrása az [1169/2011/EU rendelet II. melléklete](https://eur-lex.europa.eu/eli/reg/2011/1169/oj), ellenőrzés a [hivatalos jogszabálytükörben](https://www.legislation.gov.uk/eur/2011/1169/annex/II). A szulfitküszöb 10 mg/kg vagy 10 mg/l összes SO₂ fogyasztásra kész állapotban. A termékspecifikus küszöbértékekhez és kivételekhez tételes bizonyíték kell. Az egységteszt és Chromium végigjárás sikeres, 37 automatikus egységteszttel.

AI: az étlapfotó, a receptáttekintés és a heti javaslat ugyanazon a Workeren fut. A kulcs csak a Workeren használható, a heti kérés csak a tervezés számszerű mezőit kapja meg. A szolgáltató mockolt, az éles origin továbbra is üres. 38 egységteszt és Chromium végigjárás.

Social: a meglévő Durable Object külön csoportnévtérben tárolja az adatokat. A tagsági kód SHA-256 lenyomata, egyszeri meghívó, tranzakció és revízió védi a csoportírásokat. A közös lista offline várólistája két izolált böngészőprofilon tesztelt. A vendégkártya az URL töredékéből nyílik meg, a csoporttagsághoz külön, visszavonható meghívó kell. 41 egységteszt és Chromium végigjárás.

Böngészős stabilitás: biztonságos környezetben települő service worker, offline recept- és képbetöltés, majd hálózati visszatérés Chromiumban. A hangasszisztens a mikrofon- és hálózati hibákat jelzi, a lépésidőzítőt hangból kezeli. Sérült mentésnél a preferenciamezők szigorúbb típus- és kulcsellenőrzést kapnak.

Személyes funkciók: az ízlésprofil, a receptjegyzet, az értékelés, a főzési napló és az éves Wrapped helyi mentést használ. Régi mentéshez üres profil készül. A háztartási szinkron cserélődő saját receptazonosítói mellett a helyi jegyzet és a főzési bejegyzés a megfelelő receptnél marad. 43 egységteszt és Chromium végigjárás.

Arculat: Mediterranean Atelier és Midnight Bistro, nyolc megnevezett alkalmazásterület, új mobilmenü, SPARHELT jel és PWA ikonok. Ellenőrzés Chromiumban két témával és négy képernyőmérettel. A világos asztali kezdőlapot, a sötét mobilos receptlapot és a lenyitott mobilmenüt képernyőképen is átnéztem.

Költségoptimalizálás: a Shopping Optimizer megbecsüli, hogyan változik a teljes kosár egy szezonális receptcserével. A mért készletet, kiszerelést, rögzített árbecslést, étkezési és tápértékfeltételeket veszi figyelembe. A jóváhagyott csere mentését a böngészőteszt ellenőrzi. 44 egységteszt és Chromium végigjárás.

Academy: tíz lecke, önálló gyakorlat, ellenőrző kérdés és helyi előrehaladás. A Chromium ellenőrzi a hibás és helyes választ, valamint a haladás visszatöltését. 45 egységteszt és Chromium végigjárás.

Konyhai munkafolyamat: a technológiai lapon a lépések állapota és tervezett időtartama helyben menthető. A kezdési idő megmarad az időtartam módosításakor. 46 egységteszt és Chromium végigjárás.

Készletfelismerés: a hűtőfotóról javasolt alapanyagokat a felhasználó egyenként párosítja a törzshöz. A vonalkódkeresés GS1 ellenőrzőszámot ellenőriz, és nyilvános Open Food Facts adatlapot ad. Mindkét folyamat mockolt Workerrel és Chromiumban tesztelt. 47 egységteszt és Chromium végigjárás.

Katalógus: két új, kézzel összeállított ételrecept, a libanoni tabbouleh és a marokkói csirketajine. A hat önálló mártás külön stúdióban van, az 1002 tételes fő receptkatalógustól elkülönítve. 48 egységteszt és Chromium végigjárás.

Második képcsomag: újabb öt vizuálisan ellenőrzött AI-illusztráció. Összesen tíz recepthez került új képsor, ebből kilenc korábban kép nélküli és egy Caprese-csere. 174 recept és 32 ital rendelkezik katalógusképpel. Mind a tíz illusztrációt ellenőrzi a Chromium teszt. A névütközést a receptazonosítóhoz kötött, kizárólag új célfájlokat létrehozó előkészítő eszköz jelzi.

Gasztronómiai atlasz: 22 ország, önálló kulináris összefoglalók, térképes és billentyűzetes választás, országmenüre és receptre kapcsolva. A teljes szakácskönyv nyomtatásra megnyitható. A főzőmód külön nagybetűs konyhai megjelenítést kapott. 49 egységteszt és Chromium végigjárás.

Menüstúdiók: Fine Dining, öt- és hétfogásos menü, degusztáció, brunch, Street Food Festival és ünnepi menü. Az előnézet ismert katalógusárból és vendégszámból számol. A Professional mentés külön kriptográfiai névteret és szűrt adattartalmat használ. A második böngésző ugyanazzal a kóddal visszatöltötte a próbamentést a szimulált Workerről. 51 egységteszt és Chromium végigjárás.

Nyomtatási QA: a technológiai lap és az étlap A4-es PDF-ben is ellenőrzött. Az étlap nyomtatásban fogásonként sorolja a jelölt, a nyomokban előforduló és az adat nélküli allergéneket. A böngészős mátrix 14 kategóriája külön táblázatban marad.

Státuszok: `NOT_STARTED` nincs önálló megvalósítás, `PARTIAL` csak egy része működik, `IMPLEMENTED` kód és elérhető funkció, `TESTED` célzott automatikus bizonyíték, `VERIFIED` a teljes követelmény végigjárva, `BLOCKED` ismert külső függőség hiányzik.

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
