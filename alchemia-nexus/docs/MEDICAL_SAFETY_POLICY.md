# Orvosi biztonsági irányelv

1. Az alkalmazás oktatási/szervezési eszköz; nem diagnosztizál, nem ír fel, nem módosít gyógyszert.
2. **Hiányzó adat ≠ biztonságos.** Interakció-adat hiánya `unknown`; lejárat előtti állapot sem jelent biztonságot.
3. **Klinikai szabályok (interakció, vészjelzés) csak szakmai review után válhatnak `reviewed`-dé** (reviewer + dátum kötelező; a motor/validáció kikényszeríti). Addig: flag mögött KI, bekapcsolva csak oktatási mód.
4. Az AI-ügynök nem igazolhatja a saját orvosi pontosságát; LLM nem dönt biztonsági osztályozásról.
5. Sürgősségi tájékoztató (112) minden oldalon, nem kikapcsolható. A telefonszámok hatósági ellenőrzése még hiányzik (`verified:false`).
6. Nincs fabrikált valószínűség, egészségpontszám vagy "biztonságos" jelölés.
7. Mérgező növények kiemelt figyelmeztetéssel; azonosítatlan növény fogyasztása nem javasolt.
8. Nyitott: Medical Safety Release Gate (113.) – kvalifikált szakértő bevonása szükséges. Feladat: T-008 (blokkolt).
