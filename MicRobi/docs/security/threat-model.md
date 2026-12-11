# Fenyegetésmodell (vázlat, 0.1.0)

| Eszköz / belépési pont | Fenyegetés | Kontroll | Állapot |
|---|---|---|---|
| Mentés-import (fájl) | rosszindulatú/hibás JSON, óriás fájl, prototípus-szennyezés | méretkorlát, JSON-parse try/catch, ellenőrzőösszeg, mezőnkénti `sanitize`, ismeretlen kulcsok eldobása | implementálva, tesztelve |
| Megjelenített szöveg | XSS | csak React-szöveg, nincs `dangerouslySetInnerHTML`; szigorú CSP meta | implementálva (CSP-t böngészőben nem fuzzoltuk) |
| Külső linkek | tabnabbing | `rel="noopener noreferrer"`, `target=_blank` csak forráslinkeken | implementálva |
| Helyi adat | kiolvasás az eszközön | nincs személyes adat; titkosítás nincs | nyitott |
| Gyermekek adatai | követés, profilozás | nincs hálózati hívás, nincs analitika, nincs fiók | implementálva (a jelenlegi kódban nincs kimenő kérés) |
| Függőségek | ellátási lánc | `npm audit`, lockfile | `npm audit`: 0 ismert sebezhetőség (futtatva 0.1.0-nál, CI-ban is fut); SBOM még nincs |
| Service Worker | gyorsítótár-mérgezés, régi kód | csak azonos eredetű GET, hash-verziós cache, régi cache törlése aktiváláskor | implementálva, e2e tesztelve |
| Backend/admin/multiplayer | auth, RBAC, rate limit | – | nincs implementálva |

Következő: SBOM, Semgrep/Gitleaks/Trivy a CI-ban, backend ASVS-ellenőrzés.
