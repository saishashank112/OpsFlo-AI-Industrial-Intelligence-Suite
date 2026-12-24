# Deployment Guide — OpsFlo AI

Frontend and backend are independently deployable. Never assume deployment works until verified with the smoke checklist below.

---

## 1. GitHub Repository Setup
1. Initialize git (`git init`), verify `.gitignore` excludes `.env`, `.venv`, `node_modules`, `*.db`, and `backend/storage/chroma/*`.
2. Commit and push to GitHub (`main` branch).
3. Verify `.github/workflows/tests.yml` passes both backend and frontend jobs.

---

## 2. Frontend Deployment (Vercel)
1. Import the GitHub repository in Vercel.
2. Set **Root Directory** to `frontend`.
3. Framework Preset: **Vite**.
4. Build Command: `npm run build` | Output Directory: `dist`.
5. Environment Variable:
   - `VITE_API_BASE_URL=https://<your-backend-domain>/api/v1`
6. SPA route rewrites are configured in `frontend/vercel.json` so refreshing `/maintenance`, `/history`, `/documents`, `/rag`, or `/status` resolves to `index.html`.

---

## 3. Backend Deployment (Render)
1. Create a new **Web Service** on Render linked to your GitHub repo.
2. Set **Root Directory** to `backend`.
3. Python Version: `3.12`.
4. Build Command: `pip install -r requirements.txt`
5. Start Command: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
6. Health Check Path: `/api/v1/health/ready` (or `/api/v1/health/live` for liveness; `/api/v1/health` for full dependency diagnostics).
7. Environment Variables:
   - `ENVIRONMENT=production`
   - `GEMINI_API_KEY=<secret>`
   - `LLM_PROVIDER=gemini`
   - `LLM_MODEL=gemini-2.5-flash`
   - `EMBEDDING_PROVIDER=gemini`
   - `EMBEDDING_MODEL=gemini-embedding-001`
   - `DATABASE_URL=sqlite:///./storage/sqlite/opsflo.db` (or persistent disk path)
   - `CHROMA_PERSIST_DIRECTORY=./storage/chroma` (or persistent disk path)
   - `CHROMA_COLLECTION_NAME=maintenance_documents`
   - `MAX_UPLOAD_SIZE_MB=10`
   - `CHUNK_SIZE=1600`
   - `CHUNK_OVERLAP=240`
   - `RAG_TOP_K=5`
   - `RAG_MIN_SIMILARITY=0.55`
   - `CORS_ORIGINS=https://<your-vercel-app>.vercel.app`
   - `LOG_LEVEL=INFO`

---

## 4. CORS Configuration
- Set `CORS_ORIGINS` strictly to your deployed frontend origin(s), comma-separated.
- Do **not** use wildcard `*` in production.

---

## 5. Persistence Warnings (Critical)

> **SQLite and ChromaDB on ephemeral containers do NOT persist across deploys or restarts.**

Options for production:
- **Short-term demo**: Attach a Render Persistent Disk mounted at `/opt/render/project/src/backend/storage`.
- **Production SaaS**: Migrate structured tables to managed **PostgreSQL** (Neon/RDS) and vector storage to **Chroma Cloud**, **Qdrant**, or **pgvector**.

---

## 6. Post-Deployment Smoke Test Checklist
- [ ] `GET https://<backend>/api/v1/health` returns `200` with expected component status.
- [ ] Frontend loads cleanly with zero console errors or mixed-content blocks.
- [ ] System Status page reflects live backend health over HTTPS.
- [ ] Submit a Task 1 complaint and confirm it persists and appears in history.
- [ ] Upload a sample PDF/TXT document in Task 4 Document Library.
- [ ] Query the RAG Assistant with a supported question and confirm sources appear.
- [ ] Query with an out-of-scope question and confirm explicit refusal.
- [ ] Delete the test document and verify it no longer appears in retrieval.
