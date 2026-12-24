# Testing Strategy — OpsFlo AI

Tests verify **actual behavior** across happy paths, boundary inputs, and failure scenarios — never just whether functions exist.

## 1. Test Layers

| Layer | Tools | Location | Network / Paid APIs |
| --- | --- | --- | --- |
| Backend Unit | Pytest | `backend/tests/unit/` | Mocked providers |
| Backend Integration | Pytest + HTTPX `TestClient` | `backend/tests/integration/` | Isolated temp SQLite & ChromaDB |
| Frontend Component / Route | Vitest + React Testing Library | `frontend/src/__tests__/` | Mocked Axios responses |
| Production Build | Vite Build | `frontend/dist/` | None |
| CI | GitHub Actions | `.github/workflows/tests.yml` | Runs automatically on push/PR |

## 2. Foundation Test Coverage (Current — Verified)
- `GET /` metadata endpoint returns HTTP `200`.
- `GET /api/v1/health/live` returns HTTP `200` without accessing SQLite or external services.
- `GET /api/v1/health/ready` returns HTTP `200` with working SQLite and HTTP `503` when SQLite fails.
- `GET /api/v1/health` returns HTTP `200` (`"healthy"`) with live SQLite status and honest provider/ChromaDB states even when `GEMINI_API_KEY` is missing.
- Unsupported provider names report standardized `"error"` status without exposing secrets.
- Unknown route returns structured JSON `404` error envelope.
- CORS allows configured frontend origin.
- Frontend renders navigation shell, all 5 routes, and handles both online and offline System Status responses.

## 3. Task 1 Test Coverage (Implemented & Verified — 32 Backend Tests + 11 Frontend Tests)
- Normal, Electrical, Mechanical, Sensor, and Unknown/vague complaint classification
- Word-boundary keyword matching (prevents false hits like `"wire"` in `"wireless"` or `"trip"` in `"triple"`)
- High, Medium, and Low deterministic priority assignment (independent of LLM SDK)
- Valid LLM JSON accepted and tagged `classification_method = "llm"`
- Missing required LLM JSON fields, invalid priority, invalid category, and malformed JSON fall back safely (`schema_validation_failed` / `invalid_json`)
- Missing API key (`not_configured`), timeout (`timeout`/`unavailable`), rate limit (`rate_limited`), and generic provider outage (`provider_error`/`error`) fall back transparently
- Empty, whitespace-only, whitespace-padded short (`"  ab  "` -> `422`, not `500`), and oversized (`> 2000` chars) complaints rejected with `422`
- Unicode, special characters, and XSS payloads stored safely without server error
- SQL injection payloads neutralized by parameterized queries; SQLite `CHECK` constraints reject bogus categories/priorities
- Ambiguous/contradictory complaints always yield a single valid category and priority
- Empty database statistics return accurate zeros across all categories, priorities, statuses, and methods
- Live E2E smoke test verifies all 5 curated sample complaints (`backend/data/sample_inputs/sample_complaints.json`) against Uvicorn + SQLite
- Frontend verifies navigation, collapsible sidebar, Dashboard stats/empty state, Maintenance Agent validation/LLM/fallback/invalid-response handling, Complaint History filtering/modal/empty/error states, and split System Status (`200`, `503`, offline)

## 4. Task 4 Test Coverage (Phases 6–8 Implemented & Verified — 36 Backend Tests + 9 Frontend Tests)
- **Phase 6 Ingestion Unit & Integration (15 tests):** filename sanitization/path-traversal, SHA-256 duplicate detection, PDF/TXT validation (`415`/`400`/`413`), encoding/corrupted/scanned-PDF (`OCR_NOT_SUPPORTED`), sentence-aware overlapping chunker preserving page metadata, embedding validation, partial-delete recovery, vector store failures, and **real persistent ChromaDB round-trip**.
- **Phase 7 Retrieval Unit & Integration (9 tests):** empty/short/oversized query rejection, `top_k` bounds (`1..10`), query embedding validation, `1 - cosine_distance` similarity math + threshold ranking, TXT `-1` sentinel -> `None`, deleted document filtering, malformed metadata rejection, real-ChromaDB semantic ranking, and `503`/`429`/`504` provider errors.
- **Phase 8 Grounded Answer Unit (11 tests in `test_rag_answer.py`):** citation deduplication & fabricated-ID rejection, prompt-injection detection + XML untrusted-data wrapping, valid grounded answer with trusted metadata, single controlled retry recovery on bad citation, withholding unverified answer after failed retry, `no_relevant_results` (LLM skipped), `insufficient_evidence` refusal, invalid JSON (`502`), missing required fields (`502`), and provider errors (`503`/`429`/`504`).
- **Phase 8 Integration (1 E2E test in `test_rag_answer_api.py`):** real persistent ChromaDB full lifecycle (empty `no_documents` -> upload PDF -> grounded answer with exact filename & page 1 -> unsupported question refusal -> delete doc -> zero stale citations -> `/retrieve` intact).
- **Frontend (9 tests across `DocumentLibrary.test.jsx` & `RAGAssistant.test.jsx`):** Document Library upload/filter/detail/delete/empty/offline + RAG Assistant question validation, grounded answer + citation cards + clear conversation, insufficient-evidence warning, no-docs link, and provider/backend error banners.

## 5. Running Tests Locally

```bash
# Backend
cd backend
pytest -v

# Frontend
cd frontend
npm test -- --run
npm run build
```
