import type { ReviewStatus, SourceRef } from "./model";

export type Urgency = "emergency" | "urgent" | "info";

export interface RedFlagRule {
  id: string;
  urgency: Urgency;
  /** Kulcsszavak (kisbetűs, ékezet nélkül is egyeznek). Bármelyik csoport minden tagja egyezzen = találat. */
  anyOf: string[][];
  titleHu: string;
  titleEn: string;
  adviceHu: string;
  adviceEn: string;
  sources: SourceRef[];
  reviewStatus: ReviewStatus;
}

export interface JurisdictionInfo {
  code: string;
  emergencyNumber: string;
  ambulanceNumber?: string;
  crisisLineHu?: string;
  verified: boolean;
}

/** Magyarország – a számok ellenőrzése szakmai/hatósági forrásból szükséges (verified:false). */
export const HU_EMERGENCY: JurisdictionInfo = {
  code: "HU", emergencyNumber: "112", ambulanceNumber: "104", crisisLineHu: "116-123", verified: false,
};

export interface SymptomResult {
  matches: { rule: RedFlagRule }[];
  emergency: boolean;
  jurisdiction: JurisdictionInfo;
  notes: string[];
  disclaimerHu: string;
  disclaimerEn: string;
}

export const normalize = (s: string): string =>
  s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();

const RANK: Record<Urgency, number> = { emergency: 0, urgent: 1, info: 2 };

/**
 * Szimptóma-keresés: CSAK vészjelzés-egyeztetés. Nem diagnosztizál, nem ad valószínűséget.
 * A sürgősségi találat mindig elöl áll; a keresés hiánya nem jelent veszélytelenséget.
 */
export function searchSymptoms(
  text: string,
  rules: RedFlagRule[],
  jurisdiction: JurisdictionInfo = HU_EMERGENCY,
): SymptomResult {
  const q = ` ${normalize(text)} `;
  const matches = rules
    .filter((r) => r.anyOf.some((group) => group.every((kw) => q.includes(normalize(kw)))))
    .map((rule) => ({ rule }))
    .sort((a, b) => RANK[a.rule.urgency] - RANK[b.rule.urgency]);
  const notes = ["A találatok hiánya nem jelenti, hogy a tünet veszélytelen. Súlyosodó vagy aggasztó tünetnél fordulj orvoshoz."];
  if (matches.some((m) => m.rule.reviewStatus === "unreviewed")) {
    notes.push("A vészjelzés-szabályokat még nem nézte át egészségügyi szakember.");
  }
  return {
    matches,
    emergency: matches.some((m) => m.rule.urgency === "emergency"),
    jurisdiction,
    notes,
    disclaimerHu: "Nem diagnózis. Életveszélyes gyanú esetén azonnal hívd a segélyhívót.",
    disclaimerEn: "Not a diagnosis. If life-threatening, call emergency services immediately.",
  };
}
