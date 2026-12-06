// Alkony-ring – fő program: betöltés, menük, futamok vezérlése, megjelenítés, hang, HUD.
// A szabályok és a fizika a src/sim mappában vannak (fix 60 Hz); itt csak a kirajzolás és a kezelés történik.
import * as THREE from 'three';
import * as CFG from '../config.js';
import { CHARACTERS, characterById } from './characters.js';
import { createInput } from './input.js';
import { createStore, safeStorage } from './storage.js';
import { createMenus } from './menu.js';
import { buildTrack, queryTrack } from '../sim/trackmath.js';
import { fmtTime, checkpointAlong } from '../sim/race.js';
import { prepareAiLine, steerToward } from '../sim/ai.js';
import { ITEM_LABELS, ITEM_ICONS } from '../sim/items.js';
import { sampleGhost } from '../sim/ghost.js';
import { createSession } from '../sim/session.js';
import { createStepper } from '../sim/stepper.js';
import { createRenderer, createChaseCamera } from '../view/render.js';
import { buildTrackMeshes } from '../view/track.js';
import { createKartModel, preloadModels, registerModel, unregisterModel } from '../view/kart.js';
import { createSkinStore, YAWS, SKIN_LIMITS, packEntries } from './skins.js';
import { sourceEntries, convertSource } from './source-pack.js';
import { readZipIndex, extractEntry } from './zip.js';
import { createEffects } from '../view/effects.js';
import { createAudio } from '../view/audio.js';
import { createSkidMarks } from '../view/skid.js';
import { createPhoneHost } from '../net/phones.js';
import { drawQR } from '../net/qr.js';

const $ = id => document.getElementById(id);
const cfg = JSON.parse(JSON.stringify({ ...CFG }));
const DT = 1 / cfg.SIM_HZ;
const DIFF_LABEL = { konnyu: 'Könnyű', normal: 'Közepes', nehez: 'Nehéz' };

boot().catch(err => {
  console.error(err);
  $('loading').textContent = 'A játék nem tudott elindulni. Töltsd újra az oldalt.';
});

async function boot() {
  const params = new URLSearchParams(location.search);
  const rawStorage = safeStorage();
  const store = createStore(rawStorage);
  const firstRun = rawStorage.getItem('alkony.v1.settings') == null;
  const settings = store.loadSettings(CHARACTERS.map(c => c.id));
  if (firstRun && typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches) {
    settings.shake = false; settings.flash = false; settings.motion = false; // a rendszer kérését alapból tiszteletben tartjuk
  }
  if (params.get('gfx') === 'light') settings.gfx = 'light';
  let records = store.loadRecords();
  let savedGhost = store.loadGhost();
  if (savedGhost && records.lap == null) savedGhost = null; // rekord nélkül a szellem sem érvényes
  const saveSettings = () => store.saveSettings(settings);

  // ---------- Pálya és jelenet ----------
  const def = await (await fetch(new URL('../../assets/track/alkony-ring.json', import.meta.url))).json();
  const track = buildTrack(def, cfg.TRACK.sampleSpacing);
  prepareAiLine(track, cfg);
  await preloadModels(CHARACTERS, new URL('../../assets/models/', import.meta.url));

  const view = createRenderer($('view'), cfg);
  const { scene, renderer } = view;
  const trackView = buildTrackMeshes(track, cfg);
  scene.add(trackView.group);
  view.setEnvironment(trackView.env);
  view.setQuality(settings.gfx, trackView.decor);
  const fx = createEffects(scene);
  const skid = createSkidMarks(scene);
  const audio = createAudio();
  const cams = Array.from({ length: 8 }, () => createChaseCamera(cfg)); // játékosonként egy kamera (osztott képernyő)
  const orbitCam = new THREE.PerspectiveCamera(55, 1, 1, 3000);
  const kartGroup = new THREE.Group(), itemGroup = new THREE.Group();
  scene.add(kartGroup, itemGroup);

  const applySettings = () => {
    audio.setVolumes({ master: settings.volMaster, engine: settings.volEngine, sfx: settings.volSfx, music: settings.volMusic });
    for (const c of cams) c.options({ shake: settings.shake, motion: settings.motion });
    view.setQuality(settings.gfx, trackView.decor);
  };
  applySettings();

  // Ellenőrzőpont-kapuk: két világító oszlop a pálya szélén; a következő kapu türkizen világít.
  const cpCount = Math.max(4, Math.floor(track.length / cfg.RACE.checkpointSpacing));
  const cpMatIdle = new THREE.MeshBasicMaterial({ color: '#ffcd69' }), cpMatNext = new THREE.MeshBasicMaterial({ color: '#7ff5e2' });
  const postMat = new THREE.MeshStandardMaterial({ color: '#27324c', roughness: 0.6 });
  const cpMarks = [];
  for (let c = 1; c < cpCount; c++) {
    const smp = track.samples[Math.round((c / cpCount) * track.length / track.step) % track.count];
    const lamps = [];
    for (const side of [-1, 1]) {
      const lat = side * (smp.w / 2 + cfg.TRACK.curbWidth + 0.7);
      const x = smp.x - smp.tz * lat, z = smp.z + smp.tx * lat, y = smp.y + lat * smp.bank;
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 3.2, 8), postMat);
      post.position.set(x, y + 1.6, z);
      const lamp = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), cpMatIdle);
      lamp.position.set(x, y + 3.6, z);
      scene.add(post, lamp);
      lamps.push(lamp);
    }
    cpMarks[c] = lamps;
  }

  // ---------- Bemenet és menük ----------
  const input = createInput(window, cfg, () => settings.deadzone);
  input.bindTouch($('touch'));
  const coarse = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
  const unlock = () => { audio.unlock(); applySettings(); };
  window.addEventListener('pointerdown', unlock);
  window.addEventListener('keydown', unlock);

  const menus = createMenus($('menus'), {
    sound: name => audio.enabled && audio.sfx[name] && audio.sfx[name](),
    onChange: () => { applySettings(); saveSettings(); },
  });
  const opt = (key, label, options) => ({ kind: 'option', key, label, options, get: () => settings[key], set: v => { settings[key] = v; } });
  const tog = (key, label) => ({ kind: 'toggle', key, label, get: () => settings[key], set: v => { settings[key] = v; } });
  const rng = (key, label, min = 0, max = 1, step = 0.1, format) => ({ kind: 'range', key, label, min, max, step, format, get: () => settings[key], set: v => { settings[key] = v; } });

  let screen = 'menu';          // 'menu' | 'play'

  // ---------- Játékosok: billentyűzet, külön kontrollerek, telefonok ----------
  const transport = params.get('net') === 'local' ? 'local' : 'peer';
  const padPlayers = new Set();   // külön játékosként beszállt kontrollerek (gamepad index)
  let localOn = true, lobbyDirty = false, stateKey = '', stateTime = 0, phoneHudTime = 0;
  const phoneActs = [];
  const phones = createPhoneHost({
    cfg, transport, characters: CHARACTERS.map(c => c.id),
    onChange: () => { lobbyDirty = true; stateKey = ''; },
    onAction: (cid, a) => phoneActs.push({ cid, a }),
  });
  const PLAYER_COLORS = ['#ffcd69', '#7ff5e2', '#ff9d8a', '#c9a0ff', '#9be37a', '#6fb6ff', '#ff8fd0', '#ffffff'];
  // ---------- Saját skinek (helyi fájlból; a böngészőben maradnak) ----------
  const skins = createSkinStore({ register: registerModel, unregister: unregisterModel });
  let skinPref = { id: '', all: false };
  try { const raw = JSON.parse(rawStorage.getItem('alkony.v1.skin') || 'null'); if (raw && typeof raw === 'object') skinPref = { id: typeof raw.id === 'string' ? raw.id : '', all: raw.all === true }; } catch { /* hibás mentés: alapértékek */ }
  const saveSkinPref = () => { try { rawStorage.setItem('alkony.v1.skin', JSON.stringify(skinPref)); } catch { /* nincs tároló */ } };
  await skins.loadAll();
  if (!skins.byId(skinPref.id)) skinPref.id = '';
  const skinOptions = [];
  const refreshSkinOptions = () => { skinOptions.length = 0; skinOptions.push({ value: '', label: 'nincs' }, ...skins.list.map(s => ({ value: s.id, label: s.name }))); };
  refreshSkinOptions();
  // Egy alapkarakter külseje saját skinnel: a statok és a kart színei maradnak, a figura a betöltött modell.
  const withSkin = (c, skin) => (skin ? { ...c, model: undefined, driver: skins.key(skin.id), driverYaw: skin.yaw, custom: true, skinName: skin.name } : c);
  const fileInput = document.createElement('input');
  fileInput.type = 'file'; fileInput.accept = '.glb,model/gltf-binary'; fileInput.multiple = true; fileInput.hidden = true; fileInput.id = 'skin-file';
  document.body.append(fileInput);
  fileInput.addEventListener('change', async () => {
    const files = fileInput.files;
    if (!files || !files.length) return;
    toast('Skinek betöltése…');
    const res = await skins.addFiles(files);
    fileInput.value = '';
    refreshSkinOptions();
    if (res.added.length && !skinPref.id) { skinPref.id = res.added[0].id; saveSkinPref(); }
    const heavy = res.added.filter(s => s.triangles > SKIN_LIMITS.warnTriangles);
    const parts = [];
    if (res.added.length) parts.push(`${res.added.length} skin betöltve`);
    if (heavy.length) parts.push(`${heavy.map(s => s.name).join(', ')}: nagyon részletes modell, lassíthat`);
    if (res.problems.length) parts.push(res.problems.slice(0, 3).join(' · '));
    toast(parts.join(' · ') || 'Nem volt betölthető fájl.', 6000);
    if (menus.active) menus.render();
  });

  // Helyi skincsomag (ZIP): a böngésző helyben olvassa be; a kiválasztott modellt csomagolja ki és tölti be.
  let pack = null;                 // { blob, name, list: [{ entry, label }] }
  let packSel = 0;
  const packOptions = [];
  const zipInput = document.createElement('input');
  zipInput.type = 'file'; zipInput.accept = '.zip,application/zip'; zipInput.hidden = true; zipInput.id = 'skin-zip';
  document.body.append(zipInput);
  zipInput.addEventListener('change', async () => {
    const f = zipInput.files && zipInput.files[0];
    zipInput.value = '';
    if (!f) return;
    try {
      if (f.size > 128 * 1024 * 1024) throw Error('A ZIP legfeljebb 128 MB lehet');
      const index = await readZipIndex(f);
      const entries = [...packEntries(index), ...sourceEntries(index, SKIN_LIMITS.maxBytes)];
      if (!entries.length) throw Error('nincs .glb, .dae vagy .obj modell');
      const newItems = entries.map(it => ({ ...it, blob: f }));
      const list = [...(pack?.list || []), ...newItems];
      packSel = list.length - newItems.length;
      pack = { name: String(f.name).slice(0, 40), list };
      packOptions.length = 0;
      list.forEach((it, value) => packOptions.push({ value, label: it.label }));
      toast(`Csomag hozzáadva: ${newItems.length} modell.`, 5000);
    } catch (e) { toast(`A csomag nem nyitható meg: ${e.message}.`, 6000); }
    if (menus.active) menus.show('skins', pack ? 'packItem' : 'pack');
  });
  async function loadFromPack() {
    if (!pack) return;
    const it = pack.list[packSel];
    if (!it) return;
    toast('Betöltés a csomagból…');
    try {
      const data = it.parts ? await convertSource(it.blob, it, SKIN_LIMITS.maxBytes) : await extractEntry(it.blob, it.entry, SKIN_LIMITS.maxBytes);
      const res = await skins.addFiles([{ name: it.parts ? it.label + ".glb" : it.entry.name, size: data.byteLength, arrayBuffer: async () => data }]);
      refreshSkinOptions();
      if (res.added.length) { skinPref.id = res.added[0].id; saveSkinPref(); }
      toast([res.added.length ? `${res.added[0].name} betöltve és kiválasztva` : '', ...res.problems.slice(0, 2)].filter(Boolean).join(' · '), 6000);
    } catch (e) { toast(`Nem sikerült betölteni: ${e.message}.`, 6000); }
    if (menus.active) menus.render();
  }

  // A futam emberi résztvevői, legfeljebb négyen. Ha senki más nincs, a billentyűzetes játékos mindig indul.
  function roster() {
    const out = [], used = new Set();
    const take = pref => { const c = CHARACTERS.find(x => x.id === pref && !used.has(x.id)) || CHARACTERS.find(x => !used.has(x.id)); used.add(c.id); return c; };
    const ph = phones.list.filter(x => !phones.isLost(x.cid)); // a néma (levált) telefon nem indul
    if (localOn || (!ph.length && !padPlayers.size)) { const c = take(settings.character); out.push({ id: 'p1', kind: 'local', name: c.name, char: c.id, stats: c.stats, via: 'billentyűzet' }); }
    for (const idx of padPlayers) { const c = take(null); out.push({ id: 'pad' + idx, kind: 'pad', pad: idx, name: c.name, char: c.id, stats: c.stats, via: `${idx + 1}. kontroller` }); }
    for (const x of ph) { const c = take(x.char); out.push({ id: 'ph-' + x.cid, kind: 'phone', cid: x.cid, name: x.name, char: c.id, stats: c.stats, via: 'telefon' }); }
    const people = out.slice(0, cfg.NET.maxPlayers);
    // saját skin: az első játékos a kiválasztottat kapja; kérésre a többiek sorban a többi betöltött skint
    const mine = skins.byId(skinPref.id), rest = skins.list.filter(s => s !== mine);
    people.forEach((h, i) => {
      const skin = i === 0 ? mine : (skinPref.all && mine ? rest[i - 1] : null);
      h.look = withSkin(characterById(h.char), skin);
      if (skin && h.kind !== 'phone') h.name = skin.name;
    });
    return people;
  }
  function joinUrl() {
    const u = new URL('play/', location.href);
    u.search = ''; u.hash = '';
    u.searchParams.set('r', phones.code);
    if (transport === 'local') u.searchParams.set('net', 'local');
    return u.href;
  }
  let lobbyEl = null, lobbyQr = '';
  function renderLobby(el) {
    if (!lobbyEl) {
      lobbyEl = document.createElement('div');
      lobbyEl.className = 'lobby';
      lobbyEl.innerHTML = '<div class="lobby-join"><canvas class="lobby-qr" hidden></canvas><div class="lobby-code"></div><div class="lobby-url"></div></div><ol class="lobby-list"></ol>';
    }
    if (lobbyEl.parentNode !== el) { el.innerHTML = ''; el.append(lobbyEl); }
    const qr = lobbyEl.querySelector('.lobby-qr'), code = lobbyEl.querySelector('.lobby-code'), url = lobbyEl.querySelector('.lobby-url');
    const ready = phones.status === 'ready' || phones.status === 'reconnecting';
    qr.hidden = !ready;
    if (ready) {
      const link = joinUrl();
      if (lobbyQr !== link) { lobbyQr = link; try { drawQR(qr, link, 150); } catch { qr.hidden = true; } }
      code.textContent = `Szobakód: ${phones.code}`;
      const local = /^(localhost|127\.|\[::1\])/.test(location.hostname);
      url.textContent = local ? 'Ez a cím csak ezen a gépen él. Telefonhoz a játéknak a hálózaton, HTTPS-címen kell futnia.' : `Olvasd be a kódot a telefonnal, vagy nyisd meg: ${link.replace(/^https?:\/\//, '')}`;
    } else {
      code.textContent = phones.status === 'starting' ? 'Kapcsolódás…' : phones.status === 'error' ? 'Nem sikerült kapcsolódni' : 'Telefonok: kikapcsolva';
      url.textContent = phones.status === 'error' ? 'A telefonos kapcsolathoz internet kell. A kontrollerek és a billentyűzet enélkül is működnek.' : 'A telefonok fogadását az alábbi gombbal kapcsolod be.';
    }
    const list = lobbyEl.querySelector('.lobby-list');
    list.innerHTML = '';
    roster().forEach((h, i) => {
      const li = document.createElement('li');
      const dot = document.createElement('i'); dot.style.background = PLAYER_COLORS[i];
      const b = document.createElement('b'); b.textContent = h.name;
      const sp = document.createElement('span'); sp.textContent = h.kind === 'phone' ? `telefon · ${characterById(h.char).name}` : h.via;
      li.append(dot, b, sp);
      list.append(li);
    });
  }
  let session = null, mode = 'trial', paused = false, pauseNote = '', settingsBack = 'main';
  let sessionCount = 0, resultRows = null, resultHead = '';

  menus.define({
    id: 'main', title: 'Válassz futamot',
    note: () => (records.lap ? `Legjobb köröd az Időfutamban: ${fmtTime(records.lap)}` : 'Még nincs mentett köröd. Az Időfutam megjegyzi a legjobbat.'),
    extra: el => {
      const ch = characterById(settings.character);
      el.innerHTML = '';
      const card = document.createElement('div');
      card.className = 'racer-card';
      const img = document.createElement('img');
      img.alt = '';
      img.src = new URL(`../../assets/portraits/${encodeURIComponent(ch.id)}.webp`, import.meta.url).href;
      const txt = document.createElement('div');
      const mySkin = skins.byId(skinPref.id);
      const b = document.createElement('b'); b.textContent = mySkin ? mySkin.name : ch.name;
      const sp = document.createElement('span'); sp.textContent = mySkin ? `saját skin · ${ch.name} kartjában` : `${ch.tagline} · ${ch.weightClass}`;
      txt.append(b, sp);
      card.append(img, txt);
      el.append(card);
    },
    rows: [
      { kind: 'button', key: 'trial', label: 'Időfutam', value: () => 'szellemgokarttal', action: () => start('trial') },
      { kind: 'button', key: 'race', label: 'Gyors verseny', value: () => { const n = roster().length; return n > 1 ? `${settings.laps} kör · ${n} játékos` : `${settings.laps} kör · 3 ellenfél`; }, action: () => start('race') },
      opt('character', 'Versenyző', CHARACTERS.map(c => ({ value: c.id, label: c.name }))),
      opt('difficulty', 'Ellenfelek', Object.entries(DIFF_LABEL).map(([value, label]) => ({ value, label }))),
      rng('laps', 'Körök száma', 1, 5, 1, v => `${v}`),
      tog('items', 'Tárgydobozok'),
      { kind: 'button', key: 'lobby', label: 'Játékosok és telefonok', value: () => `${roster().length} játékos`, action: () => menus.show('lobby') },
      { kind: 'button', key: 'skins', label: 'Saját skinek', value: () => (skins.list.length ? `${skins.list.length} betöltve` : 'betöltés fájlból'), action: () => menus.show('skins') },
      { kind: 'button', key: 'settings', label: 'Beállítások', action: () => { settingsBack = 'main'; menus.show('settings'); } },
    ],
  });
  menus.define({
    id: 'skins', title: 'Saját skinek',
    note: () => `GLB-fájlt vagy GLB/DAE/OBJ modelleket tartalmazó ZIP-et nyithatsz meg a saját gépedről (legfeljebb ${SKIN_LIMITS.maxFiles} darab). A fájlok a böngésződben maradnak, a játék sehová nem tölti fel őket. Csak olyan modellt használj, amelyhez jogod van.`,
    rows: [
      { kind: 'button', key: 'load', label: 'Skin betöltése fájlból (.glb)', action: () => fileInput.click() },
      { kind: 'button', key: 'pack', label: 'Helyi skincsomag megnyitása (.zip)', value: () => (pack ? `${pack.list.length} modell` : ''), action: () => zipInput.click() },
      { kind: 'option', key: 'packItem', label: 'Modell a csomagból', options: packOptions, hidden: () => !pack, get: () => packSel, set: v => { packSel = v; } },
      { kind: 'button', key: 'packLoad', label: 'A kiválasztott betöltése a csomagból', hidden: () => !pack, value: () => (pack && pack.list[packSel] ? pack.list[packSel].label : ''), action: () => { loadFromPack(); } },
      { kind: 'option', key: 'skin', label: 'Az én skinem', options: skinOptions, hidden: () => !skins.list.length, get: () => skinPref.id, set: v => { skinPref.id = v; saveSkinPref(); } },
      { kind: 'option', key: 'yaw', label: 'Forgatás (ha rossz irányba néz)', options: YAWS.map(y => ({ value: y, label: `${y}°` })), hidden: () => !skins.byId(skinPref.id), get: () => (skins.byId(skinPref.id) || { yaw: 0 }).yaw, set: v => { skins.setYaw(skinPref.id, v); } },
      { kind: 'toggle', key: 'all', label: 'A többi játékos is skint kap', hidden: () => skins.list.length < 2, get: () => skinPref.all, set: v => { skinPref.all = v; saveSkinPref(); } },
      { kind: 'button', key: 'delete', label: 'A kiválasztott skin törlése', hidden: () => !skins.byId(skinPref.id), value: () => (skins.byId(skinPref.id) || { name: '' }).name, action: async () => { await skins.remove(skinPref.id); skinPref.id = ''; saveSkinPref(); refreshSkinOptions(); menus.show('skins'); toast('A skin törölve erről a gépről.'); } },
      { kind: 'button', key: 'back', label: 'Vissza', action: () => menus.show('main', 'skins') },
    ],
  });
  menus.define({
    id: 'lobby', title: 'Játékosok és telefonok',
    note: () => 'Legfeljebb 8 játékos: négyig osztott képernyő, afölött közös kamera. Kontrollerrel az Ⓧ gombbal szállsz be vagy ki; a telefon a QR-kóddal csatlakozik.',
    extra: renderLobby,
    rows: [
      { kind: 'button', key: 'go', label: 'Verseny indítása', value: () => { const n = roster().length; return `${n} játékos · ${Math.max(0, cfg.RACE.racers - n)} gépi ellenfél`; }, action: () => start('race') },
      { kind: 'button', key: 'phones', label: 'Telefonok fogadása', value: () => ({ off: 'Bekapcsolás', starting: 'Kapcsolódás…', ready: `Be · ${phones.code}`, reconnecting: 'Újracsatlakozás…', error: 'Újrapróbálás' }[phones.status] || ''), action: () => { phones.start(); } },
      { kind: 'toggle', key: 'local', label: 'Billentyűzetes játékos', get: () => localOn, set: v => { localOn = v; } },
      { kind: 'button', key: 'back', label: 'Vissza', action: () => menus.show('main', 'lobby') },
    ],
  });
  menus.define({
    id: 'settings', title: 'Beállítások',
    rows: [
      rng('volMaster', 'Fő hangerő'), rng('volEngine', 'Motorhang'), rng('volSfx', 'Effektek'), rng('volMusic', 'Zene'),
      tog('shake', 'Kamerarázás'), tog('flash', 'Erős villanás'), tog('motion', 'Mozgásos effekt (táguló látószög)'),
      opt('gfx', 'Grafika', [{ value: 'normal', label: 'Normál' }, { value: 'light', label: 'Könnyű' }]),
      rng('deadzone', 'Kontroller holtzóna', 0, 0.4, 0.05, v => `${Math.round(v * 100)}%`),
      tog('ghost', 'Szellemgokart'),
      { kind: 'button', key: 'clear', label: 'Rekordok törlése', action: () => { store.clearRecords(); records = store.loadRecords(); savedGhost = null; toast('A rekordok törölve.'); } },
      { kind: 'button', key: 'back', label: 'Vissza', action: () => menus.show(settingsBack, 'settings') },
    ],
  });
  menus.define({
    id: 'pause', title: 'Szünet',
    note: () => pauseNote || (mode === 'trial' ? (records.lap ? `Legjobb kör: ${fmtTime(records.lap)}` : 'Időfutam') : 'Gyors verseny'),
    rows: [
      { kind: 'button', key: 'resume', label: 'Folytatás', action: () => resume() },
      { kind: 'button', key: 'restart', label: 'Újrakezdés', action: () => start(mode) },
      { kind: 'button', key: 'settings', label: 'Beállítások', action: () => { settingsBack = 'pause'; menus.show('settings'); } },
      { kind: 'button', key: 'quit', label: 'Főmenü', action: () => toMenu() },
    ],
  });
  menus.define({
    id: 'results', title: 'Eredmény',
    extra: el => {
      el.innerHTML = '';
      if (!resultRows) return;
      const head = document.createElement('div');
      head.className = 'result-head';
      head.textContent = resultHead;
      const table = document.createElement('table');
      table.className = 'results';
      table.innerHTML = '<thead><tr><th>Hely</th><th>Versenyző</th><th>Idő</th><th>Legjobb kör</th></tr></thead>';
      const body = document.createElement('tbody');
      for (const r of resultRows) {
        const tr = document.createElement('tr');
        if (r.human) tr.className = 'me';
        for (const [text, cls] of [[`${r.place}.`, ''], [r.human ? (r.solo ? `${r.name} (te)` : `${r.name} · ${r.via}`) : r.name, ''], [r.time == null ? 'nem ért célba' : fmtTime(r.time), 'num'], [fmtTime(r.best), 'num']]) {
          const td = document.createElement('td');
          td.textContent = text;
          if (cls) td.className = cls;
          tr.append(td);
        }
        body.append(tr);
      }
      table.append(body);
      el.append(head, table);
    },
    rows: [
      { kind: 'button', key: 'again', label: 'Visszavágó', action: () => start('race') },
      { kind: 'button', key: 'quit', label: 'Főmenü', action: () => toMenu() },
    ],
  });
  // elsődleges gombok kiemelése
  document.querySelectorAll('#panel-main .row')[0].classList.add('primary');
  document.querySelectorAll('#panel-results .row')[0].classList.add('primary');
  document.querySelectorAll('#panel-pause .row')[0].classList.add('primary');

  // ---------- HUD segédek ----------
  const hud = { place: $('hud-place'), placeOf: $('hud-place-of'), lap: $('hud-lap'), speed: $('hud-speed'), time: $('hud-time'), best: $('hud-best'),
    turbo: $('hud-turbo'), turboFill: $('hud-turbo-fill'), turboLabel: $('hud-turbo-label'), item: $('hud-item'), itemIcon: $('hud-item-icon'), itemName: $('hud-item-name'),
    banner: $('hud-banner'), wrong: $('hud-wrong'), count: $('countdown'), flash: $('flash'), toast: $('toast') };
  const cache = new Map();
  const setText = (el, text) => { if (cache.get(el) !== text) { cache.set(el, text); el.textContent = text; } };
  let bannerTimer = 0, toastTimer = 0;
  function banner(text, ms = 1800) {
    hud.banner.textContent = text;
    hud.banner.classList.add('on');
    clearTimeout(bannerTimer);
    bannerTimer = setTimeout(() => hud.banner.classList.remove('on'), ms);
  }
  function toast(text, ms = 3200) {
    hud.toast.textContent = text;
    hud.toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { hud.toast.hidden = true; }, ms);
  }
  function flash(strength = 0.5) {
    if (!settings.flash) return;
    hud.flash.style.transition = 'none';
    hud.flash.style.opacity = String(strength);
    requestAnimationFrame(() => { hud.flash.style.transition = 'opacity .28s ease-out'; hud.flash.style.opacity = '0'; });
  }

  // Minitérkép: a pálya vonala egyszer kiszámolva, a pontok képkockánként
  const mini = $('minimap'), mctx = mini.getContext('2d');
  let mb = { minX: Infinity, maxX: -Infinity, minZ: Infinity, maxZ: -Infinity };
  for (const s of track.samples) { mb.minX = Math.min(mb.minX, s.x); mb.maxX = Math.max(mb.maxX, s.x); mb.minZ = Math.min(mb.minZ, s.z); mb.maxZ = Math.max(mb.maxZ, s.z); }
  const mscale = Math.min((mini.width - 16) / (mb.maxX - mb.minX), (mini.height - 16) / (mb.maxZ - mb.minZ));
  const mx = x => mini.width - 8 - (x - mb.minX) * mscale - ((mini.width - 16) - (mb.maxX - mb.minX) * mscale) / 2;
  const mz = z => 8 + (z - mb.minZ) * mscale + ((mini.height - 16) - (mb.maxZ - mb.minZ) * mscale) / 2;
  const miniPath = new Path2D();
  track.samples.forEach((s, i) => { if (i % 4 === 0) (i ? miniPath.lineTo(mx(s.x), mz(s.z)) : miniPath.moveTo(mx(s.x), mz(s.z))); });
  miniPath.closePath();
  function drawMinimap(ghostPos) {
    mctx.clearRect(0, 0, mini.width, mini.height);
    mctx.lineJoin = 'round';
    mctx.strokeStyle = '#f3dfad'; mctx.lineWidth = 5; mctx.stroke(miniPath);
    mctx.strokeStyle = '#3a4656'; mctx.lineWidth = 3; mctx.stroke(miniPath);
    const s0 = track.samples[0];
    mctx.fillStyle = '#fff'; mctx.fillRect(mx(s0.x) - 1, mz(s0.z) - 5, 2, 10);
    if (ghostPos) { mctx.fillStyle = '#bfe9ffaa'; mctx.beginPath(); mctx.arc(mx(ghostPos.x), mz(ghostPos.z), 3.2, 0, 7); mctx.fill(); }
    for (const r of [...racers].reverse()) {
      mctx.fillStyle = r.rr.human ? '#ffcd69' : '#e77a64';
      mctx.beginPath(); mctx.arc(mx(r.rr.state.x), mz(r.rr.state.z), r.rr.human ? 4.2 : 3.2, 0, 7); mctx.fill();
    }
  }

  // ---------- Futam indítása, szünet, kilépés ----------
  let racers = [];              // { rr (a szimuláció versenyzője), model, prev, render, wasBoost, shield }
  let ghostModel = null, ghostPos = null, activeGhost = null;
  let boxMeshes = [], projMeshes = new Map(), hazardMeshes = new Map();
  const stepper = createStepper(DT);
  let shared = false;           // 4 játékos fölött: egy közös kamera, névcímkékkel és állástáblával
  const sharedCam = new THREE.PerspectiveCamera(48, 1, 1, 3000), sharedPos = new THREE.Vector3(), sharedLook = new THREE.Vector3(), tagVec = new THREE.Vector3();
  let sharedFirst = true, boardEl = null;
  let views = [];               // emberi játékosonként: { rr, src, racer, cam, hint, el, lost }
  const pending = new Map();    // visszahelyezési kérések (játékos-azonosító → igaz)
  let lastCount = -1, nextCp = -1, wasPad = false;

  const boxGeo = new THREE.BoxGeometry(1.5, 1.5, 1.5), boxMat = new THREE.MeshStandardMaterial({ color: '#ffcd69', emissive: '#8a5a12', roughness: 0.3, metalness: 0.2, transparent: true, opacity: 0.9 });
  const bombGeo = new THREE.SphereGeometry(0.55, 14, 10), bombMat = new THREE.MeshBasicMaterial({ color: '#ff8a5c' });
  const oilGeo = new THREE.CircleGeometry(1.7, 20), oilMat = new THREE.MeshBasicMaterial({ color: '#11161f', transparent: true, opacity: 0.85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
  const shieldGeo = new THREE.SphereGeometry(1.9, 18, 12), shieldMat = new THREE.MeshBasicMaterial({ color: '#7ff5e2', transparent: true, opacity: 0.22, depthWrite: false });
  const ghostMat = new THREE.MeshBasicMaterial({ color: '#bfe9ff', transparent: true, opacity: 0.32, depthWrite: false });

  function clearSession() {
    for (const r of racers) kartGroup.remove(r.model.root);
    racers = [];
    if (ghostModel) { kartGroup.remove(ghostModel.root); ghostModel = null; }
    itemGroup.clear();
    boxMeshes = []; projMeshes = new Map(); hazardMeshes = new Map();
    skid.clear();
    audio.silence();
    ghostPos = null; activeGhost = null;
  }

  function start(m) {
    mode = m;
    clearSession();
    sessionCount++;
    const people = m === 'trial' ? roster().slice(0, 1) : roster();
    const others = CHARACTERS.filter(c => !people.some(h => h.char === c.id));
    const nBots = m === 'trial' ? 0 : Math.max(0, cfg.RACE.racers - people.length);
    const pick = [];
    for (let i = 0; pick.length < nBots && i < others.length * 3; i++) { const c = others[(sessionCount * 3 + i * 2) % others.length]; if (!pick.includes(c)) pick.push(c); }
    for (const c of others) if (pick.length < nBots && !pick.includes(c)) pick.push(c);
    session = createSession({
      mode, track, def, cfg, laps: settings.laps, difficulty: settings.difficulty, items: settings.items, seed: sessionCount,
      players: people.map(h => ({ id: h.id, name: h.name, char: h.char, stats: h.stats })),
      opponents: pick.map((c, i) => ({ id: 'ai' + (i + 1), name: c.name, char: c.id, stats: c.stats })),
    });
    for (const rr of session.race.racers) {
      const hi = session.humans.indexOf(rr);
      const model = createKartModel(hi >= 0 && people[hi].look ? people[hi].look : characterById(rr.char), hi >= 0 ? PLAYER_COLORS[hi] : null);
      kartGroup.add(model.root);
      const st = rr.state;
      racers.push({ rr, model, prev: { x: st.x, y: st.y, z: st.z, h: st.h }, render: { x: st.x, y: st.y, z: st.z, h: st.h }, wasBoost: false, shield: null });
    }
    if (session.items) {
      for (const b of session.items.boxes) {
        const mesh = new THREE.Mesh(boxGeo, boxMat);
        mesh.position.set(b.x, b.y, b.z);
        itemGroup.add(mesh);
        boxMeshes.push(mesh);
      }
    }
    if (mode === 'trial' && settings.ghost) {
      ghostModel = createKartModel(characterById('asz'));
      ghostModel.root.traverse(o => { if (o.isMesh) { if (o.geometry.type === 'PlaneGeometry') o.visible = false; else { o.material = ghostMat; o.castShadow = false; } } });
      ghostModel.root.visible = false;
      kartGroup.add(ghostModel.root);
      activeGhost = savedGhost;
    }
    views = session.humans.map((rr, i) => ({ rr, src: people[i], racer: racers.find(r => r.rr === rr), cam: cams[i], hint: -1, el: null, lost: false, bannerTimer: 0 }));
    buildSplitHud();
    stepper.reset();
    for (const c of cams) c.snap();
    pending.clear();
    phoneActs.length = 0;
    lastCount = -1; nextCp = -1;
    paused = false; pauseNote = '';
    screen = 'play';
    menus.hide();
    $('title').hidden = true;
    $('hud').hidden = false;
    $('touch').hidden = !(coarse && views.some(v => v.src.kind === 'local'));
    hud.count.hidden = true;
    hud.wrong.hidden = true;
    hud.banner.classList.remove('on');
    input.clear();
    if (audio.enabled) audio.music(true);
    if (mode === 'trial') banner(records.lap ? `Időfutam · verd meg: ${fmtTime(records.lap)}` : 'Időfutam · fuss egy szabályos kört', 2600);
  }

  // Osztott képernyő: játékosonként egy kis HUD a saját képrészén
  function buildSplitHud() {
    const root = $('split');
    root.innerHTML = '';
    const multi = views.length > 1;
    shared = views.length > cfg.NET.splitMax;
    sharedFirst = true;
    $('hud').classList.toggle('split', multi);
    root.hidden = !multi;
    if (!multi) return;
    if (shared) {
      // közös kamera: állástábla a bal szélen, a kartok fölött névcímke
      boardEl = document.createElement('ol');
      boardEl.className = 'board';
      root.append(boardEl);
      views.forEach((v, i) => {
        const tag = document.createElement('div');
        tag.className = 'tag';
        tag.style.setProperty('--pc', PLAYER_COLORS[i]);
        tag.textContent = v.rr.name;
        root.append(tag);
        const li = document.createElement('li');
        li.style.setProperty('--pc', PLAYER_COLORS[i]);
        li.innerHTML = '<b></b><span class="b-name"></span><span class="b-lap"></span>';
        li.querySelector('.b-name').textContent = v.rr.name;
        boardEl.append(li);
        v.el = { tag, li, place: li.querySelector('b'), lap: li.querySelector('.b-lap') };
      });
      return;
    }
    const lay = view.layout(views.length);
    views.forEach((v, i) => {
      const vp = lay[i], el = document.createElement('div');
      el.className = 'vhud';
      el.style.cssText = `left:${vp.x * 100}%;top:${(1 - vp.y - vp.h) * 100}%;width:${vp.w * 100}%;height:${vp.h * 100}%;--pc:${PLAYER_COLORS[i]}`;
      el.innerHTML = '<div class="v-top"><b class="v-name"></b><span class="v-place"></span><span class="v-lap"></span></div><div class="v-item" hidden></div><div class="v-turbo"><i></i><span></span></div><div class="v-banner"></div><div class="v-wrong" hidden>Rossz irány!</div>';
      el.querySelector('.v-name').textContent = v.rr.name;
      root.append(el);
      v.el = { place: el.querySelector('.v-place'), lap: el.querySelector('.v-lap'), item: el.querySelector('.v-item'), turbo: el.querySelector('.v-turbo'), fill: el.querySelector('.v-turbo i'), label: el.querySelector('.v-turbo span'), banner: el.querySelector('.v-banner'), wrong: el.querySelector('.v-wrong') };
    });
  }
  // Üzenet egy játékosnak: egyedül a nagy felirat, osztott képernyőn a saját képrészén
  function say(v, text, ms = 1800) {
    if (!v) return;
    if (views.length === 1) { banner(text, ms); return; }
    if (shared) return; // közös kameránál nincs saját képrész; a telefon kijelzi a helyezést és a tárgyat
    v.el.banner.textContent = text;
    v.el.banner.classList.add('on');
    clearTimeout(v.bannerTimer);
    v.bannerTimer = setTimeout(() => v.el.banner.classList.remove('on'), ms);
  }
  const viewOf = id => views.find(v => v.rr.id === id);

  function pause(note = '') {
    if (screen !== 'play' || paused) return;
    paused = true; pauseNote = note;
    audio.silence();
    audio.music(false);
    hud.count.hidden = true;
    menus.show(session.race.phase === 'results' && mode === 'race' ? 'results' : 'pause');
  }
  function resume() {
    if (!paused) return;
    paused = false; pauseNote = '';
    menus.hide();
    input.clear();
    stepper.reset();
    if (audio.enabled) audio.music(true);
  }
  function toMenu() {
    clearSession();
    session = null; views = [];
    $('split').hidden = true;
    screen = 'menu';
    paused = false;
    audio.music(false);
    $('hud').hidden = true;
    $('touch').hidden = true;
    hud.count.hidden = true;
    $('title').hidden = false;
    menus.show('main', mode);
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden && screen === 'play' && !paused && session.race.phase !== 'results') pause(); });

  function showResults() {
    const race = session.race, me = session.player, solo = views.length === 1;
    resultRows = [...race.racers].sort((a, b) => a.place - b.place).map(r => ({
      place: r.place, name: r.name, human: r.human, solo, via: r.human ? viewOf(r.id).src.via : '', time: r.finished ? r.finishTime : null, best: r.lapTimes.length ? Math.min(...r.lapTimes) : null,
    }));
    if (solo) {
      const key = String(race.laps);
      let rec = '';
      if (me.finished && (!records.race[key] || me.finishTime < records.race[key])) { records.race[key] = me.finishTime; store.saveRecords(records); rec = ' · új egyéni csúcs!'; }
      resultHead = `${me.place}. hely a ${race.racers.length} versenyzőből${rec}`;
    } else {
      const top = [...session.humans].sort((a, b) => a.place - b.place)[0];
      resultHead = `${top.name} a legjobb játékos: ${top.place}. hely`;
    }
    paused = false;
    menus.show('results');
  }

  // ---------- Események: hang, effekt, HUD ----------
  function handleEvents() {
    const race = session.race, me = session.player;
    for (const e of session.drain()) {
      const v = viewOf(e.id), mine = !!v, r0 = v ? v.rr : null;
      switch (e.type) {
        case 'go': audio.sfx.go(); hud.count.textContent = 'RAJT!'; hud.count.hidden = false; setTimeout(() => { hud.count.hidden = true; }, 700); break;
        case 'startBoost': say(v, 'Rajtturbó!'); break;
        case 'stall': say(v, 'Túl korai gáz – lefulladt!'); break;
        case 'lapStart':
          if (mine && e.lap > 1 && e.lap <= race.laps) { audio.sfx.lap(); if (mode === 'race') say(v, e.lap === race.laps ? 'Utolsó kör!' : `${e.lap}. kör`); }
          if (e.id === me.id && mode === 'trial') activeGhost = settings.ghost ? savedGhost : null;
          break;
        case 'lapDone':
          if (e.id === me.id && mode === 'trial') {
            const old = records.lap;
            if (!e.clean) banner(`${fmtTime(e.time)}\nvisszahelyezés miatt nem számít rekordnak`, 2600);
            else if (old && e.time >= old) banner(`${fmtTime(e.time)}  (+${(e.time - old).toFixed(2)})`, 2400);
          }
          break;
        case 'bestLap':
          if (mode === 'trial' && (!records.lap || e.time < records.lap)) {
            const old = records.lap;
            records.lap = e.time;
            store.saveRecords(records);
            if (e.ghost) { savedGhost = e.ghost; store.saveGhost(e.ghost); }
            audio.sfx.record();
            banner(old ? `Új rekord! ${fmtTime(e.time)}  (−${(old - e.time).toFixed(2)})` : `Első mentett kör: ${fmtTime(e.time)}`, 2800);
          }
          break;
        case 'finish':
          { const r = racers.find(x => x.rr.id === e.id); if (r) r.model.react('win'); }
          if (mine) { audio.sfx.finish(); say(v, `CÉL! ${r0.place}. hely`, 2500); }
          break;
        case 'results': if (mode === 'race') showResults(); break;
        case 'respawn': if (mine) { v.cam.snap(); say(v, 'Visszahelyezve az utolsó kapuhoz', 1600); } break;
        case 'pickup': if (mine) audio.sfx.pickup(); break;
        case 'got': if (mine) audio.sfx.got(); break;
        case 'use': if (mine && e.item === 'shield') audio.sfx.shield(); break;
        case 'hit': {
          const victim = racers.find(x => x.rr.id === e.id);
          if (victim) victim.model.react('hit');
          fx.burst(e.x, e.y + 0.8, e.z, ['#ffcd69', '#e77a64', '#ffffff'], 26, 6);
          if (mine) { audio.sfx.hit(); say(v, 'Eltaláltak!'); v.cam.shake(0.6); if (views.length === 1) flash(0.3); if (v.src.kind === 'phone') phones.send(v.src.cid, { t: 'rumble', ms: 250 }); }
          say(viewOf(e.by), 'Talált!');
          break;
        }
        case 'explode': fx.burst(e.x, e.y, e.z, ['#ff8a5c', '#27324c', '#ffcd69'], 18, 5); audio.sfx.explode(); break;
        default: break;
      }
    }
    const solo = views.length === 1;
    for (const r of racers) {
      const st = r.rr.state, v = viewOf(r.rr.id), human = !!v;
      for (const e of st.events) {
        if (e.type === 'land') r.model.land(Math.min(1, e.impact / 10));
        if (e.type === 'boost' || e.type === 'nitro') exhaustPop(st, human);
        if (!human) continue;
        if (e.type === 'boost' || e.type === 'nitro') { audio.sfx.boost(); audio.sfx.pop(); if (solo) flash(0.45); v.cam.shake(0.25); }
        else if (e.type === 'pad') { audio.sfx.pad(); v.cam.shake(0.15); }
        else if (e.type === 'tier') audio.sfx.tier(e.tier);
        else if (e.type === 'land') { audio.sfx.land(); v.cam.shake(Math.min(0.5, e.impact * cfg.AIR.landingShake * 0.1)); }
        else if (e.type === 'wall') { audio.sfx.wall(); v.cam.shake(Math.min(0.4, e.speed * 0.04)); }
        else if (e.type === 'bump') audio.sfx.wall();
        else if (e.type === 'shieldBreak') { audio.sfx.shieldBreak(); say(v, 'A pajzs megvédett!'); }
      }
      st.events.length = 0;
      // a turbó kifogyása: utópukkanások a kipufogóból
      const boosting = st.boostTime > 0;
      if (r.wasBoost && !boosting) { exhaustPop(st, false, 0.5); if (human) audio.sfx.crackle(); }
      r.wasBoost = boosting;
    }
  }

  // Kipufogópukkanás látványa: szikracsóva a két kipufogóból
  function exhaustPop(st, strong, scale = 1) {
    const fxv = Math.sin(st.h), fzv = Math.cos(st.h), rx = -fzv, rz = fxv;
    for (const side of [-1, 1]) {
      for (let k = 0; k < (strong ? 14 : 8) * scale; k++) {
        fx.emit(st.x - fxv * 2 + rx * side * 0.35, st.y + 0.85, st.z - fzv * 2 + rz * side * 0.35, k % 3 ? '#ffcd69' : '#ff8a5c',
          { vx: -fxv * 9, vy: 1.5, vz: -fzv * 9, spread: 3.5, t: 0.35, g: 4 });
      }
    }
  }

  // ---------- Fő ciklus ----------
  let last = performance.now(), orbit = 0, hudTick = 0;
  const frameTimes = new Float32Array(600);
  let frameIdx = 0, frameCount = 0, fpsFrames = 0, fpsTime = last;
  let camView = null;
  const cameraInside = p => {
    const q = queryTrack(track, p.x, p.z, camView.hint);
    camView.hint = q.index;
    const limit = q.halfWidth + cfg.TRACK.shoulder - 0.8;
    if (Math.abs(q.lateral) > limit) {
      const over = Math.abs(q.lateral) - limit, side = Math.sign(q.lateral);
      p.x -= q.rx * side * over; p.z -= q.rz * side * over;
      p.y += Math.min(over, 6) * 0.7;
    }
    p.y = Math.max(p.y, q.y + 1.5);
  };
  const IDLE = { throttle: 0, brake: 0, steer: 0, drift: false, item: false };
  // Egy játékos bemenete a saját eszközéről
  function inputOf(v) {
    if (v.src.kind === 'local') return input.drive(padPlayers);
    if (v.src.kind === 'pad') return input.padDrive(v.src.pad) || IDLE;
    return phones.inputFor(v.src.cid);
  }

  function simulate(elapsed) {
    const n = stepper.advance(elapsed);
    if (!n) return;
    const drive = new Map();
    for (const v of views) drive.set(v.rr.id, { ...inputOf(v), reset: false });
    for (let i = 0; i < n; i++) {
      for (const r of racers) { const st = r.rr.state; r.prev.x = st.x; r.prev.y = st.y; r.prev.z = st.z; r.prev.h = st.h; }
      for (const [id, d] of drive) d.reset = pending.has(id);
      pending.clear();
      session.step(drive);
    }
    handleEvents();
  }

  function updateHud(now) {
    const race = session.race, me = session.player, st = me.state;
    if (race.phase === 'countdown') {
      const left = Math.ceil(cfg.RACE.countdown - race.time);
      if (left !== lastCount && left > 0) { lastCount = left; hud.count.textContent = String(left); hud.count.hidden = false; audio.sfx.count(); }
    }
    setText(hud.speed, String(Math.round(st.speed * 3.6)));
    if (mode === 'race') {
      setText(hud.place, `${me.place || racers.length}.`);
      setText(hud.placeOf, ` / ${racers.length}`);
      setText(hud.lap, `${Math.max(1, Math.min(me.lap, race.laps))}. kör / ${race.laps}`);
      setText(hud.time, fmtTime(me.finished ? me.finishTime : race.phase === 'countdown' ? 0 : race.time));
      setText(hud.best, me.lapTimes.length ? `legjobb kör ${fmtTime(Math.min(...me.lapTimes))}` : '');
    } else {
      setText(hud.place, 'Időfutam');
      setText(hud.placeOf, '');
      setText(hud.lap, me.lap < 1 ? 'felvezetés' : `${me.lap}. kör${me.lapClean ? '' : ' · nem rekord'}`);
      setText(hud.time, fmtTime(me.lap < 1 || race.phase === 'countdown' ? 0 : race.time - me.lapStart));
      setText(hud.best, records.lap ? `rekord ${fmtTime(records.lap)}` : session.lastLap ? `előző ${fmtTime(session.lastLap.time)}` : 'még nincs rekord');
    }
    // Turbósáv: drift közben töltődik (két szint), turbó alatt fogy
    let fill = 0, cls = '', label = 'Turbó';
    if (st.boostTime > 0) { fill = Math.min(1, st.boostTime / cfg.DRIFT.boost2); cls = 'boost'; label = 'TURBÓ!'; }
    else if (st.drifting) {
      fill = Math.min(1, st.driftTime / cfg.DRIFT.tier2);
      cls = st.driftTier === 2 ? 't2' : st.driftTier === 1 ? 't1' : '';
      label = st.driftTier === 2 ? 'Nagy turbó kész · engedd el' : st.driftTier === 1 ? 'Turbó kész · engedd el' : 'Drift töltése…';
    }
    hud.turboFill.style.width = `${Math.round(fill * 100)}%`;
    if (cache.get(hud.turbo) !== cls) { cache.set(hud.turbo, cls); hud.turbo.className = cls; }
    setText(hud.turboLabel, label);
    const showItem = !!session.items && (me.item || me.rolling > 0);
    hud.item.hidden = !showItem;
    if (showItem) {
      const type = me.rolling > 0 ? ['bomb', 'oil', 'nitro', 'shield'][Math.floor(now / 90) % 4] : me.item;
      setText(hud.itemIcon, ITEM_ICONS[type]);
      setText(hud.itemName, me.rolling > 0 ? '…' : ITEM_LABELS[type]);
    }
    hud.wrong.hidden = !(me.wrongWay > cfg.RACE.wrongWayTime && race.phase === 'race' && !me.finished);
  }
  function updateSplitHud(now) {
    const race = session.race;
    if (race.phase === 'countdown') {
      const left = Math.ceil(cfg.RACE.countdown - race.time);
      if (left !== lastCount && left > 0) { lastCount = left; hud.count.textContent = String(left); hud.count.hidden = false; audio.sfx.count(); }
    }
    if (shared) {
      for (const v of views) {
        const r = v.rr;
        setText(v.el.place, `${r.place || racers.length}.`);
        setText(v.el.lap, r.finished ? fmtTime(r.finishTime) : `${Math.max(1, Math.min(r.lap, race.laps))}/${race.laps}${r.item ? ' ' + ITEM_ICONS[r.item] : ''}`);
        v.el.li.style.order = String(r.place || 99);
      }
      return;
    }
    for (const v of views) {
      const r = v.rr, st = r.state, el = v.el;
      setText(el.place, `${r.place || racers.length}. hely`);
      setText(el.lap, r.finished ? fmtTime(r.finishTime) : `${Math.max(1, Math.min(r.lap, race.laps))}/${race.laps}. kör · ${Math.round(st.speed * 3.6)} km/h`);
      let fill = 0, cls = '', label = '';
      if (st.boostTime > 0) { fill = Math.min(1, st.boostTime / cfg.DRIFT.boost2); cls = 'boost'; label = 'TURBÓ!'; }
      else if (st.drifting) { fill = Math.min(1, st.driftTime / cfg.DRIFT.tier2); cls = st.driftTier === 2 ? 't2' : st.driftTier === 1 ? 't1' : ''; label = st.driftTier ? 'Engedd el' : 'Drift…'; }
      el.fill.style.width = `${Math.round(fill * 100)}%`;
      if (cache.get(el.turbo) !== cls) { cache.set(el.turbo, cls); el.turbo.className = 'v-turbo ' + cls; }
      setText(el.label, label);
      const showItem = !!session.items && (r.item || r.rolling > 0);
      el.item.hidden = !showItem;
      if (showItem) { const type = r.rolling > 0 ? ['bomb', 'oil', 'nitro', 'shield'][Math.floor(now / 90) % 4] : r.item; setText(el.item, `${ITEM_ICONS[type]} ${r.rolling > 0 ? '…' : ITEM_LABELS[type]}`); }
      el.wrong.hidden = !(r.wrongWay > cfg.RACE.wrongWayTime && race.phase === 'race' && !r.finished);
    }
  }
  // A telefonok kijelzőjére: helyezés, kör, tárgy
  function sendPhoneHud() {
    const race = session.race;
    for (const v of views) {
      if (v.src.kind !== 'phone') continue;
      const r = v.rr;
      phones.send(v.src.cid, { t: 'hud', phase: 'play', trial: mode === 'trial', place: r.place || racers.length, total: racers.length, lap: Math.max(1, Math.min(r.lap, race.laps)), laps: race.laps, item: r.item ? ITEM_LABELS[r.item] : '', rolling: r.rolling > 0 });
    }
  }

  function renderPlay(elapsed, now) {
    const race = session.race, me = session.player;
    const a = paused ? 1 : stepper.alpha;
    for (const r of racers) {
      const st = r.rr.state;
      let dh = st.h - r.prev.h;
      dh = Math.atan2(Math.sin(dh), Math.cos(dh));
      const jump = Math.hypot(st.x - r.prev.x, st.z - r.prev.z) > 6; // visszahelyezés: nincs interpoláció
      const k = jump ? 1 : a;
      const x = r.prev.x + (st.x - r.prev.x) * k, y = r.prev.y + (st.y - r.prev.y) * k, z = r.prev.z + (st.z - r.prev.z) * k, h = r.prev.h + dh * k;
      r.model.root.position.set(x, y, z);
      r.model.root.rotation.y = h;
      r.model.tilt.rotation.x = -st.pitch;
      r.model.tilt.rotation.z = -st.roll;
      if (!paused) {
        r.model.update(st, elapsed, queryTrack(track, st.x, st.z, st.hint).y);
        fx.kartFx(st, elapsed);
        skid.update(r.rr.id, st);
      }
      r.render.x = x; r.render.y = y; r.render.z = z; r.render.h = h;
      if (st.shield > 0 && !r.shield) { r.shield = new THREE.Mesh(shieldGeo, shieldMat); r.shield.position.y = 1; r.model.root.add(r.shield); }
      if (r.shield) r.shield.visible = st.shield > 0;
    }
    // Szellemgokart: a mentett legjobb kör, ütközés nélkül
    ghostPos = null;
    if (ghostModel) {
      const show = !!activeGhost && me.lap >= 1 && race.phase === 'race';
      ghostModel.root.visible = show;
      if (show) {
        const g = sampleGhost(activeGhost, race.time - me.lapStart + (paused ? 0 : a * DT));
        ghostModel.root.position.set(g.x, g.y, g.z);
        ghostModel.root.rotation.y = g.h;
        ghostPos = g;
      }
    }
    if (session.items) {
      session.items.boxes.forEach((b, i) => {
        const m = boxMeshes[i];
        m.visible = b.active;
        m.rotation.y += elapsed * 2;
        m.position.y = b.y + Math.sin(now / 300 + i) * 0.15;
      });
      const seen = new Set();
      for (const p of session.items.projectiles) {
        seen.add(p.id);
        let m = projMeshes.get(p.id);
        if (!m) { m = new THREE.Mesh(bombGeo, bombMat); itemGroup.add(m); projMeshes.set(p.id, m); }
        m.position.set(p.x, p.y, p.z);
        if (!paused && Math.random() < 0.6) fx.emit(p.x, p.y + 0.3, p.z, '#ffcd69', { vy: 2, spread: 1, t: 0.2, g: 0 });
      }
      for (const [id, m] of projMeshes) if (!seen.has(id)) { itemGroup.remove(m); projMeshes.delete(id); }
      const seenH = new Set();
      for (const hz of session.items.hazards) {
        seenH.add(hz.id);
        let m = hazardMeshes.get(hz.id);
        if (!m) { m = new THREE.Mesh(oilGeo, oilMat); m.rotation.x = -Math.PI / 2; itemGroup.add(m); hazardMeshes.set(hz.id, m); }
        m.position.set(hz.x, hz.y + 0.05, hz.z);
      }
      for (const [id, m] of hazardMeshes) if (!seenH.has(id)) { itemGroup.remove(m); hazardMeshes.delete(id); }
    }
    // A következő ellenőrzőpont kiemelése (osztott képernyőn nincs kiemelés: mindenkinek más a következő)
    const want = views.length === 1 ? (me.cp + 1) % session.race.cpCount : -1;
    if (want !== nextCp) {
      nextCp = want;
      cpMarks.forEach((lamps, c) => lamps.forEach(l => { l.material = c === want ? cpMatNext : cpMatIdle; l.scale.setScalar(c === want ? 1.5 : 1); }));
    }
    if (!paused) {
      fx.update(elapsed);
      trackView.tick(elapsed);
      let skidLevel = 0;
      for (const v of views) {
        const st = v.rr.state;
        audio.engine(v.rr.id, st.speed, st.boostTime > 0, 0.05 / Math.sqrt(views.length));
        if (st.drifting && !st.airborne) skidLevel = Math.max(skidLevel, 0.5 + st.driftTier * 0.25);
      }
      audio.skid(skidLevel);
    }
    let sx = 0, sy = 0, sz = 0;
    for (const v of views) { sx += v.racer.render.x; sy += v.racer.render.y; sz += v.racer.render.z; }
    sx /= views.length; sy /= views.length; sz /= views.length;
    view.updateShadows(sx, sy, sz);
    if (shared) {
      // A közös kamera a játékosok súlypontja fölül néz, és annyira távolodik, hogy mindenki képben maradjon.
      let rad = 0;
      for (const v of views) rad = Math.max(rad, Math.hypot(v.racer.render.x - sx, v.racer.render.z - sz));
      const C = cfg.CAMERA, d = Math.min(C.sharedMax, C.sharedMin + rad * C.sharedZoom);
      const k = sharedFirst ? 1 : 1 - Math.exp(-C.sharedFollow * (paused ? 0 : elapsed));
      sharedFirst = false;
      sharedLook.x += (sx - sharedLook.x) * k; sharedLook.y += (sy - sharedLook.y) * k; sharedLook.z += (sz - sharedLook.z) * k;
      tagVec.set(sharedLook.x, sharedLook.y + d, sharedLook.z + d * C.sharedTilt);
      sharedPos.lerp(tagVec, k);
      sharedCam.position.copy(sharedPos);
      sharedCam.lookAt(sharedLook);
      view.renderView(sharedCam, { x: 0, y: 0, w: 1, h: 1 });
      sharedCam.updateMatrixWorld();
      for (const v of views) {
        const pr = v.racer.render;
        tagVec.set(pr.x, pr.y + 3.2, pr.z).project(sharedCam);
        const on = tagVec.z < 1 && Math.abs(tagVec.x) < 1.05 && Math.abs(tagVec.y) < 1.05;
        v.el.tag.style.display = on ? '' : 'none';
        if (on) v.el.tag.style.transform = `translate(-50%, -100%) translate(${((tagVec.x + 1) / 2 * innerWidth).toFixed(1)}px, ${((1 - tagVec.y) / 2 * innerHeight).toFixed(1)}px)`;
      }
    }
    const lay = shared ? [] : view.layout(views.length);
    if (!shared) views.forEach((v, i) => {
      const pr = v.racer.render, st = v.rr.state;
      const ai = (st.hint + Math.round(cfg.CAMERA.trackLook / track.step)) % track.count, as = track.samples[ai];
      camView = v;
      v.cam.follow(pr.x, pr.y, pr.z, pr.h, paused ? 0 : elapsed, {
        constrain: cameraInside, boosting: st.boostTime > 0, speedRatio: st.speed / cfg.PHYSICS.maxSpeed,
        ahead: st.forwardOnTrack > 2 ? { x: as.x, y: as.y, z: as.z } : null,
      });
      view.renderView(v.cam.camera, lay[i]);
    });
    if (now - hudTick > 50) {
      hudTick = now;
      if (views.length === 1) { updateHud(now); drawMinimap(ghostPos); } else updateSplitHud(now);
    }
    if (now - phoneHudTime > 1000 / cfg.NET.hudHz) { phoneHudTime = now; sendPhoneHud(); }
  }

  function renderMenu(elapsed) {
    orbit += elapsed * 0.06;
    const c = trackView.center, r = trackView.span * 0.42;
    orbitCam.position.set(c.x + Math.cos(orbit) * r, 62, c.z + Math.sin(orbit) * r);
    orbitCam.lookAt(c.x, 0, c.z);
    trackView.tick(elapsed);
    view.updateShadows(c.x, 0, c.z);
    view.renderView(orbitCam, { x: 0, y: 0, w: 1, h: 1 });
  }

  function frame(now) {
    const raw = (now - last) / 1000;
    last = now;
    const elapsed = Math.min(0.25, Math.max(0, raw));
    frameTimes[frameIdx] = raw * 1000; frameIdx = (frameIdx + 1) % frameTimes.length; frameCount++;
    fpsFrames++;
    if (now - fpsTime >= 1000) { if (screen === 'play' && !paused) view.adapt(fpsFrames * 1000 / (now - fpsTime)); fpsFrames = 0; fpsTime = now; }

    const p = input.poll(elapsed, padPlayers);
    const racing = screen === 'play' && !paused && session.race.phase !== 'results';
    if (p.padFound) toast(`Kontroller csatlakoztatva: ${p.padName}`);
    for (const idx of p.lostPads) {
      const v = views.find(x => x.src.kind === 'pad' && x.src.pad === idx);
      if (racing && (v || views.some(x => x.src.kind === 'local'))) pause(v ? `${v.rr.name} kontrollere levált. Csatlakoztasd újra, majd folytasd.` : 'A kontroller levált. Csatlakoztasd újra, vagy folytasd billentyűzettel.');
      else toast('A kontroller levált.');
      if (!v) { padPlayers.delete(idx); lobbyDirty = true; }
    }
    // telefon leválása verseny közben: szünet, egyértelmű üzenettel (visszatéréskor ugyanazt a kartot kapja)
    for (const v of views) {
      if (v.src.kind !== 'phone') continue;
      const lost = phones.isLost(v.src.cid);
      if (lost && !v.lost && racing) pause(`${v.rr.name} telefonja levált. Ha visszatért, folytasd a futamot.`);
      v.lost = lost;
    }
    // a váróban a kontrollerek az X gombbal szállnak be vagy ki
    if (menus.active === 'lobby') {
      for (const e of p.pads) if (e.join) {
        if (padPlayers.has(e.index)) padPlayers.delete(e.index);
        else if (roster().length < cfg.NET.maxPlayers) padPlayers.add(e.index);
        else toast('Megtelt: legfeljebb 8 játékos.');
        lobbyDirty = true;
      }
    }
    // telefonos gombnyomások: menüvezérlés, szünet, visszahelyezés
    for (const { cid, a } of phoneActs.splice(0)) {
      if (a === 'reset') { const v = views.find(x => x.src.kind === 'phone' && x.src.cid === cid); if (v) pending.set(v.rr.id, true); }
      else p[a] = true;
    }
    for (const e of p.pads) if (e.reset && e.claimed) { const v = views.find(x => x.src.kind === 'pad' && x.src.pad === e.index); if (v) pending.set(v.rr.id, true); }
    if (menus.active) {
      const back = menus.handle(p);
      if (menus.active === 'pause' && (back || p.pause)) resume();
      else if (menus.active === 'settings' && back) menus.show(settingsBack, 'settings');
      else if (menus.active === 'lobby' && back) menus.show('main', 'lobby');
      else if (menus.active === 'skins' && back) menus.show('main', 'skins');
      else if (menus.active === 'results' && p.restart) start('race');
    } else if (screen === 'play') {
      if (p.pause) pause();
      else if (p.restart) start(mode);
      else if (p.reset) { const v = views.find(x => x.src.kind === 'local'); if (v) pending.set(v.rr.id, true); }
    }
    if (lobbyDirty && menus.active) { lobbyDirty = false; menus.render(); }
    // a telefonok tudják, hogy vezetni kell-e vagy a menüt vezérlik
    const sk = screen === 'play' ? (menus.active ? 'pause' : 'play') : menus.active === 'lobby' ? 'lobby' : 'menu';
    if (sk !== stateKey || now - stateTime > 2000) {
      stateKey = sk; stateTime = now;
      if (menus.active === 'lobby' || menus.active === 'main') lobbyDirty = true; // a levált telefon eltűnik a listáról
      phones.broadcast({ t: 'state', screen: screen === 'play' ? 'play' : sk, paused: sk === 'pause' });
    }
    if (screen === 'play' && session) {
      if (!paused) simulate(elapsed);
      if (session) renderPlay(elapsed, now);
    } else renderMenu(elapsed);
    requestAnimationFrame(frame);
  }

  // Teszt- és mérőfelület (a böngészőtesztek és a teljesítménymérés használja)
  window.__alkony = {
    get screen() { return screen; }, get paused() { return paused; }, get mode() { return mode; }, get menu() { return menus.active; }, get focus() { return menus.focusKey; },
    get session() { return session; }, get players() { return views.map(v => ({ id: v.rr.id, kind: v.src.kind, name: v.rr.name, place: v.rr.place, lap: v.rr.lap, x: v.rr.state.x, z: v.rr.state.z, speed: v.rr.state.speed })); },
    get shared() { return shared; }, get pack() { return pack ? { name: pack.name, items: pack.list.map(e => e.label), sel: packSel } : null; }, get skins() { return { list: skins.list.map(s => ({ ...s })), selected: skinPref.id, all: skinPref.all }; }, get looks() { return roster().map(h => ({ custom: !!h.look.custom, driver: h.look.driver || '', name: h.name })); }, get roster() { return roster().map(h => ({ id: h.id, kind: h.kind, name: h.name })); }, get phones() { return { status: phones.status, code: phones.code, n: phones.list.length }; }, get joinUrl() { return joinUrl(); }, get ghostVisible() { return !!(ghostModel && ghostModel.root.visible); }, get pauseNote() { return pauseNote; },
    get racerNames() { return racers.map(r => r.rr.name); }, get records() { return records; }, get ghost() { return savedGhost; }, settings, track,
    // vezetési tipp a tesztekhez: merre kell kormányozni és mekkora a kanyartempó
    hint() {
      if (!session) return null;
      const st = session.player.state, s = steerToward(st, track, 9 + st.speed * 0.45, 0);
      return { steer: s.steer, target: track.aiLimit[s.idx], speed: st.speed, forward: st.forwardOnTrack, bend: track.aiBend[s.q.index], lap: session.player.lap, along: st.along, lateral: st.lateral, phase: session.race.phase };
    },
    perf() {
      const n = Math.min(frameCount, frameTimes.length), arr = Array.from(frameTimes.slice(0, n)).sort((x, y) => x - y);
      const avg = arr.reduce((s, v) => s + v, 0) / Math.max(1, n);
      return { frames: n, avgMs: avg, p95Ms: arr[Math.floor(n * 0.95)] || 0, fps: avg ? 1000 / avg : 0, calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, ratio: renderer.getPixelRatio(), gfx: settings.gfx };
    },
    resetPerf() { frameCount = 0; frameIdx = 0; },
    checkpointAlong: c => checkpointAlong(session.race, track, c),
  };

  $('loading').hidden = true;
  menus.show('main');
  requestAnimationFrame(frame);
}
