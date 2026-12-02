// Host belépési pont (M1): pálya betöltése, fix 60 Hz-es szimuláció, renderelés külön ütemben.
import * as THREE from 'three';
import * as cfg from '../shared/config.js';
import { buildTrack, queryTrack } from './trackmath.js';
import { buildTrackMeshes } from './track.js';
import { createKartState, stepKart, resetToTrack } from './physics.js';
import { createKartModel } from './kart.js';
import { createRenderer } from './render.js';
import { createInput } from './input.js';

const DT = 1 / cfg.SIM_HZ;
const SURFACE_LABEL = { asphalt: 'aszfalt', curb: 'padka', grass: 'fű' };

async function start() {
  const canvas = document.getElementById('game');
  const hud = {
    speed: document.getElementById('hud-speed'),
    surface: document.getElementById('hud-surface'),
    fps: document.getElementById('hud-fps'),
  };

  const url = new URL('../../assets/tracks/track01.json', import.meta.url);
  const def = await (await fetch(url)).json();
  const track = buildTrack(def, cfg.TRACK.sampleSpacing);

  const view = createRenderer(canvas, cfg);
  const { group } = buildTrackMeshes(track, cfg);
  view.scene.add(group);

  const kart = createKartModel();
  view.scene.add(kart.root);

  const state = createKartState(track, 2);
  const prev = { x: state.x, y: state.y, z: state.z, h: state.h };
  const input = createInput(window);

  // A kamera ne kerüljön a falon kívülre (különben a fal eltakarja a kartot)
  let camHint = state.hint;
  const keepCameraInside = p => {
    const q = queryTrack(track, p.x, p.z, camHint);
    camHint = q.index;
    const limit = q.halfWidth + cfg.TRACK.shoulder - 0.8;
    if (Math.abs(q.lateral) > limit) {
      const over = Math.abs(q.lateral) - limit, side = Math.sign(q.lateral);
      p.x -= q.rx * side * over;
      p.z -= q.rz * side * over;
      p.y += Math.min(over, 6) * 0.7; // ha a fal közel szorítja, feljebb emelkedik és rálát a kartra
    }
    p.y = Math.max(p.y, q.y + 1.5);
  };

  let acc = 0, last = performance.now(), frames = 0, fpsTime = last, fps = 0, hudTime = 0;
  const stats = { steps: 0, fps: 0 };

  function frame(now) {
    let elapsed = (now - last) / 1000;
    last = now;
    if (elapsed > 0.25) elapsed = 0.25; // háttérből visszatérve ne ugorjon nagyot
    acc += elapsed;

    const inp = input.read();
    if (inp.reset) { resetToTrack(state, track); view.snapCamera(); }

    while (acc >= DT) {
      prev.x = state.x; prev.y = state.y; prev.z = state.z; prev.h = state.h;
      stepKart(state, inp, track, cfg, DT);
      acc -= DT;
      stats.steps++;
    }

    // Interpoláció a két szimulációs lépés között (magas frissítésű kijelzőn is sima)
    const a = acc / DT;
    let dh = state.h - prev.h;
    dh = Math.atan2(Math.sin(dh), Math.cos(dh));
    const x = prev.x + (state.x - prev.x) * a;
    const y = prev.y + (state.y - prev.y) * a;
    const z = prev.z + (state.z - prev.z) * a;
    const h = prev.h + dh * a;

    kart.root.position.set(x, y, z);
    kart.root.rotation.y = h;
    kart.tilt.rotation.set(-state.pitch, 0, -state.roll);
    kart.update(state, elapsed);
    view.follow(x, y, z, h, elapsed, keepCameraInside);
    view.render();

    frames++;
    if (now - fpsTime >= 500) {
      fps = Math.round(frames * 1000 / (now - fpsTime));
      frames = 0;
      fpsTime = now;
      stats.fps = fps;
    }
    hudTime += elapsed;
    if (hudTime > 0.1) {
      hudTime = 0;
      hud.speed.textContent = Math.round(state.speed * 3.6);
      hud.surface.textContent = SURFACE_LABEL[state.surface];
      hud.surface.dataset.surface = state.surface;
      hud.fps.textContent = `${fps} fps`;
    }
    requestAnimationFrame(frame);
  }

  // Tesztekhez és hibakereséshez
  window.__kartRacer = { state, track, cfg, stats, THREE };
  document.body.classList.add('ready');
  requestAnimationFrame(frame);
}

start().catch(err => {
  console.error(err);
  const box = document.getElementById('error');
  box.hidden = false;
  box.querySelector('p').textContent = `Nem sikerült elindítani: ${err.message}`;
});
