// A pálya 3D-s megjelenítése a trackmath mintáiból: út, padka, fű, falak, rajtvonal, dekoráció.
import * as THREE from 'three';
import { queryTrack } from '../sim/trackmath.js';
import { toon, part } from './toon.js';

const COLORS = {
  asphaltA: new THREE.Color('#5b6474'),
  asphaltB: new THREE.Color('#646e80'),
  line: new THREE.Color('#ffffff'),
  curbRed: new THREE.Color('#e11d48'),
  curbWhite: new THREE.Color('#ffffff'),
  grassA: new THREE.Color('#4ade80'),
  grassB: new THREE.Color('#34c76a'),
  wallA: new THREE.Color('#2563eb'),
  wallB: new THREE.Color('#ffffff'),
  wallC: new THREE.Color('#e11d48'),
  wallTop: new THREE.Color('#facc15'),
  rampA: new THREE.Color('#facc15'),
  rampB: new THREE.Color('#2563eb'),
  sand: new THREE.Color('#fde68a'),
  water: new THREE.Color('#38bdf8'),
  trunk: new THREE.Color('#a16207'),
  leaves: new THREE.Color('#16a34a'),
  rock: new THREE.Color('#cbd5e1'),
};

const GROUND_Y = -0.6;

// Pályatémák: talaj, távoli háttér, szegély, dekoráció
const THEMES = {
  // Alkony-ring: meleg, alacsony napfény, sötét sziluettek, világító pályaszél (a KartLab-prototípus palettájából)
  alkony: {
    grassA: '#51877e', grassB: '#477a72', ground: '#3f6f6a', far: '#2f5560', earth: '#5a4a55', trees: 'pine', rock: '#746d86', leaves: '#295d5b', trunk: '#33303d',
    road: ['#3a4656', '#414d5e'], line: '#c6c0a9', curbs: ['#e77a64', '#f3dfad'], walls: ['#27324c', '#f3dfad', '#e77a64'], wallTop: '#ffcd69',
    ramp: ['#ffcd69', '#27324c'],
    peaks: true, peakColor: '#746d86', capColor: '#ad8ba0', flags: ['#ffcd69', '#e77a64', '#f3dfad', '#8fd3c8'],
    gate: { pillar: '#27324c', banner: '#12203d', text: '#ffdb83', arch: '#ffcd69', arch2: '#e77a64' },
    env: { sky: ['#416ca4', '#fdaf99', '#ffdda4'], fog: '#f0b8a0', fogNear: 150, fogFar: 700, hemi: ['#ffd9b8', '#46587a', 0.9], sun: ['#ffbf8a', 2.2], env: 0.5, stars: false, clouds: true,
      sunDisc: ['#fff3c9', '#ffb97f'], sunSize: 0.3, sunOffset: [-120, 48, 26] },
  },
  beach: { grassA: '#4ade80', grassB: '#34c76a', ground: '#fde68a', far: '#38bdf8', earth: '#d6b26a', trees: 'palm', rock: '#cbd5e1', leaves: '#16a34a', trunk: '#a16207' },
  mountain: { grassA: '#22c55e', grassB: '#16a34a', ground: '#7cc06a', far: '#5f9f4f', earth: '#8b7355', trees: 'pine', rock: '#94a3b8', leaves: '#166534', trunk: '#78350f', peaks: true },
  desert: { grassA: '#f4b26a', grassB: '#e9a258', ground: '#f6c27a', far: '#f0b46a', earth: '#c2410c', trees: 'cactus', rock: '#c2410c', leaves: '#15803d', trunk: '#15803d', mesas: true },
  // Neon virtuális világ (éjszaka): sötét út, világító szegélyek, rácsos talaj
  city: {
    neon: true, road: ['#1a1c2c', '#20233a'], line: '#67e8f9', curbs: ['#f472b6', '#22d3ee'], grid: '#22d3ee', gridBg: '#08061a',
    wall: '#141127', wallGlow: '#f472b6', ground: '#07051a', far: '#04030c', earth: '#110e24', decor: 'city', rock: '#312e81',
    env: { sky: ['#05010f', '#3b0764', '#ff3fa4'], fog: '#1b0b30', fogNear: 140, fogFar: 760, hemi: ['#7c3aed', '#0b1020', 0.75], sun: ['#e9d5ff', 1.1], env: 0.4, stars: true, sunDisc: ['#fde047', '#ff2fd1'] },
  },
  crystal: {
    neon: true, road: ['#141a2e', '#182038'], line: '#a78bfa', curbs: ['#22d3ee', '#e0f2fe'], grid: '#a78bfa', gridBg: '#050816',
    wall: '#0f1426', wallGlow: '#22d3ee', ground: '#050816', far: '#03050d', earth: '#0b1022', decor: 'crystal', peaks: true, rock: '#1e1b4b',
    env: { sky: ['#020617', '#1e1b4b', '#7c3aed'], fog: '#0f0b2a', fogNear: 140, fogFar: 760, hemi: ['#60a5fa', '#0b1020', 0.75], sun: ['#c7d2fe', 1.1], env: 0.4, stars: true, sunDisc: null },
  },
  synth: {
    neon: true, road: ['#1d1230', '#24173a'], line: '#fde047', curbs: ['#facc15', '#ff2fd1'], grid: '#ff2fd1', gridBg: '#12051f',
    wall: '#1a0d2b', wallGlow: '#facc15', ground: '#12051f', far: '#0a0314', earth: '#1d0b2e', decor: 'synth', mesas: true, rock: '#4c1d95',
    env: { sky: ['#0b0326', '#5b21b6', '#ff7a3d'], fog: '#3a0c46', fogNear: 140, fogFar: 760, hemi: ['#f472b6', '#160a24', 0.8], sun: ['#fed7aa', 1.2], env: 0.4, stars: true, sunDisc: ['#fde047', '#ff2fd1'] },
  },
};

// Világító rácsminta (szintwave talaj): sötét alap, a csempe szélén neonvonal
function gridTexture(bg, line) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 128;
  const g = cv.getContext('2d');
  g.fillStyle = bg;
  g.fillRect(0, 0, 128, 128);
  g.strokeStyle = line;
  g.lineWidth = 4;
  g.globalAlpha = 0.9;
  g.strokeRect(0, 0, 128, 128);
  g.globalAlpha = 0.25;
  g.lineWidth = 10;
  g.strokeRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// Kitalált hologram-reklámok a pálya mellé
const ADS = ['TURBÓ-CHIP', 'PIXEL COLA', 'NEON NEXUS', 'BYTE BURGER', 'SZÜRKE KONZORCIUM', 'GLITCH FM 88.8', 'KRÓM GARÁZS', 'ŰRKADÉT AKADÉMIA'];

function pointAt(s, lat, yOff = 0) {
  const rx = -s.tz, rz = s.tx;
  return [s.x + rx * lat, s.y + lat * s.bank + yOff, s.z + rz * lat];
}

// Egy pálya menti szalag két oldaltávolság között; quadonként egy szín (élesen váltó csíkokhoz).
function ribbon(track, latA, latB, colorOf, yOff = 0) {
  const { samples, count } = track;
  const pos = [], col = [], uv = [];
  for (let i = 0; i < count; i++) {
    const a = samples[i], b = samples[(i + 1) % count];
    const a1 = pointAt(a, latA(a), yOff), a2 = pointAt(a, latB(a), yOff);
    const b1 = pointAt(b, latA(b), yOff), b2 = pointAt(b, latB(b), yOff);
    const bs = i === count - 1 ? track.length : b.s;
    const ua1 = [latA(a) / 4, a.s / 4], ua2 = [latB(a) / 4, a.s / 4], ub1 = [latA(b) / 4, bs / 4], ub2 = [latB(b) / 4, bs / 4];
    // két háromszög, felfelé néző normálissal
    const up = latA(a) < latB(a);
    const tri = up ? [a1, a2, b1, a2, b2, b1] : [a1, b1, a2, a2, b1, b2];
    const tuv = up ? [ua1, ua2, ub1, ua2, ub2, ub1] : [ua1, ub1, ua2, ua2, ub1, ub2];
    const c = colorOf(i, a);
    tri.forEach((p, k) => { pos.push(...p); col.push(c.r, c.g, c.b); uv.push(...tuv[k]); });
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}

// Függőleges fal a pálya mentén a talajtól a fal tetejéig.
function wall(track, side, cfg, earth = COLORS.sand, wc = [COLORS.wallB, COLORS.wallA, COLORS.wallC]) {
  const { samples, count } = track;
  const pos = [], col = [];
  const lat = s => side * (s.w / 2 + cfg.TRACK.shoulder);
  for (let i = 0; i < count; i++) {
    const a = samples[i], b = samples[(i + 1) % count];
    const [ax, ay, az] = pointAt(a, lat(a)), [bx, by, bz] = pointAt(b, lat(b));
    const top = cfg.TRACK.wallHeight;
    const quad = (y0a, y1a, y0b, y1b) => (side > 0
      ? [[ax, y0a, az], [bx, y0b, bz], [ax, y1a, az], [ax, y1a, az], [bx, y0b, bz], [bx, y1b, bz]]
      : [[ax, y0a, az], [ax, y1a, az], [bx, y0b, bz], [ax, y1a, az], [bx, y1b, bz], [bx, y0b, bz]]);
    const k = Math.floor(a.s / 4) % 4;
    const c = k === 1 ? wc[1] : k === 3 ? wc[2] : wc[0];
    // felső rész: színes korlát; alsó rész (ha a pálya magasan fut): földszínű rézsű
    for (const p of quad(Math.max(GROUND_Y, ay - 0.2), ay + top, Math.max(GROUND_Y, by - 0.2), by + top)) { pos.push(...p); col.push(c.r, c.g, c.b); }
    if (ay - 0.2 > GROUND_Y || by - 0.2 > GROUND_Y) {
      for (const p of quad(GROUND_Y, Math.max(GROUND_Y, ay - 0.2), GROUND_Y, Math.max(GROUND_Y, by - 0.2))) { pos.push(...p); col.push(earth.r, earth.g, earth.b); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

function rng(seed) {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

export function buildTrackMeshes(track, cfg) {
  const group = new THREE.Group();
  const T = THEMES[track.theme] || THEMES.beach;
  const grassA = new THREE.Color(T.grassA), grassB = new THREE.Color(T.grassB), earth = new THREE.Color(T.earth);
  // Finom szemcsés textúra az útra és a fűre (a csúcsszínekkel szorozva), hogy ne legyen lapos
  const grain = (base, spread, seed) => {
    const cv = document.createElement('canvas');
    cv.width = cv.height = 128;
    const g = cv.getContext('2d');
    const r = rng(seed);
    const img = g.createImageData(128, 128);
    for (let i = 0; i < img.data.length; i += 4) { const v = base + (r() - 0.5) * spread; img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255; }
    g.putImageData(img, 0, 0);
    const t = new THREE.CanvasTexture(cv);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  };
  const vc = toon(0xffffff, { vertexColors: true, side: THREE.DoubleSide, rough: 0.85 });
  const roadMat = new THREE.MeshStandardMaterial({ vertexColors: true, map: grain(232, 46, 7), roughness: 0.82, side: THREE.DoubleSide });
  const grassMat = new THREE.MeshStandardMaterial({ vertexColors: true, map: grain(225, 60, 11), roughness: 0.95, side: THREE.DoubleSide });
  const shadowed = m => { m.receiveShadow = true; return m; };
  const NEON = !!T.neon;
  const aA = T.road ? new THREE.Color(T.road[0]) : COLORS.asphaltA, aB = T.road ? new THREE.Color(T.road[1]) : COLORS.asphaltB;
  const lineC = T.line ? new THREE.Color(T.line) : COLORS.line;
  const curbA = T.curbs ? new THREE.Color(T.curbs[0]) : COLORS.curbRed, curbB = T.curbs ? new THREE.Color(T.curbs[1]) : COLORS.curbWhite;
  const rampA = T.ramp ? new THREE.Color(T.ramp[0]) : COLORS.rampA, rampB = T.ramp ? new THREE.Color(T.ramp[1]) : COLORS.rampB;
  const wallColors = T.walls ? T.walls.map(c => new THREE.Color(c)) : undefined;
  const decor = new THREE.Group(); // könnyű grafikai módban elrejthető díszlet
  group.add(decor);
  const glowVC = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const gridMat = NEON ? new THREE.MeshBasicMaterial({ map: gridTexture(T.gridBg, T.grid), side: THREE.DoubleSide }) : null;
  const hw = s => s.w / 2;
  const curb = cfg.TRACK.curbWidth, shoulder = cfg.TRACK.shoulder;

  // Út: 4 méteres sávokban enyhén váltakozó árnyalat, hogy a sebesség látszódjon
  group.add(shadowed(new THREE.Mesh(ribbon(track, s => -hw(s), s => hw(s),
    (i, s) => (s.ramp ? (Math.floor(s.s / 2) % 2 ? rampA : rampB) : (Math.floor(s.s / 4) % 2 ? aA : aB))), roadMat)));
  // Felezővonal szaggatva
  group.add(new THREE.Mesh(ribbon(track, () => -0.15, () => 0.15,
    (i, s) => (s.ramp ? (Math.floor(s.s / 2) % 2 ? rampA : rampB) : Math.floor(s.s / 3) % 3 === 0 ? lineC : (Math.floor(s.s / 4) % 2 ? aA : aB)), 0.01), NEON ? glowVC : roadMat));
  // Padka mindkét oldalon, piros-fehér csíkokkal
  const curbColor = (i, s) => (Math.floor(s.s / 2) % 2 ? curbA : curbB);
  group.add(shadowed(new THREE.Mesh(ribbon(track, s => hw(s), s => hw(s) + curb, curbColor, 0.02), NEON ? glowVC : vc)));
  group.add(shadowed(new THREE.Mesh(ribbon(track, s => -hw(s) - curb, s => -hw(s), curbColor, 0.02), NEON ? glowVC : vc)));
  // Füves sáv a padkától a falig
  const grassColor = (i, s) => (Math.floor(s.s / 6) % 2 ? grassA : grassB);
  group.add(shadowed(new THREE.Mesh(ribbon(track, s => hw(s) + curb, s => hw(s) + shoulder, grassColor), NEON ? gridMat : grassMat)));
  group.add(shadowed(new THREE.Mesh(ribbon(track, s => -hw(s) - shoulder, s => -hw(s) - curb, grassColor), NEON ? gridMat : grassMat)));
  // Falak, arany tetőléccel
  const wallMat = NEON ? new THREE.MeshStandardMaterial({ color: T.wall, metalness: 0.6, roughness: 0.35, side: THREE.DoubleSide }) : vc;
  group.add(new THREE.Mesh(wall(track, 1, cfg, earth, wallColors), wallMat));
  group.add(new THREE.Mesh(wall(track, -1, cfg, earth, wallColors), wallMat));
  const topMat = NEON ? new THREE.MeshBasicMaterial({ color: T.wallGlow, side: THREE.DoubleSide }) : T.wallTop ? new THREE.MeshBasicMaterial({ color: T.wallTop, side: THREE.DoubleSide }) : toon(COLORS.wallTop.getStyle(), { side: THREE.DoubleSide });
  const top = cfg.TRACK.wallHeight;
  group.add(new THREE.Mesh(ribbon(track, s => hw(s) + shoulder - 0.15, s => hw(s) + shoulder + 0.15, () => COLORS.wallTop, top), topMat));
  group.add(new THREE.Mesh(ribbon(track, s => -hw(s) - shoulder - 0.15, s => -hw(s) - shoulder + 0.15, () => COLORS.wallTop, top), topMat));

  // Rajtvonal: sakktábla-minta az út teljes szélességében
  const s0 = track.samples[0];
  const cv = document.createElement('canvas');
  cv.width = 128; cv.height = 16;
  const cx = cv.getContext('2d');
  for (let x = 0; x < 16; x++) for (let y = 0; y < 2; y++) {
    cx.fillStyle = (x + y) % 2 ? '#0f172a' : '#f8fafc';
    cx.fillRect(x * 8, y * 8, 8, 8);
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  const line = new THREE.Mesh(new THREE.PlaneGeometry(s0.w, 2), new THREE.MeshBasicMaterial({ map: tex }));
  line.rotation.x = -Math.PI / 2;
  line.rotation.z = Math.atan2(s0.tx, s0.tz) + Math.PI / 2;
  line.position.set(s0.x, s0.y + 0.03, s0.z);
  group.add(line);

  // Talaj és távoli háttér (tenger, völgy vagy sivatag)
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (const s of track.samples) {
    minX = Math.min(minX, s.x); maxX = Math.max(maxX, s.x);
    minZ = Math.min(minZ, s.z); maxZ = Math.max(maxZ, s.z);
  }
  const cxm = (minX + maxX) / 2, czm = (minZ + maxZ) / 2;
  const span = Math.max(maxX - minX, maxZ - minZ) + 160;
  let groundMat = toon(T.ground, { rough: 0.95 });
  if (NEON) {
    const gt = gridTexture(T.gridBg, T.grid);
    gt.repeat.set(span * 1.5 / 8, span * 1.5 / 8);
    groundMat = new THREE.MeshBasicMaterial({ map: gt });
  }
  const ground = shadowed(new THREE.Mesh(new THREE.CircleGeometry(span * 0.75, 64), groundMat));
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(cxm, GROUND_Y, czm);
  group.add(ground);
  const far = new THREE.Mesh(new THREE.PlaneGeometry(span * 6, span * 6), toon(T.far));
  far.rotation.x = -Math.PI / 2;
  far.position.set(cxm, GROUND_Y - 0.3, czm);
  group.add(far);

  const m = new THREE.Matrix4(), qn = new THREE.Quaternion(), sc = new THREE.Vector3(), p = new THREE.Vector3();
  // Hegycsúcsok vagy asztalhegyek a láthatáron
  if (T.peaks || T.mesas) {
    const n = 22;
    const geo = T.peaks ? new THREE.ConeGeometry(1, 1, 7) : new THREE.CylinderGeometry(0.8, 1, 1, 7);
    const body = new THREE.InstancedMesh(geo, NEON ? new THREE.MeshStandardMaterial({ color: T.peaks ? '#111433' : '#2a0b3d', roughness: 0.6, metalness: 0.3 }) : toon(T.peakColor || (T.peaks ? '#64748b' : '#c2410c')), n);
    const cap = T.peaks ? new THREE.InstancedMesh(new THREE.ConeGeometry(1, 1, 7), NEON ? new THREE.MeshBasicMaterial({ color: T.grid }) : toon(T.capColor || '#f8fafc'), n) : null;
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2 + Math.sin(k * 3.7) * 0.12;
      const r = span * (0.9 + (k % 3) * 0.15);
      const h = T.peaks ? 90 + (k * 37) % 70 : 30 + (k * 23) % 30, w = T.peaks ? 70 + (k * 13) % 40 : 40 + (k * 17) % 30;
      qn.setFromEuler(new THREE.Euler(0, k, 0));
      m.compose(p.set(cxm + Math.cos(a) * r, GROUND_Y + h / 2, czm + Math.sin(a) * r), qn, sc.set(w, h, w));
      body.setMatrixAt(k, m);
      if (cap) { m.compose(p.set(cxm + Math.cos(a) * r, GROUND_Y + h * 0.83, czm + Math.sin(a) * r), qn, sc.set(w * 0.34, h * 0.34, w * 0.34)); cap.setMatrixAt(k, m); }
    }
    group.add(body);
    if (cap) group.add(cap);
    body.matrixAutoUpdate = false;
  }

  // Fák és sziklák a falakon kívül, fix seeddel (mindig ugyanott)
  const rand = rng(20261202 + track.count);
  const trees = [], rocks = [];
  for (let k = 0; k < 700 && trees.length < 150; k++) {
    const s = track.samples[Math.floor(rand() * track.count)];
    const side = rand() < 0.5 ? -1 : 1;
    const lat = side * (s.w / 2 + shoulder + 4 + rand() * 40);
    const [x, , z] = pointAt(s, lat);
    const q = queryTrack(track, x, z, -1);
    if (Math.abs(q.lateral) < q.halfWidth + shoulder + 3) continue; // ne kerüljön másik pályarészre
    (rand() < 0.78 ? trees : rocks).push({ x, z, r: rand(), s: 0.8 + rand() * 0.6 });
  }
  const instanced = (geo, color, list, place, material = null) => {
    const im = new THREE.InstancedMesh(geo, material || toon(color, { rough: 0.8 }), list.length);
    im.castShadow = true;
    list.forEach((t, i) => { place(t); im.setMatrixAt(i, m); });
    decor.add(im);
  };
  const upright = t => { qn.setFromEuler(new THREE.Euler((t.r - 0.5) * 0.2, t.r * 6.28, (t.r - 0.5) * 0.15)); m.compose(p.set(t.x, GROUND_Y, t.z), qn, sc.setScalar(t.s)); };
  if (NEON) { /* a neon témák saját dekorációt kapnak lent */ } else if (T.trees === 'palm') {
    instanced(new THREE.CylinderGeometry(0.25, 0.4, 7, 6).translate(0, 3.5, 0), T.trunk, trees, upright);
    instanced(new THREE.ConeGeometry(3, 1.6, 7).translate(0, 7.4, 0), T.leaves, trees, upright);
  } else if (T.trees === 'pine') {
    instanced(new THREE.CylinderGeometry(0.3, 0.4, 2.4, 6).translate(0, 1.2, 0), T.trunk, trees, upright);
    instanced(new THREE.ConeGeometry(2.6, 4.2, 7).translate(0, 4, 0), T.leaves, trees, upright);
    instanced(new THREE.ConeGeometry(1.9, 3.4, 7).translate(0, 6.4, 0), T.leaves, trees, upright);
  } else if (T.trees === 'cactus') {
    instanced(new THREE.CapsuleGeometry(0.55, 4.2, 4, 8).translate(0, 2.6, 0), T.leaves, trees, upright);
    instanced(new THREE.CapsuleGeometry(0.35, 1.6, 4, 8).rotateZ(Math.PI / 2).translate(1.0, 2.4, 0), T.leaves, trees, upright);
    instanced(new THREE.CapsuleGeometry(0.33, 1.4, 4, 8).translate(1.75, 3.1, 0), T.leaves, trees, upright);
  }
  if (T.decor === 'city') {
    // Felhőkarcolók világító ablakokkal, kicsit távolabb a pályától
    const winCv = document.createElement('canvas');
    winCv.width = 64; winCv.height = 128;
    const wg = winCv.getContext('2d');
    wg.fillStyle = '#0b0a1a'; wg.fillRect(0, 0, 64, 128);
    const wr = rng(5);
    for (let y = 4; y < 128; y += 8) for (let x = 4; x < 64; x += 8) {
      if (wr() < 0.55) { wg.fillStyle = ['#67e8f9', '#f0abfc', '#fde047', '#e0e7ff'][Math.floor(wr() * 4)]; wg.fillRect(x, y, 4, 4); }
    }
    const winTex = new THREE.CanvasTexture(winCv);
    winTex.colorSpace = THREE.SRGBColorSpace;
    winTex.wrapS = winTex.wrapT = THREE.RepeatWrapping;
    winTex.repeat.set(2, 3);
    const towerMat = new THREE.MeshStandardMaterial({ color: '#141228', roughness: 0.4, metalness: 0.5, emissive: '#ffffff', emissiveMap: winTex, emissiveIntensity: 1.1 });
    const towers = [];
    const tr = rng(77);
    for (let k = 0; k < 900 && towers.length < 70; k++) {
      const smp = track.samples[Math.floor(tr() * track.count)];
      const side = tr() < 0.5 ? -1 : 1;
      const [x, , z] = pointAt(smp, side * (smp.w / 2 + shoulder + 18 + tr() * 70));
      const q = queryTrack(track, x, z, -1);
      if (Math.abs(q.lateral) < q.halfWidth + shoulder + 14) continue;
      towers.push({ x, z, w: 8 + tr() * 10, h: 20 + tr() * 70, r: tr() });
    }
    const towerMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), towerMat, towers.length);
    towers.forEach((t, i) => { qn.setFromEuler(new THREE.Euler(0, t.r * 3, 0)); m.compose(p.set(t.x, GROUND_Y, t.z), qn, sc.set(t.w, t.h, t.w)); towerMesh.setMatrixAt(i, m); });
    group.add(towerMesh);
    // Tetőfények
    const roofMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.6, 1), new THREE.MeshBasicMaterial({ color: '#f472b6' }), towers.length);
    towers.forEach((t, i) => { qn.setFromEuler(new THREE.Euler(0, t.r * 3, 0)); m.compose(p.set(t.x, GROUND_Y + t.h, t.z), qn, sc.set(t.w * 1.02, 1, t.w * 1.02)); roofMesh.setMatrixAt(i, m); });
    group.add(roofMesh);
  }
  if (T.decor === 'crystal') {
    const cA = [], cB = [];
    trees.forEach((t, i) => (i % 2 ? cA : cB).push(t));
    const crystalGeo = new THREE.OctahedronGeometry(1, 0).scale(1, 2.6, 1).translate(0, 2.4, 0);
    instanced(crystalGeo, '#000', cA, upright, new THREE.MeshBasicMaterial({ color: '#22d3ee', transparent: true, opacity: 0.85 }));
    instanced(crystalGeo, '#000', cB, upright, new THREE.MeshBasicMaterial({ color: '#a78bfa', transparent: true, opacity: 0.85 }));
  }
  if (T.decor === 'synth') {
    const cacMat = new THREE.MeshBasicMaterial({ color: '#4ade80' });
    instanced(new THREE.CapsuleGeometry(0.4, 4.2, 4, 8).translate(0, 2.6, 0), '#000', trees, upright, cacMat);
    instanced(new THREE.CapsuleGeometry(0.28, 1.6, 4, 8).rotateZ(Math.PI / 2).translate(1.0, 2.4, 0), '#000', trees, upright, cacMat);
    instanced(new THREE.CapsuleGeometry(0.26, 1.4, 4, 8).translate(1.75, 3.1, 0), '#000', trees, upright, new THREE.MeshBasicMaterial({ color: '#ff2fd1' }));
  }
  instanced(new THREE.DodecahedronGeometry(1.6, 0), T.rock, rocks, t => {
    qn.setFromEuler(new THREE.Euler(t.r * 3, t.r * 5, t.r * 2));
    m.compose(p.set(t.x, GROUND_Y + 0.4, t.z), qn, sc.set(t.s * 1.4, t.s, t.s * 1.2));
  });

  if (NEON) {
    // Neonkapuk a pálya fölött, váltakozó színekkel (sebességérzet)
    const archGeo = new THREE.TorusGeometry(1, 0.035, 8, 48, Math.PI);
    const archMats = [new THREE.MeshBasicMaterial({ color: T.curbs[0] }), new THREE.MeshBasicMaterial({ color: T.curbs[1] })];
    for (let k = 40, n = 0; k < track.count - 20; k += 70, n++) {
      const smp = track.samples[k];
      const r = smp.w / 2 + curb + 1.5;
      const a = new THREE.Mesh(archGeo, archMats[n % 2]);
      a.scale.set(r, r * 0.6, r);
      a.position.set(smp.x, smp.y, smp.z);
      a.rotation.y = Math.atan2(smp.tx, smp.tz) + Math.PI / 2;
      group.add(a);
    }
    // Hologram-reklámtáblák a falakon kívül
    const adMats = ADS.map((text, i) => {
      const cv = document.createElement('canvas');
      cv.width = 512; cv.height = 192;
      const g = cv.getContext('2d');
      const col = [T.curbs[0], T.curbs[1], T.line, T.wallGlow][i % 4];
      g.fillStyle = 'rgba(8,6,26,0.55)'; g.fillRect(0, 0, 512, 192);
      g.strokeStyle = col; g.lineWidth = 10; g.strokeRect(8, 8, 496, 176);
      g.fillStyle = col; g.font = 'bold 64px Inter, Helvetica, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(text, 256, 100, 470);
      const t = new THREE.CanvasTexture(cv);
      t.colorSpace = THREE.SRGBColorSpace;
      return new THREE.MeshBasicMaterial({ map: t, transparent: true, side: THREE.DoubleSide, depthWrite: false });
    });
    const boardGeo = new THREE.PlaneGeometry(12, 4.5);
    for (let k = 90, n = 0; k < track.count; k += 150, n++) {
      const smp = track.samples[k];
      const side = n % 2 ? 1 : -1;
      const [x, y, z] = pointAt(smp, side * (smp.w / 2 + shoulder + 6));
      const b = new THREE.Mesh(boardGeo, adMats[n % adMats.length]);
      b.position.set(x, y + 6, z);
      b.rotation.y = Math.atan2(smp.tx, smp.tz) + (side > 0 ? -Math.PI / 2 : Math.PI / 2) + side * 0.5;
      group.add(b);
    }
  }
  // Nap a láthatáron (a neon témákban retró csíkokkal)
  {
    if (T.env && T.env.sunDisc) {
      const cv = document.createElement('canvas');
      cv.width = cv.height = 256;
      const g = cv.getContext('2d');
      const grd = g.createLinearGradient(0, 0, 0, 256);
      grd.addColorStop(0, T.env.sunDisc[0]);
      grd.addColorStop(1, T.env.sunDisc[1]);
      g.fillStyle = grd;
      g.beginPath(); g.arc(128, 128, 126, 0, Math.PI * 2); g.fill();
      g.globalCompositeOperation = 'destination-out';
      if (NEON) for (let k = 0; k < 7; k++) { const y = 140 + k * 17; g.fillRect(0, y, 256, 3 + k * 1.6); }
      const t = new THREE.CanvasTexture(cv);
      t.colorSpace = THREE.SRGBColorSpace;
      const sun = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: t, transparent: true, fog: false, depthWrite: false, toneMapped: false }));
      const dist = span * 2.2, size = span * (T.env.sunSize || 0.9);
      sun.scale.set(size, size, 1);
      sun.position.set(cxm - dist, size * 0.22, czm + dist * 0.25);
      sun.lookAt(cxm, size * 0.22, czm);
      sun.renderOrder = -0.5;
      group.add(sun);
    }
  }

  // Boostmezők: görgetett, világító nyilak
  const padCv = document.createElement('canvas');
  padCv.width = 64; padCv.height = 128;
  const pc = padCv.getContext('2d');
  pc.fillStyle = '#f97316'; pc.fillRect(0, 0, 64, 128);
  pc.fillStyle = '#fde047';
  for (const y0 of [8, 72]) { pc.beginPath(); pc.moveTo(8, y0 + 40); pc.lineTo(32, y0); pc.lineTo(56, y0 + 40); pc.lineTo(44, y0 + 48); pc.lineTo(32, y0 + 26); pc.lineTo(20, y0 + 48); pc.closePath(); pc.fill(); }
  const padTex = new THREE.CanvasTexture(padCv);
  padTex.colorSpace = THREE.SRGBColorSpace;
  padTex.wrapS = padTex.wrapT = THREE.RepeatWrapping;
  padTex.repeat.set(1, 2);
  const padMat = new THREE.MeshBasicMaterial({ map: padTex });
  for (const pad of track.boostPads || []) {
    const i = Math.round(pad.along / track.step) % track.count;
    const s = track.samples[i];
    const m = new THREE.Mesh(new THREE.PlaneGeometry(cfg.BOOST.padHalfWidth * 2, cfg.BOOST.padLength), padMat);
    m.rotation.order = 'YXZ';
    m.rotation.y = Math.atan2(s.tx, s.tz) + Math.PI; // a nyilak menetirányba mutassanak
    m.rotation.x = -Math.PI / 2;
    m.position.set(s.x, s.y + 0.04, s.z);
    group.add(m);
  }

  // Rajtkapu: két oszlop és egy felirat a rajtvonal fölött
  const gate = new THREE.Group();
  const gw = s0.w + 2 * curb + 2;
  const G = T.gate || { pillar: '#e11d48', banner: '#1d4ed8', text: '#facc15' };
  for (const side of [-1, 1]) gate.add(part(new THREE.CylinderGeometry(0.45, 0.55, 7, 12), G.pillar, { pos: [side * gw / 2, 3.5, 0] }));
  if (G.arch) {
    // Alkony-kapu: kettős világító ív a célegyenes fölött – messziről látszó tájékozódási pont
    for (const [r, tube, col] of [[gw / 2 + 2.2, 0.38, G.arch], [gw / 2 + 4.2, 0.22, G.arch2 || G.arch]]) {
      const arch = new THREE.Mesh(new THREE.TorusGeometry(r, tube, 10, 48, Math.PI), new THREE.MeshBasicMaterial({ color: col, fog: false }));
      arch.position.y = 1.2;
      gate.add(arch);
    }
  }
  const bannerCv = document.createElement('canvas');
  bannerCv.width = 512; bannerCv.height = 96;
  const bc = bannerCv.getContext('2d');
  bc.fillStyle = G.banner; bc.fillRect(0, 0, 512, 96);
  for (let x = 0; x < 512; x += 32) { bc.fillStyle = (x / 32) % 2 ? '#0f172a' : '#ffffff'; bc.fillRect(x, 0, 32, 12); bc.fillStyle = (x / 32) % 2 ? '#ffffff' : '#0f172a'; bc.fillRect(x, 84, 32, 12); }
  bc.fillStyle = G.text; bc.font = 'italic 800 54px system-ui, Helvetica, sans-serif'; bc.textAlign = 'center'; bc.textBaseline = 'middle';
  bc.fillText((track.name || 'Kart Racer').toUpperCase(), 256, 50);
  const bannerTex = new THREE.CanvasTexture(bannerCv);
  bannerTex.colorSpace = THREE.SRGBColorSpace;
  const banner = new THREE.Mesh(new THREE.BoxGeometry(gw + 1, 2, 0.5), [
    toon(G.banner), toon(G.banner), toon(G.banner), toon(G.banner),
    new THREE.MeshBasicMaterial({ map: bannerTex }), new THREE.MeshBasicMaterial({ map: bannerTex }),
  ]);
  banner.position.y = 7.4;
  gate.add(banner);
  gate.position.set(s0.x, s0.y, s0.z);
  gate.rotation.y = Math.atan2(s0.tx, s0.tz);
  group.add(gate);

  // Zászlók a falakon: példányosítva (két rajzolási hívás az egész pályára)
  const flagColors = (T.flags || ['#e11d48', '#facc15', '#2563eb', '#16a34a', '#f97316']).map(c => new THREE.Color(c));
  const flagSpots = [];
  for (let k = 0; k < track.count; k += 22) for (const side of [-1, 1]) flagSpots.push({ s: track.samples[k], side, n: k / 22 + (side > 0 ? 2 : 0) });
  const poles = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.05, 0.05, 3, 5), toon('#f8fafc'), flagSpots.length);
  const flags = new THREE.InstancedMesh(new THREE.ConeGeometry(0.5, 1.4, 3).rotateZ(Math.PI / 2).translate(0.6, 1.0, 0), new THREE.MeshStandardMaterial({ roughness: 0.8 }), flagSpots.length);
  flagSpots.forEach((f, i) => {
    const [x, y, z] = pointAt(f.s, f.side * (f.s.w / 2 + shoulder + 0.4));
    qn.setFromEuler(new THREE.Euler(0, Math.atan2(f.s.tx, f.s.tz), 0));
    m.compose(p.set(x, y + cfg.TRACK.wallHeight + 1.5, z), qn, sc.setScalar(1));
    poles.setMatrixAt(i, m);
    flags.setMatrixAt(i, m);
    flags.setColorAt(i, flagColors[(f.n | 0) % flagColors.length]);
  });
  decor.add(poles, flags);

  const tick = dt => { padTex.offset.y -= dt * 1.6; };
  return { group, decor, center: new THREE.Vector3(cxm, 0, czm), span, tick, env: T.env || null };
}
