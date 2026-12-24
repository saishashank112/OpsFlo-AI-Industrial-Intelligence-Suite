"""System health check endpoint performing real dependency inspections."""

import importlib.util
import time
from datetime import datetime, timezone
from typing import Any, Dict

from fastapi import APIRouter, Depends, Response, status

from app.api.dependencies import get_app_settings
from app.core.config import Settings
from app.database.sqlite import check_sqlite_health
from app.providers.embedding_provider import check_embedding_provider_status
from app.providers.llm_provider import check_llm_provider_status

router = APIRouter(tags=["Health"])

APP_START_TIME = time.monotonic()


def _check_chromadb_status(settings: Settings) -> Dict[str, str]:
    """Check whether ChromaDB package is installed and persistence directory is writable."""
    spec = importlib.util.find_spec("chromadb")
    if spec is None:
        return {
            "status": "pending_phase",
            "message": (
                "ChromaDB package is not installed yet "
                "(scheduled for Phase 7; Python 3.12 recommended)."
            ),
        }
    try:
        settings.chroma_path.mkdir(parents=True, exist_ok=True)
        return {
            "status": "available",
            "message": f"ChromaDB package installed; directory ready ({settings.chroma_persist_directory}).",
        }
    except Exception as exc:
        return {
            "status": "unhealthy",
            "message": f"ChromaDB directory check failed: {type(exc).__name__}",
        }


@router.get("/health/live", summary="Liveness probe (no database or external I/O)")
def liveness_check() -> Dict[str, Any]:
    """Confirm the FastAPI process is alive without touching SQLite or external APIs."""
    return {
        "status": "alive",
        "service": "opsflo-ai-backend",
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "uptime_seconds": round(time.monotonic() - APP_START_TIME, 2),
    }


@router.get("/health/ready", summary="Readiness probe (critical local dependencies)")
def readiness_check(
    response: Response,
    settings: Settings = Depends(get_app_settings),
) -> Dict[str, Any]:
    """Return 200 when SQLite is accessible, or 503 when a critical dependency fails."""
    sqlite_status = check_sqlite_health(settings.sqlite_db_path)
    is_ready = sqlite_status["status"] == "healthy"
    if not is_ready:
        response.status_code = status.HTTP_503_SERVICE_UNAVAILABLE

    return {
        "status": "ready" if is_ready else "not_ready",
        "service": "opsflo-ai-backend",
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "checks": {
            "sqlite": sqlite_status,
        },
    }


@router.get("/health", summary="Check backend and dependency health")
def health_check(settings: Settings = Depends(get_app_settings)) -> Dict[str, Any]:
    """Return honest live readiness across backend, SQLite, ChromaDB, and AI providers."""
    sqlite_status = check_sqlite_health(settings.sqlite_db_path)
    chroma_status = _check_chromadb_status(settings)
    llm_status = check_llm_provider_status(settings)
    embedding_status = check_embedding_provider_status(settings)

    overall_status = (
        "healthy" if sqlite_status["status"] == "healthy" else "degraded"
    )

    return {
        "status": overall_status,
        "service": "opsflo-ai-backend",
        "version": settings.app_version,
        "environment": settings.environment,
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "uptime_seconds": round(time.monotonic() - APP_START_TIME, 2),
        "components": {
            "backend": {
                "status": "healthy",
                "message": "FastAPI service is running.",
            },
            "sqlite": sqlite_status,
            "chromadb": chroma_status,
            "llm_provider": llm_status,
            "embedding_provider": embedding_status,
        },
    }
