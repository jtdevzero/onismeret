# Páros Est – fejlesztési nyilvántartás

Indulás: 2026-11-29. Fejlesztői ág: `codex/paros-premium-phase-1`. Az éles `main` és a GitHub Pages oldal e szakaszban nem módosul.

Jelölések: `[x]` elkészült és az elérhető ellenőrzés sikeres; `[~]` folyamatban vagy részben igazolt; `[ ]` tervezett.

## P0 – Alapvető minőség

- [~] Teljes mobilos és asztali böngészős regressziós teszt. A meglévő Playwright-csomag 320/880 px nézeteket és játékfolyamatokat céloz, de ezen a futtatókörnyezeten a `/usr/bin/chromium` hiányzó belső binárisa miatt nem indul. A `.github/workflows/paros-regression.yml` CI-folyamat működik; az első futás 320 px-nél túl magas kezdőlapot/kártyát jelzett. Kompakt mobil CSS javítás került be, újbóli futtatás szükséges. Külön 320/390/768/1024 px képernyőképes QA-artefaktumot generálunk.
- [~] Titkos válaszadás és adatvédelmi folyamatok ellenőrzése. Kódszintű kontroll: memóriában tartott válaszok, képernyőtakarás, összevetés utáni törlés; böngészőben még ellenőrizendő.
- [~] 14 játék indításának és befejezésének végigtesztelése. A teljes csomag meglévő tesztjei több titkos választós, jackpot és felnőtt játékmódot fednek le; új teszt hét közvetlen beszélgetős/kockás/szerepjáték módot teljes körig játszik. A legújabb tesztkiegészítés CI-eredménye még várat magára.
- [~] Felnőtt tartalmak és határszűrés felülvizsgálata. A tiltott mintákra, jelölőkre és a jackpot szűrésére vonatkozó automatizált tesztek sikeresek; a szövegek teljes manuális szerkesztői felülvizsgálata hátravan.

## P1 – Prémium megújulás

- [~] Egységes design system és CSS-rendezés. A `premium.css` korábbi ütköző tokenjeit összevontuk; közös szín-, fókusz-, kártya- és interakciós szabályok kerültek be. A történetileg egymásra rakott `style.css` teljes tisztítása és eszközös vizuális QA még hátravan.
- [~] Kezdőlap és játékkatalógus áttervezése. A meleg, szerkesztőségi kártyák mellé az esti ajánló, kész játékívek, saját est és napi kérdés a 14 elemű katalógus elé került. Teljes információarchitektúra- és vizuális QA még hátravan.
- [~] Hangulatalapú intelligens játékajánló. A korábbi működő 3 paraméteres ajánló látható, nyitott, hangsúlyos felületet kapott; bővebb hangulatok és determinisztikus ajánlási tesztek hátravan.
- [~] Egységes játékkártyák, animációk és átadási képernyők. A titkos válaszok, a privát határlisták és a képernyőtakarás közös átadófelületet használ; CSS-alapú lakatpiktogramot, egységes kártyasarkokat, választásjelzéseket és visszafogott átmeneteket kaptak. A CI vizuális csomag már a privát átadást és a beszélgetőkártyát is lefényképezi, személyes válaszok nélkül. Eszközös vizuális QA még kell.
- [~] Csomagválasztás és beállítások egyszerűsítése. A „Szexről őszintén” alapból a nyugodt alapcsomaggal indul; a nyers 18+ csomag kifejezett kiválasztást igényel. Az egyéb játékonkénti beállítások további UX-egyszerűsítése még hátravan.

## P2 – Tartalmi fejlesztés

- [~] Teljes kérdésbank szerkesztői ellenőrzése. Automatikus tiltott téma-, hossz-, címke-, csomagon belüli és csomagok közötti 90%-os hasonlóságteszt sikeres; három további közel azonos kártya átfogalmazva. A teljes manuális hangnemi ellenőrzés hátravan.
- [x] Keresztcsomagos pontos ismétlések eltávolítása: 6 átfedés javítva, új globális tartalmi regressziós teszt hozzáadva.
- [x] Új humoros és abszurd kérdéscsomagok: `Nevessünk!` (Közelebb hozzád) és `Lehetetlen döntések` (Flörtradar), 24+24 új, nem 18+-os elem; tartalmi teszt sikeres.
- [~] Romantikus/érzelmi és explicit intenzitás szétválasztása: a „Közelebb hozzád” játék külön érzelmi mélység szűrőt kapott (1–3), míg az explicit tartalom továbbra is külön, 18+-os csomagválasztással és megerősítéssel érhető el. A többi játékra való kiterjesztés és teljes böngészős QA még szükséges.
- [~] Tematikus 20/40/60 perces esték. Három új, több játékból álló kész játékív (`quick20`, `together40`, `deeper60`) és a korábbi 20/40/60 perces egyjátékos ajánló; az időkeret becslés, nem garantált játékidő. Böngészős végigjátszás és kézi időmérés még szükséges.

## P3 – Extra élmény

- [~] Játékmenet-végi közös összefoglaló: a többjátékos esték utolsó állomásán megjelenik a végigjátszott játékok listája és egy közös zárókérdés, személyes válaszok tárolása nélkül. Automatikus böngészős teszt hozzáadva, CI-verifikáció még kell.
- [~] Saját est összeállítása: két vagy három játék kiválasztható sorrendben, egyetlen munkamenetre; a kezdőértékek két külön játék és opcionálisan üres harmadik állomás. A következő játék automatikus indítási útvonala a meglévő `arc` logikát használja. Böngészős regressziós teszt hozzáadva, eredménye ellenőrzendő.
- [~] Kedvenc játékok és gyorsindítás: a játékbeállításból csillagozható játékok a kezdőlapon gyorsindítóként szerepelnek; alapból csak memóriában élnek, opcionális helyi tárolással. Böngészős regressziós teszt hozzáadva, eredménye még ellenőrizendő.
- [~] Finom hang- és haptikus visszajelzések: beállításokban külön be-/kikapcsolható, alapból néma, rövid szintetizált hang és támogatott eszközön haptika; az engedély csak munkamenetre szól. Böngészős működési teszt és valódi eszközös UX-ellenőrzés még kell.
- [x] Második telefonos mód külön megtervezése: `MASODIK_TELEFON_TERV.md` protokollal, adatvédelmi elvárásokkal és tesztforgatókönyvekkel. Megvalósítás még nincs; jelenleg egy telefonos és helyi, szerver nélküli modell.

## Tesztnapló

| Teszt | Eredmény | Megjegyzés |
| --- | --- | --- |
| `node --test paros/tests/content.test.cjs paros/tests/jackpot.test.cjs` | 12/12 sikeres | Tiltott témák, hossz, csomagismétlés és 90%-os hasonlóság, új humoros csomagok, címkék, jackpot |
| `node paros/tests/run.cjs` | Blokkolva | Hiányzó Chromium futtatható állomány; a böngészőletöltés 403-as hibával meghiúsult. Kedvenc játékokra is bővített teszt |
| `node paros/tests/jackpot-browser.cjs` | Nem futtatott | Ugyanaz a böngészőfeltétel |
| `node paros/tests/a11y.cjs` | Nem futtatott | Chromium és `axe-core` telepítés szükséges |

## Következő ellenőrzési kapu

1. Teljes Playwright + axe teszt működő böngészős CI-n. A `fb124ca` commitnál a teljes tesztcsomag sikeres volt; a következő futás a megváltozott képernyőtakaró feliratot ellenőrző régi teszt miatt hibázott. A tesztet a tényleges titkossági feltételekre javítottuk; az új futás szükséges.
2. 360/390/430/768/1024/1440 px vizuális ellenőrzés, fókusz- és kontrasztvizsgálat.
3. 14 játék végigjátszása, 18+ határlisták és titkos válaszadás kézi ellenőrzése.
4. Csak sikeres QA és kifejezett jóváhagyás után merge a `main` ágba.
