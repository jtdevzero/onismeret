# 19 – Megvalósítási prompt (Claude Code-nak)

> **Feltétel:** ezt a promptot csak az audit átnézése és jóváhagyása UTÁN szabad futtatni. Az audit nem módosított termékkódot. A prompt a [18-ENGINEERING-BACKLOG.json](18-ENGINEERING-BACKLOG.json) azonosítóira (SPH-xxxx) és a [16-IMPLEMENTATION-ROADMAP.md](16-IMPLEMENTATION-ROADMAP.md) STR-tételeire épül; a tényeket a 01–14 dokumentumok rögzítik.

```
FELADAT: SPARHELT (etrend/) – az auditból következő megvalósítás, HULLÁMONKÉNT.

KONTEXTUS
- Repó: jtdevzero/onismeret, mappa: etrend/. Más alkalmazást NE módosíts.
- Olvasd el először: etrend/docs/product-audit/00-EXECUTIVE-SUMMARY.md, 16-IMPLEMENTATION-ROADMAP.md, 18-ENGINEERING-BACKLOG.json, 09-DESIGN-SYSTEM-V2.md.
- Generált fájlokat ne szerkessz kézzel (index.html, sw.js, styles.css): `python3 etrend/build.py`. A CI eltérésnél elbukik.
- Szigorú CSP (nincs inline style/script); minden felhasználói és AI-szöveg `esc()`-en át.
- Felhasználói adat: localStorage `etrend.v1`. SOHA ne veszíts adatot; minden séma-változás migrációval, visszafelé kompatibilisen.
- Nincs hamis/szimulált funkció: ami nincs bekötve, azt a felület őszintén jelezze.
- Teszt: `node --test etrend/tests/*.test.mjs` és `node etrend/tests/browser.cjs` zöld legyen minden commit előtt. Tesztet ne gyengíts; hibajavításhoz regressziós tesztet adj.
- Ág: kizárólag a megadott fejlesztési ág. PR-t és merge-t csak kifejezett kérésre.

HULLÁM 0 – P0 (egy commit tételenként, tesztekkel)
1. SPH-0001 helyettesítés: profil-szűrők (étrend, állapot, jelzők) érvényesítése (`app.js` ~427). Teszt: vegetáriánus/sertésmentes profil nem kap sonkát.
2. SPH-0009 étcsokoládé: tej-allergén mellé `animal` jelző vagy a vegán szűrő javítása; ellenőrizd a hasonló eseteket (adat-lint teszt: allergen=tej ⇒ vegán szűrő kizár).
3. SPH-0002 sérült mentés megőrzése (külön kulcsra mentés felülírás előtt, látható hibaüzenet).
4. SPH-0003 séma-verzió + migrációs lánc; SPH-0004 ismeretlen azonosítók árva-gyűjtője/alias; SPH-0005 több lap: `storage` esemény + összefésülés.
5. SPH-0007 időzítők: perzisztencia (lejárati időbélyeg), hang/rezgés/értesítés lejáratkor, a bejegyzésnek őszinte jelzés, ha az engedély hiányzik.
6. SPH-0008 receptoldal túlcsordulás 900–1099 px (Playwright-teszt 900, 1024, 1099 px-en: scrollWidth ≤ clientWidth).
7. SPH-0006 üres lista link; SPH-0010 AI költséghatár (szerver kapu); SPH-0011 AI beleegyezés (szöveg és fotó).
Kapu: wave 0 kész = a fenti tesztek zöldek, 0 JS-hiba a 44 útvonalon.

HULLÁM 1 – P1 navigáció, főzés, akadálymentesség (SPH-0012…0024)
A modell: 5 fül (Ma · Receptek · Terv · Konyha · Még); SPH-0014 onboarding (3 kérdés); SPH-0015 „Ma”; SPH-0016 főzés lezárása (naplózás + kamralevonás megerősítéssel); SPH-0017/0018 főzési mód mobil UI és egységes időzítő; SPH-0021 toast; SPH-0022–0024 WCAG javítások. Axe-kapu: 0 új szabálysértés (SPH-0043).

HULLÁM 2 – Teljesítmény és lista-skála (SPH-0025…0030, 0045)
Lapozás/„Továbbiak” (Bár, Akadémia), kereshető kiválasztó (Kamra/Profil), lusta adatbetöltés, debounce, közös core-motorok. Mérj előtte-utána (DOM-csomópontszám, LCP fojtva); ne ígérj mérés nélkül.

HULLÁM 3 – Design system v2 (09, SPH-0039/0040/0044, STR design)
Tokenek és töréspontok egységesítése, Bár sötét sziget megszüntetése, három kártyatípus, szűk serif-hang, főzési mód v2 (téma-követő). Képernyőkép-regresszió 8 nézetben, világos/sötét témában.

HULLÁM 4 – Tartalom és képek (SPH-0035…0037, 0046)
Hibás fotók eltávolítása, licenc-ellenőrzés, helykitöltő fotó nélküli receptekhez, vékony stúdiók kivezetése aliasokkal (a régi útvonalak működjenek).

MINDEN HULLÁM VÉGÉN: futtasd a teszteket, készíts rövid hullám-jelentést (mi változott, mi nincs ellenőrizve), és állj meg jóváhagyásra a következő hullám előtt.

TILOS: titok commitolása, CSP/escape lazítása, tesztek kikapcsolása, adatformátum törése migráció nélkül, nem kért PR/merge/deploy, az élő oldal állapotáról ellenőrzés nélküli állítás (a github.io innen blokkolt).
```
