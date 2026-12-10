// Közös szövegsegédek: egyetlen keresési normalizáló és egyetlen percértelmező (SPH-0045).

/** Kisbetűs, ékezet nélküli keresőkulcs. */
export const normalizeText = (value) => String(value).toLocaleLowerCase('hu').normalize('NFD').replace(/\p{M}/gu, '').replaceAll('ı', 'i');

/** Az első „N perc” (vagy „N–M perc”) a lépésszövegből; 1–180 között, különben 0. */
export function parseMinutes(step) {
  const minutes = Number(String(step).match(/(?<![\d,.])(\d{1,3})(?:\s*[-–]\s*\d{1,3})?\s*perc(?:ig|et)?\b/iu)?.[1]);
  return minutes >= 1 && minutes <= 180 ? minutes : 0;
}
