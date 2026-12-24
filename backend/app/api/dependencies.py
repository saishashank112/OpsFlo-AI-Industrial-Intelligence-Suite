"""Shared FastAPI dependencies."""

from fastapi import Depends, Request

from app.core.config import Settings, get_settings
from app.database.repositories.document_repository import DocumentRepository
from app.database.repositories.maintenance_repository import MaintenanceRepository
from app.modules.maintenance_agent.classifier import MaintenanceClassifier
from app.modules.maintenance_agent.service import MaintenanceService
from app.modules.rag_assistant.answer_service import AnswerService
from app.modules.rag_assistant.embedding_service import EmbeddingService
from app.modules.rag_assistant.ingestion_service import DocumentIngestionService
from app.modules.rag_assistant.retrieval_service import RetrievalService
from app.modules.rag_assistant.vector_store import ChromaVectorStore
from app.providers.embedding_provider import (
    EmbeddingProvider,
    GeminiEmbeddingProvider,
)
from app.providers.llm_provider import GeminiLLMProvider, LLMProvider


def get_app_settings() -> Settings:
    """Provide application settings for route handlers."""
    return get_settings()


def get_llm_provider(
    settings: Settings = Depends(get_app_settings),
) -> LLMProvider:
    """Provide the configured LLM provider adapter."""
    return GeminiLLMProvider(
        api_key=settings.gemini_api_key,
        model=settings.llm_model,
    )


def get_embedding_provider(
    settings: Settings = Depends(get_app_settings),
) -> EmbeddingProvider:
    """Provide the configured embedding provider adapter."""
    return GeminiEmbeddingProvider(
        api_key=settings.gemini_api_key,
        model=settings.active_embedding_model,
    )


def get_vector_store(
    request: Request,
    settings: Settings = Depends(get_app_settings),
) -> ChromaVectorStore:
    """Return the reusable ChromaDB vector store stored on app.state."""
    store = getattr(request.app.state, "vector_store", None)
    if store is None:
        store = ChromaVectorStore(
            persist_directory=settings.chroma_path,
            collection_name=settings.chroma_collection_name,
        )
        request.app.state.vector_store = store
    return store


def get_maintenance_service(
    settings: Settings = Depends(get_app_settings),
    llm_provider: LLMProvider = Depends(get_llm_provider),
) -> MaintenanceService:
    """Assemble the Task 1 MaintenanceService with SQLite and LLM provider."""
    repository = MaintenanceRepository(settings.sqlite_db_path)
    classifier = MaintenanceClassifier(llm_provider=llm_provider)
    return MaintenanceService(repository=repository, classifier=classifier)


def get_document_ingestion_service(
    settings: Settings = Depends(get_app_settings),
    embedding_provider: EmbeddingProvider = Depends(get_embedding_provider),
    vector_store: ChromaVectorStore = Depends(get_vector_store),
) -> DocumentIngestionService:
    """Assemble the Task 4 DocumentIngestionService."""
    repository = DocumentRepository(settings.sqlite_db_path)
    embedding_service = EmbeddingService(provider=embedding_provider)
    return DocumentIngestionService(
        settings=settings,
        repository=repository,
        embedding_service=embedding_service,
        vector_store=vector_store,
    )


def get_retrieval_service(
    settings: Settings = Depends(get_app_settings),
    embedding_provider: EmbeddingProvider = Depends(get_embedding_provider),
    vector_store: ChromaVectorStore = Depends(get_vector_store),
) -> RetrievalService:
    """Assemble the Task 4 RetrievalService using the shared vector store and provider."""
    repository = DocumentRepository(settings.sqlite_db_path)
    embedding_service = EmbeddingService(provider=embedding_provider)
    return RetrievalService(
        settings=settings,
        repository=repository,
        embedding_service=embedding_service,
        vector_store=vector_store,
    )


def get_answer_service(
    retrieval_service: RetrievalService = Depends(get_retrieval_service),
    llm_provider: LLMProvider = Depends(get_llm_provider),
) -> AnswerService:
    """Assemble the Task 4 Phase 8 AnswerService."""
    return AnswerService(
        retrieval_service=retrieval_service,
        llm_provider=llm_provider,
    )
