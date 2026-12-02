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
function wall(track, side, cfg) {
  const { samples, count } = track;
  const pos = [], col = [];
  const lat = s => side * (s.w / 2 + cfg.TRACK.shoulder);
  for (let i = 0; i < count; i++) {
    const a = samples[i], b = samples[(i + 1) % count];
    const [ax, ay, az] = pointAt(a, lat(a)), [bx, by, bz] = pointAt(b, lat(b));
    const top = cfg.TRACK.wallHeight;
    const quad = side > 0
      ? [[ax, GROUND_Y, az], [bx, GROUND_Y, bz], [ax, ay + top, az], [ax, ay + top, az], [bx, GROUND_Y, bz], [bx, by + top, bz]]
      : [[ax, GROUND_Y, az], [ax, ay + top, az], [bx, GROUND_Y, bz], [ax, ay + top, az], [bx, by + top, bz], [bx, GROUND_Y, bz]];
    const k = Math.floor(a.s / 4) % 4;
    const c = k === 1 ? COLORS.wallA : k === 3 ? COLORS.wallC : COLORS.wallB;
    for (const p of quad) { pos.push(...p); col.push(c.r, c.g, c.b); }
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
  const grassColor = (i, s) => (Math.floor(s.s / 6) % 2 ? COLORS.grassA : COLORS.grassB);
  group.add(new THREE.Mesh(ribbon(track, s => hw(s) + curb, s => hw(s) + shoulder, grassColor), vc));
  group.add(new THREE.Mesh(ribbon(track, s => -hw(s) - shoulder, s => -hw(s) - curb, grassColor), vc));
  // Falak, arany tetőléccel
  group.add(new THREE.Mesh(wall(track, 1, cfg), vc));
  group.add(new THREE.Mesh(wall(track, -1, cfg), vc));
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

  // Homokos talaj és tenger
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (const s of track.samples) {
    minX = Math.min(minX, s.x); maxX = Math.max(maxX, s.x);
    minZ = Math.min(minZ, s.z); maxZ = Math.max(maxZ, s.z);
  }
  const cxm = (minX + maxX) / 2, czm = (minZ + maxZ) / 2;
  const span = Math.max(maxX - minX, maxZ - minZ) + 160;
  const sand = new THREE.Mesh(new THREE.CircleGeometry(span * 0.75, 64), toon(COLORS.sand.getStyle()));
  sand.rotation.x = -Math.PI / 2;
  sand.position.set(cxm, GROUND_Y, czm);
  group.add(sand);
  const water = new THREE.Mesh(new THREE.PlaneGeometry(span * 6, span * 6), toon(COLORS.water.getStyle()));
  water.rotation.x = -Math.PI / 2;
  water.position.set(cxm, GROUND_Y - 0.3, czm);
  group.add(water);

  // Pálmák és sziklák a falakon kívül, fix seeddel (mindig ugyanott)
  const rand = rng(20261202);
  const palms = [];
  const rocks = [];
  for (let k = 0; k < 600 && palms.length < 140; k++) {
    const s = track.samples[Math.floor(rand() * track.count)];
    const side = rand() < 0.5 ? -1 : 1;
    const lat = side * (s.w / 2 + shoulder + 4 + rand() * 40);
    const [x, , z] = pointAt(s, lat);
    const q = queryTrack(track, x, z, -1);
    if (Math.abs(q.lateral) < q.halfWidth + shoulder + 3) continue; // ne kerüljön másik pályarészre
    (rand() < 0.8 ? palms : rocks).push({ x, z, r: rand(), s: 0.8 + rand() * 0.6 });
  }
  const trunkGeo = new THREE.CylinderGeometry(0.25, 0.4, 7, 6);
  trunkGeo.translate(0, 3.5, 0);
  const leafGeo = new THREE.ConeGeometry(3, 1.6, 7);
  leafGeo.translate(0, 7.4, 0);
  const trunks = new THREE.InstancedMesh(trunkGeo, toon(COLORS.trunk.getStyle()), palms.length);
  const leaves = new THREE.InstancedMesh(leafGeo, toon(COLORS.leaves.getStyle()), palms.length);
  const m = new THREE.Matrix4(), qn = new THREE.Quaternion(), sc = new THREE.Vector3(), p = new THREE.Vector3();
  palms.forEach((t, i) => {
    qn.setFromEuler(new THREE.Euler((t.r - 0.5) * 0.25, t.r * 6.28, (t.r - 0.5) * 0.2));
    m.compose(p.set(t.x, GROUND_Y, t.z), qn, sc.setScalar(t.s));
    trunks.setMatrixAt(i, m);
    leaves.setMatrixAt(i, m);
  });
  group.add(trunks, leaves);
  const rockGeo = new THREE.DodecahedronGeometry(1.6, 0);
  const rockMesh = new THREE.InstancedMesh(rockGeo, toon(COLORS.rock.getStyle()), rocks.length);
  rocks.forEach((t, i) => {
    qn.setFromEuler(new THREE.Euler(t.r * 3, t.r * 5, t.r * 2));
    m.compose(p.set(t.x, GROUND_Y + 0.4, t.z), qn, sc.set(t.s * 1.4, t.s, t.s * 1.2));
    rockMesh.setMatrixAt(i, m);
  });
  group.add(rockMesh);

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
