# TASKS.md — OpsFlo AI Implementation Tracker

Central project management and implementation tracker for **OpsFlo AI – Industrial Intelligence Suite** (Assessment Scope: **Task 1 + Task 4**).

> Rule: A checkbox may only be marked `[x]` after implementation **and** verification.

## Progress Summary

| Phase | Title | Status | Completed / Total |
| --- | --- | --- | --- |
| PHASE 1 | Project Setup | Completed | 5 / 5 |
| PHASE 2 | Architecture and Configuration | Completed | 6 / 6 |
| PHASE 3 | Task 1 Backend | Completed | 6 / 6 |
| PHASE 4 | Task 1 Frontend | Completed | 4 / 4 |
| PHASE 5 | Task 1 Testing | Completed | 3 / 3 |
| PHASE 6 | Task 4 Document Ingestion | Completed | 5 / 5 |
| PHASE 7 | Task 4 Retrieval and Embeddings | Completed | 4 / 4 |
| PHASE 8 | Task 4 LLM Integration | Completed | 4 / 4 |
| PHASE 9 | Task 4 Frontend | In Progress | 3 / 4 |
| PHASE 10 | Integration and Testing | In Progress | 2 / 3 |
| PHASE 11 | Documentation | In Progress | 1 / 3 |
| PHASE 12 | Deployment Preparation | In Progress | 1 / 3 |
| PHASE 13 | GitHub Submission and Final Review | Not Started | 0 / 3 |

_This summary table is updated at the end of every phase verification._

---

## PHASE 1 – Project Setup

- [x] **1.1 Workspace Inspection and Environment Verification**
  - **Description:** Inspect workspace for existing files and verify Python, Node.js, npm, and Git installations.
  - **Expected result:** Clean workspace assessment and documented runtime versions (including any Python version compatibility notes).
  - **Relevant files:** `README.md`, `docs/ASSUMPTIONS_AND_TRADEOFFS.md`
  - **Dependencies:** None
  - **Acceptance criteria:** Existing unrelated files preserved; tool versions recorded.
  - **Testing requirements:** CLI version checks exit with code `0`.

- [x] **1.2 Monorepo Directory Structure**
  - **Description:** Create independent `frontend/`, `backend/`, `docs/`, and `.github/workflows/` directories separating Task 1 and Task 4 cleanly.
  - **Expected result:** Complete navigable monorepo structure matching project architecture with zero unnecessary empty abstractions.
  - **Relevant files:** `frontend/`, `backend/`, `docs/`, `.github/workflows/tests.yml`, `LICENSE`
  - **Dependencies:** 1.1
  - **Acceptance criteria:** Frontend and backend can be installed, configured, and run independently.
  - **Testing requirements:** Manual directory tree audit.

- [x] **1.3 Package Manifests and Environment Templates**
  - **Description:** Create `backend/requirements.txt`, `frontend/package.json`, `.env.example` files, and `.gitignore` files protecting secrets and local storage.
  - **Expected result:** Reproducible dependency definitions and safe environment templates.
  - **Relevant files:** `backend/requirements.txt`, `backend/.env.example`, `backend/.gitignore`, `frontend/package.json`, `frontend/.env.example`, `frontend/.gitignore`, `.gitignore`
  - **Dependencies:** 1.2
  - **Acceptance criteria:** Zero real API keys or DB files tracked; `.env.example` covers all required settings.
  - **Testing requirements:** Install backend venv packages and `npm install` cleanly.

- [x] **1.4 Root, Frontend, Backend, and Module READMEs**
  - **Description:** Write clear onboarding documentation for root, frontend, backend, `maintenance_agent`, and `rag_assistant`.
  - **Expected result:** Developers and reviewers can understand setup and module boundaries immediately.
  - **Relevant files:** `README.md`, `frontend/README.md`, `backend/README.md`, `backend/app/modules/maintenance_agent/README.md`, `backend/app/modules/rag_assistant/README.md`
  - **Dependencies:** 1.2
  - **Acceptance criteria:** Task 1 and Task 4 boundaries and setup commands are accurate and verified.
  - **Testing requirements:** Verify all documented commands match actual scripts/paths.

- [x] **1.5 Initialize Baseline Checks and Dev Server Verification**
  - **Description:** Verify FastAPI backend and React/Vite frontend start independently and pass baseline automated tests and build.
  - **Expected result:** Confirmed working foundation ready for Phase 3.
  - **Relevant files:** `backend/tests/integration/test_health.py`, `frontend/src/__tests__/App.test.jsx`
  - **Dependencies:** 1.3, 2.1–2.5
  - **Acceptance criteria:** Pytest passes, Vitest passes, `npm run build` succeeds, `/api/v1/health` returns valid JSON.
  - **Testing requirements:** Run backend pytest, HTTPX smoke check, frontend Vitest, and production build.

---

## PHASE 2 – Architecture and Configuration

- [x] **2.1 Backend Core Configuration, Logging, and Exception Handling**
  - **Description:** Implement Pydantic Settings configuration, structured logging, and centralized FastAPI error envelopes.
  - **Expected result:** Centralized env-driven settings with safe CORS parsing and consistent HTTP error responses.
  - **Relevant files:** `backend/app/core/config.py`, `backend/app/core/logging.py`, `backend/app/core/exceptions.py`
  - **Dependencies:** 1.3
  - **Acceptance criteria:** No hardcoded secrets; invalid routes and unhandled errors return structured JSON.
  - **Testing requirements:** Integration test verifying 404 envelope and CORS headers.

- [x] **2.2 Database Connectivity & Provider Abstractions**
  - **Description:** Create minimal SQLite health/connection utility and abstract `LLMProvider` / `EmbeddingProvider` interfaces reporting honest configuration status.
  - **Expected result:** Decoupled infrastructure ready for Task 1 persistence and Task 4 AI providers.
  - **Relevant files:** `backend/app/database/sqlite.py`, `backend/app/providers/llm_provider.py`, `backend/app/providers/embedding_provider.py`
  - **Dependencies:** 2.1
  - **Acceptance criteria:** SQLite path auto-created safely; providers never fake AI responses.
  - **Testing requirements:** Health endpoint test verifies SQLite check returns `healthy`.

- [x] **2.3 FastAPI Entry Point and Health Check Route**
  - **Description:** Create FastAPI app instance with lifespan initialization, request logging middleware, module router mounts, and `GET /api/v1/health`.
  - **Expected result:** Runnable backend reporting real status for API, SQLite, ChromaDB, LLM provider, and embedding provider.
  - **Relevant files:** `backend/app/main.py`, `backend/app/api/dependencies.py`, `backend/app/api/routes/health.py`, `backend/app/api/routes/maintenance.py`, `backend/app/api/routes/documents.py`, `backend/app/api/routes/rag.py`
  - **Dependencies:** 2.1, 2.2
  - **Acceptance criteria:** `GET /` and `GET /api/v1/health` return HTTP 200 with accurate runtime metadata.
  - **Testing requirements:** Pytest + HTTPX tests against `/`, `/api/v1/health`, and OpenAPI schema.

- [x] **2.4 Frontend Design System, API Client, and Layout Shell**
  - **Description:** Build Tailwind CSS design tokens, centralized Axios client, responsive sidebar/drawer layout, and reusable UI primitives (`StatusBadge`, `PageHeader`, `EmptyState`).
  - **Expected result:** Clean, accessible SaaS dashboard shell usable across desktop, tablet, and mobile.
  - **Relevant files:** `frontend/src/styles/index.css`, `frontend/src/services/api.js`, `frontend/src/services/healthService.js`, `frontend/src/components/layout/AppLayout.jsx`, `frontend/src/components/layout/Sidebar.jsx`, `frontend/src/components/common/`
  - **Dependencies:** 1.3
  - **Acceptance criteria:** API base URL read exclusively from `VITE_API_BASE_URL`; keyboard-accessible mobile drawer.
  - **Testing requirements:** Component test rendering navigation shell and routes.

- [x] **2.5 Frontend Routing and Initial Pages (Including Live System Status)**
  - **Description:** Wire React Router for Overview Dashboard, Maintenance Agent, RAG Assistant, Document Library, System Status, and Not Found pages. Connect System Status to real backend health API.
  - **Expected result:** Navigable app with zero fake metrics and live backend health diagnostics.
  - **Relevant files:** `frontend/src/App.jsx`, `frontend/src/pages/*.jsx`
  - **Dependencies:** 2.3, 2.4
  - **Acceptance criteria:** All 5 navigation routes render cleanly; System Status handles both online and offline backend states.
  - **Testing requirements:** Vitest route and System Status rendering tests.

- [x] **2.6 Separate Liveness, Readiness, and Dependency Health Checks**
  - **Description:** Implement `GET /api/v1/health/live` (zero I/O), `GET /api/v1/health/ready` (`503` on SQLite failure), and preserve `GET /api/v1/health` with standardized provider statuses (`configured`, `not_configured`, `unavailable`, `rate_limited`, `error`).
  - **Expected result:** Orchestrator-friendly health endpoints with honest dependency reporting and zero secret exposure.
  - **Relevant files:** `backend/app/api/routes/health.py`, `backend/app/providers/llm_provider.py`, `backend/app/providers/embedding_provider.py`, `backend/tests/integration/test_health.py`
  - **Dependencies:** 2.3
  - **Acceptance criteria:** Liveness skips DB access; readiness returns `503` on DB failure; detailed health stays `200` when optional AI keys are unset.
  - **Testing requirements:** All 8 backend health integration tests pass via Pytest + HTTPX.

---

## PHASE 3 – Task 1 Backend (Intelligent Maintenance Agent)

- [x] **3.1 SQLite Schema, Models, and Repository**
  - **Description:** Define SQLite `maintenance_complaints` table with unique UUID ID, free-text complaint, category, priority, reasoning, status, classification source (`llm`/`fallback`), and UTC timestamps.
  - **Expected result:** Thread-safe repository handling create, list (with search/filter), get-by-ID, and statistics aggregation.
  - **Relevant files:** `backend/app/database/sqlite.py`, `backend/app/database/models.py`, `backend/app/database/repositories/maintenance_repository.py`
  - **Dependencies:** Phase 2
  - **Acceptance criteria:** Valid records persist across app restarts; parameterized queries prevent SQL injection.
  - **Testing requirements:** Unit tests for repository CRUD, filtering, and statistics on isolated test DB.

- [x] **3.2 Task 1 Pydantic Schemas and Strict Enums**
  - **Description:** Create strict enums for `Category` (`Electrical`, `Mechanical`, `Sensor`, `Unknown`) and `Priority` (`Low`, `Medium`, `High`), plus request/response/stats schemas.
  - **Expected result:** Invalid categories, invalid priorities, and empty/whitespace complaints are rejected cleanly.
  - **Relevant files:** `backend/app/modules/maintenance_agent/schemas.py`
  - **Dependencies:** 3.1
  - **Acceptance criteria:** Empty/oversized complaints return HTTP 422; model outputs cannot bypass enum validation.
  - **Testing requirements:** Unit tests for schema boundary validation.

- [x] **3.3 Priority Engine and Deterministic Fallback Classifier**
  - **Description:** Build transparent priority determination rules and a keyword/heuristic fallback classifier used only when the LLM is unavailable or fails validation.
  - **Expected result:** Clear, interview-explainable priority logic and resilient degraded operation.
  - **Relevant files:** `backend/app/modules/maintenance_agent/priority_engine.py`, `backend/app/modules/maintenance_agent/classifier.py`
  - **Dependencies:** 3.2
  - **Acceptance criteria:** Every category and priority is handled; response indicates whether classification used LLM or fallback.
  - **Testing requirements:** Unit tests for Electrical, Mechanical, Sensor, Unknown, and ambiguous complaints.

- [x] **3.4 Gemini LLM Provider Integration & Structured JSON Validation**
  - **Description:** Implement Gemini provider using `google-genai` SDK with structured prompting, JSON parsing, Pydantic validation, timeout handling, and safe fallback on failure.
  - **Expected result:** Real LLM classification with strict validation and zero unhandled crashes on API/schema failures.
  - **Relevant files:** `backend/app/providers/llm_provider.py`, `backend/app/modules/maintenance_agent/classifier.py`
  - **Dependencies:** 3.2, 3.3
  - **Acceptance criteria:** Invalid LLM category/priority/JSON triggers fallback and warning logs rather than leaking invalid values.
  - **Testing requirements:** Mocked LLM unit tests for valid JSON, invalid category, invalid priority, malformed JSON, and provider exception.

- [x] **3.5 Maintenance Agent Service Layer**
  - **Description:** Coordinate validation, classification, priority assignment, persistence, and statistics in a cohesive service class free of FastAPI specifics.
  - **Expected result:** Clean separation of concerns between HTTP routing and domain logic.
  - **Relevant files:** `backend/app/modules/maintenance_agent/service.py`
  - **Dependencies:** 3.1–3.4
  - **Acceptance criteria:** Service is directly testable without spinning up HTTP server.
  - **Testing requirements:** Unit tests covering end-to-end service execution.

- [x] **3.6 Maintenance REST API Endpoints**
  - **Description:** Implement `POST /api/v1/maintenance/complaints`, `GET /api/v1/maintenance/complaints`, `GET /api/v1/maintenance/complaints/{complaint_id}`, and `GET /api/v1/maintenance/statistics`.
  - **Expected result:** Documented OpenAPI endpoints with proper HTTP status codes (201, 200, 404, 422).
  - **Relevant files:** `backend/app/api/routes/maintenance.py`, `backend/app/api/dependencies.py`
  - **Dependencies:** 3.5
  - **Acceptance criteria:** Endpoints return validated JSON matching `docs/API_DOCUMENTATION.md`.
  - **Testing requirements:** Integration tests via HTTPX `TestClient`.

---

## PHASE 4 – Task 1 Frontend

- [x] **4.1 Maintenance Service Module**
  - **Description:** Implement Axios API methods for submitting complaints, fetching history with query filters, getting single record details, and fetching stats.
  - **Expected result:** All API calls isolated inside `frontend/src/services/maintenanceService.js`.
  - **Relevant files:** `frontend/src/services/maintenanceService.js`
  - **Dependencies:** Phase 3
  - **Acceptance criteria:** Proper error extraction for validation and network errors.
  - **Testing requirements:** Service unit tests or mocked page tests.

- [x] **4.2 Complaint Submission & Result Card Components**
  - **Description:** Build complaint textarea form with validation, loading state, classification result card, priority badge, reasoning, complaint ID, timestamp, and classification source indicator.
  - **Expected result:** Smooth submission workflow with clear visual hierarchy (amber/red priority indicators).
  - **Relevant files:** `frontend/src/components/maintenance/`
  - **Dependencies:** 4.1
  - **Acceptance criteria:** Prevents blank submissions; shows honest error banner if backend fails.
  - **Testing requirements:** React Testing Library tests for submit, loading, success, and error states.

- [x] **4.3 Complaint History, Search, and Filtering**
  - **Description:** Build responsive history table/cards with text search, category filter, priority filter, and empty state.
  - **Expected result:** Users can inspect and filter persisted SQLite complaints effortlessly.
  - **Relevant files:** `frontend/src/components/maintenance/`, `frontend/src/pages/MaintenanceAgent.jsx`
  - **Dependencies:** 4.2
  - **Acceptance criteria:** Newly submitted complaints appear immediately at the top of the list.
  - **Testing requirements:** Filter and render tests with mocked complaint history.

- [x] **4.4 Overview Dashboard Task 1 Metrics & Charts**
  - **Description:** Connect Overview Dashboard KPI cards, priority breakdown chart (Recharts), and recent activity feed to real `/api/v1/maintenance/statistics` and history endpoints.
  - **Expected result:** Live analytics with zero fabricated placeholder numbers.
  - **Relevant files:** `frontend/src/pages/Dashboard.jsx`, `frontend/src/components/dashboard/`
  - **Dependencies:** 4.3
  - **Acceptance criteria:** Shows zero/empty states honestly when database is empty.
  - **Testing requirements:** Dashboard test verifying real API data rendering.

---

## PHASE 5 – Task 1 Testing

- [x] **5.1 Unit Test Suite for Maintenance Agent**
  - **Description:** Test Electrical, Mechanical, Sensor, Unknown classification, priority logic, empty input, invalid LLM category/priority, malformed JSON, and LLM failures.
  - **Expected result:** High-confidence behavioral tests without relying on live API credits.
  - **Relevant files:** `backend/tests/unit/test_maintenance_*.py`
  - **Dependencies:** Phase 3
  - **Acceptance criteria:** All required Task 1 unit test cases from `docs/TESTING_STRATEGY.md` pass.
  - **Testing requirements:** `pytest backend/tests/unit -v` exits 0.

- [x] **5.2 Integration Test Suite for Maintenance API & SQLite**
  - **Description:** Test complaint persistence, get-by-ID, 404 on unknown ID, list/filter history, and statistics accuracy using an isolated temp SQLite DB.
  - **Expected result:** End-to-end API contract verification.
  - **Relevant files:** `backend/tests/integration/test_maintenance_api.py`
  - **Dependencies:** 5.1
  - **Acceptance criteria:** Zero pollution of runtime `opsflo.db`.
  - **Testing requirements:** `pytest backend/tests/integration/test_maintenance_api.py -v` exits 0.

- [x] **5.3 Sample Inputs and Manual Verification**
  - **Description:** Add curated industrial sample complaints in `backend/data/sample_inputs/` and verify UI workflow end-to-end.
  - **Expected result:** Repeatable demo scenarios for reviewer and interview walkthrough.
  - **Relevant files:** `backend/data/sample_inputs/`
  - **Dependencies:** Phase 4, 5.2
  - **Acceptance criteria:** All sample complaints classify and persist cleanly.
  - **Testing requirements:** Run sample complaints through API and frontend UI.

---

## PHASE 6 – Task 4 Document Ingestion

- [x] **6.1 Document Metadata Storage & Duplicate Detection**
  - **Description:** Track document ID, original filename, content hash (SHA-256), MIME/file type, file size, chunk count, ingestion status, and timestamps.
  - **Expected result:** Reliable document catalog preventing accidental duplicate uploads.
  - **Relevant files:** `backend/app/database/repositories/document_repository.py`, `backend/app/modules/rag_assistant/schemas.py`
  - **Dependencies:** Phase 2
  - **Acceptance criteria:** Uploading identical file content returns clear duplicate conflict (`409`).
  - **Testing requirements:** Unit test verifying SHA-256 duplicate detection.

- [x] **6.2 PDF and TXT Document Loader**
  - **Description:** Validate file extension, MIME/type, and max size; extract readable text per page (`PDF`) or full text (`TXT`); reject empty/unreadable files safely.
  - **Expected result:** Clean page-aware extracted document segments preserving source metadata.
  - **Relevant files:** `backend/app/modules/rag_assistant/document_loader.py`
  - **Dependencies:** 6.1
  - **Acceptance criteria:** Path traversal prevented; invalid extensions and empty files rejected with clear 400/415/422 errors.
  - **Testing requirements:** Unit tests for valid PDF, valid TXT, empty file, invalid file type, oversized file.

- [x] **6.3 Configurable Text Chunker**
  - **Description:** Split extracted text into overlapping chunks with configurable `chunk_size` and `chunk_overlap`, retaining document ID, filename, page number, and unique `chunk_id`.
  - **Expected result:** Deterministic, metadata-rich chunks ready for embedding.
  - **Relevant files:** `backend/app/modules/rag_assistant/chunking.py`
  - **Dependencies:** 6.2
  - **Acceptance criteria:** Every chunk preserves `document_id`, `document_name`, `chunk_id`, and `page` (when available).
  - **Testing requirements:** Unit tests verifying chunk boundaries, overlap, and metadata retention.

- [x] **6.4 Ingestion Pipeline Orchestrator**
  - **Description:** Orchestrate validate -> deduplicate -> extract -> chunk -> embed -> store -> status update with rollback cleanup on partial failure.
  - **Expected result:** Atomic-feeling ingestion that does not leave orphaned half-indexed records.
  - **Relevant files:** `backend/app/modules/rag_assistant/ingestion.py`
  - **Dependencies:** 6.3, Phase 7 embeddings/vector store
  - **Acceptance criteria:** Failed embedding/vector write marks status failed or rolls back cleanly.
  - **Testing requirements:** Unit test simulating embedding failure during ingestion.

- [x] **6.5 Document Management REST Endpoints**
  - **Description:** Implement `POST /api/v1/documents/upload`, `GET /api/v1/documents`, `GET /api/v1/documents/{document_id}`, and `DELETE /api/v1/documents/{document_id}` (deleting associated ChromaDB vectors too).
  - **Expected result:** Complete document lifecycle API.
  - **Relevant files:** `backend/app/api/routes/documents.py`
  - **Dependencies:** 6.4
  - **Acceptance criteria:** Deleting a document removes both metadata record and all vector chunks from ChromaDB.
  - **Testing requirements:** Integration tests for upload, list, get, duplicate, invalid type, and delete.

---

## PHASE 7 – Task 4 Retrieval and Embeddings

- [x] **7.1 Embedding Provider Implementation**
  - **Description:** Implement Gemini embedding provider (via `google-genai`) implementing `EmbeddingProvider` interface with batch support and error handling.
  - **Expected result:** Swappable embedding generation with no hardcoded keys.
  - **Relevant files:** `backend/app/providers/embedding_provider.py`, `backend/app/modules/rag_assistant/embeddings.py`
  - **Dependencies:** Phase 2
  - **Acceptance criteria:** Handles missing API key and provider errors explicitly.
  - **Testing requirements:** Mocked unit tests for batch embedding generation and failure handling.

- [x] **7.2 ChromaDB Persistent Vector Store**
  - **Description:** Implement ChromaDB wrapper managing persistent collection creation, upsert, similarity search, delete-by-`document_id`, count, and health check.
  - **Expected result:** Reliable vector storage isolated from route handlers and prompt logic.
  - **Relevant files:** `backend/app/modules/rag_assistant/vector_store.py`
  - **Dependencies:** 7.1
  - **Acceptance criteria:** Supports isolated temp persistence directory during tests; deletes vectors cleanly by `document_id`.
  - **Testing requirements:** Integration test using temp ChromaDB directory verifying upsert, query, and delete.

- [x] **7.3 Similarity Retrieval Engine**
  - **Description:** Accept natural-language query, embed it, retrieve configurable `top_k` chunks with distance/relevance scores and genuine source metadata.
  - **Expected result:** Transparent, auditable retrieval output with zero fabricated sources.
  - **Relevant files:** `backend/app/modules/rag_assistant/retrieval.py`
  - **Dependencies:** 7.2
  - **Acceptance criteria:** Returns empty list cleanly when collection is empty or no matches qualify.
  - **Testing requirements:** Unit/integration tests for relevance ranking and `top_k` limit.

- [x] **7.4 RAG Health Endpoint**
  - **Description:** Implement `GET /api/v1/rag/health` reporting ChromaDB collection readiness, indexed chunk count, and embedding/LLM provider status.
  - **Expected result:** Actionable diagnostics for System Status page and ops checks.
  - **Relevant files:** `backend/app/api/routes/rag.py`
  - **Dependencies:** 7.2
  - **Acceptance criteria:** Returns real vector store counts and provider status.
  - **Testing requirements:** Integration test against `/api/v1/rag/health`.

---

## PHASE 8 – Task 4 LLM Integration

- [x] **8.1 Grounded Prompt Builder and Answer Generator**
  - **Description:** Construct strict RAG system prompt instructing the LLM to answer *only* from retrieved context and explicitly refuse when information is absent.
  - **Expected result:** Grounded answers paired with genuine sources and retrieved chunks.
  - **Relevant files:** `backend/app/modules/rag_assistant/generation.py`
  - **Dependencies:** 7.3
  - **Acceptance criteria:** Unsupported questions explicitly state information is unavailable in the available documents.
  - **Testing requirements:** Mocked unit tests for grounded answer, empty retrieval refusal, and LLM error handling.

- [x] **8.2 RAG Assistant Service Layer**
  - **Description:** Combine retrieval, grounding check, LLM generation, structured response assembly, and query count tracking.
  - **Expected result:** Clean, testable service independent of FastAPI.
  - **Relevant files:** `backend/app/modules/rag_assistant/service.py`
  - **Dependencies:** 8.1
  - **Acceptance criteria:** Response contains `question`, `answer`, `sources`, `retrieved_chunks`, and `is_grounded`/`has_context` metadata.
  - **Testing requirements:** Unit tests covering supported and unsupported queries.

- [x] **8.3 RAG Query REST Endpoint**
  - **Description:** Implement `POST /api/v1/rag/query` with request validation (`question`, optional `top_k`) and consistent error responses.
  - **Expected result:** Fully documented RAG query API.
  - **Relevant files:** `backend/app/api/routes/rag.py`
  - **Dependencies:** 8.2
  - **Acceptance criteria:** Empty questions rejected (`422`); provider outages return clear `503` JSON error.
  - **Testing requirements:** Integration tests via HTTPX `TestClient`.

- [x] **8.4 Sample Maintenance Documents**
  - **Description:** Author concise, realistic sample industrial maintenance `.txt` and `.pdf` reference docs in `backend/data/sample_documents/` for testing and demo.
  - **Expected result:** Ready-to-ingest corpus covering motor overheating, conveyor belts, PLC sensors, and safety checks.
  - **Relevant files:** `backend/data/sample_documents/`
  - **Dependencies:** Phase 6, 8.3
  - **Acceptance criteria:** Sample docs contain real verifiable answers and omit out-of-scope questions to test refusal.
  - **Testing requirements:** Verify ingestion and retrieval against sample queries.

---

## PHASE 9 – Task 4 Frontend

- [x] **9.1 RAG & Document Service Modules**
  - **Description:** Implement Axios API methods for document upload (multipart), listing, deletion, RAG querying, and RAG health.
  - **Expected result:** Clean service boundary in `frontend/src/services/ragService.js`.
  - **Relevant files:** `frontend/src/services/ragService.js`
  - **Dependencies:** Phase 6–8
  - **Acceptance criteria:** Handles upload progress/errors, duplicate `409`, and query errors cleanly.
  - **Testing requirements:** Service/UI mocked error handling tests.

- [x] **9.2 Document Library Page**
  - **Description:** Build upload dropzone/button, supported file type note (`PDF`/`TXT`), document table (name, upload date, status badge, chunk count), delete button with confirmation, and empty state.
  - **Expected result:** Self-explanatory document management workflow.
  - **Relevant files:** `frontend/src/pages/DocumentLibrary.jsx`, `frontend/src/components/rag/`
  - **Dependencies:** 9.1
  - **Acceptance criteria:** Delete updates list immediately and reflects vector deletion; duplicate uploads display clear message.
  - **Testing requirements:** Component tests for upload, empty state, and delete.

- [x] **9.3 RAG Assistant Chat Page**
  - **Description:** Build chat-style Q&A interface with question input, loading indicator, grounded answer bubble, expandable retrieved chunks, source references (doc name, page, chunk ID), and explicit unsupported-answer notice.
  - **Expected result:** Trustworthy, transparent AI assistant UI.
  - **Relevant files:** `frontend/src/pages/RAGAssistant.jsx`, `frontend/src/components/rag/`
  - **Dependencies:** 9.1
  - **Acceptance criteria:** Retrieved chunks displayed verbatim so users can audit every answer.
  - **Testing requirements:** Component tests for grounded answer, unsupported notice, and error state.

- [ ] **9.4 Overview Dashboard Task 4 Metrics**
  - **Description:** Wire indexed document count and questions answered metrics on Overview Dashboard to real backend counts.
  - **Expected result:** Complete unified overview backed exclusively by real data.
  - **Relevant files:** `frontend/src/pages/Dashboard.jsx`
  - **Dependencies:** 9.2, 9.3
  - **Acceptance criteria:** Zero fabricated metrics.
  - **Testing requirements:** Dashboard test asserting real counts.

---

## PHASE 10 – Integration and Testing

- [x] **10.1 Full Backend Test Matrix**
  - **Description:** Execute and review all Task 1 and Task 4 unit and integration tests including failure paths.
  - **Expected result:** Green Pytest suite verifying real behavior.
  - **Relevant files:** `backend/tests/`
  - **Dependencies:** Phases 5, 6, 7, 8
  - **Acceptance criteria:** All tests pass with zero skipped critical checks.
  - **Testing requirements:** `pytest -v` exits 0.

- [x] **10.2 Full Frontend Test Suite & Production Build**
  - **Description:** Run all Vitest + React Testing Library tests and verify clean production `vite build`.
  - **Expected result:** Green frontend tests and clean bundle.
  - **Relevant files:** `frontend/src/__tests__/`, `frontend/dist/`
  - **Dependencies:** Phases 4, 9
  - **Acceptance criteria:** Zero build errors or broken imports.
  - **Testing requirements:** `npm test -- --run && npm run build`.

- [ ] **10.3 End-to-End Smoke Verification**
  - **Description:** Verify frontend talking to live backend across both Task 1 and Task 4 flows plus System Status.
  - **Expected result:** Verified working demo ready for screenshots and review.
  - **Relevant files:** N/A
  - **Dependencies:** 10.1, 10.2
  - **Acceptance criteria:** Complaint lifecycle, doc upload, RAG query, unsupported refusal, doc deletion, and health checks all pass.
  - **Testing requirements:** Documented smoke-test checklist.

---

## PHASE 11 – Documentation

- [x] **11.1 Foundation Architecture & Design Documentation**
  - **Description:** Author all 8 documentation files in `docs/` covering architecture, API contracts, database design, AI/RAG design, testing strategy, deployment, trade-offs, and interview prep.
  - **Expected result:** Clear, junior-friendly, interview-ready engineering documentation.
  - **Relevant files:** `docs/*.md`
  - **Dependencies:** Phase 1
  - **Acceptance criteria:** Accurate, honest, no fabricated results or claims.
  - **Testing requirements:** Link and accuracy review against actual codebase.

- [ ] **11.2 Synchronize Docs With Final Implementation**
  - **Description:** Update `docs/API_DOCUMENTATION.md`, `docs/DATABASE_DESIGN.md`, `docs/AI_DESIGN.md`, and `README.md` with any implementation refinements and real screenshots.
  - **Expected result:** Zero drift between code and docs.
  - **Relevant files:** `README.md`, `docs/*.md`
  - **Dependencies:** Phase 10
  - **Acceptance criteria:** Every endpoint, env var, and schema matches live code.
  - **Testing requirements:** Manual cross-check with OpenAPI `/openapi.json`.

- [ ] **11.3 Finalize Interview Preparation Guide**
  - **Description:** Add concrete code walkthrough references, failure scenarios, and production evolution notes to `docs/INTERVIEW_PREPARATION.md`.
  - **Expected result:** Candidate can clearly explain every design decision and module.
  - **Relevant files:** `docs/INTERVIEW_PREPARATION.md`
  - **Dependencies:** 11.2
  - **Acceptance criteria:** Covers Task 1, Task 4, trade-offs, security, and scaling.
  - **Testing requirements:** Review against final source tree.

---

## PHASE 12 – Deployment Preparation

- [x] **12.1 Vercel Configuration for Frontend**
  - **Description:** Prepare SPA rewrite config (`vercel.json`) and verify build reads `VITE_API_BASE_URL`.
  - **Expected result:** One-click compatible Vercel deployment for `frontend/`.
  - **Relevant files:** `frontend/vercel.json`, `docs/DEPLOYMENT.md`
  - **Dependencies:** Phase 10
  - **Acceptance criteria:** Deep-linked routes (e.g. `/maintenance`, `/rag`) resolve without 404 on reload.
  - **Testing requirements:** Preview/local production build check.

- [ ] **12.2 Render Configuration for Backend**
  - **Description:** Document/add Render start command, health check path, CORS origins, and persistent disk notes for SQLite and ChromaDB.
  - **Expected result:** Deployment-ready FastAPI backend configuration.
  - **Relevant files:** `backend/README.md`, `docs/DEPLOYMENT.md`
  - **Dependencies:** Phase 10
  - **Acceptance criteria:** `uvicorn app.main:app --host 0.0.0.0 --port $PORT` tested cleanly.
  - **Testing requirements:** Run production start command locally and verify `/api/v1/health`.

- [ ] **12.3 Production Smoke Test Checklist**
  - **Description:** Document and verify CORS, HTTPS, secret injection, persistence caveats, and post-deploy checks.
  - **Expected result:** Clear operational checklist.
  - **Relevant files:** `docs/DEPLOYMENT.md`
  - **Dependencies:** 12.1, 12.2
  - **Acceptance criteria:** No false claims of deployment completion before live test.
  - **Testing requirements:** Verify checklist items against environment config.

---

## PHASE 13 – GitHub Submission and Final Review

- [ ] **13.1 Git Hygiene and Secret Audit**
  - **Description:** Confirm `.env`, `.venv`, `node_modules`, SQLite DBs, and ChromaDB data are ignored and absent from git history.
  - **Expected result:** Clean, safe public/private repository.
  - **Relevant files:** `.gitignore`, `git status`
  - **Dependencies:** Phase 12
  - **Acceptance criteria:** Zero secrets or binary runtime artifacts committed.
  - **Testing requirements:** Inspect `git status` and tracked file list.

- [ ] **13.2 CI Workflow Verification**
  - **Description:** Confirm `.github/workflows/tests.yml` passes both backend and frontend jobs on push.
  - **Expected result:** Green GitHub Actions badges/checks.
  - **Relevant files:** `.github/workflows/tests.yml`
  - **Dependencies:** 13.1
  - **Acceptance criteria:** Both backend and frontend CI jobs succeed.
  - **Testing requirements:** GitHub Actions run status.

- [ ] **13.3 Final Assessment Compliance Audit**
  - **Description:** Verify exactly Task 1 and Task 4 are complete, docs are current, README instructions reproduce from scratch, and repository link is ready.
  - **Expected result:** Submission-ready OpsFlo AI project.
  - **Relevant files:** `README.md`, `TASKS.md`
  - **Dependencies:** 13.2
  - **Acceptance criteria:** Every item in Final Acceptance Criteria satisfied.
  - **Testing requirements:** Clean clone checklist review.
