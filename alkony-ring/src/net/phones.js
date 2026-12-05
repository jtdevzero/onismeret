// Telefonos kontrollerek kezelése a gép (TV) oldalán: szobakód, csatlakozás, bemenetek, állapotküldés.
// A kapcsolat PeerJS-en (WebRTC) megy; a 'local' mód (BroadcastChannel) egy böngészőn belüli teszthez való.
// A PeerJS csak akkor töltődik be, amikor a telefonos várót megnyitják – az egyjátékos mód internet nélkül is megy.
import { createHostNet, makeRoomCode, normalizeCode } from './net.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, Number.isFinite(v) ? v : 0));
const cleanName = s => String(s || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 14) || 'Vendég';

function loadPeerJs() {
  if (globalThis.Peer) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const el = document.createElement('script');
    el.src = new URL('../../vendor/peerjs/peerjs.min.js', import.meta.url).href;
    el.onload = () => resolve();
    el.onerror = () => reject(new Error('A PeerJS nem töltődött be.'));
    document.head.appendChild(el);
  });
}

// opts: { cfg, transport: 'peer' | 'local', characters: [id…], onChange(), onAction(cid, action), now() }
export function createPhoneHost(opts) {
  const { cfg, transport = 'peer', characters } = opts;
  const now = opts.now || (() => performance.now() / 1000);
  const phones = new Map();   // cid → { cid, connId, name, char, input, lastSeen, connected }
  const byConn = new Map();   // connId → cid
  let net = null, status = 'off', error = '';
  let code = '';
  try { code = normalizeCode(sessionStorage.getItem('alkony.room')); } catch { /* nincs tároló */ }
  if (code.length !== 4) code = makeRoomCode();
  try { sessionStorage.setItem('alkony.room', code); } catch { /* nincs tároló */ }

  const changed = () => opts.onChange && opts.onChange();

  function onMessage(connId, m) {
    if (!m || typeof m !== 'object') return;
    if (m.t === 'hello') {
      const cid = String(m.cid || '').slice(0, 24);
      if (!cid) return;
      let ph = phones.get(cid);
      if (!ph) {
        if (phones.size >= cfg.NET.maxPlayers) { net.send(connId, { t: 'full' }); return; }
        ph = { cid, name: 'Vendég', char: characters[phones.size % characters.length], input: { throttle: 0, brake: 0, steer: 0, drift: false, item: false }, lastSeen: now(), connected: true };
        phones.set(cid, ph);
      }
      if (ph.connId && ph.connId !== connId) byConn.delete(ph.connId);
      ph.connId = connId; ph.connected = true; ph.lastSeen = now();
      ph.name = cleanName(m.name);
      if (characters.includes(m.char)) ph.char = m.char;
      byConn.set(connId, cid);
      net.send(connId, { t: 'welcome', slot: [...phones.keys()].indexOf(cid) + 1, char: ph.char, name: ph.name });
      changed();
      return;
    }
    const ph = phones.get(byConn.get(connId));
    if (!ph) return;
    ph.lastSeen = now();
    if (m.t === 'in') {
      // minden mezőt ellenőrzünk: a telefon nem küldhet a tartományon kívüli értéket
      ph.input = { steer: clamp(m.s, -1, 1), throttle: clamp(m.th, 0, 1), brake: clamp(m.br, 0, 1), drift: !!m.d, item: !!m.it };
    } else if (m.t === 'char') {
      if (characters.includes(m.char)) { ph.char = m.char; changed(); }
    } else if (m.t === 'act') {
      const a = String(m.a || '');
      if (['reset', 'pause', 'up', 'down', 'left', 'right', 'accept', 'back', 'restart'].includes(a) && opts.onAction) opts.onAction(ph.cid, a);
    } else if (m.t === 'bye') {
      phones.delete(ph.cid); byConn.delete(connId); changed();
    }
  }

  async function start() {
    if (net || status === 'starting') return;
    status = 'starting'; error = '';
    changed();
    try {
      if (transport !== 'local') await loadPeerJs();
      net = createHostNet({ code, transport, prefix: cfg.NET.peerPrefix });
      net.on('status', (st, type) => {
        if (st === 'ready') status = 'ready';
        else if (st === 'reconnecting') status = 'reconnecting';
        else if (st === 'error') {
          // foglalt szobakód: újat kérünk; más hibánál a felület szól
          if (type === 'unavailable-id') { try { net.close(); } catch { /* már zárva */ } net = null; code = makeRoomCode(); try { sessionStorage.setItem('alkony.room', code); } catch { /* nincs tároló */ } status = 'off'; start(); return; }
          status = 'error'; error = String(type || 'ismeretlen');
        }
        changed();
      });
      net.on('message', onMessage);
      net.on('leave', connId => {
        const ph = phones.get(byConn.get(connId));
        byConn.delete(connId);
        if (ph && ph.connId === connId) { ph.connected = false; ph.input = { throttle: 0, brake: 0, steer: 0, drift: false, item: false }; changed(); }
      });
    } catch (e) {
      status = 'error'; error = e.message;
      changed();
    }
  }

  // A telefon bemenete; csend esetén nulla (a kart ne menjen magától a falnak).
  function inputFor(cid) {
    const ph = phones.get(cid);
    if (!ph || !ph.connected || now() - ph.lastSeen > cfg.NET.inputTimeout) return { throttle: 0, brake: 0, steer: 0, drift: false, item: false };
    return ph.input;
  }
  const isLost = cid => { const ph = phones.get(cid); return !ph || !ph.connected || now() - ph.lastSeen > cfg.NET.lostTimeout; };
  const send = (cid, msg) => { const ph = phones.get(cid); if (net && ph && ph.connected) net.send(ph.connId, msg); };
  const broadcast = msg => { if (net) net.broadcast(msg); };
  const remove = cid => { const ph = phones.get(cid); if (ph) { send(cid, { t: 'kicked' }); byConn.delete(ph.connId); phones.delete(cid); changed(); } };

  return {
    start, inputFor, isLost, send, broadcast, remove,
    stop() { if (net) { try { net.close(); } catch { /* már zárva */ } net = null; status = 'off'; } },
    get code() { return code; }, get status() { return status; }, get error() { return error; },
    get list() { return [...phones.values()]; },
    get active() { return !!net; },
  };
}
