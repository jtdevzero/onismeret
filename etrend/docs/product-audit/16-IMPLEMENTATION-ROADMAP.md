# 16 – Megvalósítási ütemterv (függőség-tudatos)

Audit fázis K. Dátum: 2026-12-10. Ez a dokumentum az audit 01–07 és 10–15 fejezetek tényleges leleteire épül; az azonosítók (SPH-NNNN) a `18-ENGINEERING-BACKLOG.json` tételeire, a STR-nn azonosítók az itteni stratégiai fejlesztésekre mutatnak. Bizonyítási jelölések: VERIFIED / DOCUMENTED_ONLY / INFERRED / PROPOSED / NOT_VERIFIED / BLOCKED. A dokumentum nem vállal naptári időpontokat: nincs fejlesztői kapacitás-adat (NOT_VERIFIED); a sorrend a függőségekből és a súlyosságból következik, a ráfordítás-skála (XS–XL) becslés.

## Pontozótábla

A pontszám 0–10, a bizonyíték minősége és a feltárt kockázat szerint (nem „készültségi százalék"). Érettség 0–5 (0 hiányzik … 4 helyben igazolt; 5 éles környezetben igazolt – itt nem adható). Jelölések az Indoklás oszlopban: **[kapott]** = a terület saját audit-dokumentumának pontja; **[saját]** = e fejezet értékelése a hivatkozott leletekből. A „NOT VERIFIED" sorok szándékosan nem kapnak pontot.

| # | Terület | Pont (0–10) | Érettség (0–5) | Indoklás és bizonyíték |
|---|---|---|---|---|
| 1 | Termékpozicionálás és fókusz | 5 | 3 | [saját] Az első élményt a szerkesztői recepttár uralja (01 §1), de 9 terület/40+ útvonal, a README még a régi étkezéstervezőt írja le (01 §1#1), a magyar konyha csak 51/1000 recept (01 §4). A pozicionálási javaslat PROPOSED. |
| 2 | Vizuális identitás és arculat | 6 | 3 | [saját] Egységes S-láng arculat, Light/Noir tokenek, kontraszt-ellenőrzés (02 §2, VISUAL-QA); levon: generikus hatás, kihasználatlan Fraunces (VF-005), emoji/ikon keveredés (VF-006), vegyes fotóstílus (02 §7). |
| 3 | Design system és komponensek | 5 | 3 | [saját] Token-skála és komponens-dokumentáció van, de 23 @media (VF-008), 95 CSS nélküli osztálynév (02 §6), kétféle fő gomb, a Bár hardcoded sötét szigete (VF-004), 3 dialógus-sablon. |
| 4 | Információs architektúra és navigáció | 5 | 3 | [saját] 1–3 koppintás mélység jó (03 §4.3), de a Receptek nem tab (N1), 16–17 vékony stúdió (N3), 2 árva útvonal, következetlen elnevezések (N4; 03 §5.2). |
| 5 | Felhasználói folyamatok (UX) | 6 | 3 | [saját] 25 munkafolyamatból 4 ✔, 19 ◐, 2 ✖→◐ (03 §4.1): erős a terv-kitöltés, főzési mód, pipálás; gyenge a főzés-lezárás (wf14), időzítők (wf13), üres állapotok (wf09). |
| 6 | Receptfelfedezés és receptoldal | 7 | 4 | [saját] 1000 recept, ékezetfüggetlen keresés + elütéstűrés, szűrők, lapozás, adagváltó; e2e fedett (04 F02–F03; keresés 7/10 a 04 §3.1-ben). Levon: nincs relevancia-rangsor, helyettesítés profilhiba (04 §3.4a), 900–1099 px-es túlcsordulás (VF-001). |
| 7 | Tervező és bevásárlás | 7 | 4 | [saját] Determinisztikus autoPlan (04 §3.5: 7/10), lista kamra-levonással (3.7: 7/10), unit+e2e; levon: sablon-terv nem naptár (N9), rejtett fitnessMeal küszöbök, vegán profilnál üres slotok, Meal Prep eltérő számok. |
| 8 | Főzési mód és időzítők | 5 | 3 | [saját] A főzési mód nagy, jól használható (wf12 ✔), de „Kész" zsákutca (wf14), az időzítők memóriában élnek, jelzés nincs (04 §3.10: 4/10), mobil UI-hibák (VF-010). |
| 9 | Konyha és kamra (Konyha-OS) | 5 | 3 | [saját] Kamra gramm+lejárat+lista-levonás (04 F16), de nincs fogyasztás-levonás és vásárlás-beérkeztetés (04 §4.1–4.2), 5 helyen duplikált rangsor, 1000 jelölőnégyzet (wf10). |
| 10 | Táplálkozásnapló | 6 | 3 | [saját] Működő napló, 7 napos diagram, víz (04 F11); levon: formázási hiba (VF-003), nincs mikrotápanyag/súlytrend, főzés nem naplóz. |
| 11 | Személyre szabás és megtartás | 3 | 2 | [saját] Nincs onboarding (wf01), nincs értékelés/tanuló ajánló, nincs emlékeztető/heti összegzés (01 észrevétel 8), a „Neked ajánljuk" üres profilnál nem személyes (INFERRED). |
| 12 | Adatarchitektúra és adatminőség | 6 | 3 | [kapott] 10-es dokumentum: erős betöltés-érvényesítés és levezetett tápérték; nincs séma-verzió, csendes adatvesztés, nincs többlapos védelem (10 §1). |
| 13 | AI-infrastruktúra | 6 | 2 | [kapott] 11-es dokumentum: jól szétválasztott mock/valódi AI, strukturált kimenet, SSRF-védelem; nincs költséghatár, beleegyezés, utóellenőrzés; szerver nincs bekötve (backend.json origin:null) – érettség 2–3. |
| 14 | Képanyag és fotók | 4 | 2 | [saját] 12-es dokumentum: lefedettség 16,5% (recept), 5,3% (ital); 42 PREMIUM / 116 ACCEPTABLE / 20 LOW / 18 WRONG_DISH; licenc-eredet BLOCKED; nincs alt-mező. |
| 15 | Tartalom és magyar szöveg | 5 | 3 | [saját] 1000 recept kiváló belső konzisztenciával (10 §4), de átlag 2,7 lépés/recept és 80 sablonos lépéscsoport; 18 angol címke és 10 következetlen fogalom (03 §5); a szezonlista ~20 kézi azonosító/hó. |
| 16 | Akadálymentesség | 7 | 3 | [kapott] 13-as dokumentum: axe 0 szín-hiba, jó szerkezet és billentyűkezelés; 3 serious AA-hiba (A1–A3); képernyőolvasós teszt nincs. Nem állít WCAG-megfelelést. |
| 17 | Teljesítmény | 7 | 3 | [kapott] 14-es dokumentum: asztali LCP 308–868 ms, CLS ~0; mobil fojtott LCP 4,4–7,0 s; Bár 13 231 DOM-elem; 63% fölösleges előbetöltött adat. |
| 18 | PWA és offline | 6 | 3 | [saját] Offline betöltés VERIFIED (14 §5, sw2.cjs); levon: nincs frissítés-értesítés és offline-jelzés (VF-012), képgyorsítótár korlát nélkül, éles viselkedés NOT_VERIFIED. |
| 19 | Biztonság és adatvédelem | 7 | 3 | [saját] Szigorú CSP (`build.py:19-25`), esc() mindenhol, sanitize, helyi adat, titkosított szinkron (10, 11); levon: nincs AI-beleegyezés, megosztott belépőkód, sérült-mentés felülírás; szerver NOT_VERIFIED. |
| 20 | Tesztelés és minőségbiztosítás | 6 | 3 | [saját] 29/29 unit, 43 útvonalas böngészőteszt, CI (04 §1); levon: app.js-nek nincs egységtesztje, axe nincs CI-ben, halott kód tesztelve (04 §5#5), nincs vizuális regresszió. |
| 21 | Kódbázis karbantarthatósága | 5 | 3 | [saját] Függőségmentes, olvasható; levon: app.js 1710 sor, duplikált logika (3 aggregáció, 5 rangsor), halott viewPremiumLab/dailyOffers (04 §5), 25 modul-vízesés. |
| 22 | Reszponzivitás és mobil használat | 6 | 3 | [saját] 43 útvonal 390/1280 px-en törés nélkül (browser.cjs); levon: 900–1099 px túlcsordulás (VF-001), 100+ képernyős oldalak (VF-002), takaró toast/tabsor (VF-009), valós eszköz NOT_VERIFIED. |
| 23 | Prémium stúdiók (Bár, Akadémia, Pro, Közösség, tematikus) | 4 | 2 | [saját] Bár működik (F33, szint 4), Akadémia/Pro szint 3, Közösség/tematikus stúdiók váz vagy link-elosztó (04 §2.2: 12 váz, 2 duplikátum); „Prémium" jelző túlértékeli (01 §1#4). |
| 24 | Éles üzemeltetés, valós használati adat, versenyképesség | NOT VERIFIED | n/a | Az éles környezet BLOCKED (proxy), nincs analitika, versenytárs-élővizsgálat nincs (06 §0, DOCUMENTED_ONLY), valós mobil-eszközteszt nincs; ezekre pont nem adható. |

Összesítés: 23 terület kapott pontot (tartomány 3–7), 1 terület NOT VERIFIED / N/A. **Nincs teljes készültségi százalék**: a pontok nem átlagolhatók és nem adhatók össze, mert eltérő bizonyítási mélységűek (a „kapott" pontok – adat 6, AI 6, akadálymentesség 7, teljesítmény 7 – a saját audit-dokumentumukból származnak, a többit ez a fejezet indokolja a megjelölt leletekből). Az érettség 5-ös szintet egyetlen terület sem kapott: éles környezet itt nem érhető el (BLOCKED), valós eszközön nem volt teszt (NOT_VERIFIED).

## 1. Alapelvek

1. **Elsőként a bizalmat és az adatot védjük** (P0): ami adatot vesztene, rossz irányba vinne vagy a főzés közbeni használhatóságot rontja, megelőz minden új funkciót.
2. **Kevesebb, mélyebb** (01 §3, 07 §2): a navigáció és a vékony stúdiók rendezése előzze meg az új területek építését.
3. **Alap előbb, szolgáltatás utána**: sémaverzió -> dátumos terv/értékelés; közös core-motorok -> lista/kamra/vendégség; tesztkapu -> a11y- és teljesítmény-javítások védelme.
4. **Ne duplikáljunk**: az 1–50. roadmap-tételek (05) mind besorolva; a 51–200. tételek specifikációja a repóban nem található (05 §4: unavailable), ezért a 17-es dokumentum csak a leletekkel igazolt, az 1–50-nel nem átfedő tételeket tartalmazza, és kimondja a 51–200 elleni ellenőrzés hiányát.
5. **A szerver bekötése feltételhez kötött**: a `data/backend.json` `origin: null`; az AI/szinkron/import funkciók kódja kész, de a P0 kapuk (költséghatár, beleegyezés) nélkül nem élesíthető (11 §7).

## 2. Prioritási szintek (a tényleges leletek alapján igazítva)

| Szint | Jelentés | Tételek száma (18-as JSON) |
|---|---|---|
| P0 | Kritikus: törött működés, adatvesztés, biztonság, blokkoló infrastruktúra, súlyos használhatóság | 11 |
| P1 | Alapélmény: navigáció, főoldal, receptfelfedezés/-részlet, tervező, főzési mód, közös design system | 36 |
| P2 | Termékintelligencia: Konyha-OS, kamra, bevásárlás, perszonalizáció, AI, integrált folyamatok | 27 |
| P3 | Élménybővítés: Bár, Akadémia, Pro, Közösség | 11 |
| P4 | Tartalom és finomítás | 18 |

Igazítások a megadott kerethez a leletek alapján: (a) a P0-ba kerültek az **adatvesztési** leletek (sérült mentés, csendes eldobás, több lap), mert VERIFIED és visszafordíthatatlan; (b) az **időzítő lejárat-jelzés** P0, mert a 04 §3.10 „magas kockázat valós használatban"; (c) az **AI-kapuk** (költséghatár, beleegyezés) P0 *feltétellel*: ma nincs felhasználói hatásuk, mert a funkció letiltott, de az éles bekötés előtt kötelezők; (d) a **Bár/Akadémia lapozása** P1, mert a lassú, 100+ képernyős oldal a közös lista-komponens része és nem a Bár tartalma; (e) a **jogi/licenc** tételek P1–P2, mert a 12-es dokumentum szerint a licenc-eredet nem ellenőrizhető (BLOCKED).

## 3. Stratégiai fejlesztések (30)

Minden stratégiai fejlesztésnél: cél, bizonyíték (a kiváltó lelet), a hozzá tartozó backlog-tételek (automatikusan a 18-as JSON `roadmapReferences` alapján), függőségek, becsült ráfordítás, kilépési feltétel.

### STR-01 – Adatintegritás, séma-verzió és helyreállítás (P0)

- **Cél:** A felhasználói adat soha ne vesszen el csendben: séma-verzió, migrációs lánc, árva-gyűjtő és alias-tábla, sérült mentés megőrzése, többlapos védelem, forgó pillanatképek.
- **Bizonyíték:** 10 §5.1–5.4 (VERIFIED): csendes eldobás, sérült mentés felülírása, utolsó írás nyer; 5-ös hiba súlyú: MAGAS.
- **Backlog-tételek:** `SPH-0002` Sérült mentés megőrzése felülírás előtt, `SPH-0003` Séma-verzió és migrációs lánc a felhasználói állapothoz, `SPH-0004` Ismeretlen azonosítók ne vesszenek el csendben (árva-gyűjtő és alias-tábla), `SPH-0005` Több lap/ablak egyidejű használata: utolsó írás nyer, adat elvész, `SPH-0041` Adatmentés láthatósága: storage.persist(), Mentés-horgony a Profilban, emlékeztető, `SPH-0058` Automatikus helyi pillanatképek (forgó biztonsági másolat) és visszaállítás, `SPH-0091` Az ékezetes alapanyag-azonosító (babérlevel) kivezetése aliasszal
- **Függ:** –
- **Becsült ráfordítás:** L (összesen)
- **Kilépési feltétel:** A 10 §7 javasolt tesztjei zöldek; katalógus-átnevezés felhasználói adatvesztés nélkül; sérült mentés helyreállítható.

### STR-02 – Közös core-motorok (aggregáció, kamra-rangsor, normalizálás, percértelmező) (P1)

- **Cél:** Egy implementáció minden ismétlődő számításra, unit-tesztelve; az app.js a core/-ra támaszkodjon.
- **Bizonyíték:** 04 §5#4 (VERIFIED): 3 aggregáció, 5 kamra-rangsor, 3 helyettesítő, 3 normalizáló, 2 percértelmező; Meal Prep ≠ Lista (probe).
- **Backlog-tételek:** `SPH-0045` Közös core-motorok: alapanyag-aggregáció, kamra-rangsor, percértelmező, szövegnormalizáló
- **Függ:** –
- **Becsült ráfordítás:** L
- **Kilépési feltétel:** grep: egy aggregáció/rangsor/normalizáló; lista–Meal Prep–vendéglista egyezés tesztelt.

### STR-03 – Navigáció és információs architektúra átépítése (A modell) (P1)

- **Cél:** Receptek tab, terület-almenük, csoportosított „Még", egységes elnevezések, aliasok.
- **Bizonyíték:** 03 N1–N4 (VERIFIED), 07 §5.5 ajánlás (PROPOSED); árva útvonal 2, vékony stúdió 16–17.
- **Backlog-tételek:** `SPH-0012` Receptek mint elsődleges mobil-tab (a Felfedezés jelenleg a kezdőlapra visz), `SPH-0013` Mobil terület-almenü és csoportosított „Még" hub (3 oldal csak a Funkciótérképről érhető el), `SPH-0019` Keresés ikon fókusza és az AI-gyorslink automatikus futtatása, `SPH-0031` Felesleges angol feliratok magyarítása és egységes terminológia
- **Függ:** STR-24
- **Becsült ráfordítás:** L
- **Kilépési feltétel:** Árva útvonal 0; nav/title/h1 egyezés 100%; 25 munkafolyamat regresszió nélkül.

### STR-04 – Stúdiók konszolidációja: kollekciók, gyűjtemények, tanulás (P1)

- **Cél:** A vékony stúdiók szűrő-előbeállítássá válnak; a kedvenc/szakácskönyv egy gyűjtemény-fogalom.
- **Bizonyíték:** 03 §3 (14 átfedés-ítélet), 05 §5#3; 04 §2.2: 12 váz, 2 duplikátum.
- **Backlog-tételek:** `SPH-0046` Vékony stúdiók kivezetése: Kollekciók/szűrő-előbeállítások aliasokkal, `SPH-0056` Gyűjtemények: kedvencek és szakácskönyvek egy fogalomban, mentés a receptoldalról
- **Függ:** STR-03
- **Becsült ráfordítás:** L
- **Kilépési feltétel:** 8–10 útvonal kikerül a menüből funkcióvesztés nélkül; régi útvonalak aliasok.

### STR-05 – Onboarding és a „Ma" képernyő (P1)

- **Cél:** Személyes első élmény (3 kérdés) és visszatérő felhasználónak Folytatás/Mai terv.
- **Bizonyíték:** 01 észrevétel 3 (VERIFIED/INFERRED), 03 wf01/wf25/N7.
- **Backlog-tételek:** `SPH-0014` Háromkérdéses onboarding a profil kitöltéséhez (cél, étrend/allergia, háztartás), `SPH-0015` A „Ma" képernyő: célcsipek, Folytatás és Mai terv kártya, `SPH-0103` Kezdőlap: 1440 px-en üres jobb oszlop és 320 px-es fold
- **Függ:** STR-03, STR-01
- **Becsült ráfordítás:** M–L
- **Kilépési feltétel:** Új profil onboardingen megy át; visszatérő felhasználó 1 koppintással folytat.

### STR-06 – Receptkeresés: index, relevancia, részleges frissítés, globális kereső (P1)

- **Cél:** Gyors és releváns keresés minden tartalomra.
- **Bizonyíték:** 14 §4 (MÉRT) és 04 §3.1; 03 N11.
- **Backlog-tételek:** `SPH-0029` Receptkereső debounce (nincs késleltetés, minden billentyű teljes újrarenderelést indít), `SPH-0030` Keresési index, relevancia-rangsor és részleges frissítés, `SPH-0055` Globális kereső (receptek, italok, alapanyagok, leckék, funkciók)
- **Függ:** –
- **Becsült ráfordítás:** M
- **Kilépési feltétel:** 5000 receptnél <= 30 ms (mért); releváns sorrend; globális találatcsoportok.

### STR-07 – Adat-szétbontás és JS-csomagolás (P1)

- **Cél:** Az első betöltés csak a szükségeset töltse: recept-index, lusta részletek és stúdiók.
- **Bizonyíték:** 14 §3, §7 (MÉRT): 63% fölösleges adat; 25 modul-kérés; mobil LCP 4,4–7,0 s.
- **Backlog-tételek:** `SPH-0028` Alapanyag-jegyzetek, italok és receptlépések lusta betöltése (−177 KB gzip az első betöltésből), `SPH-0065` Recept- és italadatok szétbontása (index + részletek) és JS-csomagolás
- **Függ:** STR-06
- **Becsült ráfordítás:** L
- **Kilépési feltétel:** Kezdeti kérések <= 10; mobil fojtott LCP <= 3 s (mérés); offline teszt zöld.

### STR-08 – Közös design system: tokenek, töréspontok, komponensek, lista-lapozó (P1)

- **Cél:** Egy hierarchia, egy töréspont-készlet, közös lista/lapozó/toast/dialógus.
- **Bizonyíték:** 02 §6, VF-004/008/009 (VERIFIED); 95 CSS nélküli osztály (INFERRED részben).
- **Backlog-tételek:** `SPH-0021` Toast: ne takarja a CTA-t; akció/visszavonás támogatása, `SPH-0025` Bár: lapozás/„Továbbiak" (600 ital egyszerre, 131 képernyőnyi oldal), `SPH-0026` Akadémia: alapanyag-lista lapozása/keresőre építése (1019 gomb, 82 013 px), `SPH-0032` Alapértelmezett téma: „Rendszer szerint" a „Light" helyett, `SPH-0038` Napló: összecsúszó bejegyzéssorok és háromsoros dátumnavigáció (390 px), `SPH-0039` Töréspontok és tokenek egységesítése (23 féle @media), `SPH-0040` Bár: sötét sziget világos témában (20 hardcoded szín) és eltérő belső margó, `SPH-0044` Közös komponensek: gomb-hierarchia, KPI-csempe, dialógus-sablonok, 4 hero egységesítése, `SPH-0093` Fraunces serif: használat vagy eltávolítás (126 KB, ~16 elemen látszik), `SPH-0100` Emoji és vonalikon keveredésének megszüntetése; favicon 16/32 px
- **Függ:** –
- **Becsült ráfordítás:** L
- **Kilépési feltétel:** Legfeljebb 5 @media szélesség; egy elsődleges akció/képernyő; a VISUAL-QA 8 méretén regresszió nélkül.

### STR-09 – Főzési mód v2 és a főzési lánc (P1)

- **Cél:** A „Kész" záródjon: napló, kamra-levonás, értékelés; a főzési mód mobil UI-ja hibamentes; adag-gyorsgombok.
- **Bizonyíték:** 04 §4.2 (VERIFIED), 03 wf14, VF-010.
- **Backlog-tételek:** `SPH-0016` Főzés befejezése: „Naplózom / Megettem" lezáró lépés (jelenleg zsákutca), `SPH-0017` Főzési mód mobil UI: Ébren tartás gomb takarása és kétértelmű „Leállítás", `SPH-0042` Adagváltó: gyorsgombok és érthető kiindulás (2,25 adag, 8 koppintás)
- **Függ:** STR-11
- **Becsült ráfordítás:** M–L
- **Kilépési feltétel:** Főzés -> napló -> kamra lánc e2e tesztelt; 390x844-en minden gomb elérhető.

### STR-10 – Tervező v2: dátumos naptári terv és motor-küszöbök (P2)

- **Cél:** Dátumhoz kötött terv, hét másolása, a profilt követő motor, érthető üres slot.
- **Bizonyíték:** 03 N9; 04 §3.5 (VERIFIED); 10 §5.7.
- **Backlog-tételek:** `SPH-0033` A heti terv sablon jellegének kimondása (nem naptári dátum), `SPH-0048` Automatikus tervező: a rejtett fitnessMeal küszöbök ne írják felül a profilt; vegán reggeli hiány, `SPH-0049` Automatikus terv: üresen maradt slotok jelzése és oka, `SPH-0061` Dátumhoz kötött naptári terv, előző hét másolása, terv-sablonok
- **Függ:** STR-01, STR-29
- **Becsült ráfordítás:** L
- **Kilépési feltétel:** A következő hét külön tervezhető; vegán profilra 28/28 vagy jelzett üres slot.

### STR-11 – Egységes időzítő-szolgáltatás és mini-sáv (P0/P1)

- **Cél:** Megbízható, tartós, jelző időzítő; egy forrás minden felületnek.
- **Bizonyíték:** 04 §3.10 (4/10, „magas"), 03 wf13/N5 (VERIFIED).
- **Backlog-tételek:** `SPH-0007` Időzítők: perzisztencia és hang/rezgés/értesítés lejáratkor, `SPH-0018` Egységes időzítő-szolgáltatás és globális mini-sáv (két párhuzamos rendszer összevonása)
- **Függ:** –
- **Becsült ráfordítás:** M
- **Kilépési feltétel:** Újratöltés után is fut; hang/rezgés lejáratkor; a főzési módbeli időzítő a mini-sávban.

### STR-12 – Bevásárlás v2: kézi tétel, bolti sorrend, forrás-átlátás, beérkeztetés (P2)

- **Cél:** A lista legyen az egyetlen bevásárlási felület.
- **Bizonyíték:** 04 F10, §4.1 (VERIFIED).
- **Backlog-tételek:** `SPH-0050` Bevásárlólista: a „Listára" tett receptek legyenek láthatók és törölhetők a Listán, `SPH-0051` Meal Prep: a közös bevásárlási aggregációt használja (a listára tett receptekkel), `SPH-0052` Vásárlás beérkeztetése a kamrába („Megvettem" -> készlet), `SPH-0062` Bevásárlólista: kézi tétel és bolti sorrend/kategória-átrendezés
- **Függ:** STR-02
- **Becsült ráfordítás:** M
- **Kilépési feltétel:** Kézi tétel, eltávolítható listaforrások, „Megvettem" -> kamra.

### STR-13 – Konyha/kamra (Konyha-OS) v2 (P2)

- **Cél:** Kereshető készletkezelés, fogyasztás-levonás, lejárat-emlékeztető, igaz üres állapotok.
- **Bizonyíték:** 04 F15/F16, wf10 (VERIFIED), 03 §5.4.
- **Backlog-tételek:** `SPH-0027` Kamra és Profil: 1000 jelölőnégyzet helyett kereshető kiválasztó, `SPH-0034` Konyha üres tervnél: hamis „A heti tervhez minden megvan" üzenet, `SPH-0053` Főzés/naplózás után kamra-levonás
- **Függ:** STR-02, STR-09
- **Becsült ráfordítás:** L
- **Kilépési feltétel:** Főzés után a kamra csökken; a Kamra DOM <= 1 500 elem.

### STR-14 – Személyre szabás és tanuló ajánló (P2)

- **Cél:** Visszajelzésekből tanuló, helyben futó ajánló; egyetlen pontozó (a halott dailyOffers rendezése).
- **Bizonyíték:** 01 §2 megtartás; 04 §3.9 (5/10) és §4.2.
- **Backlog-tételek:** `SPH-0054` Értékelés és tanuló ajánló (nem kérem többet, nagyon tetszett), `SPH-0074` Szezonális adat kiterjesztése: kézzel írt ~20 azonosító/hó helyett teljes alapanyag-szezonalitás, `SPH-0085` Súlykövetés és trend a naplóban
- **Függ:** STR-09, STR-01
- **Becsült ráfordítás:** M–L
- **Kilépési feltétel:** „Nem kérem" és értékelés hat az ajánlóra; pontozás unit-tesztelt.

### STR-15 – Megtartási ritmus: heti összegzés és opt-in emlékeztetők (P2)

- **Cél:** Nyugodt, streak nélküli visszatérési okok.
- **Bizonyíték:** 01 észrevétel 8 (VERIFIED kód-keresés).
- **Backlog-tételek:** `SPH-0057` Heti összegzés és opt-in emlékeztetők (tervezés, lejáró készlet)
- **Függ:** STR-10, STR-11
- **Becsült ráfordítás:** M
- **Kilépési feltétel:** Heti összegzés számolt adatból; emlékeztető csak engedéllyel.

### STR-16 – AI/szerver élesítési kapuk és üzemeltetés (P0 (kapu) -> P2)

- **Cél:** A kész szerveres kód biztonságos, költségkontrollált és megfigyelhető élesítése.
- **Bizonyíték:** 11 §5.3–5.6, §7 (VERIFIED/BLOCKED); backend.json origin:null.
- **Backlog-tételek:** `SPH-0010` AI-végpontok napi/globális költséghatára és kvótája (kapu a szerver bekötése előtt), `SPH-0011` Kifejezett beleegyezés az AI-küldés előtt (szöveg és fotó), `SPH-0020` A két „AI-séf" összekeveredésének megszüntetése (helyi motor vs szerveres generatív), `SPH-0068` Szerver: felhasználónkénti jegy a megosztott belépőkód helyett; minimális kódhossz, `SPH-0069` AI-recept determinisztikus utóellenőrzése a profil ellen, „AI-generált" jelölés, `SPH-0070` Worker: strukturált naplózás, költség- és hibaarány-riasztás, `SPH-0071` /v1/status szűkítése (import-hosztlista hitelesítés nélkül), `SPH-0072` A szerveres réteg élesítési ellenőrzőlistája és füstteszt (backend.json origin: null)
- **Függ:** STR-29
- **Becsült ráfordítás:** L
- **Kilépési feltétel:** Füstteszt zöld a telepített Workeren; költséghatár és beleegyezés aktív.

### STR-17 – Fotóprogram (P1/P4)

- **Cél:** Hibás képek eltávolítása, szerkesztői placeholder, hero csak a legjobb képekből, tartós képminőség-program.
- **Bizonyíték:** 12 §1–4 (VERIFIED metaadat+vizuális); VF-011.
- **Backlog-tételek:** `SPH-0035` Szerkesztői helykitöltő a fotó nélküli receptekhez (a kártyák ~84%-ánál üres hatás), `SPH-0036` Hibás ételt mutató receptfotók eltávolítása (18 db, 9 teljesen más étel), `SPH-0088` Fotóprogram: stílusirány, a legjobb 40–60 kiemelése, a fitnesz-konyha fotói (15/328), `SPH-0089` 20 LOW_QUALITY és 21 alacsony felbontású kép cseréje, `SPH-0090` Árva kép törlése és a caprese duplikált kép feloldása, `SPH-0099` Oldalfejléc-fotók témához igazítása (Kamra: babsaláta, Profil: zabkása, Élmények: salátatál)
- **Függ:** –
- **Becsült ráfordítás:** XL (összesen)
- **Kilépési feltétel:** A 18 WRONG_DISH kép eltávolítva; hero csak PREMIUM/ACCEPTABLE; fitnesz fotólefedettség >= 25%.

### STR-18 – Tartalmi mélyítés és magyar nyelv (P4)

- **Cél:** Lépések, magyar konyha, szezonalitás, mikroszöveg.
- **Bizonyíték:** 01 §3#4, §4; 10 §4; 03 §5 (VERIFIED).
- **Backlog-tételek:** `SPH-0086` Receptlépések mélyítése (átlag 2,7 lépés; 80 sablonos azonos lépéssorú csoport), `SPH-0087` Magyar konyha bővítése (51/1000 recept, 5,1%), `SPH-0092` README és app ugyanazt mondja (a README első mondata még a régi étkezéstervező), `SPH-0098` Mikroszöveg-javítások (tükörfordítások, E/1, fejlesztői szóhasználat), `SPH-0101` Szószkönyvtár valódi szószrecepttel (ma 18 szószos étel)
- **Függ:** –
- **Becsült ráfordítás:** XL
- **Kilépési feltétel:** 200 recept részletes lépésekkel; magyar konyha >= 150 recept; címke- és szöveg-lektorálás kész.

### STR-19 – Bár v2 (P3)

- **Cél:** Strukturált italadatok, hozzávaló-szintű Home Bar, a Bár a téma és a lista része.
- **Bizonyíték:** 04 §4.4 (VERIFIED), VF-004.
- **Backlog-tételek:** `SPH-0075` Italok strukturált hozzávalói (alapanyag-azonosító + mennyiség + egység), `SPH-0076` Home Bar: teljes hozzávaló-ellenőrzés és hiánylista
- **Függ:** STR-01, STR-08
- **Becsült ráfordítás:** L
- **Kilépési feltétel:** 95% strukturált ital-hozzávaló; „1 hiányzik" szűrő.

### STR-20 – Akadémia v2 (P3)

- **Cél:** Valódi tanulási tartalom és lépéshez kapcsolt technikák.
- **Bizonyíték:** 04 F39 (VERIFIED), 05 #47.
- **Backlog-tételek:** `SPH-0077` Akadémia tartalmi bővítése (8 szöveges lecke) és a technikák a lépéseknél
- **Függ:** STR-08
- **Becsült ráfordítás:** L
- **Kilépési feltétel:** 20+ lecke; Technika-link a főzési módban.

### STR-21 – Pro (csak termékdöntés után) (P3)

- **Cél:** A Profi fókusz sorsának eldöntése; ha marad: saját árak.
- **Bizonyíték:** 01 §2 (nem cél most), 04 F42; igény NOT_VERIFIED.
- **Backlog-tételek:** `SPH-0078` Pro: beszállítói ár és árhistória a food cost-hoz (csak ha a Profi fókusz marad)
- **Függ:** –
- **Becsült ráfordítás:** M
- **Kilépési feltétel:** Dokumentált termékdöntés; ha igen: árfelülírás.

### STR-22 – Közösség és háztartás-szinkron élesítése (P3)

- **Cél:** Összefésülő szinkron, megosztás, helyreállítás.
- **Bizonyíték:** 10 §5.8, 11 §5.5 (VERIFIED); szerver NOT_VERIFIED.
- **Backlog-tételek:** `SPH-0079` Felhőszinkron: összefésülés, többféle adat, QR/háztartási kód folyamat, helyreállítás, `SPH-0083` A heti terv megosztása és nyomtatása (a lista már megosztható), `SPH-0084` Receptimport szövegbeillesztésből (helyi, szerver nélkül)
- **Függ:** STR-16, STR-01
- **Becsült ráfordítás:** XL
- **Kilépési feltétel:** Párhuzamos módosítás nem veszít adatot; éles többeszközös próba.

### STR-23 – Vendégség egységesítése (P3)

- **Cél:** Menü + ital + lista + főzési idővonal egy folyamatban.
- **Bizonyíték:** 03 §3#4–5, 04 §4.3, 05 §5#5.
- **Backlog-tételek:** `SPH-0080` Vendégvacsora egységesítés: Országmenük + Vendégmenü + Restaurant at Home + Date Night + Bulikalkulátor
- **Függ:** STR-04, STR-02
- **Becsült ráfordítás:** L
- **Kilépési feltétel:** Menüből időrendi főzési terv; Restaurant at Home mentett.

### STR-24 – Minőségkapuk és tesztek (P1)

- **Cél:** Az axe, a fókusz-takarás, az app-logika és a Worker-injekciók CI-ben védettek.
- **Bizonyíték:** 13 §5; 04 §5#5; 11 §7.8.
- **Backlog-tételek:** `SPH-0043` Axe-futtatás a CI-ben és modál-állapotokra (0 új hiba kapu), `SPH-0047` app.js egységtesztek és a futó kód összehangolása a tesztelttel
- **Függ:** –
- **Becsült ráfordítás:** M
- **Kilépési feltétel:** A CI buktat új serious/critical axe-hibát; a kritikus logika unit-tesztelt.

### STR-25 – app.js szétbontása (P2)

- **Cél:** Nézet-modulok, kisebb belépési fájl.
- **Bizonyíték:** 04 §5#5 (1710 sor).
- **Backlog-tételek:** `SPH-0066` app.js (1710 sor) szétbontása nézet-modulokra, `SPH-0067` Halott kód és árva útvonalak törlése (viewPremiumLab, dailyOffers, #/academy)
- **Függ:** STR-02, STR-24
- **Becsült ráfordítás:** L
- **Kilépési feltétel:** app.js <= 400 sor, browser.cjs zöld.

### STR-26 – Akadálymentesség-program (P1)

- **Cél:** A feltárt AA-hibák javítása és emberi tesztek; forced-colors, alt.
- **Bizonyíték:** 13 A1–A7 (VERIFIED), §4 (NOT_VERIFIED).
- **Backlog-tételek:** `SPH-0022` Billentyűzet-fókusz ne csússzon a fix alsó tabsor alá (WCAG 2.4.11), `SPH-0023` A „Még" gomb hozzáférhető neve kezdődjön a látható címkével (WCAG 2.5.3), `SPH-0024` Alapanyag-részlet párbeszédablak görgethető területe legyen billentyűzettel elérhető, `SPH-0094` A „--faint" és az accent szöveg-használatának szabályozása világos témán, `SPH-0095` Címsor-sorrend (Élmények) és egyedi régió-nevek (Pro), `SPH-0096` Mobil tabsor-feliratok 11 px-ről legalább 12 px-re, `SPH-0097` forced-colors/prefers-contrast támogatás és informatív képleírás (alt) mező
- **Függ:** STR-24
- **Becsült ráfordítás:** M
- **Kilépési feltétel:** axe 0 serious; képernyőolvasós kulcsfolyamat-menet dokumentált.

### STR-27 – PWA megbízhatóság (P2)

- **Cél:** Frissítés-értesítés, offline-jelzés, hét offline képei, gyorsítótár-korlát.
- **Bizonyíték:** 14 §5; VF-012 (VERIFIED/INFERRED).
- **Backlog-tételek:** `SPH-0063` A hét tervezett receptjeinek képei offline is (előtöltés), `SPH-0064` Service worker: „Új verzió elérhető" és „Offline" jelzés, `SPH-0102` Képgyorsítótár korlátja (LRU, max N MB)
- **Függ:** –
- **Becsült ráfordítás:** M
- **Kilépési feltétel:** Frissítés- és offline-állapot látszik; a hét képei offline.

### STR-28 – Jog, licenc és adatvédelem (P1/P2)

- **Cél:** Kép-licencek, import-források ToS, AI-beleegyezés, adatkezelési tájékoztató.
- **Bizonyíték:** 12 §3, 11 §5.5/5.8 (metaadat VERIFIED; jogi értékelés NOT_VERIFIED).
- **Backlog-tételek:** `SPH-0037` Nem szabványos licenc-jelölésű 4 kép: ellenőrzés vagy eltávolítás, `SPH-0073` CC BY-SA/GFDL (120 kép) feltételeinek teljesítése: módosítás-jelzés, licenc-URL
- **Függ:** –
- **Becsült ráfordítás:** M
- **Kilépési feltétel:** Minden képnek licenc-URL és ellenőrzési dátum; jogi áttekintés lezárva.

### STR-29 – Étrendi és allergén-biztonsági réteg (P0)

- **Cél:** Egy szabályforrás (violations) minden felületen: helyettesítés, jelvények, AI-utóellenőrzés; adat-konzisztencia.
- **Bizonyíték:** 04 §3.4a (VERIFIED); 10 §4; 11 §4.
- **Backlog-tételek:** `SPH-0001` Alapanyag-helyettesítés: a profil szűrőinek (étrend, állapot, jelzők) érvényesítése, `SPH-0009` Étcsokoládé: tej-allergén de nincs animal jelző (vegán szűrő átengedi), `SPH-0059` Étrendi megfelelőségi jelvények a receptkártyán és oldalon (vegán, laktózmentes, …), `SPH-0060` Laktóz-szabály tisztázása (parmezán, pecorino, ghí) és dokumentálása, `SPH-0069` AI-recept determinisztikus utóellenőrzése a profil ellen, „AI-generált" jelölés
- **Függ:** –
- **Becsült ráfordítás:** M
- **Kilépési feltétel:** Egy profil-megfelelőségi szabálykészlet; CI-szabály az adat-konzisztenciára.

### STR-30 – Mérés és visszajelzés (opt-in) (P3)

- **Cél:** Adatvédelem-barát mérés és visszajelzési csatorna a priorizáláshoz.
- **Bizonyíték:** 14 §7#10; 01 §4 (BLOCKED analitika).
- **Backlog-tételek:** `SPH-0081` Opt-in, adatvédelem-barát teljesítménymérés (web-vitals) és hibajelentés, `SPH-0082` Visszajelzés-csatorna a felhasználóktól
- **Függ:** STR-16
- **Becsült ráfordítás:** M
- **Kilépési feltétel:** Mérés csak beleegyezéssel; visszajelzés verzióval.

## 4. Hullámok (végrehajtási sorrend)

A hullámon belüli sorrend párhuzamosítható, ahol nincs függőség; a hullámok közti határ a szükséges feltételeket jelzi.

### 0. hullám – Azonnali (P0), az első sprint

- **Tételek:** `SPH` P0 csoport (lásd 6. szakasz): sérült mentés megőrzése, helyettesítés profil-szűrése, üres lista link, időzítő-perzisztencia és jelzés, receptoldal 1024 px-es túlcsordulás, etcsoki-adatjavítás.
- **Párhuzamosan indítható:** a sémaverzió + árva-gyűjtő (STR-01) – a többi hullám alapja.
- **Feltétel a továbblépéshez:** a P0 gyors nyereségek zöld e2e/unit teszttel; az adat-integritási tesztek (10 §7) futnak.
- **A szerveres kapuk** (költséghatár, beleegyezés) ebben a hullámban csak akkor kell, ha az élesítés időpontja ismert; addig a funkció letiltva marad (VERIFIED: origin null).

### 1. hullám – Alapélmény és minőségkapuk (P1)

- **Sorrend:** STR-24 (axe-kapu, fókusz-teszt) -> STR-26 (a11y-javítások) és STR-08 (tokenek, töréspontok, lapozó) párhuzamosan; STR-02 (core) -> STR-03 (navigáció) -> STR-04 (kollekciók); STR-06 -> STR-07 (keresés, majd adat-szétbontás); STR-11 -> STR-09 (időzítő, majd főzési lánc); STR-05 (onboarding, Ma) a STR-03 és a séma után.
- **Miért ez a sorrend:** a navigáció átépítése megtörheti a mélylinkeket (07 §8), ezért előbb a regressziós háló (STR-24) és a core-motorok kellenek; a lapozás/lista-komponens (STR-08) a Bár/Kamra/Akadémia javításának közös alapja.
- **Feltétel:** 25 munkafolyamat és browser.cjs regressziómentes; axe 0 új hiba; árva útvonal 0.

### 2. hullám – Termékintelligencia (P2)

- **Sorrend:** STR-10 (dátumos terv; a séma után) és STR-12/13 (lista, kamra; core után) párhuzamosan; STR-14 (értékelés, ajánló) a főzési lánc után; STR-15 (heti összegzés) a dátumos terv és az időzítő-szolgáltatás után; STR-27, STR-28, STR-25 szabad kapacitásra.
- **STR-16** (szerver élesítés) ebben a hullámban érdemi: a P0 kapuk, utóellenőrzés (STR-29 után), megfigyelés, füstteszt.
- **Feltétel:** a főzés -> napló -> kamra -> ajánlás lánc e2e tesztelt.

### 3. hullám – Élménybővítés (P3)

- **STR-19 (Bár), STR-20 (Akadémia), STR-23 (Vendégség), STR-22 (szinkron éles), STR-30 (opt-in mérés)**; a STR-21 (Pro) csak termékdöntés után.
- **Feltétel:** a 2. hullám lánca stabil; a felhasználói igény validálva (kártyaosztás/fa-teszt, 07 §5.5), különben a P3 tételek nem indulnak.

### 4. hullám – Tartalom és finomítás (P4), végig párhuzamosan

- **STR-17 hátralévő része és STR-18**: fotók, lépések, magyar konyha, szezonalitás, mikroszöveg; kisebb vizuális finomítások (Fraunces, favicon, kontrasztszabály).
- **Nem blokkol** funkciófejlesztést; a BOVITES.md folyamatával és a core tesztekkel védett.

## 5. Függőségi gráf (stratégiai szint)

```
STR-01 <- (nincs)
STR-02 <- (nincs)
STR-03 <- STR-24
STR-04 <- STR-03
STR-05 <- STR-03, STR-01
STR-06 <- (nincs)
STR-07 <- STR-06
STR-08 <- (nincs)
STR-09 <- STR-11
STR-10 <- STR-01, STR-29
STR-11 <- (nincs)
STR-12 <- STR-02
STR-13 <- STR-02, STR-09
STR-14 <- STR-09, STR-01
STR-15 <- STR-10, STR-11
STR-16 <- STR-29
STR-17 <- (nincs)
STR-18 <- (nincs)
STR-19 <- STR-01, STR-08
STR-20 <- STR-08
STR-21 <- (nincs)
STR-22 <- STR-16, STR-01
STR-23 <- STR-04, STR-02
STR-24 <- (nincs)
STR-25 <- STR-02, STR-24
STR-26 <- STR-24
STR-27 <- (nincs)
STR-28 <- (nincs)
STR-29 <- (nincs)
STR-30 <- STR-16
```

Kritikus út (a leghosszabb függőségi lánc): STR-01 (séma-verzió) -> STR-10 (dátumos terv) -> STR-15 (heti összegzés/emlékeztető); STR-01 -> STR-14 (értékelés, tanuló ajánló); STR-16 (kapuk) -> STR-22 (szinkron éles) -> STR-30 (opt-in mérés).

## 6. Backlog-tételek prioritás szerint

### P0 – Kritikus: törött működés, adatvesztés, biztonság, blokkoló infrastruktúra, súlyos használhatóság

| ID | Tétel | Súlyosság | Komplexitás | Függ | QW |
|---|---|---|---|---|---|
| `SPH-0001` | Alapanyag-helyettesítés: a profil szűrőinek (étrend, állapot, jelzők) érvényesítése | high | S | – | QW-01 |
| `SPH-0002` | Sérült mentés megőrzése felülírás előtt | high | S | – | QW-02 |
| `SPH-0003` | Séma-verzió és migrációs lánc a felhasználói állapothoz | medium | M | – |  |
| `SPH-0004` | Ismeretlen azonosítók ne vesszenek el csendben (árva-gyűjtő és alias-tábla) | high | M | `SPH-0003` |  |
| `SPH-0005` | Több lap/ablak egyidejű használata: utolsó írás nyer, adat elvész | medium | M | `SPH-0003` |  |
| `SPH-0006` | Üres bevásárlólista: az „Ugrás a heti tervhez" a kezdőlapra visz | medium | XS | – | QW-03 |
| `SPH-0007` | Időzítők: perzisztencia és hang/rezgés/értesítés lejáratkor | high | S | – | QW-04 |
| `SPH-0008` | Receptoldal vízszintes túlcsordulása 900–1099 px között | high | XS | – | QW-05 |
| `SPH-0009` | Étcsokoládé: tej-allergén de nincs animal jelző (vegán szűrő átengedi) | medium | XS | – | QW-06 |
| `SPH-0010` | AI-végpontok napi/globális költséghatára és kvótája (kapu a szerver bekötése előtt) | high | M | – |  |
| `SPH-0011` | Kifejezett beleegyezés az AI-küldés előtt (szöveg és fotó) | high | S | – | QW-07 |

### P1 – Alapélmény: navigáció, főoldal, receptfelfedezés/-részlet, tervező, főzési mód, közös design system

| ID | Tétel | Súlyosság | Komplexitás | Függ | QW |
|---|---|---|---|---|---|
| `SPH-0012` | Receptek mint elsődleges mobil-tab (a Felfedezés jelenleg a kezdőlapra visz) | high | M | – |  |
| `SPH-0013` | Mobil terület-almenü és csoportosított „Még" hub (3 oldal csak a Funkciótérképről érhető el) | high | M | `SPH-0012` |  |
| `SPH-0014` | Háromkérdéses onboarding a profil kitöltéséhez (cél, étrend/allergia, háztartás) | high | M | `SPH-0003` |  |
| `SPH-0015` | A „Ma" képernyő: célcsipek, Folytatás és Mai terv kártya | medium | M | `SPH-0012` |  |
| `SPH-0016` | Főzés befejezése: „Naplózom / Megettem" lezáró lépés (jelenleg zsákutca) | high | S | – | QW-08 |
| `SPH-0017` | Főzési mód mobil UI: Ébren tartás gomb takarása és kétértelmű „Leállítás" | medium | S | – | QW-09 |
| `SPH-0018` | Egységes időzítő-szolgáltatás és globális mini-sáv (két párhuzamos rendszer összevonása) | high | M | `SPH-0007` |  |
| `SPH-0019` | Keresés ikon fókusza és az AI-gyorslink automatikus futtatása | low | XS | – | QW-10 |
| `SPH-0020` | A két „AI-séf" összekeveredésének megszüntetése (helyi motor vs szerveres generatív) | medium | XS | – | QW-11 |
| `SPH-0021` | Toast: ne takarja a CTA-t; akció/visszavonás támogatása | medium | S | – | QW-12 |
| `SPH-0022` | Billentyűzet-fókusz ne csússzon a fix alsó tabsor alá (WCAG 2.4.11) | high | XS | – | QW-13 |
| `SPH-0023` | A „Még" gomb hozzáférhető neve kezdődjön a látható címkével (WCAG 2.5.3) | medium | XS | – | QW-14 |
| `SPH-0024` | Alapanyag-részlet párbeszédablak görgethető területe legyen billentyűzettel elérhető | medium | XS | – | QW-15 |
| `SPH-0025` | Bár: lapozás/„Továbbiak" (600 ital egyszerre, 131 képernyőnyi oldal) | high | S | – | QW-16 |
| `SPH-0026` | Akadémia: alapanyag-lista lapozása/keresőre építése (1019 gomb, 82 013 px) | medium | S | – | QW-17 |
| `SPH-0027` | Kamra és Profil: 1000 jelölőnégyzet helyett kereshető kiválasztó | high | M | – |  |
| `SPH-0028` | Alapanyag-jegyzetek, italok és receptlépések lusta betöltése (−177 KB gzip az első betöltésből) | medium | S | – | QW-18 |
| `SPH-0029` | Receptkereső debounce (nincs késleltetés, minden billentyű teljes újrarenderelést indít) | medium | XS | – | QW-19 |
| `SPH-0030` | Keresési index, relevancia-rangsor és részleges frissítés | medium | M | `SPH-0029` |  |
| `SPH-0031` | Felesleges angol feliratok magyarítása és egységes terminológia | low | S | – | QW-20 |
| `SPH-0032` | Alapértelmezett téma: „Rendszer szerint" a „Light" helyett | low | XS | – | QW-21 |
| `SPH-0033` | A heti terv sablon jellegének kimondása (nem naptári dátum) | medium | XS | – | QW-22 |
| `SPH-0034` | Konyha üres tervnél: hamis „A heti tervhez minden megvan" üzenet | low | XS | – | QW-23 |
| `SPH-0035` | Szerkesztői helykitöltő a fotó nélküli receptekhez (a kártyák ~84%-ánál üres hatás) | medium | S | – | QW-24 |
| `SPH-0036` | Hibás ételt mutató receptfotók eltávolítása (18 db, 9 teljesen más étel) | high | S | – | QW-25 |
| `SPH-0037` | Nem szabványos licenc-jelölésű 4 kép: ellenőrzés vagy eltávolítás | medium | XS | – | QW-26 |
| `SPH-0038` | Napló: összecsúszó bejegyzéssorok és háromsoros dátumnavigáció (390 px) | medium | S | – | QW-27 |
| `SPH-0039` | Töréspontok és tokenek egységesítése (23 féle @media) | medium | M | `SPH-0008` |  |
| `SPH-0040` | Bár: sötét sziget világos témában (20 hardcoded szín) és eltérő belső margó | medium | M | `SPH-0039` |  |
| `SPH-0041` | Adatmentés láthatósága: storage.persist(), Mentés-horgony a Profilban, emlékeztető | medium | S | – | QW-28 |
| `SPH-0042` | Adagváltó: gyorsgombok és érthető kiindulás (2,25 adag, 8 koppintás) | low | S | – | QW-29 |
| `SPH-0043` | Axe-futtatás a CI-ben és modál-állapotokra (0 új hiba kapu) | medium | M | `SPH-0023`, `SPH-0022`, `SPH-0024` |  |
| `SPH-0044` | Közös komponensek: gomb-hierarchia, KPI-csempe, dialógus-sablonok, 4 hero egységesítése | medium | L | `SPH-0039` |  |
| `SPH-0045` | Közös core-motorok: alapanyag-aggregáció, kamra-rangsor, percértelmező, szövegnormalizáló | medium | L | – |  |
| `SPH-0046` | Vékony stúdiók kivezetése: Kollekciók/szűrő-előbeállítások aliasokkal | high | L | `SPH-0012` |  |
| `SPH-0047` | app.js egységtesztek és a futó kód összehangolása a tesztelttel | medium | M | `SPH-0045` |  |

### P2 – Termékintelligencia: Konyha-OS, kamra, bevásárlás, perszonalizáció, AI, integrált folyamatok

| ID | Tétel | Súlyosság | Komplexitás | Függ | QW |
|---|---|---|---|---|---|
| `SPH-0048` | Automatikus tervező: a rejtett fitnessMeal küszöbök ne írják felül a profilt; vegán reggeli hiány | medium | M | `SPH-0049` |  |
| `SPH-0049` | Automatikus terv: üresen maradt slotok jelzése és oka | low | S | – | QW-30 |
| `SPH-0050` | Bevásárlólista: a „Listára" tett receptek legyenek láthatók és törölhetők a Listán | medium | S | – | QW-31 |
| `SPH-0051` | Meal Prep: a közös bevásárlási aggregációt használja (a listára tett receptekkel) | medium | S | `SPH-0045` | QW-32 |
| `SPH-0052` | Vásárlás beérkeztetése a kamrába („Megvettem" -> készlet) | medium | M | `SPH-0045` |  |
| `SPH-0053` | Főzés/naplózás után kamra-levonás | medium | M | `SPH-0016`, `SPH-0045` |  |
| `SPH-0054` | Értékelés és tanuló ajánló (nem kérem többet, nagyon tetszett) | medium | M | `SPH-0016`, `SPH-0003` |  |
| `SPH-0055` | Globális kereső (receptek, italok, alapanyagok, leckék, funkciók) | low | M | `SPH-0030`, `SPH-0012` |  |
| `SPH-0056` | Gyűjtemények: kedvencek és szakácskönyvek egy fogalomban, mentés a receptoldalról | low | M | `SPH-0003` |  |
| `SPH-0057` | Heti összegzés és opt-in emlékeztetők (tervezés, lejáró készlet) | medium | M | `SPH-0007` |  |
| `SPH-0058` | Automatikus helyi pillanatképek (forgó biztonsági másolat) és visszaállítás | medium | M | `SPH-0002`, `SPH-0003` |  |
| `SPH-0059` | Étrendi megfelelőségi jelvények a receptkártyán és oldalon (vegán, laktózmentes, …) | medium | M | `SPH-0060` |  |
| `SPH-0060` | Laktóz-szabály tisztázása (parmezán, pecorino, ghí) és dokumentálása | low | S | – |  |
| `SPH-0061` | Dátumhoz kötött naptári terv, előző hét másolása, terv-sablonok | high | L | `SPH-0003`, `SPH-0033` |  |
| `SPH-0062` | Bevásárlólista: kézi tétel és bolti sorrend/kategória-átrendezés | medium | M | `SPH-0050` |  |
| `SPH-0063` | A hét tervezett receptjeinek képei offline is (előtöltés) | low | S | `SPH-0064` |  |
| `SPH-0064` | Service worker: „Új verzió elérhető" és „Offline" jelzés | low | S | – | QW-33 |
| `SPH-0065` | Recept- és italadatok szétbontása (index + részletek) és JS-csomagolás | medium | L | `SPH-0028`, `SPH-0030` |  |
| `SPH-0066` | app.js (1710 sor) szétbontása nézet-modulokra | low | L | `SPH-0045` |  |
| `SPH-0067` | Halott kód és árva útvonalak törlése (viewPremiumLab, dailyOffers, #/academy) | low | S | – | QW-34 |
| `SPH-0068` | Szerver: felhasználónkénti jegy a megosztott belépőkód helyett; minimális kódhossz | medium | M | `SPH-0010` |  |
| `SPH-0069` | AI-recept determinisztikus utóellenőrzése a profil ellen, „AI-generált" jelölés | high | M | `SPH-0001`, `SPH-0059` |  |
| `SPH-0070` | Worker: strukturált naplózás, költség- és hibaarány-riasztás | medium | M | `SPH-0010` |  |
| `SPH-0071` | /v1/status szűkítése (import-hosztlista hitelesítés nélkül) | low | XS | – | QW-35 |
| `SPH-0072` | A szerveres réteg élesítési ellenőrzőlistája és füstteszt (backend.json origin: null) | high | M | `SPH-0010`, `SPH-0011`, `SPH-0070` |  |
| `SPH-0073` | CC BY-SA/GFDL (120 kép) feltételeinek teljesítése: módosítás-jelzés, licenc-URL | medium | M | `SPH-0037` |  |
| `SPH-0074` | Szezonális adat kiterjesztése: kézzel írt ~20 azonosító/hó helyett teljes alapanyag-szezonalitás | low | M | – |  |

### P3 – Élménybővítés: Bár, Akadémia, Pro, Közösség

| ID | Tétel | Súlyosság | Komplexitás | Függ | QW |
|---|---|---|---|---|---|
| `SPH-0075` | Italok strukturált hozzávalói (alapanyag-azonosító + mennyiség + egység) | medium | L | `SPH-0003` |  |
| `SPH-0076` | Home Bar: teljes hozzávaló-ellenőrzés és hiánylista | medium | M | `SPH-0075` |  |
| `SPH-0077` | Akadémia tartalmi bővítése (8 szöveges lecke) és a technikák a lépéseknél | low | L | `SPH-0026` |  |
| `SPH-0078` | Pro: beszállítói ár és árhistória a food cost-hoz (csak ha a Profi fókusz marad) | low | M | – |  |
| `SPH-0079` | Felhőszinkron: összefésülés, többféle adat, QR/háztartási kód folyamat, helyreállítás | medium | L | `SPH-0072`, `SPH-0003`, `SPH-0058` |  |
| `SPH-0080` | Vendégvacsora egységesítés: Országmenük + Vendégmenü + Restaurant at Home + Date Night + Bulikalkulátor | medium | L | `SPH-0046`, `SPH-0045` |  |
| `SPH-0081` | Opt-in, adatvédelem-barát teljesítménymérés (web-vitals) és hibajelentés | low | M | `SPH-0072`, `SPH-0011` |  |
| `SPH-0082` | Visszajelzés-csatorna a felhasználóktól | low | S | – |  |
| `SPH-0083` | A heti terv megosztása és nyomtatása (a lista már megosztható) | low | M | – |  |
| `SPH-0084` | Receptimport szövegbeillesztésből (helyi, szerver nélkül) | low | M | – |  |
| `SPH-0085` | Súlykövetés és trend a naplóban | low | M | `SPH-0003` |  |

### P4 – Tartalom és finomítás

| ID | Tétel | Súlyosság | Komplexitás | Függ | QW |
|---|---|---|---|---|---|
| `SPH-0086` | Receptlépések mélyítése (átlag 2,7 lépés; 80 sablonos azonos lépéssorú csoport) | medium | XL | – |  |
| `SPH-0087` | Magyar konyha bővítése (51/1000 recept, 5,1%) | medium | XL | – |  |
| `SPH-0088` | Fotóprogram: stílusirány, a legjobb 40–60 kiemelése, a fitnesz-konyha fotói (15/328) | medium | XL | `SPH-0036` |  |
| `SPH-0089` | 20 LOW_QUALITY és 21 alacsony felbontású kép cseréje | low | M | – |  |
| `SPH-0090` | Árva kép törlése és a caprese duplikált kép feloldása | low | XS | – | QW-36 |
| `SPH-0091` | Az ékezetes alapanyag-azonosító (babérlevel) kivezetése aliasszal | low | S | `SPH-0004` |  |
| `SPH-0092` | README és app ugyanazt mondja (a README első mondata még a régi étkezéstervező) | low | XS | – | QW-37 |
| `SPH-0093` | Fraunces serif: használat vagy eltávolítás (126 KB, ~16 elemen látszik) | low | XS | – | QW-38 |
| `SPH-0094` | A „--faint" és az accent szöveg-használatának szabályozása világos témán | low | XS | – | QW-39 |
| `SPH-0095` | Címsor-sorrend (Élmények) és egyedi régió-nevek (Pro) | low | XS | – | QW-40 |
| `SPH-0096` | Mobil tabsor-feliratok 11 px-ről legalább 12 px-re | low | XS | – | QW-41 |
| `SPH-0097` | forced-colors/prefers-contrast támogatás és informatív képleírás (alt) mező | low | M | `SPH-0022` |  |
| `SPH-0098` | Mikroszöveg-javítások (tükörfordítások, E/1, fejlesztői szóhasználat) | low | XS | – | QW-42 |
| `SPH-0099` | Oldalfejléc-fotók témához igazítása (Kamra: babsaláta, Profil: zabkása, Élmények: salátatál) | low | S | `SPH-0088` |  |
| `SPH-0100` | Emoji és vonalikon keveredésének megszüntetése; favicon 16/32 px | low | S | – |  |
| `SPH-0101` | Szószkönyvtár valódi szószrecepttel (ma 18 szószos étel) | low | L | `SPH-0046` |  |
| `SPH-0102` | Képgyorsítótár korlátja (LRU, max N MB) | low | S | – | QW-43 |
| `SPH-0103` | Kezdőlap: 1440 px-en üres jobb oszlop és 320 px-es fold | low | S | `SPH-0015` |  |

## 7. Kockázatok és ellenszerek

| Kockázat | Hatás | Ellenszer |
|---|---|---|
| A navigáció átépítése megtöri a mélylinkeket és a könyvjelzőket (07 §8) | Magas | minden régi útvonal alias; a `tests/browser.cjs` ~70 hivatkozásának regressziója; 25 munkafolyamat újrafuttatása |
| A séma-migráció hibája adatvesztést okoz | Magas | STR-01 legyen az első: fixture-ek, pillanatkép a migráció előtt, magasabb v esetén nem írunk |
| A tesztelt és a futó kód eltér (04 §5#5) | Közepes | STR-02/STR-24: a logika core/-ba, unit-teszt; halott kód törlése |
| A szerveres funkciók élesítése költség- és jogi kockázatot hordoz (11) | Magas | P0 kapuk; füstteszt; költséglimit a szolgáltatónál |
| A tartalmi munka (fotók, lépések, magyar konyha) hosszú és nem kódolható | Közepes | külön tartalmi sáv, a BOVITES.md folyamattal; ne blokkolja a funkciófejlesztést |
| A felhasználói igény több tételnél hipotézis (személyek: 07 §3; nincs kutatás) | Közepes | tervezési döntés előtt kártyaosztás/fa-teszt (07 §5.5); P3-as tételek csak validálás után |

## 8. Nem ellenőrizhető / korlátok

- Naptári ütemezés, csapatméret, kapacitás: NOT_VERIFIED (nincs adat); a komplexitás becslés.
- Éles környezet, valós felhasználói mérőszámok, versenytárs-élő vizsgálat: BLOCKED (hálózat, nincs analitika).
- Az 51–200. roadmap-tételek: nincs specifikáció a repóban (05 §4), ezért ezekkel való átfedés nem zárható ki; a 17-es dokumentum ezt jelzi.
- A pontozótábla pontjai az audit-dokumentumok leleteiből származó, indoklott szakértői értékelések; nem mért metrikák.
