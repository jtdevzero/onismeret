// Saját skinek: a játékos a saját gépéről tölthet be GLB-modelleket. A fájlok a böngészőben maradnak
// (IndexedDB), a játék sehová nem tölti fel őket, és a repóba sem kerülnek.
// A modell a kartban ülő figura helyére kerül; a méretét a játék igazítja.

export const SKIN_LIMITS = { maxFiles: 40, maxBytes: 25 * 1024 * 1024, warnTriangles: 60000 };

// Megjelenített név a fájlnévből: kiterjesztés nélkül, vezérlő- és HTML-jelek nélkül, legfeljebb 24 karakter.
export function skinName(filename) {
  const base = String(filename || '').replace(/^.*[\\/]/, '').replace(/\.[a-z0-9]+$/i, '');
  return base.replace(/[\u0000-\u001f<>&"']/g, '').replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 24) || 'Saját skin';
}

// Elfogadható-e a fájl? Visszaadja a hiba okát (szöveg), vagy üres szöveget, ha rendben van.
export function skinFileProblem(file, count = 0, limits = SKIN_LIMITS) {
  if (!file || !/\.glb$/i.test(String(file.name || ''))) return 'Csak .glb fájl tölthető be.';
  if (!(file.size > 0)) return 'A fájl üres.';
  if (file.size > limits.maxBytes) return `Túl nagy fájl (legfeljebb ${Math.round(limits.maxBytes / 1048576)} MB).`;
  if (count >= limits.maxFiles) return `Legfeljebb ${limits.maxFiles} skin tárolható.`;
  return '';
}

// A GLB-fájl fejléce: 'glTF' jel + 2-es verzió + a teljes hossz. Hibás fájlt még a betöltő előtt elutasítunk.
export function looksLikeGlb(buffer) {
  if (!(buffer instanceof ArrayBuffer) || buffer.byteLength < 20) return false;
  const v = new DataView(buffer);
  return v.getUint32(0, true) === 0x46546c67 && v.getUint32(4, true) === 2 && v.getUint32(8, true) <= buffer.byteLength;
}

// Egy megnyitott csomag (ZIP) választható elemei: csak a .glb fájlok, olvasható névvel, név szerint rendezve.
export function packEntries(index, limits = SKIN_LIMITS) {
  return index.filter(e => /\.glb$/i.test(e.name) && e.size > 0 && e.size <= limits.maxBytes)
    .map(e => ({ entry: e, label: skinName(e.name) }))
    .sort((a, b) => a.label.localeCompare(b.label, 'hu'));
}

export const YAWS = [0, 90, 180, 270];
const cleanYaw = y => (YAWS.includes(y) ? y : 0);

// opts: { register(key, buffer) → Promise<{ triangles }>, unregister(key), idb (alapból a böngészőé) }
export function createSkinStore({ register, unregister, idb = globalThis.indexedDB }) {
  const list = []; // { id, name, yaw, triangles }
  let dbp = null;
  const db = () => {
    if (!dbp) dbp = new Promise((resolve, reject) => {
      if (!idb) { reject(new Error('nincs tároló')); return; }
      const rq = idb.open('alkony-skins', 1);
      rq.onupgradeneeded = () => rq.result.createObjectStore('skins', { keyPath: 'id' });
      rq.onsuccess = () => resolve(rq.result);
      rq.onerror = () => reject(rq.error);
    });
    return dbp;
  };
  const tx = async (mode, fn) => {
    const d = await db();
    return new Promise((resolve, reject) => {
      const t = d.transaction('skins', mode), rq = fn(t.objectStore('skins'));
      t.oncomplete = () => resolve(rq && rq.result);
      t.onerror = t.onabort = () => reject(t.error);
    });
  };
  const key = id => 'skin:' + id;

  // Induláskor: a korábban betöltött skinek visszaolvasása. Hibás vagy sérült bejegyzés kimarad, nem töri el az indulást.
  async function loadAll() {
    let rows = [];
    try { rows = (await tx('readonly', s => s.getAll())) || []; } catch { return list; }
    rows.sort((a, b) => (a.added || 0) - (b.added || 0));
    for (const r of rows) {
      if (!r || typeof r.id !== 'string' || !looksLikeGlb(r.data) || list.length >= SKIN_LIMITS.maxFiles) continue;
      try {
        const info = await register(key(r.id), r.data);
        list.push({ id: r.id, name: skinName(r.name), yaw: cleanYaw(r.yaw), triangles: info.triangles });
      } catch { /* sérült modell: kihagyjuk */ }
    }
    return list;
  }

  // Új fájlok betöltése. Visszaadja: { added: [skin…], problems: ['fájl: ok', …] }
  async function addFiles(files) {
    const added = [], problems = [];
    for (const f of Array.from(files || [])) {
      const why = skinFileProblem(f, list.length);
      if (why) { problems.push(`${skinName(f.name)}: ${why}`); continue; }
      let data;
      try { data = await f.arrayBuffer(); } catch { problems.push(`${skinName(f.name)}: nem olvasható.`); continue; }
      if (!looksLikeGlb(data)) { problems.push(`${skinName(f.name)}: nem érvényes GLB-fájl.`); continue; }
      const id = 'u' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-3);
      let info;
      try { info = await register(key(id), data); } catch { problems.push(`${skinName(f.name)}: a modell nem tölthető be.`); continue; }
      const skin = { id, name: skinName(f.name), yaw: 0, triangles: info.triangles };
      if (info.missingTextures) problems.push(`${skin.name}: külső textúrát keres – csak a beágyazott textúrájú (önálló) GLB jelenik meg színesen.`);
      list.push(skin); added.push(skin);
      try { await tx('readwrite', s => s.put({ id, name: skin.name, yaw: 0, data, added: Date.now() })); }
      catch { problems.push(`${skin.name}: betöltve, de a böngésző nem tudta eltárolni (újratöltés után eltűnik).`); }
    }
    return { added, problems };
  }

  async function remove(id) {
    const i = list.findIndex(s => s.id === id);
    if (i < 0) return;
    list.splice(i, 1);
    unregister(key(id));
    try { await tx('readwrite', s => s.delete(id)); } catch { /* nincs tároló */ }
  }
  async function setYaw(id, yaw) {
    const s = list.find(x => x.id === id);
    if (!s) return;
    s.yaw = cleanYaw(yaw);
    try {
      const row = await tx('readonly', st => st.get(id));
      if (row) { row.yaw = s.yaw; await tx('readwrite', st => st.put(row)); }
    } catch { /* nincs tároló */ }
  }
  return { list, key, loadAll, addFiles, remove, setYaw, byId: id => list.find(s => s.id === id) || null };
}
