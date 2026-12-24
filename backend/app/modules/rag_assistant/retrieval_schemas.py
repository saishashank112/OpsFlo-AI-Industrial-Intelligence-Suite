"""Pydantic schemas for Task 4 Phase 7 semantic retrieval and vector search."""

from enum import Enum
from typing import List, Optional

from pydantic import BaseModel, Field, field_validator


class RetrievalStatus(str, Enum):
    SUCCESS = "success"
    NO_DOCUMENTS = "no_documents"
    NO_INDEXED_CHUNKS = "no_indexed_chunks"
    NO_RELEVANT_RESULTS = "no_relevant_results"


class RetrievalRequest(BaseModel):
    """Incoming payload for semantic search against indexed maintenance documents."""

    query: str = Field(
        ...,
        min_length=3,
        max_length=1000,
        description="Natural-language maintenance question.",
    )
    top_k: int = Field(
        default=5,
        ge=1,
        le=10,
        description="Maximum number of relevant chunks to return (1–10).",
    )

    @field_validator("query")
    @classmethod
    def strip_and_validate_query(cls, value: str) -> str:
        cleaned = value.strip()
        if len(cleaned) < 3:
            raise ValueError("Query must contain at least 3 non-whitespace characters.")
        return cleaned


class RetrievedChunkItem(BaseModel):
    """Single validated, traceable chunk returned by semantic retrieval."""

    chunk_id: str
    document_id: str
    filename: str
    page_number: Optional[int] = None
    chunk_index: int
    content: str
    distance: float
    similarity: float = Field(
        ...,
        description="Cosine similarity computed as 1 - cosine_distance (range -1 to 1).",
    )


class RetrievalResponse(BaseModel):
    """Structured semantic retrieval response ready for Phase 8 answer generation."""

    query: str
    retrieval_status: RetrievalStatus
    total_results: int
    top_k: int
    min_similarity: float
    distance_metric: str = "cosine"
    results: List[RetrievedChunkItem] = Field(default_factory=list)
    message: str
