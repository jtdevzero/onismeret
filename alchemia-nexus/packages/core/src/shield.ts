import type { CheckResult, Entity, Finding, InteractionRule, PersonProfile, Severity } from "./model";

const ORDER: Severity[] = ["contraindicated", "major", "moderate", "minor", "unknown"];
const rank = (s: Severity) => ORDER.indexOf(s);

export const DISCLAIMER_HU =
  "Tájékoztató és oktatási célú eszköz, nem helyettesíti az orvost vagy gyógyszerészt. Gyógyszert ne kezdj el, ne hagyj abba és ne módosíts a kezelőorvosod egyeztetése nélkül.";
export const DISCLAIMER_EN =
  "Educational information tool; it does not replace a physician or pharmacist. Do not start, stop or change medication without consulting your healthcare professional.";

const NEXT_HU = "Egyeztess gyógyszerésszel vagy orvossal, mielőtt együtt használod őket. Ne hagyd abba a felírt gyógyszert saját döntésből.";
const NEXT_EN = "Check with a pharmacist or physician before using them together. Do not stop a prescribed medicine on your own.";

function matches(side: string, entity: Entity): boolean {
  if (side.startsWith("class:")) return entity.classes.includes(side.slice(6));
  return side === entity.id;
}

/**
 * Interaction Shield: a megadott entitások páronkénti ellenőrzése.
 * Elvek (19. szakasz): hiányzó adat = "unknown", SOHA nem automatikusan biztonságos;
 * nem átnézett szabály jelölve marad; a szabályt csak az adat írja, nem az LLM.
 */
export function checkInteractions(
  items: Entity[],
  rules: InteractionRule[],
  profile?: PersonProfile,
): CheckResult {
  const findings: Finding[] = [];
  const warnings: string[] = [];

  for (let i = 0; i < items.length; i++) {
    for (let j = i + 1; j < items.length; j++) {
      const x = items[i]!;
      const y = items[j]!;
      let anyRule = false;
      for (const r of rules) {
        const hit = (matches(r.a, x) && matches(r.b, y)) || (matches(r.a, y) && matches(r.b, x));
        if (!hit) continue;
        anyRule = true;
        findings.push({
          type: "interaction",
          severity: r.severity,
          evidence: r.evidence,
          entities: [x.id, y.id],
          mechanism: r.mechanism,
          summaryHu: r.summaryHu,
          summaryEn: r.summaryEn,
          ruleId: r.id,
          sources: r.sources,
          reviewStatus: r.reviewStatus,
          verifiedAt: r.verifiedAt,
          jurisdiction: r.jurisdiction,
          limitations:
            "Az adatbázis nem teljes; a találat nem veszi figyelembe az adagot, a készítményt és az egyéni állapotot.",
          nextStepsHu: NEXT_HU,
          nextStepsEn: NEXT_EN,
        });
        if (r.reviewStatus === "unreviewed") {
          warnings.push(`${r.id}: a szabályt még nem nézte át szakember (unreviewed).`);
        }
      }
      if (!anyRule) {
        findings.push({
          type: "interaction",
          severity: "unknown",
          evidence: "n/a",
          entities: [x.id, y.id],
          summaryHu: "Ehhez a párhoz nincs adat az adatbázisban. Ez NEM jelenti, hogy a kombináció biztonságos.",
          summaryEn: "No data for this pair in the database. This does NOT mean the combination is safe.",
          sources: [],
          reviewStatus: "n/a",
          limitations: "Hiányzó adat: az interakció ismeretlen.",
          nextStepsHu: "Kérdezd meg a gyógyszerészt, vagy olvasd el a hivatalos betegtájékoztatót.",
          nextStepsEn: "Ask a pharmacist or read the official patient leaflet.",
        });
      }
      const shared = x.activeIngredients.filter((a) => y.activeIngredients.includes(a));
      if (shared.length > 0) {
        findings.push({
          type: "duplicate_ingredient",
          severity: "moderate",
          evidence: "n/a",
          entities: [x.id, y.id],
          summaryHu: `Azonos hatóanyag több készítményben: ${shared.join(", ")}. Egyeztess gyógyszerésszel.`,
          summaryEn: `Same active ingredient in multiple products: ${shared.join(", ")}. Check with a pharmacist.`,
          sources: [],
          reviewStatus: "n/a",
          limitations: "A hatóanyag-egyezés a rögzített azonosítókon alapul; az adagot nem vizsgálja.",
          nextStepsHu: "Ne vegyél be egyszerre azonos hatóanyagú készítményeket gyógyszerészi egyeztetés nélkül.",
          nextStepsEn: "Do not take products with the same active ingredient together without pharmacist advice.",
        });
      }
    }
  }

  if (profile) {
    for (const it of items) {
      const hit = profile.allergies.filter(
        (a) => it.activeIngredients.includes(a) || it.classes.includes(a) || it.id === a,
      );
      for (const a of hit) {
        findings.push({
          type: "allergy",
          severity: "contraindicated",
          evidence: "n/a",
          entities: [it.id],
          summaryHu: `Rögzített allergia/érzékenység egyezik: ${a}.`,
          summaryEn: `Recorded allergy/sensitivity matches: ${a}.`,
          sources: [],
          reviewStatus: "n/a",
          limitations: "Csak a rögzített azonosítókat veti össze; a keresztallergiát nem ismeri fel teljesen.",
          nextStepsHu: "Ne használd; kérdezd meg a kezelőorvost vagy gyógyszerészt.",
          nextStepsEn: "Do not use; ask your physician or pharmacist.",
        });
      }
    }
  }

  findings.sort((p, q) => rank(p.severity) - rank(q.severity));
  warnings.push("A találatok hiánya nem jelenti azt, hogy a kombináció biztonságos – az adatbázis nem teljes.");
  return { findings, warnings: [...new Set(warnings)], disclaimerHu: DISCLAIMER_HU, disclaimerEn: DISCLAIMER_EN };
}
