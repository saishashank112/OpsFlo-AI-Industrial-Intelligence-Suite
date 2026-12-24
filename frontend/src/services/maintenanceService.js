/**
 * Task 1 — Intelligent Maintenance Agent API service.
 * All requests go through the centralized Axios client configured via VITE_API_BASE_URL.
 */
import apiClient from "./api";

export async function submitComplaint(complaint) {
  const response = await apiClient.post("/maintenance/complaints", { complaint });
  return response.data;
}

export async function fetchComplaints({ search, category, priority } = {}) {
  const params = {};
  if (search && search.trim()) params.search = search.trim();
  if (category) params.category = category;
  if (priority) params.priority = priority;

  const response = await apiClient.get("/maintenance/complaints", { params });
  return response.data;
}

export async function fetchComplaintById(complaintId) {
  const response = await apiClient.get(`/maintenance/complaints/${complaintId}`);
  return response.data;
}

export async function fetchMaintenanceStatistics() {
  const response = await apiClient.get("/maintenance/statistics");
  return response.data;
}
