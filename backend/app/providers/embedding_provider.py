"""Abstract embedding provider interface, typed errors, and Gemini adapter."""

from abc import ABC, abstractmethod
from typing import Dict, List

from app.core.config import Settings


class EmbeddingProviderError(Exception):
    """Base exception raised by embedding providers."""


class EmbeddingNotConfiguredError(EmbeddingProviderError):
    """Raised when required embedding provider credentials are missing."""


class EmbeddingRateLimitError(EmbeddingProviderError):
    """Raised when the embedding provider rejects requests due to quota/rate limits."""


class EmbeddingTimeoutError(EmbeddingProviderError):
    """Raised when an embedding request times out."""


class EmbeddingProvider(ABC):
    """Interface for text embedding providers used by the RAG module."""

    @abstractmethod
    def embed_texts(self, texts: List[str]) -> List[List[float]]:
        """Generate vector embeddings for a batch of text strings."""

    @abstractmethod
    def health_check(self) -> Dict[str, str]:
        """Return honest readiness status without fabricating vectors."""


class GeminiEmbeddingProvider(EmbeddingProvider):
    """Lazy Gemini embedding adapter using the official google-genai SDK."""

    def __init__(self, api_key: str, model: str, batch_size: int = 32) -> None:
        self.api_key = api_key.strip()
        self.model = model.strip()
        self.batch_size = max(1, batch_size)

    def embed_texts(self, texts: List[str]) -> List[List[float]]:
        if not texts:
            return []
        if not self.api_key:
            raise EmbeddingNotConfiguredError(
                "GEMINI_API_KEY is not configured for embedding generation."
            )

        try:
            from google import genai
        except ImportError as exc:
            raise EmbeddingProviderError("google-genai SDK is not installed.") from exc

        client = genai.Client(api_key=self.api_key)
        all_embeddings: List[List[float]] = []

        for start in range(0, len(texts), self.batch_size):
            batch = texts[start : start + self.batch_size]
            try:
                response = client.models.embed_content(
                    model=self.model,
                    contents=batch,
                )
            except TimeoutError as exc:
                raise EmbeddingTimeoutError("Embedding request timed out.") from exc
            except Exception as exc:
                msg = str(exc).lower()
                if "429" in msg or "rate" in msg or "quota" in msg:
                    raise EmbeddingRateLimitError(
                        "Embedding provider rate limit exceeded."
                    ) from exc
                if "timeout" in msg or "timed out" in msg:
                    raise EmbeddingTimeoutError("Embedding request timed out.") from exc
                raise EmbeddingProviderError(
                    f"Embedding provider request failed: {type(exc).__name__}"
                ) from exc

            raw_embeddings = getattr(response, "embeddings", None)
            if not raw_embeddings or len(raw_embeddings) != len(batch):
                raise EmbeddingProviderError(
                    "Embedding provider returned an unexpected number of vectors."
                )

            for item in raw_embeddings:
                values = getattr(item, "values", None)
                if not values:
                    raise EmbeddingProviderError(
                        "Embedding provider returned an empty vector."
                    )
                all_embeddings.append([float(v) for v in values])

        return all_embeddings

    def health_check(self) -> Dict[str, str]:
        if not self.api_key:
            return {
                "status": "not_configured",
                "message": (
                    f"GEMINI_API_KEY is not set "
                    f"(provider=gemini, model={self.model})."
                ),
            }
        return {
            "status": "configured",
            "message": f"Gemini embedding provider configured (model={self.model}).",
        }


def check_embedding_provider_status(settings: Settings) -> Dict[str, str]:
    """Inspect embedding configuration without making billable API calls."""
    provider = settings.embedding_provider.strip().lower()
    if provider == "gemini":
        return GeminiEmbeddingProvider(
            api_key=settings.gemini_api_key,
            model=settings.active_embedding_model,
        ).health_check()
    return {
        "status": "error",
        "message": f"Configured embedding provider '{provider}' is not supported.",
    }
