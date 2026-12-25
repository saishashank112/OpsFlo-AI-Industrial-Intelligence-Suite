import apiClient from "./api";

export const HEALTH_ENDPOINTS = {
  live: "/health/live",
  ready: "/health/ready",
  detailed: "/health",
};

function isObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

export async function fetchLiveness() {
  const response = await apiClient.get(HEALTH_ENDPOINTS.live);
  return isObject(response.data) ? response.data : { status: "alive" };
}

export async function fetchReadiness() {
  try {
    const response = await apiClient.get(HEALTH_ENDPOINTS.ready);
    return {
      ok: true,
      statusCode: response.status,
      data: isObject(response.data) ? response.data : { status: "ready" },
    };
  } catch (error) {
    if (error?.response?.status === 503 && error.response.data) {
      return { ok: false, statusCode: 503, data: error.response.data };
    }
    throw error;
  }
}

export async function fetchSystemHealth() {
  const response = await apiClient.get(HEALTH_ENDPOINTS.detailed);
  return isObject(response.data) ? response.data : { status: "healthy" };
}

export async function fetchAllHealthChecks() {
  const [live, ready, detailed] = await Promise.allSettled([
    fetchLiveness(),
    fetchReadiness(),
    fetchSystemHealth(),
  ]);

  return {
    live:
      live.status === "fulfilled"
        ? { ok: true, data: live.value }
        : { ok: false, error: live.reason },
    ready:
      ready.status === "fulfilled"
        ? ready.value
        : { ok: false, error: ready.reason },
    detailed:
      detailed.status === "fulfilled"
        ? { ok: true, data: detailed.value }
        : { ok: false, error: detailed.reason },
  };
}
