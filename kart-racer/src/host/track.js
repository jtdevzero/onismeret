// A pálya 3D-s megjelenítése a trackmath mintáiból: út, padka, fű, falak, rajtvonal, dekoráció.
import * as THREE from 'three';
import { queryTrack } from './trackmath.js';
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
  beach: { grassA: '#4ade80', grassB: '#34c76a', ground: '#fde68a', far: '#38bdf8', earth: '#d6b26a', trees: 'palm', rock: '#cbd5e1', leaves: '#16a34a', trunk: '#a16207' },
  mountain: { grassA: '#22c55e', grassB: '#16a34a', ground: '#7cc06a', far: '#5f9f4f', earth: '#8b7355', trees: 'pine', rock: '#94a3b8', leaves: '#166534', trunk: '#78350f', peaks: true },
  desert: { grassA: '#f4b26a', grassB: '#e9a258', ground: '#f6c27a', far: '#f0b46a', earth: '#c2410c', trees: 'cactus', rock: '#c2410c', leaves: '#15803d', trunk: '#15803d', mesas: true },
};

function pointAt(s, lat, yOff = 0) {
  const rx = -s.tz, rz = s.tx;
  return [s.x + rx * lat, s.y + lat * s.bank + yOff, s.z + rz * lat];
}

// Egy pálya menti szalag két oldaltávolság között; quadonként egy szín (élesen váltó csíkokhoz).
function ribbon(track, latA, latB, colorOf, yOff = 0) {
  const { samples, count } = track;
  const pos = [], col = [];
  for (let i = 0; i < count; i++) {
    const a = samples[i], b = samples[(i + 1) % count];
    const a1 = pointAt(a, latA(a), yOff), a2 = pointAt(a, latB(a), yOff);
    const b1 = pointAt(b, latA(b), yOff), b2 = pointAt(b, latB(b), yOff);
    // két háromszög, felfelé néző normálissal (a1, b1, a2) és (a2, b1, b2)
    const tri = latA(a) < latB(a) ? [a1, a2, b1, a2, b2, b1] : [a1, b1, a2, a2, b1, b2];
    const c = colorOf(i, a);
    for (const p of tri) { pos.push(...p); col.push(c.r, c.g, c.b); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

// Függőleges fal a pálya mentén a talajtól a fal tetejéig.
function wall(track, side, cfg, earth = COLORS.sand) {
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
    const c = k === 1 ? COLORS.wallA : k === 3 ? COLORS.wallC : COLORS.wallB;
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
  const vc = toon(0xffffff, { vertexColors: true, side: THREE.DoubleSide });
  const hw = s => s.w / 2;
  const curb = cfg.TRACK.curbWidth, shoulder = cfg.TRACK.shoulder;

  // Út: 4 méteres sávokban enyhén váltakozó árnyalat, hogy a sebesség látszódjon
  group.add(new THREE.Mesh(ribbon(track, s => -hw(s), s => hw(s),
    (i, s) => (s.ramp ? (Math.floor(s.s / 2) % 2 ? COLORS.rampA : COLORS.rampB) : (Math.floor(s.s / 4) % 2 ? COLORS.asphaltA : COLORS.asphaltB))), vc));
  // Felezővonal szaggatva
  group.add(new THREE.Mesh(ribbon(track, () => -0.15, () => 0.15,
    (i, s) => (s.ramp ? (Math.floor(s.s / 2) % 2 ? COLORS.rampA : COLORS.rampB) : Math.floor(s.s / 3) % 3 === 0 ? COLORS.line : (Math.floor(s.s / 4) % 2 ? COLORS.asphaltA : COLORS.asphaltB)), 0.01), vc));
  // Padka mindkét oldalon, piros-fehér csíkokkal
  const curbColor = (i, s) => (Math.floor(s.s / 2) % 2 ? COLORS.curbRed : COLORS.curbWhite);
  group.add(new THREE.Mesh(ribbon(track, s => hw(s), s => hw(s) + curb, curbColor, 0.02), vc));
  group.add(new THREE.Mesh(ribbon(track, s => -hw(s) - curb, s => -hw(s), curbColor, 0.02), vc));
  // Füves sáv a padkától a falig
  const grassColor = (i, s) => (Math.floor(s.s / 6) % 2 ? grassA : grassB);
  group.add(new THREE.Mesh(ribbon(track, s => hw(s) + curb, s => hw(s) + shoulder, grassColor), vc));
  group.add(new THREE.Mesh(ribbon(track, s => -hw(s) - shoulder, s => -hw(s) - curb, grassColor), vc));
  // Falak, arany tetőléccel
  group.add(new THREE.Mesh(wall(track, 1, cfg, earth), vc));
  group.add(new THREE.Mesh(wall(track, -1, cfg, earth), vc));
  const topMat = toon(COLORS.wallTop.getStyle(), { side: THREE.DoubleSide });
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
  const ground = new THREE.Mesh(new THREE.CircleGeometry(span * 0.75, 64), toon(T.ground));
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
    const body = new THREE.InstancedMesh(geo, toon(T.peaks ? '#64748b' : '#c2410c'), n);
    const cap = T.peaks ? new THREE.InstancedMesh(new THREE.ConeGeometry(1, 1, 7), toon('#f8fafc'), n) : null;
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
  const instanced = (geo, color, list, place) => {
    const im = new THREE.InstancedMesh(geo, toon(color), list.length);
    list.forEach((t, i) => { place(t); im.setMatrixAt(i, m); });
    group.add(im);
  };
  const upright = t => { qn.setFromEuler(new THREE.Euler((t.r - 0.5) * 0.2, t.r * 6.28, (t.r - 0.5) * 0.15)); m.compose(p.set(t.x, GROUND_Y, t.z), qn, sc.setScalar(t.s)); };
  if (T.trees === 'palm') {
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
  instanced(new THREE.DodecahedronGeometry(1.6, 0), T.rock, rocks, t => {
    qn.setFromEuler(new THREE.Euler(t.r * 3, t.r * 5, t.r * 2));
    m.compose(p.set(t.x, GROUND_Y + 0.4, t.z), qn, sc.set(t.s * 1.4, t.s, t.s * 1.2));
  });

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
  for (const side of [-1, 1]) gate.add(part(new THREE.CylinderGeometry(0.45, 0.55, 7, 12), '#e11d48', { pos: [side * gw / 2, 3.5, 0] }));
  const bannerCv = document.createElement('canvas');
  bannerCv.width = 512; bannerCv.height = 96;
  const bc = bannerCv.getContext('2d');
  bc.fillStyle = '#1d4ed8'; bc.fillRect(0, 0, 512, 96);
  for (let x = 0; x < 512; x += 32) { bc.fillStyle = (x / 32) % 2 ? '#0f172a' : '#ffffff'; bc.fillRect(x, 0, 32, 12); bc.fillStyle = (x / 32) % 2 ? '#ffffff' : '#0f172a'; bc.fillRect(x, 84, 32, 12); }
  bc.fillStyle = '#facc15'; bc.font = 'bold 54px Inter, Helvetica, sans-serif'; bc.textAlign = 'center'; bc.textBaseline = 'middle';
  bc.fillText((track.name || 'Kart Racer').toUpperCase(), 256, 50);
  const bannerTex = new THREE.CanvasTexture(bannerCv);
  bannerTex.colorSpace = THREE.SRGBColorSpace;
  const banner = new THREE.Mesh(new THREE.BoxGeometry(gw + 1, 2, 0.5), [
    toon('#1d4ed8'), toon('#1d4ed8'), toon('#1d4ed8'), toon('#1d4ed8'),
    new THREE.MeshBasicMaterial({ map: bannerTex }), new THREE.MeshBasicMaterial({ map: bannerTex }),
  ]);
  banner.position.y = 7.4;
  gate.add(banner);
  gate.position.set(s0.x, s0.y, s0.z);
  gate.rotation.y = Math.atan2(s0.tx, s0.tz);
  group.add(gate);

  // Lufik és zászlók a falakon (színes hangulat)
  const flagColors = ['#e11d48', '#facc15', '#2563eb', '#16a34a', '#f97316'];
  const flagGeo = new THREE.ConeGeometry(0.5, 1.4, 3);
  const poleGeo = new THREE.CylinderGeometry(0.05, 0.05, 3, 5);
  for (let k = 0; k < track.count; k += 22) {
    const s = track.samples[k];
    for (const side of [-1, 1]) {
      const [x, y, z] = pointAt(s, side * (s.w / 2 + shoulder + 0.4));
      const pole = new THREE.Mesh(poleGeo, toon('#f8fafc'));
      pole.position.set(x, y + cfg.TRACK.wallHeight + 1.5, z);
      const flag = new THREE.Mesh(flagGeo, toon(flagColors[(k / 22 + (side > 0 ? 2 : 0)) % flagColors.length | 0]));
      flag.rotation.z = Math.PI / 2;
      flag.position.set(0.6, 1.0, 0);
      pole.add(flag);
      pole.rotation.y = Math.atan2(s.tx, s.tz);
      group.add(pole);
    }
  }

  const tick = dt => { padTex.offset.y -= dt * 1.6; };
  return { group, center: new THREE.Vector3(cxm, 0, czm), span, tick };
}
