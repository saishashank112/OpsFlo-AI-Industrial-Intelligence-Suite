"""Orchestrates Task 4 document ingestion, lifecycle states, safe deletion, and health."""

import logging
import uuid
from datetime import datetime, timezone
from typing import List, Optional

from fastapi import status

from app.core.config import Settings
from app.core.exceptions import AppException
from app.database.repositories.document_repository import DocumentRepository
from app.modules.rag_assistant.embedding_service import EmbeddingService
from app.modules.rag_assistant.schemas import (
    DocumentDeleteResponse,
    DocumentFileType,
    DocumentResponse,
    DocumentUploadResponse,
    ExtractionStatus,
    IndexingStatus,
    RagHealthResponse,
)
from app.modules.rag_assistant.text_chunker import chunk_document_pages
from app.modules.rag_assistant.text_extractor import (
    compute_sha256,
    extract_document_pages,
    validate_upload,
)
from app.modules.rag_assistant.vector_store import ChromaVectorStore, VectorStoreError
from app.providers.embedding_provider import (
    EmbeddingNotConfiguredError,
    EmbeddingProviderError,
    EmbeddingRateLimitError,
    EmbeddingTimeoutError,
)

logger = logging.getLogger(__name__)


def _utc_now() -> str:
    return datetime.now(timezone.utc).isoformat()


class DocumentIngestionService:
    """Coordinates validation, extraction, chunking, embedding, ChromaDB, and SQLite."""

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

    def ingest_upload(
        self, filename: str, content: bytes
    ) -> DocumentUploadResponse:
        """Execute full ingestion pipeline with explicit failure recovery."""
        max_bytes = self.settings.max_upload_size_mb * 1024 * 1024
        original_name, safe_name, file_type = validate_upload(
            filename, content, max_bytes
        )

        # Fail fast if embedding provider is not configured — never fake embeddings
        emb_status = self.embedding_service.health_check()
        if emb_status["status"] == "not_configured":
            raise AppException(
                "Embedding provider is not configured (GEMINI_API_KEY missing). "
                "Cannot ingest documents without a live embedding model.",
                code="EMBEDDING_NOT_CONFIGURED",
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            )

        content_hash = compute_sha256(content)
        existing = self.repository.get_by_content_hash(content_hash)
        if existing is not None:
            raise AppException(
                f"Duplicate document detected. Identical content is already stored as "
                f"'{existing['original_filename']}' (id={existing['id']}).",
                code="DUPLICATE_DOCUMENT",
                status_code=status.HTTP_409_CONFLICT,
            )

        # Extract & chunk BEFORE inserting a permanent row only? Better: create
        # processing row first so failed extraction/embedding attempts are tracked.
        doc_id = str(uuid.uuid4())
        now = _utc_now()
        self.repository.create(
            {
                "id": doc_id,
                "original_filename": original_name,
                "safe_filename": safe_name,
                "file_type": file_type.value,
                "file_size": len(content),
                "content_hash": content_hash,
                "total_pages": 0,
                "total_chunks": 0,
                "extraction_status": ExtractionStatus.PENDING.value,
                "indexing_status": IndexingStatus.PROCESSING.value,
                "vector_collection": self.vector_store.collection_name,
                "created_at": now,
                "updated_at": now,
                "error_message": None,
            }
        )

        vectors_written = False
        try:
            pages, total_pages = extract_document_pages(content, file_type)
            self.repository.update_status(
                doc_id,
                updated_at=_utc_now(),
                extraction_status=ExtractionStatus.EXTRACTED.value,
                total_pages=total_pages,
            )

            chunks = chunk_document_pages(
                document_id=doc_id,
                filename=safe_name,
                source_type=file_type,
                pages=pages,
                chunk_size=self.settings.chunk_size,
                chunk_overlap=self.settings.chunk_overlap,
            )
            if not chunks:
                raise AppException(
                    "Document produced zero usable text chunks.",
                    code="EMPTY_DOCUMENT",
                    status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
                )

            embeddings = self.embedding_service.embed_chunks([c.text for c in chunks])
            stored_count = self.vector_store.upsert_chunks(chunks, embeddings)
            vectors_written = True

            updated = self.repository.update_status(
                doc_id,
                updated_at=_utc_now(),
                indexing_status=IndexingStatus.INDEXED.value,
                extraction_status=ExtractionStatus.EXTRACTED.value,
                total_pages=total_pages,
                total_chunks=stored_count,
                error_message=None,
            )
            logger.info(
                "Indexed document %s (%s): %d pages, %d chunks",
                doc_id,
                safe_name,
                total_pages,
                stored_count,
            )
            return DocumentUploadResponse(
                document_id=updated["id"],
                filename=updated["original_filename"],
                file_type=DocumentFileType(updated["file_type"]),
                file_size=updated["file_size"],
                total_pages=updated["total_pages"],
                total_chunks=updated["total_chunks"],
                indexing_status=IndexingStatus(updated["indexing_status"]),
                created_at=updated["created_at"],
            )

        except AppException as exc:
            self._mark_failed_and_cleanup(
                doc_id,
                extraction_failed=exc.code in {
                    "EMPTY_DOCUMENT",
                    "OCR_NOT_SUPPORTED",
                    "CORRUPTED_PDF",
                    "ENCRYPTED_PDF",
                    "INVALID_ENCODING",
                    "PDF_EXTRACTION_ERROR",
                },
                message=exc.message,
                vectors_written=vectors_written,
            )
            raise
        except EmbeddingNotConfiguredError as exc:
            self._mark_failed_and_cleanup(doc_id, False, str(exc), vectors_written)
            raise AppException(
                str(exc),
                code="EMBEDDING_NOT_CONFIGURED",
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            ) from exc
        except EmbeddingRateLimitError as exc:
            self._mark_failed_and_cleanup(doc_id, False, str(exc), vectors_written)
            raise AppException(
                "Embedding provider rate limit exceeded. Please try again later.",
                code="EMBEDDING_RATE_LIMITED",
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            ) from exc
        except EmbeddingTimeoutError as exc:
            self._mark_failed_and_cleanup(doc_id, False, str(exc), vectors_written)
            raise AppException(
                "Embedding provider timed out while processing document.",
                code="EMBEDDING_TIMEOUT",
                status_code=status.HTTP_504_GATEWAY_TIMEOUT,
            ) from exc
        except EmbeddingProviderError as exc:
            self._mark_failed_and_cleanup(doc_id, False, str(exc), vectors_written)
            raise AppException(
                "Embedding generation failed. Document was not indexed.",
                code="EMBEDDING_ERROR",
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            ) from exc
        except VectorStoreError as exc:
            self._mark_failed_and_cleanup(doc_id, False, str(exc), vectors_written=True)
            raise AppException(
                "Vector storage operation failed. Document was not indexed.",
                code="VECTOR_STORE_ERROR",
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            ) from exc

    def _mark_failed_and_cleanup(
        self,
        document_id: str,
        extraction_failed: bool,
        message: str,
        vectors_written: bool,
    ) -> None:
        if vectors_written:
            try:
                removed = self.vector_store.delete_by_document_id(document_id)
                if removed:
                    logger.info(
                        "Cleaned up %d partial vectors for failed document %s",
                        removed,
                        document_id,
                    )
            except VectorStoreError as cleanup_exc:
                logger.error(
                    "Failed to clean partial vectors for %s: %s",
                    document_id,
                    cleanup_exc,
                )

        self.repository.update_status(
            document_id,
            updated_at=_utc_now(),
            indexing_status=IndexingStatus.FAILED.value,
            extraction_status=(
                ExtractionStatus.FAILED.value if extraction_failed else None
            ),
            error_message=message[:400],
        )

    def list_documents(
        self,
        search: Optional[str] = None,
        file_type: Optional[DocumentFileType] = None,
        indexing_status: Optional[IndexingStatus] = None,
    ) -> List[DocumentResponse]:
        rows = self.repository.list_documents(
            search=search,
            file_type=file_type.value if file_type else None,
            indexing_status=indexing_status.value if indexing_status else None,
        )
        return [DocumentResponse.model_validate(row) for row in rows]

    def get_document(self, document_id: str) -> Optional[DocumentResponse]:
        row = self.repository.get_by_id(document_id)
        return DocumentResponse.model_validate(row) if row else None

    def delete_document(self, document_id: str) -> DocumentDeleteResponse:
        """Two-phase safe delete: mark deleting -> delete ChromaDB vectors -> delete SQLite row."""
        existing = self.repository.get_by_id(document_id)
        if existing is None:
            raise AppException(
                f"Document '{document_id}' was not found.",
                code="NOT_FOUND",
                status_code=status.HTTP_404_NOT_FOUND,
            )

        self.repository.update_status(
            document_id,
            updated_at=_utc_now(),
            indexing_status=IndexingStatus.DELETING.value,
            error_message=None,
        )

        # Phase 1: remove vectors from ChromaDB (only if the document may have vectors)
        vectors_deleted = 0
        try:
            vectors_deleted = self.vector_store.delete_by_document_id(document_id)
        except VectorStoreError as exc:
            error_msg = f"Vector cleanup failed during delete: {exc}"
            self.repository.update_status(
                document_id,
                updated_at=_utc_now(),
                indexing_status=IndexingStatus.FAILED.value,
                error_message=error_msg[:400],
            )
            logger.error("Partial delete failure for %s: %s", document_id, error_msg)
            raise AppException(
                "Could not delete associated vector records; metadata retained in 'failed' state so deletion can be retried.",
                code="PARTIAL_DELETE_FAILURE",
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            ) from exc

        # Phase 2: remove metadata row from SQLite
        deleted = self.repository.delete(document_id)
        if not deleted:
            raise AppException(
                "Vectors were removed, but metadata deletion did not affect any row. Please retry reconciliation.",
                code="PARTIAL_DELETE_FAILURE",
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )

        logger.info(
            "Deleted document %s (%d vectors removed)", document_id, vectors_deleted
        )
        return DocumentDeleteResponse(
            document_id=document_id,
            deleted=True,
            vectors_deleted=vectors_deleted,
            status="deleted",
            message=f"Document and {vectors_deleted} vector record(s) deleted.",
        )

    def get_rag_health(self) -> RagHealthResponse:
        """Report honest readiness across ChromaDB, collection, embeddings, and dependencies."""
        import importlib.util

        store_health = self.vector_store.health_check()
        emb_health = self.embedding_service.health_check()
        indexed_count = self.repository.count_indexed()

        dependencies = {
            "pypdf": "installed" if importlib.util.find_spec("pypdf") else "missing",
            "chromadb": "installed" if importlib.util.find_spec("chromadb") else "missing",
            "google_genai": (
                "installed" if importlib.util.find_spec("google.genai") else "missing"
            ),
        }

        chroma_ok = store_health["chromadb"]["status"] == "healthy"
        emb_ok = emb_health["status"] == "configured"
        overall = "healthy" if (chroma_ok and emb_ok) else "degraded"

        if chroma_ok and emb_ok:
            retrieval_status = {
                "status": "ready",
                "message": "Semantic retrieval is ready to accept queries.",
                "min_similarity": self.settings.rag_min_similarity,
                "default_top_k": self.settings.rag_top_k,
            }
        elif not chroma_ok:
            retrieval_status = {
                "status": "unavailable",
                "message": "ChromaDB is unavailable.",
                "min_similarity": self.settings.rag_min_similarity,
                "default_top_k": self.settings.rag_top_k,
            }
        else:
            retrieval_status = {
                "status": "not_configured",
                "message": "Embedding provider credentials are not configured.",
                "min_similarity": self.settings.rag_min_similarity,
                "default_top_k": self.settings.rag_top_k,
            }

        return RagHealthResponse(
            status=overall,
            indexed_documents=indexed_count,
            total_vectors=store_health["collection"].get("vector_count"),
            embedding_model=self.settings.active_embedding_model,
            retrieval_service=retrieval_status,
            chromadb=store_health["chromadb"],
            collection=store_health["collection"],
            embedding_provider=emb_health,
            storage_directory=store_health["storage_directory"],
            dependencies=dependencies,
        )
