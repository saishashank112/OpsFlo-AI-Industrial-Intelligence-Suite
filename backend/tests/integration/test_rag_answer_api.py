"""Integration tests for Phase 8 end-to-end grounded RAG QA with real ChromaDB."""

import json
from pathlib import Path
from typing import Dict, List

import pytest
from fastapi.testclient import TestClient

from app.api.dependencies import (
    get_app_settings,
    get_embedding_provider,
    get_llm_provider,
    get_vector_store,
)
from app.core.config import Settings
from app.main import create_app
from app.modules.rag_assistant.vector_store import ChromaVectorStore
from app.providers.embedding_provider import EmbeddingProvider
from app.providers.llm_provider import LLMProvider
from tests.unit.test_rag_ingestion import make_minimal_pdf


def _topic_vec(text: str) -> List[float]:
    lower = text.lower()
    v = [
        1.0 if any(w in lower for w in ("motor", "overheat", "cooling", "fan")) else 0.0,
        1.0 if any(w in lower for w in ("sensor", "thermocouple", "drift")) else 0.0,
        1.0 if any(w in lower for w in ("payroll", "cafeteria", "holiday")) else 0.0,
    ]
    return v if sum(v) > 0 else [0.0, 0.0, 1.0]


class DeterministicEmbedder(EmbeddingProvider):
    def embed_texts(self, texts: List[str]) -> List[List[float]]:
        return [_topic_vec(t) for t in texts]

    def health_check(self) -> Dict[str, str]:
        return {"status": "configured", "message": "mock"}


class CitingLLM(LLMProvider):
    """Echoes the first real chunk id extracted from <document_excerpt id=\"...\">."""

    def generate_text(self, prompt: str, system_instruction: str = "") -> str:
        import re

        match = re.search(r'<document_excerpt id="([^"]+)"', prompt)
        if not match:
            return json.dumps(
                {
                    "sufficient_evidence": False,
                    "answer": "Insufficient evidence in documents.",
                    "cited_chunk_ids": [],
                }
            )
        chunk_id = match.group(1)
        return json.dumps(
            {
                "sufficient_evidence": True,
                "answer": "Based on the uploaded document, inspect the cooling fan blades and vents.",
                "cited_chunk_ids": [chunk_id],
            }
        )

    def health_check(self) -> Dict[str, str]:
        return {"status": "configured", "message": "mock"}


@pytest.fixture
def ask_env(tmp_path: Path):
    settings = Settings(
        environment="test",
        database_url=f"sqlite:///{(tmp_path / 'ask_test.db').as_posix()}",
        chroma_persist_directory=str(tmp_path / "ask_chroma"),
        chroma_collection_name="ask_test_docs",
        gemini_api_key="offline-test-key",
        chunk_size=500,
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
    app.dependency_overrides[get_embedding_provider] = lambda: DeterministicEmbedder()
    app.dependency_overrides[get_llm_provider] = lambda: CitingLLM()
    app.dependency_overrides[get_vector_store] = lambda: store

    with TestClient(app) as client:
        yield client, app, store
    app.dependency_overrides.clear()


def test_full_ask_lifecycle_grounded_refusal_and_delete_cleanup(ask_env) -> None:
    client, _app, _store = ask_env

    # 1. No documents yet -> honest no_documents
    r0 = client.post("/api/v1/rag/ask", json={"query": "Why might a motor overheat?"})
    assert r0.status_code == 200
    assert r0.json()["answer_status"] == "no_documents"
    assert r0.json()["citations"] == []

    # 2. Upload PDF manual
    pdf = make_minimal_pdf(["Motor overheating checklist: inspect cooling fan blades and vents."])
    doc = client.post(
        "/api/v1/documents/upload",
        files={"file": ("motor_manual.pdf", pdf, "application/pdf")},
    ).json()

    # 3. Supported question -> grounded answer with exact PDF filename & page 1
    r1 = client.post("/api/v1/rag/ask", json={"query": "Why might a motor overheat?", "top_k": 5})
    assert r1.status_code == 200
    body = r1.json()
    assert body["answer_status"] == "answered"
    assert body["grounding_status"] == "grounded"
    assert len(body["citations"]) == 1
    assert body["citations"][0]["filename"] == "motor_manual.pdf"
    assert body["citations"][0]["page_number"] == 1
    assert "cooling fan" in body["citations"][0]["excerpt"].lower()

    # 4. Unsupported off-topic question -> honest no_relevant_results (no fabrication)
    r2 = client.post("/api/v1/rag/ask", json={"query": "When is the company cafeteria holiday?"})
    assert r2.status_code == 200
    assert r2.json()["answer_status"] == "no_relevant_results"
    assert r2.json()["citations"] == []

    # 5. Delete document -> asking again returns zero stale citations
    assert client.delete(f"/api/v1/documents/{doc['document_id']}").status_code == 200
    r3 = client.post("/api/v1/rag/ask", json={"query": "Why might a motor overheat?"})
    assert r3.status_code == 200
    assert r3.json()["answer_status"] == "no_documents"
    assert r3.json()["citations"] == []

    # 6. Existing /retrieve endpoint continues working independently
    r_ret = client.post("/api/v1/rag/retrieve", json={"query": "Why might a motor overheat?"})
    assert r_ret.status_code == 200
    assert r_ret.json()["retrieval_status"] == "no_documents"
