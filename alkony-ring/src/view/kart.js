// Kart és sofőr modellek, modern stilizált megjelenéssel (sima formák, lakk, króm, kifejező arcok).
// Minden geometria kódból készül; a mozdulatlan részek anyagonként egy-egy hálóba vannak összevonva.
// A modell előre a +z irányba néz.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';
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

// ---------- Avatárfejek (saját tervek) ----------
function buildHead(id, c) {
  const g = new THREE.Group();
  const skin = MAT.skin(c.skin);
  const glow = MAT.glow(c.extra);
  const R = 0.42;
  const sphere = (r, mat, pos, scale) => part(SPH(r), mat, { pos, scale });
  const BOX = (x, y, z) => new THREE.BoxGeometry(x, y, z);
  switch (id) {
    case 'nyx': { // hacker cica holo-vizorral és kapucnival
      const fur = MAT.cloth(c.skin);
      g.add(sphere(R, fur));
      for (const s of [-1, 1]) {
        g.add(part(CONE(0.15, 0.32, 20), fur, { pos: [s * 0.25, 0.4, -0.02], rot: [0, 0, -s * 0.28] }));
        g.add(part(CONE(0.08, 0.2, 16), glow, { pos: [s * 0.26, 0.38, 0.04], rot: [0, 0, -s * 0.28] }));
      }
      g.add(part(CAP(0.1, 0.46), glow, { pos: [0, 0.07, 0.37], rot: [0, 0, Math.PI / 2], scale: [1, 1, 0.6] })); // holo-vizor
      g.add(part(CAP(0.115, 0.48), MAT.gloss('#0f172a'), { pos: [0, 0.07, 0.34], rot: [0, 0, Math.PI / 2] }));
      g.add(sphere(0.05, MAT.gloss('#f472b6'), [0, -0.1, 0.41]));
      g.add(part(TORUS(0.06, 0.016, Math.PI), MAT.glow('#f0abfc'), { pos: [0, -0.2, 0.39], rot: [0.3, 0, Math.PI] }));
      g.add(part(HALF(0.5, 0.6), MAT.cloth(c.body), { pos: [0, 0.03, -0.12], rot: [-0.5, 0, 0] })); // kapucni
      g.add(part(TORUS(0.4, 0.018), glow, { pos: [0, 0.02, 0.0], rot: [-0.5 + Math.PI / 2, 0, 0] }));
      break;
    }
    case 'voltage': { // gepárd futár villám-fejpánttal
      g.add(sphere(R, skin));
      const spot = MAT.cloth('#422006');
      for (const [x, y] of [[0.2, 0.28], [-0.24, 0.24], [0.32, 0.05], [-0.33, 0.0], [0.12, 0.38], [-0.08, 0.35], [0.36, -0.15], [-0.36, -0.18]]) {
        const z = Math.sqrt(Math.max(0, R * R - x * x - y * y)) * 0.98;
        g.add(sphere(0.035, spot, [x, y, z * 0.85 + 0.0], [1, 1, 0.5]));
      }
      for (const s of [-1, 1]) g.add(sphere(0.1, skin, [s * 0.27, 0.36, -0.06], [1, 1, 0.5]));
      g.add(sphere(0.19, MAT.cloth('#fef3c7'), [0, -0.15, 0.3], [1.15, 0.8, 1]));
      g.add(sphere(0.055, MAT.gloss('#0f172a'), [0, -0.07, 0.48]));
      g.add(part(TORUS(R * 1.0, 0.035), MAT.cloth('#111827'), { pos: [0, 0.2, 0], rot: [Math.PI / 2 - 0.25, 0, 0] }));
      g.add(part(new THREE.ConeGeometry(0.07, 0.22, 3), glow, { pos: [0, 0.31, 0.37], rot: [0.3, 0, 0.5] }));
      face(g, R, { skinMat: skin, iris: '#16a34a', spread: 0.36, eyeY: 0.1, browColor: '#422006', mouthY: 0.36, mouthW: 0.1, blush: false });
      for (const s of [-1, 1]) g.add(part(CAP(0.012, 0.18, 6), MAT.cloth('#422006'), { pos: [s * 0.16, -0.06, 0.41], rot: [0.2, s * 0.3, Math.PI / 2 - s * 1.2] }));
      break;
    }
    case 'panda': { // arcade-bajnok panda neon fejhallgatóval
      const fur = MAT.cloth('#f8fafc'), black = MAT.cloth('#111827');
      g.add(sphere(R, fur));
      for (const s of [-1, 1]) {
        g.add(sphere(0.14, black, [s * 0.27, 0.36, -0.04]));
        g.add(sphere(0.12, black, [s * 0.15, 0.06, 0.33], [1, 1.3, 0.5]));
      }
      g.add(sphere(0.07, MAT.gloss('#0f172a'), [0, -0.08, 0.42]));
      g.add(part(TORUS(0.5, 0.04, Math.PI), MAT.darkMetal(), { pos: [0, 0.03, 0] }));
      for (const s of [-1, 1]) {
        g.add(part(CYL(0.16, 0.16, 0.14, 24), MAT.darkMetal(), { pos: [s * 0.48, 0, 0], rot: [0, 0, Math.PI / 2] }));
        g.add(part(TORUS(0.13, 0.026), glow, { pos: [s * 0.555, 0, 0], rot: [0, Math.PI / 2, 0] }));
      }
      face(g, R, { skinMat: fur, iris: '#0f172a', spread: 0.36, eyeY: 0.1, browColor: '#111827', mouthY: 0.3, blush: true });
      break;
    }
    case 'rozi': { // szintirocker rókalány 80-as évekbeli napszemüveggel
      g.add(sphere(R, skin));
      g.add(sphere(0.2, MAT.cloth('#fff7ed'), [0, -0.14, 0.3], [1, 0.75, 1.25]));
      g.add(sphere(0.05, MAT.gloss('#0f172a'), [0, -0.08, 0.53]));
      for (const s of [-1, 1]) {
        g.add(part(CONE(0.14, 0.36, 20), skin, { pos: [s * 0.25, 0.42, -0.04], rot: [0, 0, -s * 0.3] }));
        g.add(part(CONE(0.06, 0.12, 12), MAT.cloth('#1f2937'), { pos: [s * 0.31, 0.56, -0.04], rot: [0, 0, -s * 0.3] }));
        g.add(part(SPH(0.1), MAT.gloss('#0f172a'), { pos: [s * 0.15, 0.1, 0.38], scale: [1.25, 0.8, 0.35] })); // napszemüveg
        g.add(part(TORUS(0.105, 0.015), glow, { pos: [s * 0.15, 0.1, 0.385], scale: [1.25, 0.8, 1] }));
      }
      g.add(part(BOX(0.1, 0.02, 0.02), glow, { pos: [0, 0.12, 0.42] }));
      g.add(part(HALF(0.3, 0.5), MAT.cloth('#c2410c'), { pos: [0, 0.32, -0.08], rot: [-0.3, 0, 0], scale: [1.1, 0.9, 1.2] })); // frufru
      g.add(part(TORUS(0.08, 0.02, Math.PI), MAT.gloss('#7f1d1d'), { pos: [0, -0.24, 0.47], rot: [0.4, 0, Math.PI] }));
      break;
    }
    case 'glitch': { // áttetsző hibakód-szellem, pixelkockákkal
      const holo = cachedHolo(c.skin);
      g.add(sphere(R, holo));
      g.add(sphere(R * 0.7, MAT.glow('#0e7490')));
      for (const s of [-1, 1]) g.add(part(BOX(0.12, 0.14, 0.04), MAT.glow('#ecfeff'), { pos: [s * 0.15, 0.06, 0.4] }));
      g.add(part(BOX(0.22, 0.04, 0.04), MAT.glow('#ecfeff'), { pos: [0, -0.16, 0.39] }));
      const cubes = [[0.42, 0.2, 0.1], [-0.4, 0.3, -0.1], [0.3, 0.45, -0.2], [-0.45, -0.05, 0.15], [0.1, 0.55, 0.05], [0.5, -0.1, -0.1]];
      cubes.forEach(([x, y, z], i) => g.add(part(BOX(0.08, 0.08, 0.08), i % 2 ? MAT.glow(c.extra) : MAT.glow('#f0abfc'), { pos: [x, y, z], rot: [i, i * 2, 0] })));
      break;
    }
    case 'krom': { // krómpáncélos tesztpilóta, széles vizorral
      g.add(sphere(R * 1.04, MAT.chrome()));
      g.add(part(SPH(R * 0.98, 32, 16), MAT.gloss('#0b1220'), { pos: [0, 0.02, 0.06], scale: [0.95, 0.5, 0.95] }));
      g.add(part(TORUS(R * 0.82, 0.014, Math.PI), glow, { pos: [0, 0.04, 0.1], rot: [0, 0, 0] }));
      g.add(part(BOX(0.05, 0.22, 0.5), MAT.paint(c.accent), { pos: [0, 0.4, -0.05] })); // sisaktaréj
      g.add(part(BOX(0.052, 0.04, 0.52), glow, { pos: [0, 0.5, -0.05] }));
      for (const s of [-1, 1]) g.add(part(CYL(0.08, 0.08, 0.06, 20), MAT.darkMetal(), { pos: [s * 0.44, 0, 0], rot: [0, 0, Math.PI / 2] }));
      break;
    }
    case 'byte': { // kiborg rendőr bulldog
      g.add(sphere(R, skin, null, [1.12, 0.95, 1]));
      for (const s of [-1, 1]) {
        g.add(sphere(0.17, skin, [s * 0.17, -0.18, 0.28], [1, 0.8, 0.9])); // pofazacskó
        g.add(part(CONE(0.03, 0.08, 8), MAT.gloss('#fffbeb'), { pos: [s * 0.1, -0.2, 0.43] }));
        g.add(sphere(0.12, MAT.cloth('#57534e'), [s * 0.36, 0.2, -0.05], [0.5, 1, 1]));
      }
      g.add(sphere(0.08, MAT.gloss('#0f172a'), [0, -0.04, 0.42], [1.3, 1, 1]));
      g.add(part(CYL(0.36, 0.42, 0.18, 32), MAT.cloth(c.body), { pos: [0, 0.38, 0], rot: [-0.15, 0, 0] })); // rendőrsapka
      g.add(part(CYL(0.3, 0.3, 0.03, 32), MAT.gloss('#0f172a'), { pos: [0, 0.3, 0.2], rot: [-0.25, 0, 0], scale: [1, 1, 0.6] }));
      g.add(part(SPH(0.06, 16, 12), MAT.paint('#d4a72c'), { pos: [0, 0.4, 0.4], scale: [1, 1, 0.4] }));
      g.add(sphere(0.045, MAT.glow('#ef4444'), [-0.14, 0.5, 0.08]));
      g.add(sphere(0.045, MAT.glow('#3b82f6'), [0.14, 0.5, 0.08]));
      face(g, R, { skinMat: skin, scale: [1.12, 0.95, 1], iris: '#78350f', spread: 0.33, eyeY: 0.12, browColor: '#44403c', browTilt: 0.25, mouth: false, blush: false });
      g.add(part(TORUS(0.11, 0.022), MAT.glow('#ef4444'), { pos: [0.165, 0.11, 0.37] })); // kiborg-szem
      break;
    }
    case 'binaris': { // a Szürke Konzorcium vezére: varjú-avatár holo-monoklival
      const feathers = MAT.cloth(c.skin);
      g.add(sphere(R, feathers));
      g.add(part(CONE(0.12, 0.4, 20), MAT.gloss('#1f2937'), { pos: [0, -0.05, 0.52], rot: [Math.PI / 2 + 0.15, 0, 0] })); // csőr
      g.add(part(CYL(0.28, 0.3, 0.55, 32), MAT.gloss('#0b0f19'), { pos: [0, 0.62, 0] }));
      g.add(part(CYL(0.45, 0.45, 0.04, 32), MAT.gloss('#0b0f19'), { pos: [0, 0.36, 0] }));
      g.add(part(CYL(0.295, 0.305, 0.08, 32), glow, { pos: [0, 0.42, 0] }));
      g.add(part(TORUS(0.11, 0.016), glow, { pos: [0.16, 0.12, 0.4] }));
      for (const k of [0, 1, 2]) g.add(part(CONE(0.05, 0.25, 8), feathers, { pos: [-0.1 + k * 0.1, 0.36, -0.3], rot: [-0.9, 0, (k - 1) * 0.3] }));
      face(g, R, { skinMat: feathers, iris: '#eab308', spread: 0.34, eyeY: 0.14, browColor: '#0b0f19', browTilt: 0.4, mouth: false, blush: false });
      break;
    }
    default:
      g.add(sphere(R, skin));
      face(g, R, { skinMat: skin });
  }
  return g;
}

let holoMat = null;
function cachedHolo(color) {
  if (!holoMat) holoMat = new THREE.MeshPhysicalMaterial({ color, emissive: color, emissiveIntensity: 0.35, transparent: true, opacity: 0.55, roughness: 0.1, clearcoat: 1 });
  return holoMat;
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
  for (const s of [-1, 1]) w.add(part(new THREE.TorusGeometry(0.205, 0.018, 8, 40), MAT.glow(c.extra), { pos: [s * 0.215, 0, 0], rot: [0, Math.PI / 2, 0] }));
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

// Kész modellek (Kenney Car Kit, CC0) előtöltése; a createKartModel ezután szinkron használhatja őket
const glbCache = new Map();
export async function preloadModels(characters, base) {
  const loader = new GLTFLoader();
  const files = new Set();
  for (const ch of characters) { if (ch.model) files.add(ch.model); if (ch.driver) files.add(ch.driver); }
  await Promise.all([...files].filter(f => !glbCache.has(f)).map(f => new Promise(resolve => {
    loader.load(new URL(f, base).href, gl => {
      gl.scene.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(gl.scene);
      glbCache.set(f, { scene: gl.scene, animations: gl.animations, box });
      resolve();
    }, undefined, () => resolve());
  })));
}
// Saját (helyi fájlból betöltött) modell felvétele a gyorsítótárba; a kulcs a karakter `driver` mezőjébe kerül.
let blankUrl = '';
export function registerModel(key, buffer) {
  // Egyetlen helyi fájlból nem érhető el külső textúra: ilyenkor üres képet adunk (hálózati kérés nélkül), és jelezzük.
  let missing = 0;
  const manager = new THREE.LoadingManager();
  manager.setURLModifier(url => {
    if (/^(blob:|data:)/.test(url)) return url;
    missing++;
    if (!blankUrl) blankUrl = URL.createObjectURL(new Blob([Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='), c => c.charCodeAt(0))], { type: 'image/png' }));
    return blankUrl;
  });
  return new Promise((resolve, reject) => {
    new GLTFLoader(manager).parse(buffer, '', gl => {
      gl.scene.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(gl.scene);
      if (box.isEmpty()) { reject(new Error('üres modell')); return; }
      let triangles = 0;
      gl.scene.traverse(o => { if (o.isMesh && o.geometry) triangles += (o.geometry.index ? o.geometry.index.count : (o.geometry.attributes.position ? o.geometry.attributes.position.count : 0)) / 3; });
      glbCache.set(key, { scene: gl.scene, animations: gl.animations || [], box });
      resolve({ triangles: Math.round(triangles), missingTextures: missing });
    }, err => reject(err || new Error('hibás modell')));
  });
}
export function unregisterModel(key) { glbCache.delete(key); }
export const modelReady = ch => (!ch.model || glbCache.has(ch.model)) && (!ch.driver || glbCache.has(ch.driver));

// Animált sofőr (Quaternius-figura) beültetése a kartba
function addDriver(body, character) {
  const src = glbCache.get(character.driver);
  const fig = cloneSkinned(src.scene);
  const size = new THREE.Vector3();
  src.box.getSize(size);
  // a saját modellek aránya ismeretlen: a magasság mellett a szélesség is korlát, hogy ne lógjon ki a kartból
  const scale = character.custom ? Math.min(1.45 / Math.max(size.y, 0.01), 1.5 / Math.max(size.x, size.z, 0.01)) : 1.45 / Math.max(size.y, 0.01);
  fig.scale.setScalar(scale);
  const cx = character.custom ? (src.box.min.x + src.box.max.x) / 2 * scale : 0, cz = character.custom ? (src.box.min.z + src.box.max.z) / 2 * scale : 0;
  const yaw = (character.driverYaw || 0) * Math.PI / 180, cs = Math.cos(yaw), sn = Math.sin(yaw);
  fig.rotation.y = yaw;
  fig.position.set(-(cx * cs + cz * sn), 0.68 - src.box.min.y * scale, -0.48 - (-cx * sn + cz * cs));
  fig.traverse(o => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; } });
  body.add(fig);
  const mixer = new THREE.AnimationMixer(fig);
  const clip = name => src.animations.find(a => a.name === name);
  const play = (name, { once = false, fade = 0.2 } = {}) => {
    const c = clip(name);
    if (!c) return null;
    const a = mixer.clipAction(c);
    a.reset();
    a.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, Infinity);
    a.clampWhenFinished = once;
    a.fadeIn(fade).play();
    return a;
  };
  let current = play('Idle', { fade: 0 }), mode = 'idle';
  mixer.addEventListener('finished', () => {
    if (mode === 'win') return;
    if (current) current.fadeOut(0.2);
    current = play('Idle');
    mode = 'idle';
  });
  const react = type => {
    const name = { hit: 'HitRecieve', jump: 'Jump', win: 'Dance', yes: 'Yes', no: 'No' }[type];
    if (!name || mode === 'win') return;
    if (current) current.fadeOut(0.15);
    current = play(name, { once: type !== 'win' });
    mode = type === 'win' ? 'win' : 'once';
  };
  return { mixer, react };
}

// Kart egy kész GLB-ből: a kerekeket név szerint keressük meg, hogy kormányozni és forgatni lehessen őket
function buildFromGlb(character, playerColor) {
  const c = character.colors;
  const root = new THREE.Group(), tilt = new THREE.Group(), body = new THREE.Group();
  root.add(tilt);
  tilt.add(body);
  const model = glbCache.get(character.model).scene.clone(true);
  model.scale.setScalar(2.2);
  model.rotation.y = 0;
  body.add(model);
  const wheels = [];
  model.traverse(o => {
    if (o.isMesh) { o.castShadow = true; if (o.material) o.material.envMapIntensity = 0.6; }
    const m = o.name && o.name.match(/^wheel-(front|back)-(left|right)$/);
    if (m) wheels.push({ node: o, front: m[1] === 'front', baseY: o.rotation.y, baseX: o.rotation.x });
  });
  // a kerekeket a modell közvetlen gyerekeként forgatjuk; a test többi része mozdulatlan
  const flame = new THREE.Group();
  for (const s of [-1, 1]) {
    const outer = new THREE.Mesh(CONE(0.16, 0.9, 16), new THREE.MeshBasicMaterial({ color: '#f97316', transparent: true, opacity: 0.85 }));
    outer.rotation.x = -Math.PI / 2;
    outer.position.set(s * 0.45, 0.75, -1.9);
    flame.add(outer);
  }
  flame.visible = false;
  body.add(flame);
  if (playerColor) {
    body.add(between(CYL(0.015, 0.015, 1, 8), MAT.darkMetal(), V(0.75, 0.6, -1.2), V(0.75, 3.6, -1.2)));
    body.add(part(new THREE.BoxGeometry(0.02, 0.3, 0.42), MAT.cloth(playerColor), { pos: [0.75, 3.45, -0.98] }));
  }
  return { root, tilt, body, flame, wheels, glb: true };
}

export function createKartModel(character, playerColor = null) {
  if (character.model && glbCache.has(character.model)) return finishModel(buildFromGlb(character, playerColor), character);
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
  // Neoncsíkok az oldaldobozokon és a szárny élén
  const neon = MAT.glow(c.extra);
  for (const s of [-1, 1]) body.add(part(CAP(0.025, 1.3, 8), neon, { pos: [s * 1.0, 0.42, -0.05], rot: [Math.PI / 2, 0, 0] }));
  body.add(part(CAP(0.02, 1.75, 8), neon, { pos: [0, 1.36, -1.05], rot: [0, 0, Math.PI / 2] }));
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
  // Ülés és kormány (animált figuránál a kormány lejjebb és előrébb kerül, hogy ne takarja az arcot)
  const hasDriver = !!(character.driver && glbCache.has(character.driver));
  body.add(part(CAP(0.3, 0.35), MAT.cloth('#1e293b'), { pos: [0, 0.95, -0.62], rot: [0.15, 0, 0], scale: [1.2, 1, 0.55] }));
  const wy = hasDriver ? 0.9 : 1.04, wz = hasDriver ? 0.42 : 0.26;
  body.add(between(CYL(0.03, 0.03, 1, 10), MAT.darkMetal(), V(0, wy - 0.08, wz + 0.1), V(0, wy - 0.02, wz + 0.02)));
  body.add(part(TORUS(0.21, 0.035), MAT.rubber(), { pos: [0, wy, wz], rot: [-0.9, 0, 0] }));
  // Játékosszín zászló az antennán (osztott képernyőn könnyű megtalálni a sajátodat)
  if (playerColor) {
    body.add(between(CYL(0.015, 0.015, 1, 8), MAT.darkMetal(), V(0.62, 0.9, -1.25), V(0.62, 2.05, -1.25)));
    body.add(part(new THREE.BoxGeometry(0.02, 0.26, 0.38), MAT.cloth(playerColor), { pos: [0.62, 1.9, -1.05] }));
  }

  // Sofőr: kabát (esztergált profil), gallér, karok, kesztyűk, fej – ha nincs animált figura
  if (!hasDriver) {
  const jacket = new THREE.LatheGeometry([[0, 0], [0.34, 0.02], [0.4, 0.22], [0.37, 0.45], [0.25, 0.6], [0, 0.63]].map(([x, y]) => new THREE.Vector2(x, y)), 32);
  body.add(part(jacket, MAT.cloth(c.accent), { pos: [0, 0.72, -0.42] }));
  body.add(part(TORUS(0.2, 0.05), MAT.glow(c.extra), { pos: [0, 1.32, -0.4], rot: [Math.PI / 2, 0, 0] }));
  for (const s of [-1, 1]) {
    const shoulder = V(s * 0.34, 1.22, -0.42), hand = V(s * 0.19, 1.06, 0.22);
    body.add(between(CAP(0.085, shoulder.distanceTo(hand) - 0.1), MAT.cloth(c.accent), shoulder, hand));
    body.add(part(SPH(0.1, 20, 16), MAT.cloth('#f8fafc'), { pos: [hand.x, hand.y, hand.z] }));
  }
  const head = buildHead(character.id, c);
  head.position.set(0, 1.78, -0.36);
  body.add(head);
  }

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
  const driver = hasDriver ? addDriver(body, character) : null;
  return finishModel({ root, tilt, body, flame, wheels, glb: false, driver }, character);
}

// Közös rész: alsó neonfény, árnyékfolt, animáció
function finishModel(k, character) {
  const { root, tilt, body, flame, wheels } = k;
  const c = character.colors;
  // Neon alsó fény: színes, additív fényfolt a kart alatt
  const ugCv = document.createElement('canvas');
  ugCv.width = ugCv.height = 64;
  const ug = ugCv.getContext('2d');
  const ugGrad = ug.createRadialGradient(32, 32, 2, 32, 32, 31);
  const glowCol = new THREE.Color(c.extra);
  ugGrad.addColorStop(0, `rgba(${glowCol.r * 255 | 0},${glowCol.g * 255 | 0},${glowCol.b * 255 | 0},0.9)`);
  ugGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ug.fillStyle = ugGrad;
  ug.fillRect(0, 0, 64, 64);
  const underglow = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 4.6),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(ugCv), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  underglow.rotation.x = -Math.PI / 2;
  underglow.position.y = 0.07;
  root.add(underglow);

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
    if (k.driver) k.driver.mixer.update(dt);
    spin += (state.forwardOnTrack >= 0 ? 1 : -1) * state.speed * dt / 0.45;
    for (const wh of wheels) {
      if (k.glb) {
        wh.node.rotation.set(wh.baseX + spin, wh.baseY + (wh.front ? -state.steer * 0.45 : 0), 0, 'YXZ');
      } else {
        if (wh.front) wh.pivot.rotation.y = -state.steer * 0.45;
        wh.w.rotation.x = spin;
      }
    }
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
    underglow.position.y = shadow.position.y + 0.02;
    underglow.material.opacity = 0.75 + Math.sin(t * 6) * 0.15 + (state.boostTime > 0 ? 0.25 : 0);
    const air = Math.max(0, state.y - (groundY ?? state.y));
    shadow.scale.setScalar(Math.max(0.4, 1 - air * 0.2));
  }
  const land = strength => { squash = Math.min(1, squash + strength); };

  const react = type => { if (k.driver) k.driver.react(type); };
  return { root, tilt, body, update, land, wheels, react };
}