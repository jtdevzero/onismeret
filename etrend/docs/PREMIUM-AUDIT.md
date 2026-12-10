# SPARHELT Premium kiadási audit

A [#163-as fejlesztési terv](https://github.com/jtdevzero/onismeret/issues/163) pontjai a Premium kiadást követő bővítéssel. A részleges pontokhoz a táblázat megadja, mi érhető el és mi hiányzik.

| # | Fejlesztés | Állapot |
|---|---|---|
| 1 | 1000 egyedi recept | **Ellenőrzött.** 1000 különböző azonosítójú, nevű és alapanyaglistájú bejegyzés. Három egyező összetevőjű receptpárt külön elkészítési módszerrel dolgoztunk át. |
| 2 | 200 ital és koktél (az audit idején; azóta 600) | **Ellenőrzött.** 200 különböző nevű és összetevőlistájú ital, köztük koktélok és alkoholmentes receptek. |
| 3 | Licencelt receptfotók | **Részleges.** 165 recepthez van fájl és forrásmegjelölés, köztük 7 új, ellenőrzött Wikimedia Commons fotó. 835 recepthez nincs katalógusfotó. A fájlokat és a meglévő metaadatmezőket ellenőrzi a teszt. |
| 4 | Alapanyag-adatbázis bővítése | **Ellenőrzött.** 35 új alapanyag, összesen 138. A puhatestűek külön allergénként jelölhetők. Az italhozzávalók szövegesek. |
| 5 | Duplikációszűrés | **Ellenőrzött.** Azonosítók, ékezetfüggetlen nevek és a sorrendtől független összetevőlisták ellenőrzése tesztben. A közeli ízváltozatok szerkesztői átnézése folytatható. |
| 6 | Tápérték-validáció | **Ellenőrzött.** A receptértékek az alapanyagokból számolódnak. Az italok becsléseit, tartományait és könnyített értékeit a teszt ellenőrzi. |
| 7 | Két váltható téma | **Ellenőrzött.** Mediterranean Editorial és Midnight Bistro, rendszerkövetés és mentett kézi választás. |
| 8 | Mobil navigáció | **Ellenőrzött.** A stúdiók a főmenüből érhetők el. |
| 9 | Prémium receptkártyák | **Ellenőrzött.** Fotó vagy helykitöltő, konyha, idő, makrók és kedvenc. |
| 10 | Kereső és intelligens szűrők | **Ellenőrzött.** Név, alapanyag, konyha, étrendi profil és többféle rendezés. A receptkereső hosszabb szavaknál egy elütést kezel. |
| 11 | AI-séf | **Kód és teszt kész.** Szerveroldali AI-hívás és böngészős felület. Éles hozzáférés és szolgáltatói próba hátravan. |
| 12 | Meal Prep Studio | **Ellenőrzött.** Heti adagösszesítés, készlet és beszerzendő mennyiség. |
| 13 | Smart Fridge | **Ellenőrzött.** Mennyiség, dátumjelzés, receptajánló és bevásárlólista. |
| 14 | Cocktail Lab | **Ellenőrzött.** A Bárban kereshető, szűrhető és naplózható italok, könnyítések és kóstolópárok. |
| 15 | Party & Hosting | **Ellenőrzött.** Megosztható vendégmenü, vendégre skálázott bevásárlás és bulikalkulátor. |
| 16 | Fitness Kitchen | **Ellenőrzött.** A stúdió profil szerint szűrt, számított fehérjetartalom szerinti ajánlásokat ad. |
| 17 | Gasztronómiai világatlasz | **Részleges.** Konyhánkénti katalógus és országmenük elérhetők. Térképes atlasz és konyhaleírások hiányoznak. |
| 18 | Heti költségoptimalizálás | **Részleges.** Heti költségbecslés és olcsóbb fogások. Automatikus, tápértékcélokhoz igazított költségoptimalizálás hiányzik. |
| 19 | Alapanyag-helyettesítés | **Részleges.** Csereötletek a stúdióban. A recept összetevőinek cseréje és a makrók újraszámolása hiányzik. |
| 20 | Intelligens adagkalkulátor | **Ellenőrzött.** Recept-, háztartás- és vendégadag, heti összesítés, valamint kalóriacélhoz igazított javaslat. |
| 21 | Hangvezérelt főzőmód | **Részleges.** Magyar felolvasás és három hangparancs a böngésző támogatása esetén. A parancskezelést Chromium-teszt ellenőrzi. Élő mikrofonnal és beszédfelismerő szolgáltatással külön ellenőrzendő. |
| 22 | Párhuzamos időzítők | **Ellenőrzött.** Független visszaszámlálás az oldalon, lejáratjelzés és törlés. |
| 23 | Saját szakácskönyvek | **Ellenőrzött.** Helyi létrehozás, recept hozzáadása és eltávolítása, újratöltés és adatmentés. |
| 24 | Szezonális ajánlók | **Ellenőrzött.** Havi közép-európai alapanyagok és profil szerinti receptek. |
| 25 | Étel–ital párosítás | **Ellenőrzött.** Recepthez és menühöz rendelt, megnyitható katalógusitalok. |
| 26 | URL-import | **Kód és teszt kész.** Engedélyezett oldalak JSON-LD adataiból saját recept menthető. Nyilvános magyar receptoldal HTML-jével ellenőrizve. Éles Worker-bekötés hátravan. |
| 27 | Saját ételfotók | **Ellenőrzött.** A receptlapokon és a Bárban is működik a helyi fotófeltöltés, megőrzés és visszaállítás. |
| 28 | Felhőszinkron | **Kód és teszt kész.** Titkosított háztartási mentés, verzióellenőrzéssel. Éles tároló bekötése hátravan. |
| 29 | Közös háztartási profil | **Kód és teszt kész.** Kódos háztartásmegosztás, heti terv, adagok, kamra és saját ételek szinkronja. Éles tároló bekötése hátravan. |
| 30 | Tablet és desktop optimalizálás | **Ellenőrzött.** Stúdiónavigáció és nézetek 360, 768 és 1280 képponton, mindkét témában. |
| 31 | Chef Mode | **Ellenőrzött.** Lépésenkénti főzés, hozzávalólista, piszkozat és lépésidőzítő. A beszéd ellenőrzése a 21. pont része. |
| 32 | SPARHELT Magazin | **Ellenőrzött.** Profil szerinti tematikus receptválogatások. |
| 33 | Restaurant at Home | **Ellenőrzött.** Három fogás és vendégszám megadása, hozzávalók, költség és italpárosítás. |
| 34 | Food Match | **Ellenőrzött.** Két egymást követő választás egy készüléken, közös találatokkal. |
| 35 | Home Bar | **Részleges.** Menthető italalap-készlet és szűrés. Az összes italhozzávaló szerinti készletellenőrzés hiányzik. |
| 36 | Gasztroútlevél | **Ellenőrzött.** A megjelölt konyhák helyben menthetők. |
| 37 | AI Food Scanner | **Kód és teszt kész.** Képbeküldés, szerveroldali becslési tartomány és bizonytalanságszöveg. Éles szolgáltatói próba hátravan. |
| 38 | Budget Chef | **Ellenőrzött.** Adagonkénti költségkeret és az alapján szűrt főételek. |
| 39 | Leftover Chef | **Részleges.** Kamraegyezés alapján rangsorol. A maradék mennyiségének és állapotának külön követése hiányzik. |
| 40 | Date Night | **Részleges.** A Food Match és a háromfogásos menü elérhető innen. Önálló munkafolyamat hiányzik. |
| 41 | BBQ Master | **Részleges.** Kereshető grillfogásokból összeállított válogatás. Önálló grillmód hiányzik. |
| 42 | Breakfast Club | **Ellenőrzött.** Profil szerint szűrt reggeliválogatás. |
| 43 | Street Food | **Ellenőrzött.** Profil szerint szűrt street food receptek és közvetlen linkek. |
| 44 | Dessert Studio | **Ellenőrzött.** Profil szerint szűrt desszertválogatás. |
| 45 | Sauce Library | **Részleges.** Szószos fogások gyűjteménye. Külön elkészíthető, adagolható szószreceptek hiányoznak. |
| 46 | Coffee Lab | **Részleges.** Kávés italreceptek és elkészítés. A katalógus bővítése és kávékészítési útmutatók hátravannak. |
| 47 | Kitchen Academy | **Részleges.** Három rövid főzési lecke. Strukturált tananyag és előrehaladás mentése hiányzik. |
| 48 | Shopping Optimizer | **Részleges.** Kamrával korrigált lista és heti költségbecslés működik. Automatikus kosár- és fogásoptimalizálás hiányzik. |
| 49 | Recipe Remix | **Részleges.** Alapanyag-átfedésből alternatív recepteket ajánl. A kiválasztott recept közvetlen szerkesztése hiányzik. |
| 50 | Family Kitchen | **Részleges.** Gyors, profilhoz illő családi fogások. Családtagonkénti preferenciák és kizárások hiányoznak. |
