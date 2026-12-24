# API Documentation — OpsFlo AI

Base URL (local development): `http://localhost:8000`
API Prefix: `/api/v1`
Interactive OpenAPI Docs: `http://localhost:8000/docs`

---

## Standard Error Format

All application and HTTP errors return a consistent JSON envelope:

```json
{
  "error": {
    "code": "NOT_FOUND",
    "message": "Resource not found",
    "details": null
  }
}
```

---

## 1. Core Endpoints (Live in Foundation)

### `GET /`
Returns basic API metadata and links to docs/health.

**Response `200 OK`:**
```json
{
  "name": "OpsFlo AI API",
  "version": "0.1.0",
  "environment": "development",
  "health": "/api/v1/health",
  "docs": "/docs"
}
```

### `GET /api/v1/health/live`
Liveness probe confirming the FastAPI process is running. Performs **zero** database or external-service I/O.

**Response `200 OK`:**
```json
{
  "status": "alive",
  "service": "opsflo-ai-backend",
  "timestamp": "2026-12-24T13:15:00Z",
  "uptime_seconds": 12.4
}
```

### `GET /api/v1/health/ready`
Readiness probe verifying critical local dependencies (SQLite connectivity). Does **not** require optional AI providers or ChromaDB during the foundation phase.

- **Response `200 OK`:** `{ "status": "ready", "service": "opsflo-ai-backend", "timestamp": "...", "checks": { "sqlite": { "status": "healthy", "message": "SQLite connection verified." } } }`
- **Response `503 Service Unavailable`:** `{ "status": "not_ready", "service": "opsflo-ai-backend", "timestamp": "...", "checks": { "sqlite": { "status": "unhealthy", "message": "..." } } }`

### `GET /api/v1/health`
Performs real checks on the backend runtime, SQLite connectivity, ChromaDB readiness, and AI provider configuration.

Standardized provider status values: `configured`, `not_configured`, `unavailable`, `rate_limited`, `error`.

**Response `200 OK`:**
```json
{
  "status": "healthy",
  "service": "opsflo-ai-backend",
  "version": "0.1.0",
  "environment": "development",
  "timestamp": "2026-12-24T13:15:00Z",
  "uptime_seconds": 12.4,
  "components": {
    "backend": { "status": "healthy", "message": "FastAPI service is running." },
    "sqlite": { "status": "healthy", "message": "SQLite connection verified." },
    "chromadb": { "status": "pending_phase", "message": "ChromaDB package is not installed yet (scheduled for Phase 7; Python 3.12 recommended)." },
    "llm_provider": { "status": "not_configured", "message": "GEMINI_API_KEY is not set (provider=gemini, model=gemini-2.5-flash)." },
    "embedding_provider": { "status": "not_configured", "message": "GEMINI_API_KEY is not set (provider=gemini, model=gemini-embedding-001)." }
  }
}
```

> Overall `status` is `"healthy"` when core API + SQLite work, and `"degraded"` if SQLite fails. Unconfigured optional keys or pending-phase packages are reported transparently rather than faked.

---

## 2. Task 1 — Maintenance Agent Endpoints (Live)

| Method | Path | Purpose | Status Codes |
| --- | --- | --- | --- |
| `POST` | `/api/v1/maintenance/complaints` | Classify free-text complaint, assign priority, store in SQLite | `201`, `422`, `500` |
| `GET` | `/api/v1/maintenance/complaints` | List complaints with optional `search`, `category`, `priority` query filters | `200` |
| `GET` | `/api/v1/maintenance/complaints/{complaint_id}` | Fetch single complaint record | `200`, `404` |
| `GET` | `/api/v1/maintenance/statistics` | Return real counts by priority, category, and total | `200` |

### `POST /api/v1/maintenance/complaints`
Accepts a free-text complaint (`5` to `2000` characters after trimming leading/trailing whitespace). Always returns a validated single category and priority plus transparent `classification_method`, `fallback_reason`, and `provider_status`.
```json
{
  "complaint": "The conveyor belt has suddenly stopped and the motor is making an unusual noise."
}
```

### `201 Created` Response Example
```json
{
  "id": "uuid-string",
  "complaint": "The conveyor belt has suddenly stopped and the motor is making an unusual noise.",
  "category": "Mechanical",
  "priority": "High",
  "reasoning": "The complaint indicates a sudden stoppage and abnormal motor noise, suggesting a mechanical malfunction requiring urgent inspection.",
  "status": "Open",
  "classification_method": "llm",
  "fallback_reason": null,
  "provider_status": "configured",
  "created_at": "2026-12-24T13:15:00Z",
  "updated_at": "2026-12-24T13:15:00Z"
}
```

> Validation errors (`422`) serialize cleanly via `jsonable_encoder` into the standard JSON error envelope even when custom Pydantic validators raise `ValueError`.

---

## 3. Task 4 — Document & RAG Endpoints (Phase 6 Live / Phases 7–8 Planned)

| Method | Path | Purpose | Status | Status Codes |
| --- | --- | --- | --- | --- |
| `POST` | `/api/v1/documents/upload` | Upload `PDF`/`TXT`, extract, chunk, embed, index in ChromaDB | **Live (Phase 6)** | `201`, `400`, `409`, `413`, `415`, `422`, `429`, `503`, `504` |
| `GET` | `/api/v1/documents` | List ingested documents with `search`, `file_type`, `indexing_status` filters | **Live (Phase 6)** | `200` |
| `GET` | `/api/v1/documents/{document_id}` | Retrieve single document metadata | **Live (Phase 6)** | `200`, `404` |
| `DELETE` | `/api/v1/documents/{document_id}` | Two-phase delete: ChromaDB vectors first, then SQLite row | **Live (Phase 6)** | `200`, `404`, `503` |
| `GET` | `/api/v1/rag/health` | Return ChromaDB status, distance metric, vector count, embedding model & retrieval readiness | **Live (Phase 6–7)** | `200` |
| `POST` | `/api/v1/rag/retrieve` | Embed natural-language query and return ranked, traceable excerpts from ChromaDB (`similarity = 1 - cosine_distance`) | **Live (Phase 7)** | `200`, `422`, `429`, `503`, `504` |
| `POST` | `/api/v1/rag/ask` | Retrieve evidence, generate grounded LLM answer, verify citations against allow-list | **Live (Phase 8)** | `200`, `422`, `429`, `502`, `503`, `504` |

### `POST /api/v1/rag/ask` Request & Response
```json
// Request (query: 3–1000 chars trimmed, top_k: 1–10 default 5)
{ "query": "Why might a conveyor motor overheat?", "top_k": 5 }

// Response (200 OK)
{
  "query": "Why might a conveyor motor overheat?",
  "answer_status": "answered",
  "answer": "Based on the uploaded document, inspect cooling fan blades and unobstructed vents.",
  "citations": [
    {
      "chunk_id": "doc-uuid_chunk_0000",
      "document_id": "doc-uuid",
      "filename": "conveyor_motor_guide.txt",
      "page_number": null,
      "excerpt": "Verify that cooling fan blades are intact and free of dust buildup..."
    }
  ],
  "retrieval_count": 1,
  "grounding_status": "grounded",
  "message": "Answer generated from uploaded maintenance documentation."
}
```
> `answer_status` values: `answered`, `insufficient_evidence`, `no_documents`, `no_indexed_chunks`, `no_relevant_results`. Citations are strictly allow-listed against retrieved `chunk_id`s, and `filename`, `page_number`, and `excerpt` are always copied from trusted retrieval metadata — never from LLM output.

### `POST /api/v1/rag/retrieve` Request & Response
```json
// Request (query: 3–1000 chars trimmed, top_k: 1–10 default 5)
{ "query": "Why is the conveyor motor overheating?", "top_k": 5 }

// Response (200 OK)
{
  "query": "Why is the conveyor motor overheating?",
  "retrieval_status": "success",
  "total_results": 1,
  "top_k": 5,
  "min_similarity": 0.55,
  "distance_metric": "cosine",
  "results": [
    {
      "chunk_id": "doc-uuid_chunk_0000",
      "document_id": "doc-uuid",
      "filename": "conveyor_motor_guide.txt",
      "page_number": null,
      "chunk_index": 0,
      "content": "Relevant extracted excerpt...",
      "distance": 0.18,
      "similarity": 0.82
    }
  ],
  "message": "Found 1 relevant maintenance excerpt(s)."
}
```
> `retrieval_status` values: `success`, `no_documents`, `no_indexed_chunks`, `no_relevant_results`. `similarity` is a cosine relevance score (`1 - distance`, range `-1..1`), **not** a calibrated probability or AI confidence percentage.

### Planned Response — `POST /api/v1/rag/query`
```json
{
  "question": "What should I check if an industrial motor is overheating?",
  "answer": "Based on the available maintenance documents...",
  "has_sufficient_context": true,
  "sources": [
    {
      "document_id": "doc-uuid",
      "document_name": "motor_maintenance.pdf",
      "page": 4,
      "chunk_id": "doc-uuid_chunk_001",
      "score": 0.87
    }
  ],
  "retrieved_chunks": [
    {
      "chunk_id": "doc-uuid_chunk_001",
      "document_name": "motor_maintenance.pdf",
      "page": 4,
      "content": "Relevant extracted document text...",
      "score": 0.87
    }
  ]
}
```
