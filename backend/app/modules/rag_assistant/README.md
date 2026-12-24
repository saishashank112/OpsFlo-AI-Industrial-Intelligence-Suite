# Module 2 — RAG Maintenance Assistant (Task 4)

This module implements **Task 4** independently from Task 1.

## Status
**Foundation only** — implementation is scheduled for **Phases 6–8** in `TASKS.md`.

## Planned Files
- `schemas.py` — Document metadata, chunk, source reference, and RAG query/response schemas.
- `document_loader.py` — File type/size validation and `PDF`/`TXT` text extraction preserving page metadata.
- `chunking.py` — Configurable chunk size & overlap splitter retaining source metadata.
- `embeddings.py` — Embedding orchestration delegating to `EmbeddingProvider`.
- `vector_store.py` — Persistent ChromaDB collection management (upsert, search, delete-by-`document_id`).
- `ingestion.py` — End-to-end document ingestion pipeline with duplicate SHA-256 detection.
- `retrieval.py` — Configurable `top_k` similarity search.
- `generation.py` — Grounded prompt builder and refusal logic for unsupported questions.
- `service.py` — Module service orchestrating retrieval, generation, and audit logging.

## Planned Endpoints
- `POST /api/v1/documents/upload`
- `GET /api/v1/documents`
- `GET /api/v1/documents/{document_id}`
- `DELETE /api/v1/documents/{document_id}`
- `POST /api/v1/rag/query`
- `GET /api/v1/rag/health`
