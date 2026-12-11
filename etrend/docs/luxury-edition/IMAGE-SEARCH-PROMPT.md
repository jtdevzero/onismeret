# Képkereső prompt (másold be egy új Claude Code munkamenet elejére)

> **Feladat:** az `etrend/` alkalmazás hiányzó recept- és italfotóinak pótlása **szabad licencű forrásból**, ellenőrizhetően, kis, tesztelt szeletekben.

## 0. Kiindulópont (mérd újra, ne higgy el semmit vakon)
- A katalógus 1000 recept + 600 ital. Fotója ~156 receptnek és ~32 italnak van; a többinél színes helykitöltő jelenik meg. A hiányzók listája: `etrend/docs/luxury-edition/IMAGE-QUEUE.csv` (`MISSING`, `P1` = nagy konyhák/italok előre).
- Olvasd el: `etrend/AGENTS.md`, `etrend/docs/BOVITES.md` (Képek fejezet), `etrend/js/core/credit.js` (licenc-megjelenítés), `etrend/tests/p1.test.mjs` (adatintegritás-tesztek).
- **Először ellenőrizd a hálózatot:** `curl -sI https://commons.wikimedia.org/w/api.php`. A korábbi sandbox proxyja tiltotta; ha most sem elérhető, **állj meg és jelezd**, ne találj ki forrást. Soha ne kerüld meg a proxyt.

## 1. Kemény szabályok (nem alkudhatók)
1. **Csak** Wikimedia Commons (vagy más, kifejezetten szabad licencű) kép: CC0, közkincs, CC BY, CC BY-SA. **Tilos:** NC/ND licenc, Google-találat, Pinterest, TikTok, éttermi/blog/stock oldal, ismeretlen eredet.
2. **AI-val generált kép nem kerülhet be** (BOVITES.md). A Black Marble MASTER-PROMPT engedné a generálást, de a repó szabálya erősebb: csak ha a felhasználó kifejezetten, írásban felülírja, és akkor is külön `generated` jelöléssel, a szabad forrású képektől elkülönítve.
3. Minden képhez kötelező az `img` mező: `{file, author, license, source}` (a `source` a Commons fájloldal tényleges URL-je). Szerzőt/licencet **az API-ból** vedd (`prop=imageinfo&iiprop=extmetadata|url|size`), ne fejből.
4. A kép **tényleg az adott ételt/italt** mutassa. Rossz étel, kamu fotó, ismétlődő kép, arc/rendszám/márka/szöveg a képen, vízjel, alacsony minőség (< 800 px a hosszabb oldalon), sötét/életlen: elutasítandó.
5. Formátum: WebP, 960 px széles (ha az eredeti kisebb, a legnagyobb elérhető), ~74-es minőség. Fájlnév: `etrend/assets/img/<id>.webp` (italnál `ital-<id>.webp`). Arány: recept 4:3 (fókusz a tányéron), ital 3:4 álló.
6. Egy kép = egy étel. Kétszer ugyanaz a fájl (hash vagy perceptuális hasonlóság) nem használható két receptre.
7. Titkot, tokent ne commitolj. Csak `claude/…` ágra push. PR-t/merge-et csak kérésre.

## 2. Munkafolyamat (kötegek: 10–20 elem)
1. Vegyél ki a CSV-ből a legfontosabb `MISSING` elemeket (P1 előre; a kezdőlapon/kiemelten megjelenők előbb).
2. Elemenként: keress Commons-API-val (`action=query&list=search&srsearch=<étel angolul + helyi név>&srnamespace=6`, szükség esetén kategória: `Category:<dish>`), szűrj licencre és méretre az `extmetadata`-ból (`LicenseShortName`, `Artist`), töltsd le **az eredeti fájlt** a `Special:FilePath` címről.
3. **Nézd meg a képet** (Read az image-re) és döntsd el: stimmel-e az étellel, jó-e a kompozíció. Kétes esetben ne használd; hagyd az `img` mezőt üresen (`SKIPPED` + ok a CSV-ben).
4. Konvertálj (PIL: átméretezés, 4:3/3:4 kivágás szükség szerint, WebP q74), mentsd a helyére.
5. Írd be az `img` mezőt a megfelelő JSON-ba (`recipes*.json` / `drinks*.json`), a CSV `allapot` oszlopát állítsd `DONE`/`SKIPPED`-re, a forrást és licencet rögzítsd.
6. Köteg végén: `python3 etrend/build.py`, `node --test etrend/tests/*.test.mjs`, `node etrend/tests/browser.cjs`; kézzel nézz meg 3–4 érintett oldalt képernyőképen (kártya, receptoldal), a kreditsor megjelenik-e. Csak zöld teszttel commitolj, kötegenként (magyar commit-üzenet, a repó szokása szerinti zárósorokkal).

## 3. Minőségi kapuk a leadás előtt
- 0 törött képhivatkozás (minden `img.file` létezik), 0 ismétlődő fájl, mindegyik `license` az engedélyezett listából.
- A böngészőteszt zöld (túlcsordulás, axe), a service worker képcache-e nem nő kontrollálatlanul (`MAX_IMG`).
- Jelentés magyarul: hány kép került be, hány kihagyva és miért, licenc-megoszlás, a még hiányzók száma, a CSV frissítve. Ne állítsd, hogy „kész”, amíg a tényleges számokat nem mérted újra.
