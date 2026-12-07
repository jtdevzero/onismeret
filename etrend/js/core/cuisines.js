// Konyhák: név és zászló (emoji). A receptek `cuisine` mezője ezekre hivatkozik.
export const CUISINES = {
  magyar: { name: 'Magyar', flag: '🇭🇺', country: 'Magyarország', region: 'Európa' },
  olasz: { name: 'Olasz', flag: '🇮🇹', country: 'Olaszország', region: 'Európa' },
  gorog: { name: 'Görög', flag: '🇬🇷', country: 'Görögország', region: 'Európa' },
  spanyol: { name: 'Spanyol', flag: '🇪🇸', country: 'Spanyolország', region: 'Európa' },
  francia: { name: 'Francia', flag: '🇫🇷', country: 'Franciaország', region: 'Európa' },
  nemet: { name: 'Német', flag: '🇩🇪', country: 'Németország', region: 'Európa' },
  brit: { name: 'Brit', flag: '🇬🇧', country: 'Egyesült Királyság', region: 'Európa' },
  sved: { name: 'Svéd', flag: '🇸🇪', country: 'Svédország', region: 'Európa' },
  torok: { name: 'Török', flag: '🇹🇷', country: 'Törökország', region: 'Közel-Kelet' },
  libanoni: { name: 'Libanoni', flag: '🇱🇧', country: 'Libanon', region: 'Közel-Kelet' },
  izraeli: { name: 'Izraeli', flag: '🇮🇱', country: 'Izrael', region: 'Közel-Kelet' },
  marokkoi: { name: 'Marokkói', flag: '🇲🇦', country: 'Marokkó', region: 'Afrika' },
  indiai: { name: 'Indiai', flag: '🇮🇳', country: 'India', region: 'Ázsia' },
  kinai: { name: 'Kínai', flag: '🇨🇳', country: 'Kína', region: 'Ázsia' },
  japan: { name: 'Japán', flag: '🇯🇵', country: 'Japán', region: 'Ázsia' },
  thai: { name: 'Thai', flag: '🇹🇭', country: 'Thaiföld', region: 'Ázsia' },
  koreai: { name: 'Koreai', flag: '🇰🇷', country: 'Dél-Korea', region: 'Ázsia' },
  vietnami: { name: 'Vietnámi', flag: '🇻🇳', country: 'Vietnám', region: 'Ázsia' },
  mexikoi: { name: 'Mexikói', flag: '🇲🇽', country: 'Mexikó', region: 'Amerika' },
  amerikai: { name: 'Amerikai', flag: '🇺🇸', country: 'Egyesült Államok', region: 'Amerika' },
  peru: { name: 'Perui', flag: '🇵🇪', country: 'Peru', region: 'Amerika' },
  brazil: { name: 'Brazil', flag: '🇧🇷', country: 'Brazília', region: 'Amerika' },
  fitnesz: { name: 'Fitnesz', flag: '💪', region: 'Egyéb válogatás' },
};

/** A konyhák a receptszámukkal és egy jellemző fotóval, a legnépesebbel kezdve. */
export function cuisineList(recipes) {
  return Object.entries(CUISINES).map(([id, c]) => {
    const own = recipes.filter((r) => r.cuisine === id);
    return { id, ...c, count: own.length, cover: own.find((r) => r.img) || null };
  }).filter((c) => c.count).sort((a, b) => b.count - a.count);
}
