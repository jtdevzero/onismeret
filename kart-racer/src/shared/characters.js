// A versenyzők egy virtuális neonvilágban, gamer-névvel és foglalkozással: tíz szörny-sofőr
// (Quaternius, CC0) a saját kartjainkban, plusz öt űrkadét a Kenney Car Kit (CC0) kész modelljeivel.
// A statok az alapparaméterek szorzói. A host (modellek, fizika) és a telefon (választó) is ezt használja.
// colors: body = karosszéria, accent = második szín, skin = bunda/bőr, extra = neonfény

export const CHARACTERS = [
  // Szörny-sofőrök: Quaternius (CC0) animált figurái a saját neon kartjainkban
  { id: 'nyx', name: 'Neon Nyx', tagline: 'hacker cica', weightClass: 'könnyű', driver: 'quaternius/Cat.gltf',
    stats: { speed: 0.96, accel: 1.1, grip: 1.05, weight: 0.8 },
    colors: { body: '#7c3aed', accent: '#0f172a', skin: '#1e1b4b', extra: '#f0abfc' } },
  { id: 'byte', name: 'Byte Béla', tagline: 'kiborg rendőrkutya', weightClass: 'nehéz', driver: 'quaternius/Dog.gltf',
    stats: { speed: 1.05, accel: 0.9, grip: 0.94, weight: 1.3 },
    colors: { body: '#1e3a8a', accent: '#f8fafc', skin: '#a8a29e', extra: '#ef4444' } },
  { id: 'ninja', name: 'Kód-Nindzsa', tagline: 'titkos csomagkézbesítő', weightClass: 'könnyű', driver: 'quaternius/Ninja.gltf',
    stats: { speed: 0.97, accel: 1.09, grip: 1.06, weight: 0.8 },
    colors: { body: '#111827', accent: '#334155', skin: '#111827', extra: '#a3e635' } },
  { id: 'capa', name: 'Turbó Cápa', tagline: 'tengeri mentőkapitány', weightClass: 'közepes', driver: 'quaternius/Fish.gltf',
    stats: { speed: 1.02, accel: 1.0, grip: 0.98, weight: 1.0 },
    colors: { body: '#0e7490', accent: '#f8fafc', skin: '#22d3ee', extra: '#22d3ee' } },
  { id: 'glitch', name: 'Glitch', tagline: 'szökött hibakód', weightClass: 'könnyű', driver: 'quaternius/PinkBlob.gltf',
    stats: { speed: 0.96, accel: 1.08, grip: 1.05, weight: 0.8 },
    colors: { body: '#db2777', accent: '#1f2937', skin: '#f472b6', extra: '#f0abfc' } },
  { id: 'zorg', name: 'Zorg kapitány', tagline: 'csillagközi tesztpilóta', weightClass: 'közepes', driver: 'quaternius/Alien.gltf',
    stats: { speed: 1.01, accel: 0.99, grip: 1.0, weight: 1.0 },
    colors: { body: '#cbd5e1', accent: '#1d4ed8', skin: '#a3e635', extra: '#60a5fa' } },
  { id: 'bitmagus', name: 'Bitmágus', tagline: 'a Szürke Konzorcium főmágusa, az örök rivális', weightClass: 'nehéz', driver: 'quaternius/Wizard.gltf',
    stats: { speed: 1.06, accel: 0.88, grip: 0.95, weight: 1.3 },
    colors: { body: '#1e1b4b', accent: '#475569', skin: '#7c3aed', extra: '#4ade80' } },
  { id: 'jeti', name: 'Jeti Józsi', tagline: 'hegyimentő', weightClass: 'nehéz', driver: 'quaternius/Yeti.gltf',
    stats: { speed: 1.04, accel: 0.91, grip: 0.96, weight: 1.28 },
    colors: { body: '#e0f2fe', accent: '#0369a1', skin: '#f8fafc', extra: '#38bdf8' } },
  { id: 'tyuk', name: 'Turbó Tyúk', tagline: 'expresszfutár', weightClass: 'könnyű', driver: 'quaternius/Chicken.gltf',
    stats: { speed: 0.96, accel: 1.1, grip: 1.04, weight: 0.8 },
    colors: { body: '#facc15', accent: '#dc2626', skin: '#f8fafc', extra: '#fde047' } },
  { id: 'ork', name: 'Ork Oszkár', tagline: 'kidobóember a Neon Clubban', weightClass: 'közepes', driver: 'quaternius/Orc.gltf',
    stats: { speed: 1.02, accel: 0.98, grip: 0.99, weight: 1.1 },
    colors: { body: '#166534', accent: '#1f2937', skin: '#65a30d', extra: '#a3e635' } },
  // Űrkadétok: a Kenney Car Kit (CC0) kész kart-modelljei, saját nevekkel és szerepekkel
  { id: 'trix', name: 'Trix', tagline: 'háromszemű űrnavigátor', weightClass: 'könnyű', model: 'kenney/kart-oobi.glb',
    stats: { speed: 0.97, accel: 1.08, grip: 1.05, weight: 0.85 },
    colors: { body: '#a78bfa', accent: '#e0e7ff', skin: '#a78bfa', extra: '#c4b5fd' } },
  { id: 'kuklo', name: 'Küklo', tagline: 'egyszemű tesztpilóta-kadét', weightClass: 'közepes', model: 'kenney/kart-oodi.glb',
    stats: { speed: 1.0, accel: 1.0, grip: 1.02, weight: 1.0 },
    colors: { body: '#fb7185', accent: '#e0e7ff', skin: '#fb7185', extra: '#fda4af' } },
  { id: 'kacsi', name: 'Kacsi', tagline: 'kacsintó kommunikációs tiszt', weightClass: 'könnyű', model: 'kenney/kart-ooli.glb',
    stats: { speed: 0.96, accel: 1.1, grip: 1.04, weight: 0.8 },
    colors: { body: '#fbbf24', accent: '#e0e7ff', skin: '#fbbf24', extra: '#fde68a' } },
  { id: 'menta', name: 'Menta', tagline: 'mindent megjavító űrszerelő', weightClass: 'közepes', model: 'kenney/kart-oopi.glb',
    stats: { speed: 1.01, accel: 0.99, grip: 1.0, weight: 1.0 },
    colors: { body: '#34d399', accent: '#e0e7ff', skin: '#34d399', extra: '#6ee7b7' } },
  { id: 'asz', name: 'Ász', tagline: 'az űrflotta legendás ásza', weightClass: 'nehéz', model: 'kenney/kart-oozi.glb',
    stats: { speed: 1.05, accel: 0.9, grip: 0.95, weight: 1.25 },
    colors: { body: '#fdba74', accent: '#e0e7ff', skin: '#fdba74', extra: '#fb923c' } },
];

export const PLAYER_COLORS = ['#22d3ee', '#f472b6', '#a3e635', '#facc15'];

export const characterById = id => CHARACTERS.find(c => c.id === id) || CHARACTERS[0];
