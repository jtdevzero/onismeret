"""Nyilvános tudásbázis betöltése és validálása (a kliens `data/*.json` fájljaival azonos forrás).

Privát egészségadatot a szerver NEM tárol: az adat local-first, titkosítva a kliensen él.
"""
from __future__ import annotations

import json
import os
import unicodedata
from dataclasses import dataclass
from pathlib import Path
from typing import Any

DEFAULT_DATA_DIR = Path(__file__).resolve().parents[3] / "data"
SEVERITIES = {"contraindicated", "major", "moderate", "minor", "unknown"}
EVIDENCE = {"high", "moderate", "low", "very_low", "theoretical"}


def fold(s: str) -> str:
    """Ékezet- és kisbetű-független összehasonlítás (a TS `searchPlants`-szal azonos viselkedés)."""
    n = unicodedata.normalize("NFD", s.lower())
    return "".join(c for c in n if unicodedata.category(c) != "Mn").strip()


@dataclass
class Knowledge:
    entities: list[dict[str, Any]]
    rules: list[dict[str, Any]]
    plants: list[dict[str, Any]]
    ingredients: list[dict[str, Any]]

    def entity(self, entity_id: str) -> dict[str, Any] | None:
        return next((e for e in self.entities if e["id"] == entity_id), None)


def _load(path: Path) -> list[dict[str, Any]]:
    with path.open(encoding="utf-8") as f:
        data = json.load(f)
    if not isinstance(data, list):
        raise ValueError(f"{path.name}: listát várunk")
    return data


def validate_rules(rules: list[dict[str, Any]], entities: list[dict[str, Any]]) -> list[str]:
    """A TS `validateRules` tükre: forrás nélküli szabály nem engedélyezett, reviewed-hez reviewer kell."""
    errs: list[str] = []
    ids: set[str] = set()
    known = {e["id"] for e in entities}
    classes = {f"class:{c}" for e in entities for c in e.get("classes", [])}
    for r in rules:
        rid = r.get("id", "?")
        if rid in ids:
            errs.append(f"{rid}: duplikált szabály-azonosító")
        ids.add(rid)
        if r.get("severity") not in SEVERITIES:
            errs.append(f"{rid}: ismeretlen súlyosság")
        if r.get("evidence") not in EVIDENCE:
            errs.append(f"{rid}: ismeretlen evidenciaszint")
        for side in (r.get("a"), r.get("b")):
            if side not in known and side not in classes:
                errs.append(f"{rid}: ismeretlen entitás/osztály: {side}")
        if not r.get("sources"):
            errs.append(f"{rid}: forrás nélküli szabály nem engedélyezett")
        for s in r.get("sources", []):
            if s.get("verified") and not s.get("url"):
                errs.append(f"{rid}: \"verified\" forráshoz kell url")
        if r.get("reviewStatus") == "reviewed" and not (r.get("reviewedBy") and r.get("reviewedAt")):
            errs.append(f"{rid}: \"reviewed\" állapothoz kell reviewedBy és reviewedAt")
    return errs


def validate_records(items: list[dict[str, Any]], label: str) -> list[str]:
    errs: list[str] = []
    ids: set[str] = set()
    for i in items:
        iid = i.get("id", "?")
        if iid in ids:
            errs.append(f"{label}:{iid}: duplikált azonosító")
        ids.add(iid)
        if not i.get("sources"):
            errs.append(f"{label}:{iid}: forrás nélküli bejegyzés")
    return errs


def load_knowledge(data_dir: Path | None = None) -> Knowledge:
    """Betölt és validál; hibás adatnál NEM indul el (fail-safe)."""
    d = data_dir or Path(os.environ.get("ALCHEMIA_DATA_DIR", DEFAULT_DATA_DIR))
    k = Knowledge(
        entities=_load(d / "entities.seed.json"),
        rules=_load(d / "interactions.seed.json"),
        plants=_load(d / "plants.seed.json"),
        ingredients=_load(d / "ingredients.seed.json"),
    )
    errs = validate_rules(k.rules, k.entities) + validate_records(k.plants, "plant") + validate_records(k.ingredients, "ingredient")
    if errs:
        raise ValueError("Érvénytelen tudásbázis: " + "; ".join(errs))
    return k


def search_plants(plants: list[dict[str, Any]], query: str) -> list[dict[str, Any]]:
    q = fold(query)
    if not q:
        return plants
    out = []
    for p in plants:
        hay = [p["scientificName"], *p.get("synonyms", []), *p["names"]["hu"], *p["names"]["en"], *p.get("compounds", [])]
        if any(q in fold(s) for s in hay):
            out.append(p)
    return out
