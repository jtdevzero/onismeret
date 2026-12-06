/* ============ LEARNING PATH: A GOAL WITH A DATE ============ */
/* The learner sets the goal (an exam or working business English), the date and the daily time. The card counts down,
   compares the skill estimates with the target, shows how far the path is covered, builds this week's plan around the
   weakest skill and picks today's few tasks; the closer the exam, the more full mock exams it asks for. */
const GOAL_EXAMS = {
  b2f: ["B2 First", "B2"],
  c1a: ["C1 Advanced", "C1"],
  euro: ["Euroexam C1", "C1"],
  ecl: ["ECL C1", "C1"],
  ielts: ["IELTS Academic", "C1"],
  bec: ["Üzleti nyelvvizsga (BEC Higher jellegű)", "C1"],
  biz: ["Tárgyalóképes üzleti angol", "C1"]
};
const goalBiz = g => g.exam === "biz" || g.exam === "bec";
const goalMins = g => ([10, 20, 40].includes(g.mins) ? g.mins : 20);
/* The lesson tracks that lead to the goal. */
const goalTracks = g => (goalBiz(g) ? ["biz"] : g.exam === "b2f" ? ["gen", "adv"] : ["adv", "c1"]);
const goalMock = g =>
  ({ b2f: ["b2", "b2-2", "b2-3"], c1a: ["c1", "c1-2", "c1-3"], euro: ["euro-c1"], ecl: ["ecl-c1"], ielts: ["ielts"] })[
    g.exam
  ] || ["biz"];
/* How much of the path is covered: lessons of the goal's tracks, the four skills against the target level, and passed
   mock exams. A rough guide for motivation and planning, not a measured level. */
function goalProgress(g) {
  const tracks = goalTracks(g),
    idx = LESSONS.map((L, i) => i).filter(i => tracks.includes(LESSONS[i].track)),
    done = idx.filter(i => ls(i) && ls(i).done).length;
  const tgt = CEFR.indexOf(GOAL_EXAMS[g.exam][1]),
    skills = SKILLS.map(([k]) => skillEst(k)),
    skillPart = skills.reduce((a, e) => a + (e ? Math.min(1, e.x / (tgt + 0.5)) : 0), 0) / SKILLS.length;
  const passed = goalMock(g).filter(id => mkHist(id).some(r => r.pct >= 60)).length,
    mockPart = Math.min(1, passed / Math.min(2, goalMock(g).length));
  /** @type {[string, number, string][]} */
  const parts = [
    ["Leckék", idx.length ? done / idx.length : 0, `${done} / ${idx.length}`],
    ["Készségek a célszinthez", skillPart, skills.filter(Boolean).length ? "" : "még nincs adat"],
    ["Sikeres próbavizsga", mockPart, `${passed} / ${Math.min(2, goalMock(g).length)}`]
  ];
  return { parts, pct: Math.round((parts.reduce((a, p) => a + p[1], 0) / parts.length) * 100) };
}
/* Today's tasks: always the due cards, then a task for one of the two weakest skills, then goal-specific practice that
   rotates with the calendar day. Ten minutes gives two tasks, twenty three, forty four. */
function goalToday(g) {
  const t = today(),
    tgt = CEFR.indexOf(GOAL_EXAMS[g.exam][1]),
    biz = goalBiz(g),
    days = goalDays(g);
  const gaps = SKILLS.map(([k, l]) => ({ k, l, e: skillEst(k) }))
    .map(s => ({ ...s, gap: s.e ? tgt + 0.5 - s.e.x : 1 }))
    .sort((a, b) => b.gap - a.gap);
  const weak = gaps[t % 2],
    skill = {
      read: ["Olvasás: egy szöveg kérdésekkel", { drill: "read" }],
      listen: [biz ? "Hallás: egy üzleti podcast" : "Hallás: egy podcast kérdésekkel", { drill: "pod" }],
      write:
        t % 4 < 2
          ? ["Írás: egy szövegtípus az íráskurzusból", { drill: "wcourse" }]
          : ["Írás: pár mondat a naplóba", { drill: "journal" }],
      speak: biz
        ? ["Beszéd: üzleti szerepjáték az AI-tanárral", { tutor: 1 }]
        : ["Beszéd: egy szóbeli vizsgafeladat", { drill: "examiner" }]
    }[weak.k];
  const li = LESSONS.findIndex((L, i) => goalTracks(g).includes(L.track) && !(ls(i) && ls(i).done)),
    lesson = li >= 0 ? ["Lecke: " + LESSONS[li].hu, { lesson: li }] : null;
  const sets = g.exam === "b2f" ? ["mc", "wf", "kwt"] : ["c1mc", "c1oc", "c1wf", "c1kwt"],
    setName = { mc: "szókitöltés", oc: "nyitott szókitöltés", wf: "szóképzés", kwt: "mondatátalakítás" };
  const rota = biz
    ? [
        lesson,
        ["Üzleti szerepjáték az AI-tanárral", { tutor: 1 }],
        ["Prezentáció: kétperces előadás", { drill: "present" }],
        lesson,
        ["Üzleti írás az íráskurzusban", { drill: "wcourse" }]
      ]
    : [
        ...sets.map(k => ["Nyelvhelyesség: " + setName[examKind(k)], { exam: k }]),
        lesson,
        g.exam === "ielts"
          ? ["Vizsgaolvasás kérdésekkel", { exam: "read" }]
          : ["Vizsgaírás: esszé értékeléssel", { exam: "write" }]
      ];
  const usable = rota.filter(Boolean),
    main = usable[t % usable.length],
    extra =
      days >= 0 && days <= 14
        ? ["Teljes próbavizsga időre", { drill: "mock" }]
        : lesson && main !== lesson
          ? lesson
          : usable[(t + 1) % usable.length];
  const all = [["Kártyák: a mai ismétlések", { cards: 1 }], main, skill, extra].filter(
      (x, i, a) => x && a.findIndex(y => y && y[0] === x[0]) === i
    ),
    n = goalMins(g) === 10 ? 2 : goalMins(g) === 20 ? 3 : 4,
    did = g.did && g.did.day === t ? g.did.keys || [] : [];
  return all
    .slice(0, n)
    .map(([label, act]) => ({ label, act, key: JSON.stringify(act), opened: did.includes(JSON.stringify(act)) }));
}
function goalRun(act) {
  const g = goalOf();
  if (g) {
    const t = today(),
      key = JSON.stringify(act);
    if (!g.did || g.did.day !== t) g.did = { day: t, keys: [] };
    if (!g.did.keys.includes(key)) g.did.keys.push(key);
    save();
  }
  dailyActive = false;
  if (act.cards) return go("kartyak");
  if (act.tutor) return go("tanar");
  if (act.lesson != null) {
    route = "leckek";
    render();
    return openLesson(act.lesson);
  }
  route = "gyakorlas";
  render();
  if (act.exam) {
    renderExam();
    return startExam(act.exam);
  }
  startDrill(act.drill);
}
/* The compact card on the home page, only when a goal is set. It continues the daily route above it, so the review
   cards (already the first step of that route) are not listed again. */
function goalTodayCard() {
  if (lang() !== "en") return "";
  const g = goalOf();
  if (!g || goalDays(g) < 0) return "";
  const tasks = goalToday(g),
    P = goalProgress(g),
    days = goalDays(g);
  return `<section class="card stack" id="goalToday" aria-labelledby="goalTodayTitle"><div class="row" style="justify-content:space-between"><span class="label" id="goalTodayTitle">A mai kör után · a célodhoz</span><span class="pill ${days <= 14 ? "bad" : "now"} tnum">${days ? days + " nap" : "ma"}</span></div>
    <h3>${esc(GOAL_EXAMS[g.exam][0])}</h3>
    <div class="meter" role="img" aria-label="Út a célig: ${P.pct} százalék"><i style="width:${P.pct}%"></i></div><p class="small muted">Út a célig: kb. ${P.pct}% (leckék, készségek, próbavizsgák alapján; tájékoztató becslés)</p>
    <ul class="stack" style="gap:.45rem;padding-left:0;list-style:none">${tasks.map((x, i) => (x.act.cards ? "" : `<li class="row" style="justify-content:space-between;flex-wrap:nowrap;gap:.5rem"><span class="small">${esc(x.label)}${x.opened ? ' <span class="pill ok">megnyitva</span>' : ""}</span><button class="btn ${x.opened ? "ghost" : "soft"}" data-gt="${i}" style="padding:.35rem .7rem;font-size:.85rem;flex:none">${x.opened ? "Újra" : "Indítás"}</button></li>`)).join("")}</ul></section>`;
}
const goalOf = () => (S.goal && S.goal.date && GOAL_EXAMS[S.goal.exam] ? S.goal : null);
/* Whole calendar days until the exam: 0 on the day itself, negative afterwards, whatever the time of day. */
const goalDays = g => dayNum(new Date(g.date + "T12:00:00")) - today();
/* What was done in the last seven days, from the logs the views already keep. */
function goalWeek() {
  const since = Date.now() - 7 * 864e5,
    t = today(),
    n = (a, f) => (a || []).filter(f).length;
  const mocks = Object.values(S.mock || {})
    .flat()
    .filter(x => x.at >= since).length;
  return {
    mock: mocks,
    spk: n(S.spk, x => x.at >= since && x.l === "en"),
    journal: n(S.journal, x => x.at >= since && x.l === "en"),
    pods: Object.values(S.pods || {}).filter(x => x.day > t - 7).length,
    read: ((S.sk && S.sk.read) || []).filter(x => x.at >= since && x.l === "en").length
  };
}
function goalPlan(g) {
  const days = goalDays(g),
    tgt = CEFR.indexOf(GOAL_EXAMS[g.exam][1]),
    w = goalWeek();
  const est = SKILLS.map(([k, l]) => ({ k, l, e: skillEst(k) })),
    gaps = est.map(s => ({ ...s, gap: s.e ? tgt + 0.5 - s.e.x : 1 })).sort((a, b) => b.gap - a.gap);
  const act = {
    read: ["Olvasás: egy próbavizsga olvasásrésze vagy a vizsgafelkészítő olvasása", "exam", "read"],
    listen: ["Hallás: két podcast vagy egy folytatásos fejezet", "pod", "listen"],
    write: ["Írás: három napló és egy esszé", "journal", "write"],
    speak: ["Beszéd: egy szóbeli vizsga, egy értékelt AI-beszélgetés és egy árnyékolás", "examiner", "speak"]
  };
  const items = [];
  items.push([
    days <= 14
      ? "Teljes próbavizsga ezen a héten (időre)"
      : days <= 56
        ? "Próbavizsga kéthetente: ha a múlt héten nem volt, most jöhet"
        : "Havonta egy teljes próbavizsga",
    "mock",
    w.mock ? "✓ " + w.mock + " kész a héten" : ""
  ]);
  gaps.slice(0, 2).forEach(s => {
    const a = act[s.k];
    items.push([
      a[0] + (s.e ? ` (most kb. ${s.e.lv})` : " (még nincs adat)"),
      a[1],
      s.k === "write" && w.journal
        ? `${w.journal} napló a héten`
        : s.k === "speak" && w.spk
          ? `${w.spk} szóbeli a héten`
          : s.k === "listen" && w.pods
            ? `${w.pods} podcast a héten`
            : ""
    ]);
  });
  items.push(["Napi 10 perc kártya: alapszókincs és kollokációk", "colloc", ""]);
  return { days, items, gaps };
}
function goalCard() {
  if (lang() !== "en") return "";
  const g = goalOf();
  if (!g)
    return `<div class="card stack"><h3>Tanulási út: tűzz ki célt</h3><p class="small muted">Add meg, mire készülsz (nyelvvizsga vagy tárgyalóképes üzleti angol), mikorra, és napi hány perced van. Az app visszaszámol, a kezdőlapra napi tervet tesz, és heti tervet állít össze a leggyengébb készségedre.</p>${goalForm({})}</div>`;
  const P = goalPlan(g),
    [name, lv] = GOAL_EXAMS[g.exam];
  return `<div class="card stack" id="goalCard"><div class="row" style="justify-content:space-between"><h3>Cél: ${esc(name)}</h3><span class="pill ${P.days <= 14 ? "bad" : "now"} tnum">${P.days > 0 ? P.days + " nap" : P.days === 0 ? "ma" : "lejárt"}</span></div>
    <p class="small muted">${new Date(g.date + "T12:00:00").toLocaleDateString("hu-HU", { year: "numeric", month: "long", day: "numeric" })} · cél: ${esc(g.target || lv)}</p>
    <div class="stack" style="gap:.35rem">${P.gaps.map(s => `<div class="row small" style="justify-content:space-between"><span>${s.l}</span><span class="pill ${s.e && s.gap <= 0 ? "ok" : ""}">${s.e ? "kb. " + s.e.lv + (s.gap <= 0 ? " ✓" : "") : "nincs adat"}</span></div>`).join("")}</div>
    ${(() => {
      const G = goalProgress(g);
      return `<div><div class="row small" style="justify-content:space-between"><b>Út a célig</b><span class="tnum">kb. ${G.pct}%</span></div><div class="meter"><i style="width:${G.pct}%"></i></div><div class="stack" style="gap:.2rem;margin-top:.3rem">${G.parts.map(([l, v, d]) => `<div class="row small muted" style="justify-content:space-between"><span>${l}</span><span class="tnum">${d || Math.round(v * 100) + "%"}</span></div>`).join("")}</div></div>`;
    })()}
    <div><b>Ezen a héten</b><ul class="stack" style="gap:.45rem;padding-left:0;list-style:none;margin-top:.4rem">${P.items.map(([t, k, d]) => `<li class="row" style="justify-content:space-between;flex-wrap:nowrap;gap:.5rem"><span class="small">${esc(t)}${d ? ` <span class="pill ok">${esc(d)}</span>` : ""}</span><button class="btn ghost" data-gd="${k}" style="padding:.35rem .7rem;font-size:.85rem;flex:none">Indítás</button></li>`).join("")}</ul></div>
    <p class="small muted">A készségszintek gyakorlási becslések; a terv ezekből választja ki, mire érdemes most több időt szánni.</p>
    <details><summary class="small" style="cursor:pointer">Cél módosítása</summary>${goalForm(g)}</details></div>`;
}
function goalForm(g) {
  return `<div class="stack" style="gap:.5rem;margin-top:.5rem"><label class="stack" style="gap:.25rem"><span class="small">Cél</span><select id="gExam">${Object.entries(
    GOAL_EXAMS
  )
    .map(([k, [n]]) => `<option value="${k}" ${g.exam === k ? "selected" : ""}>${n}</option>`)
    .join("")}</select></label>
    <label class="stack" style="gap:.25rem"><span class="small">Céldátum (a vizsga napja vagy amikorra el akarod érni)</span><input type="date" id="gDate" value="${esc(g.date || "")}"></label>
    <label class="stack" style="gap:.25rem"><span class="small">Célszint vagy -sáv (nem kötelező)</span><input id="gTarget" value="${esc(g.target || "")}" placeholder="pl. B2, C1 vagy 6.5"></label>
    <label class="stack" style="gap:.25rem"><span class="small">Napi idő</span><select id="gMins">${[10, 20, 40].map(m => `<option value="${m}" ${goalMins(g) === m ? "selected" : ""}>kb. ${m} perc</option>`).join("")}</select></label>
    <div class="row"><button class="btn" id="gSave">Mentés</button>${g.date ? `<button class="btn ghost" id="gDel">Cél törlése</button>` : ""}</div></div>`;
}
function bindGoal(rerender) {
  if ($("#gSave"))
    $("#gSave").onclick = () => {
      const date = $("#gDate").value;
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        toast("Add meg a céldátumot.");
        return;
      }
      const exam = GOAL_EXAMS[$("#gExam").value] ? $("#gExam").value : "c1a";
      S.goal = {
        exam,
        date,
        target: $("#gTarget").value.trim().slice(0, 10),
        mins: +$("#gMins").value || 20,
        at: Date.now()
      };
      save();
      toast("Cél mentve. A napi terv a kezdőlapon vár.");
      rerender();
    };
  if ($("#gDel"))
    $("#gDel").onclick = () => {
      S.goal = null;
      save();
      rerender();
    };
  view.querySelectorAll("[data-gt]").forEach(
    b =>
      (b.onclick = () => {
        const g = goalOf(),
          task = g && goalToday(g)[+b.dataset.gt];
        if (task) goalRun(task.act);
      })
  );
  view.querySelectorAll("[data-gd]").forEach(
    b =>
      (b.onclick = () => {
        dailyActive = false;
        route = "gyakorlas";
        render();
        startDrill(b.dataset.gd);
      })
  );
}
