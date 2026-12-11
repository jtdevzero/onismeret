import { describe, expect, it } from "vitest";
import { createVault, openVault, seal } from "../src";

const FAST = 1000; // teszthez; éles alapérték: 600 000
const data = { shelf: ["warfarin"], allergies: "nsaid" };

describe("titkosított tároló", () => {
  it("oda-vissza működik", async () => {
    const v = await createVault("helyes-jelszo-123", data, FAST);
    const back = await openVault<typeof data>("helyes-jelszo-123", await seal(v));
    expect(back.data).toEqual(data);
  });
  it("rossz jelszóval hibát dob", async () => {
    const s = await seal(await createVault("helyes-jelszo-123", data, FAST));
    await expect(openVault("rossz-jelszo-1234", s)).rejects.toThrow("wrong_passphrase_or_corrupted");
  });
  it("a titkosított szöveg nem tartalmazza a nyílt adatot", async () => {
    const s = await seal(await createVault("helyes-jelszo-123", data, FAST));
    expect(atob(s.ct)).not.toContain("warfarin");
  });
  it("minden mentésnél új IV", async () => {
    const v = await createVault("helyes-jelszo-123", data, FAST);
    expect((await seal(v)).iv).not.toBe((await seal(v)).iv);
  });
  it("módosított adatot észlel (GCM hitelesítés)", async () => {
    const s = await seal(await createVault("helyes-jelszo-123", data, FAST));
    const bytes = Uint8Array.from(atob(s.ct), (c) => c.charCodeAt(0));
    bytes[0] = bytes[0]! ^ 1;
    const tampered = { ...s, ct: btoa(String.fromCharCode(...bytes)) };
    await expect(openVault("helyes-jelszo-123", tampered)).rejects.toThrow("wrong_passphrase_or_corrupted");
  });
  it("rövid jelszót elutasít", async () => {
    await expect(createVault("rovid", data, FAST)).rejects.toThrow("passphrase_too_short");
  });
});
