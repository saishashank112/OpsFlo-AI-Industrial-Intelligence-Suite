"""AI orchestration for Task 1 complaint classification with safe fallback."""

import json
import logging

from pydantic import ValidationError

from app.modules.maintenance_agent.fallback_classifier import classify_with_fallback
from app.modules.maintenance_agent.prompts import (
    SYSTEM_INSTRUCTION,
    build_classification_prompt,
)
from app.modules.maintenance_agent.schemas import (
    ClassificationMethod,
    ClassificationOutput,
    ClassificationResult,
)
from app.providers.llm_provider import (
    LLMNotConfiguredError,
    LLMProvider,
    LLMProviderError,
    LLMRateLimitError,
    LLMTimeoutError,
)

logger = logging.getLogger(__name__)


class MaintenanceClassifier:
    """Orchestrates LLM classification, strict Pydantic validation, and fallback."""

    def __init__(self, llm_provider: LLMProvider) -> None:
        self.llm_provider = llm_provider

    def classify(self, complaint: str) -> ClassificationResult:
        """Classify a complaint, never leaking invalid model output or faking LLM calls."""
        prompt = build_classification_prompt(complaint)

        try:
            raw_response = self.llm_provider.generate_text(
                prompt=prompt,
                system_instruction=SYSTEM_INSTRUCTION,
            )
        except LLMNotConfiguredError:
            logger.info("LLM not configured; using deterministic fallback classifier.")
            return classify_with_fallback(
                complaint,
                fallback_reason="not_configured",
                provider_status="not_configured",
            )
        except LLMTimeoutError:
            logger.warning("LLM request timed out; using deterministic fallback classifier.")
            return classify_with_fallback(
                complaint,
                fallback_reason="timeout",
                provider_status="unavailable",
            )
        except LLMRateLimitError:
            logger.warning("LLM rate limit reached; using deterministic fallback classifier.")
            return classify_with_fallback(
                complaint,
                fallback_reason="rate_limited",
                provider_status="rate_limited",
            )
        except LLMProviderError as exc:
            logger.warning("LLM provider error (%s); using deterministic fallback.", exc)
            return classify_with_fallback(
                complaint,
                fallback_reason="provider_error",
                provider_status="error",
            )

        try:
            parsed = json.loads(raw_response)
        except (json.JSONDecodeError, TypeError):
            logger.warning("LLM returned malformed JSON; using deterministic fallback.")
            return classify_with_fallback(
                complaint,
                fallback_reason="invalid_json",
                provider_status="error",
            )

        try:
            validated = ClassificationOutput.model_validate(parsed)
        except ValidationError:
            logger.warning(
                "LLM JSON failed Pydantic enum/schema validation; using deterministic fallback."
            )
            return classify_with_fallback(
                complaint,
                fallback_reason="schema_validation_failed",
                provider_status="error",
            )

        return ClassificationResult(
            category=validated.category,
            priority=validated.priority,
            reasoning=validated.reasoning,
            classification_method=ClassificationMethod.LLM,
            fallback_reason=None,
            provider_status="configured",
        )
