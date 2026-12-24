import axios from "axios";

export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL?.trim() || "http://localhost:8000/api/v1";

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    "Content-Type": "application/json",
  },
});

export function extractApiError(error) {
  const envelope = error?.response?.data?.error;
  if (envelope?.message) {
    return envelope.message;
  }
  if (error?.code === "ECONNABORTED") {
    return "Request timed out while contacting the backend API.";
  }
  if (!error?.response) {
    return `Unable to reach backend API at ${API_BASE_URL}. Confirm the FastAPI server is running.`;
  }
  return `Request failed with HTTP ${error.response.status}.`;
}

export default apiClient;
