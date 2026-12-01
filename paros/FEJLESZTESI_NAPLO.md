# Páros Est – fejlesztési nyilvántartás

Indulás: 2026-11-29. Fejlesztői ág: `codex/paros-premium-phase-1`. Az éles `main` és a GitHub Pages oldal e szakaszban nem módosul.

Jelölések: `[x]` elkészült és az elérhető ellenőrzés sikeres; `[~]` folyamatban vagy részben igazolt; `[ ]` tervezett.

## P0 – Alapvető minőség

- [~] Teljes mobilos és asztali böngészős regressziós teszt. A GitHub Actions Playwright-folyamata az új arculatot tartalmazó `f6a4541` commiton sikeres; a 320/880 px regresszió fut, és 320/390/768/1024 px képernyőképek készülnek. A jelen kör teljes, egységesített felületei új CI-futást igényelnek; helyi böngésző a hibás Chromium-telepítés miatt nem érhető el.
- [~] Titkos válaszadás és adatvédelmi folyamatok ellenőrzése. Kódszintű kontroll: memóriában tartott válaszok, képernyőtakarás, összevetés utáni törlés; a GitHub CI-ben a titkos válaszadás/átadás regressziós tesztjei sikeresek. Valódi eszközös, két résztvevős ellenőrzés még szükséges.
- [~] 14 játék indításának és befejezésének végigtesztelése. Mind a 14 játék beállítóképernyője CI-ben ellenőrzött; a közvetlen beszélgetős/kockás/szerepjáték és titkos választós módokhoz automatikus végigjátszás tartozik, a jackpotnak külön böngészős tesztje van. A kézi, eszközös 14/14 átvételi teszt hátravan.
- [~] Felnőtt tartalmak és határszűrés felülvizsgálata. A tiltott mintákra, jelölőkre és a jackpot szűrésére vonatkozó automatizált tesztek sikeresek; a szövegek teljes manuális szerkesztői felülvizsgálata hátravan.

## P1 – Prémium megújulás

- [~] Egységes design system és CSS-rendezés. A jóváhagyott meleg bordó–terrakotta–pezsgő arculat minden képernyőn, a játékbeállításokon, választógombokon, értesítéseken, beállításokon és a jackpot kártyakeretén is egységesítve. A CSS közös betű-, fókusz- és interakciós tokeneket használ; a régi `style.css` teljes szerkezeti takarítása és vizuális QA még hátravan.
- [~] Kezdőlap és játékkatalógus áttervezése. A meleg, szerkesztőségi kártyák mellé az esti ajánló, kész játékívek, saját est és napi kérdés a 14 elemű katalógus elé került. Teljes információarchitektúra- és vizuális QA még hátravan.
- [~] Hangulatalapú intelligens játékajánló. Az időkeret–hangulat–merészség ajánló már öt hangulatot kezel (beszélgetős, nevetős, romantikus, játékos, pajzán), a pajzán hangulatban is ad 18+ nélküli, könnyed kezdést. Az összes 20/40/60 perc × hangulat × merészség kombinációra regressziós teszt került be. Még felhasználói ajánlásminőségi értékelés szükséges.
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

**2026-11-29, friss QA-állapot:** a `369cd007` commit GitHub Actions `46291809487` böngészős regressziója **sikeres** (Playwright, axe, képernyőképek). A 320/390/768/1024 px-es képsorozat elkészült; a 390 px-es *valódi* titkos átadási képet megnyitva is ellenőriztük, és a `setup-390.png` képtől eltér. A helyi 12/12 Node-tartalmi teszt sikeres. A korábbi, „új CI szükséges” megjegyzések itt historikusak, a friss állapotot ez a bejegyzés írja felül. A valós eszközös és teljes szerkesztői QA **továbbra is nyitott**; részletes teendők: [`QA_KEZI_ATVETEL.md`](QA_KEZI_ATVETEL.md).

1. Teljes Playwright + axe teszt működő böngészős CI-n. A `fb124ca` commitnál a teljes tesztcsomag sikeres volt; a következő futás a megváltozott képernyőtakaró feliratot ellenőrző régi teszt miatt hibázott. A tesztet a tényleges titkossági feltételekre javítottuk; az új futás szükséges.
2. 320/390/768/1024 px CI-képek és WCAG axe ellenőrzések, majd 430/1440 px és valódi mobilos szemrevételezés, fókusz- és kontrasztvizsgálat. A CI-képek a beállításokat és a jackpot indulását is tartalmazzák. Az első átadási képsorozat hibásan a beállítást mutatta, mert egy 18+-os játékot megerősítés nélkül akart indítani: nem fogadható el QA-bizonyítékként. Javítás: nem 18+-os titkos kvízmóddal készül, kötelező DOM-ellenőrzéssel, hogy valódi privát átadás látszik.
3. 14 játék végigjátszása, 18+ határlisták és titkos válaszadás kézi ellenőrzése.
4. Csak sikeres QA és kifejezett jóváhagyás után merge a `main` ágba.

## 2026-11-30 — új alap tervezésének hiteles leltára

A Társasesttel közös tervezés 1. fázisa elkészült: [leltár, megtartási térkép és R1-prioritások](../docs/tarsas-development/phase-1/README.md). A friss futó katalógus 14 páros játékot, a számláló 1472 kártyát/feladatot és ezen felül 12 szerepjáték-jelenetet igazol. Ebben az auditban a teljes `npm run test:paros` sikeres: 334 funkcionális, 72 jackpot-böngészős és 60 accessibility ellenőrzés, a tartalmi/szabálytesztekkel együtt. A korábbi, helyi böngészőhiányról szóló bejegyzések történetiek. Fizikai készülékes és teljes szerkesztői átvétel továbbra sincs késznek jelölve. Az alkalmazás és a személyes válaszok megőrzési szabálya nem változott.

## 2026-11-30 — a 2. tervezési fázis elkészült

A [közös termékterv](../docs/tarsas-development/phase-2/README.md) rögzíti a páros navigációt, beszélgetős és titkos válaszadó utakat, privát határlista-képernyőt, takarást és az eredmény játék-/csomagfüggő megengedését. A Közelebb hozzád és Flörtradar alap az R1 két páros mintája; a többi játék elérhető marad saját adapterrel. A személyes válasz memóriás, a jelölések/közös lista/saját lap csak külön opt-in alapján tartós. A specifikáció nem új megvalósítás vagy kéttelefonos Páros mód; a vizuális kidolgozás a következő fázis.

## 2026-11-30 — a 3. fázis vizuális mintái

A [kattintható közös galériában](../docs/tarsas-development/phase-3/index.html?screen=pair-home) a Páros est külön krém/korall/bordó és meleg sötét mályva arculatot kapott. Elkészült a csomagválasztó, hosszú beszélgetőkártya, titkos átadás és válasz, határlista, azonnali takarás, üres pakli, közös eredmény és közös lista látványterve. A közös mátrix 608 Chromium-elrendezést és 148 axe vizsgálatot ellenőriz; a minta nem ír személyes tárolóba. Ez vizuális átadás a következő fázis keretéhez, nem az éles Páros est lecserélése. A tényleges játéklogika, privát RAM-kezelés, saját offline cache és a 14 játék változatlan. Fizikai készülékes/screen reader/hardveres feedback átvétel nyitott. Részletek: [QA és korlátok](../docs/tarsas-development/phase-3/QA.md).
