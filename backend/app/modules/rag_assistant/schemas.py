"""Pydantic schemas and enums for Task 4 document ingestion and health."""

from enum import Enum
from typing import Any, Dict, List, Optional

from pydantic import BaseModel, Field


class DocumentFileType(str, Enum):
    PDF = "pdf"
    TXT = "txt"


class ExtractionStatus(str, Enum):
    PENDING = "pending"
    EXTRACTED = "extracted"
    FAILED = "failed"


class IndexingStatus(str, Enum):
    PROCESSING = "processing"
    INDEXED = "indexed"
    FAILED = "failed"
    DELETING = "deleting"


class ExtractedPage(BaseModel):
    """Single extracted page (for PDF) or document segment (for TXT)."""

    page_number: Optional[int] = None
    text: str


class DocumentChunk(BaseModel):
    """Single overlapping chunk ready for embedding and vector persistence."""

    chunk_id: str
    document_id: str
    filename: str
    source_type: DocumentFileType
    page_number: Optional[int] = None
    chunk_index: int
    text: str
    content_hash: str


class DocumentUploadResponse(BaseModel):
    """Response returned after successfully uploading and indexing a document."""

    document_id: str
    filename: str
    file_type: DocumentFileType
    file_size: int
    total_pages: int
    total_chunks: int
    indexing_status: IndexingStatus
    created_at: str


class DocumentResponse(BaseModel):
    """Full document metadata record returned by list and detail endpoints."""

    id: str
    original_filename: str
    safe_filename: str
    file_type: DocumentFileType
    file_size: int
    content_hash: str
    total_pages: int
    total_chunks: int
    extraction_status: ExtractionStatus
    indexing_status: IndexingStatus
    vector_collection: str
    created_at: str
    updated_at: str
    error_message: Optional[str] = None


class DocumentDeleteResponse(BaseModel):
    """Result of deleting a document and its associated vector records."""

    document_id: str
    deleted: bool
    vectors_deleted: int
    status: str
    message: str


class RagHealthResponse(BaseModel):
    """Honest readiness summary for RAG ingestion and semantic retrieval dependencies."""

    status: str
    indexed_documents: int
    total_vectors: Optional[int] = None
    embedding_model: str = ""
    retrieval_service: Dict[str, Any] = Field(default_factory=dict)
    chromadb: Dict[str, Any] = Field(default_factory=dict)
    collection: Dict[str, Any] = Field(default_factory=dict)
    embedding_provider: Dict[str, str] = Field(default_factory=dict)
    storage_directory: Dict[str, str] = Field(default_factory=dict)
    dependencies: Dict[str, str] = Field(default_factory=dict)
