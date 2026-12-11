// Starts `vite preview` on a port, runs fn(baseUrl), then stops it. Needs `npm run build` first and Playwright installed.
const { spawn } = require('node:child_process');
const { chromium } = require('playwright');
module.exports.withPreview = async (fn, port = 4173) => {
  const srv = spawn('npx', ['vite', 'preview', '--port', String(port), '--strictPort'], { stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 2500));
  const browser = await chromium.launch();
  try { return await fn(browser, `http://localhost:${port}/`); }
  finally { await browser.close(); srv.kill(); }
};
