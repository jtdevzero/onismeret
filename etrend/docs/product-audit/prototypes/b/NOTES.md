# Concept B – Culinary Editorial (prototípus, H fázis)

Izolált, statikus HTML+CSS prototípus (nincs JS, nincs külső könyvtár, nincs letöltött betűtípus). Minden oldal tetején: „Prototípus – a vezérlők nem működnek". Az app forrásához nem nyúltam.

## Fájlok
- `home-mobile.html` (390 px), `home-desktop.html` (1440 px), `discover.html` (receptfelfedezés), `recipe.html` (receptrészlet), `kitchen.html` (Konyha-vezérlőpult), `cook.html` (Főzési mód); mind reszponzív, a képernyőképek mindkét méretben elkészültek (a főoldal a saját méretében).
- `tokens.css` (színek, betűméretek, térközök, @font-face a repo `assets/fonts` fájljaira), `editorial.css` (közös komponensek), `pages.css` (oldalelrendezések).
- `screens/*.webp`: Playwright (Chromium), 390×844 és 1440×900 első képernyő, valamint `-full.webp` teljes oldal. A teljes oldalas képeken a ragadós alsó tabsáv a tartalom közepére „csúszik": felvételi műtermék.
- `generate.py` (a HTML-ek generálása a valós adatokból) és `contrast.py` (a lenti kontrasztszámítás, a `tokens.css`-t olvassa). A HTML-ek a végtermék; a generátor csak segédeszköz, nem része az appnak.
- Ellenőrzés: mind a 10 oldal×méret nézetben 0 törött kép, nincs vízszintes túlcsordulás (`scrollWidth == innerWidth`), a Fraunces és a Manrope betöltődik.

## Koncepció
Az első élmény nem műszerfal, hanem **magazin-címlap**: egyetlen „ma estére" történet nagy fotóval, szerif címmel, két valós gombbal (Főzés indítása, Recept), a recept egy lépéséből vett idézettel. Alatta válogatott gyűjtemények (Gyors vacsorák, Világkonyhák, Desszertek), számozott sorokkal, eltolt (aszimmetrikus) oszlopokkal. A koncepció a `01-PRODUCT-AUDIT.md` ajánlásához igazodik (szerkesztői recepttár, főzés-indító CTA, kevesebb, mélyebb), a navigáció a `07` „A modell"-jét követi (Ma · Receptek · Terv · Konyha · Még). A kalóriakövető a háttérben marad (makrósáv a kártyákon, „Mai egyenleg" a Konyhában).

## Tipográfia
- **Fraunces** (serif, változó 100–900): csak címek (display, h1–h3), idézetek, lépésszámok, időzítő-számok, a főzési mód lépésszövege. **Manrope** (sans): UI, adatok, metaadat, gombok, törzsszöveg. A kontraszt indoka: a serif a „kiadvány-hang", a sans a használhatóság. A `02-VISUAL-AUDIT.md` szerint a Fraunces ma 16 elemen jelenik meg, miközben 126 KB-ot költ: itt valóban kihasználjuk.
- Skála (tokenek): 12 / 14 / 16 / 18 / 22 / 28 / 36 / 48 / 64 / 88 px; 12 px a legkisebb (a 02 audit 772 db 12 px alatti elemet talált). Sormagasság: 1,05 (display), 1,15 (cím), 1,55 (törzs).
- A kickerek **nem nagybetűsek** (a 02 audit ezt az ékezetes magyar szövegnél olvashatósági hibának jelölte), hanem félkövér, színes, vonallal kísért sentence case.
- Betűtípus-forrás: kizárólag `etrend/assets/fonts/*.woff2` (relatív hivatkozás), rendszerbetűtípus-tartalékkal.

## Színek (tokens.css)
Meleg papír (`--paper #f7f2e8`, `--card #fffdf8`, `--paper-2 #eee6d4`), tinta (`--ink #1d1a16`, `--muted #5b5446`), mély terrakotta akcent (`--accent #9a3818`, szövegként is AA), olíva sáv (`--olive #34422a`), sáfrány (`--saffron #e3ad45`, csak sötét/olíva felületen), éjszaka (`--night #18150f`) a főzési módhoz. A terrakotta **nem** szerepel sötét háttéren szövegként (ott 2,56:1 lenne), a sötét felületen a sáfrány a kiemelő. A szöveg nem kerül fotóra: minden szöveg tömör felületen áll, így a kontraszt számolható.

## Kontrasztok (WCAG 2.2 AA, `contrast.py`, relatív luminancia; szöveg ≥4,5:1, UI-elem ≥3:1)
| Pár | Előtér | Háttér | Arány | Küszöb | Eredmény |
|---|---|---|---|---|---|
| Törzsszöveg a papíron | #1d1a16 | #f7f2e8 | 15.53:1 | 4.5:1 | OK |
| Törzsszöveg kártyán | #1d1a16 | #fffdf8 | 17.05:1 | 4.5:1 | OK |
| Másodlagos szöveg | #3b362e | #f7f2e8 | 10.74:1 | 4.5:1 | OK |
| Halvány szöveg a papíron | #5b5446 | #f7f2e8 | 6.72:1 | 4.5:1 | OK |
| Halvány szöveg kártyán | #5b5446 | #fffdf8 | 7.37:1 | 4.5:1 | OK |
| Halvány szöveg a sávon | #5b5446 | #eee6d4 | 6.03:1 | 4.5:1 | OK |
| Törzsszöveg a sávon | #1d1a16 | #eee6d4 | 13.95:1 | 4.5:1 | OK |
| Kiemelő (kicker, link) a papíron | #9a3818 | #f7f2e8 | 6.37:1 | 4.5:1 | OK |
| Kiemelő kártyán | #9a3818 | #fffdf8 | 7.0:1 | 4.5:1 | OK |
| Kiemelő a sávon | #9a3818 | #eee6d4 | 5.72:1 | 4.5:1 | OK |
| Fő gomb felirata | #ffffff | #9a3818 | 7.11:1 | 4.5:1 | OK |
| Főzési mód szöveg | #f4ecdc | #18150f | 15.51:1 | 4.5:1 | OK |
| Főzési mód másodlagos | #c4b9a1 | #18150f | 9.37:1 | 4.5:1 | OK |
| Sötét panel másodlagos | #c4b9a1 | #26211a | 8.21:1 | 4.5:1 | OK |
| Sötét panel szöveg | #f4ecdc | #26211a | 13.6:1 | 4.5:1 | OK |
| Sáfrány a főzési mód hátterén | #e3ad45 | #18150f | 8.96:1 | 4.5:1 | OK |
| Sáfrány a sötét panelen | #e3ad45 | #26211a | 7.86:1 | 4.5:1 | OK |
| Olíva sáv szövege | #f4ecdc | #34422a | 9.13:1 | 4.5:1 | OK |
| Sáfrány az olíván | #e3ad45 | #34422a | 5.27:1 | 4.5:1 | OK |
| Prototípus-felirat | #1d1a16 | #ffd84d | 12.53:1 | 4.5:1 | OK |
| Beviteli mező kerete | #8a806b | #f7f2e8 | 3.5:1 | 3:1 | OK |
| Mezőkeret kártyán | #8a806b | #fffdf8 | 3.84:1 | 3:1 | OK |
| Fehérje-sáv | #2f6d4b | #fffdf8 | 6.06:1 | 3:1 | OK |
| Szénhidrát-sáv | #a8690c | #fffdf8 | 4.4:1 | 3:1 | OK |
| Zsír-sáv | #6a55b8 | #fffdf8 | 5.73:1 | 3:1 | OK |
| Fókuszgyűrű | #1f5fbf | #f7f2e8 | 5.46:1 | 3:1 | OK |

Mind a 26 pár megfelel. Nem mértem: a fotók feletti szöveg (nincs ilyen), a böngésző saját állapotai, a Noir (sötét) téma az oldalakon (nincs a prototípusban; a főzési mód a sötét változat). Teljes axe-futtatás nem történt (NOT_VERIFIED); a koppintási célok: gombok és chipek 44–64 px magasak, a prototípusban ezek nem interaktívak.

## Elrendezési elvek
Aszimmetria (7/5 és 5/4/5 oszlopok, eltolt középső kártya, eltolt konyhacsempék); nagy fotó kevés szöveggel; számozott gyűjtemények (01–05, szerif számok); vékony vastag-vonalas szekciófejlécek; egyetlen akcentus; a fotó arányát a valós kép adja (`aspect-ratio` a tényleges méretből, a felfedezőoldal CSS-oszlopos „masonry" elrendezése); a főzési módban egy lépés, óriási számmal és szöveggel, „Ehhez a lépéshez" hozzávalókkal, időzítővel, előnézettel a következő lépésről.

## Valós tartalom és a képek
- Minden recept, hozzávaló, lépés, idő, makró az `etrend/data/recipes*.json` és `ingredients.json` adataiból jön; a makrót az alapanyagokból számoltam (a `js/core/nutrition.js` logikája szerint, egy adagra). A hozzávaló-neveket az `ingredients.json` adja.
- Képek: `etrend/assets/img/*.webp`, relatív hivatkozással. A generátor **kivételt dob**, ha egy képhez nem tartozik recept a `12-IMAGE-AUDIT.md` PREMIUM listájában, így csak PREMIUM kép került be (31 különböző recept-kép; WRONG_DISH, LOW_QUALITY, a duplikált caprese nem). Szerző/licenc a receptoldalon látható. Fenntartás: a `moqueca` PREMIUM, de a kép garnélát mutat, miközben a recept tőkehalat ír (nem kizárható, hogy ez eltérés; a 12-es audit ezt nem jelölte): érdemes ellenőrizni.
- Minta-állapotok, amelyek nem valós felhasználói adatok: a Konyha-oldal „következő étkezése", az időzítők (06:12), a kamra (15 tétel), a naplózott két étkezés. Ezek a felületen „Minta-állapot" jelzést kapnak, ahol releváns. Az „Ebből főzhetsz" arány valós számítás a minta-kamra és a receptek hozzávalói között. Az egyetlen kézzel írt szöveg: a rövid felvezetők („Négy lépés, 25 perc…", szekciócímek) és a „Mit főzzünk ma?" cím; ezek javaslatok (PROPOSED), nem az adatbázisból valók.
- Nem létező funkciót nem rajzoltam: csak a ma is meglévő képességek szerepelnek (keresés, étkezés-/konyhaszűrő, Főzés indítása, Tervbe/Listára, időzítők, kamra, napi egyenleg). A „Gyűjtemények" a meglévő sínek adatalapú megfelelői (idő ≤ 20 perc, konyha, desszert). Nem szerepel: élő frissítés, közösség, streak, AI-generált tartalom.

## Erősségek
- Valódi differenciálás: a szerif-sans hang és a fotó-központúság elkülöníti a „generikus fintech" Manrope-os megjelenéstől (02 audit 3. fejezet).
- A termék legerősebb eszközét, a fotót és a főzést állítja előtérbe, ahogy a 01 audit pozicionálása kéri.
- Magas kontraszt, nagy koppintási célok, kicsi, nem nagybetűs kickerek; a főzési mód konyhai távolságból olvasható (28 px mobil, 48 px asztali lépésszöveg).
- Kevés szín, kevés komponens: kicsi CSS (kb. 19 KB tokenekkel együtt).

## Gyengeségek és kockázatok
- **A koncepció a fotótól függ.** A 12 audit szerint a receptek 16,5%-ának van fotója, és csak 42 PREMIUM; a kataszter 83,5%-ánál a magazinhatás összeomlik. A prototípus szándékosan csak PREMIUM képeket használ, éles felületen a fotó nélküli receptek (főleg a Fitnesz, 328 recept, 4,6% fotó) csúnyán lógnának ki; helykitöltő-stílus (tipográfiai „címlap" fotó nélkül) kellene.
- A stílusegység hiánya (150 különböző fotós, 9 kirívó kép) szerkesztői elrendezésben sokkal látványosabb, mint egységes kártyarácsban.
- Alacsonyabb információsűrűség: kevesebb recept fér egy képernyőre, a szűrés és gyors összehasonlítás lassabb; a Konyha és a Napló munkamenetei (kamra, tömeges bevitel) kevésbé „szerkesztőiek", ott a koncepció csak a felső réteg.
- A valódi, hosszú adatok (hosszú receptnevek, 1000 elem) tördelését nem teszteltem; a CSS-oszlopos „masonry" hosszú listán és fókuszsorrendnél (oszloponkénti olvasási sorrend) gondot okozhat.
- Nem elemeztem: Noir téma, 320 px, nagy betűméret/zoom, képernyőolvasó; egyik sem ellenőrzött (NOT_VERIFIED).

## Megvalósíthatóság a jelenlegi kódbázisban
- Az app `src/css/00-tokens.css` tokenjei (`--bg`, `--ink`, `--accent`, `--font-serif` stb.) közvetlenül megfeleltethetők; a Fraunces és a Manrope már be van töltve (`--font-serif` létezik), új betűtípus nem kell. A váltás elsősorban CSS-munka: `40-cards-home.css`, `50-catalog-recipe.css`, főzési mód és Konyha stíluslapok; a `render()` sablonok (home.js, cards.js) kisebb szerkezeti változtatást kapnának (idézet, számozott sorok, fotó-arány megtartása).
- A makró-, idő-, lépésadat már rendelkezésre áll; **hiányzik** a fotó-arány metaadat (a prototípus a kép tényleges méretét használta; élesben `width/height` kellene a `recipes.json`-ba vagy build-lépésben), a „hasonló étel" és a „még halból" logika (egyszerű, alapanyag-címkékre épülő szűrés), és az `alt` mező (ma `alt=""`).
- A főzési mód lépésenkénti „Ehhez a lépéshez" hozzávalója ma a meglévő lépés–alapanyag kapcsolaton alapul (`cookmode-390.webp`); a prototípusban kézzel választottam ki két alapanyagot a 3. lépéshez.
- Becsült munka (INFERRED, nem mért): token- és tipográfiai csere 1–2 nap; főoldal és receptoldal átdolgozása 3–5 nap; felfedező és Konyha 3–4 nap; tesztek (`tests/browser.cjs` ~70 route-hivatkozás) a szerkezetváltozás miatt frissítendők.

## Teljesítmény és karbantartás
- Betűtípus: nincs új fájl; a Fraunces (126 KB) eddig alig látszott, itt minden nézeten használt, ezért a `font-display:swap` mellett érdemes a címsor súlyokra előtöltést (preload) mérni (nem mértem).
- Képek: a nagy kártyák 960 px széles WebP-ket (átlag ~60 KB) töltenek; mobilon kisebb méretű (`t/` 480 px) változatok használhatók. A prototípus a teljes méretű fájlokat tölti be mindenhol és nem használ lusta betöltést (így a képernyőképek teljesek); élesben `loading="lazy"` és `srcset` kell. A főoldali hero mobilon 1440×1440 px forrás (shakshuka.webp): ezt a 12 audit nem jelölte, de érdemes méretezni.
- Karbantartás: a koncepció szerkesztői tartalmat ígér (válogatás, idézet, gyűjtemények). Ennek hiányában az automatikus (adat-alapú) gyűjtemények (idő, konyha, szezon) használhatók, ahogy a prototípus is; a kézi szerkesztés új, szerkesztői munkafolyamatot (és tartalomfelelőst) igényel. A fotóválasztás és a licenc-megjelenítés (CC BY-SA ~60%) jogi felülvizsgálatot kér (12 audit §3).
- A CSS egyszerű, tokenvezérelt; a szerkesztői elrendezések (CSS grid, `aspect-ratio`, CSS-oszlopok) modern böngészőkben működnek, JS nélkül; nincs új függőség.
