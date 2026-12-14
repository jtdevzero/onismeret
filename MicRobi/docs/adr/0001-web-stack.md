# ADR-0001: Webes stack az első szelethez – Vite + React + TypeScript

- Státusz: elfogadva (módosítható)
- Kontextus: a mester-prompt Next.js-t javasol referenciaként. A repó többi alkalmazása statikus (GitHub Pages), az `alchemia-nexus` React+Vite. Az első szelet offline-first, szerver nélkül futhat.
- Döntés: React 19 + TypeScript strict + Vite 8, Vitest + Testing Library. Hash-útvonalak, hogy statikus tárhelyen alútvonalon is működjön. Állapot: React context (Zustand/TanStack Query akkor, ha a backend megjelenik). i18n: saját, típusbiztos szótár paritásteszttel.
- Következmények: nincs SSR; a későbbi Capacitor/Tauri csomagolás egyszerűbb. Ha SSR/SEO igény lesz, Next.js-re portolható, mert a logika a `core/`-ban UI-független.
- Függőségek (mind MIT/Apache-2.0 jellegű, aktív): react, react-dom, vite, vitest, typescript, @testing-library/*, jsdom, @vitejs/plugin-react.
