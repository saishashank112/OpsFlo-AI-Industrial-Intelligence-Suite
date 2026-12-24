import apiClient from "./api";

export async function fetchLiveness() {
  const response = await apiClient.get("/health/live");
  return response.data;
}

export async function fetchReadiness() {
  try {
    const response = await apiClient.get("/health/ready");
    return { ok: true, statusCode: response.status, data: response.data };
  } catch (error) {
    if (error?.response?.status === 503 && error.response.data) {
      return { ok: false, statusCode: 503, data: error.response.data };
    }
    throw error;
  }
}

export async function fetchSystemHealth() {
  const response = await apiClient.get("/health");
  return response.data;
}

export async function fetchAllHealthChecks() {
  const [live, ready, detailed] = await Promise.allSettled([
    fetchLiveness(),
    fetchReadiness(),
    fetchSystemHealth(),
  ]);

  return {
    live: live.status === "fulfilled" ? { ok: true, data: live.value } : { ok: false, error: live.reason },
    ready: ready.status === "fulfilled" ? ready.value : { ok: false, error: ready.reason },
    detailed:
      detailed.status === "fulfilled"
        ? { ok: true, data: detailed.value }
        : { ok: false, error: detailed.reason },
  };
}
