// Hangok Web Audio API-val, hangfájlok nélkül: motorzúgás, boost, találat, visszaszámlálás, felvétel.
// A böngésző csak felhasználói művelet után enged hangot; az unlock() ezt kezeli.

export function createAudio() {
  let ctx = null, master = null, enabled = false;
  const engines = new Map();

  function unlock() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
    enabled = true;
    return true;
  }

  function tone(freq, dur, { type = 'square', vol = 0.2, slide = 0, delay = 0 } = {}) {
    if (!enabled) return;
    const t = ctx.currentTime + delay;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(master);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  function noise(dur, { vol = 0.25, freq = 1200, q = 1 } = {}) {
    if (!enabled) return;
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    src.buffer = buf;
    f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
    g.gain.value = vol;
    src.connect(f).connect(g).connect(master);
    src.start();
  }

  const sfx = {
    count: () => tone(440, 0.18, { type: 'sine', vol: 0.3 }),
    go: () => tone(880, 0.45, { type: 'sine', vol: 0.35 }),
    boost: () => { noise(0.5, { vol: 0.25, freq: 900 }); tone(300, 0.4, { type: 'sawtooth', vol: 0.08, slide: 500 }); },
    pad: () => { tone(500, 0.25, { type: 'triangle', vol: 0.2, slide: 700 }); },
    tier: tier => tone(tier === 2 ? 1100 : 800, 0.08, { type: 'triangle', vol: 0.15 }),
    hit: () => { tone(500, 0.5, { type: 'square', vol: 0.15, slide: -420 }); noise(0.3, { vol: 0.2, freq: 400 }); },
    explode: () => noise(0.6, { vol: 0.35, freq: 250, q: 0.7 }),
    pickup: () => [0, 1, 2].forEach(i => tone(660 + i * 220, 0.08, { type: 'triangle', vol: 0.15, delay: i * 0.06 })),
    got: () => tone(990, 0.12, { type: 'triangle', vol: 0.15 }),
    land: () => noise(0.18, { vol: 0.25, freq: 180 }),
    wall: () => noise(0.12, { vol: 0.2, freq: 300 }),
    lap: () => [0, 1].forEach(i => tone(784 + i * 196, 0.12, { type: 'square', vol: 0.12, delay: i * 0.12 })),
    finish: () => [0, 1, 2, 3].forEach(i => tone([523, 659, 784, 1046][i], 0.18, { type: 'square', vol: 0.14, delay: i * 0.14 })),
    join: () => tone(660, 0.1, { type: 'triangle', vol: 0.15 }),
  };

  // Motorhang karthoz: fűrészfog alaphang aluláteresztővel, a sebességgel emelkedő hangmagassággal.
  function engine(id, speed, boosting, vol = 0.05) {
    if (!enabled) return;
    let e = engines.get(id);
    if (!e) {
      const o = ctx.createOscillator(), o2 = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      o.type = 'sawtooth'; o2.type = 'square';
      f.type = 'lowpass'; f.frequency.value = 900;
      g.gain.value = 0;
      o.connect(f); o2.connect(f); f.connect(g).connect(master);
      o.start(); o2.start();
      e = { o, o2, g };
      engines.set(id, e);
    }
    const f0 = 55 + speed * 4.2 + (boosting ? 40 : 0);
    e.o.frequency.setTargetAtTime(f0, ctx.currentTime, 0.05);
    e.o2.frequency.setTargetAtTime(f0 * 0.5, ctx.currentTime, 0.05);
    e.g.gain.setTargetAtTime(vol, ctx.currentTime, 0.1);
  }
  function stopEngines() {
    for (const e of engines.values()) { try { e.o.stop(); e.o2.stop(); } catch { /* már leállt */ } }
    engines.clear();
  }

  return { unlock, sfx, engine, stopEngines, get enabled() { return enabled; } };
}
