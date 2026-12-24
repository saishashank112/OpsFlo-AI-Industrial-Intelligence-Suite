"""Deterministic fallback classifier used when the LLM is unavailable or invalid."""

import re
from typing import Optional

from app.modules.maintenance_agent.priority_engine import assign_priority
from app.modules.maintenance_agent.schemas import (
    ClassificationMethod,
    ClassificationResult,
    ComplaintCategory,
)
from app.providers.llm_provider import ProviderStatus

CATEGORY_KEYWORDS = {
    ComplaintCategory.SENSOR: (
        "sensor",
        "thermocouple",
        "proximity",
        "photoelectric",
        "encoder",
        "transducer",
        "calibration",
        "reading",
        "gauge",
        "detector",
        "signal",
        "false alarm",
    ),
    ComplaintCategory.ELECTRICAL: (
        "breaker",
        "fuse",
        "wiring",
        "wire",
        "voltage",
        "current",
        "power supply",
        "short circuit",
        "spark",
        "sparking",
        "panel",
        "relay",
        "contactor",
        "trip",
        "tripped",
        "electrical",
        "circuit",
        "shock",
        "blackout",
    ),
    ComplaintCategory.MECHANICAL: (
        "conveyor",
        "belt",
        "bearing",
        "gear",
        "gearbox",
        "shaft",
        "pump",
        "valve",
        "motor",
        "hydraulic",
        "pneumatic",
        "vibration",
        "vibrating",
        "grinding",
        "jam",
        "jammed",
        "alignment",
        "crack",
        "leak",
        "mechanical",
        "chain",
        "pulley",
    ),
}


def _matches_keyword(text: str, keyword: str) -> bool:
    """Match keywords on word boundaries to avoid false hits like 'wire' in 'wireless'."""
    pattern = r"\b" + re.escape(keyword) + r"\b"
    return re.search(pattern, text) is not None


def classify_category_deterministically(complaint: str) -> ComplaintCategory:
    """Assign a single permitted category using transparent keyword scoring."""
    text = complaint.lower()
    scores = {
        category: sum(1 for kw in keywords if _matches_keyword(text, kw))
        for category, keywords in CATEGORY_KEYWORDS.items()
    }
    best_category, best_score = max(scores.items(), key=lambda item: item[1])
    if best_score == 0:
        return ComplaintCategory.UNKNOWN
    return best_category


def classify_with_fallback(
    complaint: str,
    fallback_reason: Optional[str],
    provider_status: ProviderStatus,
) -> ClassificationResult:
    """Return a validated deterministic classification with explicit fallback metadata."""
    category = classify_category_deterministically(complaint)
    priority = assign_priority(complaint)

    if category == ComplaintCategory.UNKNOWN:
        reasoning = (
            "Rule-based fallback could not match a specific fault domain "
            "(Electrical, Mechanical, or Sensor) from the complaint text."
        )
    else:
        reasoning = (
            f"Rule-based fallback identified {category.value.lower()} fault indicators "
            f"and assigned {priority.value} priority."
        )

    return ClassificationResult(
        category=category,
        priority=priority,
        reasoning=reasoning,
        classification_method=ClassificationMethod.DETERMINISTIC_FALLBACK,
        fallback_reason=fallback_reason,
        provider_status=provider_status,
    )
