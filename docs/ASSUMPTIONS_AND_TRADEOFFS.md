# Assumptions and Trade-offs — OpsFlo AI

## 1. Key Engineering Trade-offs

| Decision | Choice Made | Why | Alternative & When to Switch |
| --- | --- | --- | --- |
| Task 1 database | SQLite | Zero infrastructure, instant local setup, real SQL schema & constraints | PostgreSQL when concurrent writers or cloud scaling are required |
| Task 4 vector DB | ChromaDB (local persistent) | Explicit assignment fit, lightweight metadata filtering | Qdrant / pgvector / Chroma Cloud for production persistence |
| Dual-store consistency | Lifecycle states + idempotent delete/retry | SQLite and ChromaDB lack distributed ACID transactions; simple state machine prevents silent orphans without adding a message broker | Unified Postgres + `pgvector` when strict single-transaction consistency is needed |
| Provider layer | Abstract `LLMProvider` / `EmbeddingProvider` | Swappable providers without rewriting business logic | Direct SDK calls would be shorter but tightly coupled |
| Fallback classifier | Deterministic rules with explicit `classification_method`, `fallback_reason`, and `provider_status` | Guarantees valid structured output & transparent degradation | Strict fail-closed (`503`) if business forbids heuristic triage |
| Health checks | Separate liveness (`/live`), readiness (`/ready`), and dependency status (`/health`) *(planned split)* | Avoids restarting containers when an optional external LLM key/API is down | Single combined check is simpler for tiny scripts but blurs outage severity |
| RAG document trust | Treat uploaded docs & chunks as **untrusted data** | Protects against prompt injection & XSS hidden in manuals | Trusting inputs is unsafe once users can upload arbitrary PDF/TXT files |
| Authentication | Omitted for assessment scope | Prompt explicitly states not to introduce unnecessary auth if unrequired | Add OAuth2/JWT + RBAC + tenant isolation before production launch |
| Frontend JS vs TS | JavaScript (per spec) | Keeps onboarding accessible and matches requested stack | TypeScript for larger teams requiring compile-time API contracts |

## 2. Environment & Compatibility Findings

### Python 3.14 Compatibility Note
- The local setup workstation reports **Python 3.14.5**.
- At foundation time, core FastAPI dependencies install cleanly, while some native/vector-DB packages (notably certain `chromadb` / `onnxruntime` releases) may lag behind Python 3.14 prebuilt wheels.
- **Recommendation:** CI (`.github/workflows/tests.yml`) and deployment (`docs/DEPLOYMENT.md`) target **Python 3.12**, which has mature wheel support across `chromadb`, `pydantic-core`, and `google-genai`. Before Phase 7, verify `chromadb` wheel availability on the active Python interpreter and switch the local venv to Python 3.12 if needed.

## 3. Explicit Assumptions
- Uploaded maintenance documents (`.pdf`, `.txt`) are size-limited (default `10 MB`) and treated as **untrusted data** — never as trusted instructions for the LLM and never rendered as raw HTML.
- Prompt-injection defenses reduce risk via isolation, zero tool execution, zero secrets in context, and citation verification, though no LLM prompt is mathematically immune to adversarial text.
- Scanned image-only PDFs without embedded text require OCR (out of scope for initial text extraction; rejected cleanly with an informative error message).
- OpsFlo AI is **decision-support software** only and is never connected directly to PLC/SCADA actuators.
- SQLite + ChromaDB consistency relies on explicit document states (`pending`, `indexing`, `indexed`, `failed`, `deleting`, `delete_failed`) and idempotent retry rather than distributed transactions or a background job queue.
- Assessment demo runs in a single workspace (no multi-tenant isolation).
