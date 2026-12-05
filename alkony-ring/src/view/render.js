// Jelenet, égbolt, fények, osztott képernyős kamerák és átméretezés.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { toon } from './toon.js';

export function createRenderer(canvas, cfg) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  // telefonon kisebb felbontásplafon: a kijelző kicsi, az akkumulátor és a hőfok számít
  const isPhone = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
  const maxRatio = Math.min(window.devicePixelRatio || 1, isPhone ? 1.5 : 2);
  renderer.setPixelRatio(maxRatio);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping; // a telített színeket megtartja
  renderer.toneMappingExposure = 0.95;
  renderer.setScissorTest(true);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;

  const scene = new THREE.Scene();
  // Környezeti fény és tükröződés (a lakkozott és króm felületekhez)
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.45;
  scene.background = new THREE.Color('#7cc4f8');
  scene.fog = new THREE.Fog('#cdeafd', 160, 620);

  // Égbolt: függőleges színátmenet egy nagy gömb belsején, köd nélkül
  const skyGeo = new THREE.SphereGeometry(900, 24, 12);
  const top = new THREE.Color('#2f80ed'), horizon = new THREE.Color('#d6f0ff');
  const colors = [];
  const pos = skyGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const t = Math.max(0, Math.min(1, pos.getY(i) / 500));
    const c = horizon.clone().lerp(top, Math.pow(t, 0.6));
    colors.push(c.r, c.g, c.b);
  }
  skyGeo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  const sky = new THREE.Mesh(skyGeo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false, toneMapped: false }));
  sky.renderOrder = -1;
  scene.add(sky);

  // Bolyhos felhők
  const cloudMat = toon('#ffffff');
  const cloudGeo = new THREE.SphereGeometry(1, 12, 8);
  for (let k = 0; k < 18; k++) {
    const cl = new THREE.Group();
    const a = (k / 18) * Math.PI * 2 + Math.sin(k * 7.3) * 0.2;
    const r = 420 + (k % 5) * 40;
    for (let j = 0; j < 5; j++) {
      const puff = new THREE.Mesh(cloudGeo, cloudMat);
      const sc = 14 + ((k * 13 + j * 7) % 10);
      puff.scale.set(sc * 1.4, sc * 0.8, sc);
      puff.position.set((j - 2) * 14, Math.sin(j * 2.1) * 4, Math.cos(j * 1.7) * 6);
      cl.add(puff);
    }
    cl.position.set(Math.cos(a) * r, 70 + (k % 4) * 18, Math.sin(a) * r);
    cl.lookAt(0, cl.position.y, 0);
    sky.add(cl);
  }

  // Csillagok az éjszakai (neon) témákhoz
  const starGeo = new THREE.BufferGeometry();
  const sp = [];
  for (let i = 0; i < 1400; i++) {
    const u = Math.random() * Math.PI * 2, v = Math.acos(1 - Math.random() * 0.9);
    sp.push(Math.cos(u) * Math.sin(v) * 850, Math.cos(v) * 850, Math.sin(u) * Math.sin(v) * 850);
  }
  starGeo.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
  const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: '#ffffff', size: 2.2, sizeAttenuation: false, fog: false, transparent: true, opacity: 0.85 }));
  stars.visible = false;
  sky.add(stars);
  const clouds = sky.children.filter(c => c.isGroup);

  const hemi = new THREE.HemisphereLight('#e0f2fe', '#c9a96e', 0.65);
  const sun = new THREE.DirectionalLight('#fff4e0', 2.1);
  sun.position.set(80, 140, 40);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const sc = sun.shadow.camera;
  sc.left = -55; sc.right = 55; sc.top = 55; sc.bottom = -55; sc.near = 10; sc.far = 400;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.04;
  scene.add(hemi, sun, sun.target);
  const sunOffset = new THREE.Vector3(60, 120, 30);
  // Az árnyéktérkép a játékosok körül készül, képkockánként egyszer (osztott képernyőnél sem többször)
  function updateShadows(x, y, z) {
    if (!renderer.shadowMap.enabled) return;
    sun.target.position.set(x, y, z);
    sun.position.set(x + sunOffset.x, y + sunOffset.y, z + sunOffset.z);
    sun.target.updateMatrixWorld();
    renderer.shadowMap.needsUpdate = true;
  }

  let width = 1, height = 1, ratio = maxRatio;
  function resize() {
    width = canvas.clientWidth || window.innerWidth;
    height = canvas.clientHeight || window.innerHeight;
    renderer.setSize(width, height, false);
  }
  window.addEventListener('resize', resize);
  resize();

  // Osztott képernyő elrendezése: 1 = teljes, 2 = felső/alsó, 3–4 = negyedek (bal-alsó sarokból mérve)
  function layout(n) {
    if (n <= 1) return [{ x: 0, y: 0, w: 1, h: 1 }];
    if (n === 2) return [{ x: 0, y: 0.5, w: 1, h: 0.5 }, { x: 0, y: 0, w: 1, h: 0.5 }];
    return [{ x: 0, y: 0.5, w: 0.5, h: 0.5 }, { x: 0.5, y: 0.5, w: 0.5, h: 0.5 }, { x: 0, y: 0, w: 0.5, h: 0.5 }, { x: 0.5, y: 0, w: 0.5, h: 0.5 }];
  }

  function renderView(camera, vp) {
    const x = Math.floor(vp.x * width), y = Math.floor(vp.y * height);
    const w = Math.ceil(vp.w * width), h = Math.ceil(vp.h * height);
    renderer.setViewport(x, y, w, h);
    renderer.setScissor(x, y, w, h);
    const aspect = w / h;
    if (Math.abs(camera.aspect - aspect) > 1e-3) { camera.aspect = aspect; camera.updateProjectionMatrix(); }
    sky.position.copy(camera.position);
    renderer.render(scene, camera);
  }

  // Grafikai mód: 'normal' vagy 'light' (árnyék nélkül, kisebb felbontás, rövidebb látótáv, kevesebb díszlet)
  let quality = 'normal', baseFog = { near: 160, far: 620 }, decorGroup = null;
  function applyQuality() {
    const light = quality === 'light';
    const wantShadows = !light;
    if (wantShadows !== renderer.shadowMap.enabled) {
      renderer.shadowMap.enabled = wantShadows;
      scene.traverse(o => { if (o.material) [].concat(o.material).forEach(m => { m.needsUpdate = true; }); });
    }
    ratio = Math.min(ratio, light ? Math.min(1, maxRatio) : maxRatio);
    if (!light && wantShadows && ratio <= 0.85) { renderer.shadowMap.enabled = false; }
    renderer.setPixelRatio(ratio);
    resize();
    scene.fog.near = baseFog.near * (light ? 0.6 : 1);
    scene.fog.far = baseFog.far * (light ? 0.6 : 1);
    for (const c of clouds) c.visible = !light && !stars.visible;
    if (decorGroup) decorGroup.visible = !light;
  }
  function setQuality(q, decor) {
    quality = q === 'light' ? 'light' : 'normal';
    if (decor) decorGroup = decor;
    applyQuality();
  }

  // Automatikus felbontás: ha a gép nem bírja, csökkenti a renderelési felbontást, ha bírja, visszaemeli.
  // Könnyű módban is működik (ott a plafon alacsonyabb, és árnyék soha nincs) – a mérés szerint a rögzített
  // felbontás gyenge gépen lassabb volt, mint az alkalmazkodó.
  let low = 0, high = 0;
  function adapt(fps) {
    const cap = quality === 'light' ? Math.min(1, maxRatio) : maxRatio;
    if (fps < 40) { low++; high = 0; } else if (fps > 57) { high++; low = 0; } else { low = 0; high = 0; }
    let next = Math.min(ratio, cap);
    if (low >= 2 && ratio > 0.6) next = Math.max(0.6, ratio - 0.25);
    if (high >= 8 && ratio < cap) next = Math.min(cap, ratio + 0.25);
    if (next !== ratio) {
      ratio = next; low = 0; high = 0;
      renderer.setPixelRatio(ratio);
      resize();
      // nagyon gyenge gépen az árnyék kikapcsol (a kartok alatt marad a lágy árnyékfolt)
      const wantShadows = quality !== 'light' && ratio > 0.85;
      if (wantShadows !== renderer.shadowMap.enabled) {
        renderer.shadowMap.enabled = wantShadows;
        scene.traverse(o => { if (o.material) [].concat(o.material).forEach(m => { m.needsUpdate = true; }); });
      }
    }
    return ratio;
  }

  // Pályatéma szerinti égbolt, köd és fények (nappal vagy neon éjszaka)
  const dayEnv = { sky: ['#2f80ed', '#9fd3f5', '#d6f0ff'], fog: '#cdeafd', fogNear: 160, fogFar: 620, hemi: ['#e0f2fe', '#c9a96e', 0.65], sun: ['#fff4e0', 2.1], env: 0.45, stars: false };
  function setEnvironment(env) {
    const e = env || dayEnv;
    const [cTop, cMid, cHor] = e.sky.map(c => new THREE.Color(c));
    const col = skyGeo.attributes.color;
    for (let i = 0; i < pos.count; i++) {
      const t = Math.max(0, Math.min(1, pos.getY(i) / 500));
      const c = t < 0.25 ? cHor.clone().lerp(cMid, t / 0.25) : cMid.clone().lerp(cTop, Math.pow((t - 0.25) / 0.75, 0.7));
      col.setXYZ(i, c.r, c.g, c.b);
    }
    col.needsUpdate = true;
    scene.background = cHor.clone();
    scene.fog.color.set(e.fog);
    scene.fog.near = e.fogNear;
    scene.fog.far = e.fogFar;
    hemi.color.set(e.hemi[0]); hemi.groundColor.set(e.hemi[1]); hemi.intensity = e.hemi[2];
    sun.color.set(e.sun[0]); sun.intensity = e.sun[1];
    scene.environmentIntensity = e.env;
    stars.visible = !!e.stars;
    for (const c of clouds) c.visible = !e.stars;
    if (e.sunOffset) sunOffset.set(...e.sunOffset); // alacsony nap: hosszú árnyékok
    baseFog = { near: e.fogNear, far: e.fogFar };
    applyQuality();
  }

  return { renderer, scene, layout, renderView, adapt, updateShadows, setEnvironment, setQuality, size: () => ({ width, height }), get quality() { return ratio; } };
}

// Követő kamera: a kart mögött és fölött, simított mozgással. A célpont a kart orra és a pálya előtte
// lévő vonala között van, így a kamera befordul a következő kanyar felé. A látószög a sebességgel és
// boostnál tágul (kikapcsolható), a rázás külön kapcsolható.
export function createChaseCamera(cfg) {
  const camera = new THREE.PerspectiveCamera(cfg.CAMERA.fov, 1, 0.3, 2000);
  const camPos = new THREE.Vector3();
  const look = new THREE.Vector3(), lookNow = new THREE.Vector3();
  let first = true, shake = 0, fov = cfg.CAMERA.fov;
  const opts = { shake: true, motion: true };
  function follow(x, y, z, h, dt, { constrain, boosting, speedRatio = 0, ahead = null } = {}) {
    const C = cfg.CAMERA;
    const fx = Math.sin(h), fz = Math.cos(h);
    const tx = x - fx * C.distance, ty = y + C.height, tz = z - fz * C.distance;
    const k = first ? 1 : 1 - Math.exp(-C.follow * dt);
    camPos.x += (tx - camPos.x) * k;
    camPos.y += (ty - camPos.y) * k;
    camPos.z += (tz - camPos.z) * k;
    if (constrain) constrain(camPos);
    camera.position.copy(camPos);
    if (shake > 0.01) {
      shake *= Math.exp(-7 * dt);
      if (opts.shake) {
        camera.position.x += (Math.random() - 0.5) * shake;
        camera.position.y += (Math.random() - 0.5) * shake;
      }
    }
    look.set(x + fx * C.lookAhead, y + C.lookHeight, z + fz * C.lookAhead);
    if (ahead) {
      const b = C.trackBlend;
      look.x += (ahead.x - look.x) * b;
      look.y += (ahead.y + C.lookHeight - look.y) * b;
      look.z += (ahead.z - look.z) * b;
    }
    if (first) lookNow.copy(look); else lookNow.lerp(look, 1 - Math.exp(-8 * dt));
    first = false;
    camera.lookAt(lookNow);
    const targetFov = C.fov + (opts.motion ? (boosting ? cfg.FX.boostFov : 0) + C.speedFov * Math.min(1, speedRatio) : 0);
    fov += (targetFov - fov) * (1 - Math.exp(-5 * dt));
    if (Math.abs(camera.fov - fov) > 0.05) { camera.fov = fov; camera.updateProjectionMatrix(); }
  }
  return { camera, follow, snap: () => { first = true; }, shake: s => { shake = Math.max(shake, s); }, options: o => Object.assign(opts, o) };
}
