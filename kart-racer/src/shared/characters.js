// A Turbó Brigád: nyolc saját karakter. A statok az alapparaméterek szorzói.
// A host (modellek, fizika) és a telefon (karakterválasztó) is ezt használja.

export const CHARACTERS = [
  { id: 'rezi', name: 'Rézi mama', tagline: 'nyugdíjas rallylegenda', weightClass: 'közepes',
    stats: { speed: 1.0, accel: 1.0, grip: 1.02, weight: 1.0 },
    colors: { body: '#f4b400', accent: '#9f1239', skin: '#f2c9a5', extra: '#7c3aed' } },
  { id: 'bundas', name: 'Bundás', tagline: 'kuvasz ételfutár', weightClass: 'könnyű',
    stats: { speed: 0.96, accel: 1.1, grip: 1.05, weight: 0.8 },
    colors: { body: '#f8fafc', accent: '#dc2626', skin: '#fffbeb', extra: '#0ea5e9' } },
  { id: 'neon', name: 'Neon', tagline: 'axolotl DJ', weightClass: 'könnyű',
    stats: { speed: 0.97, accel: 1.08, grip: 1.04, weight: 0.8 },
    colors: { body: '#db2777', accent: '#7c3aed', skin: '#fbcfe8', extra: '#22d3ee' } },
  { id: 'hekk', name: 'Hekk', tagline: 'hacker mosómedve', weightClass: 'könnyű',
    stats: { speed: 0.96, accel: 1.09, grip: 1.06, weight: 0.8 },
    colors: { body: '#16a34a', accent: '#0f172a', skin: '#9ca3af', extra: '#4ade80' } },
  { id: 'csavar', name: 'Csavar', tagline: 'robotmacska szerelő', weightClass: 'közepes',
    stats: { speed: 1.01, accel: 0.99, grip: 1.0, weight: 1.0 },
    colors: { body: '#2563eb', accent: '#cbd5e1', skin: '#94a3b8', extra: '#facc15' } },
  { id: 'paprika', name: 'Paprika', tagline: 'csilipaprika-szellem', weightClass: 'közepes',
    stats: { speed: 1.02, accel: 1.0, grip: 0.97, weight: 1.0 },
    colors: { body: '#dc2626', accent: '#f97316', skin: '#ef4444', extra: '#16a34a' } },
  { id: 'marcsi', name: 'Mamut Marcsi', tagline: 'gyapjas mamut építőmunkás', weightClass: 'nehéz',
    stats: { speed: 1.05, accel: 0.9, grip: 0.94, weight: 1.3 },
    colors: { body: '#f97316', accent: '#facc15', skin: '#92400e', extra: '#f8fafc' } },
  { id: 'baro', name: 'Báró Füst', tagline: 'rozmár iparbáró, az örök rivális', weightClass: 'nehéz',
    stats: { speed: 1.06, accel: 0.88, grip: 0.95, weight: 1.3 },
    colors: { body: '#111827', accent: '#d4a72c', skin: '#a8a29e', extra: '#f8fafc' } },
];

export const PLAYER_COLORS = ['#1d4ed8', '#dc2626', '#16a34a', '#d4a72c'];

export const characterById = id => CHARACTERS.find(c => c.id === id) || CHARACTERS[0];
