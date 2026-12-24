/**
 * Task 4 — Document Library & RAG Health API service (Phase 6).
 * All requests go through the centralized Axios client configured via VITE_API_BASE_URL.
 */
import apiClient from "./api";

export async function fetchDocuments({ search, fileType, indexingStatus } = {}) {
  const params = {};
  if (search && search.trim()) params.search = search.trim();
  if (fileType) params.file_type = fileType;
  if (indexingStatus) params.indexing_status = indexingStatus;

  const response = await apiClient.get("/documents", { params });
  return response.data;
}

export async function fetchDocumentById(documentId) {
  const response = await apiClient.get(`/documents/${documentId}`);
  return response.data;
}

export async function uploadDocument(file, onUploadProgress) {
  const formData = new FormData();
  formData.append("file", file);
  const response = await apiClient.post("/documents/upload", formData, {
    headers: { "Content-Type": "multipart/form-data" },
    timeout: 60000,
    onUploadProgress: onUploadProgress
      ? (event) => {
          if (event.total) {
            onUploadProgress(Math.round((event.loaded * 100) / event.total));
          }
        }
      : undefined,
  });
  return response.data;
}

export async function deleteDocument(documentId) {
  const response = await apiClient.delete(`/documents/${documentId}`);
  return response.data;
}

export async function fetchRagHealth() {
  const response = await apiClient.get("/rag/health");
  return response.data;
}

export async function retrieveRelevantChunks(query, topK = 5) {
  const response = await apiClient.post("/rag/retrieve", {
    query,
    top_k: Number(topK),
  });
  return response.data;
}

export async function askRagAssistant(query, topK = 5) {
  const response = await apiClient.post("/rag/ask", {
    query,
    top_k: Number(topK),
  });
  return response.data;
}
