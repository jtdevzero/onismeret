# Étrend

Heti étkezéstervező magas fehérjetartalmú, alacsony szénhidráttartalmú receptekkel. Szerver nélkül fut: minden adat a böngésző tárhelyén marad, az app telepíthető (PWA) és offline is működik.

## Mit tud

- **Heti terv:** 7 nap × 4 étkezés, napi és heti makrók a célhoz mérve, automatikus kitöltés a kizárások és a célok szerint.
- **Napló:** kalóriaszámláló; a tervből egy koppintással, receptből, alapanyagból vagy kézzel beírva naplózható az étel, napi összesítővel, vízfogyasztással és 7 napos diagrammal.
- **Recepttár:** 128 recept 23 konyhából (zászlós konyhaválasztóval, desszert- és bulisnack-szűrővel), italajánlóval, fotóval, makrókkal, elkészítési lépésekkel és YouTube-linkkel; keresés, szűrés, rendezés.
- **Bár:** 28 koktél és alkoholmentes ital kalóriával, szénhidráttal és könnyített változattal; véletlen ital, bulikalkulátor, bulisnackek; a megivott ital a naplóba kerül.
- **Kamra:** az otthon lévő alapanyagok bejelölése; a receptek aszerint rangsorolódnak, mennyi hiányzik hozzájuk.
- **Tányér:** saját étel összerakása alapanyagokból, élő makróösszesítéssel; a mentett étel a tervbe is betehető.
- **Bevásárlólista:** a heti tervből összesítve, a háztartás létszámára skálázva, bolti kiszerelésre kerekítve, a kamra levonásával; megosztható, másolható, nyomtatható.
- **Kizárások:** 12 allergén, 5 étrend, 5 egészségi állapot és egyenként tiltható alapanyagok.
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

```bash
python3 etrend/build.py              # index.html és sw.js újragenerálása
node --test etrend/tests/*.test.mjs  # számítások és adatok
node etrend/tests/browser.cjs        # böngészős végigjárás asztali és mobil méretben
python3 -m http.server -d etrend     # helyi megtekintés: http://localhost:8000
```

## Az adatokról

- A receptek makrói nincsenek beírva: az alapanyagok 100 g-ra vetített értékeiből számolódnak. A szénhidrát az európai címkézés szerint rost nélkül értendő.
- Az alapanyagok tápértékei általános táblázati értékek, nem egy konkrét termék címkéjéről valók; márkánként néhány százalék eltérés lehet.
- Az allergén- és állapotszűrés tájékoztató jellegű, nem orvosi tanács. A konkrét termék címkéje az irányadó.
- A bolti keresőlinkek a bolt saját keresőjére mutatnak; árat és készletet az app nem ismer.

## Képek és videók

A receptfotók a Wikimedia Commonsról származnak, szabad licenc alatt. A szerző, a licenc és a forrásoldal receptenként a `data/recipes.json` `img` mezőjében van, és a receptoldalon is megjelenik. A fotók illusztrációk: hasonló ételt mutatnak, nem pontosan az itteni recept szerint készültet.

A videólinkek külső YouTube-videókra mutatnak. Ahol nem volt a recepthez jól illő videó, a link YouTube-keresést nyit.
