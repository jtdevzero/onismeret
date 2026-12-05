// Szellemgokart: a legjobb kör felvétele és visszajátszása. Tiszta függvények, Three.js nélkül.
// Egy felvétel: { v: 1, time, hz, n, data: [x, y, z, h, …] } – a számok két tizedesre kerekítve (mentéshez).

const round = v => Math.round(v * 100) / 100;

export function createRecorder(hz = 20, maxSeconds = 180) {
  const step = 1 / hz, max = Math.ceil(maxSeconds * hz);
  let data = [], next = 0, overflow = false;
  return {
    // t: a kör eleje óta eltelt idő (mp); minden szimulációs lépésben hívható
    add(t, st) {
      while (t >= next - 1e-9) {
        if (data.length / 4 >= max) { overflow = true; return; }
        data.push(round(st.x), round(st.y), round(st.z), round(st.h));
        next += step;
      }
    },
    finish(time, st) {
      if (overflow || data.length < 8) return null;
      if (st) data.push(round(st.x), round(st.y), round(st.z), round(st.h)); // záróminta a célvonalon
      return { v: 1, time: Math.round(time * 1000) / 1000, hz, n: data.length / 4, data };
    },
    get samples() { return data.length / 4; },
  };
}

// Ellenőrzi, hogy egy (pl. localStorage-ból olvasott) objektum használható felvétel-e.
export function validGhost(g) {
  return !!g && g.v === 1 && Number.isFinite(g.time) && g.time > 0 && Number.isFinite(g.hz) && g.hz > 0 && g.hz <= 120 &&
    Array.isArray(g.data) && g.data.length >= 8 && g.data.length % 4 === 0 && g.data.length <= 4 * 120 * 600 &&
    g.n === g.data.length / 4 && g.data.every(Number.isFinite);
}

// A szellem helyzete t időpontban (lineáris interpoláció, az irány a rövidebb íven). A kör vége után az utolsó mintán marad.
export function sampleGhost(g, t) {
  const f = Math.max(0, t) * g.hz, last = g.n - 1;
  const i = Math.min(last, Math.floor(f)), j = Math.min(last, i + 1), k = Math.min(1, f - i);
  const d = g.data, a = i * 4, b = j * 4;
  let dh = d[b + 3] - d[a + 3];
  dh = Math.atan2(Math.sin(dh), Math.cos(dh));
  return {
    x: d[a] + (d[b] - d[a]) * k, y: d[a + 1] + (d[b + 1] - d[a + 1]) * k, z: d[a + 2] + (d[b + 2] - d[a + 2]) * k,
    h: d[a + 3] + dh * k, done: t >= g.time,
  };
}
