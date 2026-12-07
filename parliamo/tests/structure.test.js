#!/usr/bin/env node
/* Structural safety net (no browser): the things that make the whole app fall over when they break.
   - source modules: numbering, syntax, no module syntax, every top-level name declared once (the modules are
     concatenated into one classic script, so a second `const` of the same name is a load-time SyntaxError and a
     second `function` silently replaces the first);
   - generated files: every module is in the build, in order, and the page keeps its security policy;
   - service worker: every precached file exists, every data file is precached;
   - data files: they parse, ids are unique, cross-references (tracks, levels, pictures, cast voices, answer keys) hold.
   Run it before and after every upgrade: `node parliamo/tests/structure.test.js`. */
const assert = require("node:assert/strict"),
  fs = require("node:fs"),
  path = require("node:path"),
  ts = require("typescript");
const ROOT = path.resolve(__dirname, ".."),
  JS = path.join(ROOT, "src", "js");
let count = 0;
function check(v, title) {
  assert.ok(v, title);
  count++;
  console.log("  ✓ " + title);
}
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const data = n => JSON.parse(read("data/" + n));
const exists = f => fs.existsSync(path.join(ROOT, f));
const dupes = a => [...new Set(a.filter((x, i) => a.indexOf(x) !== i))];
const sample = a => (a.length ? ` (${a.length}: ${a.slice(0, 5).join(", ")})` : "");

/* ---------- source modules ---------- */
const modules = fs
  .readdirSync(JS)
  .filter(f => f.endsWith(".js"))
  .sort();
const numbers = modules.map(f => +f.slice(0, 2));
check(
  modules.every(f => /^\d\d-[a-z0-9-]+\.js$/.test(f)) && numbers.every((n, i) => n === i),
  `the ${modules.length} source modules are numbered 00…${String(modules.length - 1).padStart(2, "0")} without gaps or repeats`
);
const declared = new Map(),
  syntax = [],
  moduleSyntax = [];
function names(node, out) {
  if (ts.isIdentifier(node)) out.push(node.text);
  else if (ts.isObjectBindingPattern(node) || ts.isArrayBindingPattern(node))
    node.elements.forEach(e => !ts.isOmittedExpression(e) && names(e.name, out));
}
for (const file of modules) {
  const text = fs.readFileSync(path.join(JS, file), "utf8");
  const sf = ts.createSourceFile(file, text, ts.ScriptTarget.ES2022, true, ts.ScriptKind.JS);
  (sf.parseDiagnostics || []).forEach(d =>
    syntax.push(
      `${file}:${sf.getLineAndCharacterOfPosition(d.start).line + 1} ${ts.flattenDiagnosticMessageText(d.messageText, " ")}`
    )
  );
  sf.statements.forEach(st => {
    const out = [];
    if (ts.isFunctionDeclaration(st) || ts.isClassDeclaration(st)) st.name && out.push(st.name.text);
    else if (ts.isVariableStatement(st)) st.declarationList.declarations.forEach(d => names(d.name, out));
    else if (ts.isImportDeclaration(st) || ts.isExportDeclaration(st) || ts.isExportAssignment(st))
      moduleSyntax.push(file);
    if (st.modifiers && st.modifiers.some(m => m.kind === ts.SyntaxKind.ExportKeyword)) moduleSyntax.push(file);
    out.forEach(n => declared.set(n, (declared.get(n) || []).concat(file)));
  });
}
check(syntax.length === 0, "every module parses" + sample(syntax));
check(
  moduleSyntax.length === 0,
  "no module uses import or export (they are concatenated into one script)" + sample(moduleSyntax)
);
const twice = [...declared]
  .filter(([, files]) => files.length > 1)
  .map(([n, files]) => `${n} in ${files.join(" and ")}`);
check(
  declared.size > 600 && twice.length === 0,
  `${declared.size} top-level names, each declared exactly once` + sample(twice)
);

/* ---------- generated files ---------- */
const index = read("index.html"),
  app = read("app.html"),
  sw = read("sw.js");
/* The first statement of each module is its fingerprint in the build. */
const order = [];
for (const file of modules) {
  const first = fs
    .readFileSync(path.join(JS, file), "utf8")
    .split("\n")
    .find(l => l.trim());
  order.push([file, index.indexOf(first), app.indexOf(first)]);
}
check(
  order.every(([, a, b]) => a >= 0 && b >= 0) &&
    order.every(([, a, b], i) => !i || (a > order[i - 1][1] && b > order[i - 1][2])),
  "index.html and app.html contain every module, in order" +
    sample(order.filter(([, a, b]) => a < 0 || b < 0).map(x => x[0]))
);
const csp = (index.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/) || [])[1] || "";
const policy = Object.fromEntries(
  csp
    .split(";")
    .map(s => s.trim().split(/\s+/))
    .filter(a => a[0])
    .map(a => [a[0], a.slice(1)])
);
check(
  (policy["default-src"] || []).join() === "'self'" &&
    (policy["object-src"] || []).join() === "'none'" &&
    (policy["base-uri"] || []).join() === "'none'" &&
    (policy["form-action"] || []).join() === "'none'" &&
    (policy["connect-src"] || []).join(" ") === "'self' https://*.workers.dev" &&
    !/unsafe-eval|\*(?!\.workers\.dev)|http:/.test(csp),
  "the page keeps its content security policy (no eval, no wildcard sources, connections only to itself and the worker)"
);
check(
  !/\beval\s*\(|new Function\s*\(|document\.write\s*\(/.test(
    modules.map(f => fs.readFileSync(path.join(JS, f), "utf8")).join("\n")
  ),
  "the source never evaluates strings as code"
);
/* The size of the page is part of its structure: an accidental embed of a data file or a library shows up here. */
const kb = Math.round(index.length / 1024);
check(kb < 1100, `index.html stays under 1100 kB (now ${kb} kB)`);

/* ---------- service worker ---------- */
const precache = JSON.parse((sw.match(/const PRECACHE = (\[[\s\S]*?\]);/) || [])[1] || "[]");
const missingPre = precache.filter(f => f !== "./" && !exists(f));
check(
  precache.length > 60 && missingPre.length === 0,
  `all ${precache.length} precached files exist` + sample(missingPre)
);
const dataFiles = fs.readdirSync(path.join(ROOT, "data")).filter(f => f.endsWith(".json"));
const notPre = dataFiles.filter(f => !precache.includes("data/" + f));
check(notPre.length === 0, `all ${dataFiles.length} data files are precached for offline use` + sample(notPre));
const mediaVer = JSON.parse((sw.match(/const MEDIA_VER = (\{[\s\S]*?\});/) || [])[1] || "{}");
const media = [
  ...fs
    .readdirSync(path.join(ROOT, "audio"))
    .filter(f => f.endsWith(".json"))
    .map(f => "audio/" + f),
  ...fs
    .readdirSync(path.join(ROOT, "img"))
    .filter(f => f.endsWith(".webp"))
    .map(f => "img/" + f)
];
const noVer = media.filter(f => !/^[0-9a-f]{10}$/.test(mediaVer[f] || ""));
check(
  media.length > 400 && noVer.length === 0 && Object.keys(mediaVer).every(f => exists(f)),
  `all ${media.length} audio and picture files have a version in the service worker` + sample(noVer)
);

/* ---------- data files ---------- */
const parsed = {},
  broken = [];
for (const f of dataFiles) {
  try {
    parsed[f] = data(f);
  } catch (e) {
    broken.push(f + ": " + e.message);
  }
}
check(broken.length === 0, "every data file is valid JSON" + sample(broken));
const CEFR = ["A1", "A2", "B1", "B2", "C1", "C2"],
  LANGS = ["en", "it", "es"];
const pic = n => exists(`img/${n}.webp`);
const problems = [];
const bad = (file, what) => problems.push(`${file}: ${what}`);
const allCardIds = [];
for (const l of LANGS) {
  /* course */
  const course = parsed[l + ".json"],
    f = l + ".json";
  if (!course || !Array.isArray(course.units) || !course.units.length) {
    bad(f, "no units");
    continue;
  }
  const unitIds = course.units.map(u => u.id);
  dupes(unitIds).forEach(id => bad(f, "duplicate unit " + id));
  course.units.forEach(u => {
    /* The Italian course predates the language prefix: its lessons are u1…, and saved progress depends on that. */
    if (!(l === "it" ? /^u\d+$/ : new RegExp(`^${l}-[a-z]\\d+$`)).test(u.id)) bad(f, "unit id " + u.id);
    if (!CEFR.includes(u.level)) bad(f, `${u.id} level ${u.level}`);
    if (course.tracks && u.track && !course.tracks[u.track]) bad(f, `${u.id} track ${u.track}`);
    if (!u.title || !u.hu) bad(f, `${u.id} has no title`);
    if (!pic(u.img || u.id)) bad(f, `${u.id} picture ${u.img || u.id}`);
    if (!Array.isArray(u.items) || u.items.length < 4) bad(f, `${u.id} has too few items`);
    (u.items || []).forEach(i => {
      if (!i.id || !i.id.startsWith(u.id + "-")) bad(f, `item id ${i.id} in ${u.id}`);
      if (!i.it || !i.hu) bad(f, `item ${i.id} has no text`);
      allCardIds.push(i.id);
    });
  });
  /* core vocabulary */
  const core = parsed[`core-${l}.json`];
  if (core)
    core.levels.forEach(L => {
      if (!CEFR.includes(L.level)) bad(`core-${l}.json`, "level " + L.level);
      L.words.forEach(w => {
        if (!w.id || !w.it || !w.hu || !w.b) bad(`core-${l}.json`, "incomplete word " + (w.id || w.it));
        if (w.ex !== undefined && (!w.gap || w.ex.split(w.gap).length !== 2)) bad(`core-${l}.json`, "gap of " + w.id);
        allCardIds.push(w.id);
      });
    });
  /* role-plays and presentation outlines that live in the course file */
  if (course.scenarios !== undefined) {
    if (!Array.isArray(course.scenarios) || !course.scenarios.length) bad(l + ".json", "scenarios is empty");
    dupes((course.scenarios || []).map(x => x.id)).forEach(id => bad(l + ".json", "duplicate scenario " + id));
    (course.scenarios || []).forEach(x => {
      if (!x.id || !x.t || !x.d || !x.role) bad(l + ".json", "incomplete scenario " + (x.id || x.t));
      if (!pic(x.img)) bad(l + ".json", `scenario ${x.id} picture`);
    });
  }
  if (course.presentations !== undefined) {
    const pr = course.presentations;
    if (!Array.isArray(pr.phrases) || !pr.phrases.length || pr.phrases.some(x => !x.l || !x.it))
      bad(l + ".json", "presentation phrases");
    if (!Array.isArray(pr.sets) || !pr.sets.length) bad(l + ".json", "presentation outlines are missing");
    dupes((pr.sets || []).map(x => x.id)).forEach(id => bad(l + ".json", "duplicate presentation " + id));
    (pr.sets || []).forEach(x => {
      if (!x.id || !x.t || !x.hu || !x.aud) bad(l + ".json", "incomplete presentation " + (x.id || x.t));
      if (
        !Array.isArray(x.slides) ||
        x.slides.length < 3 ||
        x.slides.some(sl => !sl || (typeof sl === "object" && !Object.keys(sl).length))
      )
        bad(l + ".json", `presentation ${x.id} slides`);
    });
  }
  /* dialogues with a cast: podcasts, serial chapters, mock listening parts */
  const castOk = (file, id, cast, lines) => {
    if (!cast || !Array.isArray(lines) || !lines.length) return bad(file, id + " has no lines");
    lines.forEach((x, i) => {
      if (!cast[x.s]) bad(file, `${id} line ${i + 1} speaker ${x.s}`);
      if (!x.it) bad(file, `${id} line ${i + 1} is empty`);
    });
  };
  const keyOk = (file, id, qs) =>
    (qs || []).forEach((q, i) => {
      if (Array.isArray(q.o) && Number.isInteger(q.a) && !(q.a >= 0 && q.a < q.o.length))
        bad(file, `${id} question ${i + 1} answer index`);
      if (Array.isArray(q.o) && typeof q.a === "string" && !q.o.includes(q.a))
        bad(file, `${id} question ${i + 1} answer not among the options`);
      if (Array.isArray(q.o) && new Set(q.o).size !== q.o.length)
        bad(file, `${id} question ${i + 1} repeats an option`);
    });
  const pods = parsed[`podcasts-${l}.json`];
  if (pods) {
    dupes(pods.podcasts.map(p => p.id)).forEach(id => bad(`podcasts-${l}.json`, "duplicate " + id));
    pods.podcasts.forEach(p => {
      castOk(`podcasts-${l}.json`, p.id, p.cast, p.lines);
      keyOk(`podcasts-${l}.json`, p.id, p.questions);
      if (!CEFR.includes(p.level)) bad(`podcasts-${l}.json`, `${p.id} level`);
      if (!pic(p.img || "pod-" + p.id)) bad(`podcasts-${l}.json`, `${p.id} picture`);
    });
  }
  const serials = parsed[`serials-${l}.json`];
  if (serials) {
    dupes(serials.serials.map(s => s.id)).forEach(id => bad(`serials-${l}.json`, "duplicate " + id));
    serials.serials.forEach(s =>
      s.chapters.forEach((ch, i) => {
        castOk(`serials-${l}.json`, `${s.id} chapter ${i + 1}`, s.cast, ch.lines);
        keyOk(`serials-${l}.json`, `${s.id} chapter ${i + 1}`, ch.questions);
      })
    );
  }
  const mocks = parsed[`mock-${l}.json`];
  if (mocks) {
    dupes(mocks.mocks.map(m => m.id)).forEach(id => bad(`mock-${l}.json`, "duplicate " + id));
    mocks.mocks.forEach(m => {
      if (!(m.minutes > 0) || !Array.isArray(m.parts) || !m.parts.length) bad(`mock-${l}.json`, m.id + " has no parts");
      m.parts.forEach((p, i) => {
        if (!["reading", "mc", "wf", "kwt", "listening", "writing", "mediation", "cloze", "oc"].includes(p.type))
          bad(`mock-${l}.json`, `${m.id} part ${i + 1} type ${p.type}`);
        if (p.lines) castOk(`mock-${l}.json`, `${m.id} part ${i + 1}`, p.cast, p.lines);
        keyOk(`mock-${l}.json`, `${m.id} part ${i + 1}`, p.questions || p.items);
      });
    });
  }
  /* collections with ids */
  for (const [file, key] of [
    [`packs-${l}.json`, "packs"],
    [`grammar-${l}.json`, "topics"],
    [`colloc-${l}.json`, "groups"],
    [`writing-${l}.json`, "modules"],
    [`stories-${l}.json`, "stories"]
  ]) {
    const d = parsed[file];
    if (!d) continue;
    const list = Array.isArray(d) ? d : d[key];
    if (!Array.isArray(list) || !list.length) {
      bad(file, "no " + key);
      continue;
    }
    dupes(list.map(x => x.id)).forEach(id => bad(file, "duplicate " + id));
    list.forEach(x => !x.id && bad(file, "entry without id"));
  }
}
dupes(allCardIds).forEach(id => bad("cards", "duplicate card id " + id));
if (process.env.STRUCT_DEBUG) console.log(problems.join("\n"));
check(
  problems.length === 0,
  `course, vocabulary, dialogues, exams and collections are consistent in all three languages (${allCardIds.length} cards)` +
    sample(problems)
);

console.log(`\n${count} structure checks passed.`);
