"""Unit tests for Task 4 Phase 7 retrieval schemas, filters, metadata, and errors."""

import pytest
from pydantic import ValidationError

from app.modules.rag_assistant.embedding_service import EmbeddingService
from app.modules.rag_assistant.retrieval_filters import (
    distance_to_similarity,
    filter_and_rank_results,
)
from app.modules.rag_assistant.retrieval_metadata import validate_retrieved_candidate
from app.modules.rag_assistant.retrieval_schemas import (
    RetrievalRequest,
    RetrievedChunkItem,
)
from app.providers.embedding_provider import (
    EmbeddingProvider,
    EmbeddingProviderError,
)


class StubEmbeddingProvider(EmbeddingProvider):
    def __init__(self, vectors=None, error=None):
        self.vectors = vectors
        self.error = error

    def embed_texts(self, texts):
        if self.error:
            raise self.error
        return self.vectors if self.vectors is not None else [[0.5, 0.5, 0.5]]

    def health_check(self):
        return {"status": "configured", "message": "stub"}


@pytest.mark.parametrize("bad_query", ["", "   ", "ab"])
def test_retrieval_request_rejects_empty_or_too_short_query(bad_query: str) -> None:
    with pytest.raises(ValidationError):
        RetrievalRequest(query=bad_query)


def test_retrieval_request_enforces_top_k_and_max_length_bounds() -> None:
    with pytest.raises(ValidationError):
        RetrievalRequest(query="motor overheating", top_k=0)
    with pytest.raises(ValidationError):
        RetrievalRequest(query="motor overheating", top_k=11)
    with pytest.raises(ValidationError):
        RetrievalRequest(query="x" * 1001)

    ok = RetrievalRequest(query="  motor overheating  ", top_k=5)
    assert ok.query == "motor overheating"
    assert ok.top_k == 5


def test_embed_query_validates_non_empty_and_provider_errors() -> None:
    vec = EmbeddingService(StubEmbeddingProvider([[0.2, 0.8]])).embed_query("motor heat")
    assert vec == [0.2, 0.8]

    with pytest.raises(EmbeddingProviderError):
        EmbeddingService(StubEmbeddingProvider()).embed_query("   ")

    with pytest.raises(EmbeddingProviderError):
        EmbeddingService(StubEmbeddingProvider(vectors=[[]])).embed_query("motor")

    with pytest.raises(EmbeddingProviderError):
        EmbeddingService(StubEmbeddingProvider(error=EmbeddingProviderError("down"))).embed_query(
            "motor"
        )


def test_distance_to_similarity_transformation_and_threshold_ranking() -> None:
    assert distance_to_similarity(0.0) == 1.0
    assert distance_to_similarity(0.25) == 0.75
    assert distance_to_similarity(1.0) == 0.0
    assert distance_to_similarity(2.0) == -1.0

    items = [
        RetrievedChunkItem(
            chunk_id="c1", document_id="d1", filename="a.pdf", page_number=1,
            chunk_index=0, content="low relevance", distance=0.8, similarity=0.2
        ),
        RetrievedChunkItem(
            chunk_id="c2", document_id="d1", filename="a.pdf", page_number=2,
            chunk_index=1, content="high relevance", distance=0.1, similarity=0.9
        ),
        RetrievedChunkItem(
            chunk_id="c3", document_id="d1", filename="a.pdf", page_number=1,
            chunk_index=2, content="medium relevance", distance=0.4, similarity=0.6
        ),
    ]
    filtered = filter_and_rank_results(items, min_similarity=0.55, top_k=5)
    assert [i.chunk_id for i in filtered] == ["c2", "c3"]

    capped = filter_and_rank_results(items, min_similarity=0.0, top_k=1)
    assert [i.chunk_id for i in capped] == ["c2"]


def test_metadata_validation_handles_txt_sentinel_and_rejects_deleted_or_malformed() -> None:
    indexed_ids = {"doc-1"}
    filenames = {"doc-1": "guide.txt"}

    # Valid TXT chunk (-1 sentinel converts to None page_number)
    valid = validate_retrieved_candidate(
        {
            "chunk_id": "doc-1_chunk_0000",
            "content": "Check motor cooling fans.",
            "distance": 0.15,
            "metadata": {
                "document_id": "doc-1",
                "filename": "guide.txt",
                "page_number": -1,
                "chunk_index": 0,
            },
        },
        indexed_document_ids=indexed_ids,
        document_filenames=filenames,
    )
    assert valid is not None
    assert valid.page_number is None
    assert valid.similarity == 0.85

    # Deleted document reference must be dropped
    deleted = validate_retrieved_candidate(
        {
            "chunk_id": "doc-deleted_chunk_0000",
            "content": "Stale deleted chunk",
            "distance": 0.05,
            "metadata": {
                "document_id": "doc-deleted",
                "filename": "old.pdf",
                "page_number": 1,
                "chunk_index": 0,
            },
        },
        indexed_document_ids=indexed_ids,
        document_filenames=filenames,
    )
    assert deleted is None

    # Missing chunk_index dropped
    malformed = validate_retrieved_candidate(
        {
            "chunk_id": "doc-1_chunk_bad",
            "content": "Missing index",
            "distance": 0.1,
            "metadata": {"document_id": "doc-1", "filename": "guide.txt"},
        },
        indexed_document_ids=indexed_ids,
        document_filenames=filenames,
    )
    assert malformed is None
