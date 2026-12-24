"""Unit tests for Task 1 deterministic rules, schemas, and AI classifier."""

import json
from typing import Dict

import pytest
from pydantic import ValidationError

from app.modules.maintenance_agent.classifier import MaintenanceClassifier
from app.modules.maintenance_agent.fallback_classifier import classify_with_fallback
from app.modules.maintenance_agent.priority_engine import assign_priority
from app.modules.maintenance_agent.schemas import (
    ClassificationMethod,
    ComplaintCategory,
    ComplaintCreateRequest,
    ComplaintPriority,
)
from app.providers.llm_provider import (
    LLMNotConfiguredError,
    LLMProvider,
    LLMRateLimitError,
    LLMTimeoutError,
)


class StubLLMProvider(LLMProvider):
    """Configurable mock LLM provider for offline unit tests."""

    def __init__(self, response: str = "", error: Exception | None = None) -> None:
        self.response = response
        self.error = error

    def generate_text(self, prompt: str, system_instruction: str = "") -> str:
        if self.error is not None:
            raise self.error
        return self.response

    def health_check(self) -> Dict[str, str]:
        return {"status": "configured", "message": "stub"}


@pytest.mark.parametrize(
    ("complaint", "expected_priority"),
    [
        ("The motor is overheating and emitting smoke.", ComplaintPriority.HIGH),
        ("The conveyor belt has suddenly stopped and is making an unusual noise.", ComplaintPriority.HIGH),
        ("Intermittent warning alarm with drifting pressure reading.", ComplaintPriority.MEDIUM),
        ("Minor paint scratch on the outer guard door, routine inspection.", ComplaintPriority.LOW),
    ],
)
def test_priority_engine_assigns_all_levels_deterministically(
    complaint: str, expected_priority: ComplaintPriority
) -> None:
    assert assign_priority(complaint) == expected_priority


@pytest.mark.parametrize(
    ("complaint", "expected_category"),
    [
        ("Circuit breaker tripped and sparks appeared in the electrical panel.", ComplaintCategory.ELECTRICAL),
        ("The conveyor belt jammed and the gearbox is grinding loudly.", ComplaintCategory.MECHANICAL),
        ("The proximity sensor signal is giving erratic readings.", ComplaintCategory.SENSOR),
        ("Something feels slightly off today near bay three.", ComplaintCategory.UNKNOWN),
    ],
)
def test_fallback_classifier_covers_all_four_categories(
    complaint: str, expected_category: ComplaintCategory
) -> None:
    result = classify_with_fallback(
        complaint,
        fallback_reason="not_configured",
        provider_status="not_configured",
    )
    assert result.category == expected_category
    assert result.classification_method == ClassificationMethod.DETERMINISTIC_FALLBACK
    assert result.fallback_reason == "not_configured"
    assert result.provider_status == "not_configured"


@pytest.mark.parametrize("bad_input", ["", "   ", "abc"])
def test_create_request_rejects_empty_or_too_short_complaint(bad_input: str) -> None:
    with pytest.raises(ValidationError):
        ComplaintCreateRequest(complaint=bad_input)


def test_classifier_uses_validated_llm_json_when_available() -> None:
    payload = json.dumps(
        {
            "category": "Mechanical",
            "priority": "High",
            "reasoning": "Sudden stoppage and unusual motor noise indicate a mechanical fault.",
        }
    )
    classifier = MaintenanceClassifier(StubLLMProvider(response=payload))
    result = classifier.classify(
        "The conveyor belt has suddenly stopped and the motor is making an unusual noise."
    )
    assert result.category == ComplaintCategory.MECHANICAL
    assert result.priority == ComplaintPriority.HIGH
    assert result.classification_method == ClassificationMethod.LLM
    assert result.fallback_reason is None
    assert result.provider_status == "configured"


@pytest.mark.parametrize(
    ("provider", "expected_reason", "expected_status"),
    [
        (StubLLMProvider(error=LLMNotConfiguredError()), "not_configured", "not_configured"),
        (StubLLMProvider(error=LLMTimeoutError()), "timeout", "unavailable"),
        (StubLLMProvider(error=LLMRateLimitError()), "rate_limited", "rate_limited"),
        (StubLLMProvider(response="not valid json {{"), "invalid_json", "error"),
        (
            StubLLMProvider(
                response=json.dumps(
                    {
                        "category": "HydraulicMagic",
                        "priority": "High",
                        "reasoning": "Invalid category from model.",
                    }
                )
            ),
            "schema_validation_failed",
            "error",
        ),
        (
            StubLLMProvider(
                response=json.dumps(
                    {
                        "category": "Mechanical",
                        "priority": "CRITICAL_URGENT",
                        "reasoning": "Invalid priority from model.",
                    }
                )
            ),
            "schema_validation_failed",
            "error",
        ),
    ],
)
def test_classifier_falls_back_transparently_on_llm_failures(
    provider: StubLLMProvider,
    expected_reason: str,
    expected_status: str,
) -> None:
    classifier = MaintenanceClassifier(provider)
    result = classifier.classify("The conveyor belt suddenly stopped.")

    assert result.category == ComplaintCategory.MECHANICAL
    assert result.priority == ComplaintPriority.HIGH
    assert result.classification_method == ClassificationMethod.DETERMINISTIC_FALLBACK
    assert result.fallback_reason == expected_reason
    assert result.provider_status == expected_status
