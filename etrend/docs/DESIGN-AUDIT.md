# SPARHELT – design audit (az átalakítás előtti állapot)

Alap: a `main` ágon élő „Étrend" app (https://jtdevzero.github.io/onismeret/etrend/), 12 mobil- és asztali képernyőkép a `qa/before/` mappában, mérések a `qa/perf-before.json`-ban.

## Megállapítások
| Terület | Állapot | Következmény |
|---|---|---|
| Arculat | „Étrend" név, emoji-alapú ikonok, Cardo/Inter betűk, beige/barna paletta | Nem egyedi, nem prémium; az emoji-ikonok platformonként eltérnek |
| Navigáció | Felső szöveges fülek + „Még" legördülő, a kezdőlap egy kalóriaszámláló („Ma") | A funkciók 60+ útvonalon szétszórva, nincs információs architektúra; a kezdőlap napi kalóriaadat, nem ihlet |
| Receptkatalógus | Sűrű lista bélyegképekkel, sok szűrő egy sorban | Mobilon nehéz böngészni, a fotók kicsik |
| Receptoldal | Hosszú, egyszínű oldal, külön „Hol kapható?" minden hozzávalónál | Zsúfolt, nincs szerkesztőségi hierarchia; főzőmód csak lépéslista |
| Tervező | 7 oszlopos rács | Mobilon használhatatlanul apró |
| Bár / stúdiók | Egyszerű listák, osztály nélküli HTML | Egységes látvány hiányzik |
| CSS | Egyetlen 72 KB-os kézzel szerkesztett `styles.css` | Nehezen karbantartható, nincsenek tokenek |
| Teljesítmény (mért) | Kezdőlap LCP 564 ms, 1422 KB, 32 kérés; katalógus 3667 KB, 68 kérés; recept LCP 728 ms | Az eredeti képek 960×960 px-esek, bélyegkép nincs |

## Megőrzendő
Adatok és logika (1000 recept, 138 alapanyag, ~200 ital az audit idején; azóta 1000 alapanyag és 600 ital), a `localStorage` séma (`etrend.v1`, visszafelé kompatibilis), útvonalak és mélylinkek, szigorú CSP (nincs inline stílus/szkript), a kamra/lista/napló/felhőszinkron logika.

## Ismert korlátok (nem szimuláljuk)
- 1000 receptből csak 165-nek van licencelt fotója (Wikimedia Commons), a többi ikonos helyőrzőt kap.
- Nincs hűtő/fagyasztó helymegadás, beszállítói ár, árhistorika, bor/tea adat, szavazás/esemény/meghívó.
- Szabad szöveges generatív AI csak a szerver oldali Workerrel lehetséges (a háttérszolgáltatás origin jelenleg nincs bekötve).
