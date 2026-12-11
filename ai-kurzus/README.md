# AI-kurzus

Narrált, jelenetekre bontott interaktív leckék magyarul: LLM-ek, agentek, memória, MCP, RAG, rendszertervezés. Minden lecke egy animált diagram, amelyen a kérések és adatok vándorolnak az elemek között, közben magyar narráció és felirat vezeti végig a folyamatot.

Saját tananyag: a szövegeket, a jeleneteket és a diagramokat mi írtuk. Más szolgáltatás kurzusának szövege vagy leckelistája nincs benne.

- Statikus oldal, build nélkül: `index.html`, `assets/` (motor és stílus), `kurzusok/kNN-*.js` (a leckék tartalma), `fonts/` (helyi Cardo és Inter, SIL OFL).
- A haladás csak a böngésző localStorage-ában tárolódik (`ai-kurzus-v1`).
- A narráció a böngésző beépített hangját használja (`speechSynthesis`). Ha nincs magyar hang, a felirat olvasási tempóban lép tovább.
- Terv és állapot: `TERV.md`.

## Új lecke írása

Egy lecke kompakt adat, a motor rajzolja ki. Séma a `kurzusok/k01-memoria.js` fejlécében. Elrendezések: `flow` (sorokban, kígyózva), `hub` (középen egy elem), `cycle` (körforgás), `layers` (egymás alatt), `split` (szétosztás és összegyűjtés). A pozíciókat a motor számolja, telefonon automatikusan álló elrendezésre vált.

Új kurzusfájl után fel kell venni egy `<script>` sort az `index.html`-ben.
