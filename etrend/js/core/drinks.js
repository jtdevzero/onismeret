// Italajánló: konyha és fő alapanyag szerint egy alkoholmentes és egy alkoholos javaslat.
// Tájékoztató ízpárosítás; a kalória- és szénhidrátértékek hozzávetőlegesek.
const NA = {
  magyar: 'Szódavíz citromkarikával', olasz: 'Szénsavas ásványvíz citrommal, utána eszpresszó', gorog: 'Jeges víz citrommal és mentával',
  spanyol: 'Szénsavas víz narancshéjjal', francia: 'Szénsavas ásványvíz', nemet: 'Alkoholmentes búzasör (kb. 12 g szénhidrát / 3 dl)',
  brit: 'Fekete tea egy kevés tejjel', sved: 'Víz uborkával és kaporral', torok: 'Ayran (sós joghurtital)', libanoni: 'Mentás limonádé cukor nélkül',
  izraeli: 'Mentatea cukor nélkül', marokkoi: 'Marokkói mentatea cukor nélkül', indiai: 'Sós lassi vagy masala tea cukor nélkül',
  kinai: 'Jázmintea', japan: 'Zöld tea (sencha)', thai: 'Jeges citromfűtea cukor nélkül', koreai: 'Árpatea (borica-csa)', vietnami: 'Jeges zöld tea lime-mal',
  mexikoi: 'Szénsavas víz lime-mal és csipet sóval', amerikai: 'Jeges tea cukor nélkül', peru: 'Lime-os szénsavas víz', brazil: 'Jeges maté tea',
  fitnesz: 'Víz vagy cukrozatlan zöld tea',
};
const ALC = {
  magyar: 'Száraz fröccs olaszrizlingből', olasz: 'Száraz olasz vörös, például chianti', gorog: 'Száraz görög fehér (assyrtiko)',
  spanyol: 'Száraz cava vagy fino sherry', francia: 'Száraz francia fehér, például chablis', nemet: 'Száraz rizling', brit: 'Száraz almabor (cider brut)',
  sved: 'Egy kupica hideg akvavit', torok: 'Száraz rozé', libanoni: 'Száraz libanoni rozé', izraeli: 'Száraz rozé', marokkoi: 'Száraz rozé',
  indiai: 'Félszáraz helyett száraz rizling, jól bírja a fűszert', kinai: 'Száraz rizling', japan: 'Száraz szaké (1 dl kb. 130 kcal)',
  thai: 'Száraz rizling vagy világos lager', koreai: 'Szodzsu szódával', vietnami: 'Világos lager (3 dl kb. 10 g szénhidrát)',
  mexikoi: 'Tequila szódával és lime-mal (ranch water)', amerikai: 'Száraz kaliforniai zinfandel', peru: 'Pisco szódával és lime-mal', brazil: 'Száraz pezsgő',
  fitnesz: 'Inkább hagyd ki; ha mégis, egy pohár száraz fehér',
};

/** @returns {{na:string, alc:string|null, note:string}} */
export function drinkFor(recipe, ing) {
  const c = recipe.cuisine in NA ? recipe.cuisine : 'fitnesz';
  const flags = new Set(recipe.items.flatMap(([id]) => ing[id]?.flags || []));
  const morning = recipe.meals.every((m) => m === 'reggeli' || m === 'snack');
  if (morning) return { na: recipe.meals.includes('reggeli') ? 'Feketekávé vagy cukrozatlan tea' : NA[c], alc: null, note: 'Reggelihez és nasihoz nem ajánlunk alkoholt.' };
  let alc = ALC[c];
  if (['magyar', 'fitnesz', 'amerikai', 'olasz', 'francia'].includes(c)) {
    if (flags.has('fish')) alc = 'Száraz fehér, például furmint vagy sauvignon blanc';
    else if (flags.has('redmeat')) alc = 'Száraz vörös, például kékfrankos vagy cabernet franc';
  }
  return { na: NA[c], alc, note: 'Egy deci száraz bor kb. 70–85 kcal és 1–2 g szénhidrát; az alkohol kalóriája a napi keretbe számít.' };
}

/** Konkrét italreceptek a Bárból. A régi, szöveges ajánló továbbra is használható. */
export function catalogPairings(recipe, ing, drinks) {
  const morning = recipe.meals.every((meal) => meal === 'reggeli' || meal === 'snack');
  const items = recipe.items.map(([id]) => id);
  const flags = new Set(items.flatMap((id) => ing[id]?.flags || []));
  const spicy = flags.has('spicy') || items.includes('curry');
  const bright = flags.has('fish') || items.includes('garnela') || items.includes('citromle') || items.includes('limele');
  const catalogue = new Map(drinks.map((drink) => [drink.id, drink]));
  const pick = (kind, preferred) => preferred.map((id) => catalogue.get(id)).find((drink) => drink?.kind === kind) || drinks.find((drink) => drink.kind === kind);
  const nonAlcoholic = recipe.tags?.includes('desszert') ? ['barackos-jeges-tea', 'hibiszkuszos-fizz']
    : morning && recipe.meals.includes('reggeli') ? ['jeges-proteinkave', 'barackos-jeges-tea']
      : spicy ? ['uborkas-kapros-tonik', 'virgin-mojito']
        : bright ? ['gyomberes-szoda', 'rozmaringos-grepfrut-szoda']
          : ['hibiszkuszos-fizz', 'uborkas-limonade'];
  const withAlcohol = spicy ? ['paloma', 'hugo']
    : bright ? ['tom-collins', 'gin-tonic']
      : flags.has('redmeat') ? ['americano', 'negroni']
        : ['frocs', 'aperol-spritz'];
  return [pick('mentes', nonAlcoholic), morning ? null : pick('koktel', withAlcohol)].filter(Boolean);
}
