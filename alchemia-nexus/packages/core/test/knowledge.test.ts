import { describe, expect, it } from "vitest";
import { searchPlants, validateIngredients, validatePlants, validateProducts, validateRules, type ActiveIngredient, type Entity, type InteractionRule, type MedicinalProduct, type Plant } from "../src";
import plants from "../../../data/plants.seed.json";
import ings from "../../../data/ingredients.seed.json";
import entities from "../../../data/entities.seed.json";
import rules from "../../../data/interactions.seed.json";
const P = plants as Plant[], I = ings as ActiveIngredient[], E = entities as Entity[];

const prod = (o: Partial<MedicinalProduct> = {}): MedicinalProduct => ({
  id: "t1", brandName: "TESZT", activeIngredientIds: ["warfarin"], strength: "x", form: "tabletta", route: "oral", country: "HU",
  prescription: "unknown", authorization: { status: "unknown", verified: false }, sources: [], version: 1, reviewStatus: "unreviewed", ...o });

describe("Herbarium", () => {
  it("a seed növények érvényesek (blokkoló hiba nincs)", () => expect(validatePlants(P).errors).toEqual([]));
  it("hiányzó taxon-azonosítót figyelmeztetésben jelzi, nem hallgatja el", () => {
    expect(validatePlants(P).warnings.some((w) => w.includes("taxonómiai azonosító"))).toBe(true);
  });
  it("érvénytelen tudományos nevet elutasít", () => {
    expect(validatePlants([{ ...P[0]!, scientificName: "orbáncfű" }]).errors.join()).toMatch(/tudományos név/);
  });
  it("azonos tudományos név nem engedett (nincs összevonás)", () => {
    expect(validatePlants([P[0]!, { ...P[1]!, scientificName: P[0]!.scientificName }]).errors.join()).toMatch(/azonos tudományos név/);
  });
  it("azonos köznév két fajnál figyelmeztet, nem von össze", () => {
    const b = { ...P[1]!, names: { ...P[1]!.names, hu: [...P[1]!.names.hu, "orbáncfű"] } };
    expect(validatePlants([P[0]!, b]).warnings.join()).toMatch(/NEM összevonható/);
  });
  it("mérgező növény toxicitása magyarázott", () => {
    const d = P.find((p) => p.id === "digitalis_purpurea")!;
    expect(d.toxicity.level).toBe("high");
    expect(d.contraindications.join()).toMatch(/tilos/);
  });
  it("keresés ékezet- és névfüggetlen", () => {
    expect(searchPlants(P, "orbancfu")[0]?.id).toBe("hypericum_perforatum");
    expect(searchPlants(P, "chamomile")[0]?.id).toBe("matricaria_chamomilla");
    expect(searchPlants(P, "hipericin")[0]?.id).toBe("hypericum_perforatum");
  });
  it("interactionEntityId létező entitásra mutat", () => {
    for (const p of P) if (p.interactionEntityId) expect(E.some((e) => e.id === p.interactionEntityId)).toBe(true);
  });
  it("a Shield adata továbbra is érvényes", () => expect(validateRules(rules as InteractionRule[], E)).toEqual([]));
});

describe("PharmaVault", () => {
  it("hatóanyagok ATC kódja érvényes", () => expect(validateIngredients(I)).toEqual([]));
  it("hibás ATC kódot elutasít", () => expect(validateIngredients([{ ...I[0]!, atc: ["XYZ"] }])[0]).toMatch(/ATC/));
  it("termék: ismeretlen hatóanyagot elutasít", () => {
    expect(validateProducts([prod({ activeIngredientIds: ["nincs"] })], I).join()).toMatch(/ismeretlen hatóanyag/);
  });
  it("'authorized' csak ellenőrzött forrással állítható", () => {
    expect(validateProducts([prod({ authorization: { status: "authorized", verified: false } })], I).join()).toMatch(/ellenőrzött forrással/);
  });
  it("érvényes termék átmegy", () => expect(validateProducts([prod()], I)).toEqual([]));
  it("rossz országkódot elutasít", () => expect(validateProducts([prod({ country: "Hungary" })], I).join()).toMatch(/alpha-2/));
});
