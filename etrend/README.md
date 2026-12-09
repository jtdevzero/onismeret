# Étrend

Heti étkezéstervező magas fehérjetartalmú, alacsony szénhidráttartalmú receptekkel. Az alapfunkciók a böngészőben futnak, az app telepíthető (PWA) és offline is működik. Az opcionális szerverfunkciók külön bekötést igényelnek. [Étrend szerver](worker/README.md)

## Mit tud

- **Heti terv:** 7 nap × 4 étkezés, napi és heti makrók a célhoz mérve, automatikus kitöltés a kizárások és a célok szerint. A Mai ajánlat a közép-európai szezonalitást, a kamrát és a kedvenceket veszi figyelembe, és üres ebéd- vagy vacsorahelyre adható.
- **Napló:** kalóriaszámláló; a tervből egy koppintással, receptből, alapanyagból vagy kézzel beírva naplózható az étel, napi összesítővel, vízfogyasztással és 7 napos diagrammal.
- **Ma.** A naplózott energia, a makrók, a víz és a mai terv egy nézetben. Innen a tervezett étkezést és egy pohár vizet is közvetlenül naplózhatsz.
- **Recepttár.** 1002 recept 22 országból és a Fitnesz válogatás. A fotós országválasztó, a Legújabb rendezés és az ékezetfüggetlen kereső segít a böngészésben. A Fotós receptek válogatás ország szerint is szűrhető. A recepteket a találati kártyáról elmentheted, a Főzőmódot a receptlap tetejéről indíthatod.
- **Bár.** 200 koktél és alkoholmentes ital adagonkénti kalóriával, szénhidráttal és könnyítési tippekkel. A Bárkóstoló öt ízvilágban mutat egymás mellett egy alkoholos és egy alkoholmentes italt. Az italok naplózhatók, a bulikalkulátor az alkoholmentes italok megadott arányával számol.
- **Kamra:** az otthon lévő alapanyagok bejelölése; a receptek aszerint rangsorolódnak, mennyi hiányzik hozzájuk.
- **Tányér:** saját étel összerakása alapanyagokból, élő makróösszesítéssel; a mentett étel a tervbe is betehető.
- **Bevásárlólista:** a heti tervből összesítve, a háztartás létszámára skálázva, bolti kiszerelésre kerekítve, a kamra levonásával; megosztható, másolható, nyomtatható.
- **Kizárások:** 13 allergén, 5 étrend, 5 egészségi állapot és egyenként tiltható alapanyagok.
- **Beszerzés:** alapanyagonként keresőlinkek online boltokhoz és személyes vásárlási lehetőségek.

## Felépítés

| Hely | Tartalom |
|---|---|
| `data/ingredients.json` | alapanyagok: tápérték 100 g-ra, allergének, jelzők, kiszerelés |
| `data/recipes.json` | receptek: tételek grammban egy adagra, lépések, kép, videó |
| `data/drinks.json` | italok: hozzávalók, lépések, kalória, könnyített változat |
| `data/recipes-extra.json`, `data/drinks-extra.json` | külső bővítések helye; lásd `docs/BOVITES.md` (formátum, szabályok, kész prompt másik AI-nak) |
| `js/core/` | tiszta számítások: tápérték, kizárások, heti terv, bevásárlólista, napló, konyhák, italajánló |
| `js/ui/` | felület: nézetek, tárolás, diagramok |
| `src/shell.html`, `styles.css` | az oldal váza és a stílus |
| `build.py` | ebből készül az `index.html` és az `sw.js` (ezeket ne szerkeszd kézzel) |

A dizájnötletek és a kapcsolódó pull requestek az [Étrend tervei](docs/TERVEK.md) oldalon találhatók. A fejlesztési pontok és a kiadási ellenőrzések a [160 pontos nyilvántartásban](docs/IMPLEMENTATION-160.md) olvashatók.

Az **Országmenük** a Recepttárból érhetők el. Országonként egy háromfogásos menüt menthetsz, a főfogáshoz ajánlott italok a Bárból nyithatók meg. Az esti témát a Menüben kapcsolhatod, a Profilban a rendszer témáját is követheted. A receptlap nyomtatható, a katalógusrecept linkje közvetlenül másolható. A félbehagyott Tányér újratöltés után is folytatható.

```bash
python3 etrend/build.py              # index.html és sw.js újragenerálása
node --test etrend/tests/*.test.mjs  # számítások és adatok
node etrend/tests/browser.cjs        # böngészős végigjárás asztali, tablet- és mobilméretben
python3 -m http.server -d etrend     # helyi megtekintés: http://localhost:8000
```

## Az adatokról

- A receptek makrói nincsenek beírva: az alapanyagok 100 g-ra vetített értékeiből számolódnak. A szénhidrát az európai címkézés szerint rost nélkül értendő.
- Az alapanyagok tápértékei általános táblázati értékek, nem egy konkrét termék címkéjéről valók; márkánként néhány százalék eltérés lehet.
- Az allergén- és állapotszűrés tájékoztató jellegű, nem orvosi tanács. A konkrét termék címkéje az irányadó.
- A bolti keresőlinkek a bolt saját keresőjére mutatnak; árat és készletet az app nem ismer.

## Képek és videók

A Bárban nyiss meg egy italkártyát, majd válaszd az **Új kép** gombot. Innen megnyitható a ChatGPT az adott ital képleírásával, vagy feltölthető egy legfeljebb 15 MB-os saját kép. A feltöltött kép az eszköz böngészőjében marad, és bármikor visszaállíthatod a katalógusképet.

A receptlapon a **Saját ételfotó** gombbal helyi képet adhatsz a fogáshoz. A saját kép később eltávolítható és a katalóguskép visszaáll.

A receptek és italok részletein a **Kedvenc** gombbal menthetsz, majd a listában a **Kedvencek** szűrővel nézheted meg őket. A kedvencek a böngészőben és az exportált mentésben is megmaradnak.

A katalógus Wikimedia Commons-fotókat és jelölt AI-generált ételillusztrációkat használ. A Commons-fotók szerzője, licence és forrásoldala a katalógus `img` mezőjében és a receptlapon szerepel. Az AI-illusztrációk eredetét a receptlap kiírja. A fájlok és a képi QA állapota az [IMAGE-MANIFEST.csv](docs/IMAGE-MANIFEST.csv) nyilvántartásban található.

A videólinkek külső YouTube-videókra mutatnak. Ahol nem volt a recepthez jól illő videó, a link YouTube-keresést nyit.

Az atlasz országhatárai a Natural Earth 1:110m adataiból származnak. A pontok az országok címkéinek térképi koordinátái. A Natural Earth adatai közkincsnek minősülnek. [Felhasználási feltételek](https://www.naturalearthdata.com/about/terms-of-use/) · [Forrásadat](https://github.com/nvkelso/natural-earth-vector/blob/master/geojson/ne_110m_admin_0_countries.geojson)
