# OpsFlo AI – Industrial Intelligence Suite

An AI-powered industrial intelligence platform built as an independently deployable monorepo containing **two distinct assessment modules**:

- **Module 1 (Task 1) — Intelligent Maintenance Agent**: Classifies free-text industrial maintenance complaints into `Electrical`, `Mechanical`, `Sensor`, or `Unknown`, assigns priority (`Low`, `Medium`, `High`), validates structured JSON responses, and persists records in SQLite.
- **Module 2 (Task 4) — RAG Maintenance Assistant**: Ingests maintenance documents (`PDF` and `TXT`), chunks and embeds content, stores vectors in ChromaDB, retrieves relevant passages, and generates grounded answers with explicit source citations.

> **Decision-Support Notice:** OpsFlo AI is designed strictly as an engineering decision-support tool. It does not autonomously control industrial machinery or replace certified safety procedures.

---

## Table of Contents

- [Problem Statement](#problem-statement)
- [Assessment Task Mapping](#assessment-task-mapping)
- [Features](#features)
- [Architecture Overview](#architecture-overview)
- [Technology Stack](#technology-stack)
- [Screenshots](#screenshots)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Environment Setup](#environment-setup)
- [API Overview](#api-overview)
- [Testing](#testing)
- [Deployment](#deployment)
- [Documentation](#documentation)

---

## Problem Statement

Industrial maintenance teams routinely face two operational bottlenecks:
1. **Unstructured failure reports** arrive as free-text messages without standardized fault categories or urgency triage, slowing response times.
2. **Troubleshooting knowledge** is buried across lengthy PDF manuals and text guides, making it hard for technicians to locate verified procedures quickly without guessing.

OpsFlo AI addresses both problems through two cleanly separated, auditable AI modules unified behind a single SaaS-style workspace.

---

## Assessment Task Mapping

| Assessment Group | Selected Task | Module Path | Storage | Status |
| --- | --- | --- | --- | --- |
| Group 1 (Tasks 1, 2, or 3) | **Task 1 — Intelligent Maintenance Agent** | `backend/app/modules/maintenance_agent/` | SQLite | Complete & Verified (Phases 3–5) |
| Group 2 (Tasks 4 or 5) | **Task 4 — RAG Maintenance Assistant** | `backend/app/modules/rag_assistant/` | ChromaDB + SQLite metadata | Complete & Live-Verified (Phases 6–11) |

Exactly **Task 1** and **Task 4** are implemented. Tasks 2, 3, and 5 are intentionally excluded.

---

## Features

### Current Foundation (Phase 1 & 2 Baseline)
- Separate React/Vite frontend and FastAPI backend with independent configs, dependencies, and deployment readiness.
- Centralized environment-driven settings (`pydantic-settings`), CORS controls, structured Python logging, and consistent JSON error envelopes.
- Real backend health endpoint (`GET /api/v1/health`) reporting SQLite connectivity, ChromaDB package/directory readiness, and LLM/embedding provider configuration state.
- Public product landing page (`/`) with full-bleed industrial photography, interactive Task 1 workflow showcase, 4-step process timeline, alternating workspace previews, and dark-navy safety section.
- Fixed-sidebar enterprise workspace shell across 6 routes: Overview (`/dashboard`), Maintenance Agent (`/maintenance`), Complaint History (`/history`), RAG Assistant (`/rag`), Document Library (`/documents`), and System Status (`/status`).
- Provider abstraction interfaces (`LLMProvider`, `EmbeddingProvider`) designed for Gemini API with zero hardcoded credentials.
- Automated CI workflow (`.github/workflows/tests.yml`), Pytest + HTTPX backend test suite, and Vitest + React Testing Library frontend test suite.

### Planned Module Capabilities
- **Task 1 (Phases 3–5)**: Free-text complaint submission, Pydantic-validated classification (`Electrical` / `Mechanical` / `Sensor` / `Unknown`), priority engine (`Low` / `Medium` / `High`), fallback classification when LLM is unavailable, SQLite persistence with unique IDs and timestamps, searchable history UI, and real statistics.
- **Task 4 (Phases 6–9)**: `PDF`/`TXT` upload with validation and duplicate protection, configurable chunking with overlap and page metadata, embedding generation, ChromaDB vector persistence, top-k retrieval, grounded answer generation with refusal when unsupported, inline source & chunk inspection, and safe document deletion (removing vector records too).

---

## Architecture Overview

```text
┌───────────────────────────┐        HTTP/JSON (REST)        ┌───────────────────────────────┐
│   Frontend (React/Vite)   │ ─────────────────────────────▶ │     Backend (FastAPI/Python)  │
│   Vercel-compatible       │ ◀───────────────────────────── │     Render-compatible         │
└───────────────────────────┘                                └───────────────┬───────────────┘
                                                                             │
                                          ┌──────────────────────────────────┴────────────────────┐
                                          ▼                                                       ▼
                          ┌───────────────────────────────┐                       ┌───────────────────────────────┐
                          │ Module 1: Maintenance Agent   │                       │ Module 2: RAG Assistant       │
                          │ (Task 1)                      │                       │ (Task 4)                      │
                          │ Classifier + Priority Engine  │                       │ Ingestion + Retrieval + Gen   │
                          └───────────────┬───────────────┘                       └───────┬───────────────┬───────┘
                                          ▼                                               ▼               ▼
                                  ┌──────────────┐                                ┌──────────────┐ ┌──────────────┐
                                  │    SQLite    │                                │   ChromaDB   │ │  LLM/Embed   │
                                  │  opsflo.db   │                                │  Vector DB   │ │  Provider    │
                                  └──────────────┘                                └──────────────┘ └──────────────┘
```

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for detailed component boundaries and data flows.

---

## Technology Stack

| Layer | Technologies |
| --- | --- |
| Frontend | React, Vite, JavaScript, Tailwind CSS, React Router, Axios, Recharts, Lucide Icons |
| Backend | Python, FastAPI, Pydantic v2, Pydantic Settings, Uvicorn |
| Storage | SQLite (Task 1 records), ChromaDB (Task 4 vector embeddings) |
| AI / LLM | Provider abstraction targeting Google Gemini API (`google-genai` SDK) |
| Testing | Pytest, HTTPX, Vitest, React Testing Library |
| CI & Hosting | GitHub Actions, Vercel (frontend), Render (backend) |

> **Python Compatibility Note:** Verified locally on Python **3.14.5** with binary wheels for `pypdf 7.4.2`, `google-genai 3.12.0`, and `chromadb 1.5.9`. Python **3.12** remains the CI target (`.github/workflows/tests.yml`) and recommended production baseline for maximum wheel stability. See [docs/ASSUMPTIONS_AND_TRADEOFFS.md](docs/ASSUMPTIONS_AND_TRADEOFFS.md) for details.

---

## UI Views

| Route | View | Purpose |
| --- | --- | --- |
| `/` | Public Landing Page | Product overview, capabilities, workflow timeline, and safety statement |
| `/dashboard` | Overview Dashboard | Live SQLite KPI cards, category donut, priority bar chart, classification mix, Task 4 summary |
| `/maintenance` | Maintenance Agent | Free-text complaint submission, validated category/priority/reasoning, fallback transparency |
| `/history` | Complaint History | Searchable/filterable table with global `Ctrl+K` integration and docked detail inspector |
| `/documents` | Document Library | PDF/TXT upload, SHA-256 deduplication, status tabs, vector-consistent deletion |
| `/rag` | RAG Assistant | Grounded Q&A with clickable source chips and docked `Sources & Evidence` panel |
| `/status` | System Status | Separated liveness, readiness, critical dependencies, and optional AI/vector provider health |

---

## Project Structure

```text
opsflo-ai/
├── frontend/                   # Independent React + Vite web application
│   ├── public/
│   ├── src/
│   │   ├── components/         # common/, layout/ (dashboard/, maintenance/, rag/ added in later phases)
│   │   ├── pages/              # Dashboard, MaintenanceAgent, RAGAssistant, DocumentLibrary, SystemStatus, NotFound
│   │   ├── services/           # Centralized Axios API client & module services
│   │   ├── styles/             # Tailwind CSS entry and design tokens
│   │   ├── __tests__/          # Frontend component & integration tests
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── .env.example
│   ├── package.json
│   └── vite.config.js
├── backend/                    # Independent FastAPI service
│   ├── app/
│   │   ├── api/                # routes/ (health, maintenance, documents, rag) + dependencies.py
│   │   ├── core/               # config.py, logging.py, exceptions.py
│   │   ├── modules/
│   │   │   ├── maintenance_agent/  # Task 1 module
│   │   │   └── rag_assistant/      # Task 4 module
│   │   ├── database/           # sqlite.py (+ models/repositories in Phase 3)
│   │   ├── providers/          # llm_provider.py, embedding_provider.py
│   │   └── main.py
│   ├── tests/                  # conftest.py, integration/, unit/
│   ├── data/                   # sample_documents/, sample_inputs/
│   ├── storage/                # sqlite/, chroma/ (gitignored runtime data)
│   ├── .env.example
│   └── requirements.txt
├── docs/                       # Architecture, API, DB, AI, Testing, Deployment, Tradeoffs, Interview Prep
├── .github/workflows/tests.yml # Automated CI checks
├── TASKS.md                    # Central 13-phase implementation tracker
├── LICENSE
└── README.md
```

---

## Getting Started

### Prerequisites
- Python **3.12+** (3.12 recommended for ChromaDB wheel compatibility)
- Node.js **20+** and `npm`
- Git

### 1. Clone the Repository
```bash
git clone <your-repo-url> opsflo-ai
cd opsflo-ai
```

### 2. Run the Backend
```bash
cd backend
python -m venv .venv

# Windows (PowerShell)
.venv\Scripts\Activate.ps1
# macOS / Linux
# source .venv/bin/activate

pip install -r requirements.txt
copy .env.example .env    # macOS/Linux: cp .env.example .env
uvicorn app.main:app --reload --port 8000
```
- API root: `http://localhost:8000`
- Health check: `http://localhost:8000/api/v1/health`
- Interactive OpenAPI docs: `http://localhost:8000/docs`

### 3. Run the Frontend (in a separate terminal)
```bash
cd frontend
npm install
copy .env.example .env    # macOS/Linux: cp .env.example .env
npm run dev
```
- Web app: `http://localhost:5173`

---

## Environment Setup

Separate `.env.example` templates are provided in `backend/.env.example` and `frontend/.env.example`.

- **Never commit `.env` files, API keys, or local database files.**
- All frontend variables must use the `VITE_` prefix and must **never** contain secrets.
- Backend secrets (such as `GEMINI_API_KEY`) stay exclusively on the server.

---

## API Overview

| Method | Endpoint | Module | Status |
| --- | --- | --- | --- |
| `GET` | `/` | Core | Live |
| `GET` | `/api/v1/health/live` | Core | Live |
| `GET` | `/api/v1/health/ready` | Core | Live |
| `GET` | `/api/v1/health` | Core | Live |
| `POST` | `/api/v1/maintenance/complaints` | Task 1 | Live |
| `GET` | `/api/v1/maintenance/complaints` | Task 1 | Live |
| `GET` | `/api/v1/maintenance/complaints/{complaint_id}` | Task 1 | Live |
| `GET` | `/api/v1/maintenance/statistics` | Task 1 | Live |
| `POST` | `/api/v1/documents/upload` | Task 4 | Live (Phase 6) |
| `GET` | `/api/v1/documents` | Task 4 | Live (Phase 6) |
| `GET` | `/api/v1/documents/{document_id}` | Task 4 | Live (Phase 6) |
| `DELETE` | `/api/v1/documents/{document_id}` | Task 4 | Live (Phase 6) |
| `POST` | `/api/v1/rag/ask` | Task 4 | Live (Phase 8) |
| `POST` | `/api/v1/rag/retrieve` | Task 4 | Live (Phase 7) |
| `GET` | `/api/v1/rag/health` | Task 4 | Live (Phase 6) |

Full contracts and error schemas are documented in [docs/API_DOCUMENTATION.md](docs/API_DOCUMENTATION.md).

---

## Testing

### Backend
```bash
cd backend
pytest -v
```

### Frontend
```bash
cd frontend
npm test -- --run
npm run build
```

See [docs/TESTING_STRATEGY.md](docs/TESTING_STRATEGY.md) for the complete test matrix covering Task 1 and Task 4.

---

## Deployment

- **Frontend**: Deploy `frontend/` to Vercel with `VITE_API_BASE_URL` pointing to your deployed backend.
- **Backend**: Deploy `backend/` to Render (or similar Python host) with `uvicorn app.main:app --host 0.0.0.0 --port $PORT`.
- **Persistence Warning**: Free/ephemeral filesystems wipe local SQLite and ChromaDB files on redeploy. Mount persistent disks or migrate to managed PostgreSQL / hosted vector DB in production.

See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for step-by-step instructions.

---

## Documentation

- [TASKS.md](TASKS.md) — Central 13-phase project tracker
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — System & module architecture
- [docs/API_DOCUMENTATION.md](docs/API_DOCUMENTATION.md) — REST API contracts
- [docs/DATABASE_DESIGN.md](docs/DATABASE_DESIGN.md) — SQLite & ChromaDB schemas
- [docs/AI_DESIGN.md](docs/AI_DESIGN.md) — LLM, prompting, validation & RAG design
- [docs/TESTING_STRATEGY.md](docs/TESTING_STRATEGY.md) — Unit, integration & UI test strategy
- [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) — Independent frontend/backend deployment guide
- [docs/ASSUMPTIONS_AND_TRADEOFFS.md](docs/ASSUMPTIONS_AND_TRADEOFFS.md) — Engineering decisions & trade-offs
- [docs/PHASE_10_LIVE_VALIDATION_REPORT.md](docs/PHASE_10_LIVE_VALIDATION_REPORT.md) — Live Gemini E2E validation evidence
- [docs/PHASE_11_FINAL_READINESS_REPORT.md](docs/PHASE_11_FINAL_READINESS_REPORT.md) — Final quality gate & GitHub submission readiness
- [docs/INTERVIEW_PREPARATION.md](docs/INTERVIEW_PREPARATION.md) — Technical walkthrough & Q&A prep
