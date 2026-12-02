// Host (TV) belépési pont: lobby QR-kóddal, verseny osztott képernyőn, AI, tárgyak, eredmények.
//
// Üzenetek (telefon → TV): hello{cid,name} · pick{char} · ready{v} · start · settings{difficulty,ai}
//   in{s,g,b,d} (kormány −1..1, gáz, fék, drift) · item{dir} · rematch · menu
// Üzenetek (TV → telefon): welcome{slot,color,leader} · lobby{players,taken,leader,settings} · phase{phase}
//   hud{place,lap,laps,item,rolling,boost,finished,total} · rumble{ms} · results{list} · full
import * as THREE from 'three';
import * as cfg from '../shared/config.js';
import { CHARACTERS, characterById, PLAYER_COLORS } from '../shared/characters.js';
import { createHostNet, makeRoomCode } from '../shared/net.js';
import { buildTrack, queryTrack } from './trackmath.js';
import { buildTrackMeshes } from './track.js';
import { createKartState, stepKart, resetToTrack, startBoost, collideKarts } from './physics.js';
import { createKartModel, preloadModels } from './kart.js';
import { createRenderer, createChaseCamera } from './render.js';
import { createInput } from './input.js';
import { createEffects } from './effects.js';
import { prepareAiLine, createAiBrain, aiInput } from './ai.js';
import { gridSlots, createRace, updateRace, results, fmtTime } from './race.js';
import { createItems, updateItems, useItem, aiItemDecision } from './items.js';
import { createAudio } from './audio.js';
import { toon, part } from './toon.js';
import { createTouchpad } from './touchpad.js';

const DT = 1 / cfg.SIM_HZ;
const params = new URLSearchParams(location.search);
const TRANSPORT = params.get('net') === 'local' ? 'local' : 'peer';
const IS_PHONE = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const ITEM_ICON = {
  bomb: '<svg viewBox="0 0 40 40"><circle cx="18" cy="23" r="13" fill="#0f172a"/><circle cx="13" cy="18" r="4" fill="#64748b"/><path d="M26 12 l6 -6" stroke="#a16207" stroke-width="3"/><circle cx="33" cy="5" r="3" fill="#f97316"/></svg>',
  oil: '<svg viewBox="0 0 40 40"><path d="M20 4 C28 16 32 22 32 27 a12 12 0 0 1 -24 0 C8 22 12 16 20 4z" fill="#1e293b"/><ellipse cx="15" cy="26" rx="3" ry="5" fill="#475569"/></svg>',
  nitro: '<svg viewBox="0 0 40 40"><rect x="10" y="9" width="20" height="27" rx="5" fill="#e11d48"/><rect x="15" y="4" width="10" height="6" rx="2" fill="#94a3b8"/><path d="M21 13 l-6 11 h5 l-2 9 l7 -12 h-5 z" fill="#facc15"/></svg>',
};

async function start() {
  const canvas = $('game');
  const trackBase = new URL('../../assets/tracks/', import.meta.url);
  const trackList = await (await fetch(new URL('index.json', trackBase))).json();
  const trackDefs = {};
  await Promise.all(trackList.map(async t => { trackDefs[t.id] = await (await fetch(new URL(t.file, trackBase))).json(); }));

  // kész kart-modellek (Kenney Car Kit) előtöltése; ha nem sikerül, a karakter a saját kódos modellt kapja
  await preloadModels(CHARACTERS, new URL('../../assets/models/', import.meta.url));
  const view = createRenderer(canvas, cfg);
  if (params.get('quality')) view.renderer.setPixelRatio(+params.get('quality'));
  let def = null, track = null, trackView = null, currentTrackId = null;
  function loadTrack(id) {
    if (id === currentTrackId) return;
    if (trackView) view.scene.remove(trackView.group);
    currentTrackId = id;
    def = trackDefs[id];
    track = buildTrack(def, cfg.TRACK.sampleSpacing);
    prepareAiLine(track, cfg);
    trackView = buildTrackMeshes(track, cfg);
    view.scene.add(trackView.group);
    view.setEnvironment(trackView.env);
    mmBounds = null;
  }
  const fx = createEffects(view.scene);
  const audio = createAudio();
  const keyboard = createInput(window);
  // Egyjátékos telefonos mód: a játék és a kormány ugyanazon a telefonon
  let soloMode = false;
  const touchpad = createTouchpad($('touchpad'), cfg.SENSORS, {
    onItem: () => pendingItems.push({ key: 'solo', dir: 'auto' }),
    onMenu: () => toLobby(),
  });

  // Tárgydoboz-kristályok (saját forma: arany-zafír oktaéder) és lövedékek
  const boxGeo = new THREE.OctahedronGeometry(0.9, 0);
  const boxMat = toon('#facc15', { emissive: '#7c5a00' });
  const boxCore = new THREE.MeshBasicMaterial({ color: '#2563eb', transparent: true, opacity: 0.85 });
  const boxCoreGeo = new THREE.OctahedronGeometry(0.45, 0);
  const bombGeo = new THREE.SphereGeometry(0.55, 14, 10);
  const oilGeo = new THREE.CircleGeometry(1.7, 20);
  const oilMat = new THREE.MeshBasicMaterial({ color: '#111827', transparent: true, opacity: 0.85, depthWrite: false });
  const itemGroup = new THREE.Group();
  view.scene.add(itemGroup);

  // ---------- Játékállapot ----------
  const players = [];          // { key, connId, cid, name, char, ready, kind, input, lastInput, slot, online, offlineSince }
  const settings = { difficulty: 'normal', ai: true, track: trackList[0].id, mode: 'race', music: true };
  let mmBounds = null;
  loadTrack(settings.track);
  // Rekordok pályánként (időfutam és verseny): legjobb kör és legjobb teljes idő
  const records = (() => { try { return JSON.parse(localStorage.getItem('kr.records') || '{}'); } catch { return {}; } })();
  const saveRecords = () => { try { localStorage.setItem('kr.records', JSON.stringify(records)); } catch { /* privát mód */ } };
  let phase = 'lobby';
  let race = null, items = null, racers = [], humans = [], boxMeshes = [], projMeshes = new Map(), hazardMeshes = new Map();
  let orbit = 0, countdownShown = -1;
  const orbitCam = new THREE.PerspectiveCamera(55, 1, 0.5, 2000);
  const pendingItems = [];     // { key, dir }

  // ---------- Hálózat ----------
  let net = null, code = '';
  const netStatus = $('net-status');
  function openNet() {
    code = makeRoomCode();
    try {
      net = createHostNet({ code, transport: TRANSPORT, prefix: cfg.NET.peerPrefix });
    } catch (err) {
      net = null;
      netStatus.textContent = `${err.message} Billentyűzettel így is lehet játszani (K).`;
      netStatus.dataset.state = 'error';
      renderLobby();
      return;
    }
    net.on('status', (s, type) => {
      if (s === 'ready') { netStatus.textContent = 'Várjuk a telefonokat'; netStatus.dataset.state = 'ok'; }
      else if (s === 'reconnecting') { netStatus.textContent = 'Újrakapcsolódás a szerverhez…'; netStatus.dataset.state = 'warn'; }
      else if (s === 'error') {
        if (type === 'unavailable-id') { net.close(); openNet(); return; }
        netStatus.textContent = `Kapcsolódási hiba (${type || 'ismeretlen'}). Billentyűzettel így is lehet játszani (K).`;
        netStatus.dataset.state = 'error';
      }
    });
    net.on('message', onMessage);
    net.on('leave', connId => {
      const p = players.find(x => x.connId === connId);
      if (p) { p.online = false; p.offlineSince = performance.now(); p.connId = null; broadcastLobby(); }
    });
    renderLobby();
  }

  const leader = () => players.find(p => p.kind === 'phone' && p.online) || null;
  const takenChars = except => players.filter(p => p !== except && p.char).map(p => p.char);
  const firstFreeChar = except => (CHARACTERS.find(c => !takenChars(except).includes(c.id)) || CHARACTERS[0]).id;
  const freeSlot = () => [0, 1, 2, 3].find(s => !players.some(p => p.slot === s));

  function lobbyMessage() {
    const l = leader();
    return {
      t: 'lobby', phase, settings,
      tracks: trackList.map(t => ({ id: t.id, name: t.name, theme: t.theme, desc: t.desc, record: records[`${t.id}`] || null })),
      players: players.map(p => ({ slot: p.slot, name: p.name, char: p.char, ready: p.ready, online: p.online, kind: p.kind, color: PLAYER_COLORS[p.slot] })),
      taken: players.filter(p => p.char).map(p => p.char),
      leader: l ? l.slot : -1,
    };
  }
  function broadcastLobby() {
    if (net) net.broadcast(lobbyMessage());
    renderLobby();
  }
  function sendTo(p, msg) { if (net && p && p.connId) net.send(p.connId, msg); }
  const clampNum = (v, a, b) => (Number.isFinite(+v) ? Math.min(b, Math.max(a, +v)) : 0);

  function onMessage(connId, m) {
    if (!m || typeof m !== 'object') return;
    let p = players.find(x => x.connId === connId);
    if (m.t === 'hello') {
      const cid = String(m.cid || '').slice(0, 40);
      const name = String(m.name || '').trim().slice(0, 14) || 'Játékos';
      p = cid ? players.find(x => x.cid === cid) : null;
      if (p) { p.connId = connId; p.online = true; p.name = name; }
      else {
        const slot = freeSlot();
        if (slot === undefined || phase !== 'lobby') { net.send(connId, { t: 'full', phase }); return; }
        p = { key: `p${slot}-${cid || connId}`, connId, cid, name, char: null, ready: false, kind: 'phone', input: { s: 0, g: 0, b: 0, d: 0 }, lastInput: 0, slot, online: true };
        p.char = firstFreeChar(p);
        players.push(p);
        audio.sfx.join();
      }
      net.send(connId, { t: 'welcome', slot: p.slot, color: PLAYER_COLORS[p.slot], leader: leader() === p, code });
      broadcastLobby();
      net.send(connId, { t: 'phase', phase });
      if (phase === 'results' && race) net.send(connId, { t: 'results', list: results(race).map(r => ({ ...r, timeText: fmtTime(r.time) })) });
      return;
    }
    if (!p) return;
    switch (m.t) {
      case 'pick': {
        const id = String(m.char || '');
        if (phase === 'lobby' && CHARACTERS.some(c => c.id === id) && !takenChars(p).includes(id)) { p.char = id; p.ready = false; broadcastLobby(); }
        break;
      }
      case 'ready': p.ready = !!m.v; broadcastLobby(); break;
      case 'settings':
        if (leader() === p) {
          applySettings(m);
        }
        break;
      case 'start': case 'rematch':
        if (leader() === p && (phase === 'lobby' || phase === 'results')) startRace();
        break;
      case 'menu':
        if (leader() === p && phase === 'results') toLobby();
        break;
      case 'in':
        p.input = { s: clampNum(m.s, -1, 1), g: clampNum(m.g, 0, 1), b: clampNum(m.b, 0, 1), d: m.d ? 1 : 0 };
        p.lastInput = performance.now();
        break;
      case 'item':
        pendingItems.push({ key: p.key, dir: m.dir === 'back' ? 'back' : m.dir === 'forward' ? 'forward' : 'auto' });
        break;
      default:
    }
  }

  function applySettings(m) {
    if (phase !== 'lobby' && phase !== 'results') return;
    if (['konnyu', 'normal', 'nehez'].includes(m.difficulty)) settings.difficulty = m.difficulty;
    if (typeof m.ai === 'boolean') settings.ai = m.ai;
    if (typeof m.music === 'boolean') { settings.music = m.music; audio.music(settings.music && phase !== 'lobby'); }
    if (['race', 'timetrial'].includes(m.mode)) settings.mode = m.mode;
    if (m.track && trackDefs[m.track]) { settings.track = m.track; if (phase === 'lobby') loadTrack(m.track); }
    broadcastLobby();
  }

  // ---------- Billentyűzetes játékos (fejlesztéshez, telefon nélkül) ----------
  function toggleKeyboardPlayer() {
    const kp = players.find(p => p.kind === 'keyboard');
    if (kp) players.splice(players.indexOf(kp), 1);
    else {
      const slot = freeSlot();
      if (slot === undefined) return;
      const p = { key: 'kbd', connId: null, cid: 'kbd', name: 'Billentyűzet', char: null, ready: true, kind: 'keyboard', input: null, slot, online: true };
      p.char = firstFreeChar(p);
      players.push(p);
    }
    broadcastLobby();
  }
  function cycleKeyboardChar(dir) {
    const kp = players.find(p => p.kind === 'keyboard');
    if (!kp) return;
    let i = CHARACTERS.findIndex(c => c.id === kp.char);
    for (let k = 0; k < CHARACTERS.length; k++) {
      i = (i + dir + CHARACTERS.length) % CHARACTERS.length;
      if (!takenChars(kp).includes(CHARACTERS[i].id)) { kp.char = CHARACTERS[i].id; break; }
    }
    broadcastLobby();
  }

  window.addEventListener('keydown', e => {
    audio.unlock();
    if (e.repeat) return;
    if (phase === 'lobby') {
      if (e.code === 'KeyK') toggleKeyboardPlayer();
      else if (e.code === 'ArrowLeft') cycleKeyboardChar(-1);
      else if (e.code === 'ArrowRight') cycleKeyboardChar(1);
      else if (e.code === 'Enter' && players.length) startRace();
      else if (e.code === 'Digit1') applySettings({ difficulty: 'konnyu' });
      else if (e.code === 'Digit2') applySettings({ difficulty: 'normal' });
      else if (e.code === 'Digit3') applySettings({ difficulty: 'nehez' });
      else if (e.code === 'KeyA') applySettings({ ai: !settings.ai });
      else if (e.code === 'KeyT') { const i = trackList.findIndex(t => t.id === settings.track); applySettings({ track: trackList[(i + 1) % trackList.length].id }); }
      else if (e.code === 'KeyM') applySettings({ mode: settings.mode === 'race' ? 'timetrial' : 'race' });
      else if (e.code === 'KeyN') applySettings({ music: !settings.music });
    } else if (phase === 'results') {
      if (e.code === 'KeyN') applySettings({ music: !settings.music });
      if (e.code === 'Enter') startRace();
      else if (e.code === 'Escape') toLobby();
    } else if (phase === 'race' || phase === 'countdown') {
      if (e.code === 'KeyE') pendingItems.push({ key: 'kbd', dir: 'forward' });
      if (e.code === 'KeyE' && soloMode) pendingItems.push({ key: 'solo', dir: 'forward' });
      if (e.code === 'KeyQ') pendingItems.push({ key: 'kbd', dir: 'back' });
      if (e.code === 'Escape') toLobby();
      if (e.code === 'KeyN') { settings.music = !settings.music; audio.music(settings.music); }
    }
  });
  document.addEventListener('pointerdown', () => audio.unlock());

  // ---------- Egyjátékos mód ----------
  const portraitUrl = id => new URL(`../../assets/portraits/${encodeURIComponent(id)}.webp`, import.meta.url).href;
  const soloStore = { get: (k, d) => { try { return JSON.parse(localStorage.getItem(`kr.solo.${k}`)) ?? d; } catch { return d; } }, set: (k, v) => { try { localStorage.setItem(`kr.solo.${k}`, JSON.stringify(v)); } catch { /* privát mód */ } } };
  function enterSolo() {
    soloMode = true;
    if (net && !players.some(p => p.kind === 'phone')) { net.close(); net = null; }
    for (let i = players.length - 1; i >= 0; i--) if (players[i].kind !== 'phone') players.splice(i, 1);
    const saved = soloStore.get('char', CHARACTERS[0].id);
    players.push({ key: 'solo', connId: null, cid: 'solo', name: 'Te', char: CHARACTERS.some(c => c.id === saved) ? saved : CHARACTERS[0].id, ready: true, kind: 'local', input: null, slot: freeSlot() ?? 0, online: true });
    $('lobby').hidden = true;
    $('solo').hidden = false;
    renderSolo();
  }
  function renderSolo() {
    const me = players.find(p => p.kind === 'local');
    if (!me) return;
    const c = characterById(me.char);
    const bar = (label, v) => `<div class="stat">${label}<span class="bar2"><i style="width:${Math.max(8, Math.round(((v - 0.82) / 0.3) * 100))}%"></i></span></div>`;
    $('solo-hero').style.setProperty('--cc', c.colors.body);
    $('solo-hero').innerHTML = `<img src="${portraitUrl(c.id)}" alt=""><div><b>${esc(c.name)}</b><span>${esc(c.tagline)} · ${esc(c.weightClass)}</span>
      <div class="stats">${bar('Végsebesség', c.stats.speed)}${bar('Gyorsulás', c.stats.accel)}${bar('Tapadás', c.stats.grip)}</div></div>`;
    $('solo-chars').innerHTML = CHARACTERS.map(ch => `<button type="button" class="sc ${ch.id === me.char ? 'sel' : ''}" data-id="${ch.id}" style="--cc:${ch.colors.body}" aria-label="${esc(ch.name)}"><img src="${portraitUrl(ch.id)}" alt="" loading="lazy"></button>`).join('');
    $('solo-tracks').innerHTML = trackList.map(t => { const rec = records[t.id]; return `<button type="button" class="st ${t.id === settings.track ? 'sel' : ''}" data-id="${esc(t.id)}" data-theme="${esc(t.theme)}"><b>${esc(t.name)}</b>${rec && rec.total ? `<span>Rekord: ${fmtTime(rec.total)}</span>` : ''}</button>`; }).join('');
    document.querySelectorAll('#solo-mode button').forEach(b => b.classList.toggle('on', b.dataset.v === settings.mode));
    document.querySelectorAll('#solo-diff button').forEach(b => b.classList.toggle('on', b.dataset.v === settings.difficulty));
    $('solo-diff').hidden = settings.mode !== 'race';
  }
  $('solo-chars').addEventListener('click', e => {
    const b = e.target.closest('.sc'); const me = players.find(p => p.kind === 'local');
    if (!b || !me) return;
    me.char = b.dataset.id; soloStore.set('char', me.char); renderSolo();
  });
  $('solo-tracks').addEventListener('click', e => { const b = e.target.closest('.st'); if (b) { applySettings({ track: b.dataset.id }); renderSolo(); } });
  $('solo-mode').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { applySettings({ mode: b.dataset.v }); renderSolo(); } });
  $('solo-diff').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { applySettings({ difficulty: b.dataset.v }); renderSolo(); } });
  $('solo-start').addEventListener('click', async () => { audio.unlock(); await touchpad.activate(); startRace(); });
  $('solo-btn').addEventListener('click', enterSolo);
  $('res-again').addEventListener('click', async () => { if (soloMode) await touchpad.activate(); startRace(); });
  $('res-menu').addEventListener('click', () => toLobby());

  // ---------- Verseny indítása ----------
  function clearRace() {
    for (const r of racers) view.scene.remove(r.model.root);
    for (const m of boxMeshes) itemGroup.remove(m);
    for (const m of projMeshes.values()) itemGroup.remove(m);
    for (const m of hazardMeshes.values()) itemGroup.remove(m);
    boxMeshes = []; projMeshes = new Map(); hazardMeshes = new Map();
    racers = []; humans = [];
    pendingItems.length = 0;
    audio.stopEngines();
    $('hud').replaceChildren();
  }

  function startRace() {
    const ps = players.filter(p => p.online || p.kind === 'keyboard').sort((a, b) => a.slot - b.slot);
    if (!ps.length) return;
    clearRace();
    audio.unlock();
    const used = ps.map(p => p.char);
    const aiChars = CHARACTERS.filter(c => !used.includes(c.id)).map(c => c.id);
    loadTrack(settings.track);
    const trial = settings.mode === 'timetrial';
    const total = settings.ai && !trial ? Math.max(ps.length, cfg.RACE.racers) : ps.length;
    const entries = [];
    for (let i = 0; i < total - ps.length; i++) {
      const ch = aiChars[i % aiChars.length];
      entries.push({ id: `ai${i}`, char: ch, name: characterById(ch).name, human: false });
    }
    for (const p of ps) entries.push({ id: p.key, char: p.char, name: p.name, human: true, player: p });
    const grid = gridSlots(track, entries.length, cfg);
    racers = entries.map((e, i) => {
      const ch = characterById(e.char);
      const state = createKartState(track, grid[i].index, grid[i].lateral, ch.stats);
      const model = createKartModel(ch, e.human ? PLAYER_COLORS[e.player.slot] : null);
      view.scene.add(model.root);
      return {
        ...e, state, model, brain: e.human ? null : createAiBrain(i + 1, settings.difficulty, cfg),
        item: null, rolling: 0, place: i + 1, prev: { x: state.x, y: state.y, z: state.z, h: state.h }, stallUntil: 0,
      };
    });
    humans = racers.filter(r => r.human).sort((a, b) => a.player.slot - b.player.slot);
    humans.forEach(h => { h.cam = createChaseCamera(cfg); h.camHint = h.state.hint; });
    race = createRace(track, racers.map(r => ({ id: r.id, name: r.name, char: r.char, human: r.human, state: r.state })), cfg);
    items = createItems(track, trial ? { ...def, itemRows: [] } : def, cfg);
    race.trial = trial;
    boxMeshes = items.boxes.map(b => {
      const m = new THREE.Mesh(boxGeo, boxMat);
      m.add(new THREE.Mesh(boxCoreGeo, boxCore));
      m.position.set(b.x, b.y, b.z);
      itemGroup.add(m);
      return m;
    });
    buildHud();
    phase = 'countdown';
    countdownShown = -1;
    acc = 0;
    audio.music(settings.music);
    if (net) net.broadcast({ t: 'phase', phase });
    $('lobby').hidden = true;
    $('solo').hidden = true;
    $('results').hidden = true;
    $('hud').hidden = false;
    const local = humans.some(h => h.player.kind === 'local');
    touchpad.show(local);
    document.body.classList.toggle('solo-racing', local);
    if (local) setTimeout(() => touchpad.calibrate(), 400);
    $('minimap').hidden = false;
    $('minimap').className = `n${humans.length}`;
  }

  function toLobby() {
    clearRace();
    audio.music(false);
    race = null;
    phase = 'lobby';
    for (const p of players) p.ready = p.kind === 'keyboard';
    $('results').hidden = true;
    $('countdown').hidden = true;
    $('minimap').hidden = true;
    touchpad.show(false);
    document.body.classList.remove('solo-racing');
    if (soloMode) { $('solo').hidden = false; renderSolo(); }
    else $('lobby').hidden = false;
    broadcastLobby();
    if (net) net.broadcast({ t: 'phase', phase });
  }

  // ---------- HUD ----------
  const layoutNow = () => view.layout(humans.length || 1);
  function buildHud() {
    const hud = $('hud');
    hud.replaceChildren();
    const lay = layoutNow();
    humans.forEach((h, i) => {
      const vp = lay[i];
      const el = document.createElement('div');
      el.className = `vp n${humans.length}`;
      el.style.left = `${vp.x * 100}%`;
      el.style.top = `${(1 - vp.y - vp.h) * 100}%`;
      el.style.width = `${vp.w * 100}%`;
      el.style.height = `${vp.h * 100}%`;
      el.style.setProperty('--pc', PLAYER_COLORS[h.player.slot]);
      el.innerHTML = `<div class="tag">${esc(h.name)} · ${esc(characterById(h.char).name)}</div>
        <div class="place ${race.trial ? 'trial' : ''}"><span class="n">–</span><span class="of">${race.trial ? '' : `/${racers.length}`}</span></div>
        <div class="lap">Kör <span>1</span>/${cfg.RACE.laps}</div>
        <div class="item"><div class="slot"></div></div>
        <div class="msg"></div>`;
      hud.append(el);
      h.hud = { place: el.querySelector('.place .n'), lap: el.querySelector('.lap span'), slot: el.querySelector('.item .slot'), msg: el.querySelector('.msg'), lastItem: '?', msgUntil: 0 };
    });
  }
  function flash(h, text, ms = 1200) {
    if (!h || !h.hud) return;
    h.hud.msg.textContent = text;
    h.hud.msg.classList.add('on');
    h.hud.msgUntil = performance.now() + ms;
  }

  function updateHud(now) {
    for (const h of humans) {
      const rr = race.racers.find(x => x.id === h.id);
      h.hud.place.textContent = race.trial ? fmtTime(rr.finished ? rr.finishTime : phase === 'race' ? race.time : 0) : rr.place;
      h.hud.lap.textContent = Math.max(1, Math.min(rr.lap, cfg.RACE.laps));
      const itemKey = h.rolling > 0 ? 'rolling' : h.item || '';
      if (itemKey !== h.hud.lastItem) {
        h.hud.lastItem = itemKey;
        h.hud.slot.className = `slot ${itemKey}`;
        h.hud.slot.innerHTML = itemKey === 'rolling' ? '<span class="roll"></span>' : itemKey ? ITEM_ICON[itemKey] : '';
      }
      if (h.hud.msgUntil && now > h.hud.msgUntil) { h.hud.msg.classList.remove('on'); h.hud.msgUntil = 0; }
    }
    if (phase === 'countdown') {
      const n = Math.max(1, Math.ceil(cfg.RACE.countdown - race.time));
      if (n !== countdownShown) { countdownShown = n; popCountdown(String(n)); audio.sfx.count(); }
    }
  }
  function popCountdown(text) {
    const cd = $('countdown');
    cd.hidden = false;
    cd.textContent = text;
    cd.classList.remove('go');
    void cd.offsetWidth;
    cd.classList.add('go');
  }

  // Minitérkép
  const mini = $('minimap'), mg = mini.getContext('2d');
  function drawMinimap() {
    const W = mini.width, H = mini.height;
    if (!mmBounds) {
      let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
      for (const s of track.samples) { minX = Math.min(minX, s.x); maxX = Math.max(maxX, s.x); minZ = Math.min(minZ, s.z); maxZ = Math.max(maxZ, s.z); }
      const sc = Math.min((W - 20) / (maxX - minX), (H - 20) / (maxZ - minZ));
      mmBounds = { minX, minZ, sc, ox: (W - (maxX - minX) * sc) / 2, oz: (H - (maxZ - minZ) * sc) / 2 };
    }
    // a pálya felülnézetből, a képernyőn tükrözve, hogy a jobbkanyar jobbra látszódjon
    const b = mmBounds, P = (x, z) => [W - (b.ox + (x - b.minX) * b.sc), H - (b.oz + (z - b.minZ) * b.sc)];
    mg.clearRect(0, 0, W, H);
    mg.lineJoin = 'round';
    for (const [w, c] of [[10, 'rgba(15,23,42,0.8)'], [5, '#f8fafc']]) {
      mg.beginPath();
      track.samples.forEach((s, i) => { const [x, y] = P(s.x, s.z); if (i) mg.lineTo(x, y); else mg.moveTo(x, y); });
      mg.closePath(); mg.lineWidth = w; mg.strokeStyle = c; mg.stroke();
    }
    for (const r of [...racers].sort((a, b) => (a.human ? 1 : 0) - (b.human ? 1 : 0))) {
      const [x, y] = P(r.state.x, r.state.z);
      mg.beginPath();
      mg.arc(x, y, r.human ? 7 : 4.5, 0, Math.PI * 2);
      mg.fillStyle = r.human ? PLAYER_COLORS[r.player.slot] : characterById(r.char).colors.body;
      mg.fill();
      mg.lineWidth = 2; mg.strokeStyle = '#0f172a'; mg.stroke();
    }
  }

  // ---------- Lobby és eredmények ----------
  function renderLobby() {
    $('room-code').textContent = code || '––––';
    const url = new URL(`./play/?room=${code}${TRANSPORT === 'local' ? '&net=local' : ''}`, location.href).href;
    $('join-url').textContent = url.replace(/^https?:\/\//, '').replace(/\?.*$/, '');
    const qr = $('qr');
    if (code && qr && qr.dataset.code !== code) {
      qr.dataset.code = code;
      import('./qr.js').then(({ drawQR }) => drawQR(qr, url, 220)).catch(() => {
        qr.replaceWith(Object.assign(document.createElement('p'), { className: 'qr-missing', textContent: 'A QR-kód nem töltődött be: nyisd meg a címet, és írd be a kódot.' }));
      });
    }
    const l = leader();
    $('players').innerHTML = [0, 1, 2, 3].map(slot => {
      const p = players.find(x => x.slot === slot);
      if (!p) return `<li class="empty"><span class="dot" style="--pc:${PLAYER_COLORS[slot]}"></span>Szabad hely</li>`;
      const ch = characterById(p.char);
      const tags = [p === l ? 'házigazda' : '', p.kind === 'keyboard' ? 'billentyűzet' : '', !p.online ? 'nincs kapcsolat' : ''].filter(Boolean).map(t => `<em>${t}</em>`).join(' ');
      return `<li class="${p.online ? '' : 'offline'}"><span class="dot" style="--pc:${PLAYER_COLORS[slot]}"></span><b>${esc(p.name)}</b><span class="ch">${esc(ch.name)}</span>${tags}${p.ready && p.online ? '<strong>kész</strong>' : ''}</li>`;
    }).join('');
    $('solo-btn').hidden = !IS_PHONE;
    const tInfo = trackList.find(t => t.id === settings.track);
    const rec = records[settings.track];
    $('lobby-track').innerHTML = `<b>${esc(tInfo.name)}</b> · ${esc(tInfo.desc)}<br><span class="mode">${settings.mode === 'race' ? 'Verseny' : 'Időfutam (AI és tárgyak nélkül)'}</span>${rec && rec.total ? ` · Rekord: ${fmtTime(rec.total)} (${esc(rec.totalBy)}), legjobb kör: ${fmtTime(rec.lap)}` : ' · Még nincs rekord ezen a pályán'}`;
    $('lobby-settings').textContent = `${settings.mode === 'race' ? `Nehézség: ${{ konnyu: 'könnyű', normal: 'normál', nehez: 'nehéz' }[settings.difficulty]} · AI-ellenfelek: ${settings.ai ? 'be' : 'ki'} · ` : ''}${cfg.RACE.laps} kör · Zene: ${settings.music ? 'be' : 'ki'}`;
    $('start-hint').textContent = players.length
      ? (l ? `${l.name} indíthatja a versenyt a telefonjáról (vagy Enter).` : 'Enter: indítás')
      : 'Olvasd be a QR-kódot a telefonoddal, vagy nyomd meg a K-t a billentyűzetes játékhoz.';
  }

  function showResults() {
    const list = results(race);
    const rec = records[currentTrackId];
    $('results-record').textContent = rec && rec.total ? `Pályarekord (${trackList.find(t => t.id === currentTrackId).name}): ${fmtTime(rec.total)} – ${rec.totalBy} · legjobb kör: ${fmtTime(rec.lap)} – ${rec.lapBy}` : '';
    $('results-body').innerHTML = list.map(r => `<tr class="${r.human ? 'human' : ''}"><td>${r.place}.</td><td>${esc(r.name)}${r.human ? ` <span class="small">${esc(characterById(r.char).name)}</span>` : ''}</td><td>${fmtTime(r.time)}</td><td>${fmtTime(r.best)}</td></tr>`).join('');
    $('results').hidden = false;
    $('countdown').hidden = true;
    $('hud').hidden = true;
    $('minimap').hidden = true;
    touchpad.show(false);
    document.body.classList.remove('solo-racing');
    if (net) {
      net.broadcast({ t: 'phase', phase: 'results' });
      net.broadcast({ t: 'results', list: list.map(r => ({ place: r.place, name: r.name, char: r.char, human: r.human, timeText: fmtTime(r.time) })) });
    }
  }

  // ---------- Szimuláció ----------
  function humanInput(r, now) {
    if (r.player.kind === 'local') return touchpad.read();
    if (r.player.kind === 'keyboard') {
      const k = keyboard.read();
      if (k.reset) { resetToTrack(r.state, track); if (r.cam) r.cam.snap(); }
      return { throttle: k.throttle, brake: k.brake, steer: k.steer, drift: k.drift };
    }
    const p = r.player;
    if (!p.online || now - p.lastInput > cfg.NET.inputTimeout * 1000) return { throttle: 0, brake: 0, steer: 0, drift: false };
    return { throttle: p.input.g, brake: p.input.b, steer: p.input.s, drift: !!p.input.d };
  }

  const savePrev = r => { r.prev.x = r.state.x; r.prev.y = r.state.y; r.prev.z = r.state.z; r.prev.h = r.state.h; };

  function simStep(now) {
    const inputs = new Map();
    const humanProg = race.racers.filter(r => r.human).map(r => r.lap * track.length + r.state.along);
    const lead = humanProg.length ? Math.max(...humanProg) : NaN;
    for (const r of racers) {
      let inp;
      const rr = race.racers.find(x => x.id === r.id);
      if (r.human && !rr.finished) inp = humanInput(r, now);
      else {
        if (!r.brain) r.brain = createAiBrain(7, 'normal', cfg); // célba ért játékos kartját az AI viszi tovább
        let rubber = r.human ? 0.85 : 1;
        if (!r.human && cfg.AI.rubberBanding && Number.isFinite(lead)) {
          const prog = rr.lap * track.length + r.state.along;
          rubber = prog < lead - 20 ? cfg.AI.rubberBehind : prog > lead + 20 ? cfg.AI.rubberAhead : 1;
        }
        inp = aiInput(r.state, r.brain, track, cfg, DT, rubber);
      }
      if (now < r.stallUntil) inp = { throttle: 0, brake: 0, steer: 0, drift: false };
      inputs.set(r.id, inp);
    }
    if (phase === 'countdown') { updateRace(race, track, cfg, DT, inputs); return; }
    for (const r of racers) { savePrev(r); stepKart(r.state, inputs.get(r.id), track, cfg, DT); }
    if (!race.trial) for (let i = 0; i < racers.length; i++) for (let j = i + 1; j < racers.length; j++) collideKarts(racers[i].state, racers[j].state, cfg);
    for (const r of racers) r.place = race.racers.find(x => x.id === r.id).place;
    while (pendingItems.length) {
      const pi = pendingItems.shift();
      const r = racers.find(x => x.id === pi.key);
      if (r && r.state.spin <= 0) useItem(items, r, pi.dir === 'auto' ? (r.item === 'oil' ? 'back' : 'forward') : pi.dir, track, cfg);
    }
    for (const r of racers) {
      if (r.human) continue;
      r.brain.itemTimer -= DT;
      if (r.brain.itemTimer > 0) continue;
      const d = aiItemDecision(r, racers, track);
      if (d) { useItem(items, r, d, track, cfg); r.brain.itemTimer = 1 + r.brain.rand() * 2; }
    }
    updateItems(items, racers, track, cfg, DT);
    updateRace(race, track, cfg, DT, inputs);
  }

  function handleEvents(now) {
    const humanOf = id => humans.find(h => h.id === id);
    for (const e of race.events) {
      if (e.type === 'go') {
        popCountdown('RAJT!');
        setTimeout(() => { if (phase !== 'countdown') $('countdown').hidden = true; }, 900);
        audio.sfx.go();
        phase = 'race';
        if (net) net.broadcast({ t: 'phase', phase });
      } else if (e.type === 'startBoost') {
        const r = racers.find(x => x.id === e.id);
        startBoost(r.state, cfg.RACE.startBoost, cfg.BOOST.mult, 'boost');
        flash(humanOf(e.id), 'Rajtboost!');
      } else if (e.type === 'stall') {
        racers.find(x => x.id === e.id).stallUntil = now + cfg.RACE.stallTime * 1000;
        flash(humanOf(e.id), 'Lefulladt!');
      } else if (e.type === 'lap') {
        const h = humanOf(e.id);
        if (h) { flash(h, e.lap === cfg.RACE.laps ? 'Utolsó kör!' : `${e.lap}. kör`); audio.sfx.lap(); }
      } else if (e.type === 'finish') {
        const fr = racers.find(x => x.id === e.id);
        if (fr) fr.model.react('win');
        const h = humanOf(e.id);
        if (h) {
          const rr = race.racers.find(x => x.id === e.id);
          const isRecord = updateRecord(rr, h.name);
          flash(h, race.trial ? `CÉL! ${fmtTime(rr.finishTime)}${isRecord ? ' · rekord!' : ''}` : `CÉL! ${rr.place}. hely${isRecord ? ' · rekord!' : ''}`, 1e9);
          audio.sfx.finish();
          sendTo(h.player, { t: 'rumble', ms: 300 });
        }
      } else if (e.type === 'results') {
        phase = 'results';
        showResults();
      }
    }
    race.events.length = 0;
    for (const e of items.events) {
      const h = humanOf(e.id);
      if (e.type === 'pickup' && h) audio.sfx.pickup();
      else if (e.type === 'got' && h) { audio.sfx.got(); sendTo(h.player, { t: 'rumble', ms: 40 }); }
      else if (e.type === 'hit') {
        const victim = racers.find(x => x.id === e.id);
        if (victim) victim.model.react('hit');
        fx.burst(e.x, e.y + 0.8, e.z, ['#facc15', '#f97316', '#ffffff'], 26, 6);
        if (h) { audio.sfx.hit(); flash(h, 'Eltaláltak!'); sendTo(h.player, { t: 'rumble', ms: 250 }); h.cam.shake(0.6); }
        const by = humanOf(e.by);
        if (by && by !== h) flash(by, 'Talált!');
      } else if (e.type === 'explode') { fx.burst(e.x, e.y, e.z, ['#f97316', '#0f172a', '#facc15'], 20, 5); audio.sfx.explode(); }
      else if (e.type === 'use' && h && e.item === 'nitro') audio.sfx.boost();
    }
    items.events.length = 0;
    for (const r of racers) {
      for (const e of r.state.events) {
        if (e.type === 'land') r.model.land(Math.min(1, e.impact / 10));
        if (!r.human) continue;
        if (e.type === 'boost') { audio.sfx.boost(); sendTo(r.player, { t: 'rumble', ms: 60 }); }
        else if (e.type === 'pad') { audio.sfx.pad(); sendTo(r.player, { t: 'rumble', ms: 50 }); }
        else if (e.type === 'tier') { audio.sfx.tier(e.tier); sendTo(r.player, { t: 'rumble', ms: e.tier === 2 ? 40 : 25 }); }
        else if (e.type === 'land') { audio.sfx.land(); r.cam.shake(Math.min(0.5, e.impact * cfg.AIR.landingShake * 0.1)); }
        else if (e.type === 'wall') { audio.sfx.wall(); if (e.speed > 6) sendTo(r.player, { t: 'rumble', ms: 80 }); }
      }
      r.state.events.length = 0;
    }
  }

  // Rekord: legjobb kör és legjobb teljes idő pályánként (a böngészőben tárolva)
  function updateRecord(rr, name) {
    const rec = records[currentTrackId] || (records[currentTrackId] = {});
    let improved = false;
    const best = rr.lapTimes.length ? Math.min(...rr.lapTimes) : null;
    if (best && (!rec.lap || best < rec.lap)) { rec.lap = best; rec.lapBy = name; improved = true; }
    if (rr.finished && (!rec.total || rr.finishTime < rec.total)) { rec.total = rr.finishTime; rec.totalBy = name; improved = true; }
    if (improved) saveRecords();
    return improved;
  }

  let hudSendTime = 0;
  function sendPhoneHud(now) {
    if (!net || now - hudSendTime < 1000 / cfg.NET.hudHz) return;
    hudSendTime = now;
    for (const h of humans) {
      if (h.player.kind !== 'phone' || !h.player.connId) continue;
      const rr = race.racers.find(x => x.id === h.id);
      sendTo(h.player, { t: 'hud', phase, place: rr.place, total: racers.length, lap: Math.max(1, Math.min(rr.lap, cfg.RACE.laps)), laps: cfg.RACE.laps, item: h.item, rolling: h.rolling > 0, boost: h.state.boostTime > 0, drift: h.state.driftTier, finished: rr.finished });
    }
  }

  // ---------- Fő ciklus ----------
  let acc = 0, last = performance.now(), frames = 0, fpsTime = last, hudTime = 0;
  const stats = { steps: 0, fps: 0 };
  const cameraInside = h => p => {
    const q = queryTrack(track, p.x, p.z, h.camHint);
    h.camHint = q.index;
    const limit = q.halfWidth + cfg.TRACK.shoulder - 0.8;
    if (Math.abs(q.lateral) > limit) {
      const over = Math.abs(q.lateral) - limit, side = Math.sign(q.lateral);
      p.x -= q.rx * side * over; p.z -= q.rz * side * over;
      p.y += Math.min(over, 6) * 0.7;
    }
    p.y = Math.max(p.y, q.y + 1.5);
  };

  function orbitView(dt) {
    orbit += dt * 0.08;
    view.updateShadows(trackView.center.x, 0, trackView.center.z);
    const c = trackView.center, r = trackView.span * 0.5;
    orbitCam.position.set(c.x + Math.cos(orbit) * r, 110, c.z + Math.sin(orbit) * r);
    orbitCam.lookAt(c.x, 0, c.z);
    view.renderView(orbitCam, { x: 0, y: 0, w: 1, h: 1 });
  }

  function frame(now) {
    let elapsed = (now - last) / 1000;
    last = now;
    if (elapsed > 0.25) elapsed = 0.25;

    if (race) {
      acc += elapsed;
      while (acc >= DT) {
        if (phase === 'results') {
          for (const r of racers) {
            if (!r.brain) r.brain = createAiBrain(3, 'normal', cfg);
            savePrev(r);
            stepKart(r.state, aiInput(r.state, r.brain, track, cfg, DT, 0.7), track, cfg, DT);
            r.state.events.length = 0;
          }
        } else simStep(now);
        acc -= DT;
        stats.steps++;
      }
      if (phase !== 'results') handleEvents(now);
      const a = phase === 'countdown' ? 1 : acc / DT;
      for (const r of racers) {
        let dh = r.state.h - r.prev.h;
        dh = Math.atan2(Math.sin(dh), Math.cos(dh));
        const x = r.prev.x + (r.state.x - r.prev.x) * a, y = r.prev.y + (r.state.y - r.prev.y) * a;
        const z = r.prev.z + (r.state.z - r.prev.z) * a, h = r.prev.h + dh * a;
        r.model.root.position.set(x, y, z);
        r.model.root.rotation.y = h;
        r.model.tilt.rotation.x = -r.state.pitch;
        r.model.tilt.rotation.z = -r.state.roll;
        r.model.update(r.state, elapsed, queryTrack(track, r.state.x, r.state.z, r.state.hint).y);
        fx.kartFx(r.state, elapsed);
        r.render = { x, y, z, h };
      }
      items.boxes.forEach((b, i) => {
        const m = boxMeshes[i];
        m.visible = b.active;
        m.rotation.y += elapsed * 2;
        m.rotation.x = Math.sin(now / 700 + i) * 0.3;
        m.position.y = b.y + Math.sin(now / 300 + i) * 0.15;
      });
      const seen = new Set();
      for (const p of items.projectiles) {
        seen.add(p.id);
        let m = projMeshes.get(p.id);
        if (!m) { m = part(bombGeo, '#0f172a', { outline: 0.04 }); itemGroup.add(m); projMeshes.set(p.id, m); }
        m.position.set(p.x, p.y, p.z);
        m.rotation.x += elapsed * 8;
        if (Math.random() < 0.6) fx.emit(p.x, p.y + 0.6, p.z, '#f97316', { vy: 2, spread: 1, t: 0.2, g: 0 });
      }
      for (const [id, m] of projMeshes) if (!seen.has(id)) { itemGroup.remove(m); projMeshes.delete(id); }
      const seenH = new Set();
      for (const hz of items.hazards) {
        seenH.add(hz.id);
        let m = hazardMeshes.get(hz.id);
        if (!m) { m = new THREE.Mesh(oilGeo, oilMat); m.rotation.x = -Math.PI / 2; itemGroup.add(m); hazardMeshes.set(hz.id, m); }
        m.position.set(hz.x, hz.y + 0.05, hz.z);
      }
      for (const [id, m] of hazardMeshes) if (!seenH.has(id)) { itemGroup.remove(m); hazardMeshes.delete(id); }

      for (const h of humans) audio.engine(h.id, h.state.speed, h.state.boostTime > 0, 0.05 / Math.max(1, humans.length * 0.7));

      const lay = layoutNow();
      if (humans.length) {
        // árnyék a játékosok középpontja körül
        let sx = 0, sy = 0, sz = 0;
        for (const h of humans) { const rp = h.render || h.state; sx += rp.x; sy += rp.y; sz += rp.z; }
        view.updateShadows(sx / humans.length, sy / humans.length, sz / humans.length);
        humans.forEach((h, i) => {
          const rp = h.render || h.state;
          h.cam.follow(rp.x, rp.y, rp.z, rp.h ?? h.state.h, elapsed, { constrain: cameraInside(h), boosting: h.state.boostTime > 0 });
          view.renderView(h.cam.camera, lay[i]);
        });
      } else orbitView(elapsed);
      hudTime += elapsed;
      if (hudTime > 0.1 && phase !== 'results') { hudTime = 0; updateHud(now); drawMinimap(); }
      if (phase !== 'results') sendPhoneHud(now);
    } else {
      orbitView(elapsed);
      if (players.some(p => !p.online && p.kind === 'phone' && now - p.offlineSince > 60000)) {
        for (let i = players.length - 1; i >= 0; i--) if (!players[i].online && players[i].kind === 'phone' && now - players[i].offlineSince > 60000) players.splice(i, 1);
        broadcastLobby();
      }
    }
    trackView.tick(elapsed);
    fx.update(elapsed);

    frames++;
    if (now - fpsTime >= 500) {
      stats.fps = Math.round(frames * 1000 / (now - fpsTime));
      frames = 0;
      fpsTime = now;
      const q = params.get('quality') ? +params.get('quality') : view.adapt(stats.fps);
      $('fps').textContent = `${stats.fps} fps · ${Math.round(q * 100)}%`;
    }
    requestAnimationFrame(frame);
  }

  // Tesztekhez és hibakereséshez
  window.__kartRacer = {
    get phase() { return phase; }, get racers() { return racers; }, get race() { return race; }, get players() { return players; },
    get code() { return code; }, get items() { return items; }, get track() { return track; }, cfg, stats, settings,
    get drawCalls() { return view.renderer.info.render.calls; },
    startRace, toLobby, toggleKeyboardPlayer, enterSolo, touchpad, get soloMode() { return soloMode; },
    get state() { const k = racers.find(r => r.id === 'kbd'); return k ? k.state : null; },
  };

  if (params.get('debug') === '1') import('./debug.js').then(m => m.createDebugPanel(cfg));
  if (params.get('solo') === '1') enterSolo(); else openNet();
  document.body.classList.add('ready');
  requestAnimationFrame(frame);
}

start().catch(err => {
  console.error(err);
  const box = $('error');
  box.hidden = false;
  box.querySelector('p').textContent = `Nem sikerült elindítani: ${err.message}`;
});
