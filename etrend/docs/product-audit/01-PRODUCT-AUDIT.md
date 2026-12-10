# 01 – Termékaudit és pozicionálás

Audit fázis B. Dátum: 2026-12-10. Bizonyíték: a kód (`etrend/js`), az adatok (`etrend/data`), a repó dokumentumai (`etrend/docs/*.md`) és Playwright-képernyőképek (Chromium, 390 és 1440 px, friss, üres állapotú profil; `screenshots/positioning/`, mérések: `screenshots/positioning/measurements.json`). A versenytárs-összevetés külön: `06-COMPETITIVE-ANALYSIS.md`. Éles környezet nem érhető el, ezért az érettségi szint legfeljebb 4 (helyben igazolt).

## 1. Hogyan viselkedik ma a SPARHELT?

Hét lehetséges identitás, mindegyik a kódból és a képernyőből értékelve. „Uralom" = mennyire formálja az első élményt (a megnyitás utáni első kb. 2 képernyő).

| Identitás | Bizonyíték | Uralom az első élményben | Érettség (0–4) |
|---|---|---|---|
| **Receptböngésző / szerkesztői recepttár** | A kezdőlap első eleme egy fotós „Mai ajánlat" hero (`home.js:34-50`, `home-390.png`), alatta 6–7 szerkesztői sín (Neked ajánljuk, Gyors vacsorák, Világkonyhák, Szezon, Élmények, Új, Prémium menüsorok). A Receptek oldal fejléce „1000 RECEPT · 22 ORSZÁG", fotós országválasztó (`receptek-390.png`) | **Domináns** | 3: működik, de tartalmilag vékony (165/1000 fotó, átlag 2,7 lépés/recept) |
| Főzési élményplatform | Első CTA: „Főzés indítása"; teljes képernyős főzőmód nagy tipóval, időzítővel, hanggal (`cookmode-390.png`) | **Erős másodlagos** (az első CTA) | 3 |
| Étkezéstervező | Alsó tab #2, 7×4 rács, Nap/Hét/Hónap, „Töltsd ki a hetet" (`terv-390.png`) | Csendes: nem az első képernyőn | 3 |
| Kalóriaszámláló / követő | „Mai egyenleg" gyűrű+sávok a kezdőlapon (`home-1440.png`: jobb oszlop, első képernyőn; mobilon a hero alatt), Napló nézet (`naplo-390.png`) | Asztali nézeten **látható**, mobilon nem az első képernyőn; Fitnesz fókuszban nagyobb | 3 (nincs vonalkód, mikrotápanyag, trend) |
| Konyhamenedzsment | Konyha tab: következő étkezés, időzítők, hűtőkészlet, kamra (`konyha-390.png`) | Háttér | 2–3 (kamra/lejárat van, hely/ár nincs: `DESIGN-AUDIT.md`) |
| AI-asszisztens | A 4. tab, kiemelt accent-színnel (`nav.js:35`, `.tabbar-ai`), „Mit főzzek ma?" a gyorsgombok közt (`home.js:52`). A tartalom helyi szabálymotor (`ai-390.png`, `ai.js:1-2`) | **Vizuálisan kiemelt, valós képessége szerényebb** | 2 |
| Professzionális eszköz | „Professional Studio" a „Még" alatt és Profi fókuszmód; food cost táblázat (`pro-1440.png`) | Rejtett (a „Még" mögött) | 2–3 |

**Mi uralja az első élményt?** Az **inspirációs/szerkesztői receptböngésző**, főzés-indító CTA-val. A kalóriaszámláló nem az; a kezdőlap a Gasztro fókuszt tölti be alapból (`store.js` `focus: 'gasztro'`). A redesign dokumentum is ezt vállalja („a kezdőlap napi kalóriaadat, nem ihlet" mint régi hiba: `DESIGN-AUDIT.md`). A márka tartalmilag viszont még „sokat akar": 9 terület, 40+ útvonal (`UX-ARCHITECTURE.md`, `app.js:1044`), 5 kezdőlapi gyorsgomb, 4 fókuszmód.

### Észrevételek, amik a pozicionálást befolyásolják

1. **A termék ígérete és a README eltér.** A README első mondata még „Heti étkezéstervező magas fehérjetartalmú, alacsony szénhidráttartalmú receptekkel" (`README.md`), a UI a „SPARHELT" szerkesztői platform. A két identitás nem ugyanaz a termék. (Bizonyíték: README.md 1. sor vs. `home-390.png`.)
2. **A fókuszmódok mobilon láthatatlanok.** A Fitnesz/Háztartás/Profi váltás után a mobil első képernyő pixelre azonos a Gasztróval (`home-focus-fitnesz-390.png`, `home-focus-haztartas-390.png`, `home-focus-pro-390.png` vs `home-390.png`); a különbség csak a hero alatt. Négy „személyiség" ígérete a felhasználó számára nem érezhető a váltás pillanatában. (Asztali nézeten a jobb oszlop változik.)
3. **Nincs onboarding.** Induláskor 80 kg, férfi, 35 év, 178 cm, 2000 kcal, 2 fős háztartás (`store.js:19-26`); a Napló üres gyűrűvel és „2000 kcal maradt"-tal nyit (`naplo-390.png`); a Heti terv üres sorokkal (`terv-390.png`). A személyre szabás nem indul el, ezért a „Neked ajánljuk" ma a kamra/szezon/kedvenc alapján rangsorol, ami üres profilnál majdnem fix lista (`home.js:25-31`: a `ratio` mind 0, a sorrend az azonosítóra esik vissza). **INFERRED**: friss felhasználónál a „Neked ajánljuk" nem személyes.
4. **Egyenetlen mélység.** A fő folyamatok (Kezdőlap, Receptek, Recept, Főzőmód, Terv, Táplálkozás, Konyha) kidolgozottak; a stúdiók közül sok egysoros sablon: Coffee Lab (formázatlan szöveglista, `coffee-390.png`, `app.js:1038`), Kitchen Academy – három `<details>` (`app.js:1039`), Shopping Optimizer – három link (`shoppingoptimizer-390.png`, `app.js:1040`), Food Match – 30 jelölőnégyzet (`foodmatch-390.png`, `app.js:1007`), Home Bar – italalap-jelölők (`app.js:1005`), BBQ/Street/Dessert/Family – ugyanaz a `studioList` regexszűrővel (`app.js:1028-1035`). A `PREMIUM-AUDIT.md` ezeket „Részleges"-nek is jelöli. Prémium-pozicionálásnál ezek hiteltelenítik a „Prémium" jelzőt.
5. **Teljesítmény/hossz mobilon (mért):** Bár 111 189 px, Akadémia 82 013 px, Profil ~45 000 px, Kamra ~46 000 px oldalmagasság 390 px-en (`measurements.json`), vagyis a teljes lista egyszerre kirenderelődik. Egyéb audit-szál (teljesítmény) részletezheti; itt a prémium-érzet és a használhatóság miatt szerepel.
6. **Tartalmi bizalom:** a receptfotók „hasonló ételt mutatnak, nem pontosan az itteni recept szerint készültet" (`README.md`), egy hero-kép kék műanyag háttérrel (`home-390.png`). A fotók licenc szempontból rendben vannak (forrásmegjelöléssel), minőség- és stílusegységben nem prémium.
7. **Az AI-címke kockázat.** Tab-pozíció és accent kiemelés ígér, a szöveg viszont őszintén kimondja: helyi receptmotor (`ai-390.png`). A hang jó (`BRAND-IDENTITY.md`: „ha helyi szabálymotor, kimondjuk"), de a hierarchia nagyobbat ígér.
8. **Megtartási horog nincs.** Nincs értesítés, streak, heti összegzés, emlékeztető (kódban keresve: nincs; `grep onboard|üdv|welcome` üres). A naplózás és a terv az egyetlen természetes visszatérési ok.

### Erősségek (ellenőrizve)

- Egységes, saját arculat: S-láng monogram, tűz-akcent + sötét tinta, Light/Noir tokenek, kontrasztellenőrzés (`BRAND-IDENTITY.md`, `VISUAL-QA.md`).
- Nagy, olvasható főzőmód; a lépéshez kapcsolt alapanyag, időzítő, felolvasás (`cookmode-390.png`).
- Adatmélység: 1000 recept, makrók az alapanyagokból számolva, 1000 alapanyag, 600 ital; teszt: `node --test etrend/tests/*.test.mjs` → 29/29 sikeres (ebben az auditban futtatva).
- Magyar nyelv, tegező hang, helyi szezonalitás (`offers.js`), adatok a készüléken (`nav.js` oldalsáv-lábjegyzet).
- Prémium kártyakezelés: fotó + konyha + idő + makrók egy kártyán (`receptek-390.png`).

## 2. Pozicionálási javaslat (PROPOSED)

**Állítás (egy mondat):**
> **A SPARHELT a magyar otthoni konyha tűzhelye: szezonális receptek, heti terv és vezetett főzés, a tápanyagokat is számon tartva, minden adatod a saját készülékeden.**

Kerülendő változat: „minden egy helyen" – a termék legnagyobb kockázata éppen az, hogy mindent akar (lásd 1. pont, 4. észrevétel).

### Közönség

| | Ki | Miért |
|---|---|---|
| **Elsődleges** | Magyar, 28–45 éves, otthon főző felhasználó, aki *tudatosan eszik* (fehérje/kalória fontos), de nem kalóriafetisiszta; heti 3–5 alkalommal főz, vásárlást tervez | A tartalom (fehérjedús receptek, makrók alapanyagból), a fókusz alapja (Gasztro + Fitnesz), a README eredeti szándéka egyezik |
| **Másodlagos** | Kétfős háztartás/pár; „hétvégi élményfőző" (Date Night, vendégmenü) | A vendégmenü-, országmenü-, Date Night- és bevásárlás-skálázó funkciók ezt szolgálják |
| Későbbi / nem cél most | Professzionális (food cost) és Bár-rajongó mint külön kör | A Professional és a Bár külön terméktörténet; most a fókuszt zavarják |

### Fő problémák, amiket megoldunk

1. „Mit főzzek ma, hogy beleférjen a céljaimba és ne kelljen sokat vásárolni?" (ajánlat + kamra + makró)
2. „Hogyan lesz a heti tervből egyetlen, rövid bevásárlólista?" (terv → lista kamra-levonással)
3. „Hogyan főzzem meg végig stresszmentesen?" (főzőmód, időzítők)
4. „Nem akarom, hogy az étkezési adataim felhőbe menjenek." (helyi tárolás)

### Értékajánlat

Egyetlen ajánlatból indulva a vacsora a lista és a főzés lépéseit is végigvezeti, a makrókat pedig automatikusan számolja – magyar alapanyagokkal, szezonnal, regisztráció nélkül, offline is.

### Differenciáló képességek (vállalható, bizonyítható)

| Képesség | Bizonyíték | Megjegyzés |
|---|---|---|
| Recept → főzőmód → napló egy láncban | `cookmode-390.png`, `PREMIUM-AUDIT.md` #31 | Valódi differenciáló; a lépéstartalmat mélyíteni kell |
| Alapanyagból számolt makrók, kizárások/allergének | `README.md` Az adatokról; `PREMIUM-AUDIT.md` #6 | Ellenőrzött |
| Kamra szerinti rangsor, szezonalitás | `home.js:25-31`, `offers.js` | Üres profilnál nem látszik |
| Adatvédelem: minden helyben, offline PWA | oldalsáv-lábjegyzet, `README.md` | A felhőszinkron éles tárolója nincs bekötve (`PREMIUM-AUDIT.md` #28–29) |
| Magyar nyelv és konyha | adatok (mért, 1000 recept): `magyar` 51 recept (5,1%), a Fitnesz 328, Olasz 67, Francia 51, Görög 43 | Hazai ízlésre szabott tartalom növelendő |

Nem differenciáló (ne hirdessük): „AI-séf" mint generatív AI (helyi szabálymotor), „Professional Studio" mint üzleti eszköz, 40+ funkció száma.

### Napi és heti visszatérési okok (PROPOSED, jelenleg részben hiányzik)

| Gyakoriság | Ok | Állapot |
|---|---|---|
| Napi | „Mit főzzek ma?" ajánlat (hero) → Főzés indítása | Van; személyre szabás hiányzik (onboarding) |
| Napi | Egykoppintásos naplózás a tervből, víz | Van |
| Napi | Időzítők főzés közben | Van |
| Heti | Heti terv kitöltése + bevásárlólista (vasárnap este) | Van; nincs emlékeztető |
| Heti | Szezonális válogatás / Magazin friss szám | Van statikusan; „heti frissülés" nincs |
| Heti | Heti összegzés (kcal, fehérje, költség a terv alapján) | **Hiányzik** |

### Hosszú távú megtartás (PROPOSED, a bizonyítható alapra építve)

1. **Személyes receptkönyv**: kedvencek, saját ételek, saját fotók, importált receptek (már van helyben); a felhasználó adata növekvő érték.
2. **Tanuló ajánló**: „nem kérem többet", „kedvencem" visszajelzés a rangsorba.
3. **Háztartás-szinkron** (a kód kész; a tároló bekötése hiányzik): közös lista és terv a párral, a termék természetes hálózati hatása.
4. **Heti ritmus**: vasárnapi tervezés → hétközi főzés → heti összegzés.
5. **Szezonális naptár** és „mi van a hűtőben" lejárat-figyelmeztetés (alap kész).

Nem javasolt: streak-gamifikáció, bónuszpontok (ellentétes a nyugodt márkahanggal).

## 3. Mit tegyen a termék (nem fejlesztési terv, csak irány)

Elv: nem több funkció, hanem kevesebb, mélyebb.

1. **Egy első élmény, egy ígéret**: 3 kérdéses onboarding (cél, étrend/allergia, háztartás létszám) a meglévő profil-mezőkre; után a hero valóban személyes.
2. **Magfolyamat kiemelése**: Felfedezés → Terv → Főzés → Napló; ez a négy tab. Az AI-séf a „Mit főzzek ma?" gyorsparancsként éljen a Felfedezésben, ne külön accent-színű tab, amíg nincs generatív szerver.
3. **A „Még" mögötti területek visszametszése**: Élmények, Bár, Akadémia, Pro, Közösség közül azokat érdemes felnőtt termékként megtartani, amelyekhez van valódi tartalom (Élmények/országmenük, Bár), a többit „Hamarosan"/egyesített helyre vinni. A vékony stúdiók (Coffee Lab, Shopping Optimizer, Food Match, Academy) ne legyenek elsődleges menüpontok, amíg nem egyenértékűek a Receptekkel.
4. **Tartalmi prémiumszint**: a hero-ba és a sínekbe csak válogatott, egységes fotók (a 165-ből a legjobb 40–60); a receptlépések mélyítése (átlag 2,7 lépés).
5. **README és app ugyanazt mondja** (lásd 1. pont, 1. észrevétel).

## 4. Nem ellenőrizhető / korlátok

- Éles környezet, valós felhasználói adat, mérőszámok (retention, konverzió): nincs (BLOCKED – nincs elérhető analitika és éles URL). A visszatérési okok és megtartási javaslatok PROPOSED, nem mért adatra épülnek.
- A közönségmeghatározás tervezői hipotézis (INFERRED a README-ből, a tartalomból és a kódból); felhasználói interjú/kutatás nem történt.
- A versenytársak élő vizsgálata BLOCKED (hálózat); lásd `06-COMPETITIVE-ANALYSIS.md` 0. szakasz. A „DOCUMENTED_ONLY" állítások hatással lehetnek a „differenciálás" fejezetre, ezért az nem végleges.
- A magyar konyha csak 51/1000 recept (5,1%): a „magyar otthoni konyha" állítás tartalmi fedezete ma gyenge, a katalógus súlypontja a Fitnesz (328) és a nemzetközi konyhák.
- Valódi mobileszközön (iOS/Android) nem teszteltem; csak Chromium/Playwright.
- A képernyőképek 1 dpr-es, friss (üres) profilú állapotot mutatnak; kitöltött profil/kamra/napló esetén a nézetek eltérhetnek.

## 5. Bizonyíték-index

Képernyőképek (`screenshots/positioning/`): `home-390/1440`, `home-focus-{fitnesz,haztartas,pro}-390`, `receptek-*`, `recept-*`, `cookmode-390`, `terv-*`, `naplo-*`, `konyha-*`, `ai-*`, `elmeny-*`, `bar-*`, `akademia-*`, `pro-*`, `kozosseg-*`, `premium-*`, `profil-*`, `kamra-*`, `coffee-*`, `academy-*`, `homebar-*`, `shoppingoptimizer-*`, `foodmatch-*`, `datenight-*`. Mérés: `measurements.json`. Kód: `js/ui/views/home.js`, `js/ui/nav.js`, `js/ui/app.js:1005-1044`, `js/ui/store.js:19-26`, `js/ui/views/ai.js:1-2`. Dokumentumok: `docs/UX-ARCHITECTURE.md`, `DESIGN-AUDIT.md`, `BRAND-IDENTITY.md`, `PREMIUM-AUDIT.md`, `REDESIGN-RELEASE.md`, `README.md`.
