# OpsFlo AI — Frontend

Independent React + Vite + Tailwind CSS web application for **OpsFlo AI – Industrial Intelligence Suite**.

## Setup

```bash
npm install
copy .env.example .env   # macOS/Linux: cp .env.example .env
```

## Run Development Server

```bash
npm run dev
```

App runs at `http://localhost:5173`. Ensure the backend API URL in `.env` (`VITE_API_BASE_URL`) matches your running FastAPI server (`http://localhost:8000/api/v1` by default).

## Test & Build

```bash
npm test -- --run
npm run build
```

## Deployment (Vercel)

- Root Directory: `frontend`
- Build Command: `npm run build`
- Output Directory: `dist`
- Environment Variable: `VITE_API_BASE_URL=https://<your-backend-domain>/api/v1`
