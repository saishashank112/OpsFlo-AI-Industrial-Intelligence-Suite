"""Integration tests for Phase 7 semantic retrieval using REAL persistent ChromaDB."""

from pathlib import Path
from typing import Dict, List

import pytest
from fastapi.testclient import TestClient

from app.api.dependencies import (
    get_app_settings,
    get_embedding_provider,
    get_vector_store,
)
from app.core.config import Settings
from app.main import create_app
from app.modules.rag_assistant.vector_store import ChromaVectorStore
from app.providers.embedding_provider import (
    EmbeddingProvider,
    EmbeddingRateLimitError,
    EmbeddingTimeoutError,
)
from tests.unit.test_rag_ingestion import make_minimal_pdf


def _semantic_vector(text: str) -> List[float]:
    """Deterministic 4D topic vector for offline semantic tests (motor/sensor/belt/other)."""
    lower = text.lower()
    v = [
        1.0 if any(w in lower for w in ("motor", "overheat", "cooling", "fan")) else 0.0,
        1.0 if any(w in lower for w in ("sensor", "proximity", "thermocouple", "drift")) else 0.0,
        1.0 if any(w in lower for w in ("belt", "conveyor", "tension", "pulley")) else 0.0,
        1.0 if any(w in lower for w in ("payroll", "vacation", "invoice", "cafeteria")) else 0.0,
    ]
    if sum(v) == 0.0:
        return [0.0, 0.0, 0.0, 1.0]
    return v


class DeterministicEmbeddingProvider(EmbeddingProvider):
    def embed_texts(self, texts: List[str]) -> List[List[float]]:
        return [_semantic_vector(t) for t in texts]

    def health_check(self) -> Dict[str, str]:
        return {"status": "configured", "message": "Deterministic offline embedding mock."}


class UnconfiguredProvider(EmbeddingProvider):
    def embed_texts(self, texts: List[str]) -> List[List[float]]:
        raise AssertionError("Must not call embed_texts when unconfigured")

    def health_check(self) -> Dict[str, str]:
        return {"status": "not_configured", "message": "GEMINI_API_KEY is not set."}


class ErroringProvider(EmbeddingProvider):
    def __init__(self, exc: Exception) -> None:
        self.exc = exc

    def embed_texts(self, texts: List[str]) -> List[List[float]]:
        raise self.exc

    def health_check(self) -> Dict[str, str]:
        return {"status": "configured", "message": "Configured but failing."}


@pytest.fixture
def retrieval_env(tmp_path: Path):
    settings = Settings(
        environment="test",
        database_url=f"sqlite:///{(tmp_path / 'retrieval_test.db').as_posix()}",
        chroma_persist_directory=str(tmp_path / "retrieval_chroma"),
        chroma_collection_name="retrieval_test_collection",
        gemini_api_key="test-key-offline",
        chunk_size=600,
        chunk_overlap=50,
        rag_top_k=5,
        rag_min_similarity=0.55,
    )
    store = ChromaVectorStore(
        persist_directory=settings.chroma_path,
        collection_name=settings.chroma_collection_name,
    )
    app = create_app()
    app.dependency_overrides[get_app_settings] = lambda: settings
    app.dependency_overrides[get_embedding_provider] = lambda: DeterministicEmbeddingProvider()
    app.dependency_overrides[get_vector_store] = lambda: store

    with TestClient(app) as client:
        yield client, app, store, settings
    app.dependency_overrides.clear()


def test_full_semantic_retrieval_ranking_traceability_filtering_and_deletion(
    retrieval_env,
) -> None:
    client, _app, _store, _settings = retrieval_env

    # 1. Empty state returns honest no_documents
    empty = client.post("/api/v1/rag/retrieve", json={"query": "Why is the motor overheating?"})
    assert empty.status_code == 200
    assert empty.json()["retrieval_status"] == "no_documents"
    assert empty.json()["results"] == []

    # 2. Upload TXT (motor) and PDF (sensor)
    motor_doc = client.post(
        "/api/v1/documents/upload",
        files={
            "file": (
                "motor_guide.txt",
                b"If a motor is overheating, inspect the cooling fan blades and vents.",
                "text/plain",
            )
        },
    ).json()

    sensor_pdf = make_minimal_pdf(
        ["Proximity sensor and thermocouple inspection checklist for intermittent drift."]
    )
    sensor_doc = client.post(
        "/api/v1/documents/upload",
        files={"file": ("sensor_manual.pdf", sensor_pdf, "application/pdf")},
    ).json()

    # 3. Relevant query retrieves motor_guide.txt with page_number=None and high similarity
    motor_search = client.post(
        "/api/v1/rag/retrieve",
        json={"query": "Why is the motor overheating?", "top_k": 5},
    )
    assert motor_search.status_code == 200
    body = motor_search.json()
    assert body["retrieval_status"] == "success"
    assert body["total_results"] == 1
    hit = body["results"][0]
    assert hit["document_id"] == motor_doc["document_id"]
    assert hit["filename"] == "motor_guide.txt"
    assert hit["page_number"] is None
    assert hit["similarity"] >= 0.99

    # 4. PDF query preserves exact page_number=1
    sensor_search = client.post(
        "/api/v1/rag/retrieve",
        json={"query": "How do I check thermocouple drift?", "top_k": 5},
    )
    assert sensor_search.status_code == 200
    s_hit = sensor_search.json()["results"][0]
    assert s_hit["document_id"] == sensor_doc["document_id"]
    assert s_hit["filename"] == "sensor_manual.pdf"
    assert s_hit["page_number"] == 1

    # 5. Irrelevant query is filtered out honestly (no padding irrelevant chunks)
    irrelevant = client.post(
        "/api/v1/rag/retrieve",
        json={"query": "What is the cafeteria payroll invoice schedule?", "top_k": 5},
    )
    assert irrelevant.status_code == 200
    assert irrelevant.json()["retrieval_status"] == "no_relevant_results"
    assert irrelevant.json()["results"] == []

    # 6. Deleting motor doc removes its chunks from retrieval immediately
    del_resp = client.delete(f"/api/v1/documents/{motor_doc['document_id']}")
    assert del_resp.status_code == 200

    after_delete = client.post(
        "/api/v1/rag/retrieve",
        json={"query": "Why is the motor overheating?", "top_k": 5},
    )
    assert after_delete.status_code == 200
    assert after_delete.json()["retrieval_status"] == "no_relevant_results"
    assert after_delete.json()["results"] == []

    # 7. Extended RAG health reports retrieval readiness and cosine metric
    health = client.get("/api/v1/rag/health").json()
    assert health["status"] == "healthy"
    assert health["retrieval_service"]["status"] == "ready"
    assert health["collection"]["distance_metric"] == "cosine"
    assert health["embedding_model"]


def test_retrieval_provider_errors_return_503_429_and_504(retrieval_env) -> None:
    client, app, _store, _settings = retrieval_env
    # Upload one doc so retrieval passes the empty-DB check
    client.post(
        "/api/v1/documents/upload",
        files={"file": ("motor.txt", b"Motor overheating check cooling fan airflow.", "text/plain")},
    )

    app.dependency_overrides[get_embedding_provider] = lambda: UnconfiguredProvider()
    r503 = client.post("/api/v1/rag/retrieve", json={"query": "motor overheating"})
    assert r503.status_code == 503
    assert r503.json()["error"]["code"] == "EMBEDDING_NOT_CONFIGURED"

    app.dependency_overrides[get_embedding_provider] = lambda: ErroringProvider(
        EmbeddingRateLimitError("429")
    )
    r429 = client.post("/api/v1/rag/retrieve", json={"query": "motor overheating"})
    assert r429.status_code == 429

    app.dependency_overrides[get_embedding_provider] = lambda: ErroringProvider(
        EmbeddingTimeoutError("timeout")
    )
    r504 = client.post("/api/v1/rag/retrieve", json={"query": "motor overheating"})
    assert r504.status_code == 504
