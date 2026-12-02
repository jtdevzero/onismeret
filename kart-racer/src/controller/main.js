// Telefonos kontroller: csatlakozás a TV-hez, karakterválasztás, mozgásvezérlés vagy érintés, rezgés.
import { CHARACTERS, characterById } from '../shared/characters.js';
import { createClientNet, normalizeCode } from '../shared/net.js';
import * as cfg from '../shared/config.js';
import { MotionCore, bindMotion, requestMotionPermission, isIOS } from './sensors.js';

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const params = new URLSearchParams(location.search);
const TRANSPORT = params.get('net') === 'local' ? 'local' : 'peer';
const store = {
  get(k, d) { try { const v = localStorage.getItem(`kr.${k}`); return v === null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem(`kr.${k}`, JSON.stringify(v)); } catch { /* privát mód */ } },
};

if ('serviceWorker' in navigator) navigator.serviceWorker.register('../sw.js', { scope: '../' }).catch(() => {});

const ITEM_ICON = {
  bomb: '<svg viewBox="0 0 40 40"><circle cx="18" cy="23" r="13" fill="#0f172a"/><circle cx="13" cy="18" r="4" fill="#64748b"/><path d="M26 12 l6 -6" stroke="#a16207" stroke-width="3"/><circle cx="33" cy="5" r="3" fill="#f97316"/></svg>',
  oil: '<svg viewBox="0 0 40 40"><path d="M20 4 C28 16 32 22 32 27 a12 12 0 0 1 -24 0 C8 22 12 16 20 4z" fill="#1e293b"/><ellipse cx="15" cy="26" rx="3" ry="5" fill="#475569"/></svg>',
  nitro: '<svg viewBox="0 0 40 40"><rect x="10" y="9" width="20" height="27" rx="5" fill="#e11d48"/><rect x="15" y="4" width="10" height="6" rx="2" fill="#94a3b8"/><path d="M21 13 l-6 11 h5 l-2 9 l7 -12 h-5 z" fill="#facc15"/></svg>',
};

// ---------- Állapot ----------
// Játékosazonosító laponként (sessionStorage): újratöltés vagy kapcsolatszakadás után ugyanazt a helyet kapja vissza
const cid = (() => {
  try {
    let id = sessionStorage.getItem('kr.cid');
    if (!id) { id = Math.random().toString(36).slice(2) + Date.now().toString(36); sessionStorage.setItem('kr.cid', id); }
    return id;
  } catch { return Math.random().toString(36).slice(2); }
})();
const prefs = {
  mode: store.get('mode', 'motion'),      // motion | mixed | touch
  autogas: store.get('autogas', false),
  sens: store.get('sens', 1),
  invert: store.get('invert', false),
  flipPush: store.get('flipPush', false),
};
const S = {
  net: null, slot: -1, color: '#1d4ed8', leader: false, phase: 'lobby', lobby: null, myChar: null, ready: false,
  gas: false, brake: false, driftBtn: false, driftGesture: false, touchSteer: 0, calibrated: false,
  motionOk: false, centerSince: 0, hud: null,
};
const core = new MotionCore(cfg.SENSORS, { pushSign: (isIOS() ? 1 : -1) * (prefs.flipPush ? -1 : 1), invert: prefs.invert });
core.sensitivity = prefs.sens;

const show = name => { document.body.dataset.screen = name; };
const vibrate = ms => { try { navigator.vibrate && navigator.vibrate(ms); } catch { /* nem támogatott */ } };

// ---------- Csatlakozás ----------
$('name').value = store.get('name', '');
$('room').value = normalizeCode(params.get('room') || store.get('room', ''));
$('room').addEventListener('input', e => { e.target.value = normalizeCode(e.target.value); });

let wakeLock = null;
async function keepAwake() {
  try { if ('wakeLock' in navigator) wakeLock = await navigator.wakeLock.request('screen'); } catch { /* nem támogatott */ }
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && S.net) keepAwake(); });

$('join-btn').addEventListener('click', async () => {
  const name = $('name').value.trim().slice(0, 14) || 'Játékos';
  const code = normalizeCode($('room').value);
  if (code.length !== 4) { setMsg('join-msg', 'Írd be a TV-n látható 4 betűs kódot.', true); return; }
  store.set('name', name);
  store.set('room', code);
  // Mozgásérzékelő engedélye: iOS-en csak gombnyomásra kérhető
  S.motionOk = await requestMotionPermission();
  if (!S.motionOk && prefs.mode !== 'touch') { prefs.mode = 'touch'; store.set('mode', 'touch'); }
  bindMotion(core, onGesture, () => { S.motionOk = true; });
  keepAwake();
  connect(code, name);
});

function setMsg(id, text, err = false) { const el = $(id); el.textContent = text; el.classList.toggle('err', err); }

function connect(code, name) {
  if (S.net) S.net.close();
  setMsg('join-msg', 'Kapcsolódás a TV-hez…');
  let net;
  try { net = createClientNet({ code, transport: TRANSPORT, prefix: cfg.NET.peerPrefix }); }
  catch (err) { setMsg('join-msg', err.message, true); return; }
  S.net = net;
  net.on('status', (s, type) => {
    const conn = $('conn');
    if (s === 'open') {
      net.send({ t: 'hello', cid, name });
      conn.textContent = 'kapcsolódva'; conn.classList.remove('off');
    } else if (s === 'notfound') {
      setMsg('join-msg', `Nem találom a(z) ${code} szobát. Biztos jó a kód, és nyitva van a játék a TV-n?`, true);
      conn.textContent = 'keresem a TV-t…'; conn.classList.add('off');
    } else if (s === 'reconnecting') {
      conn.textContent = 'újrakapcsolódás…'; conn.classList.add('off');
    } else if (s === 'error') {
      setMsg('join-msg', `Kapcsolódási hiba (${type || 'ismeretlen'}).`, true);
    }
  });
  net.on('message', onMessage);
}

// ---------- Üzenetek a TV-től ----------
function onMessage(m) {
  if (!m || typeof m !== 'object') return;
  switch (m.t) {
    case 'welcome':
      S.slot = m.slot; S.color = m.color; S.leader = !!m.leader;
      document.documentElement.style.setProperty('--pc', m.color);
      $('me-name').textContent = $('name').value.trim() || 'Játékos';
      setMsg('join-msg', '');
      if (S.phase === 'lobby') show('lobby');
      break;
    case 'lobby':
      S.lobby = m;
      renderLobby();
      break;
    case 'phase':
      S.phase = m.phase;
      if (m.phase === 'lobby') { S.ready = false; show('lobby'); renderLobby(); }
      else if (m.phase === 'countdown' || m.phase === 'race') enterPad();
      else if (m.phase === 'results') show('results');
      break;
    case 'hud': S.hud = m; renderHud(); break;
    case 'rumble': vibrate(Math.min(400, m.ms | 0)); if (!navigator.vibrate) flash(); break;
    case 'results': renderResults(m.list || []); break;
    case 'full':
      show('full');
      setMsg('full-msg', m.phase && m.phase !== 'lobby' ? 'Épp verseny zajlik. A futam végén a lobbiban tudsz csatlakozni.' : 'A szoba megtelt (4 játékos).');
      break;
    default:
  }
}
function flash() { document.body.classList.remove('flash'); void document.body.offsetWidth; document.body.classList.add('flash'); }

// ---------- Lobby ----------
function renderLobby() {
  const L = S.lobby;
  if (!L) return;
  const me = L.players.find(p => p.slot === S.slot);
  S.leader = L.leader === S.slot;
  S.myChar = me ? me.char : null;
  S.ready = me ? me.ready : false;
  $('me-dot').style.background = S.color;
  renderPickHero(S.myChar);
  $('chars').innerHTML = CHARACTERS.map(c => {
    const taken = L.taken.includes(c.id) && c.id !== S.myChar;
    return `<button type="button" class="char ${c.id === S.myChar ? 'sel' : ''} ${taken ? 'taken' : ''}" data-id="${c.id}" ${taken ? 'disabled' : ''} style="--cc:${c.colors.body}">
      <span class="tile"><img src="${portrait(c.id)}" alt="" loading="lazy"></span><b>${esc(c.name)}</b><span class="wc">${esc(c.weightClass)}</span></button>`;
  }).join('');
  $('ready-btn').textContent = S.ready ? 'Kész ✓' : 'Kész vagyok';
  $('ready-btn').classList.toggle('on', S.ready);
  $('leader-box').hidden = !S.leader;
  document.querySelectorAll('#difficulty button').forEach(b => b.classList.toggle('on', b.dataset.v === L.settings.difficulty));
  document.querySelectorAll('#gmode button').forEach(b => b.classList.toggle('on', b.dataset.v === L.settings.mode));
  $('ai-toggle').checked = !!L.settings.ai;
  $('music-toggle').checked = !!L.settings.music;
  $('race-opts').hidden = L.settings.mode !== 'race';
  const fmt = t => { if (!t) return ''; const m = Math.floor(t / 60); return `${m}:${(t - m * 60).toFixed(2).padStart(5, '0')}`; };
  $('tracks').innerHTML = (L.tracks || []).map(t => `<button type="button" class="track-card ${t.id === L.settings.track ? 'sel' : ''}" data-id="${esc(t.id)}" data-theme="${esc(t.theme)}"><b>${esc(t.name)}</b><span>${esc(t.desc)}</span>${t.record && t.record.total ? `<span>Rekord: ${fmt(t.record.total)} (${esc(t.record.totalBy)})</span>` : ''}</button>`).join('');
  setMsg('lobby-msg', S.leader ? 'Ha mindenki kész, indíthatod a versenyt.' : 'Várjuk, hogy a házigazda elindítsa a versenyt.');
  $('others').innerHTML = L.players.filter(p => p.slot !== S.slot).map(p => `<li><img src="${portrait(p.char)}" alt=""><span class="dot" style="background:${p.color}"></span><b>${esc(p.name)}</b> · ${esc(characterById(p.char).name)}${p.ready ? ' ✓' : ''}</li>`).join('');
}
const portrait = id => `../assets/portraits/${encodeURIComponent(id || 'nyx')}.webp`;
function renderPickHero(id) {
  const c = characterById(id || CHARACTERS[0].id);
  const bar = (label, v) => `<div class="stat">${label}<span class="bar2"><i style="width:${Math.max(8, Math.round(((v - 0.82) / 0.3) * 100))}%"></i></span></div>`;
  const el = $('pick-hero');
  el.style.setProperty('--cc', c.colors.body);
  el.innerHTML = `<img src="${portrait(c.id)}" alt=""><div><b>${esc(c.name)}</b><span>${esc(c.tagline)}</span><span class="chip">${esc(c.weightClass)}</span>
    <div class="stats">${bar('Végsebesség', c.stats.speed)}${bar('Gyorsulás', c.stats.accel)}${bar('Tapadás', c.stats.grip)}</div></div>`;
}
$('chars').addEventListener('click', e => {
  const b = e.target.closest('.char');
  if (b && !b.disabled && S.net) S.net.send({ t: 'pick', char: b.dataset.id });
});
$('ready-btn').addEventListener('click', () => S.net && S.net.send({ t: 'ready', v: !S.ready }));
$('difficulty').addEventListener('click', e => { const b = e.target.closest('button'); if (b && S.net) S.net.send({ t: 'settings', difficulty: b.dataset.v }); });
$('ai-toggle').addEventListener('change', e => S.net && S.net.send({ t: 'settings', ai: e.target.checked }));
$('music-toggle').addEventListener('change', e => S.net && S.net.send({ t: 'settings', music: e.target.checked }));
$('gmode').addEventListener('click', e => { const b = e.target.closest('button'); if (b && S.net) S.net.send({ t: 'settings', mode: b.dataset.v }); });
$('tracks').addEventListener('click', e => { const b = e.target.closest('.track-card'); if (b && S.net) S.net.send({ t: 'settings', track: b.dataset.id }); });
$('start-btn').addEventListener('click', () => S.net && S.net.send({ t: 'start' }));

// ---------- Kontroller ----------
async function enterPad() {
  show('pad');
  applyMode();
  try {
    if (!document.fullscreenElement && document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen();
    if (screen.orientation && screen.orientation.lock) await screen.orientation.lock('landscape');
  } catch { /* nem minden böngésző engedi */ }
  if (prefs.mode !== 'touch' && !S.calibrated) $('calib').hidden = false;
}

function applyMode() {
  document.body.classList.toggle('touch-mode', prefs.mode === 'touch');
  document.querySelectorAll('#mode button').forEach(b => b.classList.toggle('on', b.dataset.v === prefs.mode));
  $('mode-help').textContent = {
    motion: 'Kormányzás döntéssel; felrántás = ugrás és drift, előre lökés / hátra rántás = tárgy. A gombok is működnek.',
    mixed: 'Kormányzás döntéssel, minden más gombokkal (mozdulatok nélkül).',
    touch: 'Kormányzás a bal oldali csúszkával, mozgásérzékelő nélkül.',
  }[prefs.mode];
  $('h-hint').textContent = prefs.mode === 'touch' ? 'Húzd a bal oldali csúszkát a kormányzáshoz' : S.motionOk ? 'Döntsd a telefont, mint egy kormányt' : 'A mozgásérzékelő nem elérhető: válts Érintés módra';
  $('autogas').checked = prefs.autogas;
  $('sens').value = prefs.sens;
  $('invert').checked = prefs.invert;
  $('flip-push').checked = prefs.flipPush;
  $('gas').textContent = prefs.autogas ? 'GÁZ (auto)' : 'GÁZ';
}

$('calib-ok').addEventListener('click', () => { core.calibrate(); S.calibrated = true; $('calib').hidden = true; vibrate(30); });
$('recal').addEventListener('click', () => { $('calib').hidden = false; });
$('settings-btn').addEventListener('click', () => { $('settings').hidden = false; });
$('settings-ok').addEventListener('click', () => { $('settings').hidden = true; if (prefs.mode !== 'touch' && !S.calibrated) $('calib').hidden = false; });
$('mode').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; prefs.mode = b.dataset.v; store.set('mode', prefs.mode); applyMode(); });
$('autogas').addEventListener('change', e => { prefs.autogas = e.target.checked; store.set('autogas', prefs.autogas); applyMode(); });
$('sens').addEventListener('input', e => { prefs.sens = +e.target.value; core.sensitivity = prefs.sens; store.set('sens', prefs.sens); });
$('invert').addEventListener('change', e => { prefs.invert = e.target.checked; core.invert = prefs.invert; store.set('invert', prefs.invert); });
$('flip-push').addEventListener('change', e => { prefs.flipPush = e.target.checked; core.pushSign = (isIOS() ? 1 : -1) * (prefs.flipPush ? -1 : 1); store.set('flipPush', prefs.flipPush); });

// Nyomva tartható gombok (több ujjal egyszerre is)
function holdButton(el, onChange) {
  const active = new Set();
  const set = () => { const v = active.size > 0; el.classList.toggle('down', v); onChange(v); };
  el.addEventListener('pointerdown', e => { e.preventDefault(); el.setPointerCapture(e.pointerId); active.add(e.pointerId); set(); vibrate(8); });
  const up = e => { active.delete(e.pointerId); set(); };
  el.addEventListener('pointerup', up);
  el.addEventListener('pointercancel', up);
  el.addEventListener('lostpointercapture', up);
  el.addEventListener('contextmenu', e => e.preventDefault());
}
holdButton($('gas'), v => { S.gas = v; });
holdButton($('brake'), v => { S.brake = v; });
holdButton($('drift'), v => { S.driftBtn = v; });
holdButton($('item'), v => { if (v && S.net) S.net.send({ t: 'item', dir: 'auto' }); });

// Érintéses kormánycsúszka
const zone = $('steer-zone'), knob = zone.querySelector('.knob');
let steerPointer = null;
const steerFrom = e => {
  const r = zone.getBoundingClientRect();
  S.touchSteer = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width - 0.5) * 2.4));
  knob.style.transform = `translateX(${S.touchSteer * (r.width / 2 - 40)}px)`;
};
zone.addEventListener('pointerdown', e => { e.preventDefault(); zone.setPointerCapture(e.pointerId); steerPointer = e.pointerId; steerFrom(e); });
zone.addEventListener('pointermove', e => { if (e.pointerId === steerPointer) steerFrom(e); });
const steerEnd = e => { if (e.pointerId === steerPointer) { steerPointer = null; S.touchSteer = 0; knob.style.transform = ''; } };
zone.addEventListener('pointerup', steerEnd);
zone.addEventListener('pointercancel', steerEnd);

// Gesztusok (csak Mozgás módban)
function onGesture(g) {
  if (document.body.dataset.screen !== 'pad' || prefs.mode !== 'motion' || !$('calib').hidden) return;
  if (g === 'up') { S.driftGesture = true; S.centerSince = 0; vibrate(25); }
  else if (g === 'forward' || g === 'back') { if (S.net) S.net.send({ t: 'item', dir: g }); vibrate(20); }
}

function currentSteer() {
  if (prefs.mode === 'touch' || !S.motionOk) return S.touchSteer;
  return core.steer;
}

// Bemenet küldése fix ütemben
setInterval(() => {
  if (!S.net || !S.net.open || document.body.dataset.screen !== 'pad') return;
  const steer = currentSteer();
  // Mozgás módban a felrántással indított drift addig tart, amíg a kormány vissza nem tér középre
  const now = performance.now() / 1000;
  if (S.driftGesture) {
    if (Math.abs(steer) < cfg.SENSORS.driftReleaseSteer) { if (!S.centerSince) S.centerSince = now; else if (now - S.centerSince > cfg.SENSORS.driftReleaseTime) S.driftGesture = false; }
    else S.centerSince = 0;
  }
  const gas = prefs.autogas ? !S.brake : S.gas;
  S.net.send({ t: 'in', s: Math.round(steer * 100) / 100, g: gas ? 1 : 0, b: S.brake ? 1 : 0, d: S.driftBtn || S.driftGesture ? 1 : 0 });
  $('wheel').style.transform = `rotate(${steer * 90}deg)`;
}, 1000 / cfg.NET.inputHz);

function renderHud() {
  const h = S.hud;
  if (!h) return;
  $('h-place').textContent = `${h.place}/${h.total}`;
  $('h-lap').textContent = h.finished ? 'Célba értél!' : `Kör ${h.lap}/${h.laps}`;
  $('h-item').innerHTML = h.rolling ? '<span class="roll"></span>' : h.item ? ITEM_ICON[h.item] || '' : '';
  $('wheel').classList.toggle('drift1', h.drift === 1);
  $('wheel').classList.toggle('drift2', h.drift === 2);
}

function renderResults(list) {
  const meName = $('name').value.trim() || 'Játékos';
  $('res-list').innerHTML = list.map(r => `<li class="${r.human && r.name === meName ? 'me' : ''}"><span><img src="${portrait(r.char)}" alt="">${r.place}. ${esc(r.name)}</span><span>${esc(r.timeText || '–')}</span></li>`).join('');
  $('res-leader').hidden = !S.leader;
  setMsg('res-msg', S.leader ? '' : 'A házigazda indíthat visszavágót.');
}
$('rematch').addEventListener('click', () => S.net && S.net.send({ t: 'rematch' }));
$('to-lobby').addEventListener('click', () => S.net && S.net.send({ t: 'menu' }));
$('retry').addEventListener('click', () => { show('join'); });

// Tesztekhez: a bemenet kívülről is állítható (érintés mód nélkül, böngészős tesztben)
window.__ctrl = {
  S, prefs, core,
  join: (name, code) => { $('name').value = name; $('room').value = code; $('join-btn').click(); },
  setTouch: (steer, gas, drift = false) => { prefs.mode = 'touch'; S.motionOk = false; S.touchSteer = steer; S.gas = !!gas; S.driftBtn = !!drift; },
  item: dir => S.net && S.net.send({ t: 'item', dir }),
};
