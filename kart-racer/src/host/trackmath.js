// Pályageometria tiszta függvényekkel (Three.js nélkül), hogy Node-ban is tesztelhető legyen.
// Koordináták: x és z a vízszintes sík, y a magasság. Előre irány: (sin h, cos h), jobbra: (-fz, fx).

function catmullRom(p0, p1, p2, p3, t) {
  // Centripetális Catmull–Rom egy szakaszra (p1 → p2), hogy éles csúcs ne keletkezzen.
  const d = (a, b) => Math.max(Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z), 1e-4) ** 0.5;
  const t0 = 0, t1 = t0 + d(p0, p1), t2 = t1 + d(p1, p2), t3 = t2 + d(p2, p3);
  const tt = t1 + (t2 - t1) * t;
  const lerp = (a, b, ta, tb) => {
    const k = (tt - ta) / (tb - ta);
    return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, z: a.z + (b.z - a.z) * k };
  };
  const a1 = lerp(p0, p1, t0, t1), a2 = lerp(p1, p2, t1, t2), a3 = lerp(p2, p3, t2, t3);
  const b1 = lerp(a1, a2, t0, t2), b2 = lerp(a2, a3, t1, t3);
  return lerp(b1, b2, t1, t2);
}

export function buildTrack(def, spacing = 1) {
  const pts = def.points.map(p => ({ x: p.x, y: p.y || 0, z: p.z, w: p.width || 14, bank: p.bank || 0 }));
  const n = pts.length;
  if (n < 4) throw new Error('A pályához legalább 4 kontrollpont kell');
  const at = i => pts[((i % n) + n) % n];

  // 1) Sűrű mintavétel a görbén, ívhossz számolással.
  const dense = [];
  const STEPS = 60;
  for (let i = 0; i < n; i++) {
    const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
    for (let s = 0; s < STEPS; s++) {
      const t = s / STEPS;
      const p = catmullRom(p0, p1, p2, p3, t);
      const e = t * t * (3 - 2 * t); // a szélesség és a dőlés simán vált a kontrollpontok között
      dense.push({ x: p.x, y: p.y, z: p.z, w: p1.w + (p2.w - p1.w) * e, bank: p1.bank + (p2.bank - p1.bank) * e });
    }
  }
  const cum = [0];
  for (let i = 1; i <= dense.length; i++) {
    const a = dense[i - 1], b = dense[i % dense.length];
    cum.push(cum[i - 1] + Math.hypot(b.x - a.x, b.z - a.z));
  }
  const length = cum[dense.length];

  // 2) Egyenletes újramintavétel ~spacing méterenként.
  const count = Math.max(16, Math.round(length / spacing));
  const step = length / count;
  const samples = [];
  let j = 0;
  for (let k = 0; k < count; k++) {
    const s = k * step;
    while (cum[j + 1] < s) j++;
    const a = dense[j], b = dense[(j + 1) % dense.length];
    const f = (s - cum[j]) / Math.max(cum[j + 1] - cum[j], 1e-6);
    samples.push({
      x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, z: a.z + (b.z - a.z) * f,
      w: a.w + (b.w - a.w) * f, bank: a.bank + (b.bank - a.bank) * f, s,
    });
  }
  // 3) Ugratók: a megadott helyen a pálya lineárisan megemelkedik, majd az élnél hirtelen visszaesik.
  const jumpLen = def.jumpLength || 14, jumpH = def.jumpHeight || 1.8;
  const jumps = (def.jumps || []).map(f => ({ along: f * length }));
  for (const j of jumps) {
    for (const smp of samples) {
      let d = smp.s - (j.along - jumpLen);
      if (d < 0) d += length;
      if (d >= 0 && d <= jumpLen) { smp.y += jumpH * (d / jumpLen); smp.ramp = true; }
    }
  }
  const boostPads = (def.boostPads || []).map(f => ({ along: f * length }));

  // 4) Érintő (vízszintes, egységnyi) és lejtés minden mintára.
  for (let k = 0; k < count; k++) {
    const p = samples[(k - 1 + count) % count], q = samples[(k + 1) % count];
    const dx = q.x - p.x, dz = q.z - p.z, len = Math.hypot(dx, dz) || 1;
    samples[k].tx = dx / len;
    samples[k].tz = dz / len;
    samples[k].slope = (q.y - p.y) / len;
  }
  return { samples, length, count, step, jumps, boostPads, name: def.name, laps: def.laps || 3, theme: def.theme || 'beach' };
}

const segInfo = (track, i, x, z) => {
  const { samples, count } = track;
  const a = samples[i], b = samples[(i + 1) % count];
  const ex = b.x - a.x, ez = b.z - a.z, el2 = ex * ex + ez * ez || 1;
  let t = ((x - a.x) * ex + (z - a.z) * ez) / el2;
  t = Math.min(1, Math.max(0, t));
  const cx = a.x + ex * t, cz = a.z + ez * t;
  return { t, cx, cz, d2: (x - cx) ** 2 + (z - cz) ** 2 };
};

// A legközelebbi pályapont keresése. A hint (előző index) mellett csak egy ablakban keres, ez gyors.
export function queryTrack(track, x, z, hint = -1) {
  const { samples, count } = track;
  let best = -1, bestD = Infinity, bestSeg = null;
  const scan = (from, to) => {
    for (let k = from; k <= to; k++) {
      const i = ((k % count) + count) % count;
      const s = segInfo(track, i, x, z);
      if (s.d2 < bestD) { bestD = s.d2; best = i; bestSeg = s; }
    }
  };
  if (hint >= 0) scan(hint - 40, hint + 40);
  if (best < 0 || bestD > 30 * 30) scan(0, count - 1);
  const a = samples[best], b = samples[(best + 1) % count], t = bestSeg.t;
  const tx = a.tx + (b.tx - a.tx) * t, tz = a.tz + (b.tz - a.tz) * t;
  const tl = Math.hypot(tx, tz) || 1;
  const fx = tx / tl, fz = tz / tl;
  const rx = -fz, rz = fx;
  const lateral = (x - bestSeg.cx) * rx + (z - bestSeg.cz) * rz;
  const bank = a.bank + (b.bank - a.bank) * t;
  const cy = a.y + (b.y - a.y) * t;
  return {
    index: best,
    along: a.s + track.step * t,
    lateral,
    halfWidth: (a.w + (b.w - a.w) * t) / 2,
    y: cy + lateral * bank,
    slope: a.slope + (b.slope - a.slope) * t,
    bank,
    fx, fz, rx, rz,
  };
}

// Felülettípus az oldaltávolság alapján: aszfalt → padka → fű.
export function surfaceAt(q, cfg) {
  const d = Math.abs(q.lateral);
  if (d <= q.halfWidth) return 'asphalt';
  if (d <= q.halfWidth + cfg.curbWidth) return 'curb';
  return 'grass';
}

// Előjeles távolság a pálya mentén (a kör körbefordulását figyelembe véve).
export function alongDelta(track, a, b) {
  let d = a - b;
  if (d > track.length / 2) d -= track.length;
  if (d < -track.length / 2) d += track.length;
  return d;
}
