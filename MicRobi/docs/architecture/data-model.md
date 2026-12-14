# Adatmodell (megvalósított rész)

Típusok: `apps/web/src/core/types.ts`. Entitás mezői (a 6.2 pont részhalmaza): `id`, `slug`, `type`, `category`, kétnyelvű `name`, `scientificName`, `synonyms`, `taxonomy`, `sizeMeters` (SI, méterben), `habitat`, `ecologicalRole`, `humanRelevance`, `explain` (5 korosztály × 2 nyelv), `facts[]` (`kind` + `sourceIds`), `uncertainty`, `related`, `characterId`, `review{status,lastVerified,contentVersion}`.

Nem alkalmazható mező hiányzik, nem kitöltött. Még nincs: életciklus, elterjedés, 3D modell, hang, mikroszkópos kép, kvíz/küldetés-hivatkozás az entitáson.

Mentés (`SaveFile`): `{version, data, checksum}`; `version` 2; v1→v2 migráció tesztelt; az import minden mezőt újra validál (`sanitize`).
