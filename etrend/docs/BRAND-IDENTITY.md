# SPARHELT – márkaazonosság

**Név:** SPARHELT (régi sparhelt = a konyha szíve, a tűzhely). Mindenhol ez szerepel; a korábbi „Étrend" név csak a tárolási kulcsban (`etrend.v1`) és a titkosítási sónál él tovább, hogy a meglévő felhasználói adatok és felhős mentések ne vesszenek el.

## Logó
- **Monogram:** S-lángforma égőgyűrűvel (a tűzhely-égő és a láng). Generálja: `tools/make-brand.py` (Manrope 800-ból, fontTools).
- **Wordmark:** egyedi „A" (keresztléc nélkül, parázspontos), Manrope 800 alapon, tracking növelve.
- **Fájlok (`icons/`):** `logo-mark.svg`, `logo-mark-light/dark.svg`, `logo-wordmark-light/dark.svg`, `icon.svg`, `icon-maskable.svg`, `icon-192/512.png`, `icon-maskable-512.png`, `apple-touch-icon.png`, `favicon-32.png`.
- Védőtér: a monogram magasságának ¼-e; minimum méret 16 px (favicon) / wordmark 96 px.
- Tilos: nyújtás, színezés a palettán kívüli árnyalatra, árnyék a logón.

## Színek (design system v2 – „meleg kő”)
| Token | Light | Noir |
|---|---|---|
| Háttér | `#F3F0EA` | `#141311` |
| Felület | `#FBFAF7` | `#1C1B18` |
| Tinta | `#1C1B18` | `#F3F0EA` |
| Másodlagos szöveg | `#45413A` | `#CFC9BD` |
| Halk szöveg (szövegként is, ≥ 4,5:1) | `#615D54` | `#A8A194` |
| Akcent (agyag) | `#9A3716` (hover `#7F2C10`) | `#E8916B` |
| Vezérlőkeret | `#857F72` | `#7D7769` |

A v2 egyetlen akcentot használ szövegre és kitöltésre; a `--faint` halk szöveggé egyesült (VF-007). Az összes pár ellenőrzése: `python3 tools/contrast.py` és az axe-kapu a böngészőtesztben (0 szabálysértés mindkét témában). A forrás: `docs/product-audit/09-DESIGN-SYSTEM-V2.md` 3. szakasz.

## Hang
Magyar, tegező, tömör; nem túlígérő. Ha egy funkció helyi szabálymotor (pl. AI-séf), ezt kimondjuk.
