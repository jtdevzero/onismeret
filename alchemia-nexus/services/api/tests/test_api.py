import json
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app.knowledge import load_knowledge, validate_rules
from app.main import create_app
from app.shield import check_interactions

ROOT = Path(__file__).resolve().parents[3]
CONTRACT = json.loads((ROOT / "data" / "contract" / "shield-cases.json").read_text(encoding="utf-8"))


@pytest.fixture()
def client(monkeypatch):
    monkeypatch.delenv("ALCHEMIA_ENABLE_CLINICAL", raising=False)
    return TestClient(create_app())


@pytest.fixture()
def clinical_client(monkeypatch):
    monkeypatch.setenv("ALCHEMIA_ENABLE_CLINICAL", "1")
    return TestClient(create_app())


# ---- adat ----
def test_knowledge_loads_and_validates():
    k = load_knowledge()
    assert validate_rules(k.rules, k.entities) == []
    assert all(r["reviewStatus"] == "unreviewed" for r in k.rules)


def test_invalid_knowledge_refuses_to_start(tmp_path):
    for name in ("entities", "interactions", "plants", "ingredients"):
        (tmp_path / f"{name}.seed.json").write_text("[]", encoding="utf-8")
    (tmp_path / "interactions.seed.json").write_text(
        json.dumps([{"id": "x", "a": "nincs", "b": "nincs", "severity": "major", "evidence": "high", "sources": [], "reviewStatus": "unreviewed"}]),
        encoding="utf-8")
    with pytest.raises(ValueError, match="Érvénytelen tudásbázis"):
        load_knowledge(tmp_path)


# ---- szerződés: ugyanaz a viselkedés, mint a TS motornál ----
@pytest.mark.parametrize("case", CONTRACT["cases"], ids=lambda c: c["name"])
def test_shield_matches_shared_contract(case):
    k = load_knowledge()
    entities = k.entities + CONTRACT["extraEntities"]
    by_id = {e["id"]: e for e in entities}
    res = check_interactions([by_id[i] for i in case["items"]], k.rules, case["allergies"])
    got = [{"type": f["type"], "severity": f["severity"], "ruleId": f.get("ruleId"), "entities": f["entities"]} for f in res["findings"]]
    assert got == case["expect"]
    assert "nem jelenti" in " ".join(res["warnings"])
    for f in res["findings"]:
        assert f["limitations"] and f["nextStepsHu"] and f["nextStepsEn"]


# ---- API ----
def test_health(client):
    r = client.get("/api/v1/health")
    assert r.status_code == 200
    body = r.json()
    assert body["status"] == "ok" and body["clinicalFeaturesEnabled"] is False
    assert body["knowledge"]["plants"] >= 5
    assert r.headers["x-content-type-options"] == "nosniff"


def test_plants_search_is_accent_insensitive(client):
    r = client.get("/api/v1/plants", params={"q": "orbancfu"})
    assert [p["id"] for p in r.json()["items"]] == ["hypericum_perforatum"]


def test_plants_pagination_and_limits(client):
    r = client.get("/api/v1/plants", params={"limit": 2, "offset": 1})
    b = r.json()
    assert len(b["items"]) == 2 and b["total"] >= 5 and b["offset"] == 1
    bad = client.get("/api/v1/plants", params={"limit": 1000})
    assert bad.status_code == 422 and bad.json()["error"]["code"] == "bad_pagination"


def test_plant_detail_and_structured_404(client):
    assert client.get("/api/v1/plants/digitalis_purpurea").json()["toxicity"]["level"] == "high"
    r = client.get("/api/v1/plants/nincs")
    assert r.status_code == 404 and r.json() == {"error": {"code": "not_found", "message": "Ismeretlen növény."}}


def test_drugs_list(client):
    r = client.get("/api/v1/drugs")
    assert any("B01AA03" in d["atc"] for d in r.json()["items"])


def test_interaction_check_disabled_by_default(client):
    r = client.post("/api/v1/interactions/check", json={"entityIds": ["warfarin", "ibuprofen"]})
    assert r.status_code == 403 and r.json()["error"]["code"] == "feature_disabled"


def test_interaction_check_enabled_returns_full_result(clinical_client):
    r = clinical_client.post("/api/v1/interactions/check", json={"entityIds": ["warfarin", "ibuprofen"]})
    assert r.status_code == 200
    f = r.json()["findings"][0]
    assert f["severity"] == "major" and f["reviewStatus"] == "unreviewed" and f["limitations"]
    assert r.json()["disclaimerHu"]


def test_interaction_check_unknown_entity_and_validation(clinical_client):
    r = clinical_client.post("/api/v1/interactions/check", json={"entityIds": ["warfarin", "nincs_ilyen"]})
    assert r.status_code == 404 and r.json()["error"]["details"] == ["nincs_ilyen"]
    assert clinical_client.post("/api/v1/interactions/check", json={"entityIds": []}).status_code == 422
    too_many = {"entityIds": [f"x{i}" for i in range(21)]}
    assert clinical_client.post("/api/v1/interactions/check", json=too_many).json()["error"]["code"] == "validation_error"


def test_no_cors_and_no_private_endpoints(client):
    r = client.get("/api/v1/health", headers={"Origin": "https://evil.example"})
    assert "access-control-allow-origin" not in r.headers
    paths = {route.path for route in client.app.routes}
    assert not any(p.startswith(("/api/v1/profiles", "/api/v1/measurements", "/api/v1/documents")) for p in paths)
