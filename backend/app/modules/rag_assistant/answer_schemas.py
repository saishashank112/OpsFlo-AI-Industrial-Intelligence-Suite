"""Pydantic schemas for Task 4 Phase 8 grounded LLM answer generation."""

from enum import Enum
from typing import List, Optional

from pydantic import BaseModel, Field, field_validator


class AnswerStatus(str, Enum):
    ANSWERED = "answered"
    INSUFFICIENT_EVIDENCE = "insufficient_evidence"
    NO_DOCUMENTS = "no_documents"
    NO_INDEXED_CHUNKS = "no_indexed_chunks"
    NO_RELEVANT_RESULTS = "no_relevant_results"


class GroundingStatus(str, Enum):
    GROUNDED = "grounded"
    INSUFFICIENT_EVIDENCE = "insufficient_evidence"
    NO_CONTEXT = "no_context"


class AskRequest(BaseModel):
    """Incoming payload for document-grounded Q&A."""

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
        description="Maximum number of retrieved evidence chunks (1–10).",
    )

    @field_validator("query")
    @classmethod
    def strip_query(cls, value: str) -> str:
        cleaned = value.strip()
        if len(cleaned) < 3:
            raise ValueError("Query must contain at least 3 non-whitespace characters.")
        return cleaned


class LLMAnswerDraft(BaseModel):
    """Strict schema validating untrusted JSON returned by the LLM."""

    sufficient_evidence: bool
    answer: str = Field(..., min_length=5, max_length=3000)
    cited_chunk_ids: List[str] = Field(default_factory=list)

    @field_validator("answer")
    @classmethod
    def strip_answer(cls, value: str) -> str:
        cleaned = value.strip()
        if len(cleaned) < 5:
            raise ValueError("Answer must not be empty.")
        return cleaned


class VerifiedCitation(BaseModel):
    """Trusted citation derived strictly from validated retrieval metadata."""

    chunk_id: str
    document_id: str
    filename: str
    page_number: Optional[int] = None
    excerpt: str


class AskResponse(BaseModel):
    """Structured grounded answer response returned by POST /api/v1/rag/ask."""

    query: str
    answer_status: AnswerStatus
    answer: str
    citations: List[VerifiedCitation] = Field(default_factory=list)
    retrieval_count: int
    grounding_status: GroundingStatus
    message: str
