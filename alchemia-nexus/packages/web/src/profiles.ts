/** Profilkezelés: minden profil külön titkosított tárolót és kulcsot kap (profil-izoláció). */
export interface ProfileMeta { id: string; label: string }
const LIST = "an.profiles";
export const vaultKey = (id: string): string => `an.vault.${id}`;

export function listProfiles(): ProfileMeta[] {
  try {
    const raw = localStorage.getItem(LIST);
    if (raw) return JSON.parse(raw) as ProfileMeta[];
    // Migráció a v0.1-es egyprofilos tárolóból.
    const legacy = localStorage.getItem("an.vault");
    if (legacy) {
      localStorage.setItem(vaultKey("default"), legacy);
      localStorage.removeItem("an.vault");
      const l = [{ id: "default", label: "Alapértelmezett" }];
      localStorage.setItem(LIST, JSON.stringify(l));
      return l;
    }
  } catch { /* sérült lista: üres listával indulunk, a tárolók érintetlenek */ }
  return [];
}
export const saveProfiles = (l: ProfileMeta[]): void => localStorage.setItem(LIST, JSON.stringify(l));
export const newProfileId = (): string => (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2));
