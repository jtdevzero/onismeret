import { describe, expect, it } from "vitest";
import { checkInteractions, type Entity, type InteractionRule } from "../src";
import entities from "../../../data/entities.seed.json";
import rules from "../../../data/interactions.seed.json";
import contract from "../../../data/contract/shield-cases.json";

// Ugyanezt a fixture-t futtatja a Python API (services/api/tests/test_api.py) is.
const E = [...(entities as Entity[]), ...(contract.extraEntities as Entity[])];
const R = rules as InteractionRule[];

describe("Shield szerződés (TS ↔ Python azonos viselkedés)", () => {
  for (const c of contract.cases) {
    it(c.name, () => {
      const items = c.items.map((id) => E.find((e) => e.id === id)!);
      const res = checkInteractions(items, R, { id: "p", allergies: c.allergies, conditions: [] });
      const got = res.findings.map((f) => ({ type: f.type, severity: f.severity, ruleId: f.ruleId ?? null, entities: f.entities }));
      expect(got).toEqual(c.expect);
    });
  }
});
