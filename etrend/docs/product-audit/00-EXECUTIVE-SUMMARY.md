# 00 – Vezetői összefoglaló (SPARHELT termék-, design- és funkcionális audit)

Állapot: audit kész, **a javaslatokat még nem néztük át, megvalósítás nem kezdődött**. Az éles oldal (GitHub Pages) innen nem érhető el (proxy, 403), ezért minden állítás helyi futtatáson és forráson alapul; éles igazolás sehol nincs (érettség 5-ös szint nem adható).

Jelölések: VERIFIED (futtatva/mérve/forráson látva), INFERRED, PROPOSED, NOT_VERIFIED, BLOCKED. A részletek és a bizonyítékok a hivatkozott fájlokban vannak.

## 1. Mai állapot
- A termék működő, jól tesztelt mag köré épült: 1000 recept, 1000 alapanyag, 600 ital, tervező, bevásárlás, kamra, napló, főzési mód. 29/29 egységteszt és a böngészőteszt zöld, 44 útvonal betölt JS-hiba nélkül (VERIFIED, [04](04-FUNCTIONAL-AUDIT.md)).
- Funkció-érettség (55 funkció): 4-es szint 14, 3-as 16, 2-es 22, 1-es 3; 0-s és 5-ös nincs. 24 működik, 17 részleges, 12 váz vagy szűrt lista, 2 duplikátum.
- A fő hiba nem a hiány, hanem a **szétszórtság és az egyenetlen mélység**: ~41 útvonalból 16–17 vékony „stúdió” (szűrt lista vagy linkelosztó), duplikált motorok, és a felfedezhetőség gyenge ([03](03-UX-AUDIT.md), [07](07-INFORMATION-ARCHITECTURE.md)).

## 2. Ami már működik
- Determinisztikus tervező (alapbeállításon 28/28 slot), tápérték- és költségszámítás, ellenőrzött katalógusadat (0 törött hivatkozás, 0 duplikált azonosító, a kcal/makró egyezés rendben).
- Natív modálok fókuszvisszaadással, skip link, 320 px-es reflow, axe: 0 kontraszt-szabálysértés ([13](13-ACCESSIBILITY-AUDIT.md)).
- Offline működés: váz, adatok és már látott képek (mérve helyi HTTPS-en, [14](14-PERFORMANCE-AUDIT.md)).
- Az AI-réteg őszinte: az „AI-séf” helyi szabálymotor, a generatív rész le van tiltva ([11](11-AI-INFRASTRUCTURE-AUDIT.md)).

## 3. Ami hiányos
- **Szerver:** az AI, fotóelemzés, URL-import és felhőszinkron kódja és Worker-tesztje megvan, de `data/backend.json` `origin: null`, így az élő szerver nincs bekötve (BLOCKED az ellenőrzés).
- **Onboarding és visszatérési horog nincs**: csendes alapprofil (80 kg, férfi, 35 év), se emlékeztető, se heti összegzés.
- **Fotók:** a receptek 16,5%-ához van kép, az italok 5,3%-ához, a Fitnesz-konyhának (328 recept) 4,6%-a ([12](12-IMAGE-AUDIT.md)).
- **Tartalom:** a „magyar konyha” állítás fedezete gyenge (51/1000 recept); 862 alapanyagot egyetlen recept sem használ.
- A 51–200. roadmap-tételek specifikációja nincs a repóban ([05](05-ROADMAP-RECONCILIATION.md)).

## 4. Ami törött vagy veszélyes (P0, VERIFIED)
1. **Adatvesztés:** sérült `etrend.v1` biztonsági mentés nélkül felülíródik; ismeretlen azonosítókat a `sanitize` csendben eldobja; két lap egymás adatát felülírja; nincs séma-verzió ([10](10-DATA-ARCHITECTURE.md)).
2. **Étrendi biztonság:** az alapanyag-helyettesítés megkerüli a profilszűrőket (vegetáriánusnak sonkát, sertésmentesnek sonkát ajánlhat); a vegán szűrő átenged egy tejet tartalmazó alapanyagot (étcsokoládé).
3. **Időzítők:** memóriában élnek, újratöltéskor elvesznek, lejáratkor nincs hang/rezgés/értesítés.
4. **Főzési lánc zsákutca:** a „Kész” nem naplóz és nem von le a kamrából.
5. **AI-kapuk hiányoznak** a szerver éles bekötése előtt: költséghatár, beleegyezés az AI-küldés előtt, az AI-recept ellenőrzése a profil ellen.
6. **Receptoldal vízszintes túlcsordulása** 900–1099 px között.

## 5. A tíz legsúlyosabb design-probléma ([02](02-VISUAL-AUDIT.md))
1. VF-001 receptoldal-túlcsordulás 900–1099 px között.
2. VF-002 kontrollálatlanul hosszú oldalak (Bár ~111 000 px mobilon, Akadémia ~82 000 px).
3. VF-003 a Napló sorai összecsúsznak, háromsoros dátumnavigáció.
4. VF-004 a Bár „sötét sziget” (20 keményen kódolt szín, a témaváltó hatástalan).
5. VF-005 tipográfiai széthullás: ~20 köztes méret, 772 szöveg 12 px alatt, a Fraunces 126 KB-ért alig látszik.
6. VF-006/017 emoji és ikon keveredik, elmosódó favicon, gyenge kontrasztú `--faint` és akcentus.
7. VF-008 23 különböző `@media` feltétel.
8. VF-009/010 a toast takarja a CTA-t; főzési módban az alsó sáv levágja az „Ébren tartás” gombot.
9. VF-011/013 a fotó nélküli receptek csíkozott placeholdert kapnak, több fotó nem illik a témához.
10. VF-012 offline működik, de nincs jelzés.

## 6. A tíz legsúlyosabb funkcionális probléma
1. Adatvesztési kockázatok (lásd 4/1).
2. Szűrő-megkerülés a helyettesítésnél (4/2).
3. Időzítők nem megbízhatók (4/3).
4. A főzés lánca megszakad (4/4).
5. Három párhuzamos alapanyag-aggregáció; a Meal Prep nem számolja a listára tett recepteket.
6. Az automatikus tervező rejtett szénhidrát/fehérje küszöbe felülírja a beállítást; vegánnál csak 21/28 slot telik meg.
7. Az `app.js`-nek (a logikát hordozó fájl) nincs egységtesztje; a tesztelt `dailyOffers` halott kód.
8. Nincs UI-teszt a Food Match, Budget Chef, Restaurant at Home, Remix, Szakácskönyvek, Gasztroútlevél, Home Bar, Tányér-mentés, export/import folyamatokra.
9. Az export `JSON.stringify(S)`: a saját fotók (IndexedDB) kimaradnak a mentésből.
10. A keresésnek nincs debounce-a, minden billentyű a teljes `main`-t újraépíti; mobilon (fojtva) az LCP 4,4–7,0 s.

## 7. Összevonandó funkciók
Lista/Bevásárlás-optimalizáló/Meal Prep (egy aggregációs motor), AI-séf/Budget Chef/Leftover Chef (egy „Mit főzzek” belépő kontextuális szűrőkkel), Date Night/Restaurant at Home/Vendégmenü (egy vendégség-modul), BBQ/Breakfast/Street/Dessert/Family (szűrt gyűjtemények), két időzítő-rendszer (egy tartós szolgáltatás), Kamra/Okos hűtő/Készlet, heti és havi terv, Gasztroútlevél és országmenük. Részletek: [03](03-UX-AUDIT.md) 3. szakasz, [16](16-IMPLEMENTATION-ROADMAP.md) STR-04.

## 8. Újratervezendő
Navigáció (A modell), főoldal („Ma”), főzési mód (v2), receptkártya fotó nélküli változata, Napló-nézet, Bár-lista (lapozás), Akadémia-lista, tipográfiai és színrendszer (tokenek), onboarding.

## 9. Hátrébb sorolandó
Professional Studio (csak termékdöntés után), Közösség/háztartás-szinkron (a szerver bekötéséig), szerveres AI-séf mint külön tab, Szerveres stúdió, a vékony stúdiók önálló menüpontként, további tartalom-bővítés a fotóprogram és a magyar mélyítés előtt.

## 10. Ajánlott vizuális irány ([08](08-DESIGN-CONCEPTS.md), [09](09-DESIGN-SYSTEM-V2.md))
Kombinált: az **A koncepció** (Contemporary Culinary Studio) az alap, benne a **B** szűk serif-hangja (Fraunces csak Display/H1/receptcím/lépésszám, szerkesztői modul csak PREMIUM fotós receptekre) és a **C** főzési mód felülete (nagy érintési célok, időzítő, hozzávaló-csipek) téma-követően, nem sötét-only. Indok: a fotó-lefedettség (16,5%, 42 PREMIUM kép) miatt a koncepció nem épülhet kizárólag fotóra; három kártyatípus kell (fotós, fotó nélküli, kompakt sor).

## 11. Ajánlott navigáció ([07](07-INFORMATION-ARCHITECTURE.md))
**A modell**: 5 fül (Ma · Receptek · Terv · Konyha · Még), mobil szegmentált almenükkel, a B-ből egy közös tartós időzítő mini-sávval, a C-ből célvezérelt „Ma” képernyővel. Az IA egyetlen `AREAS` konfigurációból építhető, a régi mélylinkek aliasolhatók.

## 12. Ajánlott termékarchitektúra
Közös domain-szolgáltatások (aggregáció, kamra-rangsor, normalizálás, időzítő, profil-szűrő) → vékony nézetek; verziózott állapotséma migrációs lánccal; lusta betöltött adatcsomagok; a szerver csak kapuk (költség, beleegyezés, profil-ellenőrzés) után. Részletek: [10](10-DATA-ARCHITECTURE.md), [16](16-IMPLEMENTATION-ROADMAP.md).

## 13. A következő 20 megvalósítási feladat
A backlog ([18](18-ENGINEERING-BACKLOG.json), 103 tétel) alapján, sorrendben: SPH-0001 (helyettesítés profilszűrő), SPH-0009 (étcsokoládé jelölő), SPH-0002, 0003, 0004, 0005 (adatintegritás), SPH-0007 (időzítők), SPH-0008 (túlcsordulás), SPH-0006 (üres lista link), SPH-0010, 0011 (AI-kapuk), SPH-0016 (főzés lezárása), SPH-0017 (főzési mód mobil UI), SPH-0022, 0023, 0024 (akadálymentesség), SPH-0025, 0026 (lapozás), SPH-0029 (debounce), SPH-0036 (hibás fotók eltávolítása). A teljes sorrend és az 5 hullám: [16](16-IMPLEMENTATION-ROADMAP.md); gyors nyereségek: [15](15-QUICK-WINS.md) (43 tétel).

## 14. Függőségek és blokkolók
- Éles ellenőrzés és mérés: BLOCKED (proxy); használati adat, valós eszköz, felhasználói teszt nincs.
- Szerveroldal: a Worker bekötése és a P0 kapuk megléte előtt az AI-funkciók nem élesíthetők.
- Képek: a licencek (120/197 CC BY-SA vagy GFDL, 4 nem szabványos) jogi áttekintést kérnek.
- Tartalom: a 51–200. roadmap-tételek specifikációja hiányzik; a 17-es dokumentum „nem duplikátum” állítása csak az 1–50-re igaz.

## 15. Dokumentumok
[01 Termék](01-PRODUCT-AUDIT.md) · [02 Vizuális](02-VISUAL-AUDIT.md) · [03 UX](03-UX-AUDIT.md) · [04 Funkcionális](04-FUNCTIONAL-AUDIT.md) · [05 Roadmap-egyeztetés](05-ROADMAP-RECONCILIATION.md) · [06 Versenytársak](06-COMPETITIVE-ANALYSIS.md) · [07 IA](07-INFORMATION-ARCHITECTURE.md) · [08 Koncepciók](08-DESIGN-CONCEPTS.md) · [09 Design system v2](09-DESIGN-SYSTEM-V2.md) · [10 Adat](10-DATA-ARCHITECTURE.md) · [11 AI](11-AI-INFRASTRUCTURE-AUDIT.md) · [12 Képek](12-IMAGE-AUDIT.md) · [13 Akadálymentesség](13-ACCESSIBILITY-AUDIT.md) · [14 Teljesítmény](14-PERFORMANCE-AUDIT.md) · [15 Gyors nyereségek](15-QUICK-WINS.md) · [16 Ütemterv](16-IMPLEMENTATION-ROADMAP.md) · [17 Roadmap 201–250](17-ROADMAP-201-250.md) · [18 Backlog](18-ENGINEERING-BACKLOG.json) · [19 Implementációs prompt](19-IMPLEMENTATION-PROMPT.md) · [20 Átadás](20-SESSION-HANDOFF.md)

## 16. Koncepció-képernyőképek
- A: [mobil főoldal](prototypes/a/screens/mobile-home-390.webp) · [asztali főoldal](prototypes/a/screens/desktop-home-1440.webp) · [főzési mód](prototypes/a/screens/cook-390.webp)
- B: [mobil főoldal](prototypes/b/screens/home-mobile-390.webp) · [asztali főoldal](prototypes/b/screens/home-desktop-1440.webp) · [főzési mód](prototypes/b/screens/cook-390.webp)
- C: [mobil főoldal](prototypes/c/screens/home-mobile-390.webp) · [asztali főoldal](prototypes/c/screens/home-desktop-1440.webp) · [főzési mód](prototypes/c/screens/cook-390.webp)

## 17. Szándékos korlátok
Nincs „teljes készültségi százalék”. A versenytársi cellák háttértudásra épülnek, nem élő megfigyelésre (BLOCKED, [06](06-COMPETITIVE-ANALYSIS.md)). A személyek és a modellajánlás hipotézis. A komplexitás- és haszonbecslések tervezői becslések.
