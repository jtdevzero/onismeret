// SPARHELT információs architektúra: a termékterületek és a hozzájuk tartozó útvonalak egy helyen.
// Az alsó sáv, az oldalsáv, a „Még” lap és a funkciótérkép is ebből épül, így a menük nem térhetnek el egymástól.
import { icon, esc } from './dom.js';

export const AREAS = [
  { id: 'ma', name: 'Ma', icon: 'home', href: '#/', tab: true, text: 'A mai nap: terv, folytatás, ajánlók és gyors indulás.',
    routes: [''], sub: [] },
  { id: 'felfedez', name: 'Receptek', icon: 'receptek', href: '#/receptek', tab: true, text: 'Receptek, konyhák, szezonális ajánlók és a gasztronómiai magazin.',
    routes: ['receptek', 'recept', 'menuk', 'vendegmenu', 'szezon', 'magazin'],
    sub: [['Receptkatalógus', '#/receptek'], ['Országmenük', '#/menuk'], ['Szezonális konyha', '#/szezon'], ['Magazin', '#/magazin']] },
  { id: 'terv', name: 'Tervezés', icon: 'terv', href: '#/terv', tab: true, text: 'Heti és havi étrend, bevásárlás, költségkeret, meal prep és a táplálkozási napló.',
    routes: ['terv', 'lista', 'naplo', 'elemzes', 'mealprep', 'budgetchef', 'shoppingoptimizer'],
    sub: [['Heti terv', '#/terv'], ['Bevásárlólista', '#/lista'], ['Táplálkozás', '#/naplo'], ['Elemzések', '#/elemzes'], ['Meal Prep', '#/mealprep'], ['Költségkeret', '#/budgetchef'], ['Bevásárlás-optimalizáló', '#/shoppingoptimizer']] },
  { id: 'konyha', name: 'Konyha', icon: 'konyha', href: '#/konyha', tab: true, text: 'Mai főzés, kamra és hűtő, időzítők, saját tányér és maradékhasznosítás.',
    routes: ['konyha', 'kamra', 'idozitok', 'tanyer', 'leftover'],
    sub: [['Konyhai vezérlőpult', '#/konyha'], ['Kamra és hűtő', '#/kamra'], ['Időzítők', '#/idozitok'], ['Saját tányér', '#/tanyer'], ['Maradékok', '#/leftover']] },
  { id: 'ai', name: 'Recept-asszisztens', icon: 'ai', href: '#/ai', text: 'Helyi, szabályalapú recept-asszisztens: ötletek, menük és helyettesítések a katalógusból. A generatív AI-séf és a fotóelemzés a szerver bekötése után érhető el.',
    routes: ['ai', 'online', 'remix'], sub: [['Recept-asszisztens', '#/ai'], ['AI-séf (szerver)', '#/online'], ['Recept-remix', '#/remix']] },
  { id: 'elmeny', name: 'Élmények', icon: 'lufi', href: '#/elmeny', text: 'Randivacsora, tematikus vacsorák, gasztronómiai utazások és családi főzés.',
    routes: ['elmeny', 'datenight', 'bbq', 'breakfast', 'street', 'dessert', 'family', 'gasztro', 'foodmatch', 'etterem'],
    sub: [['Élménystúdió', '#/elmeny'], ['Randivacsora', '#/datenight'], ['Gasztroútlevél', '#/gasztro'], ['Ételpárosító', '#/foodmatch'], ['Vacsora otthon', '#/etterem']] },
  { id: 'bar', name: 'Bár', icon: 'ital', href: '#/bar', text: 'Koktélok, alkoholmentes italok, kávé, italpárosítás és bulikalkulátor.',
    routes: ['bar', 'homebar', 'coffee'], sub: [['Itallap', '#/bar'], ['Házi bár', '#/homebar'], ['Kávé', '#/coffee']] },
  { id: 'akademia', name: 'Akadémia', icon: 'akademia', href: '#/akademia', text: 'Főzési technikák, szószok, alapanyag- és fűszerismeret.',
    routes: ['akademia', 'academy', 'sauces'], sub: [['Akadémia', '#/akademia'], ['Szószkönyvtár', '#/sauces']] },
  { id: 'pro', name: 'Professional', icon: 'pro', href: '#/pro', text: 'Food cost, allergénmátrix, technológiai adatlapok és nyomtatható menük.',
    routes: ['pro'], sub: [['Professional Studio', '#/pro']] },
  { id: 'kozosseg', name: 'Közösség', icon: 'kozosseg', href: '#/kozosseg', text: 'Háztartás, közös szakácskönyvek, közös választás és felhőszinkron.',
    routes: ['kozosseg', 'szakacskonyvek'], sub: [['Háztartás és közösség', '#/kozosseg'], ['Szakácskönyvek', '#/szakacskonyvek']] },
  { id: 'profil', name: 'Profil', icon: 'profil', href: '#/profil', text: 'Célok, kizárások, háztartás, megjelenés és adatmentés.', routes: ['profil', 'premium', 'adatkezeles', 'impresszum'], sub: [['Profil és célok', '#/profil'], ['Adatmentés', '#/profil/mentes'], ['Adatkezelés', '#/adatkezeles'], ['Impresszum', '#/impresszum']] },
];
export const TAB_AREAS = AREAS.filter((a) => a.tab);
export const areaOf = (tab) => AREAS.find((a) => a.routes.includes(tab));

const link = (a, cls, current, label = a.name) => `<a class="${cls}" href="${a.href}" data-area="${a.id}"${current === a.id ? ' aria-current="page"' : ''}>${icon(a.icon)}<span>${esc(label)}</span></a>`;

export function buildTabbar(current) {
  const more = !TAB_AREAS.some((a) => a.id === current);
  return TAB_AREAS.map((a) => link(a, '', current)).join('')
    + `<button type="button" id="more-open" aria-haspopup="dialog" aria-label="Még – további funkciók"${more ? ' aria-current="true"' : ''}>${icon('tobb')}<span>Még</span></button>`;
}

export function buildSidebar(current, route) {
  return `<a class="side-brand" href="#/" aria-label="SPARHELT – kezdőlap"><svg class="brand-mark" viewBox="0 0 512 512" aria-hidden="true" focusable="false"><path class="lm-flame" d="M256 40C294 88 332 116 320 164C315 185 300 198 280 202C293 176 276 160 256 146C236 160 221 178 232 202C211 196 195 178 195 156C195 110 232 88 256 40Z"/><path class="lm-s" transform="translate(256 305) scale(.78) translate(-256 -265)" d="M322 196C322 160 290 144 256 144S190 168 190 204c0 76 132 52 132 124 0 38-32 58-66 58s-70-22-70-64"/></svg><img class="wm wm-light" src="icons/logo-wordmark-light.svg" alt="" width="99" height="16"><img class="wm wm-dark" src="icons/logo-wordmark-dark.svg" alt="" width="99" height="16"></a>
    <nav class="side-nav" aria-label="Termékterületek">${AREAS.map((a) => `${link(a, 'side-link', current)}${current === a.id && a.sub.length > 1 ? `<div class="side-sub">${a.sub.map(([n, h]) => `<a href="${h}"${h === route ? ' aria-current="page"' : ''}>${esc(n)}</a>`).join('')}</div>` : ''}`).join('')}</nav>
    <p class="side-foot-note">SPARHELT · az adataid a készülékeden maradnak</p>`;
}

export function buildMore(current) {
  const by = (ids) => ids.map((id) => AREAS.find((a) => a.id === id)).filter((a) => a && !a.tab);
  const group = (title, areas, extra = '') => `<section class="more-group" aria-label="${esc(title)}"><h3>${esc(title)}</h3><div class="more-grid">${areas.map((a) => link(a, '', current)).join('')}${extra}</div></section>`;
  return `<form method="dialog" class="dlg-h"><h2 id="more-title">Minden terület</h2><button class="icon-btn" aria-label="Bezárás">${icon('x')}</button></form>
    <div class="dlg-b">${group('Ötletek és tanulás', by(['ai', 'elmeny', 'akademia']), `<a href="#/kereses">${icon('kereses')}<span>Keresés mindenben</span></a><a href="#/receptimport">${icon('receptek')}<span>Recept beillesztése</span></a>`)}
      ${group('Italok', by(['bar']))}
      ${group('Konyha és háztartás', [], `<a href="#/naplo">${icon('grafikon')}<span>Táplálkozás</span></a><a href="#/lista">${icon('bevasarlas')}<span>Bevásárlás</span></a>`)}
      ${group('Profi és közösség', by(['pro', 'kozosseg']))}
      ${group('Beállítások', by(['profil']), `<a href="#/premium">${icon('tobb')}<span>Funkciótérkép</span></a><a href="#/adatkezeles">${icon('profil')}<span>Adatkezelés</span></a><a href="#/impresszum">${icon('profil')}<span>Impresszum</span></a>`)}
      <button class="btn" id="theme-switch-more" type="button" data-act="theme">${icon('hold')} Téma váltása</button></div>`;
}
