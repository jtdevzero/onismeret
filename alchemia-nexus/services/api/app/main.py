"""Alchemia Nexus API v1 – NYILVÁNOS tudásbázis szolgáltatása (csak olvasás).

Tervezési döntések (ADR-0003):
- Privát egészségadatot nem fogad és nem tárol (local-first); ezért nincs felhasználói hitelesítés ezen a szinten.
- A klinikailag nem átnézett funkció (interakció-ellenőrzés) alapból KI van kapcsolva (ALCHEMIA_ENABLE_CLINICAL=1 kell).
- Egységes hibaformátum, lapozás (max 100), szigorú bemenet-validáció, biztonsági fejlécek, zárt CORS.
"""
from __future__ import annotations

import os
from typing import Any

from fastapi import FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field
from starlette.exceptions import HTTPException as StarletteHTTPException

from .knowledge import Knowledge, load_knowledge, search_plants
from .shield import check_interactions

API_VERSION = "0.1.0"
MAX_LIMIT = 100
MAX_CHECK_ENTITIES = 20


def clinical_enabled() -> bool:
    return os.environ.get("ALCHEMIA_ENABLE_CLINICAL") == "1"


class CheckRequest(BaseModel):
    entityIds: list[str] = Field(min_length=1, max_length=MAX_CHECK_ENTITIES)
    allergies: list[str] = Field(default_factory=list, max_length=50)


def error(status: int, code: str, message: str, details: Any = None) -> JSONResponse:
    body: dict[str, Any] = {"error": {"code": code, "message": message}}
    if details is not None:
        body["error"]["details"] = details
    return JSONResponse(status_code=status, content=body)


def create_app(knowledge: Knowledge | None = None) -> FastAPI:
    k = knowledge or load_knowledge()
    app = FastAPI(title="Alchemia Nexus API", version=API_VERSION,
                  description="Nyilvános tudásbázis. Oktatási/információs célú; nem orvosi eszköz.")

    @app.middleware("http")
    async def security_headers(request: Request, call_next):  # type: ignore[no-untyped-def]
        resp = await call_next(request)
        resp.headers["X-Content-Type-Options"] = "nosniff"
        resp.headers["X-Frame-Options"] = "DENY"
        resp.headers["Referrer-Policy"] = "no-referrer"
        return resp

    @app.exception_handler(StarletteHTTPException)
    async def http_error(_: Request, exc: StarletteHTTPException) -> JSONResponse:
        detail = exc.detail
        if isinstance(detail, dict) and "code" in detail:
            return error(exc.status_code, detail["code"], detail.get("message", ""), detail.get("details"))
        return error(exc.status_code, "http_error", str(detail))

    @app.exception_handler(RequestValidationError)
    async def validation_error(_: Request, exc: RequestValidationError) -> JSONResponse:
        return error(422, "validation_error", "Érvénytelen kérés.", [{"loc": list(e["loc"]), "msg": e["msg"]} for e in exc.errors()])

    def page(items: list[dict[str, Any]], limit: int, offset: int) -> dict[str, Any]:
        return {"items": items[offset: offset + limit], "total": len(items), "limit": limit, "offset": offset}

    @app.get("/api/v1/health")
    def health() -> dict[str, Any]:
        return {
            "status": "ok", "version": API_VERSION, "clinicalFeaturesEnabled": clinical_enabled(),
            "knowledge": {"plants": len(k.plants), "ingredients": len(k.ingredients), "entities": len(k.entities), "rules": len(k.rules)},
            "notice": "A tudásbázis szakmailag nem átnézett bejegyzéseket tartalmaz (reviewStatus: unreviewed).",
        }

    @app.get("/api/v1/plants")
    def plants(q: str = "", limit: int = 20, offset: int = 0) -> dict[str, Any]:
        if not (1 <= limit <= MAX_LIMIT) or offset < 0:
            raise HTTPException(422, {"code": "bad_pagination", "message": f"limit 1..{MAX_LIMIT}, offset >= 0"})
        return page(search_plants(k.plants, q), limit, offset)

    @app.get("/api/v1/plants/{plant_id}")
    def plant(plant_id: str) -> dict[str, Any]:
        p = next((x for x in k.plants if x["id"] == plant_id), None)
        if p is None:
            raise HTTPException(404, {"code": "not_found", "message": "Ismeretlen növény."})
        return p

    @app.get("/api/v1/drugs")
    def drugs(limit: int = 20, offset: int = 0) -> dict[str, Any]:
        if not (1 <= limit <= MAX_LIMIT) or offset < 0:
            raise HTTPException(422, {"code": "bad_pagination", "message": f"limit 1..{MAX_LIMIT}, offset >= 0"})
        return page(k.ingredients, limit, offset)

    @app.post("/api/v1/interactions/check")
    def interactions_check(req: CheckRequest) -> dict[str, Any]:
        if not clinical_enabled():
            raise HTTPException(403, {"code": "feature_disabled",
                                      "message": "A klinikailag nem átnézett interakció-ellenőrzés alapból ki van kapcsolva."})
        ids = list(dict.fromkeys(req.entityIds))
        unknown = [i for i in ids if k.entity(i) is None]
        if unknown:
            raise HTTPException(404, {"code": "unknown_entity", "message": "Ismeretlen entitás.", "details": unknown})
        items = [k.entity(i) for i in ids]
        return check_interactions([e for e in items if e is not None], k.rules, req.allergies)

    return app
