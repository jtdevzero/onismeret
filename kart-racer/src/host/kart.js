// Kart és sofőr modellek Three.js-primitívekből, rajzfilmes stílusban. A modell előre a +z irányba néz.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { part, toon } from './toon.js';

// Teljesítmény: egy csoport mozdulatlan részeit anyagonként egyetlen geometriába vonja össze
// (kartonként ~120 helyett ~20 rajzolási hívás – a TV böngészőjének sokat számít).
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
  for (const o of meshes) o.parent && o.parent.remove(o);
  for (const [mat, geos] of buckets) {
    const merged = mergeGeometries(geos, false);
    if (merged) group.add(new THREE.Mesh(merged, mat));
  }
}

const S = (r, w = 16, h = 12) => new THREE.SphereGeometry(r, w, h);
const C = (rt, rb, h, n = 12) => new THREE.CylinderGeometry(rt, rb, h, n);
const B = (x, y, z) => new THREE.BoxGeometry(x, y, z);
const CONE = (r, h, n = 10) => new THREE.ConeGeometry(r, h, n);
const CAP = (r, l) => new THREE.CapsuleGeometry(r, l, 6, 12);
const TOR = (r, t) => new THREE.TorusGeometry(r, t, 8, 20);

function eyes(g, y, z, spread = 0.15, size = 0.1) {
  for (const x of [-spread, spread]) {
    g.add(part(S(size, 10, 8), '#ffffff', { outline: 0.02, pos: [x, y, z] }));
    g.add(part(S(size * 0.5, 8, 6), '#0f172a', { outline: 0, pos: [x, y, z + size * 0.75] }));
  }
}

// Karakterfejek: mindegyik saját kiegészítőkkel (saját tervek).
function buildHead(id, c) {
  const g = new THREE.Group();
  const head = (r = 0.42, sy = 1) => { const m = part(S(r), c.skin, { outline: 0.04 }); m.scale.y = sy; g.add(m); return m; };
  switch (id) {
    case 'rezi':
      head();
      g.add(part(new THREE.SphereGeometry(0.44, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), c.extra, { pos: [0, 0.1, -0.02] }));
      g.add(part(S(0.12), '#f8fafc', { pos: [0, 0.6, -0.02] }));
      for (const x of [-0.16, 0.16]) g.add(part(TOR(0.1, 0.035), '#d4a72c', { outline: 0.02, pos: [x, 0.28, 0.33], rot: [0.3, 0, 0] }));
      eyes(g, 0.02, 0.36);
      g.add(part(S(0.06), '#f472b6', { outline: 0, pos: [0.22, -0.1, 0.32] }));
      g.add(part(S(0.06), '#f472b6', { outline: 0, pos: [-0.22, -0.1, 0.32] }));
      break;
    case 'bundas':
      head(0.43);
      g.add(part(S(0.18), c.skin, { pos: [0, -0.1, 0.36], scale: [1.2, 0.9, 1.1] }));
      g.add(part(S(0.07), '#0f172a', { outline: 0, pos: [0, -0.02, 0.55] }));
      for (const x of [-0.38, 0.38]) g.add(part(B(0.14, 0.42, 0.26), '#e5e7eb', { pos: [x, -0.05, -0.02], rot: [0, 0, x > 0 ? -0.3 : 0.3] }));
      g.add(part(new THREE.SphereGeometry(0.45, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2.3), c.accent, { pos: [0, 0.08, 0] }));
      g.add(part(B(0.5, 0.05, 0.3), c.accent, { pos: [0, 0.2, 0.4] }));
      eyes(g, 0.1, 0.35);
      break;
    case 'neon':
      head(0.44, 0.85);
      for (const side of [-1, 1]) {
        for (let k = 0; k < 3; k++) g.add(part(CONE(0.07, 0.3, 6), c.extra, { outline: 0.02, pos: [side * 0.45, 0.15 - k * 0.14, -0.05], rot: [0, 0, side * (-1.2 + k * 0.25)] }));
      }
      g.add(part(TOR(0.45, 0.04), '#0f172a', { outline: 0, pos: [0, 0.05, 0], rot: [0, Math.PI / 2, 0] }));
      for (const x of [-0.46, 0.46]) g.add(part(C(0.14, 0.14, 0.1), c.extra, { pos: [x, 0, 0], rot: [0, 0, Math.PI / 2] }));
      eyes(g, 0.05, 0.34, 0.2, 0.08);
      g.add(part(TOR(0.08, 0.02), '#0f172a', { outline: 0, pos: [0, -0.12, 0.38] }));
      break;
    case 'hekk':
      head(0.42);
      g.add(part(B(0.7, 0.16, 0.2), '#0f172a', { outline: 0.02, pos: [0, 0.06, 0.3] }));
      for (const x of [-0.25, 0.25]) g.add(part(CONE(0.12, 0.25, 6), '#6b7280', { pos: [x, 0.42, -0.05] }));
      g.add(part(new THREE.SphereGeometry(0.5, 16, 10, 0, Math.PI * 2, 0, Math.PI / 1.7), c.body, { pos: [0, 0, -0.08], rot: [-0.4, 0, 0] }));
      g.add(part(S(0.08), '#0f172a', { outline: 0, pos: [0, -0.1, 0.42] }));
      eyes(g, 0.07, 0.38, 0.16, 0.08);
      break;
    case 'csavar':
      head(0.42, 0.95);
      for (const x of [-0.24, 0.24]) g.add(part(CONE(0.13, 0.3, 4), c.skin, { pos: [x, 0.42, 0], rot: [0, Math.PI / 4, 0] }));
      g.add(part(C(0.02, 0.02, 0.35, 6), '#334155', { outline: 0, pos: [0, 0.55, -0.1] }));
      g.add(part(S(0.07), c.extra, { pos: [0, 0.74, -0.1] }));
      g.add(part(B(0.6, 0.16, 0.12), c.extra, { pos: [0, 0.05, 0.36] }));
      for (const x of [-0.12, 0.12]) g.add(part(S(0.05), '#0f172a', { outline: 0, pos: [x, 0.05, 0.43] }));
      break;
    case 'paprika': {
      const h = part(CAP(0.34, 0.3), c.skin, { outline: 0.04 });
      g.add(h);
      g.add(part(C(0.05, 0.08, 0.25, 6), c.extra, { pos: [0, 0.55, 0], rot: [0.3, 0, 0] }));
      for (let k = 0; k < 5; k++) g.add(part(CONE(0.1, 0.35, 6), k % 2 ? '#fb923c' : '#facc15', { outline: 0.02, pos: [Math.cos(k * 1.26) * 0.22, 0.45, Math.sin(k * 1.26) * 0.22 - 0.05] }));
      eyes(g, 0.08, 0.3, 0.14, 0.09);
      g.add(part(B(0.3, 0.04, 0.05), '#0f172a', { outline: 0, pos: [0, 0.2, 0.33], rot: [0, 0, 0.25] }));
      break;
    }
    case 'marcsi':
      head(0.5);
      g.add(part(new THREE.SphereGeometry(0.52, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2.2), c.accent, { pos: [0, 0.12, 0] }));
      g.add(part(B(0.75, 0.06, 0.1), c.accent, { pos: [0, 0.18, 0.44] }));
      for (let k = 0; k < 4; k++) g.add(part(C(0.12 - k * 0.02, 0.12 - k * 0.02, 0.22), c.skin, { outline: 0.02, pos: [0, -0.15 - k * 0.17, 0.5 + k * 0.05], rot: [0.25 * k, 0, 0] }));
      for (const x of [-0.2, 0.2]) g.add(part(CONE(0.06, 0.4, 6), c.extra, { pos: [x, -0.3, 0.45], rot: [2.2, 0, x > 0 ? -0.3 : 0.3] }));
      for (const x of [-0.5, 0.5]) g.add(part(S(0.25), '#78350f', { pos: [x, -0.02, -0.05], scale: [0.4, 1, 1] }));
      eyes(g, 0.05, 0.44, 0.18, 0.08);
      break;
    case 'baro':
      head(0.44);
      g.add(part(C(0.3, 0.3, 0.5), '#0f172a', { pos: [0, 0.6, 0] }));
      g.add(part(C(0.45, 0.45, 0.05), '#0f172a', { pos: [0, 0.36, 0] }));
      g.add(part(C(0.31, 0.31, 0.1), c.accent, { outline: 0, pos: [0, 0.42, 0] }));
      g.add(part(CAP(0.1, 0.4), '#e7e5e4', { pos: [0, -0.12, 0.38], rot: [0, 0, Math.PI / 2] }));
      for (const x of [-0.13, 0.13]) g.add(part(CONE(0.05, 0.45, 6), c.extra, { pos: [x, -0.4, 0.38], rot: [Math.PI, 0, 0] }));
      g.add(part(TOR(0.1, 0.02), c.accent, { outline: 0, pos: [0.16, 0.08, 0.42] }));
      eyes(g, 0.08, 0.36, 0.16, 0.08);
      break;
    default:
      head();
      eyes(g, 0.05, 0.36);
  }
  return g;
}

export function createKartModel(character, playerColor = null) {
  const c = character.colors;
  const root = new THREE.Group();     // pozíció és irány
  const tilt = new THREE.Group();     // lejtés, bedőlés, drift-elfordulás, pördülés
  const body = new THREE.Group();     // rugózás, összenyomódás
  root.add(tilt);
  tilt.add(body);

  // Gömbölyű karosszéria
  const pod = part(CAP(0.55, 1.5), c.body, { outline: 0.06 });
  pod.rotation.x = Math.PI / 2;
  pod.scale.set(1.35, 1, 0.55);
  pod.position.y = 0.55;
  body.add(pod);
  body.add(part(CAP(0.16, 1.5), c.accent, { pos: [0, 0.4, 1.35], rot: [0, 0, Math.PI / 2] }));
  for (const x of [-0.78, 0.78]) body.add(part(S(0.32), c.accent, { pos: [x, 0.5, -0.2], scale: [0.7, 0.6, 1.4] }));
  body.add(part(B(1.7, 0.1, 0.5), c.accent, { pos: [0, 1.15, -1.25] }));
  for (const x of [-0.55, 0.55]) body.add(part(B(0.08, 0.45, 0.1), '#334155', { outline: 0, pos: [x, 0.9, -1.2] }));
  body.add(part(C(0.12, 0.16, 0.3), '#475569', { pos: [0, 0.6, -1.5], rot: [Math.PI / 2, 0, 0] })); // kipufogó
  // Játékosszín zászló az antennán (osztott képernyőn könnyű megtalálni a sajátodat)
  if (playerColor) {
    body.add(part(C(0.02, 0.02, 1.0, 6), '#334155', { outline: 0, pos: [0.6, 1.45, -1.25] }));
    body.add(part(B(0.02, 0.28, 0.4), playerColor, { outline: 0.02, pos: [0.6, 1.8, -1.05] }));
  }

  // Sofőr
  const torso = part(CAP(0.34, 0.35), c.accent, { pos: [0, 1.05, -0.35] });
  body.add(torso);
  const head = buildHead(character.id, c);
  head.position.set(0, 1.75, -0.3);
  body.add(head);
  for (const x of [-0.28, 0.28]) body.add(part(CAP(0.08, 0.4), c.accent, { outline: 0.02, pos: [x, 1.05, 0.05], rot: [1.2, 0, 0] }));
  body.add(part(TOR(0.22, 0.05), '#0f172a', { outline: 0, pos: [0, 1.05, 0.32], rot: [-0.6, 0, 0] }));

  // Kövér kerekek
  const tyreGeo = C(0.42, 0.42, 0.46, 18).rotateZ(Math.PI / 2);
  const hubGeo = C(0.2, 0.2, 0.48, 10).rotateZ(Math.PI / 2);
  const wheels = [];
  for (const [x, z, front] of [[-0.95, 0.9, true], [0.95, 0.9, true], [-1.0, -0.85, false], [1.0, -0.85, false]]) {
    const pivot = new THREE.Group();
    pivot.position.set(x, 0.42, z);
    const w = part(tyreGeo, '#1f2937', { outline: 0.05 });
    w.add(new THREE.Mesh(hubGeo, toon(c.accent)));
    if (!front) w.scale.set(1.15, 1.08, 1.08);
    pivot.add(w);
    tilt.add(pivot);
    wheels.push({ pivot, w, front });
  }

  // Boost-láng a kipufogónál
  const flame = new THREE.Group();
  const outer = new THREE.Mesh(CONE(0.28, 1.2, 10), new THREE.MeshBasicMaterial({ color: '#f97316', transparent: true, opacity: 0.85 }));
  const inner = new THREE.Mesh(CONE(0.15, 0.8, 10), new THREE.MeshBasicMaterial({ color: '#fde047' }));
  outer.rotation.x = inner.rotation.x = -Math.PI / 2;
  outer.position.z = -0.6; inner.position.z = -0.4;
  flame.add(outer, inner);
  flame.position.set(0, 0.6, -1.6);
  flame.visible = false;
  body.add(flame);

  bakeGroup(body, [flame]);

  // Árnyékfolt
  const blobCv = document.createElement('canvas');
  blobCv.width = blobCv.height = 64;
  const g2 = blobCv.getContext('2d');
  const grad = g2.createRadialGradient(32, 32, 4, 32, 32, 30);
  grad.addColorStop(0, 'rgba(15,23,42,0.5)');
  grad.addColorStop(1, 'rgba(15,23,42,0)');
  g2.fillStyle = grad;
  g2.fillRect(0, 0, 64, 64);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 3.6),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(blobCv), transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.05;
  root.add(shadow);

  let spin = 0, yaw = 0, squash = 0, t = 0;
  function update(state, dt, groundY) {
    t += dt;
    for (const wh of wheels) if (wh.front) wh.pivot.rotation.y = -state.steer * 0.45;
    spin += (state.forwardOnTrack >= 0 ? 1 : -1) * state.speed * dt / 0.42;
    for (const wh of wheels) wh.w.rotation.x = spin;
    // Drift: látványos befordulás; pördülés: körbeforog
    const targetYaw = -state.drifting * 0.42;
    yaw += (targetYaw - yaw) * (1 - Math.exp(-10 * dt));
    tilt.rotation.y = yaw + (state.spin > 0 ? state.spinAngle : 0);
    // Rugózás és összenyomódás leérkezéskor
    squash *= Math.exp(-8 * dt);
    const bob = Math.sin(t * 18) * 0.015 * Math.min(1, state.speed / 10);
    body.position.y = bob - squash * 0.15;
    body.scale.set(1 + squash * 0.12, 1 - squash * 0.18, 1 + squash * 0.12);
    flame.visible = state.boostTime > 0;
    if (flame.visible) flame.scale.setScalar(0.8 + Math.random() * 0.4 + (state.boostMult > 1.4 ? 0.3 : 0));
    // Az árnyék a talajon marad ugrás közben is
    shadow.position.y = (groundY ?? state.y) - state.y + 0.05;
    const air = Math.max(0, state.y - (groundY ?? state.y));
    shadow.scale.setScalar(Math.max(0.4, 1 - air * 0.2));
  }
  const land = strength => { squash = Math.min(1, squash + strength); };

  return { root, tilt, body, update, land, wheels };
}
