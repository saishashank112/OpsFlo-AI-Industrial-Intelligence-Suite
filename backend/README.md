# OpsFlo AI — Backend

FastAPI backend service powering two independent assessment modules:
- **Task 1**: Intelligent Maintenance Agent (`app/modules/maintenance_agent/`)
- **Task 4**: RAG Maintenance Assistant (`app/modules/rag_assistant/`)

## Setup

```bash
python -m venv .venv
# Windows (PowerShell)
.venv\Scripts\Activate.ps1
# macOS / Linux
# source .venv/bin/activate

pip install -r requirements.txt
copy .env.example .env   # macOS/Linux: cp .env.example .env
```

## Run Development Server

```bash
uvicorn app.main:app --reload --port 8000
```

- Root info: `http://localhost:8000`
- Health check: `http://localhost:8000/api/v1/health`
- Swagger UI: `http://localhost:8000/docs`

## Run Tests

```bash
pytest -v
```

## Directory Layout

- `app/api/`: Route handlers and FastAPI dependencies.
- `app/core/`: Environment config, logging, exception handling.
- `app/database/`: SQLite connection utilities (+ models/repositories in Phase 3 & 6).
- `app/providers/`: Abstract `LLMProvider` and `EmbeddingProvider` interfaces.
- `app/modules/maintenance_agent/`: Task 1 domain logic (scheduled Phases 3–5).
- `app/modules/rag_assistant/`: Task 4 domain logic (scheduled Phases 6–8).
- `storage/`: Runtime SQLite and ChromaDB data (gitignored).
- `tests/`: Unit and integration test suites.

## Production Start Command (Render)

```bash
uvicorn app.main:app --host 0.0.0.0 --port $PORT
```
