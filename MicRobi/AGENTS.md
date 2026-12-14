# MICROVITA NEXUS – útmutató fejlesztőügynököknek

A gyökér `AGENTS.md` szabályai ide is érvényesek (titkok, függőségek, deploy előtti kérdés). Ez a fájl a központi szabálygyűjtemény; `CLAUDE.md`/`GEMINI.md`/Cursor/Copilot fájlok csak hivatkozzanak rá.

## Parancsok
`cd MicRobi/apps/web && npm ci && npm test && npm run typecheck && npm run build`. Commit előtt mindhárom legyen zöld.

## Tartalmi szabályok (nem alku tárgya)
- A tudás adatként él a `MicRobi/content/`-ban, kétnyelvű (`hu` + `en`). Nincs kitalált mező, forrás, hivatkozás vagy mért érték: ha nincs adat, a mező marad üresen vagy hiányzik.
- `kind: "fact"` állításhoz kötelező létező `sourceId`. A `review.status` csak szakmai ellenőr jóváhagyása után lehet `approved`; AI nem hagyhatja jóvá a saját tartalmát. A `lastVerified` csak valós ellenőrzés dátuma lehet.
- Művészi, egyszerűsített és mesés elemet külön jelölni (`artistic`, `model`, `fiction`). Karakter ne sugalljon valótlan biológiai képességet.
- Nincs általános chatbot, nincs követés, nincs kötelező regisztráció, nincs reklám. Kamera/mikrofon csak explicit engedéllyel.
- Biológiai szimuláció nem tartalmazhat kórokozó-tenyésztésre, módosításra vagy terjesztésre használható protokollt. Nincs diagnózis, adagolás, egészségügyi tanács.
- Teljesítmény- és megfelelőségi állítás csak mérés/audit után kerülhet dokumentációba.

## Kód
- TypeScript strict; tiszta logika a `src/core/`-ban (UI nélkül tesztelhető), UI a `src/ui/`-ban. Minden új szöveg mindkét nyelven az `src/i18n/index.ts`-ben (a teszt ellenőrzi a paritást).
- Külső vagy importált szöveget ne jeleníts meg HTML-ként (React escape-el; `dangerouslySetInnerHTML` tilos).
- Minden interaktív elem valódi funkciójú, billentyűzettel és érintéssel használható, min. 44 px célpont, mozgás kikapcsolható.
