# Interview Preparation Guide — OpsFlo AI

A practical guide for explaining every major part of OpsFlo AI clearly during a technical interview.

---

## 1. 60-Second Elevator Pitch

> "OpsFlo AI is a full-stack industrial intelligence suite built as a decoupled React + FastAPI monorepo containing two independent AI modules:
> 1. An **Intelligent Maintenance Agent** (Task 1) that classifies free-text equipment complaints into strict categories and priorities using structured LLM output with Pydantic validation, safe fallback logic, and SQLite persistence.
> 2. A **RAG Maintenance Assistant** (Task 4) that ingests PDF/TXT manuals, chunks them with overlap and page metadata, stores embeddings in ChromaDB, retrieves relevant excerpts, and generates grounded answers with transparent source citations — refusing to answer when context isn't present."

---

## 2. Architecture Questions to Expect

### Why separate `frontend/` and `backend/`?
Independent deployment (Vercel for static SPA, Render for Python API), independent dependency lifecycles, clear REST contract boundary, and zero secret exposure to browser bundles.

### Why keep Task 1 and Task 4 in separate module directories?
Each assessment module has different failure modes, storage needs (SQL vs vector DB), and prompt logic. Keeping them separate avoids coupling, simplifies testing, and proves clean modular architecture.

### Why not put business logic in FastAPI route handlers?
Route handlers should only translate HTTP <-> Python objects. Keeping classification, chunking, retrieval, and orchestration in `modules/` lets us unit-test core logic without booting HTTP servers and makes refactoring painless.

### Why build a provider abstraction (`LLMProvider` / `EmbeddingProvider`)?
Vendor models change rapidly. By depending on an interface instead of directly importing Gemini SDK calls everywhere, switching providers or mocking models in Pytest takes minimal code.

---

## 3. Task 1 Deep Dive Questions

- **How do you prevent the LLM from hallucinating an invalid category or priority?**
  Strict Pydantic enums validate every parsed response. Any malformed JSON or out-of-enum value is rejected, logged, and handled safely by the deterministic fallback classifier.
- **How do you handle LLM downtime or missing API keys?**
  Graceful fallback with explicit `classification_source = "fallback"` metadata so users always know whether an LLM or heuristic rule produced the classification.
- **Why SQLite?**
  Zero-ops relational integrity (`CHECK` constraints, parameterized SQL, ACID transactions) for single-instance assessment workloads, with a clean repository layer ready for PostgreSQL.

---

## 4. Task 4 Deep Dive Questions

- **Why chunk with overlap?**
  Sentences or procedures often span chunk boundaries. Overlap preserves context across splits so retrieval does not cut key troubleshooting steps in half.
- **How do you reduce hallucinations in RAG?**
  Three defenses: (1) low-temperature grounded prompting restricted to retrieved excerpts, (2) explicit refusal path when retrieval returns no relevant context, and (3) returning verbatim `retrieved_chunks` + source metadata so engineers verify claims directly.
- **What happens when a document is deleted?**
  Both the SQLite metadata row and all associated ChromaDB vectors matching `document_id` are deleted so stale chunks never reappear in future answers.
- **Why prevent duplicate uploads?**
  Hashing file content with SHA-256 avoids polluting similarity retrieval with identical duplicate chunks that crowd out diverse relevant results.

---

## 5. Production Readiness Questions

**What would you add before selling this to a real factory?**
1. Authentication (SSO/JWT), RBAC, and multi-tenant data isolation.
2. Managed PostgreSQL + hosted vector DB (instead of ephemeral local files).
3. Background ingestion queue for large manuals and OCR for scanned PDFs.
4. Automated RAG evaluation metrics (faithfulness, context precision, recall).
5. Observability (request tracing, LLM latency/cost logging, alerting) and rate limiting.
