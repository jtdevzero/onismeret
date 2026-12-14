// Indicative load measurements in headless Chromium against the local preview server.
// Not a Lighthouse score; numbers depend on the machine. Fails only on gross regressions.
const { withPreview } = require('./helpers.cjs');
const BUDGET = { transferKB: 350, domContentLoadedMs: 1500, longestTaskMs: 400 };
withPreview(async (browser, base) => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 800 } });
  const p = await ctx.newPage();
  const cdp = await ctx.newCDPSession(p);
  await cdp.send('Network.enable');
  let bytes = 0;
  cdp.on('Network.loadingFinished', (e) => { bytes += e.encodedDataLength; });
  await p.addInitScript(() => {
    window.__long = 0;
    new PerformanceObserver((l) => l.getEntries().forEach((e) => { window.__long = Math.max(window.__long, e.duration); })).observe({ entryTypes: ['longtask'] });
  });
  await p.goto(base, { waitUntil: 'load' });
  await p.waitForTimeout(800);
  const m = await p.evaluate(() => {
    const n = performance.getEntriesByType('navigation')[0];
    const fcp = performance.getEntriesByName('first-contentful-paint')[0];
    return { dcl: Math.round(n.domContentLoadedEventEnd), load: Math.round(n.loadEventEnd), fcp: fcp ? Math.round(fcp.startTime) : null, longest: Math.round(window.__long) };
  });
  const kb = Math.round(bytes / 1024);
  console.log(`home: transfer ${kb} KB, DOMContentLoaded ${m.dcl} ms, load ${m.load} ms, FCP ${m.fcp} ms, longest task ${m.longest} ms`);
  const bad = [];
  if (kb > BUDGET.transferKB) bad.push(`transfer ${kb} KB > ${BUDGET.transferKB}`);
  if (m.dcl > BUDGET.domContentLoadedMs) bad.push(`DCL ${m.dcl} > ${BUDGET.domContentLoadedMs}`);
  if (m.longest > BUDGET.longestTaskMs) bad.push(`long task ${m.longest} > ${BUDGET.longestTaskMs}`);
  if (bad.length) { console.error('perf budget exceeded: ' + bad.join('; ')); process.exit(1); }
  console.log('perf OK (indicative, local)');
});
