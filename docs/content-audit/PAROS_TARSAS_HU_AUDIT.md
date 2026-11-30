# Páros Est és Társasest – magyar tartalmi audit

Állapot: **folyamatban; nem teljes körűen lezárt audit**, 2026-11-30. Fejlesztői ág: `content/hungarian-tone-audit`. Első kiindulópont: `addcbb5`; az időközben érkezett `462e9ff`, majd `44df5cd` main-változások az auditágba integrálva. A main ágra nem írtunk, PR-merge és publikálás nem történt.

## Aktuális ellenőrzési kör

| Ellenőrzés | Darab / állapot |
| --- | --- |
| Bank elemszáma és azonosítóinak egyedisége | 5000, megfelelt |
| Négy nem üres, különböző opció; típus, kategória, index, nehézség | 5000, megfelelt |
| Tudáskérdés / szavazás | 4186 / 814, változatlan |
| Javított bankrekord | 612 |
| Matematikailag újraszámolt válasz | 1040, mind megfelelt; pontosan egy helyes opció |
| Matematikai definícióval vagy levezetéssel ellenőrzött szimbolikus válasz | 4 |
| Külső forrással ellenőrzött ténykérdés | 130 |
| További, forrásos tényellenőrzésre váró tudáskérdés | 3012 |
| A megadott hat sablon előfordulása | 264 → 0 |
| Írásjeleket és matematikai operátorokat megfelelően kezelő normalizált duplikáció | 0 csoport |
| Jelentésbeli ismétlésre jelölt csoport | 75 → 0; az ismert csoportok 80 másodpéldánya lecserélve |

A **question-review-ledger.jsonl** mind az 5000 rekordra külön rögzíti a szerkezeti ellenőrzést, a célzott szerkesztés státuszát, a válaszellenőrzés bizonyítékszintjét és az ismétlődési jelölést. A `pending-full-reading` és `pending-fact-check` állapotok ténylegesen nyitott munkát jelentenek. Az automatikus leltár nem bizonyít teljes kézi nyelvi átolvasást.

A **GAME_REVIEW_MATRIX.md** azonosítja a 14 Páros Est-játékot, a Társasest 14 belső játékát és a különálló belépőket, köztük a Mini Arcade három játékát. Az **automated-inventory.json** a szöveget tartalmazó forrásjelöltek fájlleltára. A fájl létezésének ellenőrzése nem teljes UX-audit.

## Eredeti és generált források

Az AGENTS.md előírásait elolvastuk. A Páros Est alkalmazáskódja és adatbankja közvetlenül szerkeszthető forrás; a README szerint nincs saját alkalmazásbuildje. A Társasest JS/HTML-állományai és a különálló játékok adatfájljai szintén helyi források. A gyökéroldalakat a `tools/build.py` generálja; ezekbe kézzel nem írtunk.

A `tarsas/kozos-kviz/questions.js` külön, 100 kérdéses régi csomag. **Nem az 5000-es bank generátora.** Az 5000-es bank külső importjának eredete a `bank/provenance.json` szerint a `4cfb9604e720a66e274012ef2cdcb2ade9b6f995` commit; a külső eredeti checkout nincs jelen.

A helyi szerkesztői forrás a **quiz-corrections.json**. Az importáló és az `apply-quiz-corrections.mjs` ebből állítja elő a bank javított változatát. Ismeretlen vagy ütközően megváltozott rekord esetén hibával leáll; az azonosítókat nem számítja újra. A generált bankot a javítófolyamattal állítottuk elő.

## Bankjavítások, prioritások és indoklás

Minden eredeti és új kérdés, válaszlehetőség, azonosító, prioritás és indoklás a **quiz-corrections.json** állományban szerepel. A munkacsomagok:

| Csomag | Darab | Javítás |
| --- | ---: | --- |
| Első javításcsomag | 43 | 30 helyzetidegen „partijátékos megoldás” és 13 hibás kedvezményes szerkezet |
| Hat sablon lecserélése | 264 | Egyedileg írt szavazások, saját válaszkészlettel |
| További kedvezményes szerkezetek | 37 | 20%, 30% stb. hibás „akciós” szerkezetek javítása |
| Ténybeli és nyelvi pontosság | 3 | Egyiptom, magyar hegycsúcs, a Pitagorasz-tétel feltételei és jelölései |
| Számsorok egyértelműsítése | 100 | Az állandó különbség vagy állandó szorzótényező kimondása |
| Valódi időpontszámítás | 50 | A megadott időtartam visszakérdezése helyett a befejezési idő kiszámítása |
| Időhöz kötött ténykérdések | 4 | Pontos időszak és forrás a ranglistákhoz |
| Ismételt ténykérdések cseréje | 80 | 20 NASA-, 20 állattani és 40 UNESCO-forrással ellenőrzött új érdekesség |
| Magyar ténykérdések javítása | 4 | Ady születési helye, Rubik végzettsége, Széchenyi felajánlása, nyelvcsaládi kérdés |
| Iskolai természettudomány és matematika | 12 | SI-egység, hőmérséklet, oxidáció, kvarchomok, kizáró válaszok és pontos feltételek |
| Megőrzött érdekességek pontosítása | 6 | Kálium–40, volfrám, Wilson, dodekaéder, hexadecimális számjegyek és origami |

A 264 új szavazás válaszkészlete egymástól különböző. A témák a közös programoktól, emlékektől és hétköznapi bakiktól a képzeletbeli helyzetekig terjednek. Nem ugyanazt a hat mondatkezdést forgatjuk. Az eredeti azonosítók, kategóriák, korhatárok és helyesválasz-indexek megmaradtak; a bank sorrendje és mérete változatlan.

**P0, Egyiptom:** az eredeti kérdés („Melyik kontinensen található Egyiptom?”) Afrika mellett Ázsiát is megengedte. Az új kérdés a terület nagyobb részére kérdez rá. Ugyanezt a hibát a régi 100 kérdéses csomagban is javítottuk. Az egyiptomi környezetvédelmi hatóság Country Profile dokumentuma támasztja alá; a forrás linkje a `factual-checks.json` állományban szerepel.

A forrásolt tételek bizonyítéka a **factual-checks.json** állományban található. Phelps kérdése a 2004–2016-os időszakra, Disneyé az Akadémia 2016-os összesítésére, Streepé a 2018-as 21. jelölésre, Nigériáé 2023-ra vonatkozik. Nem állítunk régi forrás alapján 2026-os rekordot.

## Páros Est – kártyák és működés

A `paros/data.js` teljes forrását átolvastuk: 480 alapkártya, 956 csomagkártya és 12 szerepjáték-jelenet. A pörgető és a helyszínkocka szövegrészletei is szerepeltek az átolvasásban. Ez nem a teljes alkalmazás minden dinamikus állapotának lezárt UX-auditja.

A **ui-corrections.json** fájlonként őrzi a további tételes szövegjavításokat. A négy korábbi alkalmazásszöveg-változás:

- **P2:** „A megjelenő ötletet közösen mérlegeljétek…” → „Beszéljétek meg, hogy mindkettőtöknek van-e kedve hozzá. Érintéshez is mindig közös igen kell.”
- **P2:** Titkos kívánság: „különben senki nem látja” → „különben az eredménynél rejtve marad”.
- **P0:** az Igazság vagy kihívás korábban minden esetben pontozásmentességet ígért. A `score` kapcsoló és a pontfrissítés alapján a szöveg most az alapmódot és az 1/2/0 pontos választható módot is leírja.
- **P0:** a Titkos kívánság rövid leírása azonos vágyat ígért; a kód kategóriaegyezést vizsgál. A javított leírás azonos témát mond.

További fontos javítások:

- **P0:** a passzolásért büntetést ígérő kihívást önkéntes játékos jutalomkérés váltotta fel. Új tartalmi regresszió őrzi a büntetésmentes passzt.
- **P1:** korlátlan érintésre és engedelmességre utaló kártyák megbeszélt kereteket kaptak; alvás közbeni kezdeményezést sugalló tételek ébredés utáni közös helyzetre változtak. A kifejezetten előre megbeszélt fantáziákat nem töröltük automatikusan.
- **P1/P2:** hibás alany, ragozás, nézőpont, mondatszerkezet; például „amit ma este volt”, „Ölelj át…”, „Mikor éreztem…” javítása.
- **P2/P3:** kétsoros, egyórás; természetesebb helyszín- és programmegnevezések.

A nyers felnőtt nyelvezet megmaradt. Nem változott a passzolás, a címkeszűrés, a pontozás, a titkos válaszadás vagy a játékállapot szerkezete.

## Társasest és különálló játékok

A statikus HTML-feliratokat áttekintettük a Páros Estben, a portálon, a Homlokban, az Activity18-ban, a Harry Potter-kvízben, az Átkozott döntésekben és a gyorsasági játék belépőjében. A Mini Arcade és az 5 másodperces játék teljes alkalmazásszövege és léptetése is áttekintve.

Az Activity18 mind a **840 feladványát** átolvastuk. Öt javítás készült: helyesírás, birtokos szerkezet és a jelentésében ismétlődő szexbolti ajándékutalvány helyett új jelenet. Minden pozícióból képzett azonosító és metaadat megmaradt; a feladványok 2–3 szavasak maradtak. A klinikai fogalmak a külön szex témájú pakliban vannak, nem egészségügyi tanácsként.

A Társasest adatbankjában mondatkezdettel össze nem illő ragozások és egyeztetések javultak: elveszett bőrönd, egyéjszakás kaland, „buknak le” egy játékosra. A Light csomag felirata Könnyed lett. A Kódnevek listáját és annak sorrendjét nem módosítottuk.

**P0, Mini Arcade:** az utolsó játékos utáni gomb eddig „Következő játékos” feliratot adott, miközben a végeredményt nyitotta meg. Most ebben az állapotban „Végeredmény” látszik. Az eseménykezelő és a működés változatlan. A teljes kétjátékos böngészős teszt külön ellenőrzi a feliratot.

A Ki a legvalószínűbb? szabálya most kimondja a nevek megadásához kötött, kézzel kijelölendő címnyertest. A Szóbomba eredményüzenete érthetően mondja el az este összesítésében járó pontlevonást.

## Ismétlődés és bizonytalanság

Az ismert 75 csoportban összesen 80 fölösleges másodpéldányt igazoltunk. Mindet forrásolt új kérdés váltotta fel. A **duplicate-resolution.json** csoportonként megőrzi az eredeti kérdésmagot, a megőrzött ID-t és a lecserélt ID-ket. A nyers bank 5000 különböző szöveget, a megjelenítéskor tisztított bank pedig 4186 különböző tudáskérdést tartalmaz. A változások nem a darabszám csökkentésével szüntették meg az ismétlést.

Ez az ismert csoportok lezárása, nem a teljes bank összes lehetséges szemantikai átfedésének matematikai bizonyítéka. Más, eltérő megfogalmazású ismétlések vizsgálata továbbra is a teljes kézi audit része.

A normalizáló korábbi változata a `9 + 9` és `9 × 9` kérdést összemosta. Az operátorokat most megőrizzük. Ez a jelzés nem volt valódi duplikátum; kérdést emiatt nem töröltünk.

A számtani családok tematikus ismétlődését nem számoljuk automatikusan tartalmi hibának. A fölöslegesen megszámozott, választ eleve megadó filmbemutatós családot viszont javítottuk.

## Tesztek és újrafuttatás

- `node tarsas/tools/apply-quiz-corrections.mjs`: helyi javításokból bank előállítása; ismételten is azonos eredmény.
- `npm run test:content:hu`: teljesbank-leltár, importálhatóság, 264 eltérő új válaszkészlet, régi sablonok hiánya, százalékok, 1040 számítás, 130 forrásolt válasz összhangja.
- `npm run build`: sikeres; a gyökér generált oldalai nem változtak.
- `npm test`: az újabb main alapra integrálva is **547 sikeres, 0 hiba**.
- `npm run test:paros`: sikeres; alkalmazás-, 72 jackpot- és 60 akadálymentességi ellenőrzés.
- `npm run test:tarsas`: sikeres; 28 regressziós ellenőrzés, új játékok és Activity18.
- `npm run test:tarsas:browser`: sikeres, 150 ellenőrzés; offline belépések is.
- `node --test tarsas/kozos-kviz/*.test.mjs`: sikeres.
- `node tarsas/tests/new-games-browser.cjs`: sikeres; quickfive és arcade, hét nézetméret, axe, kétjátékos végigjátszás, időkorlát és holtverseny.
- Homlok négy egységtesztfájlja korábban sikeres. Harry Potter: két sikeres teszt, az online backendteszt hiányzó `HP_BACKEND_ROOT` miatt kihagyott; nem számít sikeres ellenőrzésnek.

Az offline csomagokhoz csak verzióazonosító és erőforrás-hivatkozás frissült: Páros Est v47, Társasest v75, Homlok v10, Activity18 `2026-11-29-hu-content-1`. A gyorsítótárazás és az aktiválás működése változatlan. A Társasest portálon a cache és a belépő erőforrásainak verziója a meglévő teszt szerint összetartozik; az első eltérést javítottuk, a tesztet nem gyengítettük.

Környezeti hibák: kezdetben hiányzó Chromium, tiltott localhost, illetve el nem indított 8765-ös statikus szerver. Ezek feloldása után az érintett teszteket újrafuttattuk. Új függőség nincs.

## Nyitott munkák

1. A 3012 fennmaradó tudáskérdés egyenkénti, bizonyítékkal ellátott tényellenőrzése. A napló minden érintett azonosítót jelöl; ezeket nem nevezzük ellenőrzött ténynek.
2. A megadott sablonokon és az immár lezárt 75 ismétléscsoporton túli szemantikai átfedések keresése.
3. A teljes 5000-es bank fennmaradó részének teljes kézi nyelvi lektorálása, nehézség- és kategóriaértékelése.
4. A játékmátrixban nyitott dinamikus UX-nézetek és szabályok egyenkénti ellenőrzése. A sikeres automatizált végigjátszás nem teljes nyelvi bizonyíték.
5. A külön backendforrást igénylő online Harry Potter-integráció ellenőrzése.

Jelentős, hatókörön kívüli funkcionális hibát eddig nem igazoltunk. A feltárt szabályeltéréseknél a szöveget igazítottuk a meglévő kódhoz. A PR a nyitott munkák miatt továbbra is draft; a teljes feladatot nem tekintjük lezártnak.


## 2026-11-30-i ellenőrzési kör

A main új `question-copy.mjs` megjelenítési tisztítását integráltuk. A wrapper-tisztítás tesztje szintetikus mintán is megmarad, a bankbetöltés és a régi ID-s mentés ellenőrzése valódi rekordokon fut. Az összes régi wrapper-másodpéldány lecserélése miatt a fixture-t frissítettük; a tisztítás működése és a régi mentések elfogadása változatlan. A portál cache-verziója v71, a belépő erőforrások verziójával összehangolva.

A megőrzött érdekességek átolvasása három további P0-hibát is kijavított: több gyümölcs is tartalmaz természetes K–40-et, a Wolframium és Volfrám nem egyértelműen különböző válaszok, Wilson pedig nem beszélő röplabda a filmben. Az Ady-, Rubik- és Széchenyi-kérdés külön P0-javítást kapott intézményi forrással. Az első Rubik- és bájt-átírás egy meglévő kérdéssel egyezett; a teszt ezt jelezte, ezért eltérő tudást kérdező végleges kártyák készültek. A teszteket nem gyengítettük.

Jelen körben sikeres: build; Társasest regresszió és Activity18; a kvíz összes hét `.test.mjs` fájlja; bankböngésző; tisztított kérdés és sarokjelölések mindkét témában; helyi, kétjátékos kvíz és offline folytatás; 150 portál-böngészős ellenőrzés. Új mobilteszt: a 12 leghosszabb javított tudáskérdés 320/390 × 600-as nézetben, négy válasszal és túlcsordulás nélkül (`review-layout-browser.cjs`).

A korábban futtatott teljes repóteszt 547/0 eredménye történeti adat; jelen körben a tartalmi változások által érintett teszteket futtattuk újra. A teljes audit továbbra is nyitott a fenti, tételesen jelölt kérdések és UX-feladatok miatt.

A `test:tarsas` csomag most a `test:content:hu` ellenőrzést is futtatja, így a normál Társasest-regresszió része a bank nyelvi javításainak, forrásolt válaszainak és számításainak ellenőrzése.


## Matematikai és természettudományos pontosítások – 2026-11-30

A matematikaérettségi-kategória mind a 45 kérdését és mind a 180 válaszlehetőségét átolvastuk. A `mathematics-review.mjs` kérdésenként külön számítást vagy levezetést rögzít; a teszt mindegyiknél pontosan egy illeszkedő opciót követel meg. 41 új számítás és 4 szimbolikus levezetés egészíti ki a korábbi ellenőrzést. A levezetés nem külső forrásos tényellenőrzés: külön naplóállapotot kapott.

A fizikaérettségi 29 és a kémiaérettségi 35 kérdésének szövegét és válaszait is áttekintettük; ez nem jelenti mind a 64 tétel forrásos igazolását. Négy célzott forrásellenőrzés készült: NIST (SI-egység), USGS (semleges pH hőmérséklete), IUPAC (elektronátadásos oxidáció), OSHA (kvarchomok). A pontos hivatkozások a `factual-checks.json` fájlban szerepelnek.

A 12 javítás teljes eredeti és új szövege a `quiz-corrections.json` `school-science-precision` csomagjában található. Három P0: a gauss és tesla egyaránt mágneses indukcióegység; az oxidáció két értelmezése; az egyenlő oldalú háromszög egyenlő szárú is. A kérdés vagy a zavaró válasz pontosításával mindenhol megmaradt az eredeti helyesválasz-index. A valószínűségi kérdések kimondják a szabályos eszközt és szükség esetén a függetlenséget. A csonka „Mennyi 6!” felirat teljes, felolvasható kérdés lett.

A bank továbbra is 5000 rekord. A nyitott válaszellenőrzések száma 3047; a további 814 szavazásnál nincs objektív helyes válasz. A Társasest offline csomagjának új verziója v72.

E csomag ellenőrzései sikeresek: build; `test:content:hu`; mind a nyolc kvíztesztfájl; `test:tarsas` és Activity18; 150 portál-böngészős ellenőrzés; bankböngésző, helyi kvíz és offline folytatás; két témájú jelölésteszt; 12 hosszú kártya két mobilméreten. Külön összehasonlítás az `addcbb5` bankkal: az 5000 rekord minden szövegen és válaszlehetőségen kívüli mezője, valamint a rekordok sorrendje változatlan. A 603 eltérés megfelel a javítási jegyzéknek.


## Hét belső játék szabály- és UX-auditja – 2026-11-30

Teljes modulátolvasás: `games-party.js` (Kerülőút, Mutasd!), `games-social.js` (Közös hullám, Sztorilánc), `games-quiz.js` (Skála, Becsüld meg!), `games-bluff.js` (Kamulexikon). Az `enhancements.js` megfelelő katalógus-, gyorstalpaló- és példakörszövegeit, valamint az `app.js` közös titkos lapátadását is összevetettük. Ez 855 sornyi játékmodul, összesen hét játék. A modulokban lévő 72 körülírandó kártya, 72 mutogatós helyzet, 32 szópár, 26 történetkezdés, 28 skálavégpontpár, 28 becslőfeladvány és 24 szótári kérdés szövege is szerepelt az átolvasásban. A beágyazott 52 tényfeladvány forráslinkjeinek megléte nem új külső bizonyítás.

A kezdés, beállítások, telefonátadás, titkos nézet, beküldés, megjelenítés, pontozás, körváltás, korai lezárás, végeredmény és újrakezdés szövegeit az adott modulban elérhető állapotokhoz igazítottuk. A közös portál összes egyéb nézete továbbra is a nyitott UX-audit része.

15 új szövegjavítás szerepel a `ui-corrections.json` jegyzékben. Két P0: a Kerülőút gyorstalpalója kizárta az ellenőrt, a köreredmény pedig kézi lezáráskor is időlejáratot állított. P1: a Kamulexikon automatikus helyesválasz-ágának szabálya; a Közös hullám előre nem közölt pontozása; a megszakított Sztorilánc következménye; a számjegyszámot állító becslőhiba. P2/P3: hiányos ponttábla, magyartalan gomb és eredményfelirat, a közös mutogatós szabály szóhasználata. Nem változott eseménykezelő, pontszámítás vagy állapottárolás.

Három új érdemi regresszió a meglévő tesztkeretben: a pontos jelentés automatikus 2 pontja és kimaradása a titkos szavazásból; az időzített és a kézi körlezárás azonos, valós eredményfelirata; a ±10¹⁵ határérték és a túl nagy becslés elutasítása. Mindhárom sikeres, a Társasest-regresszió 31/0. Az offline csomag következő verziója v73.

A hétjátékos UX-csomag záró ellenőrzése: build és teljesbank-leltár sikeres; 31 Társasest-regresszió, Activity18 és nyolc kvíztesztfájl sikeres; a 150 portál-böngészős állítás és a két különálló játék teljes kétjátékos, hét nézetméretes tesztje is sikeres. A leltár négy modulfájlnál külön rögzíti a teljes forrásátolvasást.


## Kémiaérettségi – forrásos ellenőrzési kör, 2026-11-30

A kategória mind a 35 kérdését és 140 válaszlehetőségét külön összevetettük a forrásokkal. 32 új bejegyzés készült a `factual-checks.json` fájlban; a semleges pH, az elektronátadásos oxidáció és a kvarchomok már az előző csomagban forrást kapott. A teszt külön megköveteli mind a 35 kategóriaazonosító forrásbejegyzését, és a kijelölt opció tartalmát is összehasonlítja a dokumentált válasszal. A nyelvi és válaszellenőrzés a naplóban `school-chemistry-reviewed`, illetve `source-checked` státuszú.

Felhasznált intézményi források: NIST periódusos táblázat és SI-állandó; IUPAC terminológia; RSC elemtörténet, szénmódosulatok, rozsda és Pauling-skála; NLM MeSH; CDC/NIOSH és PubChem anyagazonosítók; USGS pH és mészkő; Department of Energy vízbontás; NobelPrize.org Curie-életrajz. Az elemcsoportokhoz az OpenStax kiadói tankönyvének táblázatát és csoportmeghatározását is használtuk. Kész kérdést vagy tankönyvi megfogalmazást nem vettünk át.

Korlátok: egyes IUPAC- és RSC-oldalak közvetlen megnyitása 403/405 hibát adott; az elérhető keresőkivonatot használtuk, és ezt a konkrét forrásbejegyzés megnevezi. A katalizátor fel nem használódását külön IUPAC-ajánlás is alátámasztja. A NIST PDF oszlopsorrendjének szövegkinyerése hibásan párosított oxigén- és fluorrendszámot; ezért az eredeti táblázatot képként is ellenőriztük. A bank helyes oxigénválaszát nem módosítottuk a hibás kivonat alapján.

Hat P1-javítás: Mengyelejev 1869-es hozzájárulására szűkített kérdés; a Pauling-skála megnevezése; a rozsda anyagcsoportként és hidratált vas-oxidként leírva; két pH-kérdés vizes, 25 °C-os feltételekkel; a sósav mint hidrogén-klorid-oldat. Az eredeti szándék és helyesválasz-index megmaradt. Minden előtte/utána változat a `chemistry-source-review` csomagban szerepel.

Aktuális összesítés: 612 javított rekord; 1040 újraszámolt és 4 levezetéssel ellenőrzött matematikai válasz; 130 külső forrással ellenőrzött ténykérdés; 3012 további válaszellenőrzés nyitott. Az offline portálcsomag v74. A teljes audit továbbra sincs lezárva.

Szerkesztői megítélés a két teljesen átnézett érettségi-kategóriáról: a matematikában 19 könnyű és 26 közepes, a kémiában 23 könnyű és 12 közepes jelölés maradt meg. A feladványok rövid, felnőtt társasági kvízben felolvasható alapismereti kérdések; nem teljes érettségi vizsgafeladatsorok. Az elemjelek közös kérdésszerkezete indokolt tematikus hasonlóság, nem önmagában fölösleges ismétlés. A nehézség megítélése szerkesztői vélemény, tényleges játékosokkal végzett kalibráció nem történt.

A forrásnapló mind a 130 tételnél a konkrét ellenőrzött kérdésszöveget is rögzíti. A teszt már nemcsak a helyes opciót, hanem ezt a kérdésszöveget is összeveti: egy későbbi átírás nem örökölheti észrevétlenül a régi kérdés forrásellenőrzött státuszát.

A fizikai kérdések következő átolvasásakor három további P1 pontosítás is elkészült, saját forrásbejegyzéssel (`physics-scope-precision`): a neutron nélküli hidrogénkivételt elkerülő hélium–4-példa; az Eötvös-ingára szűkített és nyelvileg egyeztetett kérdés; az állandó g melletti mgh mint helyzetienergia-növekedés. Ez célzott ellenőrzés, a teljes fizikai kategória forrásauditja még nyitott.

A kémiai és célzott fizikai csomag zárása: a build, a bank négy tartalmi ellenőrzése, mind a nyolc kvíztesztfájl, a 31 Társasest-regresszió és az Activity18 sikeres. A bankböngésző, a helyi kvíz offline folytatással, a 12 hosszú kártya mobilos megjelenítése és a 150 portál-böngészős állítás sikeres. A Páros Est két tartalmi/jackpot-tesztfájlja is sikeres. A teljes repóteszt az első, sandbox miatti Chromium-indítási hiba után a szükséges engedéllyel újrafuttatva **547/0**. A bank eredeti alaphoz hasonlított 612 eltérése kizárólag kérdés- és válaszszöveg; minden ID, index, kategória, korhatár, nehézség és sorrend változatlan.


## Páros Est – titkos eredmények és műveletfeliratok

Újabb célzott átolvasás: `paros/app.js` katalógus, beállítás, körindítás, pakliépítés, titkos határválasztás, telefonátadás, kérdés/válasz/tipp, `wishSave`, `resolve`, eredmény, passz, korai lezárás, újrakezdés és időzítő. A Vágyjackpot megjelenített kimeneteit és lezárását is összevetettük az állapotléptetéssel. Ez a közös játékfolyamatok auditja, nem állítás a teljes alkalmazás minden egyéb nézetének lezárásáról.

16 új szövegjavítás került a `ui-corrections.json` jegyzékbe. P0: a Titkos kívánság saját szabályt kapott a korábbi kérdésbankos általánosítás helyett; a két eredménycím most a témaegyezést, illetve a különböző témát mondja ki, és nem állít azonos vagy eltérő vágyat. A határlista üresen hagyása „Most nem zárok ki témát”, nem általános beleegyezés. A második határválasztás lezárása már nem újabb játékost ígér. A pörgető, a pózkocka és a szerepjáték saját, időtartamhoz illő szabályt kapott. A fotós megjegyzés a helyi megőrzést és a felhőszinkront lehetőségként, nem biztos eseményként írja le.

Az utolsó beszélgetőkártya és jackpotdobás gombjai az eredményt nevezik meg. A szerepjáték egysége jelenet, a pörgetőé pörgetés, a kockáé dobás, a kívánságé fejenként egy kívánság. A jelenet lezárását sem beszélgetésként fogalmazzuk. A szöveghez kötött feltételek csak a feliratot választják ki; a kezelők, azonosítók, pontozás, játékállapot és adatmegőrzés változatlan.

Az új böngészős állítások a két határválasztási állapotot, az üres kizárás feliratát, a témaegyező, de eltérő szabad szöveges kívánságokat, az eltérő témájú eredményt, a három időzítős mód szabályát és egységét, az utolsó beszélgetőkártyát és mindkét végső jackpotgombot ellenőrzik. A korábbi fotós teszt a feltételes, pontos megőrzési tájékoztatást követeli meg. Az offline csomag v47, az alkalmazásszkript v36.

További két P1-javítás: a rövid és az üres paklit többé nem tulajdonítjuk biztosan a személyes határoknak. A korábban letiltott lapok és az adott típushoz nem illő saját kártyák is szűkíthetik a paklit. Két új állapotteszt valós pakliépítéssel reprodukálja ezeket az eseteket.

A Páros Est-csomag záró eredménye: build és szintaktikai ellenőrzés sikeres; a tartalmi és jackpot-egységtesztfájlok sikeresek; 360 alkalmazásfolyamat-ellenőrzés, 74 jackpot-böngészős és 60 akadálymentességi ellenőrzés sikeres. A két legutolsó pakliüzenet-javítás után a teljes alkalmazásfolyamat-teszt újrafutott, 360/0 eredménnyel; a változatlan jackpot- és akadálymentességi kört nem ismételtük szükségtelenül. Az offline újratöltés mind a 14 játékot és az új csomagokat is betölti, külső kérés és válaszküldés nélkül.


## Új main integrálása – v71 online kvíz

A munka közben a main `44df5cd` commitig lépett előre (a v71 online szobák és a kiadási dokumentáció). Az auditágba integráltuk; a main ágra nem írtunk. Az új Worker, SQLite-alapú tesztek, szerveroldali bankadapter, régi csomagok és mobilképernyő a mainből származnak, nem a tartalmi audit új architekturális fejlesztései.

Három ütközést oldottunk fel: portálbelépő, service worker és a kérdéstisztítást ellenőrző böngészős fixture. A portál v75-ös auditcache-t és összehangolt belépőhivatkozásokat használ; a v71-es kvízerőforrások és az új `room-screen.css` megmaradtak. A fixture a még létező polipos kártyát használja, v71-es importokkal. A régi Saturnus-wrapper már korábban forrásolt új kérdésre cserélődött; nem hoztuk vissza tesztadat kedvéért.

A main új szerveroldali katalógustesztjének 4106-os elemszámát 4186-ra frissítettük: a 80 korábbi másodpéldány helyén az auditban önálló kérdések vannak. A teszt továbbra is pontos elemszámot követel meg, nem lett lazább. A korábbi 368 összeállítás, a képes kérdések, a tokenjogosultságok, a kérésszámkorlát, a 18+ beleegyezés és a névtelen szavazás ellenőrzése változatlan.

Az újonnan érkezett online nézetek teljes nyelvi auditja a nyitott UX-kör része. A helyi, memóriabeli tesztadatbázis használata nem módosítja a külső Sites- vagy Cloudflare-szolgáltatást; telepítés és migrációfuttatás nem történt külső környezetben.

Integrálás utáni eredmény: build, `test:tarsas` és mind a kilenc kvíztesztfájl sikeres. Az új online host/vendég-böngészőteszt is sikeres, 16 nézetméret/téma-kombinációval, helyi SQLite-adatbázissal; fizikai telefonos mérés nem történt. A 150 portál-böngészős ellenőrzés, a bankböngésző, a helyi kvíz és offline folytatás, a két témájú kérdéstisztítás és a hosszú mobilkártyák ellenőrzése is újrafutott és sikeres. A forrásleltár immár 102 fájlt tartalmaz; az új mainből érkezett, még nem teljesen lektorált források nyitott státuszúak. Az eredeti bankhoz képest továbbra is pontosan 612 szöveges eltérés van, minden más mező és a sorrend változatlan. A már nem érintett 547/0 gyökérteszt és a Páros Est eredménye a közvetlenül az integrálás előtti ellenőrzés eredménye.
