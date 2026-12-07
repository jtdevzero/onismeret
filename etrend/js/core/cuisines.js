// Konyhák: név és zászló (emoji). A receptek `cuisine` mezője ezekre hivatkozik.
export const CUISINES = {
  magyar: { name: 'Magyar', flag: '🇭🇺' }, olasz: { name: 'Olasz', flag: '🇮🇹' }, gorog: { name: 'Görög', flag: '🇬🇷' },
  spanyol: { name: 'Spanyol', flag: '🇪🇸' }, francia: { name: 'Francia', flag: '🇫🇷' }, nemet: { name: 'Német', flag: '🇩🇪' },
  brit: { name: 'Brit', flag: '🇬🇧' }, sved: { name: 'Svéd', flag: '🇸🇪' }, torok: { name: 'Török', flag: '🇹🇷' },
  libanoni: { name: 'Libanoni', flag: '🇱🇧' }, izraeli: { name: 'Izraeli', flag: '🇮🇱' }, marokkoi: { name: 'Marokkói', flag: '🇲🇦' },
  indiai: { name: 'Indiai', flag: '🇮🇳' }, kinai: { name: 'Kínai', flag: '🇨🇳' }, japan: { name: 'Japán', flag: '🇯🇵' },
  thai: { name: 'Thai', flag: '🇹🇭' }, koreai: { name: 'Koreai', flag: '🇰🇷' }, vietnami: { name: 'Vietnámi', flag: '🇻🇳' },
  mexikoi: { name: 'Mexikói', flag: '🇲🇽' }, amerikai: { name: 'Amerikai', flag: '🇺🇸' }, peru: { name: 'Perui', flag: '🇵🇪' },
  brazil: { name: 'Brazil', flag: '🇧🇷' }, fitnesz: { name: 'Fitnesz', flag: '💪' },
};

/** A konyhák a receptszámukkal és egy jellemző fotóval, a legnépesebbel kezdve. */
export function cuisineList(recipes) {
  return Object.entries(CUISINES).map(([id, c]) => {
    const own = recipes.filter((r) => r.cuisine === id);
    return { id, ...c, count: own.length, cover: own.find((r) => r.img) || null };
  }).filter((c) => c.count).sort((a, b) => b.count - a.count);
}
