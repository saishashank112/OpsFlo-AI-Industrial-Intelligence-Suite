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

vi.mock("../services/maintenanceService", () => ({
  submitComplaint: vi.fn(),
  fetchComplaints: vi.fn(),
  fetchComplaintById: vi.fn(),
  fetchMaintenanceStatistics: vi.fn(),
}));

vi.mock("../services/ragService", () => ({
  fetchDocuments: vi.fn().mockResolvedValue([]),
  fetchDocumentById: vi.fn(),
  uploadDocument: vi.fn(),
  deleteDocument: vi.fn(),
  retrieveRelevantChunks: vi.fn(),
  askRagAssistant: vi.fn(),
  fetchRagHealth: vi.fn().mockResolvedValue({
    status: "healthy",
    indexed_documents: 2,
    total_vectors: 3,
    embedding_model: "gemini-embedding-001",
    retrieval_service: { status: "ready", message: "Ready." },
    chromadb: { status: "healthy", message: "Ready." },
    collection: { name: "maintenance_documents", status: "healthy", vector_count: 3 },
    embedding_provider: { status: "configured", message: "Configured." },
    storage_directory: { status: "ready", message: "Ready." },
    dependencies: { pypdf: "installed", chromadb: "installed", google_genai: "installed" },
  }),
}));

describe("Phase 10 Landing Page & Fixed Sidebar Layout", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.history.pushState({}, "", "/");
    healthService.fetchReadiness.mockResolvedValue({
      ok: true,
      statusCode: 200,
      data: { status: "ready" },
    });
    maintenanceService.fetchMaintenanceStatistics.mockResolvedValue({
      total_complaints: 0,
      by_priority: { High: 0, Medium: 0, Low: 0 },
      by_category: { Electrical: 0, Mechanical: 0, Sensor: 0, Unknown: 0 },
      by_status: { Open: 0, "In Progress": 0, Resolved: 0 },
      by_classification_method: { llm: 0, deterministic_fallback: 0 },
    });
    maintenanceService.fetchComplaints.mockResolvedValue([]);
  });

  it("renders public landing page sections, navigation, safety notice, and navigates to /dashboard", async () => {
    render(<App />);

    expect(
      screen.getByRole("heading", {
        name: /turn maintenance complexity into operational clarity/i,
      })
    ).toBeInTheDocument();

    const nav = screen.getByRole("navigation", { name: /primary/i });
    expect(within(nav).getByRole("link", { name: /product/i })).toBeInTheDocument();
    expect(within(nav).getByRole("link", { name: /capabilities/i })).toBeInTheDocument();
    expect(within(nav).getByRole("link", { name: /how it works/i })).toBeInTheDocument();
    expect(within(nav).getByRole("link", { name: /safety/i })).toBeInTheDocument();

    // Interactive Task 1 workflow tab switcher updates illustrative output cleanly
    fireEvent.click(screen.getByRole("tab", { name: /breaker trip/i }));
    expect(screen.getByText(/electrical fault that warrants qualified isolation/i)).toBeInTheDocument();

    expect(
      screen.getByRole("heading", {
        name: /ai that supports decisions\. not unsafe automation\./i,
      })
    ).toBeInTheDocument();
    expect(
      screen.getByText(/does not replace qualified personnel, approved site procedures/i)
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("link", { name: /explore workspace/i }));
    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: /opsflo ai operational dashboard/i })
      ).toBeInTheDocument();
    });
    expect(window.location.pathname).toBe("/dashboard");
  });

  it("locks desktop sidebar to viewport height with independent scrolling main region", async () => {
    window.history.pushState({}, "", "/dashboard");
    render(<App />);

    await waitFor(() => {
      expect(screen.getByTestId("desktop-sidebar")).toBeInTheDocument();
    });

    const sidebar = screen.getByTestId("desktop-sidebar");
    const main = screen.getByTestId("workspace-main");
    expect(sidebar.className).toContain("h-full");
    expect(sidebar.parentElement.className).toContain("h-dvh");
    expect(sidebar.parentElement.className).toContain("overflow-hidden");
    expect(main.className).toContain("overflow-y-auto");
  });

  it("opens mobile drawer, locks body scroll, and unlocks on close", async () => {
    window.history.pushState({}, "", "/dashboard");
    render(<App />);

    const openBtn = screen.getByRole("button", { name: /open navigation menu/i });
    fireEvent.click(openBtn);
    expect(document.body.style.overflow).toBe("hidden");
    expect(screen.getByRole("dialog", { name: /workspace navigation/i })).toBeInTheDocument();

    fireEvent.keyDown(window, { key: "Escape" });
    expect(document.body.style.overflow).toBe("");
    await waitFor(() => {
      expect(screen.queryByRole("dialog", { name: /workspace navigation/i })).not.toBeInTheDocument();
    });
  });
});
