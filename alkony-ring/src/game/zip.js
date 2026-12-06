// Egyszerű ZIP-olvasó a helyi skincsomagokhoz: a böngészőben fut, külső könyvtár és hálózat nélkül.
// Csak a tartalomjegyzéket olvassa be előre; egy-egy fájlt akkor csomagol ki, amikor a játékos kiválasztja.
// Támogatott: tárolt (0) és deflate (8) tömörítés. Titkosított és ZIP64 bejegyzések kimaradnak.

const u16 = (v, o) => v.getUint16(o, true), u32 = (v, o) => v.getUint32(o, true);
const slice = async (blob, a, b) => new DataView(await blob.slice(a, b).arrayBuffer());

// blob: File vagy Blob. Visszaadja a fájlbejegyzéseket: [{ name, method, compSize, size, offset }]
export async function readZipIndex(blob, { maxEntries = 5000 } = {}) {
  const total = blob.size;
  if (!(total >= 22)) throw new Error('nem ZIP-fájl');
  // a tartalomjegyzék vége a fájl utolsó (legfeljebb 64 KB + 22 bájt) részében van
  const tailLen = Math.min(total, 65557), tail = await slice(blob, total - tailLen, total);
  let eo = -1;
  for (let i = tailLen - 22; i >= 0; i--) if (u32(tail, i) === 0x06054b50) { eo = i; break; }
  if (eo < 0) throw new Error('nem ZIP-fájl');
  const count = u16(tail, eo + 10), cdSize = u32(tail, eo + 12), cdOff = u32(tail, eo + 16);
  if (cdOff === 0xffffffff || count === 0xffff) throw new Error('túl nagy (ZIP64) csomag');
  if (cdOff + cdSize > total || count > maxEntries) throw new Error('sérült vagy túl sok fájlt tartalmazó csomag');
  const cd = await slice(blob, cdOff, cdOff + cdSize), dec = new TextDecoder('utf-8');
  const out = [];
  let p = 0;
  for (let n = 0; n < count && p + 46 <= cdSize; n++) {
    if (u32(cd, p) !== 0x02014b50) break;
    const flags = u16(cd, p + 8), method = u16(cd, p + 10), compSize = u32(cd, p + 20), size = u32(cd, p + 24);
    const nl = u16(cd, p + 28), el = u16(cd, p + 30), cl = u16(cd, p + 32), offset = u32(cd, p + 42);
    const name = dec.decode(new Uint8Array(cd.buffer, cd.byteOffset + p + 46, nl));
    p += 46 + nl + el + cl;
    if (name.endsWith('/') || (flags & 1) || (method !== 0 && method !== 8)) continue;       // mappa, titkosított, ismeretlen tömörítés
    if (compSize === 0xffffffff || size === 0xffffffff || offset === 0xffffffff) continue;   // ZIP64
    if (offset + 30 + compSize > total) continue;                                            // a fájlon kívülre mutat
    out.push({ name, method, compSize, size, offset });
  }
  return out;
}

// Egy bejegyzés kicsomagolása. maxBytes fölött megáll (tömörítési bomba elleni védelem).
export async function extractEntry(blob, entry, maxBytes = 64 * 1024 * 1024) {
  if (entry.size > maxBytes) throw new Error('túl nagy fájl');
  const head = await slice(blob, entry.offset, entry.offset + 30);
  if (u32(head, 0) !== 0x04034b50) throw new Error('sérült csomag');
  const start = entry.offset + 30 + u16(head, 26) + u16(head, 28);
  const raw = blob.slice(start, start + entry.compSize);
  if (entry.method === 0) {
    if (raw.size !== entry.size || raw.size > maxBytes) throw new Error('hibás tárolt fájlméret');
    return raw.arrayBuffer();
  }
  const reader = raw.stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
  const chunks = [];
  let len = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    len += value.byteLength;
    if (len > maxBytes) { reader.cancel(); throw new Error('túl nagy fájl'); }
    chunks.push(value);
  }
  if (len !== entry.size) throw new Error('hibás kicsomagolt méret');
  const buf = new Uint8Array(len);
  let o = 0;
  for (const c of chunks) { buf.set(c, o); o += c.byteLength; }
  return buf.buffer;
}
