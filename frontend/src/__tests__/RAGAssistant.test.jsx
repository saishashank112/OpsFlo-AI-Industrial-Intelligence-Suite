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

const HEALTH_READY = {
  status: "healthy",
  indexed_documents: 2,
  total_vectors: 5,
  embedding_model: "text-embedding-004",
  retrieval_service: { status: "ready", message: "Ready.", min_similarity: 0.55, default_top_k: 5 },
  chromadb: { status: "healthy", message: "Ready." },
  collection: { name: "maintenance_documents", status: "healthy", vector_count: 5, distance_metric: "cosine" },
  embedding_provider: { status: "configured", message: "Configured." },
  storage_directory: { status: "ready", message: "Ready." },
  dependencies: { pypdf: "installed", chromadb: "installed", google_genai: "installed" },
};

const GROUNDED_RESPONSE = {
  query: "Why might a conveyor motor overheat?",
  answer_status: "answered",
  answer: "Check cooling fan blades and ensure intake vents are unobstructed.",
  retrieval_count: 1,
  grounding_status: "grounded",
  message: "Answer generated from uploaded maintenance documentation.",
  citations: [
    {
      chunk_id: "doc1_chunk_0000",
      document_id: "doc1",
      filename: "motor_guide.pdf",
      page_number: 2,
      excerpt: "Verify cooling fan blades are intact and free of dust buildup.",
    },
  ],
};

describe("Phase 8 RAG Grounded Maintenance Assistant UI", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.history.pushState({}, "", "/rag");
    healthService.fetchReadiness.mockResolvedValue({
      ok: true,
      statusCode: 200,
      data: { status: "ready" },
    });
    ragService.fetchRagHealth.mockResolvedValue(HEALTH_READY);
  });

  it("asks a question, displays grounded answer + citations, and clears conversation", async () => {
    ragService.askRagAssistant.mockResolvedValue(GROUNDED_RESPONSE);
    render(<App />);

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: /rag maintenance assistant/i })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: /ask assistant/i }));
    expect(screen.getByRole("alert")).toHaveTextContent(/at least 3 characters/i);
    expect(ragService.askRagAssistant).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText(/ask a maintenance question/i), {
      target: { value: GROUNDED_RESPONSE.query },
    });
    fireEvent.click(screen.getByRole("button", { name: /ask assistant/i }));

    await waitFor(() => {
      expect(screen.getByText("Document-Grounded Answer")).toBeInTheDocument();
    });
    expect(screen.getByText(GROUNDED_RESPONSE.answer)).toBeInTheDocument();
    const evidencePanel = screen.getByRole("complementary", { name: /sources and evidence/i });
    expect(within(evidencePanel).getByText("motor_guide.pdf")).toBeInTheDocument();
    expect(within(evidencePanel).getByText("Page 2")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /new chat/i }));
    expect(screen.queryByText(GROUNDED_RESPONSE.answer)).not.toBeInTheDocument();
  });

  it("displays insufficient evidence warning honestly", async () => {
    ragService.askRagAssistant.mockResolvedValue({
      query: "What is the exact torque spec?",
      answer_status: "insufficient_evidence",
      answer: "The uploaded documents do not specify the torque rating.",
      citations: [],
      retrieval_count: 1,
      grounding_status: "insufficient_evidence",
      message: "Insufficient evidence.",
    });

    render(<App />);
    fireEvent.change(screen.getByLabelText(/ask a maintenance question/i), {
      target: { value: "What is the exact torque spec?" },
    });
    fireEvent.click(screen.getByRole("button", { name: /ask assistant/i }));

    await waitFor(() => {
      expect(screen.getByText("Insufficient Evidence")).toBeInTheDocument();
    });
    expect(screen.getByText(/do not specify the torque rating/i)).toBeInTheDocument();
  });

  it("shows empty document state linking to Document Library when 0 indexed docs", async () => {
    ragService.fetchRagHealth.mockResolvedValue({
      ...HEALTH_READY,
      indexed_documents: 0,
      total_vectors: 0,
    });

    render(<App />);
    await waitFor(() => {
      expect(screen.getByText(/no indexed documents available/i)).toBeInTheDocument();
    });
    expect(screen.getByRole("link", { name: /go to document library/i })).toBeInTheDocument();
  });

  it("displays error banner when LLM or backend is unavailable", async () => {
    ragService.askRagAssistant.mockRejectedValue({
      response: { data: { error: { message: "LLM provider is not configured." } } },
    });

    render(<App />);
    fireEvent.change(screen.getByLabelText(/ask a maintenance question/i), {
      target: { value: "Why is the motor hot?" },
    });
    fireEvent.click(screen.getByRole("button", { name: /ask assistant/i }));

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(/not configured/i);
    });
  });
});
