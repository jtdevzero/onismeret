# Visual Blueprint — reference-driven implementation

The two supplied reference images are the approved material and atmosphere references. Five generated UI concepts are available in references/blueprints/; consult REFERENCE-MANIFEST.json. Remaining screens need derived prototypes. Discover image-generation tools; if available, generate original screen concepts, otherwise create isolated HTML/CSS prototypes and capture browser screenshots. Do not ship mockup images as interactive UI. Use actual DOM components and real catalog data in prototypes; label illustrative data. Do not wait for image tools if browser prototypes are possible.

## V3 — mandatory reference hierarchy
Five generated UI concepts are now supplied alongside the two original material references. Inspect `REFERENCE-MANIFEST.json` and the relevant image before implementation. These are design references, not verified application screenshots or individually approved final layouts. Do not regenerate them unnecessarily. Use the home desktop concept as the shared shell reference; use recipes, kitchen, AI chef and experiences concepts for scoped material and layout variants. Normalize inconsistent logos, serif usage, iconography and navigation using the shared design system. Mobile uses five primary tabs, not the six shown in some concepts; use two recipe columns when space permits, not three. Never copy sample ratings, dates, premium status, metrics or recipe claims into production. Build real DOM controls, not image slices. Keep references out of runtime assets. For remaining screens derive layouts from these references and create browser prototypes; image generation is optional. Compare actual screenshots against the relevant reference and record adaptations and test evidence. The approved direction is black marble and gold, with module-specific accents; accessibility and actual functionality override literal visual similarity.

## Screen queue
| ID | Screen | Composition and material |
|---|---|---|
| 01 / home | Főoldal | Black-gold marble header, food hero, four shortcuts, two-column discovery, five-tab navigation |
| 02 / recipes | Receptek | Matte slate, search and filters, two-column photo grid |
| 03 / recipe-detail | Receptoldal | Large food hero, ivory title, compact metadata, ingredients, forest cooking CTA |
| 04 / cooking | Főzőmód | Quiet obsidian, copper step progress, large instructions and timer |
| 05 / kitchen | Konyha | Brushed graphite, urgent tasks, stock and active sessions |
| 06 / inventory | Készlet | Forest accent, grouped stock, expiry and quantities |
| 07 / shopping | Bevásárlás | Carbon, sage checks, category groups and cost |
| 08 / planner | Tervező | Emerald agenda, gold selection, meal photos and shopping action |
| 09 / budget | Költségvetés | Graphite ledger, actual versus estimated |
| 10 / ai-chef | AI-séf | Copper ambient glow, contextual prompts and actionable response cards |
| 11 / bar | Bár | Amber light, walnut and black marble, portrait cocktails |
| 12 / drink-detail | Italoldal | Crystal glass hero, ingredients, ice and preparation |
| 13 / fine-dining | Fine Dining | Champagne and ivory ceramic, editorial courses |
| 14 / date-night | Páros est | Burgundy velvet, candlelight, menu for two |
| 15 / party | Party Studio | Gold celebration, guest count and timeline |
| 16 / world | Gasztrovilág | Regional photography, slate, country collections |
| 17 / academy | Akadémia | Slate and copper, lesson cards and progress |
| 18 / nutrition | Táplálkozás | Graphite and sage, compact accessible charts |
| 19 / professional | Professional | Matte black metal, gold, dense costing tables |
| 20 / social | Közösség | Warm bronze, shared cookbooks and events |
| 21 / profile | Profil | Matte leather, gold, collections and settings |
| 22 / magazine | Magazin | Slate and champagne, editorial stories |
| 23 / intelligence | Elemzések | Carbon, sage and gold, evidence-based metrics |

## Production workflow
1. Inspect the supplied home and recipes concepts, then render responsive home, recipes and recipe detail first; use them to establish the common shell, type, spacing, material intensity and component grammar. Then render the remaining screens in batches of 4–6. Do not reinvent the shell per module.
2. For each screen produce a clean front-on 390×844 mobile reference (no device frame, no collage, no external UI chrome). Also render desktop 1440×900 for home, recipes, recipe detail, planner, kitchen, cooking, AI, bar, professional and intelligence. Render alternative light theme for core screens. Use Hungarian labels; avoid fake ratings or claims. Image-generation prompt: premium original SPARHELT UI, natural irregular Portoro gold veins, controlled matte surfaces, authentic food photography, warm ivory sans-serif typography, module-specific material from queue, restrained gold, realistic readable interface, no neon, no excessive gradients, no watermark. Treat generated lettering as illustrative, not production copy.
3. Save actual outputs under `etrend/docs/luxury-edition/blueprints/` as `<slug>-mobile.png` and `<slug>-desktop.png`. Record origin, viewport, module tokens, component mapping, source path and status in `manifest.json`. Status: MISSING / CONCEPT / REVIEWED / APPROVED / IMPLEMENTED / VERIFIED. Do not mark new designs user-approved without approval. The existing creative direction is approved, so independent implementation may proceed under that direction.
4. Before coding a module, inspect its blueprint and original references. Extract layout, hierarchy, crop, spacing and material rules. Implement using shared tokens/components, not screenshot slicing. Keep real functionality and accessibility. If a mockup conflicts with working behavior, preserve behavior and document the adaptation.
5. Capture implementation at matching viewport and compare side-by-side. Review shell consistency, module distinction, texture legibility, photo crop, type hierarchy, touch targets, safe areas and functional states. Fix visible discrepancies where they improve usability. Do not use pixel similarity as the only quality metric.
6. Optimize context: load the common reference set once per relevant session, then only the current module blueprint and its dependencies. Use thumbnails for overview, full resolution for detailed inspection. Persist decisions and manifest; avoid regenerating approved assets or repeatedly reading all screenshots. Keep mockups outside production payload. Record unavailable tools and continue with browser prototypes.
