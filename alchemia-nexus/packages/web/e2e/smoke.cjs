// Futtatás: npm -w @alchemia/web run build && npm -w @alchemia/web run e2e   (Playwright + Chromium szükséges)
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const { spawn } = require("node:child_process");
const PORT = 4179, URL = process.env.E2E_URL || `http://localhost:${PORT}/`;
(async () => {
  const srv = process.env.E2E_URL ? { kill() {} } : spawn("npx", ["vite", "preview", "--port", String(PORT), "--strictPort"], { cwd: __dirname + "/..", stdio: "ignore" });
  try {
    await new Promise((r) => setTimeout(r, 2500));
    const b = await chromium.launch(); const ctx = await b.newContext(); const p = await ctx.newPage();
    const errs = []; p.on("pageerror", (e) => errs.push(e.message));
    const txt = () => p.textContent("main");
    await p.goto(URL);

    // 1) első profil: rövid jelszó elutasítva, majd létrehozás
    await p.fill('input[type=password] >> nth=0', "rovid"); await p.fill('input[type=password] >> nth=1', "rovid");
    await p.click('button[type=submit]');
    assert.match(await p.textContent("[role=alert]"), /10 karakter/);
    const PW = "titkos-jelszo-123";
    await p.fill('input >> nth=0', "Teszt A");
    await p.fill('input[type=password] >> nth=0', PW); await p.fill('input[type=password] >> nth=1', PW);
    await p.uncheck('input[type=checkbox]'); // üres profil: az alap (flag-tiltott) viselkedést teszteljük
    await p.click('button[type=submit]'); await p.waitForSelector("nav");

    // 2) kötelező sürgősségi sáv; klinikai funkciók alapból tiltottak
    assert.match(await txt(), /112/);
    await p.click("nav >> text=Interaction Shield");
    assert.match(await txt(), /szakmai review nélkül alapból ki van kapcsolva/);
    await p.click("nav >> text=Symptom Explorer");
    assert.match(await txt(), /alapból ki van kapcsolva/);

    // 3) demó készlet: lejárt tétel jelölve, DEMÓ címke
    await p.click("nav >> text=My Pharmacy");
    await p.click("button:has-text('Demó adatok betöltése')");
    let t = await txt();
    assert.match(t, /LEJÁRT/); assert.match(t, /DEMÓ/);
    await p.selectOption("#addsel", "warfarin"); // warfarin + ibuprofen = ismert súlyos pár

    // 4) Admin: flag bekapcsolás (csak oktatási mód), kötelező flag nem kapcsolható ki
    await p.click("nav >> text=Admin");
    assert.equal(await p.isDisabled("input[type=checkbox] >> nth=0"), true);
    await p.check("label:has-text('clinical.interactionShield') input");
    await p.check("label:has-text('clinical.symptomExplorer') input");
    await p.click("nav >> text=Interaction Shield");
    t = await txt();
    assert.match(t, /OKTATÁSI MÓD/); assert.match(t, /major/i);
    assert.match(t, /Korlátok/); assert.match(t, /Következő lépések/);
    assert.match(t, /ISMERETLEN/, "hiányzó adat nem lett ismeretlenként jelölve");

    // 5) Symptom Explorer (bekapcsolva)
    await p.click("nav >> text=Symptom Explorer");
    await p.fill("#sq", "erős mellkasi fájdalom"); await p.click("main form button[type=submit]");
    t = await txt(); assert.match(t, /SÜRGŐS/); assert.match(t, /112/);

    // 6) egyesített keresés: elgépelés fuzzy jelzéssel
    await p.click("nav >> text=Keresés");
    await p.fill("#gq", "orbancfo");
    t = await txt(); assert.match(t, /Hypericum perforatum/); assert.match(t, /elgépelés-tűrő/);
    await p.fill("#gq", "B01AA03"); assert.match(await txt(), /pontos találat/);

    // 7) a tárolt adat titkosított
    await p.waitForTimeout(300);
    const keys = await p.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith("an.vault.")));
    assert.equal(keys.length, 1);
    const stored = await p.evaluate((k) => localStorage.getItem(k), keys[0]);
    assert.ok(!stored.includes("paracetamol") && !stored.includes("DEMO"), "titkosítatlan adat a tárolóban");

    // 8) mentés letöltése titkosított
    await p.click("nav >> text=Mentés és adatok");
    const [dl] = await Promise.all([p.waitForEvent("download"), p.click("button:has-text('Titkosított mentés')")]);
    const body = require("node:fs").readFileSync(await dl.path(), "utf8");
    assert.ok(!body.includes("paracetamol") && body.includes('"ct"'));

    // 9) zárolás → rossz jelszó → helyes jelszó, adat megmarad
    await p.click("text=Zárolás");
    await p.fill("input[type=password]", "rossz-jelszo-1234"); await p.click("button[type=submit]");
    await p.waitForSelector("[role=alert]");
    await p.fill("input[type=password]", PW); await p.click("button[type=submit]"); await p.waitForSelector("nav");
    await p.click("nav >> text=My Pharmacy");
    assert.match(await txt(), /DEMÓ/); // az adat zárolás után is megvan

    // 10) profil-izoláció: második profil üres, külön kulccsal
    await p.click("text=Zárolás");
    await p.click("button:has-text('Új profil')");
    await p.fill('input >> nth=0', "Teszt B");
    const PW2 = "masik-jelszo-4567";
    await p.fill('input[type=password] >> nth=0', PW2); await p.fill('input[type=password] >> nth=1', PW2);
    await p.uncheck('input[type=checkbox]');
    await p.click('button[type=submit]'); await p.waitForSelector("nav");
    await p.click("nav >> text=My Pharmacy");
    t = await txt(); assert.match(t, /Még nincs tétel/); assert.ok(!/DEMÓ|Mennyiség/.test(t), "profil-izoláció sérült");
    // az első profil jelszavával a másodikat nem lehet megnyitni
    await p.click("text=Zárolás");
    await p.selectOption("select", { label: "Teszt B" });
    await p.fill("input[type=password]", PW); await p.click("button[type=submit]");
    await p.waitForSelector("[role=alert]");

    // 11) automatikus időzár: tétlenség után a profil zárolódik
    await p.selectOption("select", { label: "Teszt A" }); // a belépő képernyőn vagyunk
    await p.fill("input[type=password]", PW); await p.click("button[type=submit]"); await p.waitForSelector("nav");
    // 10b) Health Journal: jegyzet, mérés, lehetetlen érték elutasítása, szűrés, forráscímke
    await p.click("nav >> text=Health Journal");
    await p.fill("form input:not([type])", "Fejfájás reggel"); await p.click("form button[type=submit]");
    await p.selectOption("form select >> nth=0", "measurement");
    await p.selectOption("form select >> nth=1", "weight");
    await p.fill("form input[type=number]", "9999"); await p.click("form button[type=submit]");
    assert.match(await p.textContent("form [role=alert]"), /lehetetlen/);
    await p.fill("form input[type=number]", "82"); await p.click("form button[type=submit]");
    t = await txt();
    assert.match(t, /Fejfájás reggel/); assert.match(t, /weight: 82 kg/); assert.match(t, /Általad rögzítve/);
    assert.match(t, /nincs validált küszöb/);
    await p.fill("input[placeholder='Szűrés szövegre']", "fejfajas");
    t = await txt(); assert.ok(!/weight: 82 kg/.test(t.split("Szűrés")[1] ?? ""), "a szűrő nem szűkítette a listát");
    // a napló is titkosítva él
    await p.waitForTimeout(300);
    const ks = await p.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith("an.vault.")));
    for (const k of ks) assert.ok(!(await p.evaluate((x) => localStorage.getItem(x), k)).includes("Fejfájás"), "nyílt napló a tárolóban");

    await p.evaluate(() => localStorage.setItem("an.idleMs", "1500"));
    await p.reload();                       // az időzár-beállítás újratöltéskor lép életbe
    await p.fill("input[type=password]", PW); await p.click("button[type=submit]"); await p.waitForSelector("nav");
    await p.waitForSelector("text=Tétlenség miatt zárolva", { timeout: 6000 });
    assert.equal(await p.locator("nav").count(), 0, "az időzár nem zárolt");

    assert.deepEqual(errs, []);
    // DEMO profil: mintaadatok + bekapcsolt oktatási funkciók, DEMO-jelöléssel
    await p.evaluate(() => localStorage.removeItem("an.idleMs")); await p.reload(); await p.waitForSelector("form");
    await p.click("form >> text=Új profil");
    await p.fill('input >> nth=0', "Demo");
    await p.fill('input[type=password] >> nth=0', PW); await p.fill('input[type=password] >> nth=1', PW);
    assert.ok(await p.isChecked('input[type=checkbox]'), "demo alapból be van pipálva");
    await p.click('button[type=submit]'); await p.waitForSelector("nav");
    // Emlékeztetők: lejárt tétel, hamarosan lejáró, becsült készlet – nem állít biztonságot
    t = await txt();
    assert.match(t, /Orbáncfű tea: a megadott lejárati idő/); assert.match(t, /Szertralin: a nyilvántartott mennyiségből kb\./);
    assert.match(t, /becslés/); assert.match(t, /nem jelenti, hogy a készítmény biztonságos|A készlet-becslés/);
    await p.click("nav >> text=My Pharmacy");
    assert.match(await txt(), /Warfarin/); assert.match(await txt(), /DEMÓ/);
    await p.click("nav >> text=Interaction Shield");
    assert.match(await txt(), /MAJOR/i); assert.match(await txt(), /NEM jelenti, hogy a kombináció biztonságos/);
    // Ütemező: demo-ütemezés, rögzítés, új ütemezés validációval
    await p.click("nav >> text=Ütemező");
    t = await txt();
    assert.match(t, /NEM javasol adagot/); assert.match(t, /Szertralin/); assert.ok(!/kihagyott|mulasztott|megfelelőség/i.test(t.replace(/kihagyva/g, "")), "minősítő szó az ütemezőben");
    await p.click("button:has-text('Bevettem') >> nth=0");
    assert.match(await txt(), /bevéve/);
    await p.click("button:has-text('Visszavonás')");
    await p.fill("label:has-text('Időpontok') input", "25:99");
    await p.click("button:has-text('Ütemezés mentése')");
    assert.match(await p.textContent("form [role=alert]"), /érvénytelen időpont/);
    await p.fill("label:has-text('Egység/bevétel') input", "0");
    await p.click("button:has-text('Ütemezés mentése')");
    assert.match(await p.textContent("form [role=alert]"), /egység\/bevétel/);
    await p.fill("label:has-text('Egység/bevétel') input", "1");
    await p.fill("label:has-text('Időpontok') input", "07:30, 19:30");
    await p.click("button:has-text('Ütemezés mentése')");
    assert.match(await txt(), /07:30, 19:30/);
    // Orvosi vizit: összefoglaló a demo-adatokból, források jelölve
    await p.click("nav >> text=Orvosi vizit");
    await p.fill("label:has-text('A vizit oka') input", "Mintakontroll");
    await p.fill("label:has-text('Kérdéseim') textarea", "Mehet együtt a két szer?\nMikor kontroll?");
    t = await txt();
    assert.match(t, /Mintakontroll/); assert.match(t, /Warfarin \(DEMO\)/); assert.match(t, /nem diagnózis/);
    assert.match(t, /Mikor kontroll\?/); assert.match(t, /weight:/);
    await b.close(); console.log("E2E OK");
  } finally { srv.kill(); }
})().catch((e) => { console.error(e); process.exit(1); });
