import axios from "axios";

const DEFAULT_API_BASE_URL = "http://localhost:8000/api/v1";
const API_PREFIX = "/api/v1";

/**
 * Normalize VITE_API_BASE_URL so production deployments never fail due to:
 * - missing `/api/v1` suffix (e.g. `https://app.onrender.com`)
 * - trailing slashes (e.g. `https://app.onrender.com/`)
 * - duplicate `/api/v1/api/v1` suffixes
 * - blank/whitespace env values (falls back to localhost for local dev)
 */
export function resolveApiBaseUrl(rawUrl) {
  const trimmed = typeof rawUrl === "string" ? rawUrl.trim() : "";
  if (!trimmed) {
    return DEFAULT_API_BASE_URL;
  }

  let normalized = trimmed.replace(/\/+$/, "");

  // Collapse accidentally duplicated /api/v1 segments at the end
  while (/\/api\/v1\/api\/v1$/i.test(normalized)) {
    normalized = normalized.replace(/\/api\/v1$/i, "");
  }

  if (!/\/api\/v1$/i.test(normalized)) {
    normalized = `${normalized}${API_PREFIX}`;
  }

  return normalized;
}

export const API_BASE_URL = resolveApiBaseUrl(import.meta.env.VITE_API_BASE_URL);

/**
 * Derive FastAPI Swagger UI URL (`/docs`) from the configured API base URL
 * so production links point to Render instead of localhost.
 */
export function resolveApiDocsUrl(apiBaseUrl = API_BASE_URL) {
  const root = resolveApiBaseUrl(apiBaseUrl).replace(/\/api\/v1$/i, "");
  return `${root}/docs`;
}

export const API_DOCS_URL = resolveApiDocsUrl(API_BASE_URL);

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  // 45s timeout accommodates cold starts on free-tier hosts such as Render
  timeout: 45000,
  headers: {
    "Content-Type": "application/json",
  },
});

export function extractApiError(error) {
  const envelope = error?.response?.data?.error;
  if (envelope?.message) {
    return envelope.message;
  }
  if (error?.code === "ECONNABORTED" || error?.code === "ETIMEDOUT") {
    return `Request timed out while contacting ${API_BASE_URL}. If hosted on Render free tier, the backend may still be waking up.`;
  }
  if (!error?.response) {
    const origin =
      typeof window !== "undefined" && window.location?.origin
        ? window.location.origin
        : "this frontend origin";
    return `Unable to reach backend API at ${API_BASE_URL}. Verify the backend is running, VITE_API_BASE_URL is set correctly, and backend CORS_ORIGINS allows ${origin}.`;
  }
  return `Request failed with HTTP ${error.response.status}.`;
}

export default apiClient;
