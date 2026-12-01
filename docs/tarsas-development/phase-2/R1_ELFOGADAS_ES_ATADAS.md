# R1-terjedelem, elfogadás és átadás a 3. fázisnak

**R1 jelentése:** kipróbálható új közös alap a meglévő repóban. Nem a teljes kínálat végleges újraírása. A jelenlegi útvonalak és a még át nem emelt játékok működő adapterei a termék részei maradnak.

## Rögzített R1-terjedelem

| Belekerül | Mélység / lezárási feltétel |
|---|---|
| Két termék közös kerete | Navigáció, témapreferencia, állapotok, fókusz, kilépés, valódi folytathatóság; saját Társasest és Páros karakter |
| Társas katalógus és indítás | A 20 jelenlegi tétel és a külön aréna elérhető, működő bemutató/beállítás vagy eredeti adapter; nincs új gyenge másolat |
| Kvízaréna | Helyi + TV/telefon + mindenki telefonon; tudás/kép/18+ szavazás; teljes lobby→kör→eredmény; 15/30 mp, szerverpont, reconnect |
| Két páros minta | Közelebb hozzád alap (beszélgetés) és Flörtradar alap (titkos válasz); a keret felnőtt/határlistás szabályának ellenőrzése a megfelelő meglévő csomagokkal |
| Teljes páros kínálat elérése | A többi 12 játék meglévő adapterrel elérhető; nincs működés nélküli kártya |
| Mentésátvételi prototípus | Nevek, téma/preferenciák, helyi kvíz v1/v2/v3 és kétféle Páros opt-in minta; a többi eredeti mentése tovább használható saját adapterrel |
| Kiadhatósági alap | Verziózott asset/cache, régi linkek, visszaállíthatóság, meghatározott automatizált és fizikai átvételi esetek |

A közös eredmény- és migrációs szerződés minden játékra le van írva; R1-ben csak a minták adaptere készül újra teljesen. A régi eredmények/importok kezelése nem válik automatikus, mindent összemosó felhőszinkronná.

**Külön későbbi feladat:** kéttelefonos Páros mód, új globális fiók/felhőmentés, kosárra dobás és további Arcade-játékok, teljes tartalomszerkesztő, új fizetős szolgáltatás, WebSocket/DO újraalapozás. Ezekhez külön termékspecifikáció kell. Az R1 nem változtat szolgáltatási közönséget vagy töröl működő játékot.

## Elfogadási mátrix

A sorok tervezett tesztforgatókönyvek, még nem új felületen végrehajtott eredmények.

| ID | Út / terület | Forgatókönyv és elvárt eredmény |
|---|---|---|
| AC-01 | U1 / kezdőlap | 320/390 px-en a három fő cselekvés elérhető az első képernyőn; nincs kötelező regisztráció vagy tartalmat takaró nav |
| AC-02 | U1 / katalógus | Név/ékezetes keresés és kombinált létszám/idő/típus/korhatár/eszközszűrés; 0 találatból visszaállítás; visszalépéskor nincs szűrővesztés |
| AC-03 | U1 / indítás | A kiválasztott cím/téma/mód marad a beállításban; nincs másik játékra vagy régi kérdésre néma átirányítás |
| AC-04 | U1 / folytatás | Általános témakártya új beállítást nyit; Folytatás pontosan a megfelelő, címkézett mentést állítja vissza |
| AC-05 | U1 / befejezés | Kör közben nincs véletlen új parti; megerősített kilépés és eredmény utáni új parti külön állapot |
| AC-06 | U2 / szerepek | 2/5/8 versenyző + külön TV (3/6/9 böngészőkörnyezet); a TV nem növeli a válaszra várók számát és nem kap helyet a pontversenyben |
| AC-07 | U2 / TV | 1024/1440/1920 és 4K nézet: kérdés + mind a négy teljes, telefonokkal egyező válasz, azonos A–D és sorrend; felfedésig nincs helyes jelölés |
| AC-08 | U2/U3 / válasz | Dupla/egyidejű ismételt beküldés egyszer számít; másik játékosként vagy nem hostként küldött művelet elutasítva |
| AC-09 | U2/U3 / idő | 15/30 mp-ben induláskor 1000-es maximum, félidőben 500; hibás/lejárt 0. Kliensóra, frissítés és hamis pont nem módosítja |
| AC-10 | U2/U3 / sorrend | Késleltetett korábbi körkérés elutasítva; következő kérdésre nem öröklődik választás/helyes jelölés; helyes megoldás API-n csak felfedéskor |
| AC-11 | U2/U3 / eredmény | Minden kliens felfedett köreinek pontjai egyeznek; holtverseny közös helyezés; TV nem versenyző |
| AC-12 | U2/U3 / kapcsolat | Vendég/host hálózatvesztés és újratöltés után saját tokennel helyes állapot; hostjog nem kerül másik játékoshoz; lejárt token/kód érthető hiba |
| AC-13 | U2/U3 / lobby és zárás | Késői csatlakozás elutasítva; 24 versenyzőnél 25. elutasítva; host lezárását minden kliens megkapja, egy vendég kilépése nem zárja a szobát |
| AC-14 | Kép/szavazás | Kép hibája érthető és nem leplez választ; helyi kép nélkül nincs óraindítás; online határidőt hiba nem hosszabbít. Szavazásnál nincs idő/pont/helyes válasz, passz egyszer számít |
| AC-15 | U4 / beszélgetés | Közelebb hozzád alapcsomagban mélység/körhossz, passz/lezárás; nincs pont vagy gépeléskényszer; a beszélgetés nem kerül tárolóba |
| AC-16 | U5 / takarás | Átadás, háttér, Esc, browser-back és BFCache után az előző személy választása rejtett, megnyitás explicit; félkész privát kiválasztás nem szivárog |
| AC-17 | U5 / eredménypolicy | Flörtradar alap és 18+, match, quiz és wish eredménye a külön megengedési táblát követi; egyéni nem/talán/passz nem válik közös igenné |
| AC-18 | U5 / határok | Bármelyik fél tiltása szűr; üres szűrés nem lazul fel automatikusan; Állj azonnal eltakar; 18+ állapot nem öröklődik a társasportálból |
| AC-19 | Adatmegőrzés | Frissítés/kilépés után privát körválasz nincs web storage-ban, hálózati payloadban, logban vagy history-ból visszaállított látható nézetben; engedélyezett közös lista csak opt-in alapján marad |
| AC-20 | Migráció | Régi támogatott mentések rögzített mintái, hibás JSON, túl új verzió, írási hiba és megszakítás kezelve; eredeti kulcs nem törlődik, ismétlés nem dupláz |
| AC-21 | Kompatibilitás | Mind a 35 játékleírás régi célja elérhető; még át nem emelt kör saját adapterrel folytatható; Kódnevek régi kód/kulcs és régi kvízszabály változatlan |
| AC-22 | Hozzáférhetőség | 320/375/390/430/768/1024/1440 px, fekvő tájolás, 200% szövegnagyítás, billentyűzet/fókusz, screen reader és reduced-motion ellenőrzött; szín mellett címke; hiba/állapot bejelentés nem folyamatos visszaszámlálás-zaj |
| AC-23 | Eszköz/feedback | Legalább 44 px-es interakciók, safe area és billentyűzet nem takar műveletet; hang tiltása néma, rezgés hiányában látható visszajelzés; támogatást és engedélyt nem ígérünk garantált hardverjelzésként |
| AC-24 | Kiadás | Telepített korábbi PWA-ból és friss böngészőből upgrade/offline/éles route/újraindítás vizsgálva; kizárólag tényleges teszt és deploy kap teljesített jelölést |

## Indulás előtti és kiadási kapuk

| Kapu | Döntés / függőség | A 2. fázis végén |
|---|---|---|
| QA-01 | A meglévő fix 400-as vizuális teszt javítása és célzott zöld futás | Nyitott, az audit szerint elavult elvárás; e fázis nem változtat tesztkódot |
| MERGE-01 | #127 tartalmi ág és main összeegyeztetése, mentési ID-k figyelembevételével | Nyitott; nincs automatikus merge vagy tartalomcsere |
| DATA-01 / PRIV-01 | Adatfajták, megőrzési és eredménypolicy, importmenet | Specifikálva; a migrátorok és privacy tesztek a 4–5. fázisban készülnek |
| IA-01 / FLOW-01 | 33 logikai képernyő, öt fő út, 35 játék lefedése | Specifikálva; megvalósítás nincs késznek jelölve |
| BACKEND-ROLE-01 | TV megjelenítő és versenyző szerverhiteles szétválasztása | Új szükséges API-képesség; R1 előtt implementálandó |
| BACKEND-CLOSE-02 | Jogosult lezárás és minden kliens által kezelt lezárt állapot | Új szükséges API-képesség; R1 előtt implementálandó |
| A11Y-01 / PERF-01 | Fizikai iPhone/Android/TV és mért betöltési/reakcióidő baseline | Későbbi valós mérés; nincs kitalált LCP/INP/CLS eredmény |
| RELEASE-01 | Régi útvonalak, mentések és cache visszaállítható átállása | Kiadás előtt teljesítendő; a mostani terv nem deploy |

## Átadási brief a 3. fázis vizuális tervezéséhez

A cél szerethető, egyedi játékklub és saját hangulatú Páros est. A két termék megosztja a kezelési szabályokat, de saját képi/typográfiai identitása lesz. Márkaszínként a korábban elvetett smaragdzöld nem alapirány. A kvíz négy élénk válaszszíne funkcionális jelrendszerként marad. Világos módban valóban világos felületek, sötét módban hangulatos mély színek és jól olvasható szöveg szükséges.

| Tervezendő képernyő | Kötelező változat |
|---|---|
| Társasest kezdőlap | 390 px és desktop; üres társaság + aktív mentés; világos/sötét |
| Katalógus és játékbemutató | Mobil; normál és 0 találat; hosszabb cím; 18+ jelölt csomag |
| Páros kezdőlap és pakli | Mobil; ajánló kihagyása; két eltérő csomagkorhatár |
| Beszélgetőkártya | Mobil; hosszú kérdés, passz és lezárás |
| Privát átadás és válasz | Mobil; fedett, nyitott, határlista, Állj és üres szűrés |
| Kvíztelefon | 390 px kérdés/válasz/küldés/várakozás/felfedés; 320 px szélsőeset |
| Kvíztévé és lobby | 1920×1080; kérdés+négy válasz, kép, felfedés; nappali/esti kontraszt |
| Közös állapotok | Kép-/kapcsolathiba, lejárt szoba, kilépés, importhiba; nagyított szöveg és reduced motion |

Minden képernyőn rögzítendő a normál, fókusz, aktív, letiltott, betöltési és hibaállapot, ahol releváns. Az illusztráció szöveg nélküli, a felirat HTML; kép nem nyúlhat és nem takarhat vezérlőt. A mozgás kikapcsolható. A tervezési anyaghoz fiktív nevek/válaszok és a meglévő assetek auditált jelöltjei használhatók.

## Következő megvalósítási sorrend

3. fázis: a fenti képernyőváltozatok és komponensállapotok vizuális kidolgozása. 4. fázis: kis statikus buildminta, közös keret, típusos szerződések és adatadapterek; közben QA-01/MERGE-01 rendezése és az új API-képességek. 5. fázis: kvíz + két páros mechanika teljes végigjátszása az AC-mátrix szerint. További játékok hullámai és végső publikus átállás ezután következnek.
