// Helyi mentés (localStorage): beállítások, rekordok, szellemgokart. Minden olvasás védett:
// hibás, hiányzó vagy régi formátumú adatnál az alapértékek jönnek vissza, az indítás nem törhet el.
import { validGhost } from '../sim/ghost.js';

const PREFIX = 'alkony.v1.';

export const DEFAULT_SETTINGS = {
  volMaster: 0.8, volEngine: 0.7, volSfx: 0.8, volMusic: 0.4,
  shake: true,        // kamerarázás
  flash: true,        // erős villanás (turbó, találat)
  motion: true,       // mozgásos effekt: táguló látószög, sebességcsíkok
  gfx: 'normal',      // 'normal' | 'light'
  difficulty: 'normal', // 'konnyu' | 'normal' | 'nehez'
  laps: 3,
  items: true,        // tárgydobozok a Gyors versenyben
  ghost: true,        // szellemgokart az Időfutamban
  deadzone: 0.15,
  character: 'nyx',
};

const ENUMS = { gfx: ['normal', 'light'], difficulty: ['konnyu', 'normal', 'nehez'] };
const RANGES = { volMaster: [0, 1], volEngine: [0, 1], volSfx: [0, 1], volMusic: [0, 1], laps: [1, 9], deadzone: [0, 0.5] };

// Csak az ismert kulcsokat és az érvényes értékeket tartja meg; minden más helyére az alapérték kerül.
export function sanitizeSettings(raw, characters = null) {
  const out = { ...DEFAULT_SETTINGS };
  if (!raw || typeof raw !== 'object') return out;
  for (const k of Object.keys(DEFAULT_SETTINGS)) {
    const v = raw[k], d = DEFAULT_SETTINGS[k];
    if (typeof d === 'boolean') { if (typeof v === 'boolean') out[k] = v; }
    else if (typeof d === 'number') {
      if (typeof v === 'number' && Number.isFinite(v)) { const [a, b] = RANGES[k] || [-Infinity, Infinity]; out[k] = Math.min(b, Math.max(a, v)); }
    } else if (ENUMS[k]) { if (ENUMS[k].includes(v)) out[k] = v; }
    else if (typeof v === 'string' && v.length < 40) out[k] = v;
  }
  out.laps = Math.round(out.laps);
  if (characters && !characters.includes(out.character)) out.character = characters[0];
  return out;
}

const validTime = t => typeof t === 'number' && Number.isFinite(t) && t > 1 && t < 3600;

export function sanitizeRecords(raw) {
  const out = { lap: null, race: {} };
  if (!raw || typeof raw !== 'object') return out;
  if (validTime(raw.lap)) out.lap = raw.lap;
  if (raw.race && typeof raw.race === 'object') {
    for (const k of Object.keys(raw.race).slice(0, 20)) if (/^\d$/.test(k) && validTime(raw.race[k])) out.race[k] = raw.race[k];
  }
  return out;
}

export function createStore(storage) {
  const read = key => {
    try {
      const txt = storage.getItem(PREFIX + key);
      return txt == null ? null : JSON.parse(txt);
    } catch { return null; }          // sérült JSON vagy tiltott tároló
  };
  const write = (key, value) => {
    try { storage.setItem(PREFIX + key, JSON.stringify(value)); return true; } catch { return false; } // megtelt vagy tiltott
  };
  return {
    loadSettings: characters => sanitizeSettings(read('settings'), characters),
    saveSettings: s => write('settings', s),
    loadRecords: () => sanitizeRecords(read('records')),
    saveRecords: r => write('records', r),
    loadGhost: () => { const g = read('ghost'); return validGhost(g) ? g : null; },
    saveGhost: g => write('ghost', g),
    clearRecords: () => { try { storage.removeItem(PREFIX + 'records'); storage.removeItem(PREFIX + 'ghost'); } catch { /* nincs tároló */ } },
  };
}

// Ha a localStorage nem érhető el (privát mód, tiltás), memóriában tárolunk: a játék így is elindul.
export function safeStorage() {
  try {
    const s = globalThis.localStorage;
    s.setItem(PREFIX + 'probe', '1');
    s.removeItem(PREFIX + 'probe');
    return s;
  } catch {
    const mem = new Map();
    return { getItem: k => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => { mem.set(k, String(v)); }, removeItem: k => { mem.delete(k); } };
  }
}
