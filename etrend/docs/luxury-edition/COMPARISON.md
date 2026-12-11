# Látványterv ↔ megvalósítás összevetés

Az öt generált koncepció (home-desktop, recipes, kitchen, ai-chef, experiences) és a valós alkalmazás képe egymás mellett: `comparisons/*-ref-vs-impl.jpg`. Az összes képernyő (390×844; 8 desktop 1440×900; 6 világos téma) a `blueprints/` mappában, jegyzék: `blueprints/manifest.json`.

## Szándékos eltérések (a funkció és a hozzáférhetőség elsőbbséget élvez)
| Terület | Látványterv | Megvalósítás | Ok |
|---|---|---|---|
| Hero fotó | éttermi, stúdióminőségű | a katalógus tényleges (licencelt) fotója | nincs képgeneráló eszköz; hamis fotót nem használunk |
| Értékelések, „Premium”, számlálók | minta-adat | nincs; csak valós adat (lejáró/lista/kamra/időzítő darabszám) | a spec tiltja a kitalált értékeket |
| Mobil nav | 6 fül egyes koncepciókon | 5 fül + „Még” | spec: 5 elsődleges cél |
| Receptrács | 3 oszlop | 2 oszlop mobilon | spec |
| Márvány | fotórealisztikus | eredeti procedurális Portoro-ihletésű textúra, csak keretező felületen | licenc/eredetiség, olvashatóság |
| Márkajel | lángos S, „Kitchen OS” | egyszerűsített S + láng (SVG) | eredeti jel, monokróm változatokkal |
| Mai menü miniatűrökkel | jobb oszlop | „Mai terv” kártya a hero alatt | meglévő funkció megőrzése |
| Elemzések (Intelligence) | külön képernyő | `#/elemzes`: csak helyi, determinisztikus mutatók | nincs kitalált AI-meglátás |

## Állapot
Minden képernyő IMPLEMENTED a manifestben; „APPROVED/VERIFIED” csak felhasználói jóváhagyás, ill. éles ellenőrzés után lehet.
