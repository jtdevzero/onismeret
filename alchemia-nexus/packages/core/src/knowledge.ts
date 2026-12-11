import type { EvidenceQuality, ReviewStatus, SourceRef } from "./model";

/** ---------- Herbarium ---------- */
export interface TaxonId { source: "POWO" | "GBIF" | "WFO" | "other"; id: string; verified: boolean }

export interface Plant {
  id: string;
  /** Teljes tudományos név (nemzetség + faj). Közönséges név SOSEM azonosító. */
  scientificName: string;
  family: string;
  /** Elfogadott taxonómiai azonosító; hiányzó érték figyelmeztetést ad. */
  taxon?: TaxonId;
  synonyms: string[];
  names: { hu: string[]; en: string[]; original?: { lang: string; name: string }[] };
  distribution: string[];
  partsUsed: string[];
  compounds: string[];
  traditionalUses: string[];
  evidenceUses: { text: string; evidence: EvidenceQuality }[];
  preparation?: string;
  toxicity: { level: "none_known" | "low" | "moderate" | "high"; notes: string };
  contraindications: string[];
  allergies: string[];
  /** Kapcsolat az Interaction Shield entitásával (ha van). */
  interactionEntityId?: string;
  harvesting?: string;
  storage?: string;
  conservation?: string;
  legal?: string;
  sources: SourceRef[];
  evidence: EvidenceQuality;
  lastVerified?: string; // ISO dátum
  reviewStatus: ReviewStatus;
}

/** ---------- PharmaVault ---------- */
/** Hatóanyag ≠ forgalmazott termék: külön típus. */
export interface ActiveIngredient {
  id: string;
  names: { hu: string; en: string; inn: string };
  atc: string[]; // pl. "B01AA03"
  drugClasses: string[];
  interactionEntityId?: string;
  sources: SourceRef[];
  reviewStatus: ReviewStatus;
}

export interface MedicinalProduct {
  id: string;
  brandName: string;
  activeIngredientIds: string[];
  strength: string;
  form: string;
  route: string;
  country: string; // ISO 3166-1 alpha-2
  prescription: "rx" | "otc" | "unknown";
  authorization: { status: "authorized" | "withdrawn" | "suspended" | "unknown"; number?: string; verified: boolean };
  manufacturer?: string;
  leafletUrl?: string; // hivatalos betegtájékoztató
  smpcUrl?: string;
  sources: SourceRef[];
  version: number;
  reviewStatus: ReviewStatus;
}

const BINOMIAL = /^[A-Z][a-z]+ (×\s?)?[a-z-]+( (subsp\.|var\.) [a-z-]+)?$/;
const ATC = /^[A-V][0-9]{2}[A-Z]{2}[0-9]{2}$/;

/** Növényadat-ellenőrzés: hibák (blokkoló) és figyelmeztetések (hiányosságok). */
export function validatePlants(plants: Plant[]): { errors: string[]; warnings: string[] } {
  const errors: string[] = [], warnings: string[] = [];
  const names = new Map<string, string>();
  const ids = new Set<string>();
  for (const p of plants) {
    if (ids.has(p.id)) errors.push(`${p.id}: duplikált azonosító`);
    ids.add(p.id);
    if (!BINOMIAL.test(p.scientificName)) errors.push(`${p.id}: érvénytelen tudományos név (${p.scientificName})`);
    const key = p.scientificName.toLowerCase();
    if (names.has(key)) errors.push(`${p.id}: azonos tudományos név mint ${names.get(key)}`);
    names.set(key, p.id);
    // Közös köznév nem vonhat össze fajokat: ugyanaz a köznév két fajnál csak jelzés.
    if (p.sources.length === 0) errors.push(`${p.id}: forrás nélküli bejegyzés`);
    if (!p.family) errors.push(`${p.id}: hiányzik a család`);
    if (!p.taxon) warnings.push(`${p.id}: hiányzik az elfogadott taxonómiai azonosító`);
    else if (p.taxon.verified && !p.taxon.id) errors.push(`${p.id}: "verified" taxonhoz kell azonosító`);
    if (!p.lastVerified) warnings.push(`${p.id}: nincs utolsó ellenőrzési dátum`);
    if (p.toxicity.level !== "none_known" && !p.toxicity.notes) errors.push(`${p.id}: toxicitás magyarázat nélkül`);
    if (p.reviewStatus === "unreviewed") warnings.push(`${p.id}: szakmailag nem átnézett`);
  }
  // Azonos köznév több fajnál: jelezzük (nem vonjuk össze).
  const common = new Map<string, string[]>();
  for (const p of plants) for (const n of [...p.names.hu, ...p.names.en]) {
    const k = n.toLowerCase(); common.set(k, [...(common.get(k) ?? []), p.id]);
  }
  for (const [n, who] of common) if (who.length > 1) warnings.push(`köznév "${n}" több fajnál: ${who.join(", ")} – NEM összevonható`);
  return { errors, warnings };
}

export function validateIngredients(items: ActiveIngredient[]): string[] {
  const errs: string[] = [];
  for (const i of items) {
    for (const c of i.atc) if (!ATC.test(c)) errs.push(`${i.id}: érvénytelen ATC kód (${c})`);
    if (i.sources.length === 0) errs.push(`${i.id}: forrás nélküli bejegyzés`);
  }
  return errs;
}

export function validateProducts(products: MedicinalProduct[], ingredients: ActiveIngredient[]): string[] {
  const errs: string[] = [];
  const ing = new Set(ingredients.map((i) => i.id));
  for (const p of products) {
    if (p.activeIngredientIds.length === 0) errs.push(`${p.id}: nincs hatóanyag`);
    for (const a of p.activeIngredientIds) if (!ing.has(a)) errs.push(`${p.id}: ismeretlen hatóanyag ${a}`);
    if (!/^[A-Z]{2}$/.test(p.country)) errs.push(`${p.id}: országkód ISO alpha-2 legyen`);
    if (p.authorization.verified && !p.authorization.number) errs.push(`${p.id}: ellenőrzött engedélyhez kell szám`);
    if (p.authorization.status === "authorized" && !p.authorization.verified) {
      errs.push(`${p.id}: "authorized" állapot csak ellenőrzött forrással állítható`);
    }
  }
  return errs;
}

/** Egyszerű, ékezet- és kisbetű-független keresés név/tudományos név/hatóanyag szerint. */
export function searchPlants(plants: Plant[], query: string): Plant[] {
  const n = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  const q = n(query.trim());
  if (!q) return plants;
  return plants.filter((p) =>
    [p.scientificName, ...p.synonyms, ...p.names.hu, ...p.names.en, ...p.compounds].some((s) => n(s).includes(q)),
  );
}
