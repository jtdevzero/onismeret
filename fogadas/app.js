/* Hidegfej — felület. Minden adat ezen az eszközön, localStorage-ban marad. */
'use strict';
const KEY = 'hidegfej.v1';
const main = document.getElementById('app');
const statusEl = document.getElementById('status');

let state = load();
let view = '';
let prefill = null; // Kalkulátorból átvett értékek az Új tipp űrlaphoz
let aiText = '';
let filter = 'fuggo';

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return HF.cleanState(raw);
  } catch (e) { /* sérült vagy elérhetetlen tároló: üres állapot */ }
  return { v: 1, settings: HF.cleanSettings({}), bets: [], deleted: [] };
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); SYNC.changed(); return true; }
  catch (e) { say('A mentés nem sikerült: a böngésző nem engedi a helyi tárolást.'); return false; }
}

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const $ = (sel, el = main) => el.querySelector(sel);
const val = (name, el = main) => { const f = el.querySelector(`[name="${name}"]`); return f ? f.value : ''; };
const S = () => state.settings;
const br = () => HF.bankroll(state.bets, S());
const { ft, pct, dec } = HF;
let sayTimer = 0;
function say(msg) {
  statusEl.textContent = msg;
  statusEl.classList.remove('show');
  void statusEl.offsetWidth;
  statusEl.classList.add('show');
  clearTimeout(sayTimer);
  sayTimer = setTimeout(() => { statusEl.textContent = ''; }, 6000);
}

/* ---------- közös elemek ---------- */
const field = (label, name, attrs = '', hint = '') =>
  `<label>${label}<input name="${name}" ${attrs}>${hint ? `<small class="muted">${hint}</small>` : ''}</label>`;
const oddsAttrs = (v = '') => `type="text" inputmode="decimal" autocomplete="off" placeholder="pl. 1,85" value="${esc(v)}"`;
const pctAttrs = (v = '') => `type="text" inputmode="decimal" autocomplete="off" placeholder="pl. 55" value="${esc(v)}"`;
const options = (obj, sel) => Object.entries(obj).map(([k, v]) => `<option value="${esc(k)}"${k === sel ? ' selected' : ''}>${esc(v)}</option>`).join('');
const listOptions = (arr, sel) => arr.map((v) => `<option${v === sel ? ' selected' : ''}>${esc(v)}</option>`).join('');
/** Döntéskártya: nagy, egyértelmű ítélet egy mondattal, alatta az indokok. */
function decisionCard(d, stakeText) {
  const cls = d.verdict === 'FOGADÁS' ? 'go' : d.verdict === 'KIHAGYÁS' ? 'skip' : 'none';
  const line = d.verdict === 'FOGADÁS' ? `Van érték. Tét: ${stakeText}.` : d.verdict === 'KIHAGYÁS' ? (Number.isFinite(d.minOdds) ? `Nincs érték. Csak ${dec(d.minOdds)} vagy jobb oddsnál.` : 'Nincs érték.') : '';
  const pop = d.verdict !== lastVerdict ? ' pop' : '';
  lastVerdict = d.verdict;
  return `<div class="dcard d-${cls}${pop}" role="status"><div class="dcard-v">${esc(d.verdict)}</div><p class="dcard-line">${esc(line)}</p><ul>${d.reasons.map((r) => `<li>${esc(r)}</li>`).join('')}</ul></div>`;
}
const verdictBadge = (v) => `<span class="verdict v-${v === 'FOGADÁS' ? 'go' : v === 'KIHAGYÁS' ? 'skip' : 'none'}">${esc(v)}</span>`;
const kv = (rows) => `<dl class="kv">${rows.map(([k, v, cls]) => `<div${cls ? ` class="${cls}"` : ''}><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
const pctNum = (p) => (Number.isFinite(p) ? dec(p * 100, 1).replace(',0', '') : '');

function overdueBanner() {
  const n = HF.overdue(state.bets).length;
  return n ? `<a class="alert warn banner" href="#naplo" data-act="filter-go" data-v="fuggo">${n} függő fogadás meccse már lement. Írd be az eredményt és a záró oddsot.</a>` : '';
}

/* ---------- nézetek ---------- */
const VIEWS = {
  start: viewStart,
  home: viewHome,
  het: viewWeek,
  kalk: viewKalk,
  tipp: viewTipp,
  naplo: viewNaplo,
  stat: viewStat,
  ai: viewAi,
  beall: viewBeall,
};

function route() {
  const h = location.hash.slice(1);
  if (!(S().startBankroll > 0) && h !== 'beall') return 'start';
  return VIEWS[h] && h !== 'start' ? h : 'home';
}

let lastView = '';
let lastVerdict = '';
function render() {
  view = route();
  const changed = view !== lastView;
  lastView = view;
  document.body.dataset.view = view;
  main.innerHTML = VIEWS[view]();
  document.querySelectorAll('.tabs a').forEach((a) => {
    if (a.getAttribute('href') === '#' + view) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
  document.querySelector('.tabs').hidden = view === 'start';
  document.getElementById('fab').hidden = view === 'start' || view === 'tipp';
  applyTheme();
  const b = br();
  document.getElementById('bank').textContent = S().startBankroll > 0 ? ft(b.current) : '';
  update();
  FX.after(changed);
}

function update() {
  if (view === 'kalk') updateKalk();
  if (view === 'tipp') updateTipp();
}

function applyTheme() {
  const t = S().theme;
  if (t === 'light' || t === 'dark') document.documentElement.dataset.theme = t;
  else delete document.documentElement.dataset.theme;
  const dark = t === 'dark' || (t !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.querySelector('meta[name="theme-color"]').setAttribute('content', dark ? '#0f1417' : '#f4f7f8');
}

/* ---------- kezdőlap ---------- */
function viewHome() {
  const s = S(), b = br();
  const day = HF.dayBudget(state.bets, s, HF.today());
  const pend = state.bets.filter((x) => x.kind === 'bet' && x.result === 'fuggo').length;
  const watch = state.bets.filter((x) => x.kind === 'watch').length;
  const disc = HF.discipline(state.bets, s);
  const paused = s.pauseUntil > Date.now();
  const change = b.current - b.start;
  const recent = [...state.bets].sort(HF.byTime).reverse().slice(0, 5);
  const kindLabel = (x) => (x.kind === 'cash' ? (x.amount > 0 ? 'befizetés' : 'kifizetés') : x.kind === 'bet' ? (x.result === 'fuggo' ? 'függő' : HF.RESULTS[x.result].toLowerCase()) : x.kind === 'skip' ? 'kihagyva' : 'várólista');
  const discHtml = disc
    ? `<section class="panel disc"><div class="disc-head"><h2>Fegyelmi pontszám</h2>
      <div class="ring-wrap"><svg class="ring" viewBox="0 0 120 120" aria-hidden="true"><circle class="ring-bg" cx="60" cy="60" r="50" pathLength="1"/><circle class="ring-fg ${disc.score >= 80 ? 'pos' : disc.score >= 60 ? 'mid' : 'neg'}" cx="60" cy="60" r="50" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1" data-v="${(disc.score / 100).toFixed(3)}"/></svg><b class="disc-score" data-count="${disc.score}" data-fmt="int">${disc.score}</b></div></div>
      <p class="small muted">A szabályaid betartását méri, nem a nyereséget. A nyereség rövid távon szerencse; a fegyelem rajtad múlik.</p>
      ${disc.parts.map((p) => `<div class="bar"><span>${esc(p.label)} <span class="muted small">(${p.weight}%)</span></span><meter min="0" max="1" low="0.6" high="0.8" optimum="1" value="${p.value.toFixed(3)}">${Math.round(p.value * 100)}%</meter><b>${Math.round(p.value * 100)}%</b></div>`).join('')}</section>`
    : '<section class="panel"><h2>Fegyelmi pontszám</h2><p class="small muted">Néhány rögzített tipp vagy kihagyás után jelenik meg.</p></section>';
  return `${overdueBanner()}${paused ? `<p class="alert warn">Szünet eddig: ${esc(new Date(s.pauseUntil).toLocaleString('hu-HU'))}.</p>` : ''}
  <section class="hero-card">
    <span class="small muted">Bankroll</span>
    <b class="big" data-count="${Math.round(b.current)}" data-fmt="ft">${ft(b.current)}</b>
    <span class="small ${b.realised >= 0 ? 'pos' : 'neg'}">${b.realised >= 0 ? '+' : ''}${ft(b.realised)} a fogadásokból${b.cash ? ` · nettó befizetés ${ft(b.cash)}` : ''}</span>
  </section>
  <div class="tiles">
    <a class="tile link-tile" href="#tipp"><span class="small muted">Mai keretből még</span><b>${ft(day.left)}</b></a>
    <a class="tile link-tile" href="#naplo" data-act="filter-go" data-v="fuggo"><span class="small muted">Függő fogadás</span><b>${pend}</b></a>
    <a class="tile link-tile" href="#naplo" data-act="filter-go" data-v="figyelt"><span class="small muted">Várólista</span><b>${watch}</b></a>
    <a class="tile link-tile" href="#stat"><span class="small muted">Lezárt / ROI</span><b>${HF.stats(state.bets, s).all.n} / ${pct(HF.stats(state.bets, s).all.roi, 1)}</b></a>
  </div>
  <div class="actions quick">
    <a class="btn primary" href="#tipp">Új tipp</a>
    <a class="btn" href="#kalk">Kalkulátor</a>
    <a class="btn" href="#ai">Napi szűrés</a>
  </div>
  ${weekCard()}
  ${discHtml}
  <section class="panel"><h2>Legutóbbiak</h2>${recent.length ? `<ul class="recent">${recent.map((x) => `<li><span>${esc(x.kind === 'cash' ? ft(x.amount) : x.match || '(névtelen)')}<span class="small muted"> · ${esc(x.date)}${x.kind === 'cash' ? '' : ' · ' + dec(x.odds)}</span></span><span class="tag">${esc(kindLabel(x))}</span></li>`).join('')}</ul>` : '<p class="small muted">Még nincs rögzített tipp. A „+” gombbal bármelyik nézetből rögzíthetsz.</p>'}</section>`;
}

/* ---------- heti áttekintés ---------- */
function weekCard() {
  const w = HF.weekReview(state.bets, S());
  if (!w.placed && !w.skips) return '';
  const warn = w.overrides + w.chase + w.overDays.length;
  return `<a class="panel week-card link-tile" href="#het"><div class="week-head"><h2>Heti áttekintés</h2><span class="tag${warn ? ' warn' : ''}">${warn ? `${warn} figyelmeztetés` : 'szabályos hét'}</span></div>
    <p class="small muted">${esc(w.from)} – ${esc(w.to)} · ${w.placed} fogadás · ${w.skips} kihagyás · ${ft(w.profit)}</p>
    <p class="small">${esc(w.lessons[0])}</p></a>`;
}
function viewWeek() {
  const w = HF.weekReview(state.bets, S());
  const row = (b) => (b ? `${esc(b.match || '(névtelen)')} · ${dec(b.odds)} · ${ft(HF.profit(b))}` : '–');
  return `<section><a class="link" href="#home">‹ Főoldal</a><h1 class="h-page">Heti áttekintés</h1><p class="muted small">${esc(w.from)} – ${esc(w.to)}</p></section>
  <div class="tiles">
    <div class="tile"><span class="small muted">Fogadás / kihagyás</span><b>${w.placed} / ${w.skips}</b></div>
    <div class="tile ${w.profit >= 0 ? 'pos' : 'neg'}"><span class="small muted">Profit</span><b>${ft(w.profit)}</b></div>
    <div class="tile"><span class="small muted">ROI</span><b>${pct(w.roi, 1)}</b></div>
    <div class="tile ${w.clv >= 0 ? 'pos' : 'neg'}"><span class="small muted">Átlagos CLV</span><b>${w.clvN ? pct(w.clv, 1) : '–'}</b></div>
    <div class="tile ${w.overrides ? 'neg' : ''}"><span class="small muted">Felülbírálás</span><b>${w.overrides}</b></div>
    <div class="tile ${w.chase ? 'neg' : ''}"><span class="small muted">Veszteségkergetés-gyanú</span><b>${w.chase}</b></div>
    <div class="tile ${w.overDays.length ? 'neg' : ''}"><span class="small muted">Napi keret túllépve</span><b>${w.overDays.length} nap</b></div>
    <div class="tile"><span class="small muted">Lezárt / függő</span><b>${w.settled} / ${w.placed - w.settled}</b></div>
  </div>
  <section class="panel"><h2>Tanulságok</h2><ul class="lessons">${w.lessons.map((l) => `<li>${esc(l)}</li>`).join('')}</ul></section>
  <section class="panel"><h2>A hét legjobbja és legrosszabbja</h2>${kv([['Legjobb', row(w.best), w.best ? 'pos' : ''], ['Legrosszabb', row(w.worst), w.worst ? 'neg' : '']])}
    <p class="small muted">7 nap eredménye főleg szerencse. A tanulságok és a CLV többet mondanak, mint a profit.</p></section>
  <div class="actions"><button class="btn primary" type="button" data-act="ai-week">Heti áttekintés az AI-val</button><a class="btn" href="#stat">Teljes statisztika</a></div>`;
}

/* ---------- induló képernyő ---------- */
function viewStart() {
  return `<section class="hero">
  <p class="eyebrow">Fegyelmezett fogadási segéd</p>
  <h1>Hidegfej</h1>
  <p>Kiszámolja, van-e érték egy oddsban, mekkora tét fér bele, naplóz és visszamér. A legtöbb meccsre a helyes válasz az lesz, hogy kihagyás. Ez a célja.</p>
</section>
<form class="panel" data-form="start">
  <h2>Kezdés</h2>
  ${field('Kiinduló bankroll (Ft)', 'startBankroll', 'type="text" inputmode="numeric" required placeholder="pl. 100000"', 'Az a pénz, amit erre szánsz, és amelynek elvesztése nem okozna gondot.')}
  <label class="check"><input type="checkbox" name="adult" required> <span>Elmúltam 18 éves, és csak engedéllyel rendelkező irodánál fogadok.</span></label>
  <label class="check"><input type="checkbox" name="spare" required> <span>Nem kölcsönből és nem megélhetésre szánt pénzből fogadok.</span></label>
  <button class="btn primary" type="submit">Indulás</button>
  <p class="small muted">Minden adat csak ezen az eszközön tárolódik. Nincs fiók, nincs szerver, nincs analitika.</p>
</form>`;
}

/* ---------- kalkulátor ---------- */
function viewKalk() {
  const legs = [0, 1, 2].map(legRow).join('');
  return `${overdueBanner()}<section class="panel" data-calc="value">
  <h2>Érték és tét</h2>
  <div class="grid3">
    ${field('Odds', 'k-odds', oddsAttrs())}
    ${field('Saját becsült esély (%)', 'k-p', pctAttrs())}
    <label>Bizonytalanság<select name="k-u">${options(HF.UNCERTAINTY, 'kozepes')}</select></label>
  </div>
  <div id="k-out" aria-live="polite"></div>
</section>
<details class="panel" data-calc="model">
  <summary><h2>Esélybecslő modellek</h2></summary>
  <p class="small muted">Kiindulópont a saját becsléshez, nem végeredmény. A modell nem ismeri a friss híreket: hiányzók, motiváció és program miatt korrigálj. Az eredményt a gombbal átveheted a fenti kalkulátorba.</p>
  <div class="model">
    <h3>Foci – Poisson a várható gólokból</h3>
    <div class="grid3">
      ${field('Hazai várható gól (xG)', 'f-h', 'type="text" inputmode="decimal" placeholder="pl. 1,6"')}
      ${field('Vendég várható gól (xG)', 'f-a', 'type="text" inputmode="decimal" placeholder="pl. 1,1"')}
      ${field('Gólvonal', 'f-line', 'type="text" inputmode="decimal" value="2,5"')}
    </div>
    <div id="f-out" aria-live="polite"></div>
  </div>
  <div class="model">
    <h3>Kosárlabda – normál közelítés</h3>
    <div class="grid2">
      ${field('Várható különbség (hazai − vendég)', 'b-m', 'type="text" inputmode="decimal" placeholder="pl. 4"')}
      ${field('Hazai hendikep vonal', 'b-sp', 'type="text" inputmode="decimal" placeholder="pl. -5,5"')}
      ${field('Várható összpontszám', 'b-t', 'type="text" inputmode="decimal" placeholder="pl. 224"')}
      ${field('Összpontszám vonal', 'b-tl', 'type="text" inputmode="decimal" placeholder="pl. 220,5"')}
      ${field('Szórás: különbség', 'b-sd1', 'type="text" inputmode="decimal" value="12"', 'NBA-ben ~12, Euroligában ~11')}
      ${field('Szórás: összpontszám', 'b-sd2', 'type="text" inputmode="decimal" value="18"', 'NBA-ben ~18, Euroligában ~15')}
    </div>
    <div id="b-out" aria-live="polite"></div>
  </div>
  <div class="model">
    <h3>Tenisz – Elo-pontszámok</h3>
    <div class="grid2">
      ${field('A játékos Elo (a borításon)', 'e-a', 'type="text" inputmode="numeric" placeholder="pl. 2050"')}
      ${field('B játékos Elo (a borításon)', 'e-b', 'type="text" inputmode="numeric" placeholder="pl. 1980"')}
    </div>
    <div id="e-out" aria-live="polite"></div>
  </div>
</details>
<details class="panel" data-calc="market">
  <summary><h2>Odds és árrés</h2></summary>
  <p class="small muted">Írd be a piac összes kimenetelének oddsát (kétesélyesnél a harmadikat hagyd üresen).</p>
  <div class="grid3">
    ${field('1. kimenetel', 'm1', oddsAttrs())}
    ${field('2. kimenetel', 'm2', oddsAttrs())}
    ${field('3. kimenetel', 'm3', oddsAttrs())}
  </div>
  <div id="m-out" aria-live="polite"></div>
</details>
<details class="panel" data-calc="parlay">
  <summary><h2>Kötés</h2></summary>
  <p class="small muted">Minden lábhoz az odds és – ha van – a saját becslésed. Összefüggő eseményeket ne köss össze: a számolás függetlenséget feltételez.</p>
  <div id="legs">${legs}</div>
  <div class="actions"><button class="btn" type="button" data-act="add-leg">Új láb</button></div>
  ${field('Átlagos árrés lábanként (%)', 'p-margin', 'type="text" inputmode="decimal" value="5"')}
  <div id="p-out" aria-live="polite"></div>
</details>
<details class="panel" data-calc="hedge">
  <summary><h2>Fedezés és cash-out</h2></summary>
  <div class="grid3">
    ${field('Eredeti tét (Ft)', 'h-stake', 'type="text" inputmode="numeric"')}
    ${field('Eredeti odds', 'h-odds', oddsAttrs())}
    ${field('A tipped mostani oddsa', 'h-now', oddsAttrs(), 'A cash-out fair értékéhez')}
    ${field('Cash-out ajánlat (Ft)', 'h-offer', 'type="text" inputmode="numeric"')}
    ${field('Az ellenoldal mostani oddsa', 'h-lay', oddsAttrs(), 'A fedezéshez')}
  </div>
  <div id="h-out" aria-live="polite"></div>
</details>`;
}
const useP = (label, p) =>
  `<div><dt>${label}</dt><dd>${pct(p, 1, false)} <span class="muted small">(fair odds ${dec(1 / p)})</span></dd><button class="link" type="button" data-act="use-p" data-v="${(p * 100).toFixed(1)}">Átvétel</button></div>`;
const modelOut = (rows) => `<dl class="kv model-out">${rows.filter(([, p]) => Number.isFinite(p) && p > 0 && p < 1).map(([l, p]) => useP(l, p)).join('')}</dl>`;
function updateModels() {
  const f = HF.footballModel(val('f-h'), val('f-a'), val('f-line') || '2,5');
  const L = f ? dec(f.line, 1).replace(',0', '') : '';
  $('#f-out').innerHTML = f
    ? modelOut([['Hazai győzelem', f.home], ['Döntetlen', f.draw], ['Vendég győzelem', f.away], [`${L} gól fölött`, f.over], [`${L} gól alatt`, f.under], ['Mindkét csapat szerez gólt', f.btts]]) +
      (f.push > 0 ? `<p class="small muted">Egész vonalnál ${pct(f.push, 1, false)} eséllyel visszajár a tét.</p>` : '') +
      '<p class="small muted">A független Poisson-modell a döntetlent kissé alulbecsli; szoros, gólszegény meccseken adj hozzá 1–3 százalékpontot.</p>'
    : '<p class="muted small">Add meg a két csapat várható gólját (0,05–6).</p>';
  const b = HF.basketModel(val('b-m'), val('b-sp'), val('b-t'), val('b-tl'), val('b-sd1') || 12, val('b-sd2') || 18);
  $('#b-out').innerHTML = b
    ? modelOut([['Hazai győzelem', b.homeWin], [`Hazai ${dec(b.spread, 1)} fedez`, b.homeCover], ['Vendég fedez', b.awayCover], [`${dec(b.totalLine, 1)} fölött`, b.over], [`${dec(b.totalLine, 1)} alatt`, b.under]])
    : '<p class="muted small">Add meg a várható különbséget és/vagy az összpontszámot a vonallal.</p>';
  const e = HF.eloProb(val('e-a'), val('e-b'));
  $('#e-out').innerHTML = Number.isFinite(e)
    ? modelOut([['A nyer', e], ['B nyer', 1 - e]]) + '<p class="small muted">Borítás szerinti Elo-t használj; sérülésből visszatérő vagy fáradt játékosnál korrigálj lefelé.</p>'
    : '<p class="muted small">Add meg a két játékos Elo-pontszámát.</p>';
}

function legRow(i) {
  return `<div class="leg grid2">${field(`${i + 1}. láb odds`, 'leg-odds', oddsAttrs())}${field('Becsült esély (%)', 'leg-p', pctAttrs())}</div>`;
}

function updateKalk() {
  const s = S();
  const odds = HF.parseOdds(val('k-odds')), p = HF.parsePct(val('k-p')), u = val('k-u');
  const out = $('#k-out');
  if (!HF.isOdds(odds) || !HF.isProb(p)) {
    out.innerHTML = '<p class="muted small">Add meg az oddsot és a saját becslésedet. Az odds magában nem mond semmit: az a kérdés, hogy jobb-e a becslésednél.</p>';
  } else {
    const d = HF.decide(p, odds, u, s);
    const st = HF.stake(p, odds, br().current, s);
    out.innerHTML = `${decisionCard(d, ft(st.amount))}
    ${kv([
      ['Az odds implikált esélye', pct(HF.implied(odds), 1, false)],
      ['Saját esélyed', pct(p, 1, false)],
      ['Várható érték (EV)', pct(d.ev, 1), d.ev >= 0 ? 'pos' : 'neg'],
      ['Legalacsonyabb elfogadható odds', dec(d.minOdds)],
      ['Teljes Kelly', pct(st.kelly, 1, false)],
      [`Ajánlott tét (${HF.kellyName(s.kellyFraction)}, max ${dec(s.maxStakePct, 1).replace(',0', '')}%)`, d.verdict === 'FOGADÁS' ? `${ft(st.amount)}${st.capped ? ' <small class="muted">(plafon)</small>' : ''}` : '0 Ft'],
    ])}
    <div class="actions"><button class="btn primary" type="button" data-act="to-tipp">Rögzítés a naplóba</button></div>`;
  }

  const m = HF.market([val('m1'), val('m2'), val('m3')].filter((x) => x.trim() !== ''));
  $('#m-out').innerHTML = m
    ? `<div class="scroll"><table><thead><tr><th>Kimenetel</th><th>Odds</th><th>Implikált</th><th>Fair esély</th><th>Fair odds</th></tr></thead><tbody>${m.odds
        .map((o, i) => `<tr><td>${i + 1}.</td><td>${dec(o)}</td><td>${pct(m.implied[i], 1, false)}</td><td>${pct(m.fair[i], 1, false)}</td><td>${dec(m.fairOdds[i])}</td></tr>`)
        .join('')}</tbody></table></div>${kv([['Az iroda árrése', pct(m.margin, 2, false), m.margin > 0.07 ? 'neg' : '']])}
      <p class="small muted">${m.margin > 0.07 ? 'Magas árrés: ezen a piacon nehéz értéket találni.' : m.margin < 0.03 ? 'Alacsony árrés: éles, hatékony piac.' : 'Szokásos árrés.'}</p>`
    : '<p class="muted small">Legalább két érvényes odds kell.</p>';

  const legs = [...main.querySelectorAll('.leg')].map((l) => ({ odds: val('leg-odds', l), p: val('leg-p', l) }));
  const pl = HF.parlay(legs, HF.num(val('p-margin')) || 0);
  $('#p-out').innerHTML = pl
    ? kv([
        ['Lábak', String(pl.legs)],
        ['Együttes odds', dec(pl.odds)],
        ['Az odds szerinti esély', pct(pl.implied, 2, false)],
        ['Saját becslés szerinti esély', Number.isFinite(pl.p) ? pct(pl.p, 2, false) : '– (minden lábhoz kell becslés)'],
        ['EV', pct(pl.ev, 1), pl.ev >= 0 ? 'pos' : 'neg'],
        ['Halmozódó árrés', pct(pl.houseEdge, 1, false), 'neg'],
      ]) + '<p class="small muted">Minden új láb újabb árrést hoz. Kötés csak akkor éri meg, ha minden lába külön is értékes.</p>'
    : '<p class="muted small">Legalább két láb odds kell.</p>';

  updateModels();

  const hs = HF.hedge(val('h-stake'), val('h-odds'), val('h-lay'));
  const co = HF.cashout(val('h-stake'), val('h-odds'), val('h-now'), val('h-offer'));
  const rows = [];
  if (co) {
    rows.push(['A tét fair értéke most', ft(co.fair)]);
    if (Number.isFinite(co.ratio)) rows.push(['Az ajánlat a fair érték', pct(co.ratio, 1, false), co.ratio < 0.95 ? 'neg' : 'pos']);
  }
  if (hs) {
    rows.push(['Fedező tét az ellenoldalra', ft(hs.hedgeStake)]);
    rows.push(['Biztos eredmény bármelyik kimenetelnél', ft(hs.profit), hs.profit >= 0 ? 'pos' : 'neg']);
  }
  $('#h-out').innerHTML = rows.length
    ? kv(rows) + '<p class="small muted">A cash-out általában a fair érték alatt van: ez az iroda újabb árrése. Csak akkor szállj ki, ha a helyzet tényleg megváltozott (sérülés, kiállítás), nem idegességből.</p>'
    : '<p class="muted small">Add meg az eredeti tétet és oddsot, plusz a mostani oddsot vagy az ellenoldal oddsát.</p>';
}

/* ---------- új tipp / szerkesztés ---------- */
function viewTipp() {
  const f = prefill || {};
  const sport = f.sport in HF.SPORTS ? f.sport : 'foci';
  const markets = HF.MARKETS[sport].includes(f.market) || !f.market ? HF.MARKETS[sport] : [f.market, ...HF.MARKETS[sport]];
  const editing = !!f.editId;
  const fromAi = f.fromAi ? '<p class="alert ok">Az AI naplósorából töltöttem ki. Az odds és a tét az AI szerint szerepel: írd be a saját irodád mostani oddsát, és a tétet a saját szabályaid döntik el.</p>' : '';
  const fromWatch = f.fromWatch ? '<p class="alert ok">A várólistáról jön: írd be a mostani oddsot, és nézd meg, eléri-e még a célt.</p>' : '';
  return `<form class="panel" data-form="bet" novalidate>
  <h2>${editing ? 'Tétel szerkesztése' : 'Új tipp'}</h2>${fromWatch}${fromAi}
  ${oddsPanelHtml()}
  <div class="grid3">
    ${field('Dátum', 'date', `type="date" required value="${esc(f.date || HF.today())}"`)}
    ${field('Kezdés', 'time', `type="time" value="${esc(f.time || '')}"`)}
    <label>Sportág<select name="sport">${options(HF.SPORTS, sport)}</select></label>
  </div>
  <div class="grid2">
    ${field('Bajnokság / torna', 'league', `type="text" maxlength="80" value="${esc(f.league || '')}"`)}
    ${field('Meccs', 'match', `type="text" maxlength="120" required placeholder="pl. Ferencváros – Puskás Akadémia" value="${esc(f.match || '')}"`)}
  </div>
  <div class="grid3">
    <label>Piac<select name="market">${listOptions(markets, f.market)}</select></label>
    ${field('Tipp', 'pick', `type="text" maxlength="80" placeholder="pl. Hazai, 2,5 gól fölött" value="${esc(f.pick || '')}"`)}
    ${field('Iroda', 'book', `type="text" maxlength="40" value="${esc(f.book || '')}"`)}
  </div>
  <div class="grid3">
    ${field('Odds', 'odds', oddsAttrs(f.odds) + ' required')}
    ${field('Saját becsült esély (%)', 'p', pctAttrs(f.p))}
    <label>Bizonytalanság<select name="uncertainty">${options(HF.UNCERTAINTY, f.uncertainty || 'kozepes')}</select></label>
  </div>
  <label>Miért tévedne itt a piac?<textarea name="why" rows="3" maxlength="600" placeholder="Konkrét ok: friss hír, amit az odds még nem tükröz, félreárazott hiányzó, program…">${esc(f.why || '')}</textarea>
    <small class="muted">Ha erre nincs konkrét válasz, az kihagyás.</small></label>
  ${field('Tét (Ft)', 'stake', `type="text" inputmode="numeric" value="${esc(f.stake || '')}"`)}
  <div id="t-out" aria-live="polite"></div>
  <label>Megjegyzés<textarea name="note" rows="2" maxlength="600">${esc(f.note || '')}</textarea></label>
  <label class="check" id="override-row" hidden><input type="checkbox" name="override"> <span>Tudom, hogy ez eltér a saját szabályaimtól, és tudatosan mégis rögzítem.</span></label>
  <div class="actions">
    <button class="btn primary" type="submit" name="kind" value="bet" id="bet-btn">${editing ? 'Mentés fogadásként' : 'Fogadás rögzítése'}</button>
    <button class="btn" type="submit" name="kind" value="skip">${editing ? 'Mentés kihagyásként' : 'Kihagyásként rögzítem'}</button>
    <button class="btn" type="submit" name="kind" value="watch" id="watch-btn">Várólistára</button>
  </div>
  ${editing ? '<div class="row-end"><button class="link" type="button" data-act="cancel-edit">Mégse</button></div>' : ''}
  <p class="small muted">Kihagyás: nincs érték, de felírod, és utólag beírhatod, mi lett volna. Várólista: most nincs érték, de egy jobb oddsnál lenne; a célodds a becslésedből számolódik.</p>
</form>`;
}

/** Az éppen szerkesztett tétel nélküli napló: a fegyelmi ellenőrzés ne számolja kétszer. */
const othersThan = (id) => (id ? state.bets.filter((b) => b.id !== id) : state.bets);

function tippCalc() {
  const s = S();
  const odds = HF.parseOdds(val('odds')), p = HF.parsePct(val('p')), u = val('uncertainty');
  const stakeV = HF.num(val('stake'));
  const d = HF.decide(p, odds, u, s);
  const rec = HF.isOdds(odds) && HF.isProb(p) ? HF.stake(p, odds, br().current, s) : null;
  const g = HF.guards(othersThan(prefill && prefill.editId), s, { stake: stakeV, date: val('date') });
  return { odds, p, u, stakeV, d, rec, g };
}

function updateTipp() {
  const { d, rec, g } = tippCalc();
  const out = $('#t-out');
  let html = '';
  if (d.verdict !== 'HIÁNYOS') {
    html += decisionCard(d, rec ? ft(rec.amount) : '–');
    html += kv([
      ['EV', pct(d.ev, 1), d.ev >= 0 ? 'pos' : 'neg'],
      ['Legalacsonyabb elfogadható odds', dec(d.minOdds)],
      ['Ajánlott tét', d.verdict === 'FOGADÁS' && rec ? ft(rec.amount) : '0 Ft'],
      ['A nap keretéből még', ft(HF.dayBudget(othersThan(prefill && prefill.editId), S(), val('date') || HF.today()).left)],
    ]);
    if (d.verdict === 'FOGADÁS' && rec && rec.amount > 0) html += `<div class="actions"><button class="btn" type="button" data-act="use-stake" data-v="${rec.amount}">Ajánlott tét beírása</button></div>`;
  } else {
    html += '<p class="small muted">Becsült esély nélkül nincs EV és tétjavaslat. Ha nem tudsz esélyt mondani, az is jelzés.</p>';
  }
  if (g.block.length) html += `<div class="alert bad" role="alert"><b>Most nem rögzíthető fogadás</b><ul>${g.block.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>`;
  if (g.warn.length) html += `<div class="alert warn"><b>Figyelmeztetés</b><ul>${g.warn.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>`;
  out.innerHTML = html;
  const needsOverride = !g.block.length && (d.verdict !== 'FOGADÁS' || g.warn.length > 0);
  const row = document.getElementById('override-row');
  row.hidden = !needsOverride;
  if (!needsOverride) row.querySelector('input').checked = false;
  document.getElementById('bet-btn').disabled = g.block.length > 0 || (needsOverride && !row.querySelector('input').checked);
}

function submitBet(form, kind) {
  const c = tippCalc();
  const errs = [];
  const match = val('match').trim();
  const editId = prefill && prefill.editId;
  const old = editId ? state.bets.find((b) => b.id === editId) : null;
  if (!match) errs.push('Add meg a meccset.');
  if (!HF.isOdds(c.odds)) errs.push('Érvényes odds kell (1-nél nagyobb tizedes szám).');
  if (kind === 'watch' && !HF.isProb(c.p)) errs.push('A várólistához becsült esély kell: abból számolódik a célodds.');
  if (kind === 'bet') {
    if (!(c.stakeV > 0)) errs.push('Add meg a tétet.');
    if (val('why').trim().length < 8) errs.push('Írd le, miért tévedne a piac. Ha nincs rá válasz, rögzítsd kihagyásként.');
    const needsOverride = c.d.verdict !== 'FOGADÁS' || c.g.warn.length > 0;
    if (c.g.block.length) errs.push(c.g.block[0]);
    else if (needsOverride && !form.querySelector('[name="override"]').checked) errs.push('A szabályaidtól eltérő fogadáshoz pipáld be a tudatos felülbírálást.');
  }
  if (errs.length) { say(errs[0]); $('#t-out').insertAdjacentHTML('afterbegin', `<div class="alert bad" role="alert">${esc(errs.join(' '))}</div>`); return; }
  const keep = old && old.kind === kind; // azonos típusnál az eredmény és a záró odds megmarad
  const bet = HF.cleanBet({
    id: old ? old.id : undefined,
    kind,
    created: old ? old.created : Date.now(),
    updated: Date.now(),
    date: val('date'),
    time: val('time'),
    sport: val('sport'),
    league: val('league'),
    match,
    market: val('market'),
    pick: val('pick'),
    book: val('book'),
    odds: c.odds,
    p: c.p,
    uncertainty: c.u,
    stake: kind === 'bet' ? c.stakeV : 0,
    why: val('why'),
    note: val('note'),
    result: keep ? old.result : 'fuggo',
    closeOdds: keep ? old.closeOdds : NaN,
    target: kind === 'watch' ? HF.minOdds(c.p, S().evMin) : NaN,
    override: kind === 'bet' && (c.d.verdict !== 'FOGADÁS' || c.g.warn.length > 0),
    ...oddsSource(old),
  });
  if (!bet) { say('A tipp adatai hiányosak.'); return; }
  const before = state.bets;
  state.bets = state.bets.filter((b) => b.id !== editId && !(prefill && prefill.fromWatch && b.id === prefill.fromWatch && kind !== 'watch'));
  state.bets.push(bet);
  if (!save()) { state.bets = before; return; }
  FX.haptic(18);
  prefill = null;
  filter = { bet: 'fuggo', skip: 'kihagyott', watch: 'figyelt' }[kind];
  say(editId ? 'Módosítás mentve.' : { bet: 'Fogadás rögzítve.', skip: 'Kihagyás rögzítve. Jó döntés lehet.', watch: `Várólistára téve. Célodds: ${dec(bet.target)}.` }[kind]);
  location.hash = 'naplo';
}

/* ---------- napló ---------- */
const FILTERS = {
  fuggo: ['Függő', (b) => b.kind === 'bet' && b.result === 'fuggo'],
  lezart: ['Lezárt', (b) => b.kind === 'bet' && b.result !== 'fuggo'],
  kihagyott: ['Kihagyott', (b) => b.kind === 'skip'],
  figyelt: ['Várólista', (b) => b.kind === 'watch'],
  penz: ['Pénzmozgás', (b) => b.kind === 'cash'],
  mind: ['Mind', () => true],
};
let naploQ = '', naploSport = '';
const naploMatch = (b) => (!naploSport || b.sport === naploSport) &&
  (!naploQ || [b.match, b.league, b.market, b.pick, b.book, b.note, b.why].filter(Boolean).join(' ').toLowerCase().includes(naploQ.toLowerCase()));
function naploList() {
  const [, pred] = FILTERS[filter] || FILTERS.fuggo;
  const list = state.bets.filter(pred).filter(naploMatch).sort(HF.byTime).reverse();
  const empty = { fuggo: 'Nincs függő fogadás.', figyelt: 'A várólista üres. Az Új tipp űrlapon teheted ide azt a meccset, ahol csak jobb oddsnál lenne érték.', penz: 'Még nincs rögzített befizetés vagy kifizetés.' }[filter] || (naploQ || naploSport ? 'Nincs a keresésnek megfelelő tétel.' : 'Itt még nincs semmi.');
  return list.length ? list.map(betItem).join('') : `<div class="panel empty"><p class="muted">${empty}</p>${filter === 'penz' ? '' : '<a class="btn primary" href="#tipp">Új tipp</a>'}</div>`;
}
function cashForm() {
  const s = S(), m = HF.cashMonth(state.bets, HF.today().slice(0, 7));
  return `<details class="panel"${filter === 'penz' ? ' open' : ''}><summary><h2>Pénzmozgás rögzítése</h2></summary>
    <form class="grid-form" data-form="cash">
      <div class="grid3">
        <label>Típus<select name="cashType"><option value="in">Befizetés</option><option value="out">Kifizetés</option></select></label>
        ${field('Összeg (Ft)', 'cashAmount', 'type="text" inputmode="numeric" required')}
        ${field('Dátum', 'cashDate', `type="date" value="${HF.today()}"`)}
      </div>
      ${field('Megjegyzés', 'cashNote', 'type="text" maxlength="200" placeholder="pl. iroda neve"')}
      <label class="check" id="cash-override-row" hidden><input type="checkbox" name="cashOverride"> <span>Tudom, hogy ez túllépi a havi befizetési limitemet, és tudatosan mégis rögzítem.</span></label>
      <button class="btn primary" type="submit">Rögzítés</button>
    </form>
    <p class="small muted">Ebben a hónapban: befizetés ${ft(m.deposits)}${s.depositLimit > 0 ? ` / ${ft(s.depositLimit)} limit` : ''}, kifizetés ${ft(m.withdrawals)}. A pénzmozgás a bankrollt módosítja, a ROI-t és a statisztikát nem.</p>
  </details>`;
}
function viewNaplo() {
  const tabs = Object.entries(FILTERS)
    .map(([k, [label, fn]]) => `<button type="button" class="chip" data-act="filter" data-v="${k}" aria-pressed="${k === filter}">${label} <span class="muted">${state.bets.filter(fn).length}</span></button>`)
    .join('');
  const search = `<div class="naplo-search"><label class="sr-only" for="nq">Keresés a naplóban</label><input id="nq" name="nq" type="search" autocomplete="off" placeholder="Keresés: csapat, bajnokság, iroda…" value="${esc(naploQ)}">
    <label class="sr-only" for="nsport">Sportág</label><select id="nsport" name="nsport"><option value="">Minden sportág</option>${options(HF.SPORTS, naploSport)}</select></div>`;
  return `${overdueBanner()}${oddsBulkTools()}<section><h1 class="h-page">Napló</h1><div class="chips" role="group" aria-label="Szűrés">${tabs}</div>${search}</section>${cashForm()}<div id="naplo-list">${naploList()}</div>`;
}
function cashItem(b) {
  const inn = b.amount > 0;
  return `<article class="panel bet cash"><div class="bet-head"><div><div class="bet-title">${inn ? 'Befizetés' : 'Kifizetés'}</div><div class="small muted">${esc(b.date)}${b.note ? ' · ' + esc(b.note) : ''}</div></div>
    <div class="bet-num"><b class="${inn ? 'pos' : 'neg'}">${inn ? '+' : '−'}${ft(Math.abs(b.amount)).replace('−', '')}</b></div></div>
    ${b.override ? '<span class="tag warn">havi limit felett</span>' : ''}
    <div class="row-end"><button class="link danger" type="button" data-act="del" data-id="${esc(b.id)}">Törlés</button></div></article>`;
}
function betItem(b) {
  if (b.kind === 'cash') return cashItem(b);
  const evV = HF.isProb(b.p) ? HF.ev(b.p, b.odds) : NaN;
  const meta = [HF.SPORTS[b.sport], b.league, b.market, b.pick].filter(Boolean).map(esc).join(' · ');
  const isBet = b.kind === 'bet', isSkip = b.kind === 'skip', isWatch = b.kind === 'watch';
  const pr = isBet ? HF.profit(b) : 0;
  const right = isBet ? ft(b.stake) : isSkip ? 'kihagyva' : `cél: ${dec(b.target)}`;
  const head = `<div class="bet-head"><div><div class="bet-title">${esc(b.match || '(névtelen meccs)')}</div><div class="small muted">${esc(b.date)}${b.time ? ' ' + esc(b.time) : ''} · ${meta}</div></div>
    <div class="bet-num"><b>${dec(b.odds)}</b><span class="small muted">${right}</span></div></div>`;
  const hypo = isSkip && b.result !== 'fuggo' ? HF.profit({ stake: 1, odds: b.odds, result: b.result }) : NaN;
  const facts = kv([
    ['Becsült p', HF.isProb(b.p) ? pct(b.p, 1, false) : '–'],
    [isWatch ? 'EV a felvételkori oddsnál' : 'EV', pct(evV, 1), evV >= 0 ? 'pos' : 'neg'],
    ...(isWatch ? [['Fogadás csak ennyitől', `${dec(b.target)} vagy jobb`]] : []),
    ...(isBet && b.result !== 'fuggo' ? [['Eredmény', `${esc(HF.RESULTS[b.result])}: ${ft(pr)}`, pr > 0 ? 'pos' : pr < 0 ? 'neg' : '']] : []),
    ...(Number.isFinite(hypo) ? [['Mi lett volna', `${esc(HF.RESULTS[b.result])}: ${dec(hypo, 2)} egység`, hypo > 0 ? 'neg' : 'pos']] : []),
    ...(HF.isOdds(b.closeOdds) ? [['Záró odds / CLV', `${dec(b.closeOdds)} / ${pct(b.odds / b.closeOdds - 1, 1)}`, b.odds >= b.closeOdds ? 'pos' : 'neg']] : []),
  ]);
  const why = b.why ? `<p class="small"><span class="muted">Miért téved a piac:</span> ${esc(b.why)}</p>` : '';
  const note = b.note ? `<p class="small muted">${esc(b.note)}</p>` : '';
  const flag = b.override ? '<span class="tag warn">szabály felülbírálva</span>' : '';
  const quick = isBet && b.result === 'fuggo'
    ? `<div class="actions quick-settle"><button class="btn win" type="button" data-act="quick" data-v="nyert" data-id="${esc(b.id)}">Nyert</button><button class="btn lose" type="button" data-act="quick" data-v="vesztett" data-id="${esc(b.id)}">Vesztett</button></div>`
    : '';
  const settle = isBet
    ? `${quick}${oddsBetTools(b)}<form class="settle" data-form="settle" data-id="${esc(b.id)}">
        <label>Eredmény<select name="result">${options(HF.RESULTS, b.result)}</select></label>
        <label>Záró odds<input name="close" type="text" inputmode="decimal" placeholder="kezdéskor" value="${HF.isOdds(b.closeOdds) ? esc(dec(b.closeOdds)) : ''}"></label>
        <button class="btn" type="submit">Mentés</button>
      </form>`
    : isSkip
      ? `<form class="settle skip" data-form="settle" data-id="${esc(b.id)}">
        <label>Mi lett volna?<select name="result">${options(HF.RESULTS, b.result)}</select></label>
        <button class="btn" type="submit">Mentés</button>
      </form>`
      : `${oddsWatchTools(b)}<div class="actions"><button class="btn primary" type="button" data-act="watch-hit" data-id="${esc(b.id)}">Elérte a célt: tipp ebből</button></div>`;
  return `<article class="panel bet${b.result === 'fuggo' && isBet ? ' open' : ''}">${head}${flag}${facts}${why}${note}${settle}
    <div class="row-end"><button class="link" type="button" data-act="dup" data-id="${esc(b.id)}">Duplikálás</button><button class="link" type="button" data-act="edit" data-id="${esc(b.id)}">Szerkesztés</button><button class="link danger" type="button" data-act="del" data-id="${esc(b.id)}">Törlés</button></div></article>`;
}

/** Egy tételből az Új tipp űrlap előtöltése. */
function prefillFrom(b, extra) {
  return Object.assign({
    date: b.date, time: b.time, sport: b.sport, league: b.league, match: b.match, market: b.market, pick: b.pick, book: b.book,
    odds: dec(b.odds), p: pctNum(b.p), uncertainty: b.uncertainty, stake: b.kind === 'bet' ? String(b.stake) : '', why: b.why, note: b.note,
  }, extra);
}

/** Automatikus hűtési idő: egy napon 3 vesztes után 12 óra szünet (ha be van kapcsolva). */
function checkCoolOff() {
  if (!HF.coolOffDue(state.bets, S())) return;
  state.settings.pauseUntil = Date.now() + 12 * 3600e3;
  save();
  say('Ma 3 vesztes fogadásod volt: 12 óra hűtési idő indult. Ez a szórás része, nem kell visszahozni.');
}

/* ---------- statisztika ---------- */
function viewStat() {
  const s = S();
  const st = HF.stats(state.bets, s);
  const b = br();
  const a = st.all;
  if (!a.n) {
    return `<h1 class="h-page">Statisztika</h1><div class="panel empty"><p class="muted">Még nincs lezárt fogadás. A naplóban az eredmény beírásával zárhatod le őket.</p>${st.skipped ? `<p>Eddig ${st.skipped} meccset hagytál ki tudatosan.</p>` : ''}</div>`;
  }
  const tile = (label, v, cls = '') => `<div class="tile ${cls}"><span class="small muted">${label}</span><b>${v}</b></div>`;
  const tiles = [
    tile('Bankroll', ft(b.current), b.current >= b.start ? 'pos' : 'neg'),
    tile('Profit', ft(a.profit), a.profit >= 0 ? 'pos' : 'neg'),
    tile('ROI', pct(a.roi, 1), a.roi >= 0 ? 'pos' : 'neg'),
    tile('Találati arány', pct(a.hitRate, 1, false)),
    tile('Átlagos odds', dec(a.avgOdds)),
    tile('Lezárt / függő', `${a.n} / ${st.pending}`),
    tile('CLV átlag', st.clv.n ? pct(st.clv.avg, 1) : '–', st.clv.avg >= 0 ? 'pos' : 'neg'),
    tile('Várható profit (EV szerint)', ft(a.expected)),
    tile('Legnagyobb visszaesés', pct(st.maxDrawdown, 1, false)),
    tile('Széria', st.streak > 0 ? `${st.streak} nyerő` : st.streak < 0 ? `${-st.streak} vesztes` : '–'),
    tile('Kihagyott meccsek', String(st.skipped)),
    tile('Kihagyások mérlege', st.skips.n ? `${st.skips.units > 0 ? '+' : ''}${dec(st.skips.units, 1)} egység` : '–', st.skips.n ? (st.skips.units <= 0 ? 'pos' : 'neg') : ''),
    tile('Szabály-felülbírálás', String(st.overrides), st.overrides ? 'neg' : ''),
    tile('Nettó befizetés', ft(b.cash)),
  ].join('');
  const table = (title, rows) => `<section class="panel"><h2>${title}</h2><div class="scroll"><table><thead><tr><th></th><th>db</th><th>Tét</th><th>Profit</th><th>ROI</th><th>Találat</th></tr></thead><tbody>${rows
    .map((r) => `<tr><td>${esc(r.key)}</td><td>${r.n}</td><td>${ft(r.staked)}</td><td class="${r.profit >= 0 ? 'pos' : 'neg'}">${ft(r.profit)}</td><td>${pct(r.roi, 1)}</td><td>${pct(r.hitRate, 0, false)}</td></tr>`)
    .join('')}</tbody></table></div></section>`;
  const cal = `<section class="panel"><h2>Kalibráció</h2><p class="small muted">Ha jól becsülsz, a becsült és a tényleges találati arány közel van egymáshoz. Sávonként legalább 20–30 fogadás kell, hogy jelentsen valamit.</p><div class="scroll"><table><thead><tr><th>Becsült sáv</th><th>db</th><th>Becslés</th><th>Tényleges</th></tr></thead><tbody>${st.calibration
    .map((c) => `<tr><td>${c.range}</td><td>${c.n}</td><td>${pct(c.predicted, 1, false)}</td><td>${pct(c.actual, 1, false)}</td></tr>`)
    .join('')}</tbody></table></div></section>`;
  const warn = st.smallSample ? `<div class="alert warn">${a.n} lezárt fogadás még kevés: 50 alatt a ROI és a találati arány főleg zaj. Az átlagos CLV hamarabb megbízható jelzés.</div>` : '';
  const clvNote = st.clv.n
    ? `<p class="small muted">${st.clv.n} fogadásnál van záró odds; ezek ${pct(st.clv.beat, 0, false)}-ánál kaptál jobb árat a zárónál. Tartósan pozitív CLV a legjobb jele annak, hogy a módszered működik.</p>`
    : '<p class="small muted">Írd be a záró oddsot a naplóban: ebből derül ki a leghamarabb, hogy jó áron fogadsz-e.</p>';
  const skipNote = st.skips.n
    ? `<section class="panel"><h2>Kihagyások utólag</h2><p class="small">${st.skips.n} kihagyott meccsnél írtad be, mi lett volna. Ha mindegyikre 1 egységet tettél volna, az eredmény ${dec(st.skips.units, 2)} egység lenne (${pct(st.skips.roi, 1)}). ${st.skips.units <= 0 ? 'Jól döntöttél, hogy kihagytad őket.' : 'A kihagyások most nyerők lettek volna. Kis mintán ez véletlen is lehet; ha tartósan így marad, a szabályaid túl szigorúak.'}</p></section>`
    : '';
  return `<h1 class="h-page">Statisztika</h1>${warn}<div class="tiles">${tiles}</div>${skipNote}
  <section class="panel"><h2>Bankroll alakulása</h2>${curve(st.curve, s.startBankroll)}</section>
  <section class="panel"><h2>CLV-trend</h2>${clvChart(HF.clvSeries(state.bets, s))}${clvNote}</section>
  <section class="panel"><h2>Kalibráció grafikonon</h2>${calChart(st.calibration)}<p class="small muted">A pontok annál jobbak, minél közelebb vannak az átlóhoz. Az átló fölött: alábecsülted magad; alatta: túl magabiztos voltál. A pont mérete a fogadások számát jelzi.</p></section>
  ${table('Hónapok', st.byMonth)}${table('Sportágak', st.bySport)}${table('Piacok', st.byMarket)}${table('Odds-sávok', st.byBand)}${cal}`;
}
function clvChart(series) {
  if (series.length < 2) return '<p class="small muted">Legalább két záró oddsos fogadás kell a trendhez.</p>';
  const W = 600, H = 160, pad = 8;
  const lo = Math.min(0, ...series), hi = Math.max(0, ...series), span = hi - lo || 0.01;
  const x = (i) => pad + (i * (W - 2 * pad)) / (series.length - 1);
  const y = (v) => H - pad - ((v - lo) * (H - 2 * pad)) / span;
  const last = series[series.length - 1];
  return `<svg class="curve" viewBox="0 0 ${W} ${H}" role="img" aria-label="Halmozott átlagos CLV, most ${esc(pct(last, 1))}">
    <line x1="0" x2="${W}" y1="${y(0).toFixed(1)}" y2="${y(0).toFixed(1)}" class="base"/>
    <polyline points="${series.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ')}" fill="none" pathLength="1" class="draw ${last >= 0 ? 'up' : 'down'}"/></svg>`;
}
function calChart(cal) {
  const pts = cal.filter((c) => c.n > 0);
  if (!pts.length) return '<p class="small muted">Becsült esélyű, lezárt fogadások kellenek hozzá.</p>';
  const W = 300, P = 28, A = W - 2 * P;
  const X = (p) => P + p * A, Y = (p) => W - P - p * A;
  const maxN = Math.max(...pts.map((c) => c.n));
  const ticks = [0, 0.25, 0.5, 0.75, 1];
  return `<svg class="cal" viewBox="0 0 ${W} ${W}" role="img" aria-label="Kalibráció: becsült és tényleges találati arány sávonként">
    ${ticks.map((t) => `<line class="grid" x1="${X(t)}" x2="${X(t)}" y1="${Y(0)}" y2="${Y(1)}"/><line class="grid" x1="${X(0)}" x2="${X(1)}" y1="${Y(t)}" y2="${Y(t)}"/><text x="${X(t)}" y="${W - 8}" text-anchor="middle">${t * 100}%</text><text x="6" y="${Y(t) + 4}">${t * 100}</text>`).join('')}
    <line class="diag" x1="${X(0)}" y1="${Y(0)}" x2="${X(1)}" y2="${Y(1)}"/>
    ${pts.map((c) => `<circle class="dot" cx="${X(c.predicted).toFixed(1)}" cy="${Y(c.actual).toFixed(1)}" r="${(4 + 8 * Math.sqrt(c.n / maxN)).toFixed(1)}"><title>${esc(c.range)}: becslés ${esc(pct(c.predicted, 0, false))}, tényleges ${esc(pct(c.actual, 0, false))} (${c.n} db)</title></circle>`).join('')}
  </svg>`;
}
function curve(points, start) {
  if (points.length < 2) return '';
  const W = 600, H = 170, pad = 6;
  const lo = Math.min(...points, start), hi = Math.max(...points, start);
  const span = hi - lo || 1;
  const x = (i) => pad + (i * (W - 2 * pad)) / (points.length - 1);
  const y = (v) => H - pad - ((v - lo) * (H - 2 * pad)) / span;
  const pts = points.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
  const last = points[points.length - 1];
  return `<svg class="curve" viewBox="0 0 ${W} ${H}" role="img" aria-label="Bankroll: ${esc(ft(start))} kezdés, most ${esc(ft(last))}">
    <line x1="0" x2="${W}" y1="${y(start).toFixed(1)}" y2="${y(start).toFixed(1)}" class="base"/>
    <polyline points="${pts}" fill="none" pathLength="1" class="draw ${last >= start ? 'up' : 'down'}"/></svg>`;
}

/* ---------- AI ---------- */
function viewAi() {
  return `<h1 class="h-page">AI-elemzés</h1>
<p class="muted">A Hidegfej nem küld adatot sehova. Itt összeállítja a profi promptot a te küszöbeiddel és adataiddal; ezt másold be a Claude-ba (érdemes webkeresést bekapcsolni). Csak az kerül át, amit te bemásolsz.</p>
<form class="panel" data-form="ai-match">
  <h2>Meccselemzés kérése</h2>
  <div class="grid2">
    <label>Sportág<select name="sport">${options(HF.SPORTS, 'foci')}</select></label>
    ${field('Bajnokság / torna', 'league', 'type="text" maxlength="80"')}
    ${field('Meccs', 'match', 'type="text" maxlength="120" required')}
    ${field('Kezdés', 'kickoff', 'type="text" maxlength="40" placeholder="pl. ma 20:45"')}
  </div>
  ${field('Vizsgált piac', 'market', 'type="text" maxlength="60" placeholder="pl. 1X2 vagy 2,5 gól fölött/alatt"')}
  <label>Oddsok (irodánként)<textarea name="odds" rows="3" maxlength="1000" placeholder="pl. Iroda A: 2,10 / 3,40 / 3,60"></textarea></label>
  <label>Ismert hírek, hiányzók<textarea name="news" rows="3" maxlength="2000"></textarea></label>
  <button class="btn primary" type="submit">Prompt elkészítése</button>
</form>
<form class="panel" data-form="ai-daily">
  <h2>Napi szűrés</h2>
  <p class="small muted">Másold be a mai kínálatot (meccs és odds soronként). Az AI előbb 3–5 meccsre szűkít, és csak azokat elemzi, ahol konkrét ok van az ár hibájára.</p>
  <label>Mai kínálat<textarea name="list" rows="5" maxlength="6000" placeholder="Fradi – Paks: 1,55 / 4,20 / 5,50&#10;Sinner – Rune: 1,40 / 2,95"></textarea></label>
  <button class="btn primary" type="submit">Napi szűrés prompt</button>
</form>
<form class="panel" data-form="ai-import">
  <h2>AI-válasz → Új tipp</h2>
  <p class="small muted">Illeszd be az AI válaszát (vagy csak a „Naplósor” sort). Az adatok az Új tipp űrlapba kerülnek; ott ellenőrizd őket, és írd be a saját irodád friss oddsát.</p>
  <label>AI-válasz<textarea name="answer" rows="4" maxlength="20000" placeholder="Naplósor: 2026-12-05 | Foci | Fradi – Paks | 1X2 hazai | 1,85 | 2000 Ft | 58% | +7,3% | indok"></textarea></label>
  <button class="btn" type="submit">Átvétel az Új tipp űrlapba</button>
</form>
<section class="panel">
  <h2>Egyéb promptok</h2>
  <div class="actions">
    <button class="btn" type="button" data-act="ai-review">Napló áttekintése</button>
    <button class="btn" type="button" data-act="ai-week">Heti áttekintés</button>
    <button class="btn" type="button" data-act="ai-system">Rendszerprompt Claude-projekthez</button>
  </div>
  <p class="small muted">A rendszerpromptot egy Claude-projekt utasításai közé másold: onnantól minden beszélgetés ezekkel a szabályokkal indul.</p>
</section>
<section class="panel" id="ai-result"${aiText ? '' : ' hidden'}>
  <h2>Kész prompt</h2>
  <textarea id="ai-out" rows="12" readonly>${esc(aiText)}</textarea>
  <div class="actions">
    <button class="btn primary" type="button" data-act="copy">Másolás</button>
    <a class="btn" href="https://claude.ai/new" target="_blank" rel="noopener noreferrer">Claude megnyitása</a>
  </div>
</section>`;
}
function showAi(text) {
  aiText = text;
  const sec = $('#ai-result');
  sec.hidden = false;
  $('#ai-out').value = text;
  sec.scrollIntoView({ block: 'start', behavior: 'smooth' });
}
async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; }
  catch (e) {
    const t = $('#ai-out');
    if (!t) return false;
    t.focus(); t.select();
    try { return document.execCommand('copy'); } catch (e2) { return false; }
  }
}

/* ---------- beállítások ---------- */
function viewBeall() {
  const s = S();
  const b = br();
  const paused = s.pauseUntil > Date.now();
  const n = (v) => esc(String(v).replace('.', ','));
  return `<h1 class="h-page">Beállítások</h1>
<form class="panel" data-form="settings">
  <h2>Pénzkezelési szabályok</h2>
  <div class="grid2">
    ${field('Kiinduló bankroll (Ft)', 'startBankroll', `type="text" inputmode="numeric" value="${s.startBankroll || ''}" required`)}
    ${field('EV-küszöb (%)', 'evMin', `type="text" inputmode="decimal" value="${n(s.evMin)}"`, 'Ennél kisebb várható értéknél kihagyás.')}
    <label>Tétméretezés<select name="kellyFraction">${[0.1, 0.25, 0.5].map((f) => `<option value="${f}"${f === s.kellyFraction ? ' selected' : ''}>${f === 0.1 ? 'tized Kelly (nagyon óvatos)' : f === 0.25 ? 'negyed Kelly (javasolt)' : 'fél Kelly (agresszív)'}</option>`).join('')}${[0.1, 0.25, 0.5].includes(s.kellyFraction) ? '' : `<option value="${s.kellyFraction}" selected>${esc(HF.kellyName(s.kellyFraction))}</option>`}</select></label>
    ${field('Max. tét fogadásonként (bankroll %)', 'maxStakePct', `type="text" inputmode="decimal" value="${n(s.maxStakePct)}"`)}
    ${field('Max. napi tét (bankroll %)', 'maxDayPct', `type="text" inputmode="decimal" value="${n(s.maxDayPct)}"`)}
    ${field('Megállás, ha a bankroll ennyi % alá esik', 'stopPct', `type="text" inputmode="decimal" value="${n(s.stopPct)}"`)}
    ${field('Havi befizetési limit (Ft, 0 = nincs)', 'depositLimit', `type="text" inputmode="numeric" value="${s.depositLimit || 0}"`)}
  </div>
  <label class="check"><input type="checkbox" name="autoCool"${s.autoCool ? ' checked' : ''}> <span>Automatikus hűtési idő: ha egy napon 3 fogadásom vesztes, 12 óra szünet (nem vonható vissza).</span></label>
  <button class="btn primary" type="submit">Mentés</button>
</form>
<section class="panel">
  <h2>Megjelenés</h2>
  <label>Téma<select name="theme" data-act-change="theme">${options({ auto: 'A rendszer szerint', light: 'Világos', dark: 'Sötét' }, s.theme)}</select></label>
</section>
${oddsSettingsHtml()}
${SYNC.settingsHtml()}
<section class="panel">
  <h2>Szünet</h2>
  ${paused ? `<p class="alert warn">Szünet eddig: ${esc(new Date(s.pauseUntil).toLocaleString('hu-HU'))}. Addig nem rögzíthetsz fogadást. A szünet szándékosan nem vonható vissza.</p>` : '<p class="small muted">Ha érzed, hogy elragad a játék, kérj szünetet. Addig nem rögzíthetsz fogadást, és a szünet nem vonható vissza.</p>'}
  <div class="actions">${[[1, '24 óra'], [7, '7 nap'], [30, '30 nap']].map(([d, l]) => `<button class="btn" type="button" data-act="pause" data-v="${d}">${l}</button>`).join('')}</div>
</section>
<section class="panel">
  <h2>Új időszak</h2>
  <p class="small muted">A kiinduló bankroll a mostani lesz (${esc(ft(b.current))}), a statisztika innen indul újra. A régi tételek a naplóban maradnak.</p>
  <button class="btn" type="button" data-act="new-period">Új időszak indítása</button>
</section>
<section class="panel">
  <h2>Mentés és visszatöltés</h2>
  <p class="small muted">Az adatok csak ezen az eszközön vannak. Időnként ments le egy példányt.</p>
  <div class="actions">
    <button class="btn" type="button" data-act="export-json">Mentés fájlba (JSON)</button>
    <button class="btn" type="button" data-act="export-csv">Napló táblázatba (CSV)</button>
    <label class="btn file">Visszatöltés fájlból<input type="file" accept="application/json,.json" data-act="import" class="sr-only"></label>
  </div>
  <div class="row-end"><button class="link danger" type="button" data-act="wipe">Minden adat törlése</button></div>
</section>
<section class="panel" id="felelos">
  <h2>Felelős játék</h2>
  <p>Figyelmeztető jelek: többet teszel fel, mint tervezted; vesztés után vissza akarod hozni; eltitkolod a fogadást; kölcsönt veszel fel rá; rosszkedvű vagy, ha nem fogadhatsz.</p>
  <ul>
    <li>Állíts be befizetési limitet az irodánál, vagy kérj önkizárást.</li>
    <li>Lelki Elsősegély Telefonszolgálat: <a href="tel:116123">116-123</a> (ingyenes, éjjel-nappal).</li>
    <li>Szerencsejáték-függőség esetén a háziorvosod vagy a lakóhelyed szerinti addiktológiai ambulancia segít.</li>
  </ul>
</section>`;
}

/* ---------- események ---------- */
main.addEventListener('input', (e) => {
  if (e.target.matches('[type=file]')) return;
  if (e.target.name === 'nq') { naploQ = e.target.value; const l = document.getElementById('naplo-list'); if (l) l.innerHTML = naploList(); return; }
  update();
});
main.addEventListener('change', (e) => {
  const t = e.target;
  if (t.matches('[data-act="import"]')) { importFile(t.files && t.files[0]); t.value = ''; return; }
  if (t.name === 'nsport') { naploSport = t.value in HF.SPORTS ? t.value : ''; const l = document.getElementById('naplo-list'); if (l) l.innerHTML = naploList(); return; }
  if (t.dataset.actChange === 'theme') {
    state.settings.theme = ['auto', 'light', 'dark'].includes(t.value) ? t.value : 'auto';
    save(); applyTheme(); return;
  }
  if (view === 'tipp' && t.name === 'sport') {
    const m = $('[name="market"]');
    m.innerHTML = listOptions(HF.MARKETS[t.value] || HF.MARKETS.egyeb);
  }
  // Szövegmezőknél az input esemény már frissített; itt újrarajzolás kicserélné a gombot kattintás közben.
  if (t.matches('select')) update();
});

main.addEventListener('submit', (e) => {
  e.preventDefault();
  const f = e.target;
  const kind = f.dataset.form;
  if (kind === 'start') {
    const v = Math.round(HF.num(val('startBankroll', f)));
    if (!(v > 0)) { say('Adj meg pozitív összeget.'); return; }
    if (!f.adult.checked || !f.spare.checked) { say('Mindkét feltételt meg kell erősítened.'); return; }
    state.settings = HF.cleanSettings(Object.assign({}, state.settings, { startBankroll: v }));
    if (save()) navigate('home');
  } else if (kind === 'bet') {
    submitBet(f, (e.submitter && e.submitter.value) || 'bet');
  } else if (kind === 'settle') {
    const b = state.bets.find((x) => x.id === f.dataset.id);
    if (!b) return;
    const close = (f.querySelector('[name="close"]') ? val('close', f) : '').trim();
    const co = HF.parseOdds(close);
    if (close && !HF.isOdds(co)) { say('A záró odds 1-nél nagyobb tizedes szám legyen.'); return; }
    b.result = val('result', f) in HF.RESULTS ? val('result', f) : 'fuggo';
    b.closeOdds = co;
    b.updated = Date.now();
    save(); say('Mentve.'); checkCoolOff(); render();
  } else if (kind === 'cash') {
    const amt = Math.round(HF.num(val('cashAmount', f)));
    if (!(amt > 0)) { say('Adj meg pozitív összeget.'); return; }
    const amount = val('cashType', f) === 'out' ? -amt : amt;
    const date = /^\d{4}-\d{2}-\d{2}$/.test(val('cashDate', f)) ? val('cashDate', f) : HF.today();
    const chk = HF.depositCheck(state.bets, S(), amount, date);
    const row = document.getElementById('cash-override-row');
    if (chk.over && !f.cashOverride.checked) {
      row.hidden = false;
      say(`Ez túllépi a havi befizetési limitet (${ft(chk.limit)}; ebben a hónapban még ${ft(chk.left)} fér bele). Ha mégis rögzíted, pipáld be.`);
      return;
    }
    const entry = HF.cleanBet({ kind: 'cash', date, amount, note: val('cashNote', f), created: Date.now(), updated: Date.now(), override: !!chk.over });
    if (!entry) { say('A pénzmozgás adatai hibásak.'); return; }
    state.bets.push(entry);
    if (!save()) { state.bets.pop(); return; }
    FX.haptic(15); filter = 'penz';
    say(amount > 0 ? `Befizetés rögzítve: ${ft(amount)}.` : `Kifizetés rögzítve: ${ft(-amount)}.`);
    render();
  } else if (kind === 'ai-match') {
    if (!val('match', f).trim()) { say('Add meg a meccset.'); return; }
    showAi(HF.matchPrompt({ sport: val('sport', f), league: val('league', f), match: val('match', f), kickoff: val('kickoff', f), market: val('market', f), odds: val('odds', f), news: val('news', f) }, state.bets, S()));
  } else if (kind === 'ai-daily') {
    if (!val('list', f).trim()) { say('Másold be a mai kínálatot.'); return; }
    showAi(HF.dailyPrompt(val('list', f), state.bets, S()));
  } else if (kind === 'ai-import') {
    const r = HF.parseLogLine(val('answer', f));
    if (!r) { say('Nem találtam naplósort (dátum | sport | meccs | piac | odds | tét | becsült p | …).'); return; }
    prefill = { date: r.date || HF.today(), sport: r.sport, match: r.match, market: r.market, odds: dec(r.odds), p: pctNum(r.p), stake: r.stake, why: r.why, fromAi: true };
    say('Az AI naplósora átkerült. Ellenőrizd az oddsot és a tétet, mielőtt rögzíted.');
    location.hash = 'tipp';
  } else if (kind === 'settings') {
    const next = HF.cleanSettings(Object.assign({}, state.settings, {
      startBankroll: val('startBankroll', f), evMin: val('evMin', f), kellyFraction: val('kellyFraction', f),
      maxStakePct: val('maxStakePct', f), maxDayPct: val('maxDayPct', f), stopPct: val('stopPct', f),
      depositLimit: val('depositLimit', f), autoCool: f.autoCool.checked,
    }));
    if (!(next.startBankroll > 0)) { say('A kiinduló bankroll legyen pozitív.'); return; }
    state.settings = next; save(); say('Beállítások mentve.'); render();
  }
});

main.addEventListener('click', async (e) => {
  const t = e.target.closest('[data-act]');
  if (!t || t.matches('input')) return;
  const act = t.dataset.act;
  if (act === 'to-tipp') {
    const p = HF.parsePct(val('k-p')), odds = HF.parseOdds(val('k-odds'));
    const d = HF.decide(p, odds, val('k-u'), S());
    const st = HF.stake(p, odds, br().current, S());
    prefill = { odds: dec(odds), p: pctNum(p), uncertainty: val('k-u'), stake: d.verdict === 'FOGADÁS' ? String(st.amount) : '' };
    location.hash = 'tipp';
  } else if (act === 'use-p') {
    const input = $('[name="k-p"]');
    input.value = t.dataset.v.replace('.', ',');
    update();
    input.scrollIntoView({ block: 'center', behavior: 'smooth' });
    input.focus({ preventScroll: true });
    say(`Becsült esély átvéve: ${input.value}%. Korrigáld a friss hírek alapján.`);
  } else if (act === 'quick') {
    const b = state.bets.find((x) => x.id === t.dataset.id);
    if (b && t.dataset.v in HF.RESULTS) { b.result = t.dataset.v; b.updated = Date.now(); save(); FX.haptic(15); say(`Lezárva: ${HF.RESULTS[b.result]}. Írd be a záró oddsot is, ha megvan.`); checkCoolOff(); render(); }
  } else if (act === 'filter-go') {
    filter = t.dataset.v;
    if (view === 'naplo') render();
  } else if (act === 'dup') {
    const b = state.bets.find((x) => x.id === t.dataset.id);
    if (b) { prefill = prefillFrom(b, { odds: '', stake: '', date: HF.today(), book: '' }); location.hash = 'tipp'; say('Másolat: írd be az új oddsot és irodát.'); }
  } else if (act === 'edit') {
    const b = state.bets.find((x) => x.id === t.dataset.id);
    if (b) { prefill = prefillFrom(b, { editId: b.id }); location.hash = 'tipp'; }
  } else if (act === 'cancel-edit') {
    prefill = null; location.hash = 'naplo';
  } else if (act === 'watch-hit') {
    const b = state.bets.find((x) => x.id === t.dataset.id);
    if (b) { prefill = prefillFrom(b, { fromWatch: b.id, odds: '', date: HF.today() }); location.hash = 'tipp'; }
  } else if (act === 'add-leg') {
    const n = main.querySelectorAll('.leg').length;
    if (n < 12) $('#legs').insertAdjacentHTML('beforeend', legRow(n));
  } else if (act === 'use-stake') {
    $('[name="stake"]').value = t.dataset.v; update();
  } else if (act === 'filter') {
    filter = t.dataset.v; render();
  } else if (act === 'del') {
    const b = state.bets.find((x) => x.id === t.dataset.id);
    if (b && confirm(`Törlöd ezt a tételt? (${b.match || 'névtelen'}, ${b.date})`)) {
      state.bets = state.bets.filter((x) => x !== b); state.deleted = [...(state.deleted || []), b.id].slice(-5000); save(); render();
    }
  } else if (act === 'ai-review') {
    if (!state.bets.length) { say('A napló még üres.'); return; }
    showAi(HF.reviewPrompt(state.bets, S()));
  } else if (act === 'ai-week') {
    aiText = HF.weeklyPrompt(state.bets, S());
    if (view === 'ai') showAi(aiText);
    else { location.hash = 'ai'; say('A heti áttekintés promptja kész: másold be a Claude-ba.'); }
  } else if (act === 'ai-system') {
    showAi(HF.systemPrompt(S()));
  } else if (act === 'copy') {
    say((await copyText(aiText)) ? 'A prompt a vágólapon van.' : 'A másolás nem sikerült; jelöld ki a szöveget kézzel.');
  } else if (act === 'pause') {
    const days = +t.dataset.v;
    if (confirm(`${days === 1 ? '24 óra' : days + ' nap'} szünet: addig nem rögzíthetsz fogadást, és nem vonható vissza. Biztos?`)) {
      state.settings.pauseUntil = Math.max(state.settings.pauseUntil || 0, Date.now() + days * 86400000);
      save(); render(); say('Szünet beállítva. Jó döntés.');
    }
  } else if (act === 'new-period') {
    if (state.bets.some((b) => b.kind === 'bet' && b.result === 'fuggo' && (!S().periodFrom || b.created >= S().periodFrom))) { say('Előbb zárd le a függő fogadásokat.'); return; }
    const cur = Math.round(br().current);
    if (!(cur > 0)) { say('A mostani bankroll nem pozitív: adj meg új kiinduló összeget a szabályoknál.'); return; }
    if (confirm(`Új időszak ${ft(cur)} kiinduló bankrollal?`)) {
      state.settings.startBankroll = cur; state.settings.periodFrom = Date.now(); save(); render(); say('Új időszak indult.');
    }
  } else if (act === 'export-json') {
    download(`hidegfej-mentes-${HF.today()}.json`, JSON.stringify(state, null, 1), 'application/json');
  } else if (act === 'export-csv') {
    download(`hidegfej-naplo-${HF.today()}.csv`, '﻿' + HF.toCSV(state.bets), 'text/csv');
  } else if (act === 'wipe') {
    if (confirm('Minden fogadás és beállítás törlődik erről az eszközről. Előtte érdemes menteni. Biztosan törlöd?')) {
      state = { v: 1, settings: HF.cleanSettings({}), bets: [], deleted: [] };
      SYNC.forget();
      try { localStorage.removeItem(KEY); localStorage.removeItem('hidegfej.oddskey'); } catch (err) { /* nincs teendő */ }
      navigate(''); say('Minden adat törölve.');
    }
  }
});

/** Nézetváltás egyetlen kirajzolással: ha a hash változik, a hashchange rajzol (különben a késve érkező
 *  második kirajzolás letörölné, amit közben beírtak); ha nem változik, itt rajzolunk. */
function navigate(hash) {
  if (location.hash.slice(1) === hash) render();
  else location.hash = hash;
}

function download(name, text, type) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement('a');
  a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function importFile(file) {
  if (!file) return;
  if (file.size > 5e6) { say('A fájl túl nagy.'); return; }
  const r = new FileReader();
  r.onload = () => {
    let next;
    try { next = HF.cleanState(String(r.result)); }
    catch (e) { say('Ez a fájl nem Hidegfej-mentés.'); return; }
    if (!(next.settings.startBankroll > 0)) next.settings.startBankroll = state.settings.startBankroll;
    if (confirm(`A mentésben ${next.bets.length} tétel van. A mostani adatok helyére töltsem be?`)) {
      state = next; save(); render(); say('Visszatöltve.');
    }
  };
  r.readAsText(file);
}

window.addEventListener('hashchange', () => { if (location.hash !== '#tipp' && prefill && (prefill.editId || prefill.fromWatch || prefill.fromAi)) prefill = null; FX.transition(render); main.focus({ preventScroll: true }); window.scrollTo(0, 0); });
render();

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('sw.js').then(
    () => { document.getElementById('offline').textContent = 'Offline is használható'; },
    () => { document.getElementById('offline').textContent = ''; },
  );
}
