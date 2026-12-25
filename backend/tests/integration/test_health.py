"""Integration tests for foundation API endpoints, health separation, errors, and CORS."""

import pytest
from fastapi.testclient import TestClient

from app.api.routes import health as health_routes
from app.providers.embedding_provider import check_embedding_provider_status
from app.providers.llm_provider import check_llm_provider_status


def test_root_returns_api_metadata(client: TestClient) -> None:
    response = client.get("/")
    assert response.status_code == 200
    body = response.json()
    assert body["name"] == "OpsFlo AI API"
    assert body["health"] == "/api/v1/health"
    assert body["docs"] == "/docs"


def test_liveness_check_succeeds_without_database_access(
    client: TestClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    def fail_if_called(*_args, **_kwargs):
        raise AssertionError("Liveness check must not access SQLite.")

    monkeypatch.setattr(health_routes, "check_sqlite_health", fail_if_called)

    response = client.get("/api/v1/health/live")
    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "alive"
    assert body["service"] == "opsflo-ai-backend"
    assert body["uptime_seconds"] >= 0


def test_readiness_check_returns_200_with_working_sqlite(client: TestClient) -> None:
    response = client.get("/api/v1/health/ready")
    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "ready"
    assert body["checks"]["sqlite"]["status"] == "healthy"


def test_readiness_check_returns_503_when_sqlite_fails(
    client: TestClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setattr(
        health_routes,
        "check_sqlite_health",
        lambda _path: {
            "status": "unhealthy",
            "message": "SQLite connection failed: OperationalError",
        },
    )

    response = client.get("/api/v1/health/ready")
    assert response.status_code == 503
    body = response.json()
    assert body["status"] == "not_ready"
    assert body["checks"]["sqlite"]["status"] == "unhealthy"


def test_health_endpoint_checks_real_components_with_missing_api_key(
    client: TestClient,
) -> None:
    response = client.get("/api/v1/health")
    assert response.status_code == 200
    body = response.json()

    assert body["status"] == "healthy"
    assert body["service"] == "opsflo-ai-backend"
    assert body["uptime_seconds"] >= 0

    components = body["components"]
    assert components["backend"]["status"] == "healthy"
    assert components["sqlite"]["status"] == "healthy"
    assert components["llm_provider"]["status"] == "not_configured"
    assert components["embedding_provider"]["status"] == "not_configured"
    assert "chromadb" in components


def test_unsupported_provider_uses_standardized_error_status(test_settings) -> None:
    test_settings.llm_provider = "unknown_vendor"
    test_settings.embedding_provider = "unknown_vendor"

    assert check_llm_provider_status(test_settings)["status"] == "error"
    assert check_embedding_provider_status(test_settings)["status"] == "error"


def test_unknown_route_returns_standard_error_envelope(client: TestClient) -> None:
    response = client.get("/api/v1/does-not-exist")
    assert response.status_code == 404
    body = response.json()
    assert body["error"]["code"] == "NOT_FOUND"
    assert "message" in body["error"]


def test_cors_header_allows_configured_frontend_origin(client: TestClient) -> None:
    response = client.get(
        "/api/v1/health",
        headers={"Origin": "http://localhost:5173"},
    )
    assert response.status_code == 200
    assert response.headers.get("access-control-allow-origin") == "http://localhost:5173"


def test_cors_origins_list_strips_trailing_slashes_and_whitespace() -> None:
    from app.core.config import Settings

    cfg = Settings(
        cors_origins=" https://opsflo-ai.vercel.app/ , https://preview.opsflo.vercel.app// , http://localhost:5173 "
    )
    assert cfg.cors_origins_list == [
        "https://opsflo-ai.vercel.app",
        "https://preview.opsflo.vercel.app",
        "http://localhost:5173",
    ]
