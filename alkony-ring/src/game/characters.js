// Az Alkony-ring versenyzői: saját nevű figurák CC0 modellekkel (Quaternius szörnyek a saját kartjainkban,
// és a Kenney Car Kit kész kartjai). A statok az alapparaméterek szorzói.
// colors: body = karosszéria, accent = második szín, skin = bunda/bőr, extra = fénycsík

export const CHARACTERS = [
  { id: 'nyx', name: 'Neon Nyx', tagline: 'hacker cica', weightClass: 'könnyű', driver: 'quaternius/Cat.gltf',
    stats: { speed: 0.96, accel: 1.1, grip: 1.05, weight: 0.8 },
    colors: { body: '#7c3aed', accent: '#0f172a', skin: '#1e1b4b', extra: '#f0abfc' } },
  { id: 'byte', name: 'Byte Béla', tagline: 'kiborg rendőrkutya', weightClass: 'nehéz', driver: 'quaternius/Dog.gltf',
    stats: { speed: 1.05, accel: 0.9, grip: 0.94, weight: 1.3 },
    colors: { body: '#1e3a8a', accent: '#f8fafc', skin: '#a8a29e', extra: '#ef4444' } },
  { id: 'capa', name: 'Turbó Cápa', tagline: 'tengeri mentőkapitány', weightClass: 'közepes', driver: 'quaternius/Fish.gltf',
    stats: { speed: 1.02, accel: 1.0, grip: 0.98, weight: 1.0 },
    colors: { body: '#0e7490', accent: '#f8fafc', skin: '#22d3ee', extra: '#22d3ee' } },
  { id: 'zorg', name: 'Zorg kapitány', tagline: 'csillagközi tesztpilóta', weightClass: 'közepes', driver: 'quaternius/Alien.gltf',
    stats: { speed: 1.01, accel: 0.99, grip: 1.0, weight: 1.0 },
    colors: { body: '#cbd5e1', accent: '#1d4ed8', skin: '#a3e635', extra: '#60a5fa' } },
  { id: 'tyuk', name: 'Turbó Tyúk', tagline: 'expresszfutár', weightClass: 'könnyű', driver: 'quaternius/Chicken.gltf',
    stats: { speed: 0.96, accel: 1.1, grip: 1.04, weight: 0.8 },
    colors: { body: '#facc15', accent: '#dc2626', skin: '#f8fafc', extra: '#fde047' } },
  { id: 'ork', name: 'Ork Oszkár', tagline: 'kidobóember a Neon Clubban', weightClass: 'közepes', driver: 'quaternius/Orc.gltf',
    stats: { speed: 1.02, accel: 0.98, grip: 0.99, weight: 1.1 },
    colors: { body: '#166534', accent: '#1f2937', skin: '#65a30d', extra: '#a3e635' } },
  { id: 'trix', name: 'Trix', tagline: 'háromszemű űrnavigátor', weightClass: 'könnyű', model: 'kenney/kart-oobi.glb',
    stats: { speed: 0.97, accel: 1.08, grip: 1.05, weight: 0.85 },
    colors: { body: '#a78bfa', accent: '#e0e7ff', skin: '#a78bfa', extra: '#c4b5fd' } },
  { id: 'asz', name: 'Ász', tagline: 'az űrflotta legendás ásza', weightClass: 'nehéz', model: 'kenney/kart-oozi.glb',
    stats: { speed: 1.05, accel: 0.9, grip: 0.95, weight: 1.25 },
    colors: { body: '#fdba74', accent: '#e0e7ff', skin: '#fdba74', extra: '#fb923c' } },
];

export const characterById = id => CHARACTERS.find(c => c.id === id) || CHARACTERS[0];
