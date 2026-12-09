# UX-architektúra

## Kilenc terület
| Terület | Útvonalak | Mobil tab? |
|---|---|---|
| Felfedezés | `#/`, `#/receptek`, `#/recept/<id>`, `#/menuk`, `#/szezon`, `#/magazin` | Igen |
| Tervezés | `#/terv`, `#/lista`, `#/naplo`, `#/mealprep`, `#/budgetchef`, `#/shoppingoptimizer` | Igen |
| Konyha | `#/konyha`, `#/kamra`, `#/idozitok`, `#/tanyer`, `#/leftover` | Igen |
| AI-séf (Intelligence) | `#/ai`, `#/online`, `#/remix` | Igen |
| Élmények | `#/elmeny`, `#/datenight`, `#/bbq`, `#/breakfast`, `#/street`, `#/dessert`, `#/family`, `#/gasztro`, `#/foodmatch`, `#/etterem` | „Még" |
| Bár | `#/bar`, `#/homebar`, `#/coffee` | „Még" |
| Akadémia | `#/akademia`, `#/academy`, `#/sauces` | „Még" |
| Professional | `#/pro` | „Még" |
| Közösség | `#/kozosseg`, `#/szakacskonyvek` | „Még" |
Profil (`#/profil`) az appbarban; a teljes térkép a `#/premium` (Funkciótérkép).

Régi útvonalak megmaradtak (mélylinkek, könyvjelzők); a nav `areaOf()` rendeli hozzájuk a területet. Navigációs konfiguráció: `js/ui/nav.js`.

## Kulcsfolyamatok
- **Főzés:** recept → „Főzés indítása" → teljes képernyős főzőmód (lépések, időzítő indítás/szünet, hangos felolvasás és ébren tartás, ahol a böngésző támogatja; egyébként csendes visszaesés) → napló.
- **Tervezés:** napi/heti/havi nézet; mozgatás húzással (egér) és „Áthelyezés" párbeszéddel (érintés), csere, törlés; a hónap a heti sablon ismétlése + naplózott kcal.
- **Fókuszmódok a kezdőlapon:** Gasztro, Fitnesz, Háztartás, Profi.
