# SPARHELT – márkaazonosság

**Név:** SPARHELT (régi sparhelt = a konyha szíve, a tűzhely). Mindenhol ez szerepel; a korábbi „Étrend" név csak a tárolási kulcsban (`etrend.v1`) és a titkosítási sónál él tovább, hogy a meglévő felhasználói adatok és felhős mentések ne vesszenek el.

## Logó
- **Monogram:** S-lángforma égőgyűrűvel (a tűzhely-égő és a láng). Generálja: `tools/make-brand.py` (Manrope 800-ból, fontTools).
- **Wordmark:** egyedi „A" (keresztléc nélkül, parázspontos), Manrope 800 alapon, tracking növelve.
- **Fájlok (`icons/`):** `logo-mark.svg`, `logo-mark-light/dark.svg`, `logo-wordmark-light/dark.svg`, `icon.svg`, `icon-maskable.svg`, `icon-192/512.png`, `icon-maskable-512.png`, `apple-touch-icon.png`, `favicon-32.png`.
- Védőtér: a monogram magasságának ¼-e; minimum méret 16 px (favicon) / wordmark 96 px.
- Tilos: nyújtás, színezés a palettán kívüli árnyalatra, árnyék a logón.

## Színek
| Token | Light | Noir |
|---|---|---|
| Háttér | `#FAF9F6` | `#101211` |
| Felület | `#FFFFFF` | `#1D211F` |
| Elsődleges (tinta) | `#18251F` | `#F5F2EB` |
| Akcent (tűz) | `#D85D39` (gombon `#C24D2A`, szövegen `#B0401D`) | `#FF8055` |
| Másodlagos (arany) | `#E9B96E` | `#E9B96E` / zsálya `#A7C6A0` |
| Halk szöveg | `#5D665F` | `#A8AFA9` |

Az akcent `#D85D39` fehér szöveggel 3,8:1 volt, ezért a kitöltött gombok és a szövegben használt akcent külön, sötétebb tokent kapnak (4,7–5,8:1). Az összes pár ellenőrzése: `python3 tools/contrast.py` (lásd VISUAL-QA.md).

## Hang
Magyar, tegező, tömör; nem túlígérő. Ha egy funkció helyi szabálymotor (pl. AI-séf), ezt kimondjuk.
