#!/usr/bin/env node
/* Whole-app walk in a real browser: every route, practice, lesson (every exercise), podcast, mock exam part, serial,
   pack, grammar topic and reading is opened in all three languages, without an AI connection.
   A step fails when it throws, leaves the view empty, prints "undefined", "NaN" or "[object Object]", is wider than
   the screen, or asks the server for a file that does not exist. At the end every recorded text the app knows about
   is looked up in its audio bundle on disk.
   This is the "does anything fall over" check: run it before and after every upgrade. */
const assert = require("node:assert/strict"),
  fs = require("node:fs"),
  path = require("node:path"),
  http = require("node:http"),
  { chromium } = require("playwright");
const ROOT = path.resolve(__dirname, ".."),
  TYPES = {
    ".html": "text/html; charset=utf-8",
    ".js": "text/javascript",
    ".json": "application/json",
    ".css": "text/css",
    ".webp": "image/webp",
    ".png": "image/png",
    ".svg": "image/svg+xml",
    ".woff2": "font/woff2",
    ".webmanifest": "application/manifest+json"
  };
const missing = [];
const server = http.createServer((req, res) => {
  const u = decodeURIComponent(new URL(req.url, "http://local").pathname),
    f = path.join(ROOT, u.endsWith("/") ? u + "index.html" : u);
  if (!f.startsWith(ROOT + path.sep) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) {
    missing.push(u);
    res.writeHead(404);
    return res.end();
  }
  res.writeHead(200, { "Content-Type": TYPES[path.extname(f)] || "application/octet-stream" });
  fs.createReadStream(f).pipe(res);
});
let browser,
  count = 0;
/* SMOKE_REPORT=1 lists every failing check instead of stopping at the first one. */
function check(v, title) {
  if (!v && process.env.SMOKE_REPORT) {
    process.exitCode = 1;
    return console.log("  ✗ " + title);
  }
  assert.ok(v, title);
  count++;
  console.log("  ✓ " + title);
}
const sample = a => (a.length ? ` (${a.length}: ${a.slice(0, process.env.SMOKE_REPORT ? 60 : 6).join(" | ")})` : "");

/* Runs inside the page. Every step is isolated: one broken view is reported and the walk goes on. */
async function walk(wide) {
  const fail = [],
    done = { routes: 0, drills: 0, lessons: 0, exercises: 0, items: 0 };
  const tick = () => new Promise(r => setTimeout(r, 0));
  const probe = (label, min = 20) => {
    const text = view.textContent;
    if (text.trim().length < min) fail.push(label + ": empty view");
    const odd = text.match(/.{0,30}(undefined|\[object Object\]|\bNaN\b).{0,20}/);
    if (odd) fail.push(`${label}: shows "${odd[0].trim()}"`);
    if (document.documentElement.scrollWidth > innerWidth + 1)
      fail.push(`${label}: ${document.documentElement.scrollWidth}px wide on a ${innerWidth}px screen`);
  };
  const step = async (label, fn, min) => {
    try {
      await fn();
      await tick();
      probe(label, min);
    } catch (e) {
      fail.push(label + ": " + ((e && e.message) || e));
    }
  };
  const fresh = () => {
    stopViews();
    go("gyakorlas");
  };
  for (const r of [
    "ma",
    "leckek",
    "kartyak",
    "gyakorlas",
    "nyelvtan",
    "tanar",
    "stat",
    "utlevel",
    "terkep",
    "ellenorzes"
  ]) {
    await step("route " + r, () => go(r));
    done.routes++;
  }
  /* The practice list and the practice registry must agree. */
  const listed = LG().drills,
    known = k => DRILLS.some(d => d[0] === k) || !!CDRILLS[k];
  listed
    .filter(k => !known(k))
    .forEach(k => fail.push("practice " + k + " is listed for this language but not defined"));
  PRACTICE_GROUPS.flatMap(g => g[3])
    .filter(k => !DRILLS.some(d => d[0] === k) && !Object.values(LANGS).some(L => L.drills.includes(k)))
    .forEach(k => fail.push("practice group lists unknown practice " + k));
  for (const d of drillList()) {
    await step("practice " + d[0], () => {
      fresh();
      const list = view.innerHTML;
      startDrill(d[0]);
      /* A practice that is listed but no longer wired up would leave the list on screen
         (practising mistakes legitimately does, while there are no mistakes yet). */
      if (view.innerHTML === list && d[0] !== "miss") throw new Error("did not open anything");
    });
    done.drills++;
  }
  if (wide) {
    stopViews();
    go("ma");
    return { fail, done };
  }
  /* Lessons: the lesson page, then every exercise of the full lesson plan. */
  const types = new Set(["intro", "mc", "type", "listen", "dict", "order", "match", "speak"]);
  for (let li = 0; li < LESSONS.length; li++) {
    const id = LESSONS[li].id;
    await step("lesson " + id, () => {
      go("leckek");
      openLesson(li);
    });
    try {
      startLesson(li, { restart: true });
      if (!P || !P.queue.length) fail.push(`lesson ${id}: no exercises`);
      else
        for (let j = 0; j < P.queue.length; j++) {
          const e = P.queue[j];
          if (!types.has(e.t)) fail.push(`lesson ${id} exercise ${j + 1}: unknown type ${e.t}`);
          P.i = j;
          P.draft = null;
          renderEx();
          probe(`lesson ${id} exercise ${j + 1} (${e.t})`, 10);
          done.exercises++;
        }
    } catch (e) {
      fail.push(`lesson ${id} exercises: ${(e && e.message) || e}`);
    }
    P = null;
    done.lessons++;
  }
  const each = async (label, list, open) => {
    for (const x of list) {
      await step(`${label} ${x.id || x.level || x}`, () => {
        fresh();
        open(x);
      });
      done.items++;
    }
  };
  /* Podcasts: the player and every practice stage it offers. */
  for (const p of XT.pods) {
    await step("podcast " + p.id, () => {
      fresh();
      openPod(p.id);
    });
    for (const b of ["#pdQ", "#pdNotes", "#pdGap", "#pdDict"]) {
      fresh();
      openPod(p.id);
      if (document.querySelector(b)) await step(`podcast ${p.id} ${b}`, () => document.querySelector(b).click(), 10);
    }
    done.items++;
  }
  /* Mock exams: every part, without handing the exam in. */
  for (const m of XT.mock) {
    try {
      fresh();
      startMock(m.id);
      for (let i = 0; i < m.parts.length; i++) {
        MK.pi = i;
        drawMock();
        probe(`mock ${m.id} part ${i + 1} (${m.parts[i].type})`);
      }
    } catch (e) {
      fail.push(`mock ${m.id}: ${(e && e.message) || e}`);
    }
    done.items++;
  }
  await each("serial", XT.ser, x => openSerial(x.id));
  await each("pack", XT.packs, x => openPack(x.id));
  await each("collocations", XT.col, x => openColGroup(x.id));
  await each("handbook", XT.gram, x => openTopic(x.id));
  await each("pronunciation", XT.pron, x => openPron(x.id));
  await each("reading", XT.off.reads, x => openOfflineRead(x.id));
  await each("dialogue", XT.off.dialogs, x => openDialog(x.id));
  await each("story", STORIES, x => playStory(x.id));
  if (CORE) await each("core list", CORE.levels, x => openCoreList(x.level));
  if (XT.exam)
    await each(
      "exam set",
      EXAM_SETS.filter(k => XT.exam[k]),
      k => {
        renderExam();
        startExam(k);
      }
    );
  if (XT.writing.length) {
    for (const m of XT.writing) {
      await step("writing module " + m.id, () => {
        fresh();
        renderWCourse();
        view.querySelector(`[data-wc="${m.id}"]`).click();
      });
      done.items++;
    }
  }
  /* Grammar tab: every topic button. */
  go("nyelvtan");
  const topics = [...view.querySelectorAll("[data-gt]")].map(b => b.dataset.gt);
  for (const t of topics) {
    await step("grammar " + t, () => {
      go("nyelvtan");
      view.querySelector(`[data-gt="${t}"]`).click();
    });
    done.items++;
  }
  await step("placement test", () => {
    go("leckek");
    startPlacement(false);
  });
  /* Flashcards, both directions, for the first few cards of the pool (cloze cards included when present). */
  const cards = [...POOL.slice(0, 3), ...POOL.filter(c => c.ex && c.gap).slice(0, 2)];
  for (const c of cards)
    for (const dir of ["it", "hu"])
      for (const flip of [false, true])
        await step(`card ${c.id} ${dir}${flip ? " turned" : ""}`, () => {
          go("kartyak");
          CS = { q: [{ c, dir, isNew: true }], done: 0, flip };
          drawCard();
        });
  CS = null;
  stopViews();
  go("ma");
  return { fail, done, audio: Object.assign({}, AUDIO_IDX) };
}

(async () => {
  await new Promise(r => server.listen(0, "127.0.0.1", r));
  browser = await chromium.launch({
    ...(process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {}),
    args: ["--no-proxy-server"]
  });
  const errors = [],
    uploads = [],
    bundles = {};
  const open = async viewport => {
    const ctx = await browser.newContext({ viewport, serviceWorkers: "block" }),
      p = await ctx.newPage();
    p.on("pageerror", e => errors.push(e.message));
    p.on(
      "console",
      m => m.type() === "error" && !/Failed to load resource/.test(m.text()) && errors.push("console: " + m.text())
    );
    p.on("request", r => {
      if (!["GET", "HEAD"].includes(r.method())) uploads.push(r.url());
    });
    await ctx.addInitScript(() => {
      if (!localStorage.getItem("parliamo.v1"))
        localStorage.setItem(
          "parliamo.v1",
          JSON.stringify({ onboarded: true, settings: { lang: "en", sound: false } })
        );
    });
    await p.goto(`http://127.0.0.1:${server.address().port}/`);
    await p.waitForSelector("#hRound");
    await p.evaluate(() => {
      getSample = async () => null;
      say = async () => {};
    });
    return { ctx, p };
  };
  const load = async (p, l) => {
    await p.evaluate(async l => {
      if (lang() !== l) await switchLang(l);
    }, l);
    await p.waitForFunction(l => lang() === l && courseReady(), l);
    await p.evaluate(() => Promise.all(Object.keys(EXTRA).map(n => loadExtra(n))));
  };

  const phone = await open({ width: 390, height: 844 });
  for (const l of ["en", "it", "es"]) {
    await load(phone.p, l);
    const r = await phone.p.evaluate(walk, false);
    check(
      r.fail.length === 0,
      `${l}: ${r.done.routes} routes, ${r.done.drills} practices, ${r.done.lessons} lessons with ${r.done.exercises} exercises and ${r.done.items} other items open cleanly on a phone` +
        sample(r.fail)
    );
    /* Recorded audio: every text the app would play from a bundle is in that bundle. */
    const lost = [];
    for (const [text, bundle] of Object.entries(r.audio)) {
      if (!(bundle in bundles)) {
        const f = path.join(ROOT, "audio", bundle + ".json");
        bundles[bundle] = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8")) : null;
      }
      const b = bundles[bundle];
      if (!b || typeof b[text] !== "string" || b[text].length < 400) lost.push(`${bundle}: ${text.slice(0, 40)}`);
    }
    check(
      lost.length === 0,
      `${l}: all ${Object.keys(r.audio).length} recorded texts are in their audio bundles` + sample(lost)
    );
  }
  await phone.ctx.close();

  const desk = await open({ width: 1280, height: 800 });
  for (const l of ["en", "it", "es"]) {
    await load(desk.p, l);
    const r = await desk.p.evaluate(walk, true);
    check(
      r.fail.length === 0,
      `${l}: ${r.done.routes} routes and ${r.done.drills} practices open cleanly on a desktop screen` + sample(r.fail)
    );
  }
  await desk.ctx.close();

  /* Italian and Spanish have no speaking-exam and collocation material yet; the loader treats that as "none". */
  const optional = [
    "/favicon.ico",
    "/data/speaking-it.json",
    "/data/speaking-es.json",
    "/data/colloc-it.json",
    "/data/colloc-es.json"
  ];
  const lostFiles = [...new Set(missing)].filter(u => !optional.includes(u));
  check(lostFiles.length === 0, "no view asked for a file that does not exist" + sample(lostFiles));
  check(uploads.length === 0, "the walk sent nothing to any server" + sample(uploads));
  check(errors.length === 0, "no uncaught errors and no console errors" + sample([...new Set(errors)]));
  console.log(`\n${count} whole-app checks passed.`);
})()
  .catch(e => {
    console.error(e.stack || e);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (browser) await browser.close();
    server.close();
  });
