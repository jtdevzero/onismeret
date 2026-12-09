# SPARHELT – átalakítás kiadási jegyzet

Ág: `claude/sparhelt-radical-redesign-ymxb3z`. Élő app: https://jtdevzero.github.io/onismeret/etrend/

## Mi változott
Új arculat és név (SPARHELT), tokenalapú design system (Light/Noir), új információs architektúra (9 terület, alsó tabsáv / oldalsáv / „Még"), újraírt nézetek: Kezdőlap, Receptek, Recept, Főzőmód (teljes képernyős, időzítővel), Tervező (Nap/Hét/Hónap, mozgatás), Táplálkozás-dashboard, Konyha (bento), AI-séf, Bár Studio, és új Élmény, Akadémia, Professional, Közösség nézetek + Funkciótérkép. A régi stúdiónézetek új stílust kaptak. Adatok, logika, útvonalak és a `localStorage` séma (`etrend.v1`) változatlanok; új mezők (`focus`, `listExtras`, `academy`, `cookDraft.pausedLeft`) visszafelé kompatibilisek.

## Tesztek (helyben)
| Ellenőrzés | Eredmény |
|---|---|
| `python3 etrend/build.py` | lefut, a generált fájlok a forrásból épülnek |
| `node --test etrend/tests/*.test.mjs` | 28 / 28 sikeres |
| `node etrend/tests/browser.cjs` (újraírva az új felületre; 43 útvonal 1280 és 390 px-en, főfolyamatok, perzisztencia) | sikeres: nincs konzolhiba, külső kérés, 4xx, vízszintes túlcsordulás |
| axe-core (WCAG 2.2 AA szabályok; 16 nézet × Light/Noir × 390/1440) | a javítások után 0 sérülés (talált és javított: link név, dl szerkezet, görgethető régió fókusz, `aria-pressed` tabon, célméret, Bár riasztás kontraszt) |
| `python3 etrend/tools/contrast.py` | minden pár megfelel |
| Túlcsordulás 320/375/430/768/1024/1920 px | nincs |

A teljes funkciólistából a böngészőteszt lefedi: keresés, kedvenc, adagszámláló, tervezés/mozgatás, bevásárlólista, kamra, főzőmód + időzítők, AI-séf, Bár, napló, Akadémia, Pro, Közösség, mélylink-újratöltés, mentés újratöltés után. Felhőszinkron: `etrend/tests/cloud.test.mjs` (a 28-ban). Offline/SW: a Service Worker a build által generált, a precache a bővített fájlkészletet tartalmazza; valódi offline futtatást ebben a környezetben nem végeztem.

## Teljesítmény
Lásd VISUAL-QA.md. A kezdőlap LCP-je mérés szerint romlott (564 → ~940 ms), a letöltött méret nőtt (1,4 → 1,7 MB); a katalógus 3,7 → 2,5 MB. CLS 0.

## Ismert hiányok / nem megvalósított (nem szimuláltuk)
- Fotó csak 165 receptnél van; Higgsfield-képek nem készültek (nincs licencelt/generált képanyag-bővítés).
- Nincs hűtő/fagyasztó helyadat, beszállítói árlista, árhistorika, bor/tea adat, szavazás/esemény/meghívó.
- A „Nehézség" a lépésszámból/időből becsült; a hónapnézet a heti sablon ismétlése.
- Szabad szöveges generatív AI csak a szerveres Workerrel; a szerver origin nincs bekötve, ezért az AI-séf helyi szabálymotor (kiírva).
- A főzőmód hangja/ébren tartása a böngésző támogatásától függ, hiányában csendben visszaesik.
- Nincs valódi eszközön (iOS/Android) végzett teszt; csak Chromium (Playwright).
- A három prototípus kézi képernyőképei között a C utolsó finomítása nincs benne.

## Visszaállítás
A változások egyetlen PR-ben vannak; visszavonás: a merge commit revert-je. Felhasználói adatot nem módosít.
