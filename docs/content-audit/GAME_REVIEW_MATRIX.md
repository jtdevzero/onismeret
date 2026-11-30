# Játékonkénti ellenőrzési mátrix

A felsorolás a kód katalógusai és a különálló belépőoldalak alapján készült. A játék létezésének, indításának vagy kártyaforrásának ellenőrzése önmagában nem teljes nyelvi audit. A fő auditdokumentum rögzíti a ténylegesen összevetett szabályokat és javításokat.

| Alkalmazás | Játék | Szövegforrás | Kézi audit státusza |
| --- | --- | --- | --- |
| Páros Est | Közelebb hozzád | `paros/app.js`, `paros/data.js` | Katalógus és kártyaforrás áttekintve; teljes dinamikus UX- és szabályaudit még nyitott |
| Páros Est | Flörtradar | `paros/app.js`, `paros/data.js` | Katalógus és kártyaforrás áttekintve; teljes dinamikus UX- és szabályaudit még nyitott |
| Páros Est | Igazság vagy kihívás | `paros/app.js`, `paros/data.js` | Katalógus és kártyaforrás áttekintve; teljes dinamikus UX- és szabályaudit még nyitott |
| Páros Est | Igen, nem, talán | `paros/app.js`, `paros/data.js` | Katalógus és kártyaforrás áttekintve; teljes dinamikus UX- és szabályaudit még nyitott |
| Páros Est | Szexről őszintén | `paros/app.js`, `paros/data.js` | Katalógus és kártyaforrás áttekintve; teljes dinamikus UX- és szabályaudit még nyitott |
| Páros Est | Mennyire ismersz? | `paros/app.js`, `paros/data.js` | Katalógus és kártyaforrás áttekintve; teljes dinamikus UX- és szabályaudit még nyitott |
| Páros Est | Emlékösvény | `paros/app.js`, `paros/data.js` | Katalógus és kártyaforrás áttekintve; teljes dinamikus UX- és szabályaudit még nyitott |
| Páros Est | Jövőnk mozaikja | `paros/app.js`, `paros/data.js` | Katalógus és kártyaforrás áttekintve; teljes dinamikus UX- és szabályaudit még nyitott |
| Páros Est | Közös bakancslista | `paros/app.js`, `paros/data.js` | Katalógus és kártyaforrás áttekintve; teljes dinamikus UX- és szabályaudit még nyitott |
| Páros Est | Pajzán pörgető | `paros/app.js`, `paros/data.js` | Katalógus és kártyaforrás áttekintve; teljes dinamikus UX- és szabályaudit még nyitott |
| Páros Est | Póz- és helyszínkocka | `paros/app.js`, `paros/data.js` | Katalógus és kártyaforrás áttekintve; teljes dinamikus UX- és szabályaudit még nyitott |
| Páros Est | Vágyjackpot | `paros/app.js`, `paros/data.js`, `paros/jackpot-core.js` | Katalógus és kártyaforrás áttekintve; teljes dinamikus UX- és szabályaudit még nyitott |
| Páros Est | Titkos kívánság | `paros/app.js`, `paros/data.js` | Katalógus, saját szabály, titkos átadás, válaszadás, mindkét eredmény, újrakezdés és törlés összevetve; a témaegyezés és a címek pontosítva; kapcsolódó böngészős regresszió sikeres |
| Páros Est | Szerepjáték | `paros/app.js`, `paros/data.js` | Katalógus és kártyaforrás áttekintve; teljes dinamikus UX- és szabályaudit még nyitott |
| Társasest | Impostor | `tarsas/app.js, data.js` | Leltározva; a teljes kézi audit még nyitott |
| Társasest | Én még soha nem… | `tarsas/app.js, data.js` | Leltározva; a teljes kézi audit még nyitott |
| Társasest | Ki a legvalószínűbb? | `tarsas/app.js, data.js` | Leltározva; a teljes kézi audit még nyitott |
| Társasest | Szóbomba | `tarsas/app.js, data.js` | Leltározva; a teljes kézi audit még nyitott |
| Társasest | Vérfarkas / Maffia | `tarsas/app.js, data.js` | Leltározva; a teljes kézi audit még nyitott |
| Társasest | Kódnevek | `tarsas/app.js, data.js` | Leltározva; a teljes kézi audit még nyitott |
| Társasest | Kerülőút | `tarsas/games-party.js` | Katalógus, teljes játékmodul, szabályok, állapotok, gyorstalpaló és próbakör szövege összevetve; kapcsolódó regresszió sikeres. A beágyazott tényadatok külső igazolása külön feladat |
| Társasest | Mutasd! | `tarsas/games-party.js` | Katalógus, teljes játékmodul, szabályok, állapotok, gyorstalpaló és próbakör szövege összevetve; kapcsolódó regresszió sikeres. A beágyazott tényadatok külső igazolása külön feladat |
| Társasest | Közös hullám | `tarsas/games-social.js` | Katalógus, teljes játékmodul, szabályok, állapotok, gyorstalpaló és próbakör szövege összevetve; kapcsolódó regresszió sikeres. A beágyazott tényadatok külső igazolása külön feladat |
| Társasest | Sztorilánc | `tarsas/games-social.js` | Katalógus, teljes játékmodul, szabályok, állapotok, gyorstalpaló és próbakör szövege összevetve; kapcsolódó regresszió sikeres. A beágyazott tényadatok külső igazolása külön feladat |
| Társasest | Skála | `tarsas/games-quiz.js` | Katalógus, teljes játékmodul, szabályok, állapotok, gyorstalpaló és próbakör szövege összevetve; kapcsolódó regresszió sikeres. A beágyazott tényadatok külső igazolása külön feladat |
| Társasest | Becsüld meg! | `tarsas/games-quiz.js` | Katalógus, teljes játékmodul, szabályok, állapotok, gyorstalpaló és próbakör szövege összevetve; kapcsolódó regresszió sikeres. A beágyazott tényadatok külső igazolása külön feladat |
| Társasest | Kamulexikon | `tarsas/games-bluff.js` | Katalógus, teljes játékmodul, szabályok, állapotok, gyorstalpaló és próbakör szövege összevetve; kapcsolódó regresszió sikeres. A beágyazott tényadatok külső igazolása külön feladat |
| Társasest | Álomképek | `tarsas/games-dreams.js` | Leltározva; a teljes kézi audit még nyitott |
| Társasest | Homlok! | `tarsas/homlok/` | Leltározva; a teljes kézi audit még nyitott |
| Társasest | Éjfél után – Activity18 | `tarsas/activity18/` | 840 feladvány és statikus szabályszöveg átolvasva; a teljes dinamikus UX-audit nyitott |
| Társasest | Harry Potter-kvíz | `tarsas/harry-potter/` | Leltározva; a teljes kézi audit még nyitott |
| Társasest | Átkozott döntések | `tarsas/atkozott/` | Leltározva; a teljes kézi audit még nyitott |
| Társasest | 5 másodperced van! | `tarsas/quickfive/` | Leltározva; a teljes kézi audit még nyitott |
| Társasest | Közös kvíz | `tarsas/kozos-kviz/` | Leltározva; a teljes kézi audit még nyitott |
| Társasest | Mini Arcade: Reflexpárbaj, Célvadászat, Memóriamester | `tarsas/arcade/app.mjs`, `logic.mjs`, `index.html` | Szövegek és a léptetőgomb működése összevetve; végső játékos után Végeredmény felirat javítva |
