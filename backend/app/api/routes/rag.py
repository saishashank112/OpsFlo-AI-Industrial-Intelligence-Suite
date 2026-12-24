"""Task 4 — RAG grounded Q&A, semantic retrieval, and health REST API routes."""

from fastapi import APIRouter, Depends

from app.api.dependencies import (
    get_answer_service,
    get_document_ingestion_service,
    get_retrieval_service,
)
from app.modules.rag_assistant.answer_schemas import AskRequest, AskResponse
from app.modules.rag_assistant.answer_service import AnswerService
from app.modules.rag_assistant.ingestion_service import DocumentIngestionService
from app.modules.rag_assistant.retrieval_schemas import (
    RetrievalRequest,
    RetrievalResponse,
)
from app.modules.rag_assistant.retrieval_service import RetrievalService
from app.modules.rag_assistant.schemas import RagHealthResponse

router = APIRouter(prefix="/rag", tags=["RAG Assistant (Task 4)"])


@router.get(
    "/health",
    response_model=RagHealthResponse,
    summary="Check ChromaDB, collection, embedding provider, and retrieval readiness",
)
def rag_health(
    service: DocumentIngestionService = Depends(get_document_ingestion_service),
) -> RagHealthResponse:
    """Report honest readiness of Task 4 RAG ingestion and retrieval components."""
    return service.get_rag_health()


@router.post(
    "/retrieve",
    response_model=RetrievalResponse,
    summary="Retrieve relevant maintenance document chunks using semantic vector search",
)
def retrieve_chunks(
    payload: RetrievalRequest,
    service: RetrievalService = Depends(get_retrieval_service),
) -> RetrievalResponse:
    """Embed the user's question and return ranked, traceable excerpts from ChromaDB."""
    return service.retrieve(query=payload.query, top_k=payload.top_k)


@router.post(
    "/ask",
    response_model=AskResponse,
    summary="Generate an evidence-grounded maintenance answer with verified citations",
)
def ask_rag_assistant(
    payload: AskRequest,
    service: AnswerService = Depends(get_answer_service),
) -> AskResponse:
    """Retrieve evidence, generate a grounded answer, and verify citations against allow-list."""
    return service.ask(query=payload.query, top_k=payload.top_k)
