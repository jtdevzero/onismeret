const dessert = (recipe) => recipe.tags?.includes('desszert');
const starter = (recipe) => recipe.meals.includes('snack') && !dessert(recipe);
const main = (recipe) => recipe.meals.some((meal) => meal === 'ebed' || meal === 'vacsora') && !dessert(recipe);
const soup = (recipe) => /leves|gazpacho|pho/i.test(recipe.name);
const fish = (recipe) => main(recipe) && recipe.items.some(([id]) => /lazac|hal|garnela|pisztrang|makrela|kagylo/.test(id));
const vegetable = (recipe) => main(recipe) && !recipe.items.some(([id]) => /hus|csirke|marha|pulyka|sertes|lazac|garnela|hal|sonka/.test(id));
const morning = (recipe) => recipe.meals.includes('reggeli') && !dessert(recipe);
const street = (recipe) => recipe.id.startsWith('street-');
const tasting = [['Falatozó', starter], ['Előétel', starter], ['Leves', soup], ['Főfogás', main], ['Desszert', dessert]];

export const experiences = {
  dining: { title: 'Fine Dining Studio', intro: 'Öt vagy hét fogás szerkeszthető, vendégre méretezett tálalási sorrendben.', counts: [5, 7] },
  tasting: { title: 'Degusztációs menü', intro: 'Kisebb adagokból álló kóstolómenü. Fél adaggal indul, fogásonként azonos szorzóval.', counts: [5, 7], scale: .5 },
  brunch: { title: 'Brunch Studio', intro: 'Sós kezdés, tartalmas reggeli és édes zárás a késői reggelire.', counts: [3], courses: [['Sós falat', starter], ['Reggeli főfogás', morning], ['Édes zárás', dessert]] },
  festival: { title: 'Street Food Festival', intro: 'Három különálló állomás kis adagokkal. Állítsd össze a tálak és tekercsek kínálatát.', counts: [3], scale: .5, courses: [['Tekercsek', (r) => street(r) && r.id.includes('tekercs')], ['Tálak', (r) => street(r) && r.id.includes('tal')], ['Harmadik állomás', street]] },
  holiday: { title: 'Ünnepi menük', intro: 'Összehangolt leves, főfogás és desszert, előre méretezhető hozzávalókkal.', counts: [3], courses: [['Leves', soup], ['Ünnepi főfogás', main], ['Desszert', dessert]] },
};

export function experienceCourses(mode, count) {
  if (!Object.hasOwn(experiences, mode)) return [];
  const definition = experiences[mode];
  if (!definition.counts.includes(count)) return [];
  if (definition.courses) return definition.courses;
  if (count === 5) return tasting;
  return [...tasting.slice(0, 3), ['Hal- vagy tengeri fogás', fish], ['Zöldséges fogás', vegetable], ...tasting.slice(3)];
}

export function validExperienceMenu(mode, recipes, guests, scale, catalogue) {
  if (!Array.isArray(recipes) || new Set(recipes).size !== recipes.length
      || !Number.isInteger(guests) || guests < 1 || guests > 60
      || !Number.isFinite(scale) || scale < 0.25 || scale > 1) return false;
  const courses = experienceCourses(mode, recipes.length);
  return courses.length > 0 && recipes.every((id, i) => Object.hasOwn(catalogue, id) && courses[i][1](catalogue[id]));
}
