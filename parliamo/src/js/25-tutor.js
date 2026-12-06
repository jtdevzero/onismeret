/* ============ TUTOR ============ */
let T = { tab: "chat", sc: null, msgs: [], level: null, busy: false, wPrompt: null, wRes: null, wText: "" };
function defLevel() {
  const n = nextLesson();
  return n === null ? LG().levels[LG().levels.length - 1] : LESSONS[n].level;
}
function resetTutorRequest(kind) {
  const key = kind === "write" ? "writeRequest" : "chatRequest",
    job = T[key];
  if (job) job.cancel("stale");
  T[key] = null;
  if (kind === "write") {
    T.wBusy = false;
    T.writeToken = (T.writeToken || 0) + 1;
  } else {
    T.busy = false;
    T.chatToken = (T.chatToken || 0) + 1;
    T.summaryToken = (T.summaryToken || 0) + 1;
    T.hands = false;
    T.listening = false;
    T.listenToken = (T.listenToken || 0) + 1;
    if (T.summaryRequest) T.summaryRequest.cancel("stale");
    T.summaryRequest = null;
    T.summaryBusy = false;
    if (T.pendingChatMessage) {
      const i = T.msgs.indexOf(T.pendingChatMessage);
      if (i >= 0) T.msgs.splice(i, 1);
      T.pendingChatMessage = null;
    }
  }
}
function renderTutor() {
  if (T.listening && T.listeningNav !== NAVN) {
    T.listening = false;
    T.listenToken = (T.listenToken || 0) + 1;
  }
  if (T.chatRequest && !T.chatRequest.owns()) resetTutorRequest("chat");
  if (T.writeRequest && !T.writeRequest.owns()) resetTutorRequest("write");
  if (!T.level) T.level = defLevel();
  if (T.wPrompt === null) T.wPrompt = today() % WRITING.length;
  view.innerHTML = `<div class="stack"><div><span class="label">Beszélgetés és írás</span><h1>AI tanár</h1><div style="margin-block:.5rem">${aiAccessBadge()}</div><p class="muted">Gyakorold az élő nyelvet: szerepjáték valós helyzetekben, minden üzenetedre javítással, és fogalmazás részletes visszajelzéssel.</p></div>
  <div id="aiConnectionHint">${!aiConfigured() ? aiSetupNotice() : ""}</div>
  <div class="row" style="justify-content:space-between"><span class="seg" id="ttab"><button data-v="chat" aria-pressed="${T.tab === "chat"}">Beszélgetés</button><button data-v="write" aria-pressed="${T.tab === "write"}">Írás</button></span>
  <span class="seg" id="lvl">${LG()
    .levels.map(l => `<button data-v="${l}" aria-pressed="${T.level === l}">${l}</button>`)
    .join("")}</span></div>
  <div id="tbody" class="stack"></div></div>`;
  $("#ttab")
    .querySelectorAll("button")
    .forEach(
      b =>
        (b.onclick = () => {
          resetTutorRequest("chat");
          resetTutorRequest("write");
          T.tab = b.dataset.v;
          renderTutor();
        })
    );
  $("#lvl")
    .querySelectorAll("button")
    .forEach(
      b =>
        (b.onclick = () => {
          resetTutorRequest("chat");
          resetTutorRequest("write");
          T.level = b.dataset.v;
          renderTutor();
        })
    );
  bindAISetup(view, () => renderTutor());
  if (!IS_WEB)
    getSample().then(sample => {
      if (!sample && $("#aiConnectionHint")) $("#aiConnectionHint").innerHTML = aiSetupNotice();
    });
  T.tab === "chat" ? (T.sc ? drawChat() : drawScenarios()) : drawWriting();
}
function drawScenarios() {
  $("#tbody").innerHTML =
    `<div class="lgrid">${SCEN.map(s => `<button class="lcard scard" data-s="${s.id}">${pic(s.img)}<div class="body"><b>${esc(s.t)}</b><span class="small muted">${esc(s.d)}</span></div></button>`).join("")}</div>${offlineDialogsHtml()}`;
  bindOfflineDialogs();
  $("#tbody")
    .querySelectorAll("[data-s]")
    .forEach(
      b =>
        (b.onclick = () => {
          resetTutorRequest("chat");
          T.chatError = null;
          T.chatDraft = "";
          T.sc = SCEN.find(s => s.id === b.dataset.s);
          T.sum = null;
          if (T.sc.open) {
            T.msgs = [{ r: "ai", it: T.sc.open[0], hu: T.sc.open[1], sugg: [] }];
            drawChat();
            setTimeout(() => say(T.sc.open[0]), 200);
          } else {
            T.msgs = [];
            sendChat(null);
          }
        })
    );
}
function drawChat() {
  if (!$("#tbody") || !T.sc) return;
  if (T.summaryRequest && !T.summaryRequest.owns()) {
    T.summaryRequest.cancel("stale");
    T.summaryRequest = null;
    T.summaryBusy = false;
  }
  const s = T.sc;
  const av = `<div class="av pic"><img src="img/${s.av}.webp" alt="" onerror="this.remove()"></div>`;
  $("#tbody").innerHTML =
    `<div class="chat-head">${pic(s.img)}<div class="in"><div><h3>${esc(s.t)}</h3><p class="small">${esc(s.d)}</p></div><button class="btn ghost" id="endc">Másik helyzet</button></div></div>
  <div class="chat" id="chat">${T.msgs
    .map((m, i) =>
      m.r === "me"
        ? `<div class="msg me">${esc(m.it)}</div>${m.fix ? `<div class="msg ai" style="align-self:flex-end;background:transparent;border:0;padding:0"><div class="fix"><b>Javítás:</b> ${esc(m.fix)}</div></div>` : ""}`
        : `<div class="mrow">${av}<div class="msg ai"><div class="row" style="flex-wrap:nowrap;align-items:flex-start"><span style="flex:1;min-width:0" ${LA()}>${esc(m.it)}</span><button class="icon-btn" style="width:32px;height:32px" data-say="${esc(m.it)}" aria-label="Meghallgatás">${I.spk}</button></div><details><summary class="tr" style="cursor:pointer">Fordítás</summary><div class="tr">${esc(m.hu)}</div></details>${i === T.msgs.length - 1 && m.sugg && m.sugg.length ? `<div class="sugg">${m.sugg.map(x => `<button data-sg="${esc(x)}">${esc(x)}</button>`).join("")}</div>` : ""}</div></div>`
    )
    .join("")}
  </div>
  <div id="chatRequestStatus">${T.busy ? aiRequestBusy("A tanár válaszol…", "cCancel") : T.chatError ? `<div class="notice stack"><p>${esc(aiRequestMessage(T.chatError))}</p><div><button class="btn soft" id="cRetry">Újrapróbálás</button></div></div>` : ""}</div>
  <div class="composer"><input id="cin" value="${esc(T.chatDraft || "")}" placeholder="Válaszolj ${LG().adv}…" autocomplete="off" aria-label="Üzenet ${LG().adv}" ${T.busy || T.summaryBusy ? "disabled" : ""}>${canSpeak() ? `<button class="icon-btn" id="cmic" aria-label="Kimondom" ${T.busy || T.summaryBusy ? "disabled" : ""}>${I.mic}</button>` : ""}<button class="btn" id="csend" ${T.busy || T.summaryBusy ? "disabled" : ""}>Küldés</button></div>
  <div class="row" style="justify-content:space-between"><p class="small muted" style="flex:1;min-width:200px">${T.hands ? `<b id="hState" role="status">${T.listening ? "Hallgatlak…" : "Kéz nélküli mód: a tanár válasza után magától figyelek."}</b>` : `Tipp: ha nem tudsz egy szót, írd magyarul zárójelben, és a tanár megmondja ${LG().adv}.`}</p>
  <span class="row" style="gap:.4rem">${canSpeak() ? `<button class="btn ghost" id="cHands" aria-pressed="${!!T.hands}">${T.hands ? "Kéz nélkül: be" : "Kéz nélküli mód"}</button>` : ""}${T.msgs.filter(m => m.r === "me").length >= 2 ? `<button class="btn soft" id="cSum" ${T.busy || T.summaryBusy ? "disabled" : ""}>Értékelés</button>` : ""}</span></div>
  <div id="csum">${T.summaryBusy ? aiRequestBusy("A tanár átnézi a beszélgetést…", "cSumCancel") : T.sumError ? `<div class="notice stack"><p>${esc(aiRequestMessage(T.sumError))}</p><div><button class="btn soft" id="cSumRetry">Újrapróbálás</button></div></div>` : T.sum ? sumHtml(T.sum) : ""}</div>`;
  $("#endc").onclick = () => {
    resetTutorRequest("chat");
    T.chatError = null;
    T.chatDraft = "";
    T.sc = null;
    T.msgs = [];
    T.sum = null;
    T.hands = false;
    drawScenarios();
  };
  $("#tbody")
    .querySelectorAll("[data-sg]")
    .forEach(
      b =>
        (b.onclick = () => {
          $("#cin").value = b.dataset.sg;
          T.chatDraft = b.dataset.sg;
          $("#cin").focus();
        })
    );
  const send = () => {
    const v = $("#cin").value.trim();
    if (v && !T.busy) sendChat(v);
  };
  $("#cin").oninput = () => {
    T.chatDraft = $("#cin").value;
  };
  if ($("#cCancel"))
    $("#cCancel").onclick = () => {
      if (T.chatRequest) T.chatRequest.cancel();
    };
  if ($("#cRetry")) $("#cRetry").onclick = () => sendChat(T.chatRetry);
  $("#csend").onclick = send;
  $("#cin").onkeydown = e => {
    if (e.key === "Enter") {
      e.preventDefault();
      send();
    }
  };
  if ($("#cmic")) $("#cmic").onclick = () => handsListen(true);
  if ($("#cHands"))
    $("#cHands").onclick = () => {
      T.hands = !T.hands;
      if (T.hands && !T.busy) handsListen(true);
      else {
        T.listening = false;
        T.listenToken = (T.listenToken || 0) + 1;
        stopListening();
        drawChat();
      }
    };
  if ($("#cSum")) $("#cSum").onclick = chatSummary;
  if ($("#cSumCancel"))
    $("#cSumCancel").onclick = () => {
      if (T.summaryRequest) T.summaryRequest.cancel();
    };
  if ($("#cSumRetry")) $("#cSumRetry").onclick = chatSummary;
  if (!T.busy) $("#cin").focus({ preventScroll: true });
  const last = $("#chat").lastElementChild;
  if (last) last.scrollIntoView({ block: "nearest" });
}
const LVL = {
  A1: "A1: nagyon rövid, egyszerű mondatok, csak jelen idő, gyakori szavak",
  A2: "A2: egyszerű mondatok, jelen és múlt idő, mindennapi szókincs",
  B1: "B1: természetes, de világos beszéd, többféle igeidő",
  B2: "B2: természetes, üzleti helyzetekben is magabiztos nyelvhasználat",
  C1: "C1: árnyalt, idiomatikus, profi üzleti nyelv",
  C2: "C2: anyanyelvi szintű, választékos, árnyalatokra és stílusra érzékeny nyelvhasználat"
};
async function sendChat(text) {
  const session = T,
    scenario = session.sc;
  if (!scenario || session.busy || session.summaryBusy) return;
  const token = (session.chatToken = (session.chatToken || 0) + 1);
  const job = createAIRequest(
    () => T === session && session.sc === scenario && session.chatToken === token && session.tab === "chat"
  );
  session.chatRequest = job;
  session.busy = true;
  session.chatError = null;
  session.chatRetry = text;
  const start = text === null,
    me = start ? null : { r: "me", it: text };
  session.pendingChatMessage = me;
  if (me) session.msgs.push(me);
  session.chatDraft = text || "";
  drawChat();
  const hist = start
    ? "(még nincs, a jelenet most kezdődik)"
    : fitLines(
        session.msgs.map(m => (m.r === "me" ? "Tanuló: " : "Te: ") + m.it),
        24000
      ).join("\n");
  const A = LG().adj,
    AV = LG().adv;
  const prompt = `Egy ${A} nyelvtanuló alkalmazásban szerepjátékot játszol egy magyar anyanyelvű tanulóval.
A szereped: ${scenario.role}. Maradj a szerepben, légy kedves és természetes.
A tanuló szintje: ${LVL[session.level]}. Ehhez igazítsd a nyelvezetedet.

Az eddigi beszélgetés:
${hist}

${start ? `Feladat: a jelenet most kezdődik. Szólalj meg először a szereped szerint ${AV}, egy-két rövid mondatban, és tegyél fel egy kérdést. A correction legyen null.` : `Feladat: válaszolj a tanuló utolsó üzenetére ${AV}, legfeljebb 2-3 mondatban, és vidd tovább a beszélgetést egy kérdéssel. Ha a tanuló magyar szót írt zárójelben, használd a megfelelő ${A} szót a válaszodban. Vizsgáld meg a tanuló utolsó üzenetét: ha nyelvtani, helyesírási, szóhasználati vagy udvariassági hiba van benne (például rossz megszólítási forma), add meg a javított ${A} mondatot és egy rövid magyar magyarázatot. Apró ékezethiányt ne javíts külön, ha a jelentés egyértelmű.`}

Csak egy JSON objektumot adj vissza, pontosan ezekkel a kulcsokkal:
{"reply":"a válaszod ${AV}","reply_hu":"a válaszod magyar fordítása","correction":"javított mondat – magyar magyarázat, vagy null, ha nem volt hiba","suggestions":["két rövid, a szintnek megfelelő ${A} mondat, amit a tanuló válaszolhat"]}`;
  try {
    const r = await job.json(prompt, { modelTier: "quick", cache: false });
    if (!job.current()) return;
    if (!r || typeof r.reply !== "string" || !r.reply.trim()) throw { code: "invalid_json" };
    if (me && r.correction) {
      me.fix = String(r.correction);
      logMiss("chat", me.it, me.it, me.fix);
    }
    session.msgs.push({
      r: "ai",
      it: r.reply,
      hu: String(r.reply_hu || ""),
      sugg: Array.isArray(r.suggestions) ? r.suggestions.slice(0, 3).map(String) : []
    });
    session.busy = false;
    session.pendingChatMessage = null;
    session.chatDraft = "";
    session.chatRequest = null;
    incEv("chat");
    addXP(2);
    if ($("#chat")) {
      drawChat();
      say(r.reply).then(() => {
        if (job.owns()) handsNext();
      });
    }
  } catch (error) {
    if (!job.owns()) return;
    if (me) {
      const i = session.msgs.indexOf(me);
      if (i >= 0) session.msgs.splice(i, 1);
    }
    session.busy = false;
    session.pendingChatMessage = null;
    session.chatRequest = null;
    session.chatError = error;
    session.chatDraft = text || "";
    if ($("#chat")) drawChat();
    if (error && error.code === "no_ai") {
      const hint = $("#aiConnectionHint");
      if (hint) {
        hint.innerHTML = aiSetupNotice();
        bindAISetup(hint, () => renderTutor());
      }
    }
  }
}
function drawWriting() {
  const p = WRITING[T.wPrompt];
  $("#tbody").innerHTML =
    `<div class="card stack"><div class="row" style="justify-content:space-between;align-items:flex-start"><div style="min-width:0;flex:1"><span class="label">Mai feladat</span><h3>${esc(p)}</h3></div><button class="btn ghost" id="wnext">Másik téma</button></div>
  <textarea id="wtext" placeholder="${LG().write}" aria-label="Fogalmazás ${LG().adv}" ${T.wBusy ? "readonly" : ""}>${esc(T.wText)}</textarea>
  <div class="row" style="justify-content:space-between"><span class="small muted tnum" id="wc">0 szó</span><button class="btn" id="wsend" ${T.wBusy ? "disabled" : ""}>Javítást kérek</button></div></div>
  <div id="wres">${T.wBusy ? aiRequestBusy("A tanár javítja a szövegedet…", "wCancel") : ""}</div>`;
  const ta = $("#wtext"),
    wc = () => {
      const n = ta.value.trim() ? ta.value.trim().split(/\s+/).length : 0;
      $("#wc").textContent = n + " szó";
    };
  ta.oninput = () => {
    T.wText = ta.value;
    wc();
  };
  wc();
  $("#wnext").onclick = () => {
    resetTutorRequest("write");
    T.wError = null;
    T.wPrompt = (T.wPrompt + 1) % WRITING.length;
    T.wRes = null;
    drawWriting();
  };
  $("#wsend").onclick = sendWriting;
  if ($("#wCancel"))
    $("#wCancel").onclick = () => {
      if (T.writeRequest) T.writeRequest.cancel();
    };
  if (!T.wBusy && T.wError) {
    $("#wres").innerHTML =
      `<div class="notice stack"><p>${esc(aiRequestMessage(T.wError))}</p><div><button class="btn soft" id="wRetry">Újrapróbálás</button></div></div>`;
    $("#wRetry").onclick = sendWriting;
  } else if (!T.wBusy && T.wRes) drawWRes();
}
async function sendWriting() {
  const session = T;
  if (session.wBusy || session.tab !== "write") return;
  const text = $("#wtext").value.trim();
  if (text.split(/\s+/).length < 3) {
    toast("Írj legalább egy-két mondatot.");
    return;
  }
  const topic = session.wPrompt,
    token = (session.writeToken = (session.writeToken || 0) + 1);
  const job = createAIRequest(
    () => T === session && session.tab === "write" && session.wPrompt === topic && session.writeToken === token
  );
  session.writeRequest = job;
  session.wBusy = true;
  session.wError = null;
  session.wText = text;
  drawWriting();
  const prompt = `${LG().teacher[0].toUpperCase() + LG().teacher.slice(1)}ként javítsd egy magyar anyanyelvű tanuló fogalmazását. A tanuló célszintje: ${session.level}.
A feladat ez volt: "${WRITING[topic]}"
A tanuló szövege:
"""${text}"""

Csak egy JSON objektumot adj vissza, pontosan ezekkel a kulcsokkal:
{"score":1-től 10-ig egész szám a célszinthez mérve,"level":"a szöveg becsült szintje (A1, A2, B1, B2, C1 vagy C2)","praise":"egy konkrét dicséret magyarul","corrected":"a teljes szöveg javítva, a tanuló stílusát megtartva","errors":[{"wrong":"a hibás rész","right":"a javított rész","why":"rövid magyar magyarázat"}],"natural":"a szöveg természetesebb, anyanyelvi változata a célszinten","tip":"egy konkrét tipp magyarul, mire figyeljen legközelebb"}
Legfeljebb 8 hibát sorolj fel, a legfontosabbakkal kezdve. Ha nincs hiba, az errors legyen üres lista.`;
  try {
    const r = await job.json(prompt, { modelTier: "default" });
    if (!job.current()) return;
    if (!r || typeof r.corrected !== "string") throw { code: "invalid_json" };
    session.wRes = r;
    session.wBusy = false;
    session.writeRequest = null;
    addXP(5);
    if ($("#wres")) drawWriting();
  } catch (error) {
    if (!job.owns()) return;
    session.wBusy = false;
    session.writeRequest = null;
    session.wError = error;
    if ($("#wres")) {
      drawWriting();
      if (error && error.code === "no_ai") {
        $("#wres").innerHTML = aiSetupNotice();
        bindAISetup($("#wres"), () => renderTutor());
      }
    }
  }
}
function drawWRes() {
  const r = T.wRes || {};
  const errs = Array.isArray(r.errors) ? r.errors : [];
  $("#wres").innerHTML = `<div class="stack">
  <div class="card"><div class="stats" style="grid-template-columns:repeat(2,minmax(0,1fr))"><div class="stat"><span class="label">Pontszám</span><b class="tnum">${esc(r.score)} / 10</b></div><div class="stat"><span class="label">Tájékoztató AI-becslés</span><b>${esc(r.level)}</b></div></div>${r.praise ? `<p style="margin-top:.8rem">${esc(r.praise)}</p>` : ""}</div>
  ${errs.length ? `<div class="card stack"><h3>Hibák (${errs.length})</h3><div class="err-list">${errs.map(e => `<div><s>${esc(e.wrong)}</s> → <ins>${esc(e.right)}</ins><div class="small muted">${esc(e.why)}</div></div>`).join("")}</div></div>` : `<div class="card"><h3>Az AI nem jelzett hibát.</h3></div>`}
  <div class="card stack"><div class="row" style="justify-content:space-between"><h3>Javított szöveg</h3>${spkBtn(r.corrected || "")}</div><p class="prewrap">${esc(r.corrected)}</p></div>
  <div class="card stack"><div class="row" style="justify-content:space-between"><h3>Így mondaná ${LG().native}</h3>${spkBtn(r.natural || "")}</div><p class="prewrap">${esc(r.natural)}</p></div>
  ${r.tip ? `<div class="notice"><b>Tipp:</b> ${esc(r.tip)}</div>` : ""}</div>`;
}
