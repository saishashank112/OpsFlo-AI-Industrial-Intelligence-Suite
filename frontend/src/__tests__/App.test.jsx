import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import App from "../App";
import * as healthService from "../services/healthService";
import * as maintenanceService from "../services/maintenanceService";

vi.mock("../services/healthService", () => ({
  fetchLiveness: vi.fn(),
  fetchReadiness: vi.fn(),
  fetchSystemHealth: vi.fn(),
  fetchAllHealthChecks: vi.fn(),
}));

vi.mock("../services/ragService", () => ({
  fetchDocuments: vi.fn().mockResolvedValue([]),
  fetchDocumentById: vi.fn(),
  uploadDocument: vi.fn(),
  deleteDocument: vi.fn(),
  retrieveRelevantChunks: vi.fn(),
  askRagAssistant: vi.fn(),
  fetchRagHealth: vi.fn().mockResolvedValue({
    status: "degraded",
    indexed_documents: 0,
    total_vectors: 0,
    embedding_model: "text-embedding-004",
    retrieval_service: { status: "not_configured", message: "Not set." },
    chromadb: { status: "healthy", message: "Ready." },
    collection: { name: "maintenance_documents", status: "healthy", vector_count: 0, distance_metric: "cosine" },
    embedding_provider: { status: "not_configured", message: "Not set." },
    storage_directory: { status: "ready", message: "Ready." },
    dependencies: { pypdf: "installed", chromadb: "installed", google_genai: "installed" },
  }),
}));

vi.mock("../services/maintenanceService", () => ({
  submitComplaint: vi.fn(),
  fetchComplaints: vi.fn(),
  fetchComplaintById: vi.fn(),
  fetchMaintenanceStatistics: vi.fn(),
}));

const MOCK_COMPLAINT_FALLBACK = {
  id: "11111111-2222-3333-4444-555555555555",
  complaint: "The conveyor belt has suddenly stopped and the motor is making an unusual noise.",
  category: "Mechanical",
  priority: "High",
  reasoning: "Rule-based fallback identified mechanical fault indicators and assigned High priority.",
  classification_method: "deterministic_fallback",
  fallback_reason: "not_configured",
  provider_status: "not_configured",
  status: "Open",
  created_at: "2026-12-24T13:15:00Z",
  updated_at: "2026-12-24T13:15:00Z",
};

const MOCK_COMPLAINT_LLM = {
  id: "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee",
  complaint: "Circuit breaker tripped in control cabinet B.",
  category: "Electrical",
  priority: "High",
  reasoning: "Breaker trip in the control cabinet indicates an electrical fault.",
  classification_method: "llm",
  fallback_reason: null,
  provider_status: "configured",
  status: "In Progress",
  created_at: "2026-12-24T14:00:00Z",
  updated_at: "2026-12-24T14:05:00Z",
};

const MOCK_STATS = {
  total_complaints: 2,
  by_priority: { High: 2, Medium: 0, Low: 0 },
  by_category: { Electrical: 1, Mechanical: 1, Sensor: 0, Unknown: 0 },
  by_status: { Open: 1, "In Progress": 1, Resolved: 0 },
  by_classification_method: { llm: 1, deterministic_fallback: 1 },
};

const MOCK_HEALTH_CHECKS_OK = {
  live: { ok: true, data: { status: "alive", uptime_seconds: 12.3 } },
  ready: {
    ok: true,
    statusCode: 200,
    data: { status: "ready", checks: { sqlite: { status: "healthy", message: "SQLite connection verified." } } },
  },
  detailed: {
    ok: true,
    data: {
      status: "healthy",
      service: "opsflo-ai-backend",
      version: "0.1.0",
      environment: "development",
      timestamp: "2026-12-24T13:15:00Z",
      components: {
        backend: { status: "healthy", message: "FastAPI service is running." },
        sqlite: { status: "healthy", message: "SQLite connection verified." },
        chromadb: { status: "pending_phase", message: "Scheduled for Phase 7." },
        llm_provider: { status: "not_configured", message: "GEMINI_API_KEY is not set." },
        embedding_provider: { status: "not_configured", message: "GEMINI_API_KEY is not set." },
      },
    },
  },
};

describe("OpsFlo AI Phase 4 Frontend", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.history.pushState({}, "", "/dashboard");
    healthService.fetchReadiness.mockResolvedValue(MOCK_HEALTH_CHECKS_OK.ready);
    healthService.fetchAllHealthChecks.mockResolvedValue(MOCK_HEALTH_CHECKS_OK);
    maintenanceService.fetchMaintenanceStatistics.mockResolvedValue(MOCK_STATS);
    maintenanceService.fetchComplaints.mockResolvedValue([
      MOCK_COMPLAINT_LLM,
      MOCK_COMPLAINT_FALLBACK,
    ]);
  });

  it("renders all 6 navigation items and supports collapsing the sidebar", async () => {
    render(<App />);

    const primaryNav = screen.getByRole("navigation", { name: /primary/i });
    expect(within(primaryNav).getByRole("link", { name: /overview/i })).toBeInTheDocument();
    expect(within(primaryNav).getByRole("link", { name: /maintenance agent/i })).toBeInTheDocument();
    expect(within(primaryNav).getByRole("link", { name: /complaint history/i })).toBeInTheDocument();
    expect(within(primaryNav).getByRole("link", { name: /rag assistant/i })).toBeInTheDocument();
    expect(within(primaryNav).getByRole("link", { name: /document library/i })).toBeInTheDocument();
    expect(within(primaryNav).getByRole("link", { name: /system status/i })).toBeInTheDocument();

    const collapseBtn = screen.getByRole("button", { name: /collapse sidebar/i });
    fireEvent.click(collapseBtn);
    expect(screen.getByRole("button", { name: /expand sidebar/i })).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText(/^connected$/i)).toBeInTheDocument();
    });
  });

  it("renders Overview Dashboard with real statistics and classification breakdown", async () => {
    render(<App />);

    await waitFor(() => {
      expect(screen.getByText(/category distribution/i)).toBeInTheDocument();
    });
    expect(screen.getByText(/classification insights/i)).toBeInTheDocument();
    expect(screen.getAllByText("1 (50%)")).toHaveLength(2);
    expect(screen.getByText(/recent complaints/i)).toBeInTheDocument();
    expect(screen.getByText(MOCK_COMPLAINT_LLM.complaint)).toBeInTheDocument();
  });

  it("renders honest empty state on Overview when database has zero complaints", async () => {
    maintenanceService.fetchMaintenanceStatistics.mockResolvedValue({
      total_complaints: 0,
      by_priority: { High: 0, Medium: 0, Low: 0 },
      by_category: { Electrical: 0, Mechanical: 0, Sensor: 0, Unknown: 0 },
      by_status: { Open: 0, "In Progress": 0, Resolved: 0 },
      by_classification_method: { llm: 0, deterministic_fallback: 0 },
    });
    maintenanceService.fetchComplaints.mockResolvedValue([]);

    render(<App />);

    await waitFor(() => {
      expect(
        screen.getByText(/no maintenance complaints recorded yet/i)
      ).toBeInTheDocument();
    });
  });

  it("validates complaint input and displays transparent deterministic fallback result", async () => {
    window.history.pushState({}, "", "/maintenance");
    maintenanceService.submitComplaint.mockResolvedValue(MOCK_COMPLAINT_FALLBACK);

    render(<App />);

    const textarea = screen.getByLabelText(/maintenance complaint description/i);
    fireEvent.change(textarea, { target: { value: "hi" } });
    fireEvent.click(screen.getByRole("button", { name: /analyze complaint/i }));

    expect(screen.getByRole("alert")).toHaveTextContent(/at least 5/i);
    expect(maintenanceService.submitComplaint).not.toHaveBeenCalled();

    fireEvent.change(textarea, { target: { value: MOCK_COMPLAINT_FALLBACK.complaint } });
    expect(
      screen.getByText(`${MOCK_COMPLAINT_FALLBACK.complaint.length} / 2000 characters`)
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /analyze complaint/i }));

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: /classification result/i })).toBeInTheDocument();
    });
    const resultCard = screen.getByRole("heading", { name: /classification result/i }).closest("section");
    expect(within(resultCard).getByText(/deterministic rule-based fallback/i)).toBeInTheDocument();
    expect(within(resultCard).getByText(MOCK_COMPLAINT_FALLBACK.id)).toBeInTheDocument();
    expect(within(resultCard).getByText("not_configured")).toBeInTheDocument();
    expect(within(resultCard).getByText("Mechanical")).toBeInTheDocument();
  });

  it("filters Complaint History and opens detail modal", async () => {
    window.history.pushState({}, "", "/history");

    render(<App />);

    await waitFor(() => {
      expect(
        screen.getByRole("region", { name: /maintenance complaint history/i })
      ).toBeInTheDocument();
    });
    const tableRegion = screen.getByRole("region", {
      name: /maintenance complaint history/i,
    });
    expect(within(tableRegion).getByText(MOCK_COMPLAINT_LLM.complaint)).toBeInTheDocument();
    const inspector = screen.getByRole("complementary", { name: /selected complaint details/i });
    expect(within(inspector).getByText(MOCK_COMPLAINT_LLM.complaint)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/category/i), {
      target: { value: "Electrical" },
    });

    await waitFor(() => {
      expect(maintenanceService.fetchComplaints).toHaveBeenCalledWith({
        search: "",
        category: "Electrical",
        priority: "",
      });
    });

    const viewButtons = screen.getAllByRole("button", { name: /view details/i });
    fireEvent.click(viewButtons[0]);

    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByRole("heading", { name: /complaint details/i })).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole("button", { name: /^close$/i }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("shows critical vs optional separation on System Status and handles 503 readiness", async () => {
    window.history.pushState({}, "", "/status");
    healthService.fetchAllHealthChecks.mockResolvedValue({
      ...MOCK_HEALTH_CHECKS_OK,
      ready: {
        ok: false,
        statusCode: 503,
        data: {
          status: "not_ready",
          checks: { sqlite: { status: "unhealthy", message: "DB unavailable" } },
        },
      },
    });

    render(<App />);

    await waitFor(() => {
      expect(screen.getByText("Critical Dependencies")).toBeInTheDocument();
      expect(screen.getByText("Optional & AI Services")).toBeInTheDocument();
      expect(screen.getByText(/http 503/i)).toBeInTheDocument();
      expect(screen.getByText("Alive")).toBeInTheDocument();
    });
  });

  it("shows clear offline alert when all health endpoints fail", async () => {
    window.history.pushState({}, "", "/status");
    const netErr = new Error("Network Error");
    healthService.fetchAllHealthChecks.mockResolvedValue({
      live: { ok: false, error: netErr },
      ready: { ok: false, error: netErr },
      detailed: { ok: false, error: netErr },
    });

    render(<App />);

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(/backend unreachable/i);
    });
  });

  it("shows live RAG search and Document Library pages for Task 4 routes", async () => {
    window.history.pushState({}, "", "/rag");
    const { unmount } = render(<App />);
    await waitFor(() => {
      expect(screen.getByRole("heading", { name: /rag maintenance assistant/i })).toBeInTheDocument();
    });
    unmount();

    window.history.pushState({}, "", "/documents");
    render(<App />);
    await waitFor(() => {
      expect(screen.getByText(/no documents uploaded yet/i)).toBeInTheDocument();
    });
  });

  it("displays LLM badge without fallback banner for live LLM classification", async () => {
    window.history.pushState({}, "", "/maintenance");
    maintenanceService.submitComplaint.mockResolvedValue(MOCK_COMPLAINT_LLM);

    render(<App />);

    fireEvent.change(screen.getByLabelText(/maintenance complaint description/i), {
      target: { value: MOCK_COMPLAINT_LLM.complaint },
    });
    fireEvent.click(screen.getByRole("button", { name: /analyze complaint/i }));

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: /classification result/i })).toBeInTheDocument();
    });
    const resultCard = screen.getByRole("heading", { name: /classification result/i }).closest("section");
    expect(within(resultCard).getByText("LLM")).toBeInTheDocument();
    expect(within(resultCard).queryByText(/deterministic rule-based fallback/i)).not.toBeInTheDocument();
    expect(within(resultCard).getByText("Configured")).toBeInTheDocument();
  });

  it("handles invalid API response shape safely on Maintenance Agent", async () => {
    window.history.pushState({}, "", "/maintenance");
    maintenanceService.submitComplaint.mockResolvedValue({ unexpected: true });

    render(<App />);

    fireEvent.change(screen.getByLabelText(/maintenance complaint description/i), {
      target: { value: "Valid complaint description for testing." },
    });
    fireEvent.click(screen.getByRole("button", { name: /analyze complaint/i }));

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(/unexpected response format/i);
    });
  });

  it("handles empty Complaint History and backend offline error state", async () => {
    window.history.pushState({}, "", "/history");
    maintenanceService.fetchComplaints.mockResolvedValueOnce([]);

    const { unmount } = render(<App />);
    await waitFor(() => {
      expect(screen.getByText(/no complaints recorded yet/i)).toBeInTheDocument();
    });
    unmount();

    maintenanceService.fetchComplaints.mockRejectedValueOnce(new Error("Network Error"));
    render(<App />);
    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(/unable to load complaints/i);
    });
  });
});
