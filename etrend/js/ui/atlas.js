import { CUISINES } from '../core/cuisines.js';
import { esc } from './dom.js';

const traditions = {
  magyar: 'Paprikával indított pörköltalapok, tartalmas levesek és tejfölös fogások.',
  olasz: 'Régiónként változó tészták, zöldségfogások és évszakhoz kötött alapanyagok.',
  gorog: 'A citrom, az olívaolaj és a zöldfűszerek gyakori párosítása.',
  spanyol: 'Kis tányérokon kínált tapasok mellett régiónként eltérő rizs- és tengeri fogások.',
  francia: 'Regionális alapanyagokra épülő fogások, mártások és többféle sütési technika.',
  nemet: 'Burgonyás, káposztás és gabonás köretek a regionális otthoni fogásokban.',
  brit: 'Hétvégi sültek és piték mellett a tengerparti halételek is formálják a konyhát.',
  sved: 'Hal, burgonya, kapor és savanyított elemek a svéd asztalon.',
  torok: 'Joghurtos és zöldséges mezék, töltött zöldségek és többféle grillfogás.',
  libanoni: 'A mezze kis fogásainál gyakori a citrom, a petrezselyem és a hüvelyes.',
  izraeli: 'Kelet-mediterrán és bevándorló konyhák hatásai találkoznak a helyi étkezésben.',
  marokkoi: 'Lassan főtt tajine, fűszeres raguk és kuszkuszos fogások.',
  indiai: 'Területenként eltérő fűszerkeverékek, hüvelyesek, zöldségek és kenyérfélék.',
  kinai: 'Számos regionális konyha, a gőzöléstől a gyors serpenyős pirításig.',
  japan: 'Alaplevek, rizses fogások és a tengeri alapanyagok sokféle előkészítése.',
  thai: 'A savas, csípős, sós és édes elemek egyensúlya sok fogást meghatároz.',
  koreai: 'A rizs mellett önálló kis köretek és gyakran erjesztett ízesítők jelennek meg.',
  vietnami: 'Friss fűszernövények, savas öntetek, tésztaételek és levesek.',
  mexikoi: 'Kukorica, bab és sokféle chili alkotja több regionális fogás alapját.',
  amerikai: 'Regionális grilltechnikák és bevándorlói konyhák formálták a helyi fogásokat.',
  peru: 'Tengerparti, andoki és bevándorlói hagyományok, eltérő alapanyagokkal.',
  brazil: 'Régiónként más bab- és rizsfogások, zöldségek és sült ételek.',
};

export function createAtlas({ data, catalogue }) {
  function view(selected) {
    const map = data(), countries = Object.entries(CUISINES).filter(([, cuisine]) => cuisine.country);
    const id = Object.hasOwn(traditions, selected) ? selected : 'magyar';
    const current = CUISINES[id], recipes = catalogue().filter((recipe) => recipe.cuisine === id);
    const title = 'Gasztronómiai atlasz';
    const regions = [...new Set(countries.map(([, cuisine]) => cuisine.region))];
    return `<header class="head"><div><p class="eyebrow">Sparhelt · Discover</p><h1>${title}</h1></div></header>
      <section class="atlas-layout">
        <section class="panel atlas-map-panel"><h2>Válassz országot</h2>
          ${map?.width ? `<svg class="atlas-map" viewBox="0 0 ${map.width} ${map.height}" aria-label="Interaktív országtérkép">
          <g class="atlas-land" aria-hidden="true">${map.shapes.map((path) => `<path d="${esc(path)}"/>`).join('')}</g>
          ${countries.map(([key, country]) => {
            const point = map.points[key];
            return point ? `<a href="#/atlasz/${key}" aria-label="${esc(country.country)}"${id === key ? ' aria-current="true"' : ''}>
              <circle cx="${point[0]}" cy="${point[1]}" r="6"/><title>${esc(country.country)}</title></a>` : '';
          }).join('')}</svg>` : ''}
          <div class="atlas-regions">${regions.map((region) => `<div><h3>${esc(region)}</h3><div class="acts">
            ${countries.filter(([, country]) => country.region === region).map(([key, country]) => `<a class="btn atlas-country" href="#/atlasz/${key}"
              ${id === key ? 'aria-current="true"' : ''}>${esc(country.country)}</a>`).join('')}</div></div>`).join('')}</div>
          <p class="muted"><a href="https://www.naturalearthdata.com/about/terms-of-use/" target="_blank" rel="noopener noreferrer">Térképadatok: Natural Earth</a></p>
        </section>
        <section class="panel atlas-info"><h2>${esc(current.country)}</h2><p>${traditions[id]}</p><p>${recipes.length} katalógusrecept</p>
          <ul class="stock-list">${recipes.filter((recipe) => recipe.img).slice(0, 5).map((recipe) =>
            `<li><a href="#/recept/${encodeURIComponent(recipe.id)}">${esc(recipe.name)}</a></li>`).join('')}</ul>
          <div class="acts"><a class="btn btn-primary" href="#/receptek/${id}">Receptek megnyitása</a>
            <a class="btn" href="#/menuk/${id}">Országmenü</a><a class="btn" href="#/gasztro">Útlevél</a></div>
        </section>
      </section>`;
  }
  return { view };
}
