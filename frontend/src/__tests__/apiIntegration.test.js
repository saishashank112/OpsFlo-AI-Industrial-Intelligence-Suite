import { describe, expect, it, vi, beforeEach } from "vitest";
import apiClient, {
  extractApiError,
  resolveApiBaseUrl,
  resolveApiDocsUrl,
} from "../services/api";
import { fetchAllHealthChecks, HEALTH_ENDPOINTS } from "../services/healthService";

describe("Production API base URL normalization & health probes", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("normalizes missing /api/v1, trailing slashes, duplicates, and blank env values", () => {
    expect(resolveApiBaseUrl(undefined)).toBe("http://localhost:8000/api/v1");
    expect(resolveApiBaseUrl("   ")).toBe("http://localhost:8000/api/v1");
    expect(resolveApiBaseUrl("https://opsflo.onrender.com")).toBe(
      "https://opsflo.onrender.com/api/v1"
    );
    expect(resolveApiBaseUrl("https://opsflo.onrender.com/")).toBe(
      "https://opsflo.onrender.com/api/v1"
    );
    expect(resolveApiBaseUrl("https://opsflo.onrender.com/api/v1/")).toBe(
      "https://opsflo.onrender.com/api/v1"
    );
    expect(resolveApiBaseUrl("https://opsflo.onrender.com/api/v1/api/v1")).toBe(
      "https://opsflo.onrender.com/api/v1"
    );
    expect(resolveApiBaseUrl("http://localhost:8000/api/v1")).toBe(
      "http://localhost:8000/api/v1"
    );
  });

  it("derives the FastAPI Swagger /docs URL from the configured API base URL", () => {
    expect(resolveApiDocsUrl("https://opsflo.onrender.com/api/v1")).toBe(
      "https://opsflo.onrender.com/docs"
    );
    expect(resolveApiDocsUrl("https://opsflo.onrender.com/")).toBe(
      "https://opsflo.onrender.com/docs"
    );
    expect(resolveApiDocsUrl("http://localhost:8000/api/v1")).toBe(
      "http://localhost:8000/docs"
    );
  });

  it("uses the exact backend v1 health endpoints", () => {
    expect(HEALTH_ENDPOINTS).toEqual({
      live: "/health/live",
      ready: "/health/ready",
      detailed: "/health",
    });
  });

  it("treats HTTP 200 with unexpected JSON shape as reachable instead of offline", async () => {
    vi.spyOn(apiClient, "get").mockImplementation(async (url) => {
      if (url === "/health/live") return { status: 200, data: "ok" };
      if (url === "/health/ready") return { status: 200, data: null };
      return { status: 200, data: [] };
    });

    const result = await fetchAllHealthChecks();
    expect(result.live.ok).toBe(true);
    expect(result.live.data.status).toBe("alive");
    expect(result.ready.ok).toBe(true);
    expect(result.ready.data.status).toBe("ready");
    expect(result.detailed.ok).toBe(true);
    expect(result.detailed.data.status).toBe("healthy");
  });

  it("differentiates timeouts, CORS/network errors, and envelope errors clearly", () => {
    expect(
      extractApiError({ code: "ECONNABORTED", message: "timeout exceeded" })
    ).toMatch(/waking up/i);

    expect(extractApiError({ message: "Network Error" })).toMatch(/CORS_ORIGINS/i);

    expect(
      extractApiError({
        response: {
          status: 503,
          data: { error: { message: "Provider unavailable." } },
        },
      })
    ).toBe("Provider unavailable.");

    expect(extractApiError({ response: { status: 502, data: {} } })).toBe(
      "Request failed with HTTP 502."
    );
  });
});
