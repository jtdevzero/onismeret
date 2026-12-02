// Anyagok: modern, fizikai alapú (PBR) megjelenés – lakk, króm, gumi, bőr, szövet.
// A régi nevek (toon, part, addOutline) megmaradnak, hogy a többi modul változatlanul használhassa őket.
import * as THREE from 'three';

const cache = new Map();

// Általános anyag: matt-selymes felület, opcionálisan csúcsszínekkel.
export function toon(color, opts = {}) {
  const key = `std|${color}|${opts.vertexColors ? 1 : 0}|${opts.side || 0}|${opts.emissive || ''}|${opts.rough ?? ''}|${opts.metal ?? ''}`;
  if (!opts.noCache && cache.has(key)) return cache.get(key);
  const m = new THREE.MeshStandardMaterial({
    color: opts.vertexColors ? 0xffffff : color,
    vertexColors: !!opts.vertexColors,
    roughness: opts.rough ?? 0.7,
    metalness: opts.metal ?? 0,
    side: opts.side ?? THREE.FrontSide,
    emissive: opts.emissive ? new THREE.Color(opts.emissive) : new THREE.Color(0),
    map: opts.map || null,
  });
  if (!opts.noCache) cache.set(key, m);
  return m;
}

// Nevesített anyagok a kartokhoz és karakterekhez
export const MAT = {
  paint: c => cached(`paint|${c}`, () => new THREE.MeshPhysicalMaterial({ color: c, metalness: 0.25, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.08 })),
  chrome: () => cached('chrome', () => new THREE.MeshStandardMaterial({ color: '#e2e8f0', metalness: 1, roughness: 0.18 })),
  darkMetal: () => cached('darkmetal', () => new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.8, roughness: 0.35 })),
  rubber: () => cached('rubber', () => new THREE.MeshStandardMaterial({ color: '#1f2937', metalness: 0, roughness: 0.92 })),
  skin: c => cached(`skin|${c}`, () => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.55, sheen: 0.4, sheenColor: new THREE.Color('#ffffff') })),
  cloth: c => cached(`cloth|${c}`, () => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.85, sheen: 0.6, sheenColor: new THREE.Color(c).lerp(new THREE.Color('#ffffff'), 0.5) })),
  gloss: c => cached(`gloss|${c}`, () => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.15, clearcoat: 1, clearcoatRoughness: 0.05 })),
  eyeWhite: () => cached('eyewhite', () => new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.2, clearcoat: 1 })),
  glow: c => cached(`glow|${c}`, () => new THREE.MeshBasicMaterial({ color: c })),
};
function cached(key, make) { if (!cache.has(key)) cache.set(key, make()); return cache.get(key); }

// Körvonal a modern stílusban nincs; a függvény a régi hívások miatt marad.
export function addOutline(mesh) { return mesh; }

// Kényelmi: mesh létrehozása anyaggal (szín vagy kész anyag), helyzettel, forgatással, méretezéssel.
export function part(geo, colorOrMat, { pos, rot, scale } = {}) {
  const mat = colorOrMat && colorOrMat.isMaterial ? colorOrMat : toon(colorOrMat);
  const m = new THREE.Mesh(geo, mat);
  if (pos) m.position.set(...pos);
  if (rot) m.rotation.set(...rot);
  if (scale) m.scale.set(...scale);
  return m;
}
