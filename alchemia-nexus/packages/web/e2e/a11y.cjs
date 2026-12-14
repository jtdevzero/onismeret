// Hozzáférhetőségi ellenőrzés (axe-core, WCAG 2.x A/AA) minden oldalon, demo-profillal.
// Futtatás: npm -w @alchemia/web run build && npm -w @alchemia/web run a11y
const { chromium } = require("playwright");
const { AxeBuilder } = require("@axe-core/playwright");
const { spawn } = require("node:child_process");
const PORT = 4180, URL = process.env.E2E_URL || `http://localhost:${PORT}/`;
const PAGES = ["Command Center", "Keresés", "Health Journal", "My Pharmacy", "Ütemező", "Orvosi vizit", "Interaction Shield", "Herbarium", "PharmaVault", "Symptom Explorer", "Mentés és adatok", "Admin", "Beállítások"];
(async () => {
  const srv = process.env.E2E_URL ? { kill() {} } : spawn("npx", ["vite", "preview", "--port", String(PORT), "--strictPort"], { cwd: __dirname + "/..", stdio: "ignore" });
  let failed = 0;
  try {
    await new Promise((r) => setTimeout(r, 2500));
    const b = await chromium.launch();
    for (const theme of ["dark", "light"]) {
      const ctx = await b.newContext(); const p = await ctx.newPage();
      await p.addInitScript((th) => localStorage.setItem("an.theme", JSON.stringify(th)), theme);
      await p.goto(URL);
      await p.fill("input:not([type])", "A11y");
      await p.fill("input[type=password] >> nth=0", "titkos-jelszo-123"); await p.fill("input[type=password] >> nth=1", "titkos-jelszo-123");
      await p.click("button[type=submit]"); await p.waitForSelector("nav");
      for (const name of PAGES) {
        await p.click(`nav >> text=${name}`); await p.waitForTimeout(250);
        const r = await new AxeBuilder({ page: p }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
        for (const v of r.violations) { failed++; console.log(`[${theme}] ${name}: ${v.id} (${v.impact}) – ${v.help} – ${v.nodes.length} elem\n   ${v.nodes[0].target.join(" ")}`); }
      }
      await ctx.close();
    }
    await b.close();
  } finally { srv.kill(); }
  if (failed) { console.log(`\nAXE: ${failed} szabálysértés`); process.exit(1); }
  console.log("AXE OK");
})().catch((e) => { console.error(e); process.exit(1); });
