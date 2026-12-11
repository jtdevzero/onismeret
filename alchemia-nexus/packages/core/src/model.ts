/** Közös domain-modell: tudásgráf-csomópontok és interakciós szabályok. */

export type EntityKind = "drug" | "herb" | "supplement" | "food" | "fungus";

export type Severity = "contraindicated" | "major" | "moderate" | "minor" | "unknown";

/** Bizonyítékminőség – szándékosan durva skála, nem áltudományos pontszám. */
export type EvidenceQuality = "high" | "moderate" | "low" | "very_low" | "theoretical";

/** Klinikai felülvizsgálat állapota. Szakmai review nélkül nem lehet "reviewed". */
export type ReviewStatus = "unreviewed" | "reviewed";

export interface SourceRef {
  /** Forrás típusa: pl. hatósági monográfia, SmPC, szisztematikus összefoglaló. */
  type: "regulatory" | "smpc" | "systematic_review" | "clinical_study" | "reference_work" | "other";
  title: string;
  /** Csak ellenőrzött URL/azonosító kerülhet ide. Hiányzó érték = nem ellenőrzött. */
  url?: string;
  verified: boolean;
}

export interface Entity {
  id: string;
  kind: EntityKind;
  /** Magyar és angol név. */
  names: { hu: string; en: string };
  /** Hatóanyag-/vegyület-azonosítók, amelyek alapján a duplikáció ellenőrizhető. */
  activeIngredients: string[];
  /** Osztályazonosítók (pl. "ssri", "anticoagulant", "cyp3a4_substrate"). */
  classes: string[];
}

export interface InteractionRule {
  id: string;
  /** Mindkét oldal entitás-id vagy osztály-id lehet ("class:ssri"). */
  a: string;
  b: string;
  severity: Severity;
  evidence: EvidenceQuality;
  mechanism?: string;
  summaryHu: string;
  summaryEn: string;
  sources: SourceRef[];
  reviewStatus: ReviewStatus;
  /** Ki és mikor nézte át – csak reviewed állapotban. */
  reviewedBy?: string;
  reviewedAt?: string;
  /** Mikor ellenőrizték az adatot a forrással szemben (ISO dátum). */
  verifiedAt?: string;
  /** Joghatóság, ahol a szabály releváns (pl. "EU", "HU"); hiányzó = általános. */
  jurisdiction?: string;
}

export interface PersonProfile {
  id: string;
  allergies: string[]; // hatóanyag- vagy osztály-azonosítók
  conditions: string[];
}

export interface Finding {
  type: "interaction" | "duplicate_ingredient" | "allergy";
  severity: Severity;
  evidence: EvidenceQuality | "n/a";
  entities: string[];
  mechanism?: string;
  summaryHu: string;
  summaryEn: string;
  ruleId?: string;
  sources: SourceRef[];
  reviewStatus: ReviewStatus | "n/a";
  verifiedAt?: string;
  jurisdiction?: string;
  /** A találat korlátai (mit NEM tud az adat). */
  limitations: string;
  nextStepsHu: string;
  nextStepsEn: string;
}

export interface CheckResult {
  findings: Finding[];
  /** Az ellenőrzés nem teljes: ismeretlen entitások, nem validált szabályok. */
  warnings: string[];
  disclaimerHu: string;
  disclaimerEn: string;
}
