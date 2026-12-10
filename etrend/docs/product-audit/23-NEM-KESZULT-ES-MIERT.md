# 23 – Ami nem készült el, és miért

Állapot: a #174-es PR beolvasztása után (`main`). Részletes SPH-státusz: `21-IMPLEMENTATION-STATUS.md`, döntések: `22-DONTESEK.md`.

## A. Technikai okból nem végezhető itt
| Tétel | Ok |
|---|---|
| Éles oldal ellenőrzése, valódi eszköz (swipe, SW új-verzió jelzés, valódi offline) | A sandbox proxyja az élesre és eszközökre nem enged hozzáférést. |
| SPH-0037 Commons-ellenőrzés | Külső hálózat kellene; a proxy tiltja. |
| Worker élesítés, kvóta élő próbája (SPH-0072 élő része) | Cloudflare-hozzáférés és titkok kellenek; titkot nem kezelek. Lista: `worker/DEPLOY-CHECKLIST.md`. |

## B. Szándékosan nem végezve (kockázat vagy döntés)
| Tétel | Ok |
|---|---|
| SPH-0061 naptári terv | Az állapotmodell (`S.plan` heti tömb → dátumhoz kötött) megváltoztatása a `etrend.v1` felhasználói adatokat érinti; migráció + visszaállíthatóság terve nélkül adatvesztés-kockázat. Külön, tesztelt migrációs lépés kell. |
| SPH-0065 adatbontás (index + részletek) | A build-lánc (`build.py`, SW-előtöltés, tesztek) átalakítását igényli; a redesign előtt felesleges kockázat. |
| SPH-0066 teljes szétbontás | Nézetek kiszervezve (30 db); az események/akciók (`ACTIONS`, `ctx`) szétbontása a redesign után érdemes, mert a nézetek úgyis változnak. |
| SPH-0046 stúdió-útvonalak megszüntetése | Funkcióvesztés lenne; csak aliasokkal és külön döntés után. |
| SPH-0090 képek törlése | Visszafordíthatatlan; megtartva. |

## C. Tartalmi / emberi munka kell
SPH-0068, 0075, 0076, 0078–0081, 0086–0089, 0099–0101 és a roadmap R201–R217: szakmai (dietetikus), jogi vagy szerkesztői tartalmat, adatforrást, illetve termékdöntést igényelnek; kitalált adatot nem írok be.

## D. Következő lépés
Új design prompt szerinti redesign. Javasolt sorrend: (1) design-tokenek/komponensek, (2) nézetek az új `views/` modulokban, (3) csak utána a 0061/0065/0066 maradéka.
