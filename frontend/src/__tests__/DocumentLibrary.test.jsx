import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import App from "../App";
import * as healthService from "../services/healthService";
import * as ragService from "../services/ragService";

vi.mock("../services/healthService", () => ({
  fetchLiveness: vi.fn(),
  fetchReadiness: vi.fn(),
  fetchSystemHealth: vi.fn(),
  fetchAllHealthChecks: vi.fn(),
}));

vi.mock("../services/ragService", () => ({
  fetchDocuments: vi.fn(),
  fetchDocumentById: vi.fn(),
  uploadDocument: vi.fn(),
  deleteDocument: vi.fn(),
  fetchRagHealth: vi.fn(),
  retrieveRelevantChunks: vi.fn(),
  askRagAssistant: vi.fn(),
}));

const MOCK_DOC = {
  id: "doc-1111-2222-3333",
  original_filename: "conveyor_motor_guide.txt",
  safe_filename: "conveyor_motor_guide.txt",
  file_type: "txt",
  file_size: 1420,
  content_hash: "abc123",
  total_pages: 1,
  total_chunks: 3,
  extraction_status: "extracted",
  indexing_status: "indexed",
  vector_collection: "maintenance_documents",
  created_at: "2026-12-24T13:15:00Z",
  updated_at: "2026-12-24T13:15:00Z",
  error_message: null,
};

const MOCK_RAG_HEALTH = {
  status: "degraded",
  indexed_documents: 1,
  total_vectors: 3,
  chromadb: { status: "healthy", message: "Persistent ChromaDB client is ready." },
  collection: { name: "maintenance_documents", status: "healthy", vector_count: 3 },
  embedding_provider: { status: "not_configured", message: "GEMINI_API_KEY is not set." },
  storage_directory: { status: "ready", message: "Ready." },
  dependencies: { pypdf: "installed", chromadb: "installed", google_genai: "installed" },
};

describe("Phase 6 Document Library & RAG Preparation", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    healthService.fetchReadiness.mockResolvedValue({
      ok: true,
      statusCode: 200,
      data: { status: "ready" },
    });
    ragService.fetchDocuments.mockResolvedValue([MOCK_DOC]);
    ragService.fetchRagHealth.mockResolvedValue(MOCK_RAG_HEALTH);
  });

  it("lists documents, filters by file type, and opens detail modal", async () => {
    window.history.pushState({}, "", "/documents");
    render(<App />);

    await waitFor(
      () => {
        expect(
          screen.getByRole("region", { name: /uploaded maintenance documents/i })
        ).toBeInTheDocument();
      },
      { timeout: 4000 }
    );
    const tableRegion = screen.getByRole("region", {
      name: /uploaded maintenance documents/i,
    });
    expect(within(tableRegion).getByText("conveyor_motor_guide.txt")).toBeInTheDocument();
    expect(within(tableRegion).getByText("Indexed")).toBeInTheDocument();
    const inspector = screen.getByRole("complementary", { name: /selected document details/i });
    expect(within(inspector).getByText("conveyor_motor_guide.txt")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/file type/i), {
      target: { value: "pdf" },
    });

    await waitFor(() => {
      expect(ragService.fetchDocuments).toHaveBeenCalledWith({
        search: "",
        fileType: "pdf",
        indexingStatus: "",
      });
    });

    fireEvent.click(screen.getByRole("button", { name: /view details/i }));
    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByRole("heading", { name: /document details/i })).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole("button", { name: /^close$/i }));
  });

  it("validates unsupported file extension and handles valid upload", async () => {
    window.history.pushState({}, "", "/documents");
    ragService.uploadDocument.mockResolvedValue({
      document_id: "doc-new",
      filename: "manual.txt",
      file_type: "txt",
      file_size: 200,
      total_pages: 1,
      total_chunks: 2,
      indexing_status: "indexed",
      created_at: "2026-12-24T14:00:00Z",
    });

    render(<App />);
    const input = document.querySelector("#document-file-input");

    // Unsupported file type blocked client-side
    const badFile = new File(["hello"], "notes.exe", { type: "application/octet-stream" });
    fireEvent.change(input, { target: { files: [badFile] } });
    expect(screen.getByRole("alert")).toHaveTextContent(/unsupported file type/i);
    expect(ragService.uploadDocument).not.toHaveBeenCalled();

    // Valid TXT file uploaded cleanly
    const goodFile = new File(["Motor bearing check procedure."], "manual.txt", {
      type: "text/plain",
    });
    fireEvent.change(input, { target: { files: [goodFile] } });

    await waitFor(() => {
      expect(screen.getByRole("status")).toHaveTextContent(/indexed "manual.txt"/i);
    });
  });

  it("shows delete confirmation modal and deletes document", async () => {
    window.history.pushState({}, "", "/documents");
    ragService.deleteDocument.mockResolvedValue({
      document_id: MOCK_DOC.id,
      deleted: true,
      vectors_deleted: 3,
      status: "deleted",
      message: "Deleted.",
    });

    render(<App />);
    await waitFor(
      () => {
        expect(
          screen.getByRole("region", { name: /uploaded maintenance documents/i })
        ).toBeInTheDocument();
      },
      { timeout: 4000 }
    );

    fireEvent.click(screen.getByRole("button", { name: /delete conveyor_motor_guide\.txt/i }));
    expect(screen.getByRole("heading", { name: /delete document\?/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /confirm delete/i }));
    await waitFor(() => {
      expect(ragService.deleteDocument).toHaveBeenCalledWith(MOCK_DOC.id);
    });
  });

  it("renders empty state and backend offline error state", async () => {
    window.history.pushState({}, "", "/documents");
    ragService.fetchDocuments.mockResolvedValueOnce([]);
    const { unmount } = render(<App />);
    await waitFor(() => {
      expect(screen.getByText(/no documents uploaded yet/i)).toBeInTheDocument();
    });
    unmount();

    ragService.fetchDocuments.mockRejectedValueOnce(new Error("Network Error"));
    render(<App />);
    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(/unable to load documents/i);
    });
  });

  it("renders honest RAG search status bar with live backend metrics", async () => {
    window.history.pushState({}, "", "/rag");
    render(<App />);

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: /rag maintenance assistant/i })
      ).toBeInTheDocument();
    });
    const indexedCard = screen.getByText(/indexed documents/i).parentElement;
    expect(within(indexedCard).getByText("1")).toBeInTheDocument();
    const vectorCard = screen.getByText(/vector chunks/i).parentElement;
    expect(within(vectorCard).getByText("3")).toBeInTheDocument();
    expect(screen.getByText("Not configured")).toBeInTheDocument();
  });
});
