"""Semantic retrieval service orchestrating query embedding, ChromaDB search & checks."""

import logging
from typing import Dict, List, Set

from fastapi import status

from app.core.config import Settings
from app.core.exceptions import AppException
from app.database.repositories.document_repository import DocumentRepository
from app.modules.rag_assistant.embedding_service import EmbeddingService
from app.modules.rag_assistant.retrieval_filters import filter_and_rank_results
from app.modules.rag_assistant.retrieval_metadata import validate_retrieved_candidate
from app.modules.rag_assistant.retrieval_schemas import (
    RetrievalResponse,
    RetrievalStatus,
    RetrievedChunkItem,
)
from app.modules.rag_assistant.vector_store import ChromaVectorStore, VectorStoreError
from app.providers.embedding_provider import (
    EmbeddingNotConfiguredError,
    EmbeddingProviderError,
    EmbeddingRateLimitError,
    EmbeddingTimeoutError,
)

logger = logging.getLogger(__name__)


class RetrievalService:
    """Performs embedding-based semantic retrieval without keyword fallback."""

    def __init__(
        self,
        settings: Settings,
        repository: DocumentRepository,
        embedding_service: EmbeddingService,
        vector_store: ChromaVectorStore,
    ) -> None:
        self.settings = settings
        self.repository = repository
        self.embedding_service = embedding_service
        self.vector_store = vector_store

    def retrieve(self, query: str, top_k: int | None = None) -> RetrievalResponse:
        """Retrieve ranked, traceable maintenance document excerpts for a question."""
        cleaned_query = query.strip()
        effective_top_k = top_k if top_k is not None else self.settings.rag_top_k
        min_sim = self.settings.rag_min_similarity

        # 1. Inspect SQLite indexed documents first (fast, avoids paid embedding call on empty DB)
        indexed_docs = self.repository.list_documents(indexing_status="indexed")
        if not indexed_docs:
            return RetrievalResponse(
                query=cleaned_query,
                retrieval_status=RetrievalStatus.NO_DOCUMENTS,
                total_results=0,
                top_k=effective_top_k,
                min_similarity=min_sim,
                results=[],
                message=(
                    "No indexed maintenance documents are available yet. "
                    "Upload PDF or TXT files in the Document Library first."
                ),
            )

        # 2. Fail fast if vector store is unavailable or empty
        try:
            vector_count = self.vector_store.count()
        except VectorStoreError as exc:
            raise AppException(
                "Vector database is currently unavailable.",
                code="VECTOR_STORE_ERROR",
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            ) from exc

        if vector_count == 0:
            return RetrievalResponse(
                query=cleaned_query,
                retrieval_status=RetrievalStatus.NO_INDEXED_CHUNKS,
                total_results=0,
                top_k=effective_top_k,
                min_similarity=min_sim,
                results=[],
                message=(
                    "Documents are registered, but no vector chunks are currently indexed "
                    "in ChromaDB."
                ),
            )

        # 3. Fail fast if embedding provider is not configured (no fake vectors / no keyword fallback)
        emb_health = self.embedding_service.health_check()
        if emb_health["status"] == "not_configured":
            raise AppException(
                "Embedding provider is not configured (GEMINI_API_KEY missing). "
                "Semantic retrieval requires a live embedding model.",
                code="EMBEDDING_NOT_CONFIGURED",
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            )

        # 4. Generate query embedding using the exact same provider & model used for ingestion
        try:
            query_embedding = self.embedding_service.embed_query(cleaned_query)
        except EmbeddingNotConfiguredError as exc:
            raise AppException(
                str(exc),
                code="EMBEDDING_NOT_CONFIGURED",
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            ) from exc
        except EmbeddingRateLimitError as exc:
            raise AppException(
                "Embedding provider rate limit exceeded. Please try again later.",
                code="EMBEDDING_RATE_LIMITED",
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            ) from exc
        except EmbeddingTimeoutError as exc:
            raise AppException(
                "Embedding provider timed out while embedding the query.",
                code="EMBEDDING_TIMEOUT",
                status_code=status.HTTP_504_GATEWAY_TIMEOUT,
            ) from exc
        except EmbeddingProviderError as exc:
            raise AppException(
                "Failed to generate query embedding. Semantic search could not be completed.",
                code="EMBEDDING_ERROR",
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            ) from exc

        # 5. Query ChromaDB (fetch a small buffer so filtering stale docs doesn't starve results)
        fetch_k = min(max(effective_top_k * 2, effective_top_k), 20)
        try:
            raw_matches = self.vector_store.query_similar(
                query_embedding=query_embedding,
                top_k=fetch_k,
            )
        except VectorStoreError as exc:
            raise AppException(
                "Vector similarity search failed.",
                code="VECTOR_STORE_ERROR",
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            ) from exc

        # 6. Validate source traceability against live indexed SQLite rows
        indexed_ids: Set[str] = {doc["id"] for doc in indexed_docs}
        filenames: Dict[str, str] = {
            doc["id"]: doc["original_filename"] for doc in indexed_docs
        }

        validated_candidates: List[RetrievedChunkItem] = []
        for match in raw_matches:
            item = validate_retrieved_candidate(
                match,
                indexed_document_ids=indexed_ids,
                document_filenames=filenames,
            )
            if item is not None:
                validated_candidates.append(item)

        # 7. Filter by similarity threshold and rank highest relevance first
        filtered = filter_and_rank_results(
            validated_candidates,
            min_similarity=min_sim,
            top_k=effective_top_k,
        )

        if not filtered:
            logger.info(
                "Semantic search returned 0 chunks meeting min_similarity=%.2f for query length=%d",
                min_sim,
                len(cleaned_query),
            )
            return RetrievalResponse(
                query=cleaned_query,
                retrieval_status=RetrievalStatus.NO_RELEVANT_RESULTS,
                total_results=0,
                top_k=effective_top_k,
                min_similarity=min_sim,
                results=[],
                message=(
                    "No sufficiently relevant passages were found in the indexed "
                    "maintenance documents for this question."
                ),
            )

        return RetrievalResponse(
            query=cleaned_query,
            retrieval_status=RetrievalStatus.SUCCESS,
            total_results=len(filtered),
            top_k=effective_top_k,
            min_similarity=min_sim,
            results=filtered,
            message=f"Found {len(filtered)} relevant maintenance excerpt(s).",
        )
