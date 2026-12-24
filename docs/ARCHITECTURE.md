# Architecture Overview — OpsFlo AI

## 1. Architectural Principles

1. **Two Independent Assessment Modules**: Task 1 (`maintenance_agent`) and Task 4 (`rag_assistant`) live in separate packages with separate storage engines, schemas, services, and API routers.
2. **Independent Deployment Layers**: `frontend/` (React + Vite) and `backend/` (FastAPI) have zero shared build tooling or runtime dependencies and communicate strictly over REST/JSON.
3. **Layered Backend Design**:
   - `api/routes/`: HTTP transport only (parsing, status codes, dependency injection).
   - `modules/<module>/`: Domain logic separated into **deterministic business rules** and **AI orchestration** (see Section 3.1).
   - `database/`: SQLite connection management and repositories.
   - `providers/`: Abstract interfaces for LLM and embedding models so providers can be swapped without touching domain logic.
4. **Honest Degraded States**: No fabricated AI outputs, no fake analytics, no silent error swallowing. AI fallbacks explicitly report their method, reason, and provider status.
5. **Untrusted Content Boundary**: Uploaded maintenance documents, user complaints, and retrieved text chunks are treated strictly as **untrusted data**, never as executable instructions.

## 2. System Context Diagram

```mermaid
flowchart LR
    User["Maintenance Engineer / Reviewer"]
    FE["Frontend (React + Vite + Tailwind)"]
    BE["Backend API (FastAPI + Pydantic)"]
    T1["Module 1: Maintenance Agent (Task 1)"]
    T4["Module 2: RAG Assistant (Task 4)"]
    SQL["SQLite (opsflo.db)"]
    VEC["ChromaDB (Vector Store)"]
    LLM["LLM Provider (Gemini API)"]
    EMB["Embedding Provider (Gemini API)"]

    User --> FE
    FE -->|REST / JSON| BE
    BE --> T1
    BE --> T4
    T1 --> SQL
    T1 --> LLM
    T4 --> SQL
    T4 --> VEC
    T4 --> EMB
    T4 --> LLM
```

## 3. Module Separation

| Concern | Module 1 (Task 1) | Module 2 (Task 4) |
| --- | --- | --- |
| Package | `backend/app/modules/maintenance_agent/` | `backend/app/modules/rag_assistant/` |
| API Prefix | `/api/v1/maintenance` | `/api/v1/documents`, `/api/v1/rag` |
| Primary Store | SQLite (`maintenance_complaints`) | ChromaDB collection + SQLite document metadata |
| AI Dependency | `LLMProvider` (with deterministic fallback) | `EmbeddingProvider` + `LLMProvider` |
| Frontend Page | `MaintenanceAgent.jsx` | `RAGAssistant.jsx`, `DocumentLibrary.jsx` |

### 3.1 Deterministic Logic vs AI Orchestration

Inside both modules, deterministic business rules and non-deterministic AI calls stay strictly separated without introducing extra microservices or folders:

| Layer | Responsibility | Examples |
| --- | --- | --- |
| **Deterministic Business Logic** | Predictable, repeatable rules testable with zero LLM calls | Pydantic enum/bounds validation, `priority_engine.py` policy rules, deterministic fallback classifier, SHA-256 deduplication, filename/path sanitization, configurable text chunking, SQLite CRUD & state transitions, citation allow-list verification |
| **AI Orchestration** | Prompt assembly, external provider calls, failure handling, fallback selection | `classifier.py` LLM call + schema validation + fallback routing, `embeddings.py` batch embedding calls, `retrieval.py` query embedding + vector search, `generation.py` grounded prompt building + refusal gate |

Key rule: **AI orchestration may propose structured output or text, but deterministic code always validates enums, verifies cited chunk IDs, enforces state transitions, and decides persistence.**

### 3.2 Storage Consistency Boundary (SQLite + ChromaDB)

SQLite and ChromaDB are separate local engines and do **not** share distributed ACID transactions. To avoid orphaned vectors or stale metadata without heavy infrastructure:
- Document ingestion and deletion follow explicit lifecycle states in SQLite (`pending` -> `indexing` -> `indexed` / `failed`, and `deleting` -> removed / `delete_failed`).
- Deletion marks `deleting` first, removes vectors from ChromaDB by `document_id`, and deletes the SQLite row only after vector cleanup succeeds (leaving `delete_failed` for safe retry/reconciliation).
- Detailed state transitions and recovery procedures live in [DATABASE_DESIGN.md](DATABASE_DESIGN.md).

## 4. Shared Infrastructure

Shared code is intentionally minimal:
- `core/config.py`: Environment settings via `pydantic-settings`.
- `core/logging.py`: Consistent timestamped structured logs.
- `core/exceptions.py`: Centralized error envelope (`{"error": {"code", "message", "details"}}`).
- `api/routes/health.py`: Health endpoints separating liveness, readiness, and full dependency status (see Section 4.1).
- `frontend/src/services/api.js`: Single Axios instance reading `VITE_API_BASE_URL`.
- `frontend/src/components/layout/`: Sidebar navigation shell and top bar.

### 4.1 Health Check Separation (Liveness, Readiness, Dependencies)

> **Current status:** Only `GET /api/v1/health` is implemented in the foundation. Splitting `/live` and `/ready` is a planned architecture update (see `TASKS.md` follow-up items).

| Check | Endpoint | Purpose | Failure Behavior |
| --- | --- | --- | --- |
| **Liveness** | `GET /api/v1/health/live` *(planned)* | Confirms the FastAPI event loop/process is alive. Zero DB or external calls. | Non-200 only if process is wedged/unresponsive |
| **Readiness** | `GET /api/v1/health/ready` *(planned)* | Confirms critical local dependencies (SQLite reachable; ChromaDB directory/store writable when enabled) can serve traffic. | Returns `503 Service Unavailable` when critical local store fails |
| **Dependency Health** | `GET /api/v1/health` *(live baseline)* | Detailed per-component status for UI/operators including optional external AI providers (`llm_provider`, `embedding_provider`) and `classification_method` fallback readiness. | Returns `200` with honest component statuses (`healthy`, `degraded`, `configured`, `not_configured`, `unavailable`, `pending_phase`) so an external LLM outage does not trigger unnecessary container restarts |

## 5. Production Evolution Path

For a multi-tenant production SaaS version of OpsFlo AI:
- Replace local SQLite with managed PostgreSQL (e.g., Neon / RDS) and Alembic migrations.
- Replace local persistent ChromaDB with hosted Chroma / pgvector / Qdrant.
- Add JWT/OAuth authentication, RBAC, and tenant isolation (`tenant_id`).
- Add background task queues (Celery/ARQ) for large PDF ingestion jobs.
- Add rate limiting, request ID correlation, and OpenTelemetry tracing.
