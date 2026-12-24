# Module 1 — Intelligent Maintenance Agent (Task 1)

This module implements **Task 1** independently from Task 4.

## Status
**Foundation only** — implementation is scheduled for **Phases 3–5** in `TASKS.md`.

## Planned Files
- `schemas.py` — Strict Pydantic enums (`Electrical`, `Mechanical`, `Sensor`, `Unknown`; `Low`, `Medium`, `High`) and request/response schemas.
- `priority_engine.py` — Transparent rule-based priority evaluation.
- `classifier.py` — LLM classification with strict Pydantic validation and deterministic fallback when LLM is unavailable.
- `service.py` — Orchestrates validation, classification, persistence, and statistics without FastAPI coupling.

## Planned Endpoints
- `POST /api/v1/maintenance/complaints`
- `GET /api/v1/maintenance/complaints`
- `GET /api/v1/maintenance/complaints/{complaint_id}`
- `GET /api/v1/maintenance/statistics`
