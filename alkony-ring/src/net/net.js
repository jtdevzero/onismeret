// Kapcsolat a TV (host) és a telefonok (kontrollerek) között.
// Két szállítási mód: 'peer' (PeerJS / WebRTC, élesben) és 'local' (BroadcastChannel, egy gépen több lapon, tesztekhez).
// Az üzenetek JSON-objektumok; a host a kliens saját azonosítója (cid) alapján tartja meg a helyét újracsatlakozáskor.

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
export const makeRoomCode = (rand = Math.random) => Array.from({ length: 4 }, () => ALPHABET[Math.floor(rand() * ALPHABET.length)]).join('');
export const normalizeCode = s => String(s || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);

const randomId = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

function localHub(code) {
  return new BroadcastChannel(`alkony-ring-${code}`);
}

// ---------- Host ----------
export function createHostNet({ code, transport = 'peer', prefix }) {
  const handlers = { join: [], leave: [], message: [], status: [] };
  const emit = (k, ...a) => handlers[k].forEach(f => f(...a));
  const conns = new Map(); // connId -> { send, close }
  let closed = false;

  const api = {
    code,
    on(k, f) { handlers[k].push(f); return api; },
    send(connId, msg) { const c = conns.get(connId); if (c) { try { c.send(msg); } catch { /* bontott kapcsolat */ } } },
    broadcast(msg) { for (const id of conns.keys()) api.send(id, msg); },
    close() { closed = true; for (const c of conns.values()) c.close(); impl.close(); },
  };

  let impl;
  if (transport === 'local') {
    const bc = localHub(code);
    bc.onmessage = e => {
      const m = e.data;
      if (!m || m.to !== 'host') return;
      if (m.kind === 'connect') {
        conns.set(m.from, { send: data => bc.postMessage({ to: m.from, from: 'host', kind: 'msg', data }), close: () => bc.postMessage({ to: m.from, from: 'host', kind: 'close' }) });
        bc.postMessage({ to: m.from, from: 'host', kind: 'accept' });
        emit('join', m.from);
      } else if (m.kind === 'msg') emit('message', m.from, m.data);
      else if (m.kind === 'close') { conns.delete(m.from); emit('leave', m.from); }
    };
    impl = { close: () => bc.close() };
    setTimeout(() => emit('status', 'ready'), 0);
  } else {
    const Peer = globalThis.Peer;
    if (!Peer) throw new Error('A PeerJS nem töltődött be (nincs internet, vagy blokkolva van a CDN).');
    const peer = new Peer(prefix + code, { debug: 1 });
    peer.on('open', () => emit('status', 'ready'));
    peer.on('error', err => emit('status', 'error', err && err.type, err && err.message));
    peer.on('disconnected', () => { if (!closed) { emit('status', 'reconnecting'); try { peer.reconnect(); } catch { /* újra próbálja */ } } });
    peer.on('connection', conn => {
      const id = conn.connectionId || conn.peer;
      conn.on('open', () => {
        conns.set(id, { send: d => conn.send(d), close: () => conn.close() });
        emit('join', id);
      });
      conn.on('data', d => emit('message', id, d));
      conn.on('close', () => { conns.delete(id); emit('leave', id); });
      conn.on('error', () => { conns.delete(id); emit('leave', id); });
    });
    impl = { close: () => peer.destroy() };
  }
  return api;
}

// ---------- Kliens (telefon) ----------
export function createClientNet({ code, transport = 'peer', prefix }) {
  const handlers = { message: [], status: [] };
  const emit = (k, ...a) => handlers[k].forEach(f => f(...a));
  let sendImpl = () => {};
  let open = false, closed = false, retry = 0, retryTimer = null;

  const api = {
    on(k, f) { handlers[k].push(f); return api; },
    send(msg) { if (open) { try { sendImpl(msg); } catch { /* újracsatlakozik */ } } },
    get open() { return open; },
    close() { closed = true; clearTimeout(retryTimer); impl && impl.close(); },
  };

  let impl;
  const scheduleRetry = () => {
    if (closed) return;
    open = false;
    emit('status', 'reconnecting');
    retry = Math.min(retry + 1, 6);
    clearTimeout(retryTimer);
    retryTimer = setTimeout(connect, 500 * retry);
  };

  function connect() {
    if (closed) return;
    if (impl) impl.close();
    if (transport === 'local') {
      const me = randomId();
      const bc = localHub(code);
      let accepted = false;
      bc.onmessage = e => {
        const m = e.data;
        if (!m || m.to !== me) return;
        if (m.kind === 'accept') { accepted = true; open = true; retry = 0; emit('status', 'open'); }
        else if (m.kind === 'msg') emit('message', m.data);
        else if (m.kind === 'close') scheduleRetry();
      };
      sendImpl = data => bc.postMessage({ to: 'host', from: me, kind: 'msg', data });
      bc.postMessage({ to: 'host', from: me, kind: 'connect' });
      const t = setTimeout(() => { if (!accepted) { emit('status', 'notfound'); scheduleRetry(); } }, 1500);
      impl = { close: () => { clearTimeout(t); try { bc.postMessage({ to: 'host', from: me, kind: 'close' }); } catch { /* már zárva */ } bc.close(); } };
    } else {
      const Peer = globalThis.Peer;
      if (!Peer) { emit('status', 'error', 'nopeer', 'A PeerJS nem töltődött be.'); return; }
      const peer = new Peer({ debug: 1 });
      let conn = null;
      peer.on('open', () => {
        conn = peer.connect(prefix + code, { serialization: 'json', reliable: true });
        conn.on('open', () => { open = true; retry = 0; emit('status', 'open'); });
        conn.on('data', d => emit('message', d));
        conn.on('close', scheduleRetry);
        conn.on('error', scheduleRetry);
        sendImpl = d => conn.send(d);
      });
      peer.on('error', err => {
        if (err && err.type === 'peer-unavailable') emit('status', 'notfound');
        else emit('status', 'error', err && err.type, err && err.message);
        scheduleRetry();
      });
      impl = { close: () => { try { peer.destroy(); } catch { /* már zárva */ } } };
    }
  }
  emit('status', 'connecting');
  connect();
  return api;
}
