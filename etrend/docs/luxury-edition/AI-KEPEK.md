# AI-generált ételképek (kötegelt munkamenet)

A felhasználó **kifejezett, írásos engedélye** alapján (a „nincs AI-kép" szabály felülírva) a hiányzó recept- és italfotók AI-illusztrációval pótolhatók. A valódi, szabad licencű Commons-fotó mindig elsőbbséget élvez; AI-kép csak ott kerül be, ahol nincs `img`.

**Őszinte jelölés (kötelező):** az `img` objektum `{file, ai:true, author:"AI-generált illusztráció", license:"AI-illusztráció", source:""}`; a receptlap és az italkártya láblécében: „AI-generált illusztráció: a kép nem valódi fotó, az étel ettől eltérhet." Nem szabad valódi szerzőt vagy forrást kitalálni.

## Munkafolyamat
1. **Promptcsomag** a hiányzó sorokból (a recept/ital valódi összetevőivel, egységes stílusban):
   `python3 etrend/tools/ai_images.py prompts --type recept --prio P1 --limit 100 --batch 20`
   → `docs/luxury-edition/ai-batch/batch-NN.md` (soronként: `## <id>.png` + prompt).
2. **ChatGPT** (képgenerálós GPT/Projekt): add be egy `batch-NN.md` tartalmát azzal az utasítással, hogy *minden képet külön generáljon, a fájlnév pontosan a `## ...png` cím legyen, kérdezés nélkül, a végén ZIP-ben*. Ellenőrizd szemmel: az étel stimmel-e, nincs-e szöveg/kéz/arc/logó.
3. **Beemelés:** a képeket egy mappába (`<id>.png|jpg|webp`) → `python3 etrend/tools/ai_images.py import <mappa> [--dry]`.
   Az eszköz középre vág (recept 960×720, ital 720×960), WebP q74, bélyeget készít (`assets/img/t/`), elutasítja az ismeretlen azonosítót, a már képes elemet, a túl kicsi, üres és duplikált képet, beírja az `img` mezőt az eredeti JSON-formázás megőrzésével, és az IMAGE-QUEUE.csv állapotot `AI`-ra állítja.
4. `python3 etrend/build.py`, `node --test etrend/tests/*.test.mjs`, `node etrend/tests/browser.cjs`, majd PR és merge.

## Minőségi szabályok
- Egy kép = egy étel; nincs duplikátum. Ha a kép nem az ételt mutatja, ne kerüljön be (töröld a mappából).
- Egységes stílus: természetes fény, sötét háttér, 4:3 (étel) / 3:4 (ital), szöveg- és logómentes.
- Tipp a méretezéshez: 100–200 kép/PR (≈60–120 KB/db a repóban).
