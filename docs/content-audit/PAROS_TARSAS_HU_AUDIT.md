# Páros Est és Társasest – magyar tartalmi audit

Állapot: **folyamatban; nem teljes körűen lezárt audit**, 2026-11-29. Fejlesztői ág: `content/hungarian-tone-audit`. Első kiindulópont: `addcbb5`; az időközben érkezett `35bcd4e` main-változások az auditágba integrálva. A main ágra nem írtunk, PR-merge és publikálás nem történt.

## Aktuális ellenőrzési kör

| Ellenőrzés | Darab / állapot |
| --- | --- |
| Bank elemszáma és azonosítóinak egyedisége | 5000, megfelelt |
| Négy nem üres, különböző opció; típus, kategória, index, nehézség | 5000, megfelelt |
| Tudáskérdés / szavazás | 4186 / 814, változatlan |
| Javított bankrekord | 501 |
| Matematikailag újraszámolt válasz | 998, mind megfelelt; pontosan egy helyes opció |
| Külső forrással ellenőrzött ténykérdés | 5 |
| További, forrásos tényellenőrzésre váró tudáskérdés | 3183 |
| A megadott hat sablon előfordulása | 264 → 0 |
| Írásjeleket és matematikai operátorokat megfelelően kezelő normalizált duplikáció | 0 csoport |
| Jelentésbeli ismétlésre jelölt csoport | 75; kézi elbírálás nyitott |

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

A 264 új szavazás válaszkészlete egymástól különböző. A témák a közös programoktól, emlékektől és hétköznapi bakiktól a képzeletbeli helyzetekig terjednek. Nem ugyanazt a hat mondatkezdést forgatjuk. Az eredeti azonosítók, kategóriák, korhatárok és helyesválasz-indexek megmaradtak; a bank sorrendje és mérete változatlan.

**P0, Egyiptom:** az eredeti kérdés („Melyik kontinensen található Egyiptom?”) Afrika mellett Ázsiát is megengedte. Az új kérdés a terület nagyobb részére kérdez rá. Ugyanezt a hibát a régi 100 kérdéses csomagban is javítottuk. Az egyiptomi környezetvédelmi hatóság Country Profile dokumentuma támasztja alá; a forrás linkje a `factual-checks.json` állományban szerepel.

Az öt forrásolt tétel bizonyítéka a **factual-checks.json** állományban található. Phelps kérdése a 2004–2016-os időszakra, Disneyé az Akadémia 2016-os összesítésére, Streepé a 2018-as 21. jelölésre, Nigériáé 2023-ra vonatkozik. Nem állítunk régi forrás alapján 2026-os rekordot.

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

A 75 jelöltcsoport a „Furcsa, de igaz!” és a „Melyik állítás illik ehhez a villámkvízhez…” burkolatok eltávolítása után mutat közös kérdésmagot. Ezek jelentős ismétlődésre utalnak, de egyenkénti szerkesztői döntésük még szükséges. Az eredeti kérdésazonosítók szerepelnek a gépi leltárban és a rekordonkénti naplóban.

A normalizáló korábbi változata a `9 + 9` és `9 × 9` kérdést összemosta. Az operátorokat most megőrizzük. Ez a jelzés nem volt valódi duplikátum; kérdést emiatt nem töröltünk.

A számtani családok tematikus ismétlődését nem számoljuk automatikusan tartalmi hibának. A fölöslegesen megszámozott, választ eleve megadó filmbemutatós családot viszont javítottuk.

## Tesztek és újrafuttatás

- `node tarsas/tools/apply-quiz-corrections.mjs`: helyi javításokból bank előállítása; ismételten is azonos eredmény.
- `npm run test:content:hu`: teljesbank-leltár, importálhatóság, 264 eltérő új válaszkészlet, régi sablonok hiánya, százalékok, 998 számítás, öt forrásolt válasz összhangja.
- `npm run build`: sikeres; a gyökér generált oldalai nem változtak.
- `npm test`: az újabb main alapra integrálva is **547 sikeres, 0 hiba**.
- `npm run test:paros`: sikeres; alkalmazás-, 72 jackpot- és 60 akadálymentességi ellenőrzés.
- `npm run test:tarsas`: sikeres; 28 regressziós ellenőrzés, új játékok és Activity18.
- `npm run test:tarsas:browser`: sikeres, 150 ellenőrzés; offline belépések is.
- `node --test tarsas/kozos-kviz/*.test.mjs`: sikeres.
- `node tarsas/tests/new-games-browser.cjs`: sikeres; quickfive és arcade, hét nézetméret, axe, kétjátékos végigjátszás, időkorlát és holtverseny.
- Homlok négy egységtesztfájlja korábban sikeres. Harry Potter: két sikeres teszt, az online backendteszt hiányzó `HP_BACKEND_ROOT` miatt kihagyott; nem számít sikeres ellenőrzésnek.

Az offline csomagokhoz csak verzióazonosító és erőforrás-hivatkozás frissült: Páros Est v46, Társasest v70, Homlok v10, Activity18 `2026-11-29-hu-content-1`. A gyorsítótárazás és az aktiválás működése változatlan. A Társasest portálon a cache és a belépő erőforrásainak verziója a meglévő teszt szerint összetartozik; az első eltérést javítottuk, a tesztet nem gyengítettük.

Környezeti hibák: kezdetben hiányzó Chromium, tiltott localhost, illetve el nem indított 8765-ös statikus szerver. Ezek feloldása után az érintett teszteket újrafuttattuk. Új függőség nincs.

## Nyitott munkák

1. A 3183 fennmaradó tudáskérdés egyenkénti, bizonyítékkal ellátott tényellenőrzése. A napló minden érintett azonosítót jelöl; ezeket nem nevezzük ellenőrzött ténynek.
2. A 75 szemantikai ismétlésjelölt kézi elbírálása és szükség szerinti, forrásolható cseréje.
3. A teljes 5000-es bank fennmaradó részének teljes kézi nyelvi lektorálása, nehézség- és kategóriaértékelése.
4. A játékmátrixban nyitott dinamikus UX-nézetek és szabályok egyenkénti ellenőrzése. A sikeres automatizált végigjátszás nem teljes nyelvi bizonyíték.
5. A külön backendforrást igénylő online Harry Potter-integráció ellenőrzése.

Jelentős, hatókörön kívüli funkcionális hibát eddig nem igazoltunk. A feltárt szabályeltéréseknél a szöveget igazítottuk a meglévő kódhoz. A PR a nyitott munkák miatt továbbra is draft; a teljes feladatot nem tekintjük lezártnak.
