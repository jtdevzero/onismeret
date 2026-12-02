// Rajzfilmes anyagok: lépcsős (toon) árnyalás és fekete körvonal (inverted hull).
import * as THREE from 'three';

let gradient = null;
function gradientMap() {
  if (gradient) return gradient;
  const data = new Uint8Array([90, 170, 255]);
  gradient = new THREE.DataTexture(data, data.length, 1, THREE.RedFormat);
  gradient.minFilter = gradient.magFilter = THREE.NearestFilter;
  gradient.needsUpdate = true;
  return gradient;
}

const cache = new Map();
export function toon(color, opts = {}) {
  const key = `${color}|${opts.vertexColors ? 1 : 0}|${opts.side || 0}|${opts.emissive || ''}`;
  if (!opts.noCache && cache.has(key)) return cache.get(key);
  const m = new THREE.MeshToonMaterial({
    color: opts.vertexColors ? 0xffffff : color,
    vertexColors: !!opts.vertexColors,
    gradientMap: gradientMap(),
    side: opts.side ?? THREE.FrontSide,
    emissive: opts.emissive ? new THREE.Color(opts.emissive) : new THREE.Color(0),
  });
  if (!opts.noCache) cache.set(key, m);
  return m;
}

const outlineMat = new THREE.MeshBasicMaterial({ color: 0x0f172a, side: THREE.BackSide });

// Körvonal: a mesh felnagyított, hátoldalával rajzolt fekete másolata.
export function addOutline(mesh, thickness = 0.05) {
  const o = new THREE.Mesh(mesh.geometry, outlineMat);
  mesh.geometry.computeBoundingSphere();
  const r = mesh.geometry.boundingSphere.radius || 1;
  o.scale.setScalar(1 + thickness / r);
  o.raycast = () => {};
  mesh.add(o);
  return mesh;
}

// Kényelmi: mesh létrehozása toon anyaggal és körvonallal.
export function part(geo, color, { outline = 0.05, pos, rot, scale } = {}) {
  const m = new THREE.Mesh(geo, toon(color));
  if (outline) addOutline(m, outline);
  if (pos) m.position.set(...pos);
  if (rot) m.rotation.set(...rot);
  if (scale) m.scale.set(...scale);
  return m;
}
