/** Feature flagek (115. szakasz): a nem validált/nem biztonságos funkciók alapból KI vannak kapcsolva. */
export type FlagCategory = "clinical_unreviewed" | "experimental" | "platform" | "connector" | "hardware" | "dev";

export interface FlagDef {
  key: string;
  category: FlagCategory;
  defaultEnabled: boolean;
  /** Kötelező biztonsági kontroll: flaggel NEM kapcsolható ki. */
  mandatory?: boolean;
  description: string;
}

export const FLAG_DEFS: FlagDef[] = [
  { key: "safety.emergencyBanner", category: "clinical_unreviewed", defaultEnabled: true, mandatory: true, description: "Sürgősségi tájékoztató sáv minden oldalon" },
  { key: "safety.disclaimer", category: "clinical_unreviewed", defaultEnabled: true, mandatory: true, description: "Felelősségkizárás minden egészségügyi eredményen" },
  { key: "safety.provenanceLabels", category: "clinical_unreviewed", defaultEnabled: true, mandatory: true, description: "Forrás- és review-jelölések kötelező megjelenítése" },
  { key: "clinical.interactionShield", category: "clinical_unreviewed", defaultEnabled: false, description: "Interaction Shield – szakmailag nem átnézett szabályok (csak oktatási mód)" },
  { key: "clinical.symptomExplorer", category: "clinical_unreviewed", defaultEnabled: false, description: "Symptom Explorer vészjelzések – szakmailag nem átnézett szabályok (csak oktatási mód)" },
  { key: "experimental.ai", category: "experimental", defaultEnabled: false, description: "Perzival AI (nincs megvalósítva)" },
  { key: "experimental.immersive3d", category: "experimental", defaultEnabled: false, description: "3D mód (nincs megvalósítva)" },
  { key: "connector.wearables", category: "connector", defaultEnabled: false, description: "Viselhető eszközök (nincs megvalósítva)" },
];

export type FlagState = Record<string, boolean>;

/** Az alapértékekre rárakja a felhasználói felülírásokat; kötelező kontrollok mindig bekapcsolva maradnak. */
export function resolveFlags(overrides: Partial<FlagState> = {}): FlagState {
  const out: FlagState = {};
  for (const d of FLAG_DEFS) {
    out[d.key] = d.mandatory ? true : (overrides[d.key] ?? d.defaultEnabled);
  }
  return out;
}

export const isEnabled = (flags: FlagState, key: string): boolean => flags[key] === true;
