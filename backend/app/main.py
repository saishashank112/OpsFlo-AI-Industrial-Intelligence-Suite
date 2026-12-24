"""FastAPI application entry point for OpsFlo AI."""

import logging
import time
from contextlib import asynccontextmanager
from typing import AsyncIterator, Dict

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes import documents, health, maintenance, rag
from app.core.config import get_settings
from app.core.exceptions import register_exception_handlers
from app.core.logging import setup_logging
from app.database.models import init_all_tables
from app.database.sqlite import ensure_sqlite_directory
from app.modules.rag_assistant.vector_store import ChromaVectorStore

logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    """Initialize required runtime directories, SQLite tables, and shared vector store."""
    settings = get_settings()
    ensure_sqlite_directory(settings.sqlite_db_path)
    init_all_tables(settings.sqlite_db_path)
    settings.chroma_path.mkdir(parents=True, exist_ok=True)
    app.state.vector_store = ChromaVectorStore(
        persist_directory=settings.chroma_path,
        collection_name=settings.chroma_collection_name,
    )
    logger.info(
        "Starting %s v%s (env=%s)",
        settings.app_name,
        settings.app_version,
        settings.environment,
    )
    yield
    logger.info("Shutting down %s", settings.app_name)


def create_app() -> FastAPI:
    """Create and configure the FastAPI application instance."""
    settings = get_settings()
    setup_logging(settings.log_level)

    app = FastAPI(
        title=settings.app_name,
        version=settings.app_version,
        description=(
            "Industrial Intelligence Suite exposing Task 1 (Intelligent Maintenance Agent) "
            "and Task 4 (RAG Maintenance Assistant)."
        ),
        lifespan=lifespan,
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins_list,
        allow_credentials=False,
        allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
        allow_headers=["*"],
    )

    @app.middleware("http")
    async def log_requests(request: Request, call_next):
        start = time.perf_counter()
        response = await call_next(request)
        duration_ms = (time.perf_counter() - start) * 1000
        logger.info(
            "%s %s -> %d (%.1f ms)",
            request.method,
            request.url.path,
            response.status_code,
            duration_ms,
        )
        return response

    register_exception_handlers(app)

    # Register API v1 routes
    api_prefix = "/api/v1"
    app.include_router(health.router, prefix=api_prefix)
    app.include_router(maintenance.router, prefix=api_prefix)
    app.include_router(documents.router, prefix=api_prefix)
    app.include_router(rag.router, prefix=api_prefix)

    @app.get("/", tags=["Root"], summary="API service metadata")
    def read_root() -> Dict[str, str]:
        return {
            "name": settings.app_name,
            "version": settings.app_version,
            "environment": settings.environment,
            "health": f"{api_prefix}/health",
            "docs": "/docs",
        }

    return app


app = create_app()
