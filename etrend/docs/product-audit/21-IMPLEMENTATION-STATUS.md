# 21 – Megvalósítási állapot (a 19-es prompt 0–3. hulláma)

Állapot a `claude/sparhelt-radical-redesign-ymxb3z` ágon. Ellenőrzés helyben: egységtesztek, böngészőteszt (axe-kapuval, 0 szabálysértés világos/sötét témában, 390/1280 px) és túlcsordulás-söprés. **Az éles oldal (GitHub Pages) innen nem érhető el, ezért éles igazolás nincs.** A szerveroldal (AI, import, szinkron) nincs bekötve (`data/backend.json` `origin: null`).

Jelölés: ✔ kész · ◐ részben · ✖ nem készült · ⛔ blokkolt.

## 0. hullám (P0)
| ID | Állapot | Megjegyzés / teszt |
|---|---|---|
| SPH-0001 | ✔ | helyettesítés a profilszűrőkkel; `p0.test.mjs` |
| SPH-0002 | ✔ | sérült mentés másolata `etrend.v1.backup.corrupt` + üzenet |
| SPH-0003 | ✔ | séma 2, migrációs lánc, import 1–2 verziót fogad; böngészőteszt körúttal |
| SPH-0004 | ✔ | árva-gyűjtő és visszaállás |
| SPH-0005 | ✔ | `storage` esemény: a másik lap mentése betöltődik |
| SPH-0006 | ✔ | üres lista → `#/terv` |
| SPH-0007 | ✔ | időzítők perzisztensek; hang, rezgés, értesítés (lapnyitva) |
| SPH-0008 | ✔ | böngészőteszt 900/1024/1099/1100 px |
| SPH-0009 | ✔ | étcsokoládé `animal`; adat-lint teszt |
| SPH-0010 | ✔ (worker, tesztben) | `Quota` Durable Object; élesen nem próbálva |
| SPH-0011 | ✔ | beleegyezés az AI-küldés előtt |

## 1. hullám (P1: navigáció, főzés, akadálymentesség)
| ID | Állapot | Megjegyzés |
|---|---|---|
| 0012 | ✔ | Ma · Receptek · Terv · Konyha · Még |
| 0013 | ◐ | Terv/Konyha almenü mobilon; a Még lap csoportosítása nincs |
| 0014 | ✔ | háromkérdéses onboarding |
| 0015 | ✔ | Folytatás, Mai terv kártya és célcsipek (a számított napi célt követik, az egyéni kcal-célt nem írják felül) |
| 0016 | ✔ | főzés lezárása: napló, kamra-levonás kérésre |
| 0017 | ◐ | eszközsor felül, „Ébren tartás”, nyílbillentyűs és húzásos (swipe) lépésváltás; három kártyatípus és nagyobb célpontok nincs |
| 0018 | ◐ | globális mini-sáv; egységes `clock()` kijelzés és lejárati jelzés mindkét időzítőre; a két tároló (konyhai lista, főzés-lépés) belül külön marad |
| 0019, 0020, 0021, 0022, 0023, 0024 | ✔ | |

## 2. hullám (teljesítmény, skála)
| ID | Állapot | Mérés (390 px) |
|---|---|---|
| 0025 Bár lapozás | ✔ | DOM 13 231 → 2 758; 111 258 → 24 638 px |
| 0026 Akadémia | ✔ | ~82 000 → 6 704 px |
| 0027 Kamra/Profil | ✔ | 371 / 593 csomópont |
| 0028 lusta jegyzetek | ✔ | −324 KB induláskor |
| 0029 debounce | ✔ | 180 ms |
| 0030 keresés | ✔ | recept-index (név, konyha, étkezés, címke, alapanyagok), memoizálás, névrelevancia; közös keresés `#/kereses` (receptek, italok, alapanyagok) a Még menüből |
| 0043 axe a CI-ben | ✔ | `tests/vendor/axe.min.js` (MPL-2.0) |
| 0045 közös motorok | ◐ | szöveg/perc és `aggregateNeeds`; kamra-rangsor, helyettesítők nem |
| 0047 tesztek | ◐ | `ui.test.mjs`, `p1.test.mjs` (clock, pantryMatch, adatépség); az `app.js` nézetei továbbra is csak böngészőteszttel fedettek |

## 3. hullám (design system v2, tartalom)
| ID | Állapot | Megjegyzés |
|---|---|---|
| 0031 | ✔ | magyar elnevezések |
| 0032 | ✔ | alapértelmezett téma: rendszer |
| 0033, 0034 | ✔ | sablon-jelzés, üres terv |
| 0035 | ✔ | tónusos helykitöltő |
| 0036 | ✔ | 9 hibás fotó eltávolítva (165 → 156 fotós recept) |
| 0037 | ⛔ | Commons-ellenőrzés külső hálózatot kér |
| 0038, 0040 | ✔ | Napló-sorok; Bár követi a témát |
| 0039 | ✔ | 23 → 9 `@media` feltétel; söprés 12 szélesség × 16 útvonal: 0 túlcsordulás |
| 0041 | ✔ | `storage.persist()`, Adatmentés horgony, 30 napos emlékeztető |
| 0042 | ✔ | gyors adagszám-gombok |
| 0044 | ◐ | v2 paletta (meleg kő) mindkét témában, serif csak h1/lépésszám, 12 px minimum; gomb-méretek (`btn-xl`), `.stat`/`.kpi` csempe és dialógus (`dlg-h`/`dlg-b`) már egy közös helyen; a négy hero (Ma, recept, Bár, stúdió) még külön mintát használ, veszélyes-művelet gombstílus nincs |
| 0046 | ⛔ | szándékosan nem végezve: a stúdió-útvonalak megszüntetése funkcióvesztés lenne; csak aliasokkal és külön döntés után |

## P2–P4 állapot (frissítve)

Döntések indoklása: `22-DONTESEK.md`. Élesítési lista: `worker/DEPLOY-CHECKLIST.md`.

**✔ kész (teszttel):** SPH-0053 (visszavonással), SPH-0059 (oldalon és kártyán), SPH-0049, 0050, 0052, 0054, 0055, 0058, 0062 (kézi tétel; a bolti sorrend átrendezése nincs), 0064 (az új verzió jelzése élő frissítéssel nem próbálva), 0069, 0070, 0071, 0073, 0083, 0084, 0085, 0091, 0092, 0094, 0095, 0098 (lektor nélkül), 0102, 0103 (kompakt kezdő kártya).
**◐ részben:** SPH-0056 (mentés szakácskönyvbe a receptoldalról; a kedvencek és könyvek fogalma nincs összevonva), SPH-0077 (16 lecke; a technikák nem linkeltek a lépéseknél), SPH-0045 (közös `byPantryRank`, `normalizeText`, `parseMinutes`, `aggregateNeeds`; a helyettesítők és a vendég-lista nem), SPH-0074 (`data/seasons.json`: 59 szabadföldi alapanyag havi szezonja, szerkesztői becslés; a 200-as cél nincs meg), SPH-0048 (profilfüggő küszöbök; üres hely marad), 0051 (Meal Prep a közös aggregációt használja, a listára tett receptekkel; külön teszt nincs), 0057 (heti összefoglaló kártya; az opt-in emlékeztetők nincsenek), 0060 (dokumentálva, dietetikusi döntés kell), 0063 (offline előtöltés és jelzés; valódi offline üzemben nem próbálva), 0067, 0072 (ellenőrzőlista, élő füstteszt nincs), 0093 (megtartva), 0097 (forced-colors CSS kézi teszt nélkül; az alt-mező nincs).
**◐ SPH-0066:** 30 nézetfüggvény kiszervezve az `app.js`-ből (`js/ui/views/{planlog,recipes,bar,household,legacy}.js`, mechanikus kivonás, a közös állapotot a `ctx` adja; az app.js 2065 → ~1750 sor). A teljes szétbontás (események/akciók modulokra) még hátravan.

**✖ nem készült:** 0065 (adatbontás: build-lánc átalakítást igényel), 0068, 0075, 0076, 0078–0081, 0086–0090, 0096 (már 12 px: ✔), 0099–0101.
**⛔ nem végezhető el vagy döntés kell:** SPH-0037, 0046, 0090 (töröl, visszafordíthatatlan), 0072 élő része, 0068.

**SPH-0061 (naptári terv):** séma v3, `plans[hétfő]` hetek, hétváltás, hét másolása; a v2 sablonhét az aktuális hétre kerül, a korábbi állapot `etrend.v1.backup.v2` alatt marad. A menthető terv-sablonok nem készültek el.

## Ismert korlátok és kockázatok
- A paletta cseréje (agyag akcentus, meleg háttér) látványos: élő eszközön, valódi felhasználóval nem próbáltam.
- A böngészőteszt futásideje az axe miatt nőtt (kb. 3–4 perc).
- A tartós időzítő-jelzés csak megnyitott lapnál szól (böngészőkorlát).

A 17-es roadmap R201–R217 tételei nem készültek el.
