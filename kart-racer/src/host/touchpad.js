// Egyjátékos mód telefonon: a játék ezen a kijelzőn fut, a kormány a telefon döntése (vagy érintőgombok).
// Kimenet ugyanaz, mint a billentyűzeté: { throttle, brake, steer, drift } + tárgyhasználat és menü visszahívással.
import { MotionCore, bindMotion, requestMotionPermission, isIOS } from '../controller/sensors.js';

const store = {
  get(k, d) { try { const v = localStorage.getItem(`kr.solo.${k}`); return v === null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem(`kr.solo.${k}`, JSON.stringify(v)); } catch { /* privát mód */ } },
};

export function createTouchpad(root, sensorCfg, { onItem, onMenu } = {}) {
  const core = new MotionCore(sensorCfg, { pushSign: isIOS() ? 1 : -1 });
  const st = { gas: false, brake: false, drift: false, left: false, right: false, motionOk: false, mode: store.get('mode', 'tilt'), autogas: store.get('autogas', true) };
  root.innerHTML = `
    <div class="tp-left">
      <div class="tp-arrows"><button class="tp-btn tp-l" type="button" aria-label="Balra">◀</button><button class="tp-btn tp-r" type="button" aria-label="Jobbra">▶</button></div>
      <button class="tp-btn tp-brake" type="button">FÉK</button>
    </div>
    <div class="tp-top">
      <button class="tp-chip tp-menu" type="button">❚❚ Menü</button>
      <button class="tp-chip tp-mode" type="button"></button>
      <button class="tp-chip tp-gasmode" type="button"></button>
      <button class="tp-chip tp-cal" type="button">Egyenes</button>
    </div>
    <div class="tp-right">
      <button class="tp-btn tp-item" type="button">TÁRGY</button>
      <button class="tp-btn tp-drift" type="button">DRIFT</button>
      <button class="tp-btn tp-gas" type="button"></button>
    </div>`;
  const q = sel => root.querySelector(sel);
  const vibrate = ms => { try { navigator.vibrate && navigator.vibrate(ms); } catch { /* nem támogatott */ } };

  function hold(el, set) {
    const ids = new Set();
    const upd = () => { const v = ids.size > 0; el.classList.toggle('down', v); set(v); };
    el.addEventListener('pointerdown', e => { e.preventDefault(); try { el.setPointerCapture(e.pointerId); } catch { /* szintetikus esemény */ } ids.add(e.pointerId); upd(); vibrate(8); });
    const up = e => { ids.delete(e.pointerId); upd(); };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('lostpointercapture', up);
    el.addEventListener('contextmenu', e => e.preventDefault());
  }
  hold(q('.tp-gas'), v => { st.gas = v; });
  hold(q('.tp-brake'), v => { st.brake = v; });
  hold(q('.tp-drift'), v => { st.drift = v; });
  hold(q('.tp-l'), v => { st.left = v; });
  hold(q('.tp-r'), v => { st.right = v; });
  hold(q('.tp-item'), v => { if (v && onItem) onItem(); });
  q('.tp-menu').addEventListener('click', () => onMenu && onMenu());
  q('.tp-cal').addEventListener('click', () => { core.calibrate(); vibrate(30); });
  q('.tp-gasmode').addEventListener('click', () => { st.autogas = !st.autogas; store.set('autogas', st.autogas); apply(); });
  q('.tp-mode').addEventListener('click', () => { st.mode = st.mode === 'tilt' ? 'buttons' : 'tilt'; store.set('mode', st.mode); apply(); });

  function apply() {
    const tilt = st.mode === 'tilt' && st.motionOk;
    root.classList.toggle('tilt', tilt);
    q('.tp-mode').textContent = tilt ? 'Kormány: döntés' : 'Kormány: gombok';
    q('.tp-cal').hidden = !tilt;
    q('.tp-gas').textContent = 'GÁZ';
    q('.tp-gas').hidden = st.autogas;
    q('.tp-gasmode').textContent = st.autogas ? 'Gáz: automata' : 'Gáz: gomb';
  }
  apply();

  let unbind = null;
  // Gombnyomásra hívandó (iOS csak így engedi a mozgásérzékelőt, a teljes képernyőt és a fekvő zárolást)
  async function activate() {
    if (!unbind) {
      // a döntéses kormány csak akkor él, ha tényleg érkezik szenzoradat; addig a nyílgombok látszanak
      await requestMotionPermission();
      unbind = bindMotion(core, () => {}, () => { st.motionOk = true; core.calibrate(); apply(); });
    }
    try {
      if (!document.fullscreenElement && document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
      if (screen.orientation && screen.orientation.lock) await screen.orientation.lock('landscape');
    } catch { /* nem minden böngésző engedi (iOS Safari) */ }
    try { if ('wakeLock' in navigator) await navigator.wakeLock.request('screen'); } catch { /* nem támogatott */ }
    apply();
  }

  function read() {
    const tilt = st.mode === 'tilt' && st.motionOk;
    const steer = tilt ? core.steer : (st.right ? 1 : 0) - (st.left ? 1 : 0);
    const throttle = st.autogas ? (st.brake ? 0 : 1) : st.gas ? 1 : 0;
    return { throttle, brake: st.brake ? 1 : 0, steer, drift: st.drift };
  }

  return {
    read, activate, calibrate: () => core.calibrate(), vibrate,
    show(v) { root.hidden = !v; },
    get state() { return st; },
  };
}
