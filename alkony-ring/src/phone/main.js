// Alkony-ring – telefonos kontroller. A telefon csak bemenetet küld; a szabályokról a gép (TV) dönt.
import * as cfg from '../config.js';
import { CHARACTERS } from '../game/characters.js';
import { createClientNet, normalizeCode } from '../net/net.js';
import { MotionCore, bindMotion, requestMotionPermission, isIOS } from './sensors.js';

const $ = id => document.getElementById(id);
const params = new URLSearchParams(location.search);
const transport = params.get('net') === 'local' ? 'local' : 'peer';
const mem = {
  get(k) { try { return localStorage.getItem('alkony.phone.' + k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem('alkony.phone.' + k, v); } catch { /* privát mód */ } },
};
let cid = mem.get('cid');
if (!cid || !/^[a-z0-9]{6,24}$/.test(cid)) { cid = Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4); mem.set('cid', cid); }

// ---------- Csatlakozó képernyő ----------
const nameEl = $('name'), roomEl = $('room'), charEl = $('char'), msgEl = $('join-msg');
for (const c of CHARACTERS) { const o = document.createElement('option'); o.value = c.id; o.textContent = `${c.name} – ${c.tagline}`; charEl.append(o); }
nameEl.value = mem.get('name') || '';
roomEl.value = normalizeCode(params.get('r') || mem.get('room') || '');
if (CHARACTERS.some(c => c.id === mem.get('char'))) charEl.value = mem.get('char');
roomEl.addEventListener('input', () => { roomEl.value = normalizeCode(roomEl.value); });

let net = null, joined = false, hostState = { screen: 'menu', paused: false };
const state = { s: 0, th: 0, br: 0, d: false, it: false };
let tilt = false, motion = null, sendTimer = null;

$('join-btn').addEventListener('click', async () => {
  const code = normalizeCode(roomEl.value);
  if (code.length !== 4) { msgEl.textContent = 'A szobakód négy betű – a nagy képernyőn látod.'; return; }
  mem.set('name', nameEl.value.trim()); mem.set('room', code); mem.set('char', charEl.value);
  msgEl.textContent = 'Kapcsolódás…';
  // mozgásérzékelő: iOS-en csak gombnyomásra kérhető; ha nincs, marad az érintőcsúszka
  const ok = await requestMotionPermission();
  if (ok && window.isSecureContext) {
    motion = new MotionCore(cfg.SENSORS, { pushSign: isIOS() ? 1 : -1 });
    bindMotion(motion, () => {}, () => { if (!tilt) setTilt(true); });
  }
  connect(code);
});

function connect(code) {
  if (net) net.close();
  net = createClientNet({ code, transport, prefix: cfg.NET.peerPrefix });
  net.on('status', (st, type) => {
    if (st === 'open') net.send({ t: 'hello', cid, name: nameEl.value.trim(), char: charEl.value });
    else if (st === 'notfound') { setStatus('Nincs ilyen szoba – újrapróbálom…'); if (!joined) msgEl.textContent = 'Nem találom ezt a szobát. Jó a kód? Nyitva van a váró a nagy képernyőn?'; }
    else if (st === 'reconnecting') setStatus('Megszakadt – újracsatlakozás…');
    else if (st === 'error' && !joined) msgEl.textContent = type === 'nopeer' ? 'A kapcsolathoz internet kell.' : 'Nem sikerült kapcsolódni, újrapróbálom…';
  });
  net.on('message', m => {
    if (!m || typeof m !== 'object') return;
    if (m.t === 'welcome') { joined = true; document.body.dataset.screen = 'pad'; setStatus(`${m.slot}. játékos · ${m.name}`); startSending(); keepAwake(); }
    else if (m.t === 'full') { msgEl.textContent = 'A szoba megtelt (legfeljebb 4 telefon).'; net.close(); }
    else if (m.t === 'kicked') { joined = false; document.body.dataset.screen = 'join'; msgEl.textContent = 'A házigazda kivett a váróból.'; net.close(); }
    else if (m.t === 'state') { hostState = m; showRemote(); }
    else if (m.t === 'hud') hud(m);
    else if (m.t === 'rumble') { if (navigator.vibrate) navigator.vibrate(Math.min(400, Number(m.ms) || 0)); }
  });
}

// ---------- Kontroller ----------
const statusEl = $('h-status'), itemEl = $('h-item'), knob = $('knob'), zone = $('steer-zone');
let baseStatus = '';
function setStatus(t) { baseStatus = t; statusEl.textContent = t; }
function hud(m) {
  statusEl.textContent = m.phase === 'play' ? (m.trial ? `Időfutam · ${m.lap}. kör` : `${m.place}. hely / ${m.total} · ${m.lap}/${m.laps}. kör`) : baseStatus;
  itemEl.textContent = m.rolling ? '…' : (m.item || 'nincs tárgy');
  itemEl.classList.toggle('has', !!m.item && !m.rolling);
}
function showRemote() {
  const play = hostState.screen === 'play' && !hostState.paused;
  $('pad').hidden = !play;
  $('remote').hidden = play;
  $('remote-msg').textContent = hostState.paused ? 'Szünet – a menüt innen is vezérelheted.' : hostState.screen === 'lobby' ? 'A váróban vagy. Az OK-val indíthatod a futamot.' : 'A nagy képernyő menüjét innen is vezérelheted.';
}
showRemote();

function setTilt(on) {
  tilt = on && !!motion;
  $('mode-btn').textContent = tilt ? 'Döntés' : 'Csúszka';
  $('steer-hint').textContent = tilt ? 'Döntsd a telefont' : 'Húzd az ujjad jobbra-balra';
  $('recal').hidden = !tilt;
  if (!tilt) state.s = 0;
}
setTilt(false);
$('mode-btn').addEventListener('click', () => { if (!motion) { $('steer-hint').textContent = 'A döntéshez HTTPS és engedély kell – marad a csúszka'; return; } setTilt(!tilt); });
$('recal').addEventListener('click', () => { if (motion) motion.calibrate(); });

// Érintőcsúszka: az ujj helyzete a zónán belül adja a kormányt (középen 0)
let steerPointer = null;
const steerFrom = e => { const r = zone.getBoundingClientRect(); return Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width - 0.5) * 2.4)); };
const capture = (el, id) => { try { el.setPointerCapture(id); } catch { /* nincs ilyen aktív mutató – a gomb enélkül is működik */ } };
zone.addEventListener('pointerdown', e => { if (tilt) return; steerPointer = e.pointerId; capture(zone, e.pointerId); state.s = steerFrom(e); });
zone.addEventListener('pointermove', e => { if (!tilt && e.pointerId === steerPointer) state.s = steerFrom(e); });
const steerEnd = e => { if (e.pointerId === steerPointer) { steerPointer = null; if (!tilt) state.s = 0; } };
zone.addEventListener('pointerup', steerEnd); zone.addEventListener('pointercancel', steerEnd); zone.addEventListener('lostpointercapture', steerEnd);

// Gombok: lenyomva tartva aktívak
document.querySelectorAll('[data-in]').forEach(b => {
  const k = b.dataset.in;
  const set = on => { state[k] = k === 'th' || k === 'br' ? (on ? 1 : 0) : on; b.classList.toggle('on', on); };
  b.addEventListener('pointerdown', e => { e.preventDefault(); capture(b, e.pointerId); set(true); });
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(ev, () => set(false));
});
const act = a => { if (net) net.send({ t: 'act', a }); };
$('reset-btn').addEventListener('click', () => act('reset'));
$('pause-btn').addEventListener('click', () => act('pause'));
document.querySelectorAll('[data-act]').forEach(b => b.addEventListener('click', () => act(b.dataset.act)));

function startSending() {
  clearInterval(sendTimer);
  sendTimer = setInterval(() => {
    if (tilt && motion) state.s = motion.steer;
    knob.style.left = `${39 + state.s * 37}%`;
    if (net && net.open) net.send({ t: 'in', s: Math.round(state.s * 100) / 100, th: state.th, br: state.br, d: state.d, it: state.it });
  }, 1000 / cfg.NET.inputHz);
}
async function keepAwake() {
  try { if (navigator.wakeLock) await navigator.wakeLock.request('screen'); } catch { /* nem támogatott vagy elutasítva */ }
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && joined) keepAwake(); });

// teszt- és hibakereső felület
window.__phone = { get joined() { return joined; }, get state() { return state; }, get host() { return hostState; }, get tilt() { return tilt; } };
