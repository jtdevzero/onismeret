# 08 – Design-koncepciók és ajánlás (H fázis)

Dátum: 2026-12-10. Hatókör: a három izolált, statikus prototípus (`prototypes/a`, `prototypes/b`, `prototypes/c`), összevetésük és egy irány ajánlása. Az alkalmazás forrásához nem nyúltam. A kidolgozott design system: `09-DESIGN-SYSTEM-V2.md`.

Jelölések: VERIFIED = itt megnéztem/újraszámoltam; DOCUMENTED_ONLY = a prototípus-jegyzet állítása, itt nem ellenőriztem újra; INFERRED = következtetés; PROPOSED = javaslat; NOT_VERIFIED / BLOCKED = oka megadva.

## 0. Röviden

- **Három irány:** A Contemporary Culinary Studio (csendes, egybetűcsaládos, hajszálvonalas, fotó-központú), B Culinary Editorial (magazin-címlap, serif+sans, aszimmetria), C Cinematic Kitchen OS (sötét, filmes, kontextuális műveletek, főzésre optimalizált).
- **Ajánlás (PROPOSED):** **A mint alap** (tokenek, rács, komponensek, navigáció, sűrűség), **B-ből a serif hang szűken** (Fraunces csak Display/H1 és a receptcím; szerkesztői címlap-modul **csak válogatott, PREMIUM fotós tartalomra**), **C-ből a Főzési mód teljes felülete** (lépésenkénti hozzávalók, nagy időzítő, kontextuális „Főzés folyamatban" kártya, „Naplóba" lezárás), de **nem sötét-only**: a főzési mód az app témáját követi, egy koppintásos váltóval.
- **Miért nem egyetlen irány:** a katalógus 83,5%-a fotó nélküli (165/1000 receptnek van fotója), és a 197 képből csak 42 PREMIUM (12-IMAGE-AUDIT §1, §4). A B és a C vizuális ígérete a fotóra épül; az A a leginkább fotófüggetlen alap, de önmagában márka-differenciálás nélküli. A kombináció ott használ erős fotós megoldást, ahol a tartalom bírja, és ott marad csendes, ahol nem.
- A pontszámok (3. szakasz) szakértői, **nem felhasználói teszten alapuló** megítélések: ne tekintsük méréseknek.

## 1. Kontextus, amelyhez a döntést mérni kell

| Tény | Érték | Forrás |
|---|---|---|
| Receptfotó-lefedettség | 165/1000 = **16,5%** (alap 128/128, extra 37/872); italok 32/600 = 5,3% | `12-IMAGE-AUDIT.md` §1 (VERIFIED, metaadat) |
| Fitnesz konyha (a legnagyobb) | 15/328 = **4,6%** | uo. |
| Minőségi osztályok (197 kép) | PREMIUM **42** (34 recept + 8 ital), ACCEPTABLE 116, LOW_QUALITY 20, WRONG_DISH 18, DUPLICATE 1 | uo. §4 (VIZUÁLIS, kontaktlapon) |
| Szerkesztői sín (FEATURED) | 17/17 fotós | uo. §1 |
| Stílusegység | ~150 különböző fotós, 9 kirívó (INCONSISTENT_STYLE); nincs saját fotó | uo. §3–4 |
| Jelenlegi vizuális hang | egy sans (Manrope), a Fraunces 126 KB-ot kér, 16 elemen látszik; „generikus-fintech"; 3 vizuális dialektus (világos, sötét Bár-sziget, admin Pro) | `02-VISUAL-AUDIT.md` §3, §6.1 |
| Fotó nélküli kártya ma | `.ph-none` (ferde csíkozás + villa-kés ikon), a ~835 fotó nélküli receptnél | `02` §6; `etrend/src/css/20-components.css:87` |
| Már létező fotó nélküli kompakt kártya | `.rc-noimg .rc-media { aspect-ratio: 16 / 7 }` | `etrend/src/css/40-cards-home.css:13` (VERIFIED) |
| Akadálymentesség (mai) | 7/10; A1–A3 (Még-gomb név, fókusz a tabsor alatt, görgethető modal-régió) | `13-ACCESSIBILITY-AUDIT.md` §1 |
| Teljesítmény (mai) | LCP mobil (fojtott) 4,4–7,0 s; a Bár 13 231 DOM-elem; Fraunces 126 KB | `14-PERFORMANCE-AUDIT.md` §1–3 |
| Navigációs cél | A modell: Ma · Receptek · Terv · Konyha · Még (mindhárom prototípus ezt használja) | `07-INFORMATION-ARCHITECTURE.md` §5 |

Következmény: a „prémium" élményt nem lehet az egész katalógusra fotóval építeni; a rendszernek **fotó nélkül is méltóságteljesnek** kell lennie, a fotót pedig **jutalomként, nem feltételként** kell kezelnie.

## 2. A három koncepció

Közös: mindhárom statikus HTML+CSS (JS nélkül, a vezérlők nem működnek, minden oldalon prototípus-sáv), valós receptadatból és csak PREMIUM fotókból épült, a tápértékeket az alapanyagokból számolták (`macrosOf`), a szemléltető állapotok (Mai egyenleg, időzítők, kamra) „Minta adat"-ként jelöltek. Nem rajzoltak nem létező funkciót. Részletek: `prototypes/{a,b,c}/NOTES.md`.

### 2.1 Concept A – Contemporary Culinary Studio

Csendes, „stúdió" jellegű recepttár: a fotó az egyetlen nagy színfelület, minden más meleg semleges és tinta; hajszálvonalas kártyák, nincs árnyék, kis sugarak; az akcentus (kiégett agyag `#9A3716`) csak az elsődleges műveletnél, linkeknél, aktív tabnál és folyamatjelzőnél. Egyetlen betűcsalád (Manrope), szoros betűköz, 800-as súlykontraszt. Nincs NAGYBETŰS kicker, minimum 13 px. Világos és sötét téma azonos tokenszerkezettel. Navigáció: 07 A modellje (mobil alsó sáv, asztali 248 px oldalsáv + „Gyorsan" csoport).

| Mobil főoldal (390) | Asztali főoldal (1440) | Sötét témájú Konyha (390) |
|---|---|---|
| ![A mobil főoldal](prototypes/a/screens/mobile-home-390.webp) | ![A asztali főoldal](prototypes/a/screens/desktop-home-1440.webp) | ![A Konyha sötét](prototypes/a/screens/kitchen-dark-390.webp) |

| Receptfelfedezés (390) | Recept (1440) | Főzési mód (390) |
|---|---|---|
| ![A felfedezés](prototypes/a/screens/discover-390.webp) | ![A recept asztali](prototypes/a/screens/recipe-1440.webp) | ![A főzési mód](prototypes/a/screens/cook-390.webp) |

További képernyők: `prototypes/a/screens/mobile-home-dark-390.webp`, `desktop-home-dark-1440.png`, `cook-dark-390.png`, `cook-1440.png`, `cook-dark-1440.png`, `kitchen-390.png`, `kitchen-1440.png`, `recipe-390.png`, `discover-1440.png`.

Amit a képeken láttam (VERIFIED): a „Főzés indítása" gomb a 390×844-es első képernyőn belül van (agyagszínű, 52 px magas, mellette mentés-ikon); a hierarchia 1 hero + rövid számadatsor (idő · kcal · fehérje); az asztali hero kétoszlopos (fotó + sötét infópanel, a szöveg tömör panelen, nem a fotón); a recept asztali nézete kétoszlopos, ragadós alapanyag-panellel és számozott lépésekkel; a főzési módban a lépésszöveg nagy, a lépés hozzávalói kis kártyákban a cím alatt, az időzítő külön keretben, a „Következő" előnézet és a Előző/Következő gombpár rögzített lábléc.

- **Kontraszt:** 55 pár, mind megfelel (DOCUMENTED_ONLY, `prototypes/a/contrast.json`); a kulcspárokat a `09` újraszámolta (VERIFIED, 48/48 pár mindkét témában).
- **Erősségek:** legnagyobb vizuális konzisztencia és a legkisebb tokenkészlet (≈10 betűméret, 4 sormagasság, 9 térköz); a CTA mindenhol egyértelmű; nulla extra betöltés; a mai token-struktúrával (`bg/surface/ink/accent`, `[data-theme=dark]`) szinte 1:1 megfeleltethető (DOCUMENTED_ONLY a jegyzetből, a `00-tokens.css`-sel egybevetve VERIFIED).
- **Gyengeségek:** **a márka-differenciálás kicsi** (a mai terrakottához közeli akcentus, egy sans; a 02 „generikus-fintech" kritikáját nem oldja meg); a fotóminőségre épít, a **fotó nélküli kártyát nem tervezte meg**; a hajszálvonalas stílus kevesebb „gasztro-melegséget" ad; hosszú mobil főoldal (1 876 px a prototípuson); nem készült üres/hiba/betöltő állapot.

### 2.2 Concept B – Culinary Editorial

Magazin-címlap: a kezdőlap egyetlen „ma estére" történet nagy fotóval, serif címmel (Fraunces), két valós gombbal és egy receptlépésből vett idézettel. Alatta számozott gyűjtemények (01–05, serif számok), aszimmetrikus oszlopok (7/5, 5/4/5, eltolt középső kártya), CSS-oszlopos „masonry" felfedező, vastag vonalas szekciófejlécek. Serif csak címekben, idézetben, lépésszámban, időzítő-számban és a főzési lépésszövegben; a UI Manrope. Meleg papír (`#F7F2E8`), tinta, mély terrakotta (`#9A3818`), olíva, sáfrány (csak sötét felületen). A kalóriakövető háttérben.

| Mobil főoldal (390) | Asztali főoldal (1440) | Receptfelfedezés (390) |
|---|---|---|
| ![B mobil főoldal](prototypes/b/screens/home-mobile-390.webp) | ![B asztali főoldal](prototypes/b/screens/home-desktop-1440.webp) | ![B felfedezés](prototypes/b/screens/discover-390.webp) |

| Recept (390) | Főzési mód (390) | Konyha (390) |
|---|---|---|
| ![B recept](prototypes/b/screens/recipe-390.webp) | ![B főzési mód](prototypes/b/screens/cook-390.webp) | ![B Konyha](prototypes/b/screens/kitchen-390.webp) |

További: `prototypes/b/screens/discover-1440.webp`, `recipe-1440.png`, `cook-1440.png`, `kitchen-1440.png`.

Amit a képeken láttam (VERIFIED): a serif cím és a szerkesztői felvezető valóban megkülönböztető hangot ad, az asztali főoldal a legtávolabb esik a „fintech" benyomástól; **mobilon a 390×844-es első képernyőn a „Főzés indítása" gomb nincs benne** (a teljes szélességű fotó és a cím tölti ki); a főzési módban a nagy serif lépésszám és az időzítő szép, de a 3. lépés Előző/Következő gombpárja az első képernyő alsó szélén levágva látszik (nem ragadós). A hero-fotó (shakshuka) a kávéscsésze és pirítós miatt kevert kompozíció: a 12-IMAGE-AUDIT „INCONSISTENT_STYLE" problémája a szerkesztői elrendezésben látványosabb.

- **Kontraszt:** 26 pár, mind megfelel (DOCUMENTED_ONLY, `prototypes/b/contrast.py`); axe nem futott (NOT_VERIFIED).
- **Erősségek:** valódi differenciálás (serif + sans hang), a termék legerősebb eszközét (fotó, főzés) állítja előtérbe; a gasztronómiai relevancia legmagasabb; kevés szín, kb. 19 KB CSS tokenekkel.
- **Gyengeségek:** **fotófüggés**: a magazinhatás a katalógus 83,5%-ánál összeomlik (a jegyzet maga is kimondja); alacsonyabb információsűrűség (kevesebb recept fér a képernyőre, lassabb szűrés/összehasonlítás); a CSS-oszlopos masonry hosszú listán és fókuszsorrendnél (oszloponkénti olvasási sorrend) gondot okozhat, hosszú nevekkel nem tesztelt; szerkesztői tartalom-munkafolyamat és tartalomfelelős kell (kézi válogatás, idézet); a Konyha/Napló adatmunkamenetei nem „szerkesztőiek"; a főoldali hero mobilon 1440×1440 px forrás (shakshuka.webp, nem méretezett); a Noir téma, 320 px, zoom, képernyőolvasó nem vizsgált.

### 2.3 Concept C – Cinematic Kitchen OS

A konyha mint sötét, fókuszált munkafelület: egész szélességű fotós hero **sötét scrimen**, egyetlen főcselekvés képernyőnként; **kontextuális műveletek** (a folyamatban lévő főzés külön, parázs-keretes „Főzés folyamatban" kártyán a Ma képernyőn; a Konyhán a „következő étkezés" visz a fő gombot); fókuszált főzési felület navigáció nélkül. Fraunces a címekben, Manrope a UI-ban. Négyszintű felületemelés (`#0F0E0D` → `#2C2824`), parázs-akcentus (`#FF8F55`), CSS-adatvizualizáció (gyűrű `conic-gradient`, makrósávok, egy összetett energiaeloszlás-sáv). Mellé világos „napfényes" tokenkészlet (`.theme-daylight`).

| Mobil főoldal (390) | Asztali főoldal (1440) | Receptfelfedezés (390) |
|---|---|---|
| ![C mobil főoldal](prototypes/c/screens/home-mobile-390.webp) | ![C asztali főoldal](prototypes/c/screens/home-desktop-1440.webp) | ![C felfedezés](prototypes/c/screens/discover-390.webp) |

| Főzési mód, 2. lépés (390) | Főzési mód asztali (1440) | Elkészült (390) |
|---|---|---|
| ![C főzési mód](prototypes/c/screens/cook-390.webp) | ![C főzési mód asztali](prototypes/c/screens/cook-1440.webp) | ![C elkészült](prototypes/c/screens/cook-done-390.webp) |

| Előkészítés (390) | Napfényes főzési mód (390) | Konyha (390) |
|---|---|---|
| ![C előkészítés](prototypes/c/screens/cook-ingredients-390.webp) | ![C napfényes](prototypes/c/screens/cook-daylight-390.webp) | ![C Konyha](prototypes/c/screens/kitchen-390.webp) |

További: `prototypes/c/screens/cook-step3-390.webp`, `cook-1440.png`, `cook-done-1440.png`, `cook-ingredients-1440.png`, `cook-daylight-1440.png`, `recipe-390.png`, `recipe-1440.png`, `kitchen-1440.png`, `discover-1440.png`.

Amit a képeken láttam (VERIFIED): a főzési mód mobilon a haladáscsík (4 szegmens), a nagy lépésszöveg kiemelt időtartammal, a 132 px-es időzítő-gyűrű 08:42-vel, az „Ehhez a lépéshez" hozzávaló-csip mennyiséggel és a rögzített Előző/Következő gombpár hüvelykujj-zónában a legkidolgozottabb főzési felület a háromból; asztalon háromoszlopos (lépéslista, lépés + időzítő, pipálható hozzávalólista); az „Elkészült" képernyő **„Naplóba (398 kcal)"** gombbal zárja a láncot (ez a `03-UX-AUDIT` N6 zsákutca megoldása); a „Főzés folyamatban" kártya a Ma képernyőn a `03` N7-et (Folytatás csak a Konyhán) oldja meg.

- **Ellenőrzés:** axe-core 0 szabálysértés mind a 18 nézeten (DOCUMENTED_ONLY a jegyzetből; a futtatást itt nem ismételtem); kontrasztok sötét és napfényes készletre számoltak (`prototypes/c/tools/contrast*.json`); a scrim-szabály: fotón szöveg csak ≥ .70 effektív scrim-alfánál (a `09` újraszámolta a saját tokenjeire, lásd ott).
- **Erősségek:** a fotó főszereplő és a sötét felület „tartja" a színeket; főzésnél nagy, magas kontrasztú tipó és gombok távolról is használhatók; a kontextuális műveletek az IA-elvekhez (5. elv: nincs zsákutca) illeszkednek; tiszta CSS vizualizáció, nincs `backdrop-filter`, nincs animáció.
- **Gyengeségek:** **sötét mint alapértelmezett márkakép** (a mai app világos alapú; erős külső fényben a sötét felület tükröződik, ez INFERRED, valódi eszközön NOT_VERIFIED; a nyomtatott/megosztott nézetek és a „friss, könnyű" márka átgondolást kérnek); a hero **felnagyítja a forrásfotó hibáit**; fotó nélküli recept sötét felületen gyorsan „üresnek" hat (nem tervezett állapot); **új adat kell**: lépés–hozzávaló kapcsolat (ma `steps` szöveglista és `items`, nincs kapcsolat), előkészítő képernyő új funkció; két téma × minden komponens = dupla regressziós felület (a VISUAL-QA már ma 8 viewport × 2 téma); a Konyha mobilon hosszú (1736 px).

## 3. Összehasonlító mátrix

**Módszer.** 0–10 pont, egész számok, szakértői megítélés a prototípusok képei, jegyzetei és a repó auditjai alapján; felhasználói teszt, valódi eszköz és Safari/Firefox nélkül. A kért „12 szempont" listájában 11 tétel szerepel; a 12.-et a „mobil/desktop használhatóság" **két külön sorra bontásával** kaptam (PROPOSED értelmezés). Összpontszámot **nem** adok: a szempontok súlya döntés kérdése, a hamis pontosság félrevezetne. Az „Ajánlott kombináció" oszlop **cél-/várható érték (INFERRED)**, nem mérés.

| # | Szempont | A Studio | B Editorial | C Cinematic | Ajánlott kombináció (várható) |
|---|---|---|---|---|---|
| 1 | Prémium megjelenés | 7 | 8 (csak PREMIUM fotóval; 83,5%-nál 3–4) | 8 (csak PREMIUM fotóval; fotó nélkül 4) | 8 |
| 2 | Márka-differenciálás | 4 | 8 | 7 | 7 |
| 3 | Vizuális konzisztencia | 9 | 6 | 7 | 8 |
| 4 | Gasztronómiai relevancia | 6 | 9 | 7 | 8 |
| 5 | Mobil használhatóság | 8 | 7 | 8 | 8 |
| 6 | Desktop használhatóság | 8 | 6 | 8 | 8 |
| 7 | Akadálymentesség | 8 | 7 | 8 | 8 |
| 8 | Információs hierarchia | 9 | 7 | 8 | 9 |
| 9 | Tartalom-skálázhatóság (1000 recept, fotó nélküli kártyák, hosszú nevek) | 7 | 4 | 5 | 7 |
| 10 | Megvalósíthatóság a mai kódbázisban | 9 | 7 | 6 | 7 |
| 11 | Teljesítmény | 8 | 6 | 7 | 7 |
| 12 | Hosszú távú karbantarthatóság | 9 | 5 | 6 | 7 |

### Indoklás szempontonként

1. **Prémium megjelenés.** A fotók A-ban vonzók, de a fotó nélküli (83,5%) kártya nem tervezett. B és C fotóval a legerősebb, de a fotó nélküli állapotuk a leggyengébb (B: üres magazinoldal; C: üres sötét blokk). A pontszám tehát **feltételes**: nem a legjobb képernyők, hanem a leggyengébb tartalom számít a „prémium" hitelességén (a 01 audit: a stúdiók hiteltelenítik a „Prémium" jelzőt).
2. **Márka-differenciálás.** A: egy sans, a mai terrakottához közeli agyag, a 02 „generikus" kritikája változatlan. B: a serif+sans hang a legtávolabb a fintech-benyomástól. C: a sötét felület + parázs-akcentus karakteres, de a „sötét food-app" kategória (INFERRED, versenytárs-összevetés BLOCKED, lásd `06`) nem egyedi.
3. **Vizuális konzisztencia.** A a legszűkebb tokenkészlet. B aszimmetrikus elrendezései oldalanként egyedi szabályok; a fotók heterogenitása itt látszik legjobban. C négy emelési szint és két téma, következetes, de a kettős téma komponensenként két ellenőrzendő állapot.
4. **Gasztronómiai relevancia.** B (kiadvány-hang, idézet a receptből, gyűjtemények) a legerősebb; C a főzési folyamatot szolgálja ki a legjobban (lépés–hozzávaló, időzítő); A semleges.
5. **Mobil.** A: CTA az első képernyőn, alsó 5 elemű sáv. C: egy főcselekvés/képernyő, hüvelykujj-zóna gombok. B: az első képernyőn nincs CTA, a fotó 1440 px-es forrás.
6. **Desktop.** A: oldalsáv, hero-split, ragadós alapanyag-panel, 4 oszlopos rács. C: háromoszlopos főzési nézet, „konyhapult". B: elegáns, de a felfedező/szűrő munkafolyamat lassabb, a masonry nem ideális 1000 elemre.
7. **Akadálymentesség.** Mindháromnál kiszámolt AA-kontrasztok és 44 px feletti célok. A kontrasztot a `09` újraszámolta (48/48). C axe-futása a jegyzet szerint 0 szabálysértés (DOCUMENTED_ONLY), az A-n és B-n axe nem futott (NOT_VERIFIED). C kockázata a tükröződés (NOT_VERIFIED), B-é a masonry olvasási sorrendje. Egyik sem tesztelt képernyőolvasóval.
8. **Információs hierarchia.** A: 1 hero, ≤3 adatsor a kártyán, szekciónként 1 „Mind" link. C jó (egy főcselekvés), de a Konyha-bento sűrű. B a főoldalon a legerősebb történetmesélés, a mélyebb oldalakon gyengébb.
9. **Skálázhatóság.** Az A rácsa bírja a sűrű, szűrhető listát, a fotó nélküli kártya viszont hiányzik (a mai `.rc-noimg` 16:7 megoldás használható). B-nél a masonry és a kevés recept/képernyő gyenge; C-nél a hero-központú elrendezés a fotó nélküli receptekre nincs megoldva.
10. **Megvalósíthatóság.** A: elsősorban CSS és tokenértékcsere (`src/css/*.css`, `python3 etrend/build.py`), a komponensek egyeznek a mai sablonokkal. B: a hozzávaló/hero sablon szerkezeti változás, fotó-arány metaadat és `alt` hiányzik; becslés 1–2 nap token + 3–5 nap főoldal/recept (a jegyzet becslése, INFERRED). C: lépés–hozzávaló adat, előkészítő képernyő, 3 oszlopos főzési nézet, dupla téma-QA.
11. **Teljesítmény.** A: Fraunces elhagyható (−126 KB, `02`/A jegyzet), nincs új JS. B: a Fraunces minden nézeten, nagy hero-képek. C: CSS-only vizualizáció (olcsó), de a hero a LCP-jelölt és nincs `srcset` (a repóban egy méret van). Valós Lighthouse-mérés egyiken sem készült (NOT_VERIFIED); a `14` az irányadó.
12. **Karbantarthatóság.** A: kevés érték, egy család. B: szerkesztői tartalom-folyamat és tartalomfelelős kell, ennek hiányában csak automatikus (adat-alapú) gyűjtemények. C: két téma × minden komponens, a scrim-szabály fotónként nem garantálható.

## 4. Ajánlás (PROPOSED)

### 4.1 Az irány: „A alap + B szerkesztői hang szűken + C főzési mód"

| Réteg | Honnan | Mit veszünk át | Korlát |
|---|---|---|---|
| **Alap** | A | Token-szerkezet (`bg/surface/ink/accent`, világos/sötét azonos szemantikával), meleg semleges paletta, agyag-akcentus, hajszálvonalas kártyák, kis tokenskála, 44–52 px vezérlők, 248 px oldalsáv + 5 elemű alsó sáv, 1 hero/oldal, ≤3 adatsor/kártya, nem NAGYBETŰS kicker | – |
| **Hang** | B | Fraunces **csak** Display és H1 szinten, a receptcímen és a főzési lépésszámon; „Ma estére" szerkesztői felvezető (egy lépésből vett idézettel); számozott gyűjtemények **csak** válogatott (PREMIUM fotós) tartalomra | A UI, a szám, a gomb, a kártyacím Manrope marad; nincs aszimmetria és nincs masonry a funkcionális oldalakon |
| **Főzés** | C | Főzési mód teljes felülete: haladáscsík, „Ehhez a lépéshez" hozzávalók, nagy időzítő-gyűrű, rögzített Előző/Következő gombpár, asztali háromoszlop, „Elkészült → Naplóba" lezárás; „Főzés folyamatban" kontextuális kártya a Ma képernyőn és asztalon a jobb sávban; **Előkészítés (mise en place)** képernyő mint PROPOSED új funkció | **Nem sötét-only:** a főzési mód az app témáját követi (világos = a C „napfényes" változata), egy koppintásos váltóval; sötét alapértelmezés csak mérés után (NOT_VERIFIED) |

### 4.2 Hogyan kezeli ez a 16,5%-os fotó-lefedettséget

1. **Három kártyaváltozat, nem egy:** fotós kártya; **fotó nélküli kártya** (a mai `.rc-noimg` 16:7 médiasávból kiindulva, tonális felület + étkezés-ikon + konyha-felirat, soha nem hamis fotó, a „soha hamis ételfotó" elv megmarad: `12-IMAGE-AUDIT` §1); kompakt sor. Specifikáció: `09` §7.5, §7.12.
2. **Fotó-rangsor megmarad:** a fotós receptek előre kerülnek (a mai viselkedés, `app.js:297` a 12-es audit szerint), így a rács tetején mindig az erősebb tartalom áll.
3. **Szerkesztői/filmes modul csak PREMIUM fotóra** (PROPOSED adatmező: `photoGrade` vagy külön kiemelés-lista; ma ilyen mező **nincs**, a minősítés csak a `12` kontaktlapos elemzésében van). A hero, a gyűjtemény-borító és a „Elkészült" fotó csak ezekből választ; a 18 WRONG_DISH és 20 LOW_QUALITY kép ne kerüljön semmilyen kiemelt helyre (adatjavítás: `12` §4).
4. **Nincs fotó a főzési módban kötelezően:** a C „Elkészült" képernyőjének fotója opcionális; hiányában a lezárás tipográfiai („Jó étvágyat!" Fraunces).
5. **Fotó-metaadat:** az `aspect-ratio` a tényleges méretből (B prototípus megoldása) és az `alt` mező hiányzik az adatmodellből (`12` §2); a rendszer ezeket feltételezi (PROPOSED adatbővítés), de nélkülük is működik (alapértelmezett 4:3, `alt=""`).
6. **A tartalmi hiány nem designhiba:** a kombináció a magazin-hatást nem ígéri a katalógus egészére; a fotókampány (a 12-ben felsorolt PREMIUM sáv bővítése) külön, tartalmi feladat.

### 4.3 Miért gyengébbek az elvetett részek

| Elvetett rész | Eredet | Miért gyengébb (bizonyítékkal) |
|---|---|---|
| **Sötét-only alap** | C | A mai márka világos és friss (`BRAND-IDENTITY`, a C jegyzet is jelzi); a tükröződés valódi eszközön nem igazolt (NOT_VERIFIED), a nyomtatott/megosztott nézetek világosak; a két téma már ma is dupla QA, a sötét-only csak a fotó nélküli kártyán „üres" blokkokat adna. Megoldás: a téma-követő főzési mód. |
| **Teljes szélességű filmes hero minden recepthez** | C | Felnagyítja a forrásfotók hibáit (150 fotós, 9 kirívó, 20 LOW_QUALITY, 18 WRONG_DISH); a 960 px forrás nagy hero-ként életlen lehet; 83,5%-nál nincs mit mutatni. Marad: A hero-split szerkezet, szöveg tömör panelen (nem a fotón), a filmes scrim csak a `09` §2.7 szabály szerint. |
| **Aszimmetrikus, eltolt elrendezés és CSS-oszlopos masonry** | B | Oszloponkénti olvasási/fókuszsorrend, hosszú listán és hosszú neveken nem tesztelt (B jegyzet), csökkenti az információsűrűséget (a szűrés/összehasonlítás lassabb); a funkcionális oldalak (Terv, Lista, Kamra) nem profitálnak. Marad: számozott gyűjtemény a főoldalon, korlátozott darabszámmal. |
| **Fotó-hero a mobil főoldal teteje, a CTA a hajtás alatt** | B | A 390×844-es képen a „Főzés indítása" nem látszik (VERIFIED); a 01 audit szerint ez a termék első CTA-ja. A-ban a CTA az első képernyőn van. |
| **Serif mindenhol (számok, időzítő, gombok)** | B | Teljesítmény (Fraunces minden nézeten) és olvashatóság; az adat-számoknál a Manrope tabuláris számai kiszámíthatóbbak. Marad: Display/H1/receptcím. |
| **Hajszálvonalas, egybetűs „csak A"** | A | Önmagában nem old meg márka-differenciálást (02: „generikus-fintech"), és a fotó nélküli kártyát sem. Ezért kell mellé B hangja. |
| **Szerkesztői kézi válogatás mint kötelező folyamat** | B | Új tartalmi munkafolyamat és felelős kell; a 01 audit szerint a mai csapatban nincs. Marad: automatikus (idő, konyha, szezon alapú) gyűjtemények, a kézi válogatás opcionális. |
| **„Konyha-OS" önálló stúdió-hangulat (Cinematic OS)** | C | A 01/03 audit épp a modulok szétszóródása ellen érvel; a kontextuális művelet elve marad, a „OS" metafora nem. |

### 4.4 Kockázatok és nyitott döntések

| # | Kockázat / döntés | Állapot | Javasolt lépés |
|---|---|---|---|
| 1 | Fraunces-hang vs. teljesítmény: ma 126 KB (2 fájl) és `font-display: swap` (`00-tokens.css:3-6`) | NOT_VERIFIED (nincs mért hatás a prototípuson) | A `09` `--font-display` tokenje miatt egy sor a visszaváltás Manrope 800-ra; döntés előtt mérés a `14` módszerével |
| 2 | Főzési mód olvashatósága valódi konyhában (távolság, kéz, fény) | NOT_VERIFIED (méretek a konvencióhoz mért javaslatok) | Rövid helyszíni teszt; kapcsoló a világos/sötét közt |
| 3 | A „sötét főzési mód alapértelmezett?" kérdés | Nyitott | Alapérték: az app témája; döntés tesztek után |
| 4 | Lépés–hozzávaló kapcsolat adat | PROPOSED adatbővítés (ma nincs: C jegyzet §2) | Heurisztikus hozzárendelés + kézi javítás; amíg nincs, a hozzávalók a teljes listában jelennek meg |
| 5 | Fotó-minősítés mező (`photoGrade`), `alt`, `width/height` | Hiányzik | Adatbővítés a `10-DATA-ARCHITECTURE` szerint; nélkülük a kiemelt modulok kézi listából dolgoznak |
| 6 | Safari/Firefox/valódi eszköz | NOT_VERIFIED mindhárom prototípusnál (csak Chromium) | Böngésző-mátrix a bevezetés előtt |
| 7 | Képernyőolvasós vizsgálat | NOT_VERIFIED | NVDA+Chrome, VoiceOver+Safari a kulcsfolyamatokra (`13` §5) |
| 8 | Felhasználói validáció | Nem történt | A koncepció-választás szakértői; legalább 5 fős preferencia- és feladatteszt javasolt |

## 5. Bizonyíték-index

- Prototípusok: `prototypes/a/NOTES.md`, `prototypes/b/NOTES.md`, `prototypes/c/NOTES.md`; képernyők `prototypes/{a,b,c}/screens/*.png` (a fent hivatkozott és megnézett képek: A `mobile-home-390`, `desktop-home-1440`, `discover-390`, `recipe-1440`, `kitchen-dark-390`, `cook-390`; B `home-mobile-390`, `home-desktop-1440`, `discover-390`, `recipe-390`, `cook-390`; C `home-mobile-390`, `home-desktop-1440`, `discover-390`, `cook-390`, `cook-1440`, `cook-done-390`).
- Auditok: `01-PRODUCT-AUDIT.md`, `02-VISUAL-AUDIT.md` (§3 tipográfia, §6 komponensek, §9 VF-001…VF-014), `03-UX-AUDIT.md` (N1–N12, §5–6), `07-INFORMATION-ARCHITECTURE.md` (A modell), `12-IMAGE-AUDIT.md`, `13-ACCESSIBILITY-AUDIT.md`, `14-PERFORMANCE-AUDIT.md`.
- Kód (olvasva, nem módosítva): `etrend/src/css/00-tokens.css`, `20-components.css:87`, `40-cards-home.css:13`.
- Újraszámolt kontrasztok: `09-DESIGN-SYSTEM-V2.md` §3; script: `/tmp/claude-0/s/332131126910/scratchpad/audit/ds/ds_contrast.py`.
