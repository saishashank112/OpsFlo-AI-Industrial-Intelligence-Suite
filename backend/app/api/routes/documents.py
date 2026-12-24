"""Task 4 — Document management REST API routes (Phase 6)."""

from typing import List, Optional

from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile, status

from app.api.dependencies import get_document_ingestion_service
from app.modules.rag_assistant.ingestion_service import DocumentIngestionService
from app.modules.rag_assistant.schemas import (
    DocumentDeleteResponse,
    DocumentFileType,
    DocumentResponse,
    DocumentUploadResponse,
    IndexingStatus,
)

router = APIRouter(prefix="/documents", tags=["Document Library (Task 4)"])


@router.post(
    "/upload",
    response_model=DocumentUploadResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Upload and ingest a PDF or TXT maintenance document",
)
async def upload_document(
    file: UploadFile = File(..., description="PDF (.pdf) or UTF-8 TXT (.txt) file"),
    service: DocumentIngestionService = Depends(get_document_ingestion_service),
) -> DocumentUploadResponse:
    """Read uploaded bytes safely and pass to DocumentIngestionService."""
    content = await file.read()
    try:
        return service.ingest_upload(filename=file.filename or "", content=content)
    finally:
        await file.close()


@router.get(
    "",
    response_model=List[DocumentResponse],
    summary="List uploaded documents with optional search and filters",
)
def list_documents(
    search: Optional[str] = Query(default=None, description="Search by filename"),
    file_type: Optional[DocumentFileType] = Query(default=None),
    indexing_status: Optional[IndexingStatus] = Query(default=None),
    service: DocumentIngestionService = Depends(get_document_ingestion_service),
) -> List[DocumentResponse]:
    """Return document metadata ordered newest-first."""
    return service.list_documents(
        search=search,
        file_type=file_type,
        indexing_status=indexing_status,
    )


@router.get(
    "/{document_id}",
    response_model=DocumentResponse,
    summary="Get metadata and status for a single document",
)
def get_document(
    document_id: str,
    service: DocumentIngestionService = Depends(get_document_ingestion_service),
) -> DocumentResponse:
    """Fetch document metadata by UUID, returning 404 if not found."""
    record = service.get_document(document_id)
    if record is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Document '{document_id}' was not found.",
        )
    return record


@router.delete(
    "/{document_id}",
    response_model=DocumentDeleteResponse,
    summary="Delete a document and its ChromaDB vector records",
)
def delete_document(
    document_id: str,
    service: DocumentIngestionService = Depends(get_document_ingestion_service),
) -> DocumentDeleteResponse:
    """Safely delete ChromaDB vectors first, then SQLite metadata."""
    return service.delete_document(document_id)
