/* ============ SERIAL STORIES (B1, B2, C1) ============ */
/* Six-chapter stories with recorded narration and voices. A chapter opens once the previous one is finished;
   every line can be played on its own, words are tappable and two questions close each chapter. */
let SER = null;
const serKey = (id, l = lang()) => l + ":" + id;
function serOf(id, l = lang()) {
  const progress = S.ser || (S.ser = {}),
    current = progress[serKey(id, l)];
  if (current) return current;
  /* Legacy s1 belongs to three languages, so it cannot safely unlock any of them.
     Keep the original data; s2 and s3 are uniquely English and remain readable. */
  return l === "en" && /^s[23]$/.test(id) ? progress[id] || {} : {};
}
function renderSerials() {
  stopViews();
  withExtra("serials", renderSerialsNow);
}
function renderSerialsNow() {
  subShell(
    ["Gyakorlás", () => go("gyakorlas")],
    "Folytatásos történetek",
    "Fejezetről fejezetre",
    `<p class="muted">Hosszabb, hangos történetek fejezetekre bontva. Minden fejezet végén két kérdés vár, és csak utána nyílik a következő. Koppints bármelyik szóra a jelentéséért.</p>
    <div class="lgrid">${XT.ser
      .map(s => {
        const d = Object.keys(serOf(s.id)).length,
          badge = `<span class="badge"><span class="pill ${d === s.chapters.length ? "ok" : ""}">${d === s.chapters.length ? "✓ Kész" : d ? d + "/" + s.chapters.length : s.level}</span></span>`;
        return `<button class="lcard serial-card" data-ser="${esc(s.id)}">${storyVisual(s, { serial: true, card: true, badge })}<div class="body"><b ${LA()}>${esc(s.title)}</b><span class="small muted">${esc(s.hu)} · ${esc(s.level)} · ${s.chapters.length} fejezet</span><span class="small muted">${esc(s.desc)}</span></div></button>`;
      })
      .join("")}</div>`
  );
  view.querySelectorAll("[data-ser]").forEach(b => (b.onclick = () => openSerial(b.dataset.ser)));
  bindStoryArt();
}
function openSerial(id) {
  const s = XT.ser.find(x => x.id === id);
  if (!s) return;
  stopViews();
  prefetch(`ser-${lang()}-${id}`);
  const d = serOf(id);
  const illustrated = !!((STORY_ART[lang()] || {}).serial || {})[s.id];
  subShell(
    ["Történetek", renderSerials],
    `Folytatásos történet · ${s.level}`,
    esc(s.title),
    `<div class="serial-intro">${storyVisual(s, { serial: true })}<div class="stack"><p class="muted">${esc(s.desc)}</p>${illustrated ? `<p class="small muted">Ugyanazokkal a szereplőkkel, hat jeleneten át. A következő fejezet az előző kérdései után nyílik meg.</p>` : ""}</div></div>
    <div class="stack serial-chapters" style="gap:.75rem">${s.chapters
      .map((ch, k) => {
        const open = k === 0 || d[k - 1],
          r = d[k];
        return `<button class="btn ${r ? "soft" : open ? "" : "ghost"} block serial-chapter${illustrated ? " has-scene" : ""}" data-ch="${k}" ${open ? "" : "disabled"} style="justify-content:space-between;text-align:left">${illustrated ? storyVisual(s, { serial: true, chapter: k, card: true, caption: false }) : ""}<span class="serial-chapter-title"><b>${k + 1}. ${esc(ch.title)}</b><span class="small muted">${esc(ch.hu)}</span></span><span class="serial-chapter-status">${r ? `✓ ${esc(r.ok)}/${esc(r.n)}` : open ? "→" : "🔒"}</span></button>`;
      })
      .join("")}</div>`
  );
  view.querySelectorAll("[data-ch]").forEach(
    b =>
      (b.onclick = () => {
        SER = { s, l: lang(), k: +b.dataset.ch, i: -1, playing: false, showHu: false, ans: {}, stage: "read" };
        drawChapter();
      })
  );
  bindStoryArt();
}
function drawChapter() {
  const { s, k } = SER,
    ch = s.chapters[k],
    cast = s.cast,
    last = k === s.chapters.length - 1;
  const nm = x => (x === "N" ? "" : `<b class="small" style="color:var(--cobalt)">${esc(cast[x].name)}:</b> `);
  const qs = ch.questions,
    all = qs.every((_, j) => SER.ans[j] !== undefined),
    ok = qs.filter((q, j) => SER.ans[j] === q.a).length;
  if (!SER.ord) SER.ord = qs.map(q => shuffle(q.o.map((_, j) => j)));
  subShell(
    ["Fejezetek", () => openSerial(s.id)],
    `${esc(s.title)} · ${k + 1}/${s.chapters.length}. fejezet`,
    esc(ch.title),
    `<div class="serial-chapter-scene">${storyVisual(s, { serial: true, chapter: k })}</div><div class="row"><button class="btn lemon" id="chPlay">${SER.playing ? "■ Megállítás" : "▶ Felolvasás"}</button><button class="btn ghost" id="chHu" aria-pressed="${SER.showHu}">${SER.showHu ? "Fordítás elrejtése" : "Magyar fordítás"}</button></div>
    <div class="card stack" id="chLines" style="gap:.7rem">${ch.lines.map((l, j) => `<div data-k="${j}" style="border-radius:8px;padding:.15rem .3rem"><div class="row" style="flex-wrap:nowrap;align-items:flex-start">${spkBtn(l.it, "sm")}<div style="min-width:0"><div ${LA()} style="${l.s === "N" ? "" : "font-style:italic"}">${nm(l.s)}${wrapW(l.it)}</div>${SER.showHu ? `<div class="small muted">${esc(l.hu)}</div>` : ""}</div></div></div>`).join("")}</div>
    <h3>Kérdések</h3>${qs
      .map((q, j) => {
        const a = SER.ans[j];
        return `<div class="card stack" style="gap:.5rem"><b>${esc(q.q)}</b><div class="opts">${SER.ord[j].map(o => `<button class="opt ${a !== undefined ? (o === q.a ? "right" : o === a ? "wrong" : "") : ""}" data-sq="${j}" data-o="${o}" ${a !== undefined ? "disabled" : ""}>${esc(q.o[o])}</button>`).join("")}</div></div>`;
      })
      .join("")}
    ${all ? `<div class="card stack"><h3>${ok}/${qs.length} helyes</h3><p class="small muted">${last ? "Ez volt az utolsó fejezet. Gratulálok, végigolvastad a történetet!" : "A következő fejezet megnyílt."}</p><div class="row">${last ? `<button class="btn" id="chList">Vissza a történetekhez</button>` : `<button class="btn" id="chNext">${k + 2}. fejezet →</button>`}</div></div>` : ""}`
  );
  bindWords(
    ch.lines.map(l => l.it),
    []
  );
  bindStoryArt();
  $("#chHu").onclick = () => {
    SER.showHu = !SER.showHu;
    const y = window.scrollY;
    drawChapter();
    window.scrollTo(0, y);
  };
  $("#chPlay").onclick = () => {
    if (SER.playing) {
      SER.playing = false;
      SER.run = (SER.run || 0) + 1;
      try {
        player.pause();
        speechSynthesis.cancel();
      } catch (e) {}
      if (sayDone) sayDone();
      drawChapter();
    } else serPlay();
  };
  view.querySelectorAll("[data-sq]").forEach(
    b =>
      (b.onclick = () => {
        const j = +b.dataset.sq,
          o = +b.dataset.o,
          q = qs[j];
        SER.ans[j] = o;
        const good = o === q.a;
        if (good) {
          fx("ok");
          addXP(3);
        } else {
          fx("bad");
          logMiss("serial", q.q, q.o[o], q.o[q.a]);
        }
        if (qs.every((_, x) => SER.ans[x] !== undefined)) {
          const n = qs.filter((q, x) => SER.ans[x] === q.a).length;
          S.ser = S.ser || {};
          S.ser[serKey(s.id, SER.l)] = Object.assign({}, serOf(s.id, SER.l), {
            [k]: { ok: n, n: qs.length, d: today() }
          });
          skillLog("listen", s.level, (n / qs.length) * 100, "serial");
          incEv("stories");
          addXP(10);
          if (last) confetti();
        }
        save();
        const y = window.scrollY;
        drawChapter();
        window.scrollTo(0, y);
      })
  );
  if ($("#chNext"))
    $("#chNext").onclick = () => {
      SER = { s, l: SER.l, k: k + 1, i: -1, playing: false, showHu: SER.showHu, ans: {} };
      drawChapter();
      window.scrollTo(0, 0);
    };
  if ($("#chList")) $("#chList").onclick = renderSerials;
}
async function serPlay() {
  /* Each start gets its own number, so a loop that was stopped can never resume next to a newer one. */
  const cur = SER,
    run = (cur.run = (cur.run || 0) + 1);
  cur.playing = true;
  const b = $("#chPlay");
  if (b) b.textContent = "■ Megállítás";
  const lines = cur.s.chapters[cur.k].lines;
  for (let j = Math.max(0, cur.i); j < lines.length; j++) {
    if (SER !== cur || !cur.playing || cur.run !== run) return;
    cur.i = j;
    serHl();
    await say(lines[j].it);
    await new Promise(r => setTimeout(r, 200));
  }
  if (SER === cur && cur.run === run) {
    cur.playing = false;
    cur.i = -1;
    serHl();
    const b2 = $("#chPlay");
    if (b2) b2.textContent = "▶ Felolvasás";
  }
}
function serHl() {
  view.querySelectorAll("#chLines [data-k]").forEach(el => {
    const on = +el.dataset.k === SER.i;
    el.style.outline = on ? "3px solid var(--lemon)" : "";
    if (on) el.scrollIntoView({ block: "nearest", behavior: "smooth" });
  });
}
