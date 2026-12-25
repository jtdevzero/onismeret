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

// Generated illustrations have their own provenance; they are never attributed to Commons.
export const isGeneratedImage = (image) => image?.origin === 'ai-generated' || image?.ai === true;
export const AI_CREDIT = 'AI-generált illusztráció · a kész étel vagy ital ettől eltérhet.';

// A tulajdonos saját fényképe: nincs külső licenc vagy forrás, csak a készítő neve.
export const isOwnImage = (image) => image?.origin === 'own-photo';

export function validImageCredit(image, aiFile) {
  if (!image || typeof image.file !== 'string' || !/^[a-z0-9][a-z0-9-]*\.webp$/.test(image.file)) return false;
  if (isOwnImage(image)) {
    return image.file === aiFile && typeof image.author === 'string' && Boolean(image.author) && !/[<>]/.test(image.author) &&
      /^\d{4}-\d{2}-\d{2}$/.test(image.addedOn || '') &&
      typeof image.alt === 'string' && image.alt.length >= 8 && image.alt.length <= 180 && !/[<>]/.test(image.alt) &&
      !('license' in image || 'source' in image || 'ai' in image || 'provider' in image);
  }
  if (!isGeneratedImage(image)) {
    return !image.origin && typeof image.license === 'string' && Boolean(image.license) &&
      typeof image.author === 'string' && Boolean(image.author) &&
      typeof image.source === 'string' && image.source.startsWith('https://commons.wikimedia.org/');
  }
  if (!image.origin && image.ai === true) {
    return image.file === aiFile && image.author === 'AI-generált illusztráció' &&
      image.license === 'AI-illusztráció' && image.source === '';
  }
  return image.ai === undefined && image.origin === 'ai-generated' &&
    image.file === aiFile && image.provider === 'ChatGPT Image Generation' &&
    /^sparhelt-editorial-v[1-9]\d*$/.test(image.style || '') &&
    /^\d{4}-\d{2}-\d{2}$/.test(image.generatedOn || '') &&
    /^[0-9a-f]{64}$/.test(image.recipeFingerprint || '') &&
    typeof image.alt === 'string' && image.alt.length >= 8 && image.alt.length <= 180 &&
    !/[<>]/.test(image.alt) && !('license' in image || 'source' in image || 'author' in image);
}
