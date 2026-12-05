/* Pózbecslés a készüléken (MediaPipe Pose Landmarker). A videó nem hagyja el a telefont:
   a modell és a WebAssembly-futtató a saját szerverünkről (vendor/) töltődik, külső hívás nincs. */
import { trackSubject, pickNearest, hipOf, heightOf, crowdLevel } from '../core/track.js';
const VENDOR = new URL('../../vendor/mediapipe/', import.meta.url);
export const MIN_SECONDS = 3,
  MAX_SECONDS = 60;
const SAMPLE_GAP = 1 / 15; /* legfeljebb 15 minta másodpercenként */

let landmarker = null,
  loading = null,
  clock = 0;

export function loadPose() {
  if (landmarker) return Promise.resolve(landmarker);
  if (loading) return loading;
  loading = (async () => {
    const { FilesetResolver, PoseLandmarker } = await import(new URL('vision_bundle.mjs', VENDOR).href);
    const fileset = await FilesetResolver.forVisionTasks(new URL('wasm', VENDOR).href);
    const make = delegate =>
      PoseLandmarker.createFromOptions(fileset, {
        baseOptions: { modelAssetPath: new URL('pose_landmarker_lite.task', VENDOR).href, delegate },
        runningMode: 'VIDEO',
        numPoses: 3,
      });
    /* GPU-val gyorsabb; ha a készülék nem támogatja, processzoron fut */
    try {
      landmarker = await make('GPU');
    } catch {
      landmarker = await make('CPU');
    }
    return landmarker;
  })();
  loading.catch(() => {
    loading = null;
  });
  return loading;
}

const once = (el, ev) =>
  new Promise((resolve, reject) => {
    const ok = () => {
        off();
        resolve();
      },
      bad = () => {
        off();
        reject(new Error('A videó nem olvasható.'));
      };
    const off = () => {
      el.removeEventListener(ev, ok);
      el.removeEventListener('error', bad);
    };
    el.addEventListener(ev, ok);
    el.addEventListener('error', bad);
  });

/* Videóelem egy fájlból. A hívó felel a release() meghívásáért. */
export async function openVideo(blob) {
  const url = URL.createObjectURL(blob);
  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;
  video.preload = 'auto';
  video.src = url;
  try {
    if (video.readyState < 1) await once(video, 'loadedmetadata');
    /* egyes böngészők végtelen hosszt adnak, amíg a végére nem tekerünk */
    if (!Number.isFinite(video.duration)) {
      video.currentTime = 1e7;
      await once(video, 'seeked');
      video.currentTime = 0;
      await once(video, 'seeked');
    }
    if (video.readyState < 2) await once(video, 'loadeddata');
  } catch (e) {
    URL.revokeObjectURL(url);
    throw e;
  }
  return {
    video,
    release: () => {
      video.removeAttribute('src');
      video.load();
      URL.revokeObjectURL(url);
    },
  };
}

function detect(lm, video, t) {
  clock = Math.max(clock + 1, Math.round(performance.now()));
  const res = lm.detectForVideo(video, clock);
  const poses = ((res && res.landmarks) || []).map(p => p.map(q => [q.x, q.y, q.z, q.visibility ?? 1]));
  /* lm: a legnagyobb alak (egyszerű esetekre); a több ember közüli választást a track.js végzi */
  const main = poses.length ? poses.reduce((a, b) => (heightOf(b) > heightOf(a) ? b : a)) : null;
  return { t, lm: main, poses };
}

/* A teljes videó feldolgozása. onProgress(0…1). → { frames, aspect, duration, seconds (feldolgozási idő) } */
export async function analyzeVideo(blob, onProgress = () => {}) {
  const started = performance.now();
  const lm = await loadPose();
  const { video, release } = await openVideo(blob);
  try {
    const duration = video.duration;
    if (!(duration >= MIN_SECONDS)) throw Object.assign(new Error('too_short'), { code: 'too_short' });
    if (duration > MAX_SECONDS) throw Object.assign(new Error('too_long'), { code: 'too_long' });
    const aspect = video.videoWidth / video.videoHeight || 16 / 9;
    /* Előbb megmérjük, mennyi idő egy képkocka a készüléken. Gyors gépen lejátszás közben mintavételezünk
       (a feldolgozás nagyjából a videó hosszáig tart); lassún képkockánként tekerünk, hogy egy minta se maradjon ki. */
    video.currentTime = 0;
    await once(video, 'seeked').catch(() => {});
    detect(lm, video, 0);
    const t0 = performance.now();
    detect(lm, video, 0);
    const cost = performance.now() - t0;
    const canPlay = 'requestVideoFrameCallback' in HTMLVideoElement.prototype && cost < 90;
    const raw = canPlay
      ? await byPlayback(lm, video, duration, onProgress, cost < 45 ? 1 : 0.5)
      : await bySeeking(lm, video, duration, onProgress);
    onProgress(1);
    /* ha több ember van a képen, a csúszót követjük végig */
    const frames = trackSubject(raw);
    return { frames, aspect, duration, crowd: crowdLevel(raw), seconds: (performance.now() - started) / 1000 };
  } finally {
    release();
  }
}

/* Lejátszás közben mintavételezünk; közepesen gyors készüléken félsebességgel, hogy elég sűrű legyen a minta. */
function byPlayback(lm, video, duration, onProgress, rate) {
  return new Promise((resolve, reject) => {
    const frames = [];
    let last = -1,
      done = false,
      stall = null;
    const finish = () => {
      if (done) return;
      done = true;
      clearTimeout(stall);
      video.pause();
      resolve(frames);
    };
    const watchdog = () => {
      clearTimeout(stall);
      stall = setTimeout(finish, 4000);
    };
    const step = (_now, meta) => {
      if (done) return;
      watchdog();
      const t = meta.mediaTime;
      if (t - last >= SAMPLE_GAP * 0.9) {
        try {
          frames.push(detect(lm, video, t));
        } catch (e) {
          done = true;
          clearTimeout(stall);
          video.pause();
          reject(e);
          return;
        }
        last = t;
        onProgress(Math.min(0.99, t / duration));
      }
      if (video.ended || t >= duration - 0.05) finish();
      else video.requestVideoFrameCallback(step);
    };
    video.addEventListener('ended', finish, { once: true });
    video.requestVideoFrameCallback(step);
    watchdog();
    video.playbackRate = rate;
    video.play().catch(reject);
  });
}

async function bySeeking(lm, video, duration, onProgress) {
  const frames = [];
  for (let t = 0; t < duration; t += SAMPLE_GAP) {
    video.currentTime = t;
    await once(video, 'seeked');
    frames.push(detect(lm, video, t));
    onProgress(Math.min(0.99, t / duration));
  }
  return frames;
}

/* Lekicsinyített állóképek a megadott időpontokból (az AI-edzőnek és bélyegképnek). → JPEG data URL-ek */
export async function captureFrames(blob, times, maxSide = 512, quality = 0.6) {
  const { video, release } = await openVideo(blob);
  try {
    const k = Math.min(1, maxSide / Math.max(video.videoWidth, video.videoHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(video.videoWidth * k));
    canvas.height = Math.max(1, Math.round(video.videoHeight * k));
    const ctx = canvas.getContext('2d'),
      out = [];
    for (const t of times) {
      video.currentTime = Math.min(Math.max(0, t), Math.max(0, video.duration - 0.05));
      await once(video, 'seeked');
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      out.push(canvas.toDataURL('image/jpeg', quality));
    }
    return out;
  } finally {
    release();
  }
}

/* Élő kamera: a kép nem kerül rögzítésre és nem megy sehova, csak a testpontokat mérjük képkockánként.
   → { el (előnézet), aspect, read(): a következő mért képkocka vagy null, close() } */
export async function openCamera() {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia)
    throw Object.assign(new Error('no_camera'), { code: 'no_camera' });
  const lm = await loadPose();
  let stream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
    });
  } catch (e) {
    throw Object.assign(new Error('camera_denied'), { code: 'camera_denied' });
  }
  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;
  video.autoplay = true;
  video.srcObject = stream;
  video.className = 'live-video';
  await video.play().catch(() => {});
  if (video.readyState < 2) await once(video, 'loadeddata');
  const start = performance.now();
  let last = -1,
    open = true,
    prevHip = null;
  const nextFrame = () =>
    new Promise(resolve =>
      'requestVideoFrameCallback' in video
        ? video.requestVideoFrameCallback(() => resolve())
        : requestAnimationFrame(() => resolve()),
    );
  return {
    el: video,
    aspect: video.videoWidth / video.videoHeight || 4 / 3,
    async read() {
      while (open) {
        await nextFrame();
        const t = (performance.now() - start) / 1000;
        if (t - last < SAMPLE_GAP * 0.9) continue;
        last = t;
        /* élőben a legutóbb követett alakhoz legközelebbit vesszük, hogy ne ugorjon át másra */
        const f = detect(lm, video, t);
        const pick = pickNearest(f.poses, prevHip);
        if (pick) prevHip = hipOf(pick);
        return { t: f.t, lm: pick };
      }
      return null;
    },
    close() {
      open = false;
      stream.getTracks().forEach(tr => tr.stop());
      video.srcObject = null;
    },
  };
}

/* Eszközpróba: betölti a pózbecslőt, és megméri, mennyi idő egy képkocka ezen a készüléken. */
export async function benchmark() {
  const t0 = performance.now();
  const lm = await loadPose();
  const load = performance.now() - t0;
  const c = document.createElement('canvas');
  c.width = 480;
  c.height = 640;
  const g = c.getContext('2d');
  g.fillStyle = '#8899aa';
  g.fillRect(0, 0, c.width, c.height);
  const run = () => {
    clock = Math.max(clock + 1, Math.round(performance.now()));
    lm.detectForVideo(c, clock);
  };
  run();
  const t1 = performance.now();
  for (let i = 0; i < 5; i++) run();
  return { loadMs: Math.round(load), frameMs: Math.round((performance.now() - t1) / 5) };
}

/* Filmező kamera: a hátsó kamerával rögzít, és közben megnézi, jól van-e keretezve a csúszó.
   A felvétel a készüléken marad. → { el, frameCheck(), start(), stop(): Promise<Blob>, close() } */
export async function openFilmCamera() {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof MediaRecorder === 'undefined')
    throw Object.assign(new Error('no_camera'), { code: 'no_camera' });
  let stream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: {
        facingMode: { ideal: 'environment' },
        width: { ideal: 1280 },
        height: { ideal: 720 },
        frameRate: { ideal: 30 },
      },
    });
  } catch (e) {
    throw Object.assign(new Error('camera_denied'), { code: 'camera_denied' });
  }
  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;
  video.autoplay = true;
  video.srcObject = stream;
  video.className = 'film-video';
  await video.play().catch(() => {});
  if (video.readyState < 2) await once(video, 'loadeddata');
  const mime =
    ['video/mp4', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'].find(m =>
      MediaRecorder.isTypeSupported(m),
    ) || '';
  let rec = null,
    chunks = [],
    lm = null;
  /* a pózbecslő a háttérben töltődik; amíg nincs meg, a keretezést nem tudjuk megítélni */
  loadPose()
    .then(x => {
      lm = x;
    })
    .catch(() => {});
  return {
    el: video,
    /* → null (még nem tudni) | { ok, reason: 'no_person' | 'too_far' | 'cut_off' | null } */
    frameCheck() {
      if (!lm || video.readyState < 2) return null;
      const f = detect(lm, video, 0);
      if (!f.lm) return { ok: false, reason: 'no_person' };
      const key = [11, 12, 23, 24, 25, 26, 27, 28].map(i => f.lm[i]);
      if (key.reduce((a, p) => a + p[3], 0) / key.length < 0.5) return { ok: false, reason: 'no_person' };
      const ys = [f.lm[0][1], f.lm[27][1], f.lm[28][1]];
      if (Math.min(...ys) < 0.02 || Math.max(...ys) > 0.98 || key.some(p => p[0] < 0.02 || p[0] > 0.98))
        return { ok: false, reason: 'cut_off' };
      const height = Math.max(f.lm[27][1], f.lm[28][1]) - f.lm[0][1];
      return height < 0.3 ? { ok: false, reason: 'too_far' } : { ok: true, reason: null };
    },
    start() {
      chunks = [];
      rec = new MediaRecorder(stream, mime ? { mimeType: mime, videoBitsPerSecond: 4000000 } : undefined);
      rec.ondataavailable = e => {
        if (e.data && e.data.size) chunks.push(e.data);
      };
      rec.start(1000);
    },
    stop() {
      return new Promise(resolve => {
        if (!rec || rec.state === 'inactive') return resolve(null);
        rec.onstop = () => resolve(new Blob(chunks, { type: (rec.mimeType || mime || 'video/webm').split(';')[0] }));
        rec.stop();
      });
    },
    close() {
      try {
        if (rec && rec.state !== 'inactive') rec.stop();
      } catch {
        /* már leállt */
      }
      stream.getTracks().forEach(tr => tr.stop());
      video.srcObject = null;
    },
  };
}
