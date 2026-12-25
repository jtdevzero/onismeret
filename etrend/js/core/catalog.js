// Katalógusszűkítés: a `data/hidden-recipes.json` receptjei nem jelennek meg a böngészésben, keresésben,
// ajánlásokban, automatikus tervben és darabszámokban. Az adat megmarad: azonosítóval (terv, kedvenc, napló,
// mentett menü, megosztott link) minden recept továbbra is elérhető. Kiválasztás: tools/select-recipes.mjs.

/** A listázható receptek; a `keep` azonosítói (a felhasználó saját hivatkozásai) rejtve is bent maradnak. */
export function listedRecipes(recipes, hidden, keep = []) {
  const own = new Set(keep);
  return recipes.filter((r) => !hidden.has(r.id) || own.has(r.id));
}
