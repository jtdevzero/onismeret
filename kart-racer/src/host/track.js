// A pálya 3D-s megjelenítése a trackmath mintáiból: út, padka, fű, falak, rajtvonal, dekoráció.
import * as THREE from 'three';
import { queryTrack } from './trackmath.js';

const COLORS = {
  asphaltA: new THREE.Color('#4b5563'),
  asphaltB: new THREE.Color('#525b69'),
  line: new THREE.Color('#f8fafc'),
  curbRed: new THREE.Color('#9f1239'),
  curbWhite: new THREE.Color('#f1f5f9'),
  grassA: new THREE.Color('#2f9e5b'),
  grassB: new THREE.Color('#2a9153'),
  wallA: new THREE.Color('#1d4ed8'),
  wallB: new THREE.Color('#f8fafc'),
  wallTop: new THREE.Color('#d4a72c'),
  sand: new THREE.Color('#e9d8a6'),
  water: new THREE.Color('#1e6fa8'),
  trunk: new THREE.Color('#8b5e34'),
  leaves: new THREE.Color('#15803d'),
  rock: new THREE.Color('#94a3b8'),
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
    const c = Math.floor(a.s / 4) % 2 ? COLORS.wallA : COLORS.wallB;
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
  const vc = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const hw = s => s.w / 2;
  const curb = cfg.TRACK.curbWidth, shoulder = cfg.TRACK.shoulder;

  // Út: 4 méteres sávokban enyhén váltakozó árnyalat, hogy a sebesség látszódjon
  group.add(new THREE.Mesh(ribbon(track, s => -hw(s), s => hw(s),
    (i, s) => (Math.floor(s.s / 4) % 2 ? COLORS.asphaltA : COLORS.asphaltB)), vc));
  // Felezővonal szaggatva
  group.add(new THREE.Mesh(ribbon(track, () => -0.15, () => 0.15,
    (i, s) => (Math.floor(s.s / 3) % 3 === 0 ? COLORS.line : (Math.floor(s.s / 4) % 2 ? COLORS.asphaltA : COLORS.asphaltB)), 0.01), vc));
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
  const topMat = new THREE.MeshLambertMaterial({ color: COLORS.wallTop, side: THREE.DoubleSide });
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
  const sand = new THREE.Mesh(new THREE.CircleGeometry(span * 0.75, 64), new THREE.MeshLambertMaterial({ color: COLORS.sand }));
  sand.rotation.x = -Math.PI / 2;
  sand.position.set(cxm, GROUND_Y, czm);
  group.add(sand);
  const water = new THREE.Mesh(new THREE.PlaneGeometry(span * 6, span * 6), new THREE.MeshLambertMaterial({ color: COLORS.water }));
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
  const trunks = new THREE.InstancedMesh(trunkGeo, new THREE.MeshLambertMaterial({ color: COLORS.trunk }), palms.length);
  const leaves = new THREE.InstancedMesh(leafGeo, new THREE.MeshLambertMaterial({ color: COLORS.leaves }), palms.length);
  const m = new THREE.Matrix4(), qn = new THREE.Quaternion(), sc = new THREE.Vector3(), p = new THREE.Vector3();
  palms.forEach((t, i) => {
    qn.setFromEuler(new THREE.Euler((t.r - 0.5) * 0.25, t.r * 6.28, (t.r - 0.5) * 0.2));
    m.compose(p.set(t.x, GROUND_Y, t.z), qn, sc.setScalar(t.s));
    trunks.setMatrixAt(i, m);
    leaves.setMatrixAt(i, m);
  });
  group.add(trunks, leaves);
  const rockGeo = new THREE.DodecahedronGeometry(1.6, 0);
  const rockMesh = new THREE.InstancedMesh(rockGeo, new THREE.MeshLambertMaterial({ color: COLORS.rock, flatShading: true }), rocks.length);
  rocks.forEach((t, i) => {
    qn.setFromEuler(new THREE.Euler(t.r * 3, t.r * 5, t.r * 2));
    m.compose(p.set(t.x, GROUND_Y + 0.4, t.z), qn, sc.set(t.s * 1.4, t.s, t.s * 1.2));
    rockMesh.setMatrixAt(i, m);
  });
  group.add(rockMesh);

  return { group, center: new THREE.Vector3(cxm, 0, czm), span };
}
