"""Integration tests for Task 4 Phase 6 Document Ingestion API, SQLite & ChromaDB."""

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
from app.modules.rag_assistant.vector_store import ChromaVectorStore, VectorStoreError
from app.providers.embedding_provider import (
    EmbeddingProvider,
    EmbeddingProviderError,
)
from tests.unit.test_rag_ingestion import make_minimal_pdf


class FakeConfiguredEmbeddingProvider(EmbeddingProvider):
    """Deterministic offline embedding provider for integration tests only."""

    def embed_texts(self, texts: List[str]) -> List[List[float]]:
        return [
            [float(len(t) % 10) + 0.1, float(i % 5) + 0.2, 0.5, 0.9]
            for i, t in enumerate(texts)
        ]

    def health_check(self) -> Dict[str, str]:
        return {"status": "configured", "message": "Fake configured embedding provider."}


class FailingEmbeddingProvider(EmbeddingProvider):
    def embed_texts(self, texts: List[str]) -> List[List[float]]:
        raise EmbeddingProviderError("Simulated outage")

    def health_check(self) -> Dict[str, str]:
        return {"status": "configured", "message": "Configured but failing."}


class UnconfiguredEmbeddingProvider(EmbeddingProvider):
    def embed_texts(self, texts: List[str]) -> List[List[float]]:
        raise AssertionError("Should fail fast before embedding")

    def health_check(self) -> Dict[str, str]:
        return {"status": "not_configured", "message": "GEMINI_API_KEY is not set."}


class InMemoryVectorStore(ChromaVectorStore):
    """Fallback test double ONLY when verifying partial-delete failure paths."""

    def __init__(self, fail_delete: bool = False, fail_upsert: bool = False):
        super().__init__(Path("./unused"), "test_collection")
        self.fail_delete = fail_delete
        self.fail_upsert = fail_upsert
        self.records: Dict[str, str] = {}

    def upsert_chunks(self, chunks, embeddings):
        if self.fail_upsert:
            raise VectorStoreError("Simulated vector store failure")
        for c in chunks:
            self.records[c.chunk_id] = c.document_id
        return len(chunks)

    def get_chunk_ids_by_document(self, document_id: str) -> List[str]:
        return [cid for cid, did in self.records.items() if did == document_id]

    def delete_by_document_id(self, document_id: str) -> int:
        if self.fail_delete:
            raise VectorStoreError("Simulated ChromaDB delete outage")
        ids = self.get_chunk_ids_by_document(document_id)
        for cid in ids:
            self.records.pop(cid, None)
        return len(ids)

    def count(self) -> int:
        return len(self.records)

    def health_check(self):
        return {
            "chromadb": {"status": "healthy", "message": "In-memory test double."},
            "collection": {
                "name": self.collection_name,
                "status": "healthy",
                "vector_count": len(self.records),
            },
            "storage_directory": {"status": "ready", "message": "Ready."},
        }


@pytest.fixture
def rag_client(tmp_path: Path):
    settings = Settings(
        environment="test",
        database_url=f"sqlite:///{(tmp_path / 'rag_test.db').as_posix()}",
        chroma_persist_directory=str(tmp_path / "chroma_test"),
        chroma_collection_name="test_maintenance_docs",
        gemini_api_key="test-key-not-used-externally",
        max_upload_size_mb=1,
        chunk_size=300,
        chunk_overlap=50,
    )
    app = create_app()
    # Use real persistent ChromaVectorStore backed by tmp_path!
    store = InMemoryVectorStore()
    app.dependency_overrides[get_app_settings] = lambda: settings
    app.dependency_overrides[get_embedding_provider] = lambda: FakeConfiguredEmbeddingProvider()
    app.dependency_overrides[get_vector_store] = lambda: store

    with TestClient(app) as client:
        yield client, app, store, settings
    app.dependency_overrides.clear()


def test_upload_list_filter_detail_and_delete_txt_and_pdf(rag_client) -> None:
    client, _app, store, _settings = rag_client

    txt_content = b"Conveyor motor overheating checklist. Check cooling fans and belt tension."
    txt_resp = client.post(
        "/api/v1/documents/upload",
        files={"file": ("conveyor_guide.txt", txt_content, "text/plain")},
    )
    assert txt_resp.status_code == 201
    txt_doc = txt_resp.json()
    assert txt_doc["file_type"] == "txt"
    assert txt_doc["indexing_status"] == "indexed"
    assert txt_doc["total_chunks"] >= 1

    pdf_bytes = make_minimal_pdf(["Industrial pump inspection procedure page one."])
    pdf_resp = client.post(
        "/api/v1/documents/upload",
        files={"file": ("pump_manual.pdf", pdf_bytes, "application/pdf")},
    )
    assert pdf_resp.status_code == 201
    pdf_doc = pdf_resp.json()
    assert pdf_doc["file_type"] == "pdf"
    assert pdf_doc["total_pages"] == 1

    # Duplicate content must return 409 Conflict
    dup_resp = client.post(
        "/api/v1/documents/upload",
        files={"file": ("duplicate_copy.txt", txt_content, "text/plain")},
    )
    assert dup_resp.status_code == 409
    assert dup_resp.json()["error"]["code"] == "DUPLICATE_DOCUMENT"

    # List, search & filter
    all_docs = client.get("/api/v1/documents").json()
    assert len(all_docs) == 2

    only_pdf = client.get("/api/v1/documents?file_type=pdf").json()
    assert len(only_pdf) == 1
    assert only_pdf[0]["original_filename"] == "pump_manual.pdf"

    searched = client.get("/api/v1/documents?search=conveyor").json()
    assert len(searched) == 1

    # Detail & 404
    detail = client.get(f"/api/v1/documents/{txt_doc['document_id']}")
    assert detail.status_code == 200
    assert detail.json()["total_chunks"] == txt_doc["total_chunks"]

    missing = client.get("/api/v1/documents/does-not-exist")
    assert missing.status_code == 404

    # Delete removes vectors AND SQLite metadata
    assert len(store.get_chunk_ids_by_document(txt_doc["document_id"])) >= 1
    del_resp = client.delete(f"/api/v1/documents/{txt_doc['document_id']}")
    assert del_resp.status_code == 200
    assert del_resp.json()["deleted"] is True
    assert store.get_chunk_ids_by_document(txt_doc["document_id"]) == []
    assert client.get(f"/api/v1/documents/{txt_doc['document_id']}").status_code == 404


def test_upload_validation_errors_415_413_and_400(rag_client) -> None:
    client, *_ = rag_client

    bad_type = client.post(
        "/api/v1/documents/upload",
        files={"file": ("notes.docx", b"fake docx bytes", "application/octet-stream")},
    )
    assert bad_type.status_code == 415

    empty = client.post(
        "/api/v1/documents/upload",
        files={"file": ("empty.txt", b"", "text/plain")},
    )
    assert empty.status_code == 400

    oversized = client.post(
        "/api/v1/documents/upload",
        files={"file": ("huge.txt", b"a" * (1024 * 1024 + 10), "text/plain")},
    )
    assert oversized.status_code == 413


def test_missing_embedding_credentials_returns_503_and_honest_health(rag_client) -> None:
    client, app, _store, _settings = rag_client
    app.dependency_overrides[get_embedding_provider] = lambda: UnconfiguredEmbeddingProvider()

    resp = client.post(
        "/api/v1/documents/upload",
        files={"file": ("valid.txt", b"Valid maintenance guide text here.", "text/plain")},
    )
    assert resp.status_code == 503
    assert resp.json()["error"]["code"] == "EMBEDDING_NOT_CONFIGURED"

    health = client.get("/api/v1/rag/health")
    assert health.status_code == 200
    body = health.json()
    assert body["status"] == "degraded"
    assert body["embedding_provider"]["status"] == "not_configured"


def test_embedding_failure_marks_document_failed_and_never_indexed(rag_client) -> None:
    client, app, _store, _settings = rag_client
    app.dependency_overrides[get_embedding_provider] = lambda: FailingEmbeddingProvider()

    resp = client.post(
        "/api/v1/documents/upload",
        files={"file": ("fail_embed.txt", b"Motor bearing overheating details.", "text/plain")},
    )
    assert resp.status_code == 503

    docs = client.get("/api/v1/documents").json()
    assert len(docs) == 1
    assert docs[0]["indexing_status"] == "failed"
    assert docs[0]["total_chunks"] == 0


def test_partial_delete_failure_retains_metadata_safely(rag_client) -> None:
    client, _app, store, _settings = rag_client
    upload = client.post(
        "/api/v1/documents/upload",
        files={"file": ("retry_delete.txt", b"Sensor calibration checklist notes.", "text/plain")},
    ).json()

    store.fail_delete = True
    del_resp = client.delete(f"/api/v1/documents/{upload['document_id']}")
    assert del_resp.status_code == 503
    assert del_resp.json()["error"]["code"] == "PARTIAL_DELETE_FAILURE"

    # Metadata must still exist in failed state so retry is possible
    doc = client.get(f"/api/v1/documents/{upload['document_id']}").json()
    assert doc["indexing_status"] == "failed"

    # Retry succeeds once vector store recovers
    store.fail_delete = False
    retry_resp = client.delete(f"/api/v1/documents/{upload['document_id']}")
    assert retry_resp.status_code == 200
    assert retry_resp.json()["deleted"] is True


def test_vector_store_unavailable_returns_503(rag_client) -> None:
    client, _app, store, _settings = rag_client
    store.fail_upsert = True

    resp = client.post(
        "/api/v1/documents/upload",
        files={"file": ("store_down.txt", b"Hydraulic pressure troubleshooting notes.", "text/plain")},
    )
    assert resp.status_code == 503
    assert resp.json()["error"]["code"] == "VECTOR_STORE_ERROR"


def test_real_persistent_chromadb_round_trip_and_sample_docs(tmp_path: Path) -> None:
    """Verify real on-disk ChromaDB persistence, PDF/TXT extraction, and clean deletion."""
    sample_dir = Path(__file__).resolve().parents[2] / "data" / "sample_documents"
    txt_path = sample_dir / "conveyor_motor_guide.txt"
    pdf_path = sample_dir / "sensor_inspection_notes.pdf"
    assert txt_path.exists()
    assert pdf_path.exists()

    settings = Settings(
        environment="test",
        database_url=f"sqlite:///{(tmp_path / 'real_rag.db').as_posix()}",
        chroma_persist_directory=str(tmp_path / "real_chroma"),
        chroma_collection_name="real_test_docs",
        gemini_api_key="test-key-offline",
        chunk_size=350,
        chunk_overlap=50,
    )
    real_store = ChromaVectorStore(
        persist_directory=settings.chroma_path,
        collection_name=settings.chroma_collection_name,
    )
    app = create_app()
    app.dependency_overrides[get_app_settings] = lambda: settings
    app.dependency_overrides[get_embedding_provider] = lambda: FakeConfiguredEmbeddingProvider()
    app.dependency_overrides[get_vector_store] = lambda: real_store

    with TestClient(app) as client:
        txt_resp = client.post(
            "/api/v1/documents/upload",
            files={"file": (txt_path.name, txt_path.read_bytes(), "text/plain")},
        )
        assert txt_resp.status_code == 201
        txt_doc = txt_resp.json()

        pdf_resp = client.post(
            "/api/v1/documents/upload",
            files={"file": (pdf_path.name, pdf_path.read_bytes(), "application/pdf")},
        )
        assert pdf_resp.status_code == 201
        pdf_doc = pdf_resp.json()
        assert pdf_doc["total_pages"] == 2
        assert pdf_doc["total_chunks"] >= 2

        health = client.get("/api/v1/rag/health").json()
        assert health["chromadb"]["status"] == "healthy"
        assert health["indexed_documents"] == 2
        assert health["total_vectors"] == txt_doc["total_chunks"] + pdf_doc["total_chunks"]

        # Delete PDF and verify vector count drops accurately
        del_resp = client.delete(f"/api/v1/documents/{pdf_doc['document_id']}")
        assert del_resp.status_code == 200
        assert del_resp.json()["vectors_deleted"] == pdf_doc["total_chunks"]
        assert real_store.count() == txt_doc["total_chunks"]

    app.dependency_overrides.clear()
