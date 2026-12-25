# OpsFlo AI — Industrial Intelligence Suite

An industrial maintenance intelligence platform built as an independently deployable monorepo implementing **exactly two assessment modules**:

- **Task 1 — Intelligent Maintenance Agent**: Classifies free-text industrial maintenance complaints into `Electrical`, `Mechanical`, `Sensor`, or `Unknown`, assigns priority (`Low`, `Medium`, `High`) deterministically, validates structured JSON with Pydantic, reports transparent AI vs fallback provenance, and persists records in SQLite.
- **Task 4 — RAG Maintenance Assistant**: Ingests selectable-text `PDF` and UTF-8 `TXT` maintenance manuals, chunks with page-level metadata, generates Gemini embeddings (`gemini-embedding-001`), stores vectors in persistent ChromaDB (`cosine`), filters relevance with a calibrated similarity threshold (`0.55`), and generates grounded Gemini answers (`gemini-2.5-flash`) with allow-list verified source citations and safe refusals.

> **Decision-Support & Safety Notice:** OpsFlo AI is a maintenance decision-support prototype. It does not autonomously control machinery, certify equipment safety, or replace qualified personnel and approved site procedures.

---

## Table of Contents

- [Assessment Scope](#assessment-scope)
- [Key Capabilities](#key-capabilities)
- [Architecture Overview](#architecture-overview)
- [Technology Stack](#technology-stack)
- [Application Routes](#application-routes)
- [Project Structure](#project-structure)
- [Quick Start (Local Setup)](#quick-start-local-setup)
- [Environment Configuration](#environment-configuration)
- [API Overview & Sample Requests](#api-overview--sample-requests)
- [Testing & Verification Summary](#testing--verification-summary)
- [Security & Secret Hygiene](#security--secret-hygiene)
- [Deployment](#deployment)
- [Known Limitations](#known-limitations)
- [Documentation Index](#documentation-index)

---

## Assessment Scope

| Assessment Group | Selected Task | Backend Module | Persistence | Status |
| --- | --- | --- | --- | --- |
| Group 1 (Task 1, 2, or 3) | **Task 1 — Intelligent Maintenance Agent** | `backend/app/modules/maintenance_agent/` | SQLite (`opsflo.db`) | Complete & Live-Verified |
| Group 2 (Task 4 or 5) | **Task 4 — RAG Maintenance Assistant** | `backend/app/modules/rag_assistant/` | ChromaDB + SQLite metadata | Complete & Live-Verified |

Tasks 2, 3, and 5 are intentionally excluded to match the official assessment requirements.

---

## Key Capabilities

### Module 1 — Intelligent Maintenance Agent (Task 1)
- Free-text complaint submission with strict Pydantic validation (length, whitespace, enum safety).
- Clean separation between LLM orchestration (`classifier.py`), deterministic priority assignment (`priority_engine.py`), and rule-based fallback (`fallback_classifier.py`).
- Every record reports `classification_method` (`llm` or `deterministic_fallback`), `fallback_reason`, and standardized `provider_status` (`configured`, `not_configured`, `unavailable`, `rate_limited`, `error`).
- Persists UUID-keyed records with timestamps in SQLite; supports search, category/priority filtering, and real aggregated statistics.

### Module 2 — RAG Maintenance Assistant (Task 4)
- Multipart `PDF`/`TXT` upload with extension/content checks, configurable size limit (`10 MB`), SHA-256 duplicate protection (`409 Conflict`), and explicit rejection of image-only scanned PDFs (no silent OCR).
- Overlapping text chunking preserving exact PDF page numbers and stable chunk IDs.
- Persistent ChromaDB vector storage (`cosine` distance) with `gemini-embedding-001` embeddings and calibrated `RAG_MIN_SIMILARITY=0.55` relevance filtering.
- Grounded Gemini (`gemini-2.5-flash`) answer generation with untrusted-document prompt-injection delimiters, allow-list citation validation, and explicit `insufficient_evidence` / `no_relevant_results` refusals.
- Safe multi-step document deletion removing both ChromaDB vectors and SQLite metadata.

### Platform & UX
- Full-bleed photographic public landing page (`/`) plus a fixed-sidebar enterprise workspace shell.
- Separated health probes: `/api/v1/health/live` (zero I/O), `/api/v1/health/ready` (SQLite `200`/`503`), and `/api/v1/health` (honest dependency status).
- Responsive across desktop (`1440px`), laptop (`1280px`), tablet (`768px`), and mobile (`390px`) with keyboard focus states and accessible ARIA labels.

---

## Architecture Overview

```text
┌──────────────────────────────┐        REST / JSON         ┌──────────────────────────────────┐
│   Frontend (React + Vite)    │ ─────────────────────────▶ │     Backend (FastAPI / Python)   │
│   Vercel-compatible SPA      │ ◀───────────────────────── │     Render-compatible API        │
└──────────────────────────────┘                            └─────────────────┬────────────────┘
                                                                              │
                                             ┌────────────────────────────────┴───────────────────┐
                                             ▼                                                    ▼
                           ┌──────────────────────────────────┐                 ┌──────────────────────────────────┐
                           │ Module 1: Maintenance Agent      │                 │ Module 2: RAG Assistant          │
                           │ (Task 1)                         │                 │ (Task 4)                         │
                           │ Classifier + Priority + Fallback │                 │ Ingestion + Retrieval + Grounded │
                           └─────────────────┬────────────────┘                 └───────┬──────────────────┬───────┘
                                             ▼                                          ▼                  ▼
                                     ┌───────────────┐                          ┌───────────────┐  ┌───────────────┐
                                     │    SQLite     │                          │   ChromaDB    │  │  Google GenAI │
                                     │  (Records &   │                          │  (Cosine      │  │  LLM & Embed  │
                                     │   Metadata)   │                          │   Vectors)    │  │  Providers    │
                                     └───────────────┘                          └───────────────┘  └───────────────┘
```

---

## Technology Stack

| Layer | Technologies |
| --- | --- |
| Frontend | React 18, Vite 6, JavaScript, Tailwind CSS v4, React Router, Axios, Recharts, Lucide Icons |
| Backend | Python (3.12 CI / 3.14 local verified), FastAPI, Pydantic v2, Pydantic Settings, Uvicorn |
| Storage | SQLite (Task 1 complaints & document metadata), ChromaDB 1.5.9 (Task 4 persistent vectors) |
| AI / LLM | `google-genai` SDK (`gemini-2.5-flash` + `gemini-embedding-001`) behind replaceable provider abstractions |
| Testing | Pytest + HTTPX (backend), Vitest + React Testing Library (frontend) |
| CI & Hosting | GitHub Actions (`.github/workflows/tests.yml`), Vercel (`frontend/vercel.json`), Render (`backend/`) |

---

## Application Routes

| Route | Page | Purpose |
| --- | --- | --- |
| `/` | Public Landing Page | Product overview, capabilities, workflow timeline, safety statement |
| `/dashboard` | Overview Dashboard | Real SQLite KPIs, category donut, priority bar chart, LLM vs fallback mix, Task 4 summary |
| `/maintenance` | Maintenance Agent | Free-text complaint submission, validated triage result, recent analyses |
| `/history` | Complaint History | Search, category/priority/status filters, `Ctrl+K` quick search, docked details inspector |
| `/documents` | Document Library | PDF/TXT upload dropzone, status tabs, duplicate protection, safe vector+metadata deletion |
| `/rag` | RAG Assistant | Grounded Q&A chat, clickable inline citations, docked `Sources & Evidence` panel |
| `/status` | System Status | Separated liveness, readiness, critical dependencies, and optional AI/vector health |

---

## Project Structure

```text
opsflo-ai/
├── frontend/                   # Independent React + Vite web application
│   ├── src/
│   │   ├── assets/             # Bundled hero industrial photograph
│   │   ├── components/         # common/, dashboard/, landing/, layout/, maintenance/, rag/
│   │   ├── context/            # Toast notification context
│   │   ├── pages/              # LandingPage, Dashboard, MaintenanceAgent, ComplaintHistory,
│   │   │                       # DocumentLibrary, RAGAssistant, SystemStatus, NotFound
│   │   ├── services/           # Centralized Axios client & API modules
│   │   ├── styles/             # index.css (workspace tokens) & landing.css (scoped landing styles)
│   │   └── __tests__/          # Vitest + React Testing Library suite
│   ├── .env.example
│   ├── vercel.json
│   └── package.json
├── backend/                    # Independent FastAPI service
│   ├── app/
│   │   ├── api/                # routes/ (health, maintenance, documents, rag) + dependencies.py
│   │   ├── core/               # config.py, logging.py, exceptions.py
│   │   ├── database/           # sqlite.py, models.py, repositories/
│   │   ├── modules/
│   │   │   ├── maintenance_agent/  # Task 1 implementation
│   │   │   └── rag_assistant/      # Task 4 implementation
│   │   ├── providers/          # llm_provider.py, embedding_provider.py
│   │   └── main.py
│   ├── data/
│   │   ├── sample_documents/   # conveyor_motor_guide.txt, sensor_inspection_notes.pdf
│   │   └── sample_inputs/      # sample_complaints.json
│   ├── storage/                # sqlite/, chroma/ (gitignored runtime data)
│   ├── tests/                  # unit/ & integration/
│   ├── .env.example
│   └── requirements.txt
├── docs/                       # Architecture, API, DB, AI, testing, deployment & phase reports
├── .github/workflows/tests.yml # CI pipeline (Python 3.12 + Node 22)
├── TASKS.md
└── README.md
```

---

## Quick Start (Local Setup)

### Prerequisites
- Python **3.12+** (3.12 recommended for CI/production parity)
- Node.js **20+** and `npm`
- Optional for live AI features: a **Google Gemini API key** (Task 1 still operates offline using its deterministic fallback classifier when no key is set)

### 1. Clone the Repository
```bash
git clone https://github.com/saishashank112/OpsFlo-AI-Industrial-Intelligence-Suite.git
cd OpsFlo-AI-Industrial-Intelligence-Suite
```

### 2. Start the Backend
```bash
cd backend
python -m venv .venv

# Windows (PowerShell)
.venv\Scripts\Activate.ps1
# macOS / Linux
# source .venv/bin/activate

pip install -r requirements.txt
copy .env.example .env    # macOS/Linux: cp .env.example .env
# Optional: set GEMINI_API_KEY in backend/.env for live Gemini LLM & embeddings
uvicorn app.main:app --reload --port 8000
```
- API root: `http://localhost:8000`
- Health check: `http://localhost:8000/api/v1/health`
- Interactive OpenAPI docs: `http://localhost:8000/docs`

### 3. Start the Frontend (separate terminal)
```bash
cd frontend
npm install
copy .env.example .env    # macOS/Linux: cp .env.example .env
npm run dev
```
- Web app: `http://localhost:5173`

> Reviewers do **not** need local database files — SQLite tables and the ChromaDB collection initialize automatically on startup. Sample documents are included in `backend/data/sample_documents/`.

---

## Environment Configuration

Copy the provided templates (`backend/.env.example` and `frontend/.env.example`) to local `.env` files. Never commit `.env` files.

### Backend (`backend/.env`)
| Variable | Default | Purpose |
| --- | --- | --- |
| `GEMINI_API_KEY` | _(blank)_ | Server-side Gemini API key (keep secret) |
| `LLM_MODEL` | `gemini-2.5-flash` | Model for Task 1 classification & Task 4 grounded Q&A |
| `EMBEDDING_MODEL` | `gemini-embedding-001` | Embedding model for ingestion & semantic retrieval |
| `DATABASE_URL` | `sqlite:///./storage/sqlite/opsflo.db` | Task 1 & document metadata SQLite DB |
| `CHROMA_PERSIST_DIRECTORY` | `./storage/chroma` | Persistent ChromaDB directory |
| `RAG_TOP_K` | `5` | Default retrieved chunks (`1–10`) |
| `RAG_MIN_SIMILARITY` | `0.55` | Cosine similarity filter threshold (`1 - distance`) |
| `CORS_ORIGINS` | `http://localhost:5173` | Allowed frontend origin(s), comma-separated |

### Frontend (`frontend/.env`)
| Variable | Default | Purpose |
| --- | --- | --- |
| `VITE_API_BASE_URL` | `http://localhost:8000/api/v1` | FastAPI backend base URL (never put secrets in `VITE_` vars) |

---

## API Overview & Sample Requests

| Method | Endpoint | Module | Description |
| --- | --- | --- | --- |
| `GET` | `/api/v1/health/live` | Core | Zero-I/O process liveness probe |
| `GET` | `/api/v1/health/ready` | Core | Readiness probe checking SQLite (`200` / `503`) |
| `GET` | `/api/v1/health` | Core | Full component & provider health status |
| `POST` | `/api/v1/maintenance/complaints` | Task 1 | Classify and store a free-text complaint |
| `GET` | `/api/v1/maintenance/complaints` | Task 1 | List/filter complaints (`search`, `category`, `priority`) |
| `GET` | `/api/v1/maintenance/complaints/{id}` | Task 1 | Retrieve a single complaint record |
| `GET` | `/api/v1/maintenance/statistics` | Task 1 | Aggregated counts by category, priority, status, method |
| `POST` | `/api/v1/documents/upload` | Task 4 | Upload, validate, chunk, embed, and index PDF/TXT |
| `GET` | `/api/v1/documents` | Task 4 | List/filter uploaded documents |
| `GET` | `/api/v1/documents/{id}` | Task 4 | Get document metadata and indexing status |
| `DELETE` | `/api/v1/documents/{id}` | Task 4 | Delete document metadata and associated ChromaDB vectors |
| `GET` | `/api/v1/rag/health` | Task 4 | ChromaDB, vector count, and embedding readiness |
| `POST` | `/api/v1/rag/retrieve` | Task 4 | Semantic vector search returning ranked excerpts |
| `POST` | `/api/v1/rag/ask` | Task 4 | Grounded Q&A with allow-list verified citations |

### Sample Task 1 Request & Response
```json
// POST /api/v1/maintenance/complaints
{
  "complaint": "The conveyor belt has suddenly stopped and the drive motor is making a loud grinding noise."
}

// 201 Created
{
  "id": "uuid",
  "complaint": "The conveyor belt has suddenly stopped and the drive motor is making a loud grinding noise.",
  "category": "Mechanical",
  "priority": "High",
  "reasoning": "The complaint reports a sudden stoppage and a loud grinding noise from the drive motor.",
  "classification_method": "llm",
  "fallback_reason": null,
  "provider_status": "configured",
  "status": "Open"
}
```

See [docs/API_DOCUMENTATION.md](docs/API_DOCUMENTATION.md) for complete contracts and error envelopes.

---

## Testing & Verification Summary

### Commands
```bash
# Backend
cd backend
pytest -v

# Frontend
cd frontend
npm test -- --run
npm run build
```

### Latest Verified Results (Phase 11)
| Check | Result |
| --- | --- |
| Backend Pytest (`unit` + `integration` + persistent ChromaDB round-trip) | **77 passed, 1 warning** *(upstream ChromaDB Python 3.16 deprecation)* |
| Frontend Vitest (`LandingPage`, `App`, `DocumentLibrary`, `RAGAssistant`) | **23 passed (23)** across 4 test files |
| Production Build (`vite build`) | **Passed** (zero warnings) |
| Live Gemini E2E (`gemini-2.5-flash` + `gemini-embedding-001`) | **Passed** — Task 1 LLM, PDF/TXT ingestion, duplicate `409`, `0.55` threshold calibration, prompt-injection refusal, deletion consistency |
| Browser E2E (Chrome DevTools across all 7 routes) | **Passed** — zero console errors, fixed sidebar verified, responsive at `1440px`, `768px`, and `390px` |

---

## Security & Secret Hygiene
- `.gitignore` excludes `.env`, `*.env` (except `.env.example`), `.venv/`, `node_modules/`, `dist/`, SQLite databases, ChromaDB runtime vectors, and uploaded runtime files.
- Secret scan across `132` source/config/doc files returned **0 hardcoded API key hits**.
- XSS/unsafe-execution scan across `frontend/src` returned **0 hits** (`dangerouslySetInnerHTML`, `innerHTML`, `eval(`).
- Untrusted uploaded documents are wrapped in explicit delimiters and citations are allow-list validated against retrieved chunk IDs.

---

## Deployment
- **Frontend (Vercel)**: Root Directory `frontend`, Build Command `npm run build`, Output Directory `dist`, SPA rewrites configured via `frontend/vercel.json`, set `VITE_API_BASE_URL`.
- **Backend (Render)**: Root Directory `backend`, Python `3.12`, Start Command `uvicorn app.main:app --host 0.0.0.0 --port $PORT`, Health Check `/api/v1/health/ready`, configure `GEMINI_API_KEY`, `CORS_ORIGINS`, and `RAG_MIN_SIMILARITY=0.55`.
- **Persistence**: Attach a persistent volume for `storage/` (or migrate to managed PostgreSQL + hosted vector DB) in production.

See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for full details.

---

## Known Limitations
- No authentication/RBAC (scoped as an engineering decision-support prototype).
- Scanned image-only PDFs are explicitly rejected (OCR is not included in this phase).
- Complaint records are currently immutable after intake (no status-update `PATCH` endpoint).
- Transient Gemini `HTTP 503` responses are surfaced honestly as errors; bounded automatic retry/backoff is left as a future enhancement.

---

## Documentation Index
- [TASKS.md](TASKS.md) — Phase tracker
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — System & module architecture
- [docs/API_DOCUMENTATION.md](docs/API_DOCUMENTATION.md) — REST API contracts
- [docs/DATABASE_DESIGN.md](docs/DATABASE_DESIGN.md) — SQLite & ChromaDB schemas
- [docs/AI_DESIGN.md](docs/AI_DESIGN.md) — Prompting, validation, grounding & RAG design
- [docs/TESTING_STRATEGY.md](docs/TESTING_STRATEGY.md) — Automated & manual testing strategy
- [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) — Deployment guide
- [docs/ASSUMPTIONS_AND_TRADEOFFS.md](docs/ASSUMPTIONS_AND_TRADEOFFS.md) — Design trade-offs
- [docs/INTERVIEW_PREPARATION.md](docs/INTERVIEW_PREPARATION.md) — Technical walkthrough & Q&A prep
- [docs/PHASE_10_LIVE_VALIDATION_REPORT.md](docs/PHASE_10_LIVE_VALIDATION_REPORT.md) — Live Gemini E2E report
- [docs/PHASE_11_FINAL_READINESS_REPORT.md](docs/PHASE_11_FINAL_READINESS_REPORT.md) — Final quality gate & readiness report
