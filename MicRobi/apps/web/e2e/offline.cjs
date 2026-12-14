const assert = require('node:assert');
const { withPreview } = require('./helpers.cjs');
withPreview(async (browser, base) => {
  const ctx = await browser.newContext(); const p = await ctx.newPage();
  await p.goto(base); await p.evaluate(() => navigator.serviceWorker.ready); await p.reload();
  await p.waitForFunction(() => !!navigator.serviceWorker.controller);
  await ctx.setOffline(true);
  await p.reload();
  assert.match(await p.textContent('h1'), /láthatatlan/);
  await p.goto(base + '#/dex/tardigrade'); await p.reload();
  assert.match(await p.textContent('h1'), /Medveállatka/);
  console.log('offline e2e OK');
}).catch((e) => { console.error(e); process.exit(1); });
