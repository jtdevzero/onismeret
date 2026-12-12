const { readFileSync } = require('node:fs');
const { withPreview } = require('./helpers.cjs');
const axeSrc = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
const PAGES = ['', 'compare', 'scope', 'lab', 'lab/diffusion', 'lab/osmosis', 'lab/photosynthesis', 'lab/ecology', 'lab/genetics', 'lab/division', 'lab/structure', 'lab/fermentation', 'lab/hygiene', 'lab/selection', 'lab/communities', 'lab/nutrients', 'lab/crystals', 'immune', 'stories', 'stories/story_tardigrade', 'academy', 'academy/virus', 'quest', 'cards', 'journal', 'review', 'identify', 'dex', 'dex/tardigrade', 'zoo', 'zoom', 'quiz', 'settings'];
withPreview(async (browser, base) => {
  let total = 0;
  for (const [theme, mode] of [['wonder', 'light'], ['wonder', 'dark'], ['science', 'light'], ['science', 'dark'], ['nexus', 'dark']]) {
    for (const lang of ['hu', 'en']) {
      const ctx = await browser.newContext({ viewport: { width: 420, height: 900 } }); const p = await ctx.newPage();
      await p.goto(base);
      await p.evaluate(() => localStorage.clear());
      // seed through the real UI so the saved format is the app's own
      await p.goto(base + '#/settings');
      await p.selectOption('select >> nth=0', lang); await p.selectOption('select >> nth=1', theme); await p.selectOption('select >> nth=2', mode);
      for (const page of PAGES) {
        await p.goto(base + '#/' + page); await p.waitForTimeout(150);
        await p.evaluate(axeSrc);
        const res = await p.evaluate(() => axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] }));
        for (const v of res.violations) { total++; console.log(`[${theme}-${mode}/${lang}/#/${page}] ${v.id} (${v.impact}): ${v.help} -> ${v.nodes.slice(0, 2).map((n) => n.target.join(' ')).join(' | ')}`); }
      }
      await ctx.close();
    }
  }
  console.log(total === 0 ? 'axe: 0 violations' : `axe: ${total} violations`);
  process.exit(total === 0 ? 0 : 1);
}).catch((e) => { console.error(e); process.exit(1); });
