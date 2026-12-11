// Fotó-hivatkozás: szerző, licenc (linkkel), forrás és módosítás jelzése (SPH-0073).
const CC = (kind, ver, extra = '') => `https://creativecommons.org/licenses/${kind}/${ver}/${extra}`;
const LICENSES = {
  'CC BY 2.0': CC('by', '2.0'), 'CC BY 3.0': CC('by', '3.0'), 'CC BY 4.0': CC('by', '4.0'),
  'CC BY-SA 2.0': CC('by-sa', '2.0'), 'CC BY-SA 2.5': CC('by-sa', '2.5'), 'CC BY-SA 3.0': CC('by-sa', '3.0'), 'CC BY-SA 4.0': CC('by-sa', '4.0'),
  'CC BY-SA 2.0 kr': CC('by-sa', '2.0', 'kr/'), 'CC0': 'https://creativecommons.org/publicdomain/zero/1.0/',
  'GFDL 1.2': 'https://www.gnu.org/licenses/old-licenses/fdl-1.2.html',
};
export const licenseUrl = (name) => LICENSES[name] || '';
export const MODIFIED = 'A képet átméreteztük és WebP formátumra alakítottuk.';
export const AI_CREDIT = 'AI-generált illusztráció: a kép nem valódi fotó, az étel ettől eltérhet.';
