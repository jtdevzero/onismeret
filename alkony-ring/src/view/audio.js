// Hangok Web Audio API-val, hangfájlok nélkül: motorzúgás, boost, találat, visszaszámlálás, felvétel.
// A böngésző csak felhasználói művelet után enged hangot; az unlock() ezt kezeli.

export function createAudio() {
  let ctx = null, master = null, sfxBus = null, engineBus = null, musicBus = null, enabled = false;
  const vol = { master: 0.8, engine: 0.7, sfx: 0.8, music: 0.5 };
  const engines = new Map();

  function unlock() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.connect(ctx.destination);
      sfxBus = ctx.createGain(); engineBus = ctx.createGain(); musicBus = ctx.createGain();
      sfxBus.connect(master); engineBus.connect(master); musicBus.connect(master);
      applyVolumes();
    }
    if (ctx.state === 'suspended') ctx.resume();
    enabled = true;
    return true;
  }

  // Külön hangerő: fő, motor, effektek, zene (0..1)
  function applyVolumes() {
    if (!ctx) return;
    const t = ctx.currentTime;
    master.gain.setTargetAtTime(vol.master * 0.6, t, 0.03);
    sfxBus.gain.setTargetAtTime(vol.sfx * 1.25, t, 0.03);
    engineBus.gain.setTargetAtTime(vol.engine * 1.4, t, 0.03);
    musicBus.gain.setTargetAtTime(vol.music * 1.1, t, 0.03);
  }
  function setVolumes(v) {
    for (const k of Object.keys(vol)) if (Number.isFinite(v[k])) vol[k] = Math.min(1, Math.max(0, v[k]));
    applyVolumes();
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
    o.connect(g).connect(sfxBus);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  function noise(dur, { vol = 0.25, freq = 1200, q = 1, delay = 0 } = {}) {
    if (!enabled) return;
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    src.buffer = buf;
    f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
    g.gain.value = vol;
    src.connect(f).connect(g).connect(sfxBus);
    src.start(ctx.currentTime + delay);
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
    // Kipufogópukkanás a turbó indulásakor: mély dörrenés + rövid csattanás
    pop: () => { noise(0.09, { vol: 0.5, freq: 160, q: 0.8 }); tone(120, 0.12, { type: 'square', vol: 0.22, slide: -70 }); noise(0.05, { vol: 0.3, freq: 2400, q: 2, delay: 0.02 }); },
    // Utópukkanások, amikor a turbó kifogy
    crackle: () => [0, 0.09, 0.2].forEach((d, i) => noise(0.05, { vol: 0.32 - i * 0.07, freq: 220 + i * 90, q: 1.2, delay: d })),
    shield: () => tone(520, 0.3, { type: 'sine', vol: 0.18, slide: 400 }),
    shieldBreak: () => { tone(900, 0.25, { type: 'triangle', vol: 0.18, slide: -600 }); noise(0.15, { vol: 0.2, freq: 3000 }); },
    record: () => [0, 1, 2].forEach(i => tone([784, 988, 1319][i], 0.16, { type: 'triangle', vol: 0.16, delay: i * 0.1 })),
    menu: () => tone(620, 0.05, { type: 'triangle', vol: 0.1 }),
    ok: () => tone(880, 0.08, { type: 'triangle', vol: 0.12 }),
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
      o.connect(f); o2.connect(f); f.connect(g).connect(engineBus);
      o.start(); o2.start();
      e = { o, o2, g };
      engines.set(id, e);
    }
    const f0 = 55 + speed * 4.2 + (boosting ? 40 : 0);
    e.o.frequency.setTargetAtTime(f0, ctx.currentTime, 0.05);
    e.o2.frequency.setTargetAtTime(f0 * 0.5, ctx.currentTime, 0.05);
    e.g.gain.setTargetAtTime(vol, ctx.currentTime, 0.1);
  }
  // Gumicsikorgás drift közben: szűrt zaj, a szinttel (0..1) arányos hangerővel
  let skidNode = null;
  function skid(level) {
    if (!enabled) return;
    if (!skidNode) {
      const len = ctx.sampleRate, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      src.buffer = buf; src.loop = true;
      f.type = 'bandpass'; f.frequency.value = 1700; f.Q.value = 3;
      g.gain.value = 0;
      src.connect(f).connect(g).connect(sfxBus);
      src.start();
      skidNode = { g, f };
    }
    skidNode.g.gain.setTargetAtTime(Math.min(1, Math.max(0, level)) * 0.07, ctx.currentTime, 0.06);
  }
  function silence() {
    if (!ctx) return;
    for (const e of engines.values()) e.g.gain.setTargetAtTime(0, ctx.currentTime, 0.05);
    if (skidNode) skidNode.g.gain.setTargetAtTime(0, ctx.currentTime, 0.05);
  }

  function stopEngines() {
    for (const e of engines.values()) { try { e.o.stop(); e.o2.stop(); } catch { /* már leállt */ } }
    engines.clear();
  }

  // ---------- Zene: saját, kódból generált chiptune-loop (nincs hangfájl) ----------
  // 132 BPM, tizenhatodokban; akkordmenet C – Am – F – G, basszus, arpeggio, dallam, lábdob és cintányér.
  const midi = n => 440 * Math.pow(2, (n - 69) / 12);
  const CHORDS = [[48, 52, 55], [45, 48, 52], [41, 45, 48], [43, 47, 50]];
  const LEAD = [
    72, 0, 76, 0, 79, 0, 76, 74, 72, 0, 74, 76, 74, 0, 0, 0,
    69, 0, 72, 0, 76, 0, 74, 72, 69, 0, 72, 74, 72, 0, 0, 0,
    65, 0, 69, 0, 72, 0, 74, 76, 77, 0, 76, 74, 72, 0, 69, 0,
    67, 0, 71, 0, 74, 0, 77, 76, 74, 0, 72, 71, 74, 0, 0, 0,
  ];
  let musicOn = false, musicGain = null, step = 0, nextTime = 0, timer = null;
  const STEP = 60 / 132 / 4;
  function note(freq, t, dur, type, vol) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(musicGain);
    o.start(t);
    o.stop(t + dur + 0.02);
  }
  function drum(t, kick) {
    if (kick) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.setValueAtTime(140, t);
      o.frequency.exponentialRampToValueAtTime(40, t + 0.12);
      g.gain.setValueAtTime(0.5, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
      o.connect(g).connect(musicGain);
      o.start(t); o.stop(t + 0.16);
    } else {
      const len = Math.floor(ctx.sampleRate * 0.04), buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      src.buffer = buf; f.type = 'highpass'; f.frequency.value = 6000; g.gain.value = 0.12;
      src.connect(f).connect(g).connect(musicGain);
      src.start(t);
    }
  }
  function schedule() {
    while (nextTime < ctx.currentTime + 0.12) {
      const bar = Math.floor(step / 16) % 4, s16 = step % 16, chord = CHORDS[bar];
      if (s16 % 2 === 0) note(midi(chord[0] - 12), nextTime, STEP * 1.8, 'square', 0.09);
      note(midi(chord[s16 % 3] + 12), nextTime, STEP * 0.9, 'triangle', 0.035);
      const ln = LEAD[step % 64];
      if (ln) note(midi(ln), nextTime, STEP * 1.6, 'square', 0.05);
      if (s16 % 4 === 0) drum(nextTime, true);
      if (s16 % 4 === 2) drum(nextTime, false);
      step++;
      nextTime += STEP;
    }
  }
  function music(on) {
    if (!enabled && on) unlock();
    if (!ctx) return;
    if (on && !musicOn) {
      musicOn = true;
      musicGain = ctx.createGain();
      musicGain.gain.value = 0.55;
      musicGain.connect(musicBus);
      step = 0;
      nextTime = ctx.currentTime + 0.1;
      timer = setInterval(schedule, 25);
    } else if (!on && musicOn) {
      musicOn = false;
      clearInterval(timer);
      const g = musicGain;
      g.gain.setTargetAtTime(0, ctx.currentTime, 0.2);
      setTimeout(() => g.disconnect(), 800);
    }
  }

  return { unlock, sfx, engine, stopEngines, music, setVolumes, skid, silence, get enabled() { return enabled; } };
}
