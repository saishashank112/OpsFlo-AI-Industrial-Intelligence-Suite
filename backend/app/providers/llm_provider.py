"""Abstract LLM provider interface, typed errors, and honest configuration status."""

from abc import ABC, abstractmethod
from typing import Dict, Literal

from app.core.config import Settings

ProviderStatus = Literal[
    "configured",
    "not_configured",
    "unavailable",
    "rate_limited",
    "error",
]


class LLMProviderError(Exception):
    """Base error raised by LLM providers."""


class LLMNotConfiguredError(LLMProviderError):
    """Raised when required provider credentials are missing."""


class LLMTimeoutError(LLMProviderError):
    """Raised when an LLM request exceeds its timeout."""


class LLMRateLimitError(LLMProviderError):
    """Raised when an LLM provider returns a rate-limit or quota error."""


class LLMProvider(ABC):
    """Interface for text/structured generation providers (e.g., Gemini)."""

    @abstractmethod
    def generate_text(self, prompt: str, system_instruction: str = "") -> str:
        """Generate a text response from the underlying LLM."""

    @abstractmethod
    def health_check(self) -> Dict[str, str]:
        """Return honest readiness status without fabricating AI outputs."""


class GeminiLLMProvider(LLMProvider):
    """Lazy Gemini adapter using the official google-genai SDK when configured."""

    def __init__(self, api_key: str, model: str) -> None:
        self.api_key = api_key.strip()
        self.model = model

    def generate_text(self, prompt: str, system_instruction: str = "") -> str:
        if not self.api_key:
            raise LLMNotConfiguredError("GEMINI_API_KEY is not set.")

        try:
            from google import genai
            from google.genai import types
        except ImportError as exc:
            raise LLMProviderError("google-genai SDK is not installed.") from exc

        try:
            client = genai.Client(api_key=self.api_key)
            config = (
                types.GenerateContentConfig(
                    system_instruction=system_instruction,
                    response_mime_type="application/json",
                )
                if system_instruction
                else types.GenerateContentConfig(response_mime_type="application/json")
            )
            response = client.models.generate_content(
                model=self.model,
                contents=prompt,
                config=config,
            )
            return response.text or ""
        except TimeoutError as exc:
            raise LLMTimeoutError("LLM request timed out.") from exc
        except Exception as exc:
            message = str(exc).lower()
            if "429" in message or "rate" in message or "quota" in message:
                raise LLMRateLimitError("LLM provider rate limit exceeded.") from exc
            if "timeout" in message or "timed out" in message:
                raise LLMTimeoutError("LLM request timed out.") from exc
            raise LLMProviderError(f"LLM provider request failed: {type(exc).__name__}") from exc

    def health_check(self) -> Dict[str, str]:
        if not self.api_key:
            return {
                "status": "not_configured",
                "message": f"GEMINI_API_KEY is not set (provider=gemini, model={self.model}).",
            }
        return {
            "status": "configured",
            "message": f"Gemini API key configured (model={self.model}).",
        }


def check_llm_provider_status(settings: Settings) -> Dict[str, str]:
    """Inspect LLM configuration without making billable API calls."""
    provider = settings.llm_provider.strip().lower()
    if provider == "gemini":
        return GeminiLLMProvider(settings.gemini_api_key, settings.llm_model).health_check()
    return {
        "status": "error",
        "message": f"Configured LLM provider '{provider}' is not supported.",
    }
