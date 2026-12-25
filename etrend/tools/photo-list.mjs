#!/usr/bin/env node
// A látható, fotó nélküli receptek listája fontossági sorrendben, képpromptokkal → docs/FOTOLISTA.md
//   node etrend/tools/photo-list.mjs
// A promptot, a fájlnevet és az ujjlenyomatot a tools/photo-studio.py adja, így az `attach` elfogadja.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { listedRecipes } from '../js/core/catalog.js';
import { autoPlan, SLOTS, SLOT_NAMES } from '../js/core/plan.js';
import { targetsFor } from '../js/core/nutrition.js';

const root = new URL('../', import.meta.url);
const load = (f) => JSON.parse(readFileSync(new URL(f, root), 'utf8'));
const base = load('data/recipes.json');
const recipes = [...base, ...load('data/recipes-extra.json').filter((r) => !base.some((b) => b.id === r.id))];
const ing = Object.fromEntries(load('data/ingredients.json').map((i) => [i.id, i]));
const visible = listedRecipes(recipes, new Set(load('data/hidden-recipes.json')));

// „Gyakran ajánlott”: hányszor kerül be 100 automatikusan generált hétbe az alapértelmezett profillal (80 kg, 2000 kcal).
const SEEDS = 100;
const targets = targetsFor({ weight: 80, kcal: 2000, proteinPerKg: 2, carbMax: 100 });
const hits = new Map();
for (let seed = 1; seed <= SEEDS; seed++) {
  for (const day of autoPlan({ recipes: visible, ing, targets, keep: false, seed })) for (const s of SLOTS) if (day[s]) hits.set(day[s], (hits.get(day[s]) || 0) + 1);
}

const python = `
import importlib.util, json, sys
spec = importlib.util.spec_from_file_location('studio', sys.argv[1])
m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
print(json.dumps(m.collect('recipe', [], 100000), ensure_ascii=False))
`;
const jobs = new Map(JSON.parse(execFileSync(process.platform === 'win32' ? 'python' : 'python3', ['-B', '-c', python, fileURLToPath(new URL('tools/photo-studio.py', root))], { encoding: 'utf8', maxBuffer: 1 << 26 })).map((j) => [j.id, j]));

const breakfast = (r) => r.meals.includes('reggeli');
const list = visible.filter((r) => jobs.has(r.id)).sort((a, b) => breakfast(b) - breakfast(a) || (hits.get(b.id) || 0) - (hits.get(a.id) || 0) || a.name.localeCompare(b.name, 'hu'));
const blocked = visible.filter((r) => !r.img && !jobs.has(r.id));

const groups = [
  ['1. Reggelik', list.filter(breakfast)],
  ['2. Gyakran ajánlott fogások', list.filter((r) => !breakfast(r) && hits.has(r.id))],
  ['3. A többi (az alapprofil heti tervébe nem kerül be)', list.filter((r) => !breakfast(r) && !hits.has(r.id))],
];
let n = 0;
const entry = (r) => {
  const j = jobs.get(r.id);
  return `### ${++n}. ${r.name}

${r.meals.map((m) => SLOT_NAMES[m]).join(', ')} · heti tervben: ${hits.get(r.id) || 0}× · fájlnév: \`${j.file}\`

\`\`\`text
${j.prompt}
\`\`\`

\`\`\`sh
python3 etrend/tools/photo-studio.py attach --kind recipe --id ${r.id} --fingerprint ${j.fingerprint} --input KEP.jpg --alt "${r.name} tálalva" --visually-reviewed
\`\`\`
`;
};

writeFileSync(new URL('docs/FOTOLISTA.md', root), `# Fotólista

*Generált fájl: \`node etrend/tools/photo-list.mjs\`. Ne szerkeszd kézzel.*

A ${visible.length} látható receptből **${list.length}** darabnak nincs fotója (${groups.map(([, g]) => g.length).join(' + ')}, a három csoport szerint).${blocked.length ? ` További ${blocked.length} receptnél már létezik a célfájl, de nincs bekötve: ${blocked.map((r) => r.id).join(', ')}.` : ''}

Sorrend: előbb a reggelik, utána a többi fogás aszerint, hányszor kerül be ${SEEDS} automatikusan generált hétbe (alapértelmezett profil). Ez becslés, nem valós használati adat.

## Fotó csatolása lépésről lépésre

Egyszeri előkészület: Python 3, Node és ImageMagick 7 (a \`magick\` parancs) kell a gépre.

1. Válaszd ki a következő receptet a listából.
2. Készíts képet:
   - **ChatGPT-vel:** másold be a promptot a ChatGPT képgenerálójába, és töltsd le az eredeti képet (ne képernyőfotót).
   - **Saját fényképpel:** főzd meg és fotózd le. A prompt ilyenkor tálalási útmutatónak jó.
3. A kép legyen PNG, JPEG vagy WebP (iPhone HEIC-et előbb exportáld JPEG-be), legalább kb. 960 × 720 képpont, legfeljebb 20 MB, 25 megapixel és 8192 képpont oldalhossz (50 MP-es telefonfotót előbb kicsinyíts). A szkript középről 4:3-ra vágja, ezért az étel legyen középen.
4. Nézd meg a képet: a valódi hozzávalók látszanak rajta, nincs rajta idegen köret, felirat vagy vízjel.
5. A repó gyökeréből, tiszta munkafán futtasd a recept alatti parancsot. A \`KEP.jpg\` helyére a saját fájlod útvonala kerül, a \`--alt\` szövegét írd át arra, ami a képen látszik (8–180 karakter).
   - **ChatGPT-kép:** a parancs úgy jó, ahogy van; a kép AI-illusztráció jelölést kap.
   - **Saját fénykép:** tedd a végére: \`--own-photo "JT"\` (ez a név jelenik meg a kép alatt). Kihagyni nem szabad, különben a fotód AI-képként szerepel.
   - Más képgenerátor (pl. Gemini, Midjourney) képét a szkript nem tudja helyesen jelölni, ilyet egyik módon se vegyél fel.
   - Windowson \`python3\` helyett \`python\` lehet a parancs.
6. Ellenőrzés: \`python3 etrend/build.py\`, majd \`node --test etrend/tests/*.test.mjs\` és \`node etrend/tests/browser.cjs\`.
7. Nézd meg a receptkártyát és a receptoldalt, aztán commitold az adatfájlt, az \`etrend/assets/img/\` két új képét és a build kimenetét.
8. A lista frissítése: \`node etrend/tools/photo-list.mjs\`.

A szkript meglévő képet nem ír felül. Ha „source recipe changed” hibát ad, a recept azóta módosult: futtasd újra a listát, és az új parancsot használd. A \`select-recipes.mjs\` futtatása fotófelvétel után nem szükséges, és átrendezheti, mely receptek látszanak.

${groups.filter(([, g]) => g.length).map(([title, g]) => `## ${title} (${g.length})\n\n${g.map(entry).join('\n')}`).join('\n')}`);
console.log(`látható: ${visible.length}, fotó nélkül: ${list.length} (${groups.map(([, g]) => g.length).join(' + ')}), foglalt célfájl: ${blocked.length}`);
