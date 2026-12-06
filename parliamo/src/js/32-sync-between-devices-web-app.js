/* ============ SYNC BETWEEN DEVICES (web app) ============ */
/* Progress is stored on the user's own server (worker/ /sync) next to the AI proxy, guarded by the same access code.
   Each device merges field by field, so practising on two phones in one day loses nothing. */
const DEVICE_KEYS = ["proxy", "pass", "user", "remind", "cloud", "lang", "sound", "rate", "theme", "fs", "readable"];
let cloudT = null,
  cloudRev = 0,
  cloudBusy = false,
  cloudAgain = false,
  cloudAt = 0,
  cloudErr = "";
function mergeState(a, b) {
  const epochA = resetEpoch(a),
    epochB = resetEpoch(b);
  if (epochA !== epochB) {
    const winner = epochA > epochB ? a : b,
      o = JSON.parse(JSON.stringify(winner));
    o.resetAt = Math.max(epochA, epochB);
    // Connection details and device preferences always belong to this device, including after a remote reset.
    o.settings = Object.assign({}, winner.settings || {}, a.settings || {});
    return o;
  }
  const newer = (b.updatedAt || 0) > (a.updatedAt || 0) ? b : a,
    older = newer === a ? b : a,
    o = JSON.parse(JSON.stringify(newer));
  const per = (k, better) => {
    const m = Object.assign({}, older[k] || {});
    for (const [x, v] of Object.entries(newer[k] || {})) m[x] = m[x] === undefined || better(v, m[x]) ? v : m[x];
    o[k] = m;
  };
  const num = (v, w) => (typeof v === "number" ? v : 0) >= (typeof w === "number" ? w : 0);
  per("days", num);
  per("rounds", num);
  per("cards", (v, w) => (v.last || 0) >= (w.last || 0));
  per(
    "lessons",
    (v, w) =>
      (v.done ? 1 : 0) > (w.done ? 1 : 0) || ((v.done ? 1 : 0) === (w.done ? 1 : 0) && (v.best || 0) >= (w.best || 0))
  );
  per("log", (v, w) => (v.n || 0) >= (w.n || 0));
  per("drills", (v, w) => (v.n || 0) >= (w.n || 0));
  per("exam", (v, w) => (v.n || 0) >= (w.n || 0));
  per("certs", (v, w) => (v.score || 0) >= (w.score || 0));
  per("plan", (v, w) => (v.at || 0) >= (w.at || 0));
  per("readDone", () => true);
  per("dlg", () => true);
  per("stories", () => true);
  per("pods", () => true);
  per("chal", () => true);
  per("ai", () => true);
  per("hard", (v, w) => (Number(v) || 0) >= (Number(w) || 0));
  per("core", () => true);
  per("gram", (v, w) => (v.d || 0) >= (w.d || 0));
  per("mock", (v, w) => (v.length || 0) >= (w.length || 0));
  /* A story contains several independently completed chapters. Whole-story replacement
     would discard the chapter finished on another device. Legacy keys remain retained. */
  o.ser = {};
  for (const id of new Set([...Object.keys(a.ser || {}), ...Object.keys(b.ser || {})])) {
    const left = (a.ser || {})[id] || {},
      right = (b.ser || {})[id] || {},
      chapters = Object.assign({}, left);
    for (const [k, result] of Object.entries(right)) {
      const previous = chapters[k],
        day = Number(result && result.d) || 0,
        previousDay = Number(previous && previous.d) || 0;
      const score = Number(result && result.n) > 0 ? (Number(result.ok) || 0) / Number(result.n) : -1,
        previousScore = Number(previous && previous.n) > 0 ? (Number(previous.ok) || 0) / Number(previous.n) : -1;
      if (!previous || day > previousDay || (day === previousDay && score >= previousScore)) chapters[k] = result;
    }
    o.ser[id] = chapters;
  }
  const cat = (k, key, max) => {
    const seen = new Set();
    o[k] = [...(a[k] || []), ...(b[k] || [])]
      .filter(x => {
        const id = key(x);
        return !seen.has(id) && seen.add(id);
      })
      .sort((x, y) => (x.at || 0) - (y.at || 0))
      .slice(-max);
  };
  cat("journal", x => x.at, 120);
  cat("spk", x => x.at, 60);
  cat("imp", x => x.at, 10);
  per("shadow", num);
  per("col", (v, w) => (v.d || 0) >= (w.d || 0));
  cat("evidence", x => x.id, 80);
  o.dailySessions = Object.assign({}, older.dailySessions || {});
  for (const [l, v] of Object.entries(newer.dailySessions || {})) {
    const w = o.dailySessions[l];
    if (!w || v.day > w.day) {
      o.dailySessions[l] = v;
      continue;
    }
    if (v.day < w.day) continue;
    const top = (v.at || 0) >= (w.at || 0) ? v : w,
      other = top === v ? w : v,
      sameLesson = top.lessonId === other.lessonId;
    const sameOutput = top.outputItemId === other.outputItemId;
    const outputDone = sameLesson
      ? [
          ...new Set([
            ...(Array.isArray(top.outputDone) ? top.outputDone : []),
            ...(Array.isArray(other.outputDone) ? other.outputDone : [])
          ])
        ]
      : top.outputDone;
    o.dailySessions[l] = Object.assign({}, top, {
      review: v.review === true || w.review === true ? true : v.review || w.review,
      lesson: sameLesson ? (v.lesson === true || w.lesson === true ? true : v.lesson || w.lesson) : top.lesson,
      output: sameLesson ? (v.output === true || w.output === true ? true : v.output || w.output) : top.output,
      outputDone,
      outputItemId: top.outputItemId || (sameLesson ? other.outputItemId : undefined),
      outputHelp: sameLesson && sameOutput ? !!(v.outputHelp || w.outputHelp) : !!top.outputHelp,
      outputAttempts:
        sameLesson && sameOutput
          ? Math.max(Number(v.outputAttempts) || 0, Number(w.outputAttempts) || 0)
          : top.outputAttempts,
      celebrated: !!(v.celebrated || w.celebrated)
    });
  }
  const assistedEvidence = new Set((o.evidence || []).filter(e => e.kind === "practice").map(e => e.id));
  o.evidence = (o.evidence || [])
    .map(e => {
      const s = o.dailySessions[e.l],
        parts = e.id.split("|"),
        practiceId = [e.l, parts[1], "practice", e.key || parts[3]].join("|");
      if (
        e.kind === "output" &&
        (assistedEvidence.has(practiceId) ||
          (s && s.outputHelp && s.day === +parts[1] && s.outputItemId === (e.key || parts[3])))
      )
        return Object.assign({}, e, { kind: "practice", id: practiceId, title: "Mondatot gyakoroltál segítséggel" });
      return e;
    })
    .filter((e, i, a) => a.findIndex(x => x.id === e.id) === i);
  const timestamp = v => Number(v && (v.updatedAt || v.at)) || 0;
  const latest = (v, w) =>
    timestamp(v) > timestamp(w) ||
    (timestamp(v) === timestamp(w) &&
      (v && (v.cleared || v.deleted) ? 1 : 0) >= (w && (w.cleared || w.deleted) ? 1 : 0));
  per("activeExercises", latest);
  per("journalDrafts", latest);
  o.lessonCoverage = {};
  for (const id of new Set([...Object.keys(a.lessonCoverage || {}), ...Object.keys(b.lessonCoverage || {})])) {
    const left = (a.lessonCoverage || {})[id] || {},
      right = (b.lessonCoverage || {})[id] || {};
    const top = latest(left, right) ? left : right,
      results = Object.assign({}, left.results || {});
    for (const [key, value] of Object.entries(right.results || {}))
      if (!results[key] || latest(value, results[key])) results[key] = value;
    o.lessonCoverage[id] = Object.assign({}, top, { results });
  }
  o.resetAt = epochA;
  o.onboardingSample = Object.assign({}, older.onboardingSample || {}, newer.onboardingSample || {});
  o.sk = {};
  for (const k of ["read", "listen", "write", "speak"]) {
    const seen = new Set();
    o.sk[k] = [...((a.sk || {})[k] || []), ...((b.sk || {})[k] || [])]
      .filter(x => {
        const id = x.at + "|" + x.src;
        return !seen.has(id) && seen.add(id);
      })
      .sort((x, y) => x.at - y.at)
      .slice(-40);
  }
  o.ev = Object.assign({}, older.ev || {});
  for (const [d, e] of Object.entries(newer.ev || {})) {
    const m = Object.assign({}, o.ev[d] || {});
    for (const [k, n] of Object.entries(e)) m[k] = Math.max(m[k] || 0, n);
    o.ev[d] = m;
  }
  o.own = {};
  for (const l of new Set([...Object.keys(a.own || {}), ...Object.keys(b.own || {})])) {
    const seen = new Set();
    o.own[l] = [...((newer.own || {})[l] || []), ...((older.own || {})[l] || [])].filter(
      w => w && w.id && !seen.has(w.id) && seen.add(w.id)
    );
  }
  const ks = new Set();
  o.mlog = [...(a.mlog || []), ...(b.mlog || [])]
    .filter(m => {
      const k = m.d + "|" + m.k + "|" + m.q + "|" + m.a;
      return !ks.has(k) && ks.add(k);
    })
    .sort((x, y) => x.d - y.d)
    .slice(-400);
  /* Results kept by only one device must survive the merge, whichever side is newer. */
  per("miss", () => true);
  per("wc", (v, w) => (Number(v && v.score) || 0) >= (Number(w && w.score) || 0));
  per("placement", (v, w) => (Number(v && v.at) || 0) >= (Number(w && w.at) || 0));
  per("readLast", () => true);
  cat("vsize", x => x.at, 60);
  /* The same two-week plan on two devices: finished days and both tests add up. */
  for (const [l, p] of Object.entries(o.plan || {})) {
    const pa = (a.plan || {})[l],
      pb = (b.plan || {})[l],
      q = p === pa ? pb : pa;
    if (!p || !q || p === q || p.at !== q.at || !Array.isArray(p.days) || !Array.isArray(q.days)) continue;
    const m = JSON.parse(JSON.stringify(p));
    if (m.pre == null) m.pre = q.pre;
    if (m.post == null) m.post = q.post;
    m.start = Math.max(Number(p.start) || 0, Number(q.start) || 0);
    m.days.forEach((d, i) => {
      const e = q.days[i];
      if (d && e && e.done && !d.done) {
        d.done = true;
        d.score = e.score;
      }
    });
    o.plan[l] = m;
  }
  /* Deletions travel as tombstones ("own:<id>", "hard:<id>", "lesson:<id>" → time). Without them a merge
     would bring back a deleted own word, a removed "hard" mark or a lesson released by a new placement. */
  const gone = Object.assign({}, older.gone || {});
  for (const [k, t] of Object.entries(newer.gone || {})) gone[k] = Math.max(Number(gone[k]) || 0, Number(t) || 0);
  o.gone = Object.fromEntries(
    Object.entries(gone)
      .filter(([, t]) => Number(t) > 0)
      .sort((x, y) => y[1] - x[1])
      .slice(0, 800)
  );
  const goneOwn = new Set();
  for (const [k, t] of Object.entries(o.gone)) {
    const i = k.indexOf(":"),
      kind = k.slice(0, i),
      id = k.slice(i + 1);
    if (kind === "own") {
      goneOwn.add(id);
      delete o.cards[id];
      delete o.miss[id];
    } else if (kind === "hard") {
      if ((Number(o.hard[id]) || 0) <= t) delete o.hard[id];
    } else if (kind === "lesson") {
      const r = o.lessons[id];
      if (r && r.placed && !r.done && (Number(r.at) || 0) <= t) delete o.lessons[id];
    }
  }
  if (goneOwn.size) for (const l of Object.keys(o.own)) o.own[l] = o.own[l].filter(w => !goneOwn.has(w.id));
  o.xp = Math.max(a.xp || 0, b.xp || 0);
  o.onboarded = !!(a.onboarded || b.onboarded);
  o.placed = Object.assign({}, older.placed || {}, newer.placed || {});
  o.settings = Object.assign({}, newer.settings || {});
  DEVICE_KEYS.forEach(k => {
    if (a.settings && k in a.settings) o.settings[k] = a.settings[k];
  });
  o.updatedAt = Math.max(a.updatedAt || 0, b.updatedAt || 0);
  return o;
}
function cloudCopy() {
  const o = JSON.parse(JSON.stringify(S));
  DEVICE_KEYS.forEach(k => delete o.settings[k]);
  return o;
}
function queueCloud() {
  if (!IS_WEB || !S.settings.cloud) return;
  if (cloudBusy) {
    cloudAgain = true;
    return;
  }
  clearTimeout(cloudT);
  cloudT = setTimeout(() => cloudSync(), 4000);
}
function learningViewActive() {
  return !!(
    P ||
    CS ||
    D ||
    ST ||
    PD ||
    PR ||
    EX ||
    PL ||
    MK ||
    SE ||
    JR ||
    SER ||
    QZ ||
    SB ||
    AC ||
    WC ||
    CAR ||
    DL ||
    VT ||
    dailyActive ||
    (route === "tanar" && (T.sc || T.busy)) ||
    view.querySelector("#aiSetupBack,#jrCardReview") ||
    (view.contains(document.activeElement) && document.activeElement.matches("input,textarea"))
  );
}
async function cloudSync() {
  if (!IS_WEB || !S.settings.cloud || cloudBusy) return;
  // Merging replaces state objects: wait until an exercise no longer holds references into them.
  if (learningViewActive()) {
    queueCloud();
    return;
  }
  clearTimeout(cloudT);
  cloudT = null;
  cloudBusy = true;
  try {
    let saved = false;
    for (let n = 0; n < 3; n++) {
      const r = await proxyPost("/sync/get");
      if (learningViewActive()) {
        cloudBusy = false;
        queueCloud();
        return;
      }
      if (r.state) {
        const before = JSON.stringify(S),
          lang0 = lang();
        S = migrate(mergeState(S, r.state));
        if (JSON.stringify(S) !== before) {
          try {
            localStorage.setItem(LS, JSON.stringify(S));
          } catch (e) {}
          queueRemote();
          if (lang() !== lang0) {
            if (!(await loadCourse())) return;
          } else {
            rebuildOwn();
          }
          if (!learningViewActive() && S.onboarded && !view.querySelector("details[open]")) render();
          else renderChips();
        }
      }
      try {
        const w = await proxyPost("/sync/put", { state: cloudCopy(), base: r.rev || 0 });
        cloudRev = w.rev;
        cloudAt = Date.now();
        cloudErr = "";
        saved = true;
        break;
      } catch (e) {
        if (e && e.code === "conflict") continue;
        throw e;
      }
    }
    /* Three conflicts in a row: another device keeps saving. Say so and try again shortly. */
    if (!saved) {
      cloudErr = "A szinkron most ütközött egy másik eszközzel. Hamarosan újrapróbálom.";
      cloudAgain = true;
    }
  } catch (e) {
    cloudErr = e && e.code ? pushMsg(e) : "A szinkron most nem sikerült. A haladásod ezen az eszközön megmaradt.";
  } finally {
    cloudBusy = false;
    if (cloudAgain) {
      cloudAgain = false;
      queueCloud();
    }
  }
  const m = $("#sSyncMsg");
  if (m) m.textContent = syncLine();
}
const syncLine = () =>
  cloudErr
    ? cloudErr
    : cloudAt
      ? "Utolsó szinkron: " + new Date(cloudAt).toLocaleTimeString("hu-HU", { hour: "2-digit", minute: "2-digit" })
      : S.settings.cloud
        ? "Bekapcsolva."
        : "";
/* When the app goes to the background, send pending changes right away (keepalive survives closing the tab). */
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState !== "hidden" || !cloudT || !IS_WEB || !S.settings.cloud || !cloudRev) return;
  clearTimeout(cloudT);
  cloudT = null;
  const st = S.settings,
    body = JSON.stringify({ state: cloudCopy(), base: cloudRev });
  try {
    fetch(st.proxy.replace(/\/+$/, "") + "/sync/put", {
      method: "POST",
      headers: proxyHeaders(),
      body,
      keepalive: body.length < 60000
    })
      .then(r => r.ok && r.json())
      .then(j => {
        if (j && j.rev) cloudRev = j.rev;
      })
      .catch(() => {});
  } catch (e) {}
});
