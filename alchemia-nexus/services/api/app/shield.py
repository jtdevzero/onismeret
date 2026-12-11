"""Interaction Shield – a kliens `packages/core/src/shield.ts` szerződéses tükre.

A két megvalósítás viselkedését a közös `data/contract/shield-cases.json` fixture köti össze
(vitest és pytest is ugyanazt futtatja), így a biztonsági logika nem csúszhat szét.
Elvek: hiányzó adat = "unknown" (sosem biztonságos); a szabályokat adat adja, nem LLM.
"""
from __future__ import annotations

from typing import Any

ORDER = ["contraindicated", "major", "moderate", "minor", "unknown"]

DISCLAIMER_HU = (
    "Tájékoztató és oktatási célú eszköz, nem helyettesíti az orvost vagy gyógyszerészt. "
    "Gyógyszert ne kezdj el, ne hagyj abba és ne módosíts a kezelőorvosod egyeztetése nélkül."
)
DISCLAIMER_EN = (
    "Educational information tool; it does not replace a physician or pharmacist. "
    "Do not start, stop or change medication without consulting your healthcare professional."
)
NEXT_HU = "Egyeztess gyógyszerésszel vagy orvossal, mielőtt együtt használod őket. Ne hagyd abba a felírt gyógyszert saját döntésből."
NEXT_EN = "Check with a pharmacist or physician before using them together. Do not stop a prescribed medicine on your own."


def _matches(side: str, entity: dict[str, Any]) -> bool:
    if side.startswith("class:"):
        return side[6:] in entity.get("classes", [])
    return side == entity["id"]


def check_interactions(items: list[dict[str, Any]], rules: list[dict[str, Any]], allergies: list[str] | None = None) -> dict[str, Any]:
    findings: list[dict[str, Any]] = []
    warnings: list[str] = []
    for i in range(len(items)):
        for j in range(i + 1, len(items)):
            x, y = items[i], items[j]
            any_rule = False
            for r in rules:
                hit = (_matches(r["a"], x) and _matches(r["b"], y)) or (_matches(r["a"], y) and _matches(r["b"], x))
                if not hit:
                    continue
                any_rule = True
                findings.append({
                    "type": "interaction", "severity": r["severity"], "evidence": r["evidence"],
                    "entities": [x["id"], y["id"]], "mechanism": r.get("mechanism"),
                    "summaryHu": r["summaryHu"], "summaryEn": r["summaryEn"], "ruleId": r["id"],
                    "sources": r["sources"], "reviewStatus": r["reviewStatus"],
                    "verifiedAt": r.get("verifiedAt"), "jurisdiction": r.get("jurisdiction"),
                    "limitations": "Az adatbázis nem teljes; a találat nem veszi figyelembe az adagot, a készítményt és az egyéni állapotot.",
                    "nextStepsHu": NEXT_HU, "nextStepsEn": NEXT_EN,
                })
                if r["reviewStatus"] == "unreviewed":
                    warnings.append(f"{r['id']}: a szabályt még nem nézte át szakember (unreviewed).")
            if not any_rule:
                findings.append({
                    "type": "interaction", "severity": "unknown", "evidence": "n/a", "entities": [x["id"], y["id"]],
                    "summaryHu": "Ehhez a párhoz nincs adat az adatbázisban. Ez NEM jelenti, hogy a kombináció biztonságos.",
                    "summaryEn": "No data for this pair in the database. This does NOT mean the combination is safe.",
                    "sources": [], "reviewStatus": "n/a", "limitations": "Hiányzó adat: az interakció ismeretlen.",
                    "nextStepsHu": "Kérdezd meg a gyógyszerészt, vagy olvasd el a hivatalos betegtájékoztatót.",
                    "nextStepsEn": "Ask a pharmacist or read the official patient leaflet.",
                })
            shared = [a for a in x.get("activeIngredients", []) if a in y.get("activeIngredients", [])]
            if shared:
                s = ", ".join(shared)
                findings.append({
                    "type": "duplicate_ingredient", "severity": "moderate", "evidence": "n/a", "entities": [x["id"], y["id"]],
                    "summaryHu": f"Azonos hatóanyag több készítményben: {s}. Egyeztess gyógyszerésszel.",
                    "summaryEn": f"Same active ingredient in multiple products: {s}. Check with a pharmacist.",
                    "sources": [], "reviewStatus": "n/a",
                    "limitations": "A hatóanyag-egyezés a rögzített azonosítókon alapul; az adagot nem vizsgálja.",
                    "nextStepsHu": "Ne vegyél be egyszerre azonos hatóanyagú készítményeket gyógyszerészi egyeztetés nélkül.",
                    "nextStepsEn": "Do not take products with the same active ingredient together without pharmacist advice.",
                })
    for it in items:
        for a in (allergies or []):
            if a in it.get("activeIngredients", []) or a in it.get("classes", []) or a == it["id"]:
                findings.append({
                    "type": "allergy", "severity": "contraindicated", "evidence": "n/a", "entities": [it["id"]],
                    "summaryHu": f"Rögzített allergia/érzékenység egyezik: {a}.",
                    "summaryEn": f"Recorded allergy/sensitivity matches: {a}.",
                    "sources": [], "reviewStatus": "n/a",
                    "limitations": "Csak a rögzített azonosítókat veti össze; a keresztallergiát nem ismeri fel teljesen.",
                    "nextStepsHu": "Ne használd; kérdezd meg a kezelőorvost vagy gyógyszerészt.",
                    "nextStepsEn": "Do not use; ask your physician or pharmacist.",
                })
    findings.sort(key=lambda f: ORDER.index(f["severity"]))  # stabil rendezés, mint a TS-ben
    warnings.append("A találatok hiánya nem jelenti azt, hogy a kombináció biztonságos – az adatbázis nem teljes.")
    return {"findings": findings, "warnings": list(dict.fromkeys(warnings)), "disclaimerHu": DISCLAIMER_HU, "disclaimerEn": DISCLAIMER_EN}
