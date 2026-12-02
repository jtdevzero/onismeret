/* Hidegfej — odds-szerver kliens és felület (a saját Cloudflare Worker, lásd worker/).
   A szerver címe a beállításokban van; a belépőkód külön kulcs alatt, hogy a mentésfájlba ne kerüljön.
   A szerverről jött minden szöveg adat: megjelenítés csak esc()-vel. Az app.js közös függvényeit használja. */
'use strict';
const ODDS_KEY = 'hidegfej.oddskey';
let oddsPick = null; // a kiválasztott ár forrása: { fixtureId, start, bookmaker, marketId, outcomeId }
let oddsUi = { phase: 'idle', fixtures: [], q: '', fixture: null, markets: [], all: false, msg: '' };
let oddsAccount = null;
let oddsBusy = false;
const oddsRoot = document.getElementById('app');

function oddsKeyGet() { try { return localStorage.getItem(ODDS_KEY) || ''; } catch (e) { return ''; } }
function oddsKeySet(v) { try { if (v) localStorage.setItem(ODDS_KEY, v); else localStorage.removeItem(ODDS_KEY); } catch (e) { /* nincs tároló */ } }
const oddsReady = () => !!(S().oddsServer && oddsKeyGet());

function oddsErr(status, d) {
  const code = (d && (d.code || d.error)) || '';
  if (status === 401) return 'Hibás belépőkód.';
  if (status === 403) return 'A szerver nem engedi ezt az oldalt (ALLOWED_ORIGINS).';
  if (code === 'REQUEST_LIMIT_EXCEEDED') return 'Elfogyott az OddsPapi havi kerete; a hónap 1-jén újraindul.';
  if (code === 'RATE_LIMITED' || code === 'rate_limited') return 'Túl gyors egymás utáni kérés. Próbáld újra pár másodperc múlva.';
  if (code === 'RESTRICTED_ACCESS') return 'A csomagod nem tartalmazza ezt a sportot vagy irodát.';
  if (code === 'no_closing_price') return 'Ehhez nincs záró ár (lehet, hogy a meccset még nem játszották le).';
  if (code === 'server_config') return 'A szerveren hiányzik az API-kulcs vagy a belépőkód.';
  if (code === 'odds_not_configured') return 'A szerveren nincs OddsPapi-kulcs: odds nem tölthető be (a szinkron és az értesítések működnek).';
  if (code === 'storage_not_configured') return 'A szerveren nincs adattár (DATA): futtasd újra a telepítő munkafolyamatot.';
  if (code === 'conflict') return 'Közben egy másik eszköz is mentett; újrapróbálom.';
  if (code === 'bad_subscription' || code === 'push_failed') return 'Az értesítés nem küldhető erre az eszközre.';
  if (code === 'sport_unavailable') return 'Ez a sportág nem érhető el a szolgáltatónál.';
  return 'Az odds-szerver hibát jelzett (' + status + ').';
}

async function oddsApi(path, body) {
  const url = S().oddsServer, key = oddsKeyGet();
  if (!url || !key) throw new Error('Állítsd be az odds-szervert a Beállításokban.');
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 15000);
  let r;
  try {
    r = await fetch(url + path, { method: 'POST', headers: { 'content-type': 'application/json', 'x-app-key': key }, body: JSON.stringify(body || {}), signal: ctl.signal, credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store' });
  } catch (e) { throw new Error('Az odds-szerver nem érhető el.'); }
  finally { clearTimeout(timer); }
  let d = {};
  try { d = await r.json(); } catch (e) { d = {}; }
  if (!r.ok) { const err = new Error(oddsErr(r.status, d)); err.status = r.status; err.data = d; throw err; }
  return d && typeof d === 'object' ? d : {};
}

const localDate = (iso) => { const d = new Date(iso); return Number.isNaN(d.getTime()) ? '' : HF.today(d); };
const localTime = (iso) => { const d = new Date(iso); return Number.isNaN(d.getTime()) ? '' : `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
const marketLabel = (m) => (m.line && !String(m.name).includes(String(m.line)) ? `${m.name} (${String(m.line).replace('.', ',')})` : m.name);

/* ---------- Új tipp: odds a szerverről ---------- */
function oddsPanelHtml() {
  if (!oddsReady()) return '<p class="small muted odds-hint">Odds automatikus betöltése: <a href="#beall">odds-szerver beállítása</a>.</p>';
  return `<section class="odds-box" id="odds-box" aria-live="polite">
    <div class="odds-head"><b>Odds a szerverről</b><button type="button" class="btn small" data-oact="fixtures">Meccsek a választott napra</button></div>
    <div id="odds-body">${oddsBodyHtml()}</div>
  </section>`;
}
function oddsBodyHtml() {
  const u = oddsUi;
  if (u.phase === 'loading') return `<div class="skeleton" role="status"><span class="sr-only">${esc(u.msg || 'Betöltés…')}</span><i></i><i></i><i></i></div>`;
  if (u.phase === 'error') return `<p class="alert bad">${esc(u.msg)}</p>`;
  if (u.phase === 'fixtures') {
    const q = u.q.trim().toLowerCase();
    const list = u.fixtures.filter((f) => !q || `${f.home} ${f.away} ${f.tournament} ${f.category}`.toLowerCase().includes(q)).slice(0, 40);
    return `<label>Keresés<input name="odds-q" type="search" autocomplete="off" value="${esc(u.q)}" placeholder="csapat vagy bajnokság"></label>
      <ul class="fx-list">${list.map((f) => `<li><button type="button" class="fx" data-oact="fixture" data-id="${esc(f.id)}"><span>${esc(f.home)} – ${esc(f.away)}</span><span class="small muted">${esc(localTime(f.start))} · ${esc(f.tournament)}${f.category ? ', ' + esc(f.category) : ''}</span></button></li>`).join('') || '<li class="small muted">Nincs találat.</li>'}</ul>
      <p class="small muted">${u.fixtures.length} meccs ezen a napon.</p>`;
  }
  if (u.phase === 'odds' && u.fixture) {
    const ms = u.all ? u.markets : u.markets.slice(0, 8);
    const block = (m) => `<div class="mk"><div class="mk-name">${esc(marketLabel(m))}</div><div class="mk-out">${m.outcomes.map((o) => {
        const top = Math.max(...Object.values(o.prices));
        return `<div class="oc"><span class="oc-name">${esc(o.name)}</span><span class="oc-prices">${Object.entries(o.prices).map(([bm, p]) =>
          `<button type="button" class="price${p === top && Object.keys(o.prices).length > 1 ? ' best' : ''}" data-oact="pick" data-m="${m.marketId}" data-o="${o.outcomeId}" data-bm="${esc(bm)}" title="${esc(bm)}"><span class="small">${esc(bm)}</span> <b>${esc(dec(p))}</b></button>`).join('')}</span></div>`;
      }).join('')}</div></div>`;
    return `<div class="fx-sel"><b>${esc(u.fixture.home)} – ${esc(u.fixture.away)}</b><span class="small muted">${esc(localDate(u.fixture.start))} ${esc(localTime(u.fixture.start))} · ${esc(u.fixture.tournament)}</span>
      <button type="button" class="link" data-oact="back">Másik meccs</button></div>
      ${u.markets.length ? ms.map(block).join('') : '<p class="small muted">Ehhez a meccshez a választott irodáknál most nincs ár.</p>'}
      ${u.markets.length > 8 ? `<button type="button" class="link" data-oact="all">${u.all ? 'Kevesebb piac' : `Összes piac (${u.markets.length})`}</button>` : ''}
      <p class="small muted">Koppints egy árra: kitölti az űrlapot. A legjobb ár ki van emelve. Az odds pillanatkép: fogadás előtt nézd meg az irodánál is.</p>`;
  }
  return '<p class="small muted">Válaszd ki a sportágat és a dátumot lent, majd töltsd be a meccseket.</p>';
}
function oddsRedraw() { const b = document.getElementById('odds-body'); if (b) b.innerHTML = oddsBodyHtml(); }

async function oddsLoadFixtures() {
  const sport = val('sport'), date = val('date') || HF.today();
  if (!['foci', 'tenisz', 'kosar'].includes(sport)) { oddsUi = { ...oddsUi, phase: 'error', msg: 'Szerverről foci, tenisz és kosárlabda tölthető be.' }; oddsRedraw(); return; }
  oddsUi = { ...oddsUi, phase: 'loading', msg: 'Meccsek betöltése…' }; oddsRedraw();
  try {
    const d = await oddsApi('/fixtures', { sport, date, bookmaker: S().bookmakers[0] || '' });
    oddsUi = { ...oddsUi, phase: 'fixtures', fixtures: Array.isArray(d.fixtures) ? d.fixtures : [], q: '' };
  } catch (e) { oddsUi = { ...oddsUi, phase: 'error', msg: e.message }; }
  oddsRedraw();
}
async function oddsLoadFixture(id) {
  oddsUi = { ...oddsUi, phase: 'loading', msg: 'Oddsok betöltése…' }; oddsRedraw();
  try {
    const d = await oddsApi('/odds', { fixtureId: id, bookmakers: S().bookmakers });
    const markets = (Array.isArray(d.markets) ? d.markets : []).filter((m) => m && Array.isArray(m.outcomes) && m.outcomes.length);
    oddsUi = { ...oddsUi, phase: 'odds', fixture: d.fixture || { id }, markets, all: false };
  } catch (e) { oddsUi = { ...oddsUi, phase: 'error', msg: e.message }; }
  oddsRedraw();
}
function oddsApplyPick(mid, oid, bm) {
  const f = oddsUi.fixture, m = oddsUi.markets.find((x) => x.marketId === mid), o = m && m.outcomes.find((x) => x.outcomeId === oid);
  const price = o && o.prices[bm];
  if (!f || !o || !(price > 1)) return;
  const set = (name, v) => { const el = main.querySelector(`[name="${name}"]`); if (el && v !== undefined && v !== '') el.value = v; };
  set('match', `${f.home} – ${f.away}`.slice(0, 120));
  set('league', String(f.tournament || '').slice(0, 80));
  set('date', localDate(f.start));
  set('time', localTime(f.start));
  const mk = main.querySelector('[name="market"]'), label = marketLabel(m).slice(0, 60);
  if (mk) { if (![...mk.options].some((x) => x.value === label)) mk.add(new Option(label, label), 0); mk.value = label; }
  set('pick', String(o.name).slice(0, 80));
  set('book', bm.slice(0, 40));
  set('odds', dec(price));
  oddsPick = { fixtureId: f.id, start: f.start, bookmaker: bm, marketId: mid, outcomeId: oid };
  update();
  say(`Kitöltve: ${o.name} @ ${dec(price)} (${bm}). Most írd be a saját becslésedet.`);
  const p = main.querySelector('[name="p"]'); if (p) p.focus();
}
/** A rögzítendő tételhez: a kiválasztott ár forrása, szerkesztésnél a régi megmarad. */
function oddsSource(old) {
  if (oddsPick) return { ...oddsPick };
  if (old) return { fixtureId: old.fixtureId, start: old.start, bookmaker: old.bookmaker, marketId: old.marketId, outcomeId: old.outcomeId };
  return {};
}

/* ---------- Napló: záró odds és várólista ---------- */
const closingDue = (b) => b.kind === 'bet' && b.fixtureId && b.bookmaker && b.marketId && b.outcomeId && b.start && !HF.isOdds(b.closeOdds) && Date.parse(b.start) < Date.now() - 2.5 * 3600 * 1000;
function oddsBetTools(b) {
  if (!oddsReady() || !closingDue(b)) return '';
  return `<div class="actions"><button class="btn" type="button" data-oact="closing" data-id="${esc(b.id)}">Záró odds betöltése</button></div>`;
}
function oddsWatchTools(b) {
  if (!oddsReady() || !b.fixtureId || !b.marketId || !b.outcomeId) return '';
  return `<div class="actions"><button class="btn" type="button" data-oact="watch-check" data-id="${esc(b.id)}">Odds ellenőrzése most</button></div>`;
}
function oddsBulkTools() {
  if (!oddsReady()) return '';
  const n = state.bets.filter(closingDue).length;
  return n > 1 ? `<div class="actions"><button class="btn" type="button" data-oact="closing-all">Záró oddsok betöltése (${n})</button></div>` : '';
}
async function oddsClosing(b) {
  const d = await oddsApi('/closing', { fixtureId: b.fixtureId, bookmaker: b.bookmaker, marketId: b.marketId, outcomeId: b.outcomeId, start: b.start });
  if (!(HF.isOdds(d.price))) throw new Error('A szerver érvénytelen árat adott.');
  b.closeOdds = Math.round(d.price * 1000) / 1000;
  b.updated = Date.now();
  save();
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/* ---------- Beállítások ---------- */
function oddsSettingsHtml() {
  const s = S(), key = oddsKeyGet();
  const acc = oddsAccount;
  const bms = acc ? acc.bookmakers : s.bookmakers;
  return `<form class="panel" data-form="odds-settings">
  <h2>Odds-szerver</h2>
  <p class="small muted">A saját Cloudflare Workered (<code>fogadas/worker</code>) adja az oddsokat az OddsPapi-ból; az API-kulcs ott van, ide csak a szerver címe és a belépőkód kell. Telepítés: a repó Actions fülén a „Hidegfej odds-szerver telepítése” munkafolyamat.</p>
  ${field('Szerver címe', 'oddsServer', `type="url" inputmode="url" autocomplete="off" spellcheck="false" placeholder="https://hidegfej-odds.fiokod.workers.dev" value="${esc(s.oddsServer)}"`)}
  ${field('Belépőkód', 'oddsKey', `type="password" autocomplete="off" value="${esc(key)}"`, 'Csak ezen az eszközön tárolódik, a mentésfájlba nem kerül.')}
  <div class="actions"><button class="btn primary" type="submit">Mentés és kapcsolat ellenőrzése</button>${s.oddsServer || key ? '<button class="btn" type="button" data-oact="disconnect">Kapcsolat törlése</button>' : ''}</div>
  ${acc ? `<p class="small">Kapcsolat rendben. Felhasznált kérés ebben a hónapban: <b>${acc.requestCount ?? '–'}</b> / ${acc.requestLimit ?? '–'}.</p>` : ''}
  ${bms.length ? `<fieldset class="bms"><legend>Irodák (legfeljebb 3; az első szűri a meccslistát)</legend>${bms.map((b) => `<label class="check"><input type="checkbox" name="bm" value="${esc(b)}"${s.bookmakers.includes(b) ? ' checked' : ''}> <span>${esc(b)}</span></label>`).join('')}</fieldset>` : ''}
  </form>`;
}

/* ---------- események ---------- */
oddsRoot.addEventListener('click', async (e) => {
  const t = e.target.closest('[data-oact]');
  if (!t) return;
  const act = t.dataset.oact;
  if (act === 'fixtures') return oddsLoadFixtures();
  if (act === 'fixture') return oddsLoadFixture(t.dataset.id);
  if (act === 'back') { oddsUi = { ...oddsUi, phase: oddsUi.fixtures.length ? 'fixtures' : 'idle' }; return oddsRedraw(); }
  if (act === 'all') { oddsUi = { ...oddsUi, all: !oddsUi.all }; return oddsRedraw(); }
  if (act === 'pick') return oddsApplyPick(+t.dataset.m, +t.dataset.o, t.dataset.bm);
  if (act === 'disconnect') {
    if (!confirm('Törlöd az odds-szerver címét és a belépőkódot erről az eszközről?')) return;
    state.settings.oddsServer = ''; state.settings.bookmakers = []; oddsKeySet(''); oddsAccount = null; save(); render(); say('Kapcsolat törölve.');
    return;
  }
  if (oddsBusy) { say('Egy odds-kérés már folyamatban van.'); return; }
  oddsBusy = true;
  try {
    if (act === 'closing') {
      const b = state.bets.find((x) => x.id === t.dataset.id);
      if (b) { await oddsClosing(b); say(`Záró odds: ${dec(b.closeOdds)}.`); render(); }
    } else if (act === 'closing-all') {
      const due = state.bets.filter(closingDue);
      let ok = 0;
      for (let i = 0; i < due.length; i++) {
        say(`Záró oddsok betöltése: ${i + 1} / ${due.length}…`);
        try { await oddsClosing(due[i]); ok++; } catch (err) { if (/keret/.test(err.message)) { say(err.message); break; } }
        if (i < due.length - 1) await wait(5500); // a szolgáltató ártörténet-végpontja 5 másodpercenként egy hívást enged
      }
      render(); say(`${ok} záró odds betöltve${ok < due.length ? `, ${due.length - ok} nem sikerült` : ''}.`);
    } else if (act === 'watch-check') {
      const b = state.bets.find((x) => x.id === t.dataset.id);
      if (!b) return;
      const d = await oddsApi('/odds', { fixtureId: b.fixtureId, bookmakers: S().bookmakers });
      const m = (d.markets || []).find((x) => x.marketId === b.marketId), o = m && m.outcomes.find((x) => x.outcomeId === b.outcomeId);
      const entries = o ? Object.entries(o.prices).filter(([, p]) => p > 1) : [];
      if (!entries.length) { say('Ehhez a kimenetelhez most nincs ár.'); return; }
      const [bm, best] = entries.sort((x, y) => y[1] - x[1])[0];
      if (best >= b.target) {
        say(`Elérte a célt: ${dec(best)} (${bm}), cél ${dec(b.target)}.`);
        prefill = prefillFrom(b, { fromWatch: b.id, odds: dec(best), book: bm, date: HF.today() });
        location.hash = 'tipp';
        oddsPick = { fixtureId: b.fixtureId, start: b.start, bookmaker: bm, marketId: b.marketId, outcomeId: b.outcomeId };
      } else say(`Még nem: a legjobb ár ${dec(best)} (${bm}), a cél ${dec(b.target)}.`);
    }
  } catch (err) { say(err.message); }
  finally { oddsBusy = false; }
});

oddsRoot.addEventListener('input', (e) => {
  if (e.target.name === 'odds-q') {
    oddsUi = { ...oddsUi, q: e.target.value };
    const pos = e.target.selectionStart;
    oddsRedraw();
    const q = main.querySelector('[name="odds-q"]');
    if (q) { q.focus(); try { q.setSelectionRange(pos, pos); } catch (err) { /* nincs kijelölés */ } }
  }
});

oddsRoot.addEventListener('change', (e) => {
  const t = e.target;
  if (t.name === 'bm') {
    const chosen = [...main.querySelectorAll('[name="bm"]:checked')].map((x) => x.value);
    if (chosen.length > 3) { t.checked = false; say('Legfeljebb 3 iroda választható.'); return; }
    state.settings.bookmakers = HF.cleanSettings({ ...state.settings, bookmakers: chosen }).bookmakers;
    save(); say('Irodák mentve.');
  }
});

oddsRoot.addEventListener('submit', async (e) => {
  const f = e.target;
  if (f.dataset.form !== 'odds-settings') return;
  e.preventDefault();
  const raw = val('oddsServer', f).trim(), key = val('oddsKey', f).trim();
  const url = HF.validServer(raw);
  if (!url) { say('Érvényes HTTPS workers.dev címet adj meg (pl. https://hidegfej-odds.fiokod.workers.dev).'); return; }
  if (key.length < 8) { say('A belépőkód legalább 8 karakter.'); return; }
  state.settings.oddsServer = url; oddsKeySet(key); save();
  say('Kapcsolat ellenőrzése…');
  try {
    const a = await oddsApi('/account', {});
    oddsAccount = { bookmakers: (Array.isArray(a.bookmakers) ? a.bookmakers : []).filter((b) => HF.SLUG_RE.test(b)), requestLimit: Number.isFinite(a.requestLimit) ? a.requestLimit : null, requestCount: Number.isFinite(a.requestCount) ? a.requestCount : null };
    if (!state.settings.bookmakers.length) state.settings.bookmakers = oddsAccount.bookmakers.slice(0, 1);
    state.settings.bookmakers = state.settings.bookmakers.filter((b) => oddsAccount.bookmakers.includes(b));
    save(); render(); say('Kapcsolat rendben. Válaszd ki az irodákat.');
  } catch (err) { oddsAccount = null; render(); say(err.message); }
});

window.addEventListener('hashchange', () => {
  if (location.hash !== '#tipp') { oddsPick = null; oddsUi = { phase: 'idle', fixtures: [], q: '', fixture: null, markets: [], all: false, msg: '' }; }
});
