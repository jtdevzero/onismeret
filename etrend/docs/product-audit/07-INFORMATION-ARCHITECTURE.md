# 07 – Információs architektúra, személyek, Jobs-to-be-Done és navigációs modellek (D fázis, navigációs rész)

Kapcsolódó dokumentum: `03-UX-AUDIT.md` (navigáció-audit, modul-konszolidáció, 25 munkafolyamat, mikroszöveg). Itt a **javaslatok** (PROPOSED) és a hipotetikus személyek szerepelnek; az állítások a `03` bizonyítékaira épülnek. Jelölések: VERIFIED / INFERRED / PROPOSED / NOT_VERIFIED / BLOCKED.

## 1. Kiindulópont: amit az audit igazolt

- 41 `ROUTES`-kulcs + `#/recept/<id>`; 9 terület + Profil, mobilon 4 tab + „Még” (`nav.js`). Az elérés legfeljebb 3 koppintás, tehát a baj nem a mélység (VERIFIED, `crawl.json`).
- **A katalógus (Receptek) mobilon nem tab** és nem „Még” csempe (N1); **mobilon nincs terület-almenü** (N2); **16–17 vékony stúdió-útvonal** önálló menüpontként (N3); a menü-, cím- és h1-nevek nem egyeznek (N4); **két időzítő-rendszer** (N5); **zsákutcák** (N6–N8) – lásd `03` 2.5.
- Az IA **konfiguráció-vezérelt**: a tab-sáv, az oldalsáv, a „Még” lap és a Funkciótérkép egyetlen `AREAS` tömbből épül (`nav.js:6-28`), tehát a szerkezet olcsón átalakítható; a teszt (`tests/browser.cjs`) ~70 route-hivatkozást használ, ezért **alias/átirányítás kell** a mélylinkekhez.
- Van egy meglévő személyre szabási mechanizmus: a kezdőlap **fókuszmódja** (Gasztro, Fitnesz, Háztartás, Profi; `home.js:14`, `S.focus`), ami a widgeteket cseréli. Ez a C modell alapja.
- A termék **szerver nélküli, helyi adatú** (localStorage; nincs analitika), tehát használati adat alapján tanuló/adaptív navigáció jelenleg nem építhető (INFERRED).

## 2. Tervezési elvek (PROPOSED)

1. **Feladat, nem modul:** a menüpont azt nevezze meg, amit a felhasználó csinál („Terv”, „Készlet”), ne a funkciócsomag márkanevét („Smart Fridge”, „Budget Chef”).
2. **Egy fogalom, egy hely:** készlet, napló, lista, időzítő, gyűjtemény – mind egy forrás.
3. **Szűrő, nézet, kontextuális művelet előbb, mint új oldal.**
4. **Minden tab-szintű belépő mobilon és asztalon azonos** (az asztali oldalsáv ne tudjon többet, mint a mobil).
5. **Nincs zsákutca:** minden befejezett folyamat felajánlja a természetes következő lépést (főzés → napló; lista üres → terv).
6. **Mélylinkek megmaradnak** (átirányítás), a `PWA` és az offline működés változatlan.

## 3. Személyek (HIPOTÉZIS, nem kutatásból)

Forrás: a termék saját fókuszmódjai (Gasztro, Fitnesz, Háztartás, Profi), a meglévő modulok és a `01-PRODUCT-AUDIT.md` pozicionálási javaslata. Felhasználókutatás nem készült: **minden személy NOT_VERIFIED hipotézis**, interjúval/teszttel validálandó (külön feladat).

| ID | Hipotetikus személy | Fő cél | Gyakori modulok | Mi zavarhatja (az audit alapján) |
|---|---|---|---|---|
| P1 | **Mindennapi tervező** (pár vagy család, 2–4 fő, heti rutin) | Heti terv + lista, kevés döntés | Terv, Lista, Kamra, Főzési mód | A terv sablon-jellege (N9), a lista belépők sokasága, 2,25 adag magyarázat nélkül |
| P2 | **Fitnesz-/makrókövető** | Fehérje, kalória, napló | Napló, Receptek szűrők, Terv | A napló négy neve, gyors bevitel makró nélkül, szűrők alapból összecsukva |
| P3 | **Spórolós háztartásvezető** | Olcsóbb bevásárlás, maradékfelhasználás | Lista költség, Kamra, Budget/Leftover | Három külön „olcsó” felület, nincs bolti ár/akció adat (becsült árak) |
| P4 | **Vendéglátó hobbiszakács** | Vendégvacsora, koktél, buli | Országmenük, Vendégmenü, Bár | Az Országmenük nem tab/Még; Date Night/Restaurant at Home nem ment |
| P5 | **Kezdő/tanuló** | Technikák, biztos recept | Akadémia, Főzési mód, Alapanyag-info | Nincs lépés-szintű tipp; AI-séf elvárás-eltérés |
| P6 | **Profi / mikrovállalkozó** | Food cost, allergénmátrix, adatlap | Professional | Beszállítói árlista és árhistorika nincs (a felület ezt maga mondja) |

## 4. Jobs-to-be-Done és cél-útvonalak

„Ma” = mért/forrásból számolt koppintás a kezdőlaptól (`03` 2.4, `crawl.json`); „Cél” = a javasolt A modellben (7. szakasz). A „Hiányzó funkció” az audit során észlelt hiány, nem fejlesztési terv.

| # | JTBD | Belépési pont ma | Lépés ma | Súrlódás (bizonyíték) | Hiányzó funkció | Cél-útvonal (A modell) | Cél lépés |
|---|---|---|---|---|---|---|---|
| J1 | **Ma este mit főzzek?** | Kezdőlap hero; gyorslink „Mit főzzek ma?” (AI) | 1 (hero főzés) / 2–3 (AI) | A hero napszak+kamra+szezon szerinti 1 ajánlat; „Másik” +1; a gyorslink csak kitölti a mezőt (wf19) | Paraméterezhető ajánlás (idő, fő, kamrából) | **Ma**: 3 ajánlat + chipek (Gyors, Kamrából, Olcsón); „Főzés indítása” | 1–2 |
| J2 | **Ami otthon van** | Gyorslink „Hűtőm”; Konyha | 1 + 2 / tétel | 1000 jelölőnégyzet, 45 774 px; nincs tömeges bevitel; „Ebből főzhetsz” hiányzó fő alapanyaggal (wf10) | Alapkészlet-sablon, mennyiség-alapérték, lejárat szerinti ajánlás | **Konyha → Készlet** (sablon + keresés) → „Ebből főzhetsz” (csak ha a fő alapanyag megvan) | 2 + bevitel |
| J3 | **Heti terv** | Tervezés tab | 2 | Jó (1 koppintásos kitöltés, wf08); a terv sablon (nap, nem dátum), az „Új hét” rejtett a „Műveletek” alatt | Dátumos hetek; terv → lista folytatás gomb | **Terv → Hét** → „Töltsd ki” → „Tovább a listára” | 2 + 1 |
| J4 | **Olcsóbb bevásárlás** | Lista; Budget Chef; Shopping Optimizer | 3–4 | Három helyen szétszórt költség; árak becsültek, nem boltiak (`costPanel` szövege) | Olcsóbb helyettesítés javaslat a listán; bolti ár/akció (adat nincs: BLOCKED/NOT_VERIFIED) | **Terv → Lista → Költség** panel + „Olcsóbb váltás” kontextuális művelet | 2–3 |
| J5 | **Vendégvacsora** | Kezdőlap „Prémium menüsorok” → Országmenük; Élmények → Date Night | 5 (Országmenü), + 2 átfedő eszköz | Nincs tab/Még belépő; Restaurant at Home nem ment; Date Night 2 link (wf17) | Esemény (dátum, vendéglista), egységes ital+étel vendégszám | **Még → Vendégek → Vendégvacsora** (sablonok: Date Night, Italos est) | 3 + 3 |
| J6 | **Technika tanulása** | Még → Akadémia | 2 | 8 lecke + enciklopédia; a lépés mellett nincs tipp; Kitchen Academy árva duplikátum | Lépés-szintű „Technika” hivatkozás; haladáskövetés receptekhez | **Még → Tanulás**; **recept lépés → „Technika”** kontextuális | 2 / 1 |
| J7 | **Több étel egyszerre** (menetrend) | Meal Prep; AI „timeline” kártya | 2 | Meal Prep csak összesít; az AI időtengelye egy receptre szól; főzési mód 1 receptre | Többrecepetes párhuzamos ütemterv + közös időzítők | **Terv → „Mai főzés” egyesített ütemterv** (új funkció), **globális időzítők** | – |
| J8 | **Koktél a meglévő alapanyagokból** | Még → Bár → Home Bar | 3 | A Home Bar külön `barStock`, nem a Készlet; nem normalizált italalap-lista (wf18) | Készlet-integráció, hozzávaló-szintű egyezés | **Még → Italok → „Amiből kikeverhetem”** (Készletből) | 3 |
| J9 | **Mit eszem** (követés) | Kezdőlap „Mai egyenleg”; Még → Táplálkozás | 1–6 | Négy név; 1000 elemű receptválasztó; gyors bevitel makró nélkül; „Kész” után nincs naplózás (wf14, wf15) | Kereshető választó; „Megettem” a főzés végén | **Ma → Mai egyenleg → Hozzáadás**; **Terv → Napló** | 2 |
| J10 | **Új konyha felfedezése** | Kezdőlap „Világkonyhák”; Országmenük; Gasztroútlevél | 1–2 | A Gasztroútlevél kézi jelölés, semmihez nem kötött; országmenü külön a katalógustól | „Még nem próbált konyha” ajánlás, automatikus bejárt-jelölés | **Receptek → Konyhák** (bejárt/nem bejárt jelzéssel) | 2 |

## 5. Navigációs modellek

Mindhárom modell megtartja: a PWA-t, a hash-útvonalakat, az offline működést, az adatmodellt (`S`), az átirányítással kezelt mélylinkeket. A sitemapok a **cél-szerkezetet** mutatják; `→` = ide kerül a mai oldal.

### A modell – Fogyasztó-központú (feladat-alapú tabok)

**Elv:** öt tab a hétköznapi feladatok nyelvén; a szakosodott modulok szűrőként, nézetként és kontextuális műveletként a tárgyuknál élnek.

```
Ma  (#/)
  Mai ajánlat · Főzés folytatása · Mai terv · Mai egyenleg (+ gyors naplózás) · Lejáró készlet · Kérdezd a séfet
Receptek  (#/receptek)
  Keresés + szűrők; előbeállítások: Gyors · Olcsón (→Budget Chef) · Kamrából (→Leftover) · Szezon · Fehérje
  Kollekciók: Grill (→BBQ) · Reggeli · Utcai étel · Desszert · Családi · Szószok (→Sauce Library)
  Konyhák (→Országok, Gasztroútlevél: bejárt/nem bejárt)
  Gyűjtemények (→Kedvencek + Szakácskönyvek)
  Recept (#/recept/<id>): Főzés · Tervbe · Listára · Naplóba · Gyűjteménybe · Hasonló (→Remix) · Technika · Ital
Terv  (#/terv)
  Hét (Nap · Hét · Naptár) · Lista (+Költség, +Heti előkészítés→Meal Prep, →Shopping Optimizer) · Napló
Konyha  (#/konyha)
  Készlet (kamra+hűtő; Ebből főzhetsz →Leftover) · Főzés / Időzítők (egy szolgáltatás) · Saját étel (→Tányér)
Még  (#/meg)
  Vendégek: Vendégvacsora (→Országmenük, Vendégmenü, Date Night, Restaurant at Home, Food Match) · Bulikalkulátor
  Italok: Itallap · Házi bár · Kávék
  Tanulás: Leckék · Alapanyag-ismertető
  Profi eszközök (→Professional)  ·  Séf (AI) + Szerveres stúdió (amíg nincs bekötve: rejtve)  ·  Magazin  ·  Minden funkció (→Funkciótérkép)
Appbar: Globális keresés · Téma · Profil (Háztartás, Célok, Kizárások, Megjelenés, Biztonsági mentés, Szinkron →Közösség)
```

- **Mobil:** alsó tab-sáv Ma · Receptek · Terv · Konyha · Még; **szegmentált belső almenü** a Terv (Hét/Lista/Napló) és a Konyha (Készlet/Időzítők/Saját étel) tetején (N2 megoldása); a „Még” lap csoportosított lista, nem 9 egyforma csempe.
- **Asztal:** bal oldalsáv ugyanazzal az 5 elemmel + a Még csoportjai nyitva; jobb oldali sáv (időzítők, folytatás).
- **Előnyök:** a Receptek visszakerül tabra (N1); minden JTBD ≤ 3 koppintás; a 41 útvonalból 17 vékony stúdió beolvad; kis változtatás a konfigurációban (`AREAS`); egyezik a meglévő mentális modellel (Felfedezés/Tervezés/Konyha).
- **Hátrányok:** a „Séf” (AI) kikerül a tab-sávból (kevesebb kiemelés; a stratégiai szerepét a „Kérdezd a séfet” belépő a Ma képernyőn és a keresésben tartja); a „Még” továbbra is tartalmaz elrejtett funkciókat; a Vendégvacsora egyesítése tartalmi munka.
- **Migrációs bonyolultság: alacsony–közepes.** Config-átrendezés (`nav.js`), `#/meg` hub, mobil almenü-komponens, ~25 route átirányítás/alias; a stúdiók → kollekciók (szűrő-előbeállítás); `tests/browser.cjs` route-hivatkozásai aliasokkal változtatás nélkül futnak.

### B modell – „Konyha-OS” (moduláris munkaterület)

**Elv:** a kezdőlap egy konfigurálható „Konyhapult” (a Konyha jelenlegi bento-ja általánosítva), moduláris „alkalmazásokkal” és közös szolgáltatásokkal (időzítők, keresés/parancspaletta, háztartás, szinkron, értesítések).

```
Pult (#/)  – widgetek: Ma, Terv, Készlet, Lista, Időzítők, Napló, Ajánló (átrendezhető)
Modulok: Főzés · Terv · Készlet · Vásárlás · Étkezés(Napló) · Vendégek · Bár · Tanulás · Profi
Szolgáltatások (dock): Időzítők mini-sáv · Parancspaletta/Keresés · Háztartás · Szinkron/Mentés · Értesítések
```
- **Mobil:** tabok Pult · Főzés · Terv · Készlet · Szolgáltatások (≡), a modulok „launcher” rácsban; **asztal:** többpaneles munkaterület (terv és lista egymás mellett, jobb oldali dock).
- **Előnyök:** a közös szolgáltatások (időzítők, készlet) természetes helyet kapnak; skálázódik új modulokhoz; a haladó/profi felhasználónak hatékony (parancspaletta, split view).
- **Hátrányok:** a kezdő felhasználónak magas a kognitív terhelés, az „OS” metafora és a widget-testreszabás új fogalmakat vezet be; újraépítené a mai „minden modul” burjánzást (N3), ha nincs szigorú modulkapu; az adatréteg ma egyetlen `S` objektum, a „szolgáltatás”-absztrakció mögött nincs plusz érték, amit A ne érne el kisebb költséggel (INFERRED).
- **Migrációs bonyolultság: magas.** Új shell (dock, widget-layout, konfiguráció-tárolás az `S`-ben), parancspaletta, többpaneles asztali elrendezés, teljes tesztátírás; a sémamigráció (`etrend.v1`) a widget-konfiguráció miatt bővül.

### C modell – Adaptív / célvezérelt

**Elv:** a kezdőképernyő célokat kínál („Mit szeretnél ma?”), mindegyik végigvezetett folyamat a megosztott motorokon; a tabok kevesek, a navigáció a célhoz és a kontextushoz igazodik (fókusz, napszak, van-e terv/készlet).

```
Cél (#/) – Ma főzök · A hűtőből · Heti terv · Olcsón · Vendégek jönnek · Tanulok · Mit eszem · Új konyhát próbálok
   (mindegyik: 2–4 lépéses vezetett folyamat → eredmény: recept / terv / lista / menü)
Receptek · Terv · Készlet · Én (Profil, Háztartás, Napló, Mentés)
Minden funkció (teljes lista, keresés)
Adaptáció: fókusz (Gasztro/Fitnesz/Háztartás/Profi) átrendezi a célokat; napszak szerinti első cél; „Folytatás” kártya
```
- **Mobil:** tabok Cél · Receptek · Terv · Készlet · Én; **asztal:** oldalsáv + a Cél képernyő nagy kártyákkal.
- **Előnyök:** a JTBD-vel szinte 1:1 egyezik; a legkevesebb döntés az új felhasználónak (az onboarding-hiány, wf01, natívan megoldódik); a meglévő fókuszmód és `heroPicks` motor alapja; a megosztott motorok (AI-intentek) kézenfekvően használhatók.
- **Hátrányok:** nyolc új, vezetett folyamatot kell megtervezni és tesztelni (a mai app ezekből csak az AI-intenteket tartalmazza); a tapasztalt felhasználó gyorsútjai rejtettebbek; az adaptív átrendezés kiszámíthatatlanná teheti a navigációt (tanulhatóság, hozzáférhetőség); **használati adat nincs** a hangoláshoz (nincs analitika, helyi adat – INFERRED), így a szabályok találgatásra épülnének.
- **Migrációs bonyolultság: közepes–magas.** A navigáció átépítése kicsi, de a célfolyamatok új tartalmi/UX munkát igényelnek; a tesztek jelentős része új.

### 5.4 Összehasonlítás

Értékelés (gyenge / közepes / erős), indoklással – pontszámot szándékosan nem adok (nincs mérési alap):

| Szempont | A Fogyasztó-központú | B Konyha-OS | C Adaptív/célvezérelt |
|---|---|---|---|
| Felfedezhetőség (N1–N3 megoldása) | **Erős**: Receptek tab, almenü, vékony stúdiók beolvadnak | Közepes: launcher rács, de sok „modul” marad | Erős a célokon át, gyenge a nem célhoz kötött funkcióknál |
| JTBD lépésszám | Erős (≤ 3) | Közepes | **Erős** (2–3, vezetett) |
| Tanulhatóság kezdőknek | Erős (ismert fogalmak) | Gyenge–közepes | Erős |
| Haladó/profi hatékonyság | Közepes | **Erős** | Gyenge–közepes |
| Skálázhatóság új modulokhoz | Közepes | **Erős** | Közepes |
| Konzisztencia (egy fogalom, egy hely) | Erős | Erős | Közepes (folyamat vs. oldalak) |
| Migrációs költség | **Alacsony–közepes** | Magas | Közepes–magas |
| Kockázat | Alacsony | Magas (új fogalmak, burjánzás) | Közepes (hangolás adat nélkül) |
| Illeszkedés a mai kódhoz | **Nagyon jó** (`AREAS`, szegmentált vezérlők, `COLLECTIONS`) | Rész (a Konyha bento) | Rész (`FOCUS`, `heroPicks`, AI-intentek) |

### 5.5 Ajánlás

**A modellt ajánlom, az alábbi két beépítéssel:** (1) a B-ből **egyetlen közös időzítő-szolgáltatás + globális mini-sáv** (a 3. szakasz 7. sor és wf13 súlyos hibája miatt, ez modelltől független), (2) a C-ből a **célvezérelt „Ma” képernyő** (gyors célcsipek: Gyors, Kamrából, Olcsón, Vendégek) és a meglévő fókuszmód súlyozása, de **nem** külön adaptív navigációként.

Bizonyítékok az ajánláshoz:
- Az audit főbb hibái (N1 Receptek nem tab, N2 mobil almenü hiánya, N3 16–17 vékony oldal, N4 elnevezések) **szerkezeti/elnevezési** természetűek, amit az A modell közvetlenül kezel; a mélység már ma is ≤ 3 koppintás (VERIFIED).
- Az **A modell migrációs költsége a legkisebb**, mert az IA egyetlen konfigurációból épül, és a mélylinkek aliasolhatók (VERIFIED forrásból).
- A **B modell** értéke (közös szolgáltatások) A-ban is megvalósítható, a költsége (új shell, widget-rendszer) viszont nagy; a „modul” szemlélet a mai problémát (burjánzó stúdiók) erősítené.
- A **C modell** hatékonysága használati adatra és vezetett folyamatokra épülne; **ma nincs mérés** (helyi adat, nincs analitika), így a hangolás alapja nincs (INFERRED); a fókuszmód viszont már létezik, így a C előnyének nagy része A-n belül, kis költséggel elérhető.
- A személyek közül (P1–P6, hipotézis) az A modell a leggyakoribb JTBD-ket (J1, J3, J9) szolgálja ki 1–2 koppintással; a P6 (profi) a „Még → Profi eszközök” belépővel, a fókuszmódban kiemelve.

Korlát: az ajánlás **nem felhasználói teszten alapul** (NOT_VERIFIED); javasolt validálás: kártyaosztás + fa-teszt (tree test) a 5.5 sitemapon, majd az `e2e.cjs` 25 munkafolyamatának újrafuttatása regresszióként.

## 6. Régi → új útvonaltérkép (A modell, PROPOSED)

| Mai útvonal | Új hely | Mód |
|---|---|---|
| `#/` | Ma | marad |
| `#/receptek`, `#/recept/<id>` | Receptek | marad (tab lesz) |
| `#/szezon` | Receptek → kollekció „Szezon” | alias |
| `#/menuk`, `#/vendegmenu/<o>` | Még → Vendégek → Vendégvacsora | alias |
| `#/etterem` | Vendégvacsora → szabad összeállítás | alias, oldal megszűnik |
| `#/datenight` | Vendégvacsora → Date Night sablon | alias, oldal megszűnik |
| `#/foodmatch` | Vendégvacsora → Közös választás | alias |
| `#/elmeny` | Még → Vendégek (hub) | alias |
| `#/bbq`, `#/breakfast`, `#/street`, `#/dessert`, `#/family`, `#/sauces` | Receptek → kollekciók | alias (szűrő-előbeállítás) |
| `#/budgetchef` | Receptek → előbeállítás „Olcsón” + Lista költségpanel | alias |
| `#/leftover` | Konyha → Készlet → „Ebből főzhetsz” | alias |
| `#/remix` | Recept → „Hasonló receptek” | alias |
| `#/gasztro` | Receptek → Konyhák (bejárt jelzés) | alias |
| `#/terv` | Terv → Hét | marad |
| `#/lista`, `#/mealprep`, `#/shoppingoptimizer` | Terv → Lista (+ Előkészítés nézet) | `lista` marad; a másik kettő alias |
| `#/naplo` | Terv → Napló | marad |
| `#/konyha` | Konyha | marad |
| `#/kamra` | Konyha → Készlet | alias |
| `#/idozitok` | Konyha → Időzítők + globális mini-sáv | marad |
| `#/tanyer` | Konyha → Saját étel | alias |
| `#/ai`, `#/online` | Még → Séf (AI) / Szerveres stúdió | alias; a Szerveres rész rejtve, amíg nincs szerver |
| `#/bar`, `#/homebar`, `#/coffee` | Még → Italok | `bar` marad; kettő alias |
| `#/akademia`, `#/academy` | Még → Tanulás | `academy` megszűnik, átirányít |
| `#/pro` | Még → Profi eszközök | marad |
| `#/kozosseg` | Profil → Háztartás és szinkron | alias |
| `#/szakacskonyvek` | Receptek → Gyűjtemények | alias |
| `#/profil`, `#/premium` | Profil; Még → Minden funkció | marad |

## 7. Javasolt bevezetési sorrend (PROPOSED, kockázat szerint)

1. **Hibajavítás és elnevezés** (nincs szerkezeti kockázat): üres lista link (`app.js:797`), keresés-ikon fókusza, AI gyorslink automatikus futtatása, egyezés nav/title/h1 között, angol címkék magyarítása (`03` 5. szakasz).
2. **Nav-átrendezés:** Receptek tab, `#/meg` hub, szegmentált belső almenü a Terv és a Konyha tetején, csoportosított „Még” lap; aliasok.
3. **Közös időzítő-szolgáltatás** + globális mini-sáv, hang/rezgés a lejáratkor.
4. **Stúdiók → kollekciók/előbeállítások**, `#/academy`, `#/shoppingoptimizer`, `#/remix` kivezetése átirányítással; holt `viewPremiumLab` törlése.
5. **Vendégvacsora egyesítés** (Országmenük + Vendégmenü + Date Night sablon + Bulikalkulátor megosztott vendégszám).
6. **„Ma” képernyő** célcsipekkel, Folytatás és Mai terv kártyákkal; onboarding (kik főznek, mit kerülsz).
7. **Mérés és validálás:** fa-teszt, 25 munkafolyamat újrafuttatása, célmutatók.

Célmutatók (PROPOSED, mérhetők a meglévő szkripttel): árva oldal 0; nav-/cím-/h1-egyezés 100%; Receptek elérése 1 koppintás tabról; J1–J10 lépésszám a 4. szakasz „Cél lépés” oszlopa szerint; zsákutca 0 (wf14, wf09 hibák megszűnnek).

## 8. Kockázatok
- **Mélylink és könyvjelző törés:** minden régi útvonalnak aliasolva kell maradnia (a `tests/browser.cjs` ~70 route-ra hivatkozik).
- **Tartalomvesztés érzete:** a megszűnő stúdiók ismert nevei (BBQ Master stb.) eltűnnek; a kollekciók és a „Funkciótérkép” keresése enyhíti.
- **AI-séf láthatósága:** a tabról a „Még”-be kerülés csökkentheti a használatát; ezt a Ma képernyő belépője és a globális kereső kompenzálja (INFERRED, mérendő).
- **Vendégvacsora egyesítés adatmigrációja:** a `S.countryMenus` és `S.guestSettings` megmarad; a Restaurant at Home nem tárol adatot, így nincs vesztés (VERIFIED forrásból).

## 9. Nem ellenőrizhető
- Személyek, szükségletek, előnyben részesített modell: felhasználói kutatás nélkül (NOT_VERIFIED).
- A javasolt lépésszámok **tervezési célok**, nem mért értékek; a ma-oszlop mérés/forrásbecslés (lásd `03`).
- Az éles környezet használati adatai (analitika nincs): BLOCKED.
