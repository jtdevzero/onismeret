// Kart és sofőr modellek, modern stilizált megjelenéssel (sima formák, lakk, króm, kifejező arcok).
// Minden geometria kódból készül; a mozdulatlan részek anyagonként egy-egy hálóba vannak összevonva.
// A modell előre a +z irányba néz.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { part, MAT } from './toon.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const SPH = (r, w = 32, h = 24) => new THREE.SphereGeometry(r, w, h);
const HALF = (r, frac = 0.5) => new THREE.SphereGeometry(r, 32, 16, 0, Math.PI * 2, 0, Math.PI * frac);
const CYL = (rt, rb, h, n = 24) => new THREE.CylinderGeometry(rt, rb, h, n);
const CAP = (r, l, n = 16) => new THREE.CapsuleGeometry(r, l, 8, n);
const CONE = (r, h, n = 20) => new THREE.ConeGeometry(r, h, n);
const TORUS = (r, t, arc = Math.PI * 2) => new THREE.TorusGeometry(r, t, 12, 32, arc);
const TUBE = (pts, r, seg = 24) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), seg, r, 12, false);

// Egy rész két pont közé feszítve (karok, csövek)
function between(geo, mat, a, b) {
  const m = new THREE.Mesh(geo, mat);
  const d = b.clone().sub(a);
  m.position.copy(a).addScaledVector(d, 0.5);
  m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize());
  return m;
}

// Teljesítmény: a csoport mozdulatlan részeit anyagonként egy geometriába vonja össze
function bakeGroup(group, exclude = []) {
  group.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(group.matrixWorld).invert();
  const buckets = new Map();
  const meshes = [];
  const excluded = o => { for (let p = o; p; p = p.parent) if (exclude.includes(p)) return true; return false; };
  group.traverse(o => { if (o.isMesh && !excluded(o)) meshes.push(o); });
  for (const o of meshes) {
    const rel = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld);
    const src = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', src.getAttribute('position').clone());
    g.setAttribute('normal', src.getAttribute('normal').clone());
    g.applyMatrix4(rel);
    if (!buckets.has(o.material)) buckets.set(o.material, []);
    buckets.get(o.material).push(g);
  }
  for (const o of meshes) if (o.parent) o.parent.remove(o);
  for (const [mat, geos] of buckets) {
    const merged = mergeGeometries(geos, false);
    if (!merged) continue;
    const mesh = new THREE.Mesh(merged, mat);
    mesh.castShadow = true;
    group.add(mesh);
  }
}

// ---------- Arc ----------
// Közös arckészlet: szemfehérje, írisz, pupilla, csillanás, szemhéj, szemöldök, mosoly, pirospozsgás arc.
function face(g, R, o = {}) {
  const skin = o.skinMat;
  const iris = o.iris || '#1d4ed8';
  const spread = o.spread ?? 0.36, eyeY = o.eyeY ?? 0.12, eyeSize = o.eyeSize ?? 0.22;
  const [sx, sy, sz] = o.scale || [1, 1, 1]; // a fej ellipszoid alakja: a szemek a felszínére kerülnek
  const surfZ = (x, y) => sz * R * Math.sqrt(Math.max(0, 1 - (x / (sx * R)) ** 2 - (y / (sy * R)) ** 2));
  for (const side of [-1, 1]) {
    const ex = side * R * spread * sx, ey = R * eyeY * sy;
    const ez = surfZ(ex, ey) * 0.93;
    const eye = new THREE.Group();
    eye.position.set(ex, ey, ez);
    eye.lookAt(ex * 1.8, ey * 1.2, ez + R * 3);
    const r = R * eyeSize;
    eye.add(part(SPH(r), MAT.eyeWhite(), { scale: [0.82, 1.05, 0.55] }));
    eye.add(part(SPH(r * 0.6), MAT.gloss(iris), { pos: [0, -r * 0.05, r * 0.36], scale: [1, 1, 0.4] }));
    eye.add(part(SPH(r * 0.32), MAT.gloss('#0b1020'), { pos: [0, -r * 0.05, r * 0.5], scale: [1, 1, 0.35] }));
    eye.add(part(SPH(r * 0.13, 12, 8), MAT.glow('#ffffff'), { pos: [-r * 0.22, r * 0.18, r * 0.58] }));
    if (o.lids !== false && skin) {
      const lid = part(HALF(r * 1.07, 0.38), skin, { scale: [0.86, 1.08, 0.62] });
      lid.rotation.x = -0.25;
      eye.add(lid);
    }
    g.add(eye);
    if (o.brows !== false) {
      g.add(part(CAP(R * 0.028, R * 0.2, 8), MAT.cloth(o.browColor || '#3f2a1d'), { pos: [ex * 1.02, ey + r * 1.25, ez + r * 0.15], rot: [0, 0, Math.PI / 2 + side * (o.browTilt ?? -0.12)] }));
    }
    if (o.blush !== false) g.add(part(SPH(R * 0.11), MAT.skin('#fb7185'), { pos: [side * R * 0.55 * sx, -R * 0.12 * sy, surfZ(side * R * 0.55 * sx, -R * 0.12 * sy) * 0.95], scale: [1, 0.6, 0.35] }));
  }
  if (o.mouth !== false) {
    const my = -R * (o.mouthY ?? 0.3) * sy;
    g.add(part(TORUS(R * (o.mouthW ?? 0.14) * sx, R * 0.028, Math.PI), MAT.gloss('#7f1d1d'), { pos: [0, my, surfZ(0, my) * 0.985], rot: [0.25, 0, Math.PI] }));
  }
}

// ---------- Karakterfejek (saját tervek) ----------
function buildHead(id, c) {
  const g = new THREE.Group();
  const skin = MAT.skin(c.skin);
  const R = 0.42;
  const sphere = (r, mat, pos, scale) => part(SPH(r), mat, { pos, scale });
  switch (id) {
    case 'rezi': {
      g.add(sphere(R, skin));
      g.add(sphere(0.18, MAT.cloth('#cbd5e1'), [0, 0.12, -0.38]));
      g.add(part(HALF(R * 1.06, 0.48), MAT.cloth(c.extra), { pos: [0, 0.15, 0] }));
      g.add(part(TORUS(R * 0.99, 0.05), MAT.cloth(c.extra), { pos: [0, 0.17, 0], rot: [Math.PI / 2, 0, 0] }));
      g.add(sphere(0.12, MAT.cloth('#f8fafc'), [0, 0.61, 0]));
      for (const s of [-1, 1]) {
        g.add(part(TORUS(0.075, 0.025), MAT.chrome(), { pos: [s * 0.12, 0.49, 0.22], rot: [-1.05, 0, 0] }));
        g.add(part(SPH(0.065), MAT.gloss('#7dd3fc'), { pos: [s * 0.12, 0.495, 0.225], scale: [1, 1, 0.35], rot: [-1.05, 0, 0] }));
      }
      face(g, R, { skinMat: skin, iris: '#2563eb', browColor: '#9ca3af', mouthW: 0.15 });
      break;
    }
    case 'bundas': {
      const fur = MAT.cloth('#fafaf9');
      g.add(sphere(R, fur));
      g.add(sphere(0.22, fur, [0, -0.12, 0.33], [1.1, 0.85, 1.2]));
      g.add(sphere(0.075, MAT.gloss('#0f172a'), [0, -0.04, 0.58]));
      for (const s of [-1, 1]) g.add(part(CAP(0.12, 0.3), MAT.cloth('#e7e5e4'), { pos: [s * 0.42, -0.06, -0.02], rot: [0, 0, s * 0.35], scale: [0.6, 1, 1] }));
      g.add(part(HALF(R * 1.04, 0.42), MAT.cloth(c.accent), { pos: [0, 0.07, 0] }));
      g.add(part(CYL(0.26, 0.26, 0.04, 24), MAT.cloth(c.accent), { pos: [0, 0.2, 0.33], scale: [1, 1, 0.75] }));
      face(g, R, { skinMat: fur, iris: '#78350f', spread: 0.33, eyeY: 0.16, mouth: false, browColor: '#d6d3d1' });
      g.add(part(TORUS(0.07, 0.02, Math.PI), MAT.gloss('#7f1d1d'), { pos: [0, -0.24, 0.52], rot: [0.4, 0, Math.PI] }));
      break;
    }
    case 'neon': {
      const pink = MAT.gloss(c.skin);
      g.add(sphere(R, pink, null, [1.22, 0.86, 1]));
      for (const s of [-1, 1]) {
        for (let k = 0; k < 3; k++) {
          const a = V(s * 0.45, 0.18 - k * 0.15, -0.05);
          const b = V(s * (0.78 + (k === 1 ? 0.06 : 0)), 0.36 - k * 0.22, -0.1);
          g.add(between(CONE(0.06, a.distanceTo(b), 12), MAT.gloss(k === 1 ? c.extra : c.accent), b, a));
        }
      }
      g.add(part(TORUS(0.52, 0.035, Math.PI), MAT.darkMetal(), { pos: [0, 0.02, -0.02] }));
      for (const s of [-1, 1]) {
        g.add(part(CYL(0.15, 0.15, 0.12, 24), MAT.darkMetal(), { pos: [s * 0.5, 0, 0], rot: [0, 0, Math.PI / 2] }));
        g.add(part(TORUS(0.12, 0.025), MAT.glow(c.extra), { pos: [s * 0.565, 0, 0], rot: [0, Math.PI / 2, 0] }));
      }
      face(g, R, { skinMat: pink, scale: [1.22, 0.86, 1], iris: '#0b1020', eyeSize: 0.21, spread: 0.4, eyeY: 0.1, lids: false, brows: false, mouthW: 0.16, mouthY: 0.32 });
      break;
    }
    case 'hekk': {
      const fur = MAT.cloth(c.skin);
      g.add(sphere(R, fur));
      for (const s of [-1, 1]) {
        g.add(sphere(0.17, MAT.cloth('#111827'), [s * 0.15, 0.06, 0.3], [1.15, 0.7, 0.6]));
        g.add(part(CONE(0.13, 0.28, 16), fur, { pos: [s * 0.27, 0.4, -0.05], rot: [0, 0, -s * 0.3] }));
        g.add(part(CONE(0.06, 0.12, 12), MAT.cloth('#111827'), { pos: [s * 0.31, 0.5, -0.04], rot: [0, 0, -s * 0.3] }));
      }
      g.add(sphere(0.16, MAT.cloth('#f8fafc'), [0, -0.14, 0.34], [1.1, 0.8, 1]));
      g.add(sphere(0.06, MAT.gloss('#0f172a'), [0, -0.08, 0.5]));
      g.add(part(HALF(0.52, 0.62), MAT.cloth(c.body), { pos: [0, 0.02, -0.12], rot: [-0.55, 0, 0] }));
      face(g, R, { skinMat: fur, iris: '#16a34a', spread: 0.36, eyeY: 0.14, browColor: '#111827', mouthY: 0.36, mouthW: 0.1, blush: false });
      break;
    }
    case 'csavar': {
      g.add(sphere(R, MAT.chrome(), null, [1.05, 0.95, 1]));
      for (const s of [-1, 1]) g.add(part(CONE(0.14, 0.32, 4), MAT.paint(c.body), { pos: [s * 0.25, 0.42, -0.02], rot: [0, Math.PI / 4, -s * 0.2] }));
      g.add(part(CAP(0.11, 0.52), MAT.glow(c.extra), { pos: [0, 0.06, 0.36], rot: [0, 0, Math.PI / 2] }));
      g.add(part(CAP(0.13, 0.55), MAT.darkMetal(), { pos: [0, 0.06, 0.33], rot: [0, 0, Math.PI / 2] }));
      g.add(part(CYL(0.015, 0.015, 0.34, 8), MAT.darkMetal(), { pos: [0.12, 0.55, -0.1], rot: [0, 0, -0.2] }));
      g.add(sphere(0.06, MAT.glow(c.extra), [0.16, 0.73, -0.1]));
      g.add(part(CAP(0.02, 0.16, 8), MAT.glow(c.extra), { pos: [0, -0.2, 0.39], rot: [0, 0, Math.PI / 2] }));
      break;
    }
    case 'paprika': {
      const red = MAT.gloss(c.skin);
      g.add(sphere(R, red, null, [0.95, 1.18, 0.95]));
      g.add(part(CONE(0.17, 0.08, 6), MAT.gloss(c.extra), { pos: [0, 0.5, 0], rot: [Math.PI, 0, 0] }));
      g.add(part(TUBE([V(0, 0.5, 0), V(0.05, 0.65, 0), V(0.16, 0.74, -0.02)], 0.035), MAT.gloss(c.extra)));
      for (let k = 0; k < 7; k++) {
        const a = (k / 7) * Math.PI * 2;
        g.add(part(CONE(0.09, 0.32, 12), MAT.glow(k % 2 ? '#fb923c' : '#fde047'), { pos: [Math.cos(a) * 0.24, 0.5, Math.sin(a) * 0.24 - 0.05], rot: [Math.sin(a) * 0.4, 0, -Math.cos(a) * 0.4] }));
      }
      face(g, R, { skinMat: red, iris: '#facc15', browTilt: 0.35, browColor: '#7f1d1d', mouthW: 0.17, blush: false });
      break;
    }
    case 'marcsi': {
      const fur = MAT.cloth(c.skin);
      g.add(sphere(0.48, fur));
      for (const s of [-1, 1]) g.add(sphere(0.3, fur, [s * 0.5, -0.02, -0.06], [0.35, 1, 0.9]));
      g.add(part(TUBE([V(0, -0.12, 0.42), V(0, -0.35, 0.56), V(0, -0.62, 0.52), V(0, -0.75, 0.36)], 0.09, 32), fur));
      for (const s of [-1, 1]) g.add(part(TUBE([V(s * 0.16, -0.22, 0.38), V(s * 0.24, -0.45, 0.52), V(s * 0.2, -0.55, 0.7)], 0.04), MAT.gloss('#fffbeb')));
      g.add(part(HALF(0.52, 0.45), MAT.gloss(c.accent), { pos: [0, 0.1, 0] }));
      g.add(part(CYL(0.4, 0.4, 0.04, 32), MAT.gloss(c.accent), { pos: [0, 0.12, 0.28], scale: [1, 1, 0.6] }));
      face(g, 0.48, { skinMat: fur, iris: '#78350f', eyeY: 0.18, spread: 0.32, mouth: false, browColor: '#451a03' });
      break;
    }
    case 'baro': {
      g.add(sphere(R, skin));
      g.add(part(CYL(0.3, 0.32, 0.55, 32), MAT.gloss('#0f172a'), { pos: [0, 0.62, 0] }));
      g.add(part(CYL(0.47, 0.47, 0.04, 32), MAT.gloss('#0f172a'), { pos: [0, 0.36, 0] }));
      g.add(part(CYL(0.315, 0.325, 0.1, 32), MAT.paint(c.accent), { pos: [0, 0.42, 0] }));
      for (const s of [-1, 1]) {
        g.add(part(CAP(0.11, 0.26), MAT.cloth('#e7e5e4'), { pos: [s * 0.15, -0.13, 0.36], rot: [0, 0, Math.PI / 2 + s * 0.35] }));
        g.add(part(CONE(0.045, 0.42, 12), MAT.gloss('#fffbeb'), { pos: [s * 0.12, -0.42, 0.36], rot: [Math.PI, 0, 0] }));
      }
      g.add(part(TORUS(0.1, 0.018), MAT.chrome(), { pos: [0.16, 0.12, 0.42] }));
      g.add(part(TUBE([V(0.25, 0.08, 0.4), V(0.32, -0.15, 0.32), V(0.28, -0.4, 0.3)], 0.006, 12), MAT.chrome()));
      face(g, R, { skinMat: skin, iris: '#334155', browColor: '#e7e5e4', browTilt: 0.18, mouth: false, blush: false });
      break;
    }
    default:
      g.add(sphere(R, skin));
      face(g, R, { skinMat: skin });
  }
  return g;
}

// ---------- Kart ----------
let chassisGeo = null, spoilerGeo = null;
function chassisGeometry() {
  if (chassisGeo) return chassisGeo;
  // Oldalnézeti profil (vízszintes = előre, függőleges = fel), lekerekített élekkel kihúzva
  const s = new THREE.Shape();
  s.moveTo(-1.4, 0.24);
  s.lineTo(1.45, 0.24);
  s.quadraticCurveTo(1.8, 0.26, 1.72, 0.4);
  s.quadraticCurveTo(1.55, 0.52, 1.0, 0.56);
  s.quadraticCurveTo(0.55, 0.6, 0.38, 0.8);
  s.lineTo(0.2, 0.66);
  s.lineTo(-0.85, 0.62);
  s.quadraticCurveTo(-1.05, 0.64, -1.12, 0.82);
  s.quadraticCurveTo(-1.4, 0.84, -1.48, 0.6);
  s.quadraticCurveTo(-1.52, 0.3, -1.4, 0.24);
  const depth = 1.06;
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: 0.16, bevelSize: 0.12, bevelSegments: 6, curveSegments: 18 });
  g.translate(0, 0, -depth / 2);
  g.rotateY(-Math.PI / 2);
  g.computeVertexNormals();
  chassisGeo = g;
  return g;
}
function spoilerGeometry() {
  if (spoilerGeo) return spoilerGeo;
  const s = new THREE.Shape();
  s.moveTo(-0.3, 0);
  s.quadraticCurveTo(-0.05, 0.12, 0.3, 0.03);
  s.quadraticCurveTo(0.05, -0.04, -0.3, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth: 1.7, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 3, curveSegments: 12 });
  g.translate(0, 0, -0.85);
  g.rotateY(-Math.PI / 2);
  spoilerGeo = g;
  return g;
}

function buildWheel(c, rear) {
  const w = new THREE.Group();
  w.add(part(new THREE.TorusGeometry(0.3, 0.15, 20, 48), MAT.rubber(), { rot: [0, Math.PI / 2, 0], scale: [1, 1, 1.45] }));
  w.add(part(CYL(0.24, 0.24, 0.36, 28), MAT.rubber(), { rot: [0, 0, Math.PI / 2] }));
  for (const s of [-1, 1]) {
    w.add(part(CYL(0.2, 0.2, 0.04, 28), MAT.chrome(), { pos: [s * 0.19, 0, 0], rot: [0, 0, Math.PI / 2] }));
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2;
      w.add(part(new THREE.BoxGeometry(0.04, 0.3, 0.06), MAT.chrome(), { pos: [s * 0.215, Math.cos(a) * 0.1, Math.sin(a) * 0.1], rot: [a, 0, 0] }));
    }
    w.add(part(SPH(0.065, 16, 12), MAT.paint(c.accent), { pos: [s * 0.225, 0, 0], scale: [0.6, 1, 1] }));
  }
  if (rear) w.scale.set(1.2, 1.12, 1.12);
  const holder = new THREE.Group();
  holder.add(w);
  bakeGroup(w);
  return holder;
}

export function createKartModel(character, playerColor = null) {
  const c = character.colors;
  const root = new THREE.Group();     // pozíció és irány
  const tilt = new THREE.Group();     // lejtés, bedőlés, drift-elfordulás, pördülés
  const body = new THREE.Group();     // rugózás, összenyomódás
  root.add(tilt);
  tilt.add(body);
  const paint = MAT.paint(c.body), accent = MAT.paint(c.accent);

  // Karosszéria
  body.add(part(chassisGeometry(), paint));
  for (const s of [-1, 1]) {
    body.add(part(CAP(0.26, 1.1), accent, { pos: [s * 0.8, 0.42, -0.05], rot: [Math.PI / 2, 0, 0], scale: [0.75, 1, 0.9] }));
    body.add(part(SPH(0.07, 16, 12), MAT.glow('#fef9c3'), { pos: [s * 0.38, 0.42, 1.78] }));
  }
  body.add(part(CAP(0.11, 1.55), MAT.rubber(), { pos: [0, 0.3, 1.86], rot: [0, 0, Math.PI / 2] }));
  body.add(part(CAP(0.11, 1.55), MAT.rubber(), { pos: [0, 0.32, -1.62], rot: [0, 0, Math.PI / 2] }));
  body.add(part(new THREE.BoxGeometry(1.5, 0.08, 2.9), MAT.darkMetal(), { pos: [0, 0.18, 0.1] }));
  // Rajtszám-korong az orron, játékosszínnel
  body.add(part(CYL(0.2, 0.2, 0.03, 32), MAT.paint(playerColor || c.accent), { pos: [0, 0.71, 1.15], rot: [0.12, 0, 0] }));
  body.add(part(TORUS(0.2, 0.025), MAT.chrome(), { pos: [0, 0.725, 1.15], rot: [Math.PI / 2 + 0.12, 0, 0] }));
  // Motor és króm kipufogók
  body.add(part(CYL(0.28, 0.3, 0.4, 24), MAT.darkMetal(), { pos: [0, 0.82, -1.22] }));
  body.add(part(CYL(0.2, 0.2, 0.08, 24), MAT.chrome(), { pos: [0, 1.04, -1.22] }));
  for (const s of [-1, 1]) {
    body.add(part(TUBE([V(s * 0.18, 0.78, -1.3), V(s * 0.3, 0.72, -1.62), V(s * 0.33, 0.9, -1.9)], 0.065), MAT.chrome()));
    body.add(part(TORUS(0.07, 0.02), MAT.darkMetal(), { pos: [s * 0.33, 0.91, -1.91], rot: [-0.9, 0, 0] }));
  }
  // Hátsó szárny króm tartókkal
  body.add(part(spoilerGeometry(), accent, { pos: [0, 1.32, -1.35] }));
  for (const s of [-1, 1]) body.add(between(CYL(0.035, 0.035, 1, 10), MAT.chrome(), V(s * 0.5, 0.85, -1.3), V(s * 0.55, 1.32, -1.38)));
  // Ülés és kormány
  body.add(part(CAP(0.3, 0.35), MAT.cloth('#1e293b'), { pos: [0, 0.95, -0.62], rot: [0.15, 0, 0], scale: [1.2, 1, 0.55] }));
  body.add(between(CYL(0.03, 0.03, 1, 10), MAT.darkMetal(), V(0, 0.95, 0.36), V(0, 1.02, 0.28)));
  body.add(part(TORUS(0.21, 0.035), MAT.rubber(), { pos: [0, 1.04, 0.26], rot: [-0.55, 0, 0] }));
  // Játékosszín zászló az antennán (osztott képernyőn könnyű megtalálni a sajátodat)
  if (playerColor) {
    body.add(between(CYL(0.015, 0.015, 1, 8), MAT.darkMetal(), V(0.62, 0.9, -1.25), V(0.62, 2.05, -1.25)));
    body.add(part(new THREE.BoxGeometry(0.02, 0.26, 0.38), MAT.cloth(playerColor), { pos: [0.62, 1.9, -1.05] }));
  }

  // Sofőr: kabát (esztergált profil), gallér, karok, kesztyűk, fej
  const jacket = new THREE.LatheGeometry([[0, 0], [0.34, 0.02], [0.4, 0.22], [0.37, 0.45], [0.25, 0.6], [0, 0.63]].map(([x, y]) => new THREE.Vector2(x, y)), 32);
  body.add(part(jacket, MAT.cloth(c.accent), { pos: [0, 0.72, -0.42] }));
  body.add(part(TORUS(0.2, 0.06), MAT.cloth('#f8fafc'), { pos: [0, 1.32, -0.4], rot: [Math.PI / 2, 0, 0] }));
  for (const s of [-1, 1]) {
    const shoulder = V(s * 0.34, 1.22, -0.42), hand = V(s * 0.19, 1.06, 0.22);
    body.add(between(CAP(0.085, shoulder.distanceTo(hand) - 0.1), MAT.cloth(c.accent), shoulder, hand));
    body.add(part(SPH(0.1, 20, 16), MAT.cloth('#f8fafc'), { pos: [hand.x, hand.y, hand.z] }));
  }
  const head = buildHead(character.id, c);
  head.position.set(0, 1.78, -0.36);
  body.add(head);

  // Boost-láng a kipufogóknál (nem vonjuk össze, mert villog)
  const flame = new THREE.Group();
  for (const s of [-1, 1]) {
    const outer = new THREE.Mesh(CONE(0.16, 0.9, 16), new THREE.MeshBasicMaterial({ color: '#f97316', transparent: true, opacity: 0.85 }));
    const inner = new THREE.Mesh(CONE(0.08, 0.6, 12), new THREE.MeshBasicMaterial({ color: '#fde047' }));
    outer.rotation.x = inner.rotation.x = -Math.PI / 2 - 0.6;
    outer.position.set(s * 0.33, 0.98, -2.2);
    inner.position.set(s * 0.33, 0.96, -2.12);
    flame.add(outer, inner);
  }
  flame.visible = false;
  body.add(flame);

  bakeGroup(body, [flame]);

  // Kerekek: az elsők kormányoznak, mind forog
  const wheels = [];
  for (const [x, z, front] of [[-0.98, 1.05, true], [0.98, 1.05, true], [-1.02, -0.95, false], [1.02, -0.95, false]]) {
    const pivot = new THREE.Group();
    pivot.position.set(x, front ? 0.45 : 0.5, z);
    const w = buildWheel(c, !front);
    pivot.add(w);
    tilt.add(pivot);
    wheels.push({ pivot, w, front });
  }

  // Lágy árnyékfolt (a valódi árnyék mellé, illetve ha az ki van kapcsolva)
  const blobCv = document.createElement('canvas');
  blobCv.width = blobCv.height = 64;
  const g2 = blobCv.getContext('2d');
  const grad = g2.createRadialGradient(32, 32, 4, 32, 32, 30);
  grad.addColorStop(0, 'rgba(15,23,42,0.35)');
  grad.addColorStop(1, 'rgba(15,23,42,0)');
  g2.fillStyle = grad;
  g2.fillRect(0, 0, 64, 64);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 4),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(blobCv), transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.05;
  root.add(shadow);

  let spin = 0, yaw = 0, squash = 0, t = 0;
  function update(state, dt, groundY) {
    t += dt;
    for (const wh of wheels) if (wh.front) wh.pivot.rotation.y = -state.steer * 0.45;
    spin += (state.forwardOnTrack >= 0 ? 1 : -1) * state.speed * dt / 0.45;
    for (const wh of wheels) wh.w.rotation.x = spin;
    const targetYaw = -state.drifting * 0.42;
    yaw += (targetYaw - yaw) * (1 - Math.exp(-10 * dt));
    tilt.rotation.y = yaw + (state.spin > 0 ? state.spinAngle : 0);
    squash *= Math.exp(-8 * dt);
    const bob = Math.sin(t * 18) * 0.012 * Math.min(1, state.speed / 10);
    body.position.y = bob - squash * 0.15;
    body.scale.set(1 + squash * 0.1, 1 - squash * 0.15, 1 + squash * 0.1);
    flame.visible = state.boostTime > 0;
    if (flame.visible) flame.scale.setScalar(0.8 + Math.random() * 0.4 + (state.boostMult > 1.4 ? 0.3 : 0));
    shadow.position.y = (groundY ?? state.y) - state.y + 0.05;
    const air = Math.max(0, state.y - (groundY ?? state.y));
    shadow.scale.setScalar(Math.max(0.4, 1 - air * 0.2));
  }
  const land = strength => { squash = Math.min(1, squash + strength); };

  return { root, tilt, body, update, land, wheels };
}
