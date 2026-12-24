"""Edge-case, security, and DB-constraint tests for Task 1 Maintenance Agent."""

import json
import sqlite3

import pytest
from fastapi.testclient import TestClient

from app.database.sqlite import get_sqlite_connection
from app.modules.maintenance_agent.classifier import MaintenanceClassifier
from app.modules.maintenance_agent.fallback_classifier import (
    classify_category_deterministically,
)
from app.modules.maintenance_agent.schemas import (
    ClassificationMethod,
    ComplaintCategory,
    ComplaintPriority,
)
from app.providers.llm_provider import LLMProvider, LLMProviderError


class FixedLLMProvider(LLMProvider):
    def __init__(self, response: str = "", error: Exception | None = None) -> None:
        self.response = response
        self.error = error

    def generate_text(self, prompt: str, system_instruction: str = "") -> str:
        if self.error:
            raise self.error
        return self.response

    def health_check(self):
        return {"status": "configured", "message": "mock"}


def test_whitespace_padded_short_complaint_returns_422_not_500(
    client: TestClient,
) -> None:
    """Regression test: custom ValueError inside RequestValidationError must serialize cleanly."""
    response = client.post(
        "/api/v1/maintenance/complaints",
        json={"complaint": "  ab  "},
    )
    assert response.status_code == 422
    body = response.json()
    assert body["error"]["code"] == "VALIDATION_ERROR"


def test_complaint_max_length_boundary(client: TestClient) -> None:
    at_limit = "Motor bearing issue. " + ("x" * (2000 - len("Motor bearing issue. ")))
    ok_resp = client.post(
        "/api/v1/maintenance/complaints",
        json={"complaint": at_limit},
    )
    assert ok_resp.status_code == 201

    over_limit = "a" * 2001
    bad_resp = client.post(
        "/api/v1/maintenance/complaints",
        json={"complaint": over_limit},
    )
    assert bad_resp.status_code == 422
    assert bad_resp.json()["error"]["code"] == "VALIDATION_ERROR"


def test_unicode_and_special_characters_and_xss_payload_stored_safely(
    client: TestClient,
) -> None:
    payload = "<script>alert('xss')</script> موتور overheating — 95°C & loud grinding!"
    resp = client.post("/api/v1/maintenance/complaints", json={"complaint": payload})
    assert resp.status_code == 201
    body = resp.json()
    assert body["complaint"] == payload
    assert body["priority"] == "High"


def test_sql_injection_attempt_in_search_and_complaint_is_neutralized(
    client: TestClient,
) -> None:
    client.post(
        "/api/v1/maintenance/complaints",
        json={"complaint": "Conveyor belt stopped suddenly."},
    )
    sqli = "' OR 1=1 --"
    resp = client.get("/api/v1/maintenance/complaints", params={"search": sqli})
    assert resp.status_code == 200
    assert resp.json() == []

    create_sqli = client.post(
        "/api/v1/maintenance/complaints",
        json={"complaint": "Breaker tripped'; DROP TABLE maintenance_complaints; --"},
    )
    assert create_sqli.status_code == 201

    # Table still exists and contains exactly 2 rows
    stats = client.get("/api/v1/maintenance/statistics").json()
    assert stats["total_complaints"] == 2


def test_empty_database_statistics_return_real_zeros(client: TestClient) -> None:
    resp = client.get("/api/v1/maintenance/statistics")
    assert resp.status_code == 200
    assert resp.json() == {
        "total_complaints": 0,
        "by_priority": {"High": 0, "Medium": 0, "Low": 0},
        "by_category": {"Electrical": 0, "Mechanical": 0, "Sensor": 0, "Unknown": 0},
        "by_status": {"Open": 0, "In Progress": 0, "Resolved": 0},
        "by_classification_method": {"llm": 0, "deterministic_fallback": 0},
    }


def test_word_boundary_prevents_false_electrical_matches() -> None:
    assert classify_category_deterministically("Wireless unit lost connection.") == ComplaintCategory.UNKNOWN
    assert classify_category_deterministically("Triple check completed today.") == ComplaintCategory.UNKNOWN


@pytest.mark.parametrize(
    "complaint",
    [
        "The electrical sensor on the mechanical conveyor belt is drifting.",
        "Unit might be completely fine or maybe broken after shift change.",
    ],
)
def test_ambiguous_or_contradictory_complaint_returns_single_valid_enums(
    complaint: str,
) -> None:
    classifier = MaintenanceClassifier(FixedLLMProvider(error=LLMProviderError("outage")))
    result = classifier.classify(complaint)
    assert isinstance(result.category, ComplaintCategory)
    assert isinstance(result.priority, ComplaintPriority)
    assert result.classification_method == ClassificationMethod.DETERMINISTIC_FALLBACK
    assert result.fallback_reason == "provider_error"
    assert result.provider_status == "error"


def test_llm_missing_required_fields_falls_back_transparently() -> None:
    incomplete_json = json.dumps({"category": "Mechanical"})
    classifier = MaintenanceClassifier(FixedLLMProvider(response=incomplete_json))
    result = classifier.classify("Conveyor motor stopped with smoke.")
    assert result.classification_method == ClassificationMethod.DETERMINISTIC_FALLBACK
    assert result.fallback_reason == "schema_validation_failed"
    assert result.provider_status == "error"
    assert result.priority == ComplaintPriority.HIGH


def test_sqlite_check_constraints_reject_invalid_category_and_priority(
    client: TestClient, test_settings
) -> None:
    # Ensure table is initialized via API call
    client.get("/api/v1/maintenance/statistics")

    conn = get_sqlite_connection(test_settings.sqlite_db_path)
    try:
        with pytest.raises(sqlite3.IntegrityError):
            conn.execute(
                """
                INSERT INTO maintenance_complaints (
                    id, complaint, category, priority, reasoning,
                    classification_method, fallback_reason, provider_status,
                    status, created_at, updated_at
                ) VALUES (
                    'bad-1', 'test complaint', 'BogusCategory', 'High', 'test',
                    'llm', NULL, 'configured', 'Open', '2026-12-24T00:00:00Z', '2026-12-24T00:00:00Z'
                )
                """
            )
        with pytest.raises(sqlite3.IntegrityError):
            conn.execute(
                """
                INSERT INTO maintenance_complaints (
                    id, complaint, category, priority, reasoning,
                    classification_method, fallback_reason, provider_status,
                    status, created_at, updated_at
                ) VALUES (
                    'bad-2', 'test complaint', 'Mechanical', 'Extreme', 'test',
                    'llm', NULL, 'configured', 'Open', '2026-12-24T00:00:00Z', '2026-12-24T00:00:00Z'
                )
                """
            )
    finally:
        conn.close()
