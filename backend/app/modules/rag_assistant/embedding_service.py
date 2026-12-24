"""Embedding service validating provider responses and vector dimensions."""

from typing import Dict, List

from app.providers.embedding_provider import (
    EmbeddingProvider,
    EmbeddingProviderError,
)


class EmbeddingService:
    """Wraps an EmbeddingProvider with strict response & dimension validation."""

    def __init__(self, provider: EmbeddingProvider) -> None:
        self.provider = provider

    def embed_chunks(self, texts: List[str]) -> List[List[float]]:
        """Generate and validate embeddings for document chunks."""
        if not texts:
            return []

        vectors = self.provider.embed_texts(texts)

        if len(vectors) != len(texts):
            raise EmbeddingProviderError(
                f"Expected {len(texts)} embeddings but received {len(vectors)}."
            )

        expected_dim = None
        for idx, vector in enumerate(vectors):
            if not vector:
                raise EmbeddingProviderError(
                    f"Received empty embedding vector at index {idx}."
                )
            if expected_dim is None:
                expected_dim = len(vector)
            elif len(vector) != expected_dim:
                raise EmbeddingProviderError(
                    f"Inconsistent embedding dimension at index {idx}: "
                    f"expected {expected_dim}, got {len(vector)}."
                )

        return vectors

    def embed_query(self, query: str) -> List[float]:
        """Generate and validate a single embedding vector for a retrieval query."""
        cleaned = query.strip()
        if not cleaned:
            raise EmbeddingProviderError("Cannot embed an empty query string.")

        vectors = self.embed_chunks([cleaned])
        if len(vectors) != 1 or not vectors[0]:
            raise EmbeddingProviderError("Query embedding response was empty or invalid.")
        return vectors[0]

    def health_check(self) -> Dict[str, str]:
        return self.provider.health_check()
