"""Integration tests for Task 1 Maintenance Agent REST API and SQLite persistence."""

from fastapi.testclient import TestClient


def test_create_retrieve_and_persist_complaint_with_missing_api_key(
    client: TestClient,
) -> None:
    create_resp = client.post(
        "/api/v1/maintenance/complaints",
        json={
            "complaint": "The conveyor belt has suddenly stopped and the motor is making an unusual noise."
        },
    )
    assert create_resp.status_code == 201
    created = create_resp.json()

    assert created["id"]
    assert created["category"] == "Mechanical"
    assert created["priority"] == "High"
    assert created["status"] == "Open"
    assert created["classification_method"] == "deterministic_fallback"
    assert created["fallback_reason"] == "not_configured"
    assert created["provider_status"] == "not_configured"
    assert created["created_at"]
    assert created["updated_at"]

    get_resp = client.get(f"/api/v1/maintenance/complaints/{created['id']}")
    assert get_resp.status_code == 200
    assert get_resp.json()["id"] == created["id"]


def test_get_unknown_complaint_returns_404_error_envelope(client: TestClient) -> None:
    response = client.get("/api/v1/maintenance/complaints/non-existent-id")
    assert response.status_code == 404
    assert response.json()["error"]["code"] == "NOT_FOUND"


def test_empty_complaint_returns_422_validation_error(client: TestClient) -> None:
    response = client.post(
        "/api/v1/maintenance/complaints",
        json={"complaint": "    "},
    )
    assert response.status_code == 422
    assert response.json()["error"]["code"] == "VALIDATION_ERROR"


def test_history_search_filters_and_live_statistics(client: TestClient) -> None:
    samples = [
        "Circuit breaker tripped and sparks appeared in the main electrical panel.",
        "The conveyor belt jammed with a loud grinding noise.",
        "Temperature sensor reading is drifting intermittently.",
        "Something seems unclear near the north aisle.",
    ]
    for text in samples:
        resp = client.post("/api/v1/maintenance/complaints", json={"complaint": text})
        assert resp.status_code == 201

    all_resp = client.get("/api/v1/maintenance/complaints")
    assert all_resp.status_code == 200
    assert len(all_resp.json()) == 4

    elec_resp = client.get("/api/v1/maintenance/complaints?category=Electrical")
    assert elec_resp.status_code == 200
    assert len(elec_resp.json()) == 1
    assert elec_resp.json()[0]["category"] == "Electrical"

    high_resp = client.get("/api/v1/maintenance/complaints?priority=High")
    assert high_resp.status_code == 200
    assert len(high_resp.json()) == 2

    search_resp = client.get("/api/v1/maintenance/complaints?search=temperature")
    assert search_resp.status_code == 200
    assert len(search_resp.json()) == 1
    assert search_resp.json()[0]["category"] == "Sensor"

    stats_resp = client.get("/api/v1/maintenance/statistics")
    assert stats_resp.status_code == 200
    stats = stats_resp.json()
    assert stats["total_complaints"] == 4
    assert stats["by_category"] == {
        "Electrical": 1,
        "Mechanical": 1,
        "Sensor": 1,
        "Unknown": 1,
    }
    assert stats["by_priority"] == {"High": 2, "Medium": 1, "Low": 1}
    assert stats["by_status"]["Open"] == 4
    assert stats["by_classification_method"]["deterministic_fallback"] == 4
