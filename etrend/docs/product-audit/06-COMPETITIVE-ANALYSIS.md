# 06 – Versenytárs- és referenciaelemzés

Audit fázis B. Dátum: 2026-12-10. Az elemzés célja: hol áll a SPARHELT a piaci mintákhoz képest, mit érdemes átvenni, mit kerülni.

## 0. Bizonyítási státuszok és a kutatás korlátai

| Jelölés | Jelentés |
|---|---|
| VERIFIED | Ebben az auditban, a saját appon mért/látott (képernyőkép, kód, adat). Csak a SPARHELT-re használom. |
| SEARCH | Webkeresés-összefoglalóból származó másodlagos állítás (a kereső válasza; a célhoz nem fértem hozzá közvetlenül). Gyengébb, mint a VERIFIED; főleg árak és funkciólisták, amelyek a források között ellentmondhatnak. |
| DOCUMENTED_ONLY | Háttértudás (a modell tanítási adata), ebben a munkamenetben nem ellenőrzött. Változhatott. |
| INFERRED | A fentiekből következtetett. |
| PROPOSED | Javaslat. |
| BLOCKED | A közvetlen megtekintést a hálózat tiltotta. |

**Ténylegesen megtörtént:** 4 webkeresés (Samsung Food; Cronometer/MFP/Lifesum/YAZIO; Mealime/Paprika/Plan to Eat/AnyList; Cookidoo/Kitchen Stories Plus). Ezek csak szöveges összefoglalót adtak.
**BLOCKED:** a `WebFetch` a `www.kitchenstories.com` hostra DNS-hibával tért vissza („a munkamenet engedélyezett hosztjain kívül"). A brief szerint nem próbálkoztam kerülőúttal és nem próbáltam további hostokat. Ezért **egyetlen versenytárs főoldalát, navigációját, onboardingját, tipográfiáját, színrendszerét sem néztem meg élőben**. A 3–6. szakasz vizuális/UX leírásai ezért DOCUMENTED_ONLY háttértudások, és a döntések előtt élő átvizsgálással (képernyőfelvétel-sorozat az ügyfél gépén vagy engedélyezett hosztokkal) ellenőrizendők. A SPARHELT-oldali állítások a `product-audit/screenshots/positioning/` képein és a forráskódon alapulnak.

Külön figyelmeztetés a keresési eredményekből: a források nagy része affiliate/versenytárs-blog (pl. egy táplálkozásapp saját összehasonlító táblái), ezért számokat (pl. „84 vs 14 mikrotápanyag") nem építek rá. Egy forrás szerint a Mealime 2026. október 21-én leállt, mások márciusi állapotot mutatnak; ez **NOT_VERIFIED**, a Mealime-sort ennek tudatában kell olvasni. Egy másik forrás Paprika-árazási váltást említ 2026 novemberéből, szintén nem ellenőrzött.

## 1. Mit mértünk a SPARHELT-ről (viszonyítási alap, VERIFIED)

- 1000 recept (128 + 872, `data/recipes*.json`), 23 konyhaazonosító, **165 fotós** (16,5%), 128 videólinkes; átlag **2,7 lépés/recept**; 600 ital, ebből 32 fotós. Alapanyagok: 1000.
- Alsó tabsáv: Felfedezés, Tervezés, Konyha, AI-séf, Még (`js/ui/nav.js`); 9 terület, 40+ útvonal (`app.js:1044`).
- Kezdőlap első nézete: napszak szerinti fotós „Mai ajánlat" hero, 4 fókuszkapcsoló (Gasztro/Fitnesz/Háztartás/Profi) (`screenshots/positioning/home-390.webp`, `home-1440.png`).
- Főzőmód: teljes képernyős, egy lépés, nagy tipó, időzítő, felolvasás, ébren tartás, hangparancs (`cookmode-390.png`).
- Nincs onboarding: induláskor csendben alapértelmezett profil (80 kg, férfi, 35 év, 2000 kcal; `store.js:19-26`), a Napló üres gyűrűvel indul (`naplo-390.png`).
- Az AI-séf helyi szabálymotor, ezt ki is írja (`ai-390.png`, `ai.js:1-2`).

## 2. Versenytárs-mátrix

Skála a SPARHELT-hez viszonyítva: ++ jelentősen erősebb, + erősebb, = hasonló, − gyengébb. Minden versenytárs-cella DOCUMENTED_ONLY, hacsak nincs SEARCH jelölés; az ítélet INFERRED. Kötelező olvasat: ez irányt mutat, nem mérés.

### 2.1 Recept-/inspirációs platformok

| Termék | Pozíció (egy mondat) | Erős oldala | Gyenge oldala a mi szempontunkból | Rel. a SPARHELT-hez |
|---|---|---|---|---|
| Kitchen Stories | Szerkesztői, videó-első receptapp (DOCUMENTED_ONLY) | Egységes stúdiófotó/-videó, lépésvideók, tiszta tipó. SEARCH: Plus előfizetés (7,99 €/hó, 79,99 €/év, 7 napos próba), alapanyag szerinti keresés, „For You" feed, mentés más oldalakról | Nincs kalória-/makrófókusz mint alap; magyar tartalom korlátozott (DOCUMENTED_ONLY) | Fotó/videó ++, receptmélység ++, tervezés −/= |
| Samsung Food (ex-Whisk) | Mentés + tervezés + bevásárlás + AI, hardverbe kötve | SEARCH: ~180–240 ezer nyilvános recept, import szinte bármely oldalról, megosztott heti terv→lista, Food+ AI-terv, főzőmód, SmartThings | Általános, kevéssé karakteres; a magyar piacra gyenge lokalizáció (INFERRED) | Katalógus ++, import ++, karakter − |
| Tasty (BuzzFeed) | Videós, social-first receptek | Rövid felülnézeti videók, megosztható formátum (DOCUMENTED_ONLY) | Mennyiségek/tápérték gyengébb, hirdetés-közeli modell | Videó ++, használhatóság − |
| SideChef | Lépésről lépésre főzés + bevásárlás-integráció | Lépésfotók/-videók, bolti kosárintegráció (DOCUMENTED_ONLY, USA) | Régió-függő; magyar bolti integráció nincs | Főzési vezetés +, helyi relevancia − |
| Food52 | Szerkesztett közösség + bolt | Erős hang, szerkesztői tartalom, közösségi receptek (DOCUMENTED_ONLY) | Kereskedelem-központú | Hang/kurátorság + |
| BBC Good Food | Megbízható szerkesztőségi recepttár, tesztkonyha | Hitelesség („tested"), értékelések, szűrők, étrendi gyűjtemények (DOCUMENTED_ONLY) | Webes, hirdetésterhelt | Bizalom ++ |
| NYT Cooking | Prémium, kurált, fizetős recepttár | Hangvétel, jegyzetek/megjegyzések, mentés, fizetős pozicionálás (DOCUMENTED_ONLY) | Fizetőfal, angol | Prémium pozicionálás ++ |
| Epicurious | Szerkesztői recepttár, értékelés | Szűrők, felhasználói értékelések (DOCUMENTED_ONLY) | Hirdetés, szerkesztői keret | = |

### 2.2 Tervezők / bevásárlás

| Termék | Pozíció | Erős oldal | Gyengeség | Rel. |
|---|---|---|---|---|
| Mealime | Automatikus vacsoraterv, gyors lista (SEARCH: dinner-fókuszú; státusza NOT_VERIFIED, lásd 0.) | Egyszerű onboarding (étrend/ízlés kérdések, DOCUMENTED_ONLY) | Ismétlődő receptkészlet (SEARCH) | Onboarding ++ |
| Paprika | Kézi receptkezelő + lista + tervező | Importálás, offline, egyszeri vásárlás (SEARCH, ár ellentmondásos) | Nem ajánl, nem személyre szab (SEARCH) | Import ++, ajánlás − |
| Plan to Eat | Kézi heti tervező import után | Tervező + lista (SEARCH: ~49–55 USD/év) | Kézi munka | Tervezés = |
| Eat This Much | Automatikus, kalóriára/makróra generált terv | Cél → terv → lista (SEARCH említi automatikus generálást) | Minimális élmény, funkcionális UI (DOCUMENTED_ONLY) | Makró-tervezés =; SPARHELT-nek is van „Töltsd ki a hetet" |
| AnyList | Megosztott lista elsősorban | SEARCH: legjobb a közös háztartási listában; recept + terv a lista köré épül | Recept-inspiráció gyenge | Lista/szinkron ++ |

### 2.3 Kalória-/tápanyagkövetők

| Termék | Pozíció | Erős oldal | Gyengeség | Rel. |
|---|---|---|---|---|
| MyFitnessPal | Tömeges kalóriaszámláló | Óriási élelmiszer-adatbázis, vonalkód, integrációk (DOCUMENTED_ONLY; SEARCH: gyengébb mikrotápanyag-adat, felhasználói bejegyzések) | Reklám/paywall, zsúfolt | Adatbázis ++ |
| Cronometer | Pontosságra optimalizált követő | SEARCH: ~84 tápanyag, ellenőrzött adatbázis, Pro dietetikusoknak | Funkcionális, nem szép | Pontosság ++, élmény − |
| Lifesum | Szépen designolt követő + tervek | SEARCH: vizuálisan vonzó, személyre szabott tervek | Fizetős tervek | Vizuális = |
| YAZIO | Követő + tervek, EU-erős | SEARCH: makrók, tervezés, némi mikrotápanyag (DOCUMENTED_ONLY: erős DACH/HU jelenlét, magyar felület) | Szintén paywall | **Legközvetlenebb helyi konkurens a kalóriaszámláló-szerepben** (INFERRED) |

### 2.4 Hardver-/oktatási/„élmény" platformok

| Termék | Pozíció | Tanulság |
|---|---|---|
| Cookidoo (Thermomix) | Vezetett főzés gépre szabott receptekkel | SEARCH: éves előfizetés (EU ~60 €, AU 69 AUD), webes vásárlás; kimaradó recept előfizetés nélkül elérhetetlen. Tanulság: a vezetett főzés + hardver-zárás erős megtartó, de nekünk nincs hardverünk |
| ChefSteps | Technika/sous-vide oktatás, kiadvány-minőség (DOCUMENTED_ONLY) | Tanulság: mélység + tudományos magyarázat + videó. A SPARHELT „Akadémia" 3 rövid lecke (`academy`), messze a mélységtől |
| MasterClass | Prémium videóoktatás, híresség-szakértők (DOCUMENTED_ONLY) | Tanulság: kurátori hang és produkciós minőség; nem másolható erőforrás nélkül |

### 2.5 Italok

| Termék | Pozíció | Tanulság |
|---|---|---|
| Difford's Guide | Szakmai koktél-adatbázis, bárosoknak (DOCUMENTED_ONLY) | Tanulság: hitelesség, arányok és technika, ellenőrzött receptek; a mi 600 italunk jó darabszám, de a minőségbiztosítás nem látható |
| Vivino | Fotó-alapú bor-felismerés + közösségi értékelés (DOCUMENTED_ONLY) | Tanulság: egyetlen, nagyon éles „varázslat" (fotó→kártya) hajtja a használatot. A SPARHELT „AI Food Scanner" szerveroldali, nincs bekötve |
| Cocktail Flow | Italkészítő app, „mit tudok elkészíteni a készletemből" (DOCUMENTED_ONLY) | Tanulság: a készlet-alapú szűrés a mag. A mi Home Bar csak italalapra ellenőriz (`app.js:1005`) |

### 2.6 Prémium szerkesztői design-referenciák (DOCUMENTED_ONLY mind)

| Referencia | Mit tanítunk meg belőle |
|---|---|
| Airbnb | Fotó-vezérelt kártya, nagy képarány, tömör metaadat, kereső-első kezdőlap, érzelmi tipó és ritmus |
| Apple | Egyetlen üzenet/nézet, bőséges negatív tér, hierarchia és szigorú tipó-skála, termékképek heroként |
| Aesop | Visszafogott paletta, szöveg-alapú márkahang, ritka akcentus |
| Kinfolk | Szerkesztői oldalpárok, nagy margó, lassú ritmus, ritka és hosszú szöveg |
| Monocle | Sűrű, de rendezett szerkesztői rács, jellegzetes tipó, kurált tartalom-rovatok |

## 3. Szempontonkénti összevetés (SPARHELT = VERIFIED/INFERRED, versenytársak = DOCUMENTED_ONLY)

| Szempont | SPARHELT jelenleg | Piaci minta | Rés |
|---|---|---|---|
| Főoldal | Napszakos fotós hero + fókusz-szegmens, alatta 6–7 sín (`home.js:145`). Erős szerkesztői hang | Kitchen Stories/NYT: kurált feed; Airbnb: keresés + kategóriák | Mobilon a keresés ikon a fejlécben; a Fitnesz/Háztartás/Profi fókusz **mobilon az első képernyőn nem látszik különbségnek** (`home-focus-fitnesz-390.png` azonos a gasztróval) |
| Navigáció | 5 tab + „Még"; 9 terület; Funkciótérkép | Versenytársak 4–5 tab, a többi mélyen | Túl sok a terület (Élmények/Bár/Akadémia/Pro/Közösség = a „Még" mögött), a Funkciótérkép maga jelzi a tömeget |
| Onboarding | **Nincs.** Csendes alapértelmezett profil | Mealime/Lifesum/YAZIO/Eat This Much: célkérdések az elején (DOCUMENTED_ONLY) | Az első napon nincs személyre szabás kiváltója |
| Keresés | Ékezetfüggetlen, név/konyha/alapanyag, 1 elütés tűrés (`PREMIUM-AUDIT.md` #10) | Kitchen Stories+: alapanyag-keresés; Samsung: ingredient/diet | Közel a piachoz a funkció szintjén |
| IA | Terület → alfülek; a stúdiók ismétlődő receptlisták | Piac: egyszerű, ismert kategóriák | Sok „stúdió" (BBQ, Street, Dessert, Family, Sauce) ugyanaz a lista más szűrővel (`app.js:1028-1035`) |
| Receptkártya | Fotó/helykitöltő, konyha, idő, makrók, kedvenc (`receptek-390.png`) | Airbnb/KS: fotó + 2 metaadat | Jó; a kártyák tápértékhangsúlya megkülönböztető |
| Receptrészlet | Hero fotó, idő/adag/nehézség/költség, CTA „Főzés indítása" (`recept-390.png`) | KS: lépésfotó/videó; NYT: jegyzet, értékelés | Átlag 2,7 lépés → sovány; nincs értékelés/jegyzet |
| Fotózás | 165/1000, Wikimedia-fotók, a leírás szerint hasonló ételt mutatnak, nem pontosan a receptet; stílus és háttér inkonzisztens (pl. kék műanyag háttér, `home-390.png`) | KS/Tasty/NYT: egységes stúdiókép | **A legnagyobb prémium-rés**, 835 recept ikonos helykitöltővel |
| Tipográfia | Manrope-alapú, nagy, jól olvasható display-címek | Kinfolk/Monocle: kontrasztos szerif-szans párosítás | Működik; egy karakteres kiegészítő betű (szerif) hiányzik (INFERRED; a régi Cardo kikerült, `DESIGN-AUDIT.md`) |
| Színrendszer | Meleg törtfehér + tűzpiros akcent + sötét tinta; Light/Noir (`BRAND-IDENTITY.md`) | Aesop/Apple: visszafogott | Jó, saját; a tűzpiros sok helyen CTA, így gyengül a jelentése |
| Perszonalizáció | Fókuszmód, kizárások, kamra, szezon, kedvencek a rangsorban (`home.js:25`) | Lifesum/Mealime: cél+ízlés alapú | Van mag, de explicit tanulás/visszajelzés (nem tetszik) nincs |
| Főzési élmény | Teljes képernyős lépés, időzítő, hang | KS/SideChef/Cookidoo: lépésfotó/videó | Erős alap, tartalmilag vékony (lépésszám, médiahiány) |
| Tervezés | Nap/Hét/Hónap, húzás/Áthelyezés, auto-kitöltés | Eat This Much/Plan to Eat | Funkcionálisan versenyképes; első használatkor üres rács (`terv-390.png`) |
| Adatvizualizáció | Gyűrű + 3 sáv + 7 napos diagram | Cronometer/Lifesum | Elegáns, de mikrotápanyag/trend nincs |
| Prémium pozicionálás | „Prémium menüsorok", magazin hang; nincs üzleti modell | NYT/KS+/Cookidoo: fizetős réteg | Nincs világos fizetős érték |
| Mobil | Tabsáv, nagy érintési célok, fókuszolt oldalak | Ipari szint | Jó; hosszú oldalak (Bár ~111 189 px, Akadémia ~82 013 px, Profil ~44 984 px magas 390 px-en; `screenshots/positioning/measurements.json`, Playwright, 390 px) |
| Interakció | `data-act` akciók, egykoppintásos naplózás, mozgatás | – | Jó |
| Megtartás | Naplózás, kamra, terv; nincs értesítés/streak/heti összegzés | Követők: streak, emlékeztető | Hiányzik a napi/heti horog |
| Differenciálás | Magyar, helyi szezon, helyi szabálymotor, adatvédelem (készüléken marad), makró+gasztro egyben | – | Lásd 4. |

## 4. Átvehető minták (PROPOSED)

1. **Airbnb/KS – fotó-vezérelt, kevés metaadatú kártya** és egyetlen fő akció. Már közel van; a fotóhiányos 835 receptnél a helykitöltő legyen szerkesztői (színes, konyha-alapú tipó-lap), ne üres ikon.
2. **Mealime/Lifesum – 60 másodperces onboarding**: cél, étrend/allergia, háztartás létszám, „mit szeretnél ma?". A meglévő profil-mezőket tölti ki, új adatmodell nem kell.
3. **Cronometer – bizalom a számokban**: forrás/becslés jelölés minden tápértékhez, „ellenőrzött" vs „becsült" jelző (a SPARHELT már számolja alapanyagból; ezt kell láthatóvá tenni).
4. **Cookidoo/KS – vezetett főzés mint fő élmény**: lépésenként időzítő-javaslat, alapanyag az adott lépéshez (már van: „Ehhez a lépéshez"), lépésenkénti fotó/ikon. A főzőmód a legjobb megkülönböztető felület.
5. **Cocktail Flow – készlet-alapú szűrő**: a Home Bar ellenőrizzen az összes hozzávalóra (a `PREMIUM-AUDIT` #35 maga is hiányosnak jelzi).
6. **Vivino – egyetlen varázslatos pillanat**: nálunk ez a „Mi van a hűtőmben? → 3 találat → Főzés indítása" lehet; egy lépésből.
7. **AnyList – lista-szinkron és megosztás** mint háztartási horog (felhőszinkron kódja kész, a tároló nincs bekötve).
8. **Apple/Aesop – kevesebb, nagyobb**: egy üzenet képernyőnként, a „Még" mögötti területek összevonása.
9. **NYT – kurált hang**: a „Magazin" cikkszerű gyűjteményei legyenek heti rendszerességgel frissülők.

## 5. Kerülendő minták (PROPOSED/INFERRED)

1. **Funkciógyűjtemény mint termék** (MyFitnessPal-féle zsúfoltság): a 9 terület × 40 útvonal ellentétes a prémium nyugalommal. Több funkció nem jobb termék; a vékony stúdiók (Coffee Lab: formázatlan lista `coffee-390.png`; Shopping Optimizer: három link `shoppingoptimizer-390.png`; Food Match: 30 jelölőnégyzet `foodmatch-390.png`) rontják a prémium-benyomást.
2. **Szerver nélküli „AI" túlígérése**: a márka hangja jól mondja ki (helyi szabálymotor), de a 4. tabon és accent-színnel az AI-séf elsődleges helyet kap; a versenytársak (Samsung Food+ AI-tervek) tényleges generatív réteggel versenyeznek (SEARCH). Ne versenyezzünk a címkével.
3. **Dark pattern jellegű paywall/streak** (a követők gyakorlata): a „adataid a készüléken maradnak" ígéret a márka magja.
4. **Végtelen görgetés/teljes lista kirenderelése** (Bár 111 189 px): nem prémium és lassít.
5. **Stock-fotó keveredés**: eltérő fényű, hátterű Wikimedia-képek egymás mellett a kezdőlapon; a kiemelt képek válogatása kell, nem a darabszám.
6. **Gamifikált kalóriahiány-üzenetek** a gasztro-fókuszú közönségnek; a hang maradjon „nem túlígérő" (`BRAND-IDENTITY.md`).

## 6. Következtetés a differenciálásra

A piacon három üres hely látszik (INFERRED a fenti SEARCH/háttéradatok alapján, nem piackutatás): (a) **magyar, helyi szezonalitású szerkesztői recepttár makrókkal**, (b) **adatvédelmi: minden helyben**, (c) **főzés közbeni élmény** a tervezés és követés egy rendszerében. Az összes versenytárs vagy szépen főz (KS, NYT), vagy pontosan számol (Cronometer), vagy tervez (Mealime) – kevés teszi mindhármat egy nyelven, a magyar háztartás nyelvén. A SPARHELT ezt a keskeny sávot ma még a tartalom (fotó, lépés-mélység) és a fókusz (60+ útvonal) rontja. A pozicionálási javaslatot az `01-PRODUCT-AUDIT.md` tartalmazza.

## 7. Nem ellenőrizhető / következő lépések

- Élő megtekintés (főoldal, nav, onboarding, tipó, szín) minden versenytársnál: BLOCKED a hálózati szabályok miatt. Javaslat: ha a futtatókörnyezetben engedélyezett a `kitchenstories.com`, `food.samsung.com` és a többi host, ismételhető Playwright-lépésekkel (képernyőkép 390/1440, első 3 képernyő, regisztráció nélkül).
- Árak, felhasználószámok, receptszámok: csak SEARCH, ellentmondásosak; beszerzési döntéshez nem használhatók.
- A Mealime állapota és a Paprika árazási váltása: NOT_VERIFIED.

Források (SEARCH, másodlagos): Samsung Food App Store-listák (apps.apple.com/…/id1133637674); Kitchen Stories Plus GYIK (kitchenstories.com/en/stories/faq-all-your-kitchen-stories-plus-questions-answered); Cookidoo/Vorwerk támogatási oldalak (globalsupport.vorwerk.com); összehasonlító blogok (nutrola.app, fitia.app, blog.eatthismuch.com, fortune.com).
