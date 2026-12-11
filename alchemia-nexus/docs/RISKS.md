# Kockázati nyilvántartás

| ID | Kockázat | Hatás | Kezelés | Állapot |
|----|----------|-------|---------|---------|
| R1 | Hibás/hiányos interakciós adat félrevezet | Magas | Kötelező forrás, evidenciaszint, review-állapot, "hiány ≠ biztonságos" figyelmeztetés | Nyitott: szakmai review szükséges |
| R2 | A felhasználó orvosi tanácsnak értelmezi | Magas | Állandó felelősségkizárás minden eredményen | Kezelve (core) |
| R3 | Egészségügyi adatok kiszivárgása | Magas | Local-first, titkosított tárolás, nincs külső küldés alapból | Tervezett |
| R4 | AI hallucináció (Perzival) | Magas | Csak tudásbázisból, forráshivatkozással, "nem tudom" viselkedés | Tervezett |
| R5 | Hatósági adatforrások licence/API korlátai | Közepes | Forrásonként licencvizsgálat az adatimport előtt | Nyitott |
