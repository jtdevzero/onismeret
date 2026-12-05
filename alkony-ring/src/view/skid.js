// Keréknyomok drift közben: egyetlen háló, körkörösen újrahasznált négyszögekkel (egy rajzolási hívás).
import * as THREE from 'three';

export function createSkidMarks(scene, max = 700) {
  const pos = new Float32Array(max * 18);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: '#141a24', transparent: true, opacity: 0.42, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  mesh.frustumCulled = false;
  mesh.renderOrder = 1;
  scene.add(mesh);
  let next = 0;
  const last = new Map(); // kart-azonosító → előző keréknyom-pontok

  function quad(a, b, w, y) {
    const dx = b.x - a.x, dz = b.z - a.z, len = Math.hypot(dx, dz);
    if (len < 0.05 || len > 4) return;
    const nx = -dz / len * w, nz = dx / len * w, o = next * 18;
    const v = [a.x - nx, a.y + y, a.z - nz, a.x + nx, a.y + y, a.z + nz, b.x - nx, b.y + y, b.z - nz,
      a.x + nx, a.y + y, a.z + nz, b.x + nx, b.y + y, b.z + nz, b.x - nx, b.y + y, b.z - nz];
    pos.set(v, o);
    next = (next + 1) % max;
    geo.attributes.position.needsUpdate = true;
  }

  // st: kartállapot; minden képkockában hívva. Csak talajon, drift közben hagy nyomot.
  function update(id, st) {
    const active = st.drifting !== 0 && !st.airborne && st.surface !== 'grass';
    if (!active) { last.delete(id); return; }
    const fx = Math.sin(st.h), fz = Math.cos(st.h), rx = -fz, rz = fx;
    const pts = [-1, 1].map(s => ({ x: st.x - fx * 0.95 + rx * s * 1.0, y: st.y, z: st.z - fz * 0.95 + rz * s * 1.0 }));
    const prev = last.get(id);
    if (prev) { quad(prev[0], pts[0], 0.16, 0.035); quad(prev[1], pts[1], 0.16, 0.035); }
    if (!prev || Math.hypot(pts[0].x - prev[0].x, pts[0].z - prev[0].z) > 0.35) last.set(id, pts);
  }
  function clear() { pos.fill(0); geo.attributes.position.needsUpdate = true; last.clear(); next = 0; }
  return { update, clear };
}
