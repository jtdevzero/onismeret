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

## Nem érintett
P2 (részben): SPH-0049 ✔ (az üres tervhelyek étkezésenként megnevezve az automatikus és az újratervezés után; egységteszt), SPH-0060 ◐ (dokumentálva a `22-LAKTOZ-SZABALY.md`-ben és a Profil szövegében; az érlelt sajtok és a ghí besorolása dietetikusi döntésre vár, adatot nem módosítottam), SPH-0062 ◐ (kézi tételek a Listán: felvétel, pipa, törlés, mentés; a bolti sorrend átrendezése és a megosztott szövegbe vétel nincs), SPH-0067 ◐ (a halott `viewPremiumLab` és a nem használt `dailyOffers` import törölve; az `#/academy` és `#/sauces` útvonal megmaradt), SPH-0059 ◐ (étrendi jelvények a receptoldalon az alapanyag-adatokból; a kártyán nincs), SPH-0050 ✔ („Listára tett receptek” szakasz levétellel, böngészőteszt), SPH-0053 ◐ (főzés utáni kamra-levonás megvolt; a visszavonás és a kikapcsolás nincs), SPH-0052 ✔ (Megvettem → kamra, böngészőteszt), SPH-0055 ✔ (közös keresés `#/kereses`), SPH-0064 ✔ (offline és „új verzió" jelzés; böngészőben csak az offline esemény kipróbálva). A többi P2–P4 tétel (SPH-0048…0103) nem készült el. A 17-es (R201–R217) roadmap-tételek sem.

## Ismert korlátok és kockázatok
- A paletta cseréje (agyag akcentus, meleg háttér) látványos: élő eszközön, valódi felhasználóval nem próbáltam.
- A böngészőteszt futásideje az axe miatt nőtt (kb. 3–4 perc).
- A tartós időzítő-jelzés csak megnyitott lapnál szól (böngészőkorlát).
