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
    expect(within(evidencePanel).getByText("1 source")).toBeInTheDocument();
    expect(within(evidencePanel).getByText("motor_guide.pdf")).toBeInTheDocument();
    expect(within(evidencePanel).getByText("Page 2")).toBeInTheDocument();
    expect(within(evidencePanel).getByText(/doc: doc1/i)).toBeInTheDocument();
    expect(within(evidencePanel).getByText(/chunk: doc1_chunk_0000/i)).toBeInTheDocument();
    expect(
      within(evidencePanel).getByText(/verify cooling fan blades are intact/i)
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /new chat/i }));
    expect(screen.queryByText(GROUNDED_RESPONSE.answer)).not.toBeInTheDocument();
    expect(within(evidencePanel).getByText("0 sources")).toBeInTheDocument();
  });

  it("synchronizes multiple sources and allows selecting specific evidence cards", async () => {
    const multiSourceResponse = {
      query: "Summarize motor and sensor checks.",
      answer_status: "answered",
      answer: "Check motor fan vents and verify sensor mounting brackets.",
      retrieval_count: 2,
      grounding_status: "grounded",
      message: "Grounded.",
      citations: [
        {
          chunk_id: "motor_chunk_0000",
          document_id: "doc-motor",
          filename: "conveyor_motor_guide.txt",
          page_number: null,
          excerpt: "Verify cooling fan blades are free of dust.",
        },
        {
          chunk_id: "sensor_chunk_0001",
          document_id: "doc-sensor",
          filename: "sensor_inspection_notes.pdf",
          page_number: 1,
          excerpt: "Verify mounting brackets are tight and sensor faces are clean.",
        },
      ],
    };
    const insufficientResponse = {
      query: "What is the torque rating?",
      answer_status: "insufficient_evidence",
      answer: "No torque specification found in uploaded documents.",
      retrieval_count: 0,
      grounding_status: "insufficient_evidence",
      message: "Insufficient evidence.",
      citations: [],
    };

    ragService.askRagAssistant
      .mockResolvedValueOnce(multiSourceResponse)
      .mockResolvedValueOnce(insufficientResponse);

    render(<App />);
    const input = screen.getByLabelText(/ask a maintenance question/i);
    const askBtn = screen.getByRole("button", { name: /ask assistant/i });

    // First question with 2 sources
    fireEvent.change(input, { target: { value: multiSourceResponse.query } });
    fireEvent.click(askBtn);

    const evidencePanel = screen.getByRole("complementary", { name: /sources and evidence/i });
    await waitFor(() => {
      expect(within(evidencePanel).getByText("2 sources")).toBeInTheDocument();
    });
    expect(within(evidencePanel).getByText("conveyor_motor_guide.txt")).toBeInTheDocument();
    expect(within(evidencePanel).getByText("sensor_inspection_notes.pdf")).toBeInTheDocument();

    // Clicking second inline source chip highlights the second evidence card
    const conversation = screen.getByRole("region", { name: /conversation history/i });
    const sensorChip = within(conversation).getByRole("button", {
      name: /sensor_inspection_notes\.pdf/i,
    });
    fireEvent.click(sensorChip);
    const cards = within(evidencePanel).getAllByRole("button");
    expect(cards[1]).toHaveAttribute("aria-pressed", "true");
    expect(cards[0]).toHaveAttribute("aria-pressed", "false");

    // Second question returns insufficient evidence -> panel switches cleanly to 0 sources
    fireEvent.change(input, { target: { value: insufficientResponse.query } });
    fireEvent.click(askBtn);
    await waitFor(() => {
      expect(within(evidencePanel).getByText("0 sources")).toBeInTheDocument();
    });
    expect(
      within(evidencePanel).getByText(/no supporting evidence for this answer/i)
    ).toBeInTheDocument();

    // Focusing back on the first grounded message restores its 2 sources cleanly
    fireEvent.click(screen.getByText(multiSourceResponse.answer));
    await waitFor(() => {
      expect(within(evidencePanel).getByText("2 sources")).toBeInTheDocument();
    });
    expect(within(evidencePanel).getByText(/doc: doc-motor/i)).toBeInTheDocument();
    expect(within(evidencePanel).getByText(/doc: doc-sensor/i)).toBeInTheDocument();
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
      expect(screen.getByText(/do not specify the torque rating/i)).toBeInTheDocument();
    });
    const evidencePanel = screen.getByRole("complementary", { name: /sources and evidence/i });
    expect(within(evidencePanel).getByText("0 sources")).toBeInTheDocument();
    expect(
      within(evidencePanel).getByText(/no supporting evidence for this answer/i)
    ).toBeInTheDocument();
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
