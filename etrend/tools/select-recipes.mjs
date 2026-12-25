#!/usr/bin/env node
// A receptkatalógus szűkítése: eldönti, mely receptek legyenek elrejtve (semmit nem töröl).
//   node etrend/tools/select-recipes.mjs        → data/hidden-recipes.json és docs/RECEPT-SZUKITES.md
//   node etrend/tools/select-recipes.mjs --off  → üres rejtett lista (a teljes katalógus visszaáll)
// Ugyanarra az adatra mindig ugyanazt adja. A makrók az alapanyagokból számolódnak (js/core/nutrition.js).
import { readFileSync, writeFileSync } from 'node:fs';
import { macrosOf } from '../js/core/nutrition.js';
import { violations, emptyProfile } from '../js/core/filters.js';
import { CUISINES } from '../js/core/cuisines.js';
import { SLOTS, SLOT_NAMES } from '../js/core/plan.js';

const root = new URL('../', import.meta.url);
const load = (f) => JSON.parse(readFileSync(new URL(f, root), 'utf8'));
const save = (f, text) => writeFileSync(new URL(f, root), text);

export const RULES = {
  target: 260, // ennyi receptig töltjük fel a listát
  templateStep: 10, // ennyi receptben ismétlődő lépés = sablonos recept
  perFamily: 2, // konyha + fő fehérjeforrás + ételtípus szerint legfeljebb ennyi
  similar: 0.6, // ennél nagyobb alapanyag-átfedés = közel azonos recept
  cuisineFloor: 8, // konyhánként ennyi recept, ha a források engedik
  breakfastFloor: 30,
  fit: { main: { p: 25, c: 40 }, breakfast: { p: 18, c: 40 }, snack: { p: 10, c: 25 } },
  relaxed: { main: { p: 18, c: 50 }, breakfast: { p: 15, c: 50 }, snack: { p: 5, c: 30 } },
  veganFloor: 40, // ennyi vegán recept látszódjon, ha a források engedik
  // Növényi alapanyagokból a fenti fehérjehatár ritkán teljesül, ezért a vegán feltöltésnek saját határa van.
  vegan: { main: { p: 13, c: 50 }, breakfast: { p: 13, c: 50 }, snack: { p: 3, c: 50 } },
  veganSnackKcal: 600, // ennél nagyobb adag nem hihető snacknek
};

const kind = (r) => (r.meals.some((m) => m === 'ebed' || m === 'vacsora') ? 'main' : r.meals.includes('reggeli') ? 'breakfast' : 'snack');
const FORMS = /leves|saláta|omlett|curry|taco|wrap|tekercs|nyárs|rakott|lepény|palacsinta|kása|krém|pohár|szósz|mártogató|falat|ragu|tál|serpenyő/;

export function select(recipes, baseIds, ingredients, rules = RULES) {
  const ing = Object.fromEntries(ingredients.map((i) => [i.id, i]));
  const mac = new Map(recipes.map((r) => [r.id, macrosOf(r.items, ing)]));
  const uses = new Map();
  for (const r of recipes) for (const s of new Set(r.steps)) uses.set(s, (uses.get(s) || 0) + 1);
  const templated = (r) => r.steps.some((s) => uses.get(s) >= rules.templateStep);
  const media = (r) => Boolean(r.img) || /watch\?v=/.test(r.video?.url || '');
  const fits = (r, set) => { const m = mac.get(r.id), f = set[kind(r)]; return m.p >= f.p && m.c <= f.c; };
  const protein = (r) => [...r.items].sort((a, b) => ing[b[0]].p * b[1] - ing[a[0]].p * a[1])[0][0];
  const family = (r) => `${r.cuisine}|${protein(r)}|${r.name.toLocaleLowerCase('hu').match(FORMS)?.[0] || r.id}`;
  const overlap = (a, b) => { const x = new Set(a.items.map(([i]) => i)), y = b.items.map(([i]) => i), both = y.filter((i) => x.has(i)).length; return both / (x.size + y.length - both); };
  const score = (r) => { const m = mac.get(r.id); return (m.p * 4) / m.kcal - m.c / 200; };

  const kept = new Map(), families = new Map();
  const keep = (r, why) => { kept.set(r.id, why); const k = family(r); families.set(k, (families.get(k) || 0) + 1); };
  const free = (r) => !kept.has(r.id) && !templated(r) && (families.get(family(r)) || 0) < rules.perFamily
    && !recipes.some((o) => kept.has(o.id) && o.cuisine === r.cuisine && overlap(r, o) >= rules.similar);
  const count = (test) => recipes.filter((r) => kept.has(r.id) && test(r)).length;
  const best = (test, set) => recipes.filter((r) => free(r) && fits(r, set) && test(r)).sort((a, b) => score(b) - score(a) || a.id.localeCompare(b.id))[0];

  // 1. A kézzel gondozott alapgyűjtemény, ha van fotója vagy konkrét videója.
  for (const r of recipes) if (baseIds.has(r.id) && media(r) && !templated(r)) keep(r, 'alap');
  // 2. A bővítmény fotós receptjei, ha nem sablonosak és beleférnek a lazább makróhatárba.
  for (const r of recipes) if (media(r) && free(r) && fits(r, rules.relaxed)) keep(r, 'fotó');
  // 3. Reggeli-lefedettség.
  while (count((r) => r.meals.includes('reggeli')) < rules.breakfastFloor) {
    const r = best((x) => x.meals.includes('reggeli'), rules.fit);
    if (!r) break;
    keep(r, 'reggeli');
  }
  // 4. Feltöltés konyhánként kiegyenlítve: mindig a legkevésbé képviselt konyha kap egy receptet.
  const exhausted = new Set();
  const next = () => Object.keys(CUISINES).filter((c) => !exhausted.has(c)).map((c) => ({ c, n: count((r) => r.cuisine === c) })).sort((a, b) => a.n - b.n || a.c.localeCompare(b.c))[0];
  for (let q = next(); q && (kept.size < rules.target || q.n < rules.cuisineFloor); q = next()) {
    const own = (r) => r.cuisine === q.c;
    const r = best(own, rules.fit) || (q.n < rules.cuisineFloor ? best(own, rules.relaxed) : null);
    if (r) keep(r, 'feltöltés');
    else exhausted.add(q.c);
  }
  // 5. Vegán-lefedettség: a fentieken felül, a már látszó recepteket nem érinti. Önálló mártás, öntet nem számít fogásnak.
  const vegan = (r) => violations(r, { ...emptyProfile(), diets: ['vegan'] }, ing).length === 0;
  const dish = (r) => !r.id.startsWith('sauce-') && (kind(r) !== 'snack' || mac.get(r.id).kcal <= rules.veganSnackKcal);
  while (count(vegan) < rules.veganFloor) {
    const test = (x) => vegan(x) && dish(x);
    // Előbb a szigorúbb (általános) határon belüliek, aztán a vegán határ; mindkettőben a fotósak elöl.
    const r = best((x) => test(x) && media(x), rules.relaxed) || best(test, rules.relaxed)
      || best((x) => test(x) && media(x), rules.vegan) || best(test, rules.vegan);
    if (!r) break;
    keep(r, 'vegán');
  }
  return { kept, hidden: recipes.filter((r) => !kept.has(r.id)).map((r) => r.id), templated: recipes.filter(templated).length, media, vegan: recipes.filter(vegan), veganKept: recipes.filter((r) => kept.has(r.id) && vegan(r)) };
}

function report(recipes, ingredients, { kept, hidden, templated, media, vegan, veganKept }) {
  const shown = recipes.filter((r) => kept.has(r.id));
  const n = (list, test) => list.filter(test).length;
  const row = (label, test) => `| ${label} | ${n(recipes, test)} | ${n(shown, test)} |`;
  const table = (head, rows) => [`| ${head} | Előtte | Utána |`, '|---|---:|---:|', ...rows].join('\n');
  const cuisines = Object.entries(CUISINES).sort((a, b) => a[1].name.localeCompare(b[1].name, 'hu'));
  return `# Receptkatalógus szűkítése

*Generált fájl: \`node etrend/tools/select-recipes.mjs\`. Ne szerkeszd kézzel.*

## Mi történt

A ${recipes.length} receptből **${shown.length} látszik**, ${hidden.length} rejtett. Adat nem törlődött. A rejtett receptek kimaradnak a böngészésből, keresésből, ajánlásokból, az automatikus tervből és a darabszámokból, de a tervben, kedvencek között, naplóban, szakácskönyvben, mentett országmenüben vagy megosztott \`#/recept/<azonosító>\` linken szereplő recept továbbra is megnyílik.

## Kritériumok

1. **Sablonos recept rejtve.** Sablonos, amelynek bármelyik lépése legalább ${RULES.templateStep} receptben szó szerint ismétlődik (${templated} ilyen).
2. **Alapgyűjtemény** (\`data/recipes.json\`): marad, ha van fotója vagy konkrét YouTube-videója.
3. **Fotós bővítmény-receptek:** maradnak, ha a lazább makróhatárba beleférnek.
4. **Feltöltés** kb. ${RULES.target} receptig, a legkevésbé képviselt konyhától kezdve; reggeliből legalább ${RULES.breakfastFloor}, konyhánként legalább ${RULES.cuisineFloor}, ha a források engedik.
5. **Vegán feltöltés** (a fentieken felül): legalább ${RULES.veganFloor} vegán receptig. Csak nem sablonos fogás (önálló mártás, öntet nem; snacknél legfeljebb ${RULES.veganSnackKcal} kcal). Előbb a lazább határon belüliek, utána a vegán határ; mindkettőben a fotósak elöl.
6. **Ismétlődés ellen:** konyha + fő fehérjeforrás + ételtípus szerint legfeljebb ${RULES.perFamily}; azonos konyhán belül ${RULES.similar * 100}% feletti alapanyag-átfedés kizárva (az alapgyűjteményre ez nem vonatkozik).

| Makróhatár adagonként (fehérje legalább / szénhidrát legfeljebb) | Ebéd, vacsora | Reggeli | Snack |
|---|---|---|---|
| Szigorú (feltöltés) | ${['main', 'breakfast', 'snack'].map((k) => `${RULES.fit[k].p} g / ${RULES.fit[k].c} g`).join(' | ')} |
| Lazább (fotós, illetve kevés receptű konyha) | ${['main', 'breakfast', 'snack'].map((k) => `${RULES.relaxed[k].p} g / ${RULES.relaxed[k].c} g`).join(' | ')} |
| Vegán feltöltés | ${['main', 'breakfast', 'snack'].map((k) => `${RULES.vegan[k].p} g / ${RULES.vegan[k].c} g`).join(' | ')} |

Az alapgyűjtemény receptjeire a saját, régebbi határ érvényes (45 g szénhidrát alatt), ezért a fenti táblázatnál lazább is lehet. A makrókat a szkript az alapanyagokból számolja.

## Gyenge pontok

- A látható ${shown.length} receptből ${n(shown, (r) => !media(r))} darabnak **nincs sem fotója, sem konkrét videója**. A „csak fotós vagy videós” szabállyal ${n(recipes, media)} recept maradt volna, ami a kért 200–300 alatt van. Ezek az elsők, amelyekhez fotó kellene.
- Vegán: ${vegan.length} receptből ${veganKept.length} látszik (reggeli: ${n(veganKept, (r) => r.meals.includes('reggeli'))}); közülük ${n(veganKept, (r) => !media(r))} fotó és videó nélkül. ${veganKept.length < RULES.veganFloor ? `A kért ${RULES.veganFloor} nem érhető el nem sablonos receptekből.` : `A vegán feltöltés alacsonyabb fehérjehatárral dolgozik, így nem mind jut be az automatikus heti tervbe.`}
- A sablonszűrés csak a szó szerint ismétlődő lépéseket látja; a kézzel átfogalmazott variánsokat nem.
- A megmaradt recepteket nem főzte meg és nem lektorálta ember; a szűrés gépi szempontokon alapul.

## Visszaállítás

- Minden recept: \`node etrend/tools/select-recipes.mjs --off\` (vagy a \`data/hidden-recipes.json\` tartalma \`[]\`), majd \`python3 etrend/build.py\`.
- Egy recept: töröld az azonosítóját a \`data/hidden-recipes.json\` fájlból, majd build. A szkript újrafuttatása felülírja a kézi módosítást.
- Új fotók után a szkript újrafuttatása a fotós recepteket visszaveheti. Az újonnan felvett recept addig látszik, amíg a szkript el nem rejti.

## Darabszámok konyhánként

${table('Konyha', cuisines.map(([id, c]) => row(c.name, (r) => r.cuisine === id)))}

## Darabszámok étkezésenként

Egy recept több étkezéshez is tartozhat.

${table('Étkezés', [...SLOTS.map((s) => row(SLOT_NAMES[s], (r) => r.meals.includes(s))), row('**Összes recept**', () => true), row('Vegán', (r) => vegan.includes(r)), row('Fotós', (r) => Boolean(r.img))])}

## A megmaradt receptek

${cuisines.map(([id, c]) => { const own = shown.filter((r) => r.cuisine === id).map((r) => r.name).sort((a, b) => a.localeCompare(b, 'hu')); return `### ${c.name} (${own.length})\n\n${own.map((x) => `- ${x}`).join('\n')}`; }).join('\n\n')}
`;
}

if (process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href) {
  if (process.argv.includes('--off')) {
    save('data/hidden-recipes.json', '[]\n');
    console.log('A rejtett lista üres: a teljes katalógus látszik.');
  } else {
    const base = load('data/recipes.json'), extra = load('data/recipes-extra.json'), ingredients = load('data/ingredients.json');
    const recipes = [...base, ...extra.filter((r) => !base.some((b) => b.id === r.id))];
    const result = select(recipes, new Set(base.map((r) => r.id)), ingredients);
    save('data/hidden-recipes.json', JSON.stringify(result.hidden, null, 0).replaceAll('","', '",\n"') + '\n');
    save('docs/RECEPT-SZUKITES.md', report(recipes, ingredients, result));
    console.log(`látható: ${result.kept.size}, rejtett: ${result.hidden.length}`);
    console.log(Object.entries([...result.kept.values()].reduce((o, w) => ({ ...o, [w]: (o[w] || 0) + 1 }), {})).join(' '));
  }
}
