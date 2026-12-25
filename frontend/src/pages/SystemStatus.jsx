import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  CheckCircle2,
  Cpu,
  Database,
  RefreshCw,
  Server,
} from "lucide-react";
import StatusBadge from "../components/common/StatusBadge";
import ErrorBanner from "../components/common/ErrorBanner";
import Button from "../components/common/Button";
import PastelStatCard from "../components/dashboard/StatCard";
import { fetchAllHealthChecks } from "../services/healthService";
import { API_BASE_URL, extractApiError } from "../services/api";

const STATUS_LEGEND = [
  { status: "healthy", description: "Service is reachable and functioning normally." },
  { status: "available", description: "Optional package or directory is installed and accessible." },
  { status: "degraded", description: "Core API works, though one or more optional features need attention." },
  { status: "not_configured", description: "Required optional credential (such as GEMINI_API_KEY) is not set." },
  { status: "unavailable", description: "Dependency could not be reached or failed its health check." },
];

export default function SystemStatus() {
  const [checks, setChecks] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadHealth = useCallback(async () => {
    setLoading(true);
    try {
      const result = await fetchAllHealthChecks();
      setChecks(result);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    document.title = "System Status | OpsFlo AI";
    loadHealth();
  }, [loadHealth]);

  const live = checks?.live;
  const ready = checks?.ready;
  const detailed = checks?.detailed;
  const components = detailed?.ok ? detailed.data?.components : null;

  const backendUnreachable = checks && !live?.ok && !ready?.ok && !detailed?.ok;
  const unreachableMessage = backendUnreachable
    ? extractApiError(detailed?.error || live?.error || ready?.error)
    : null;

  const criticalRows = [
    {
      name: "Backend Liveness",
      endpoint: "/api/v1/health/live",
      status: loading
        ? "loading"
        : live?.ok
          ? live.data?.status || "alive"
          : "offline",
      message: live?.ok
        ? `FastAPI process active (uptime ${
            typeof live.data?.uptime_seconds === "number"
              ? live.data.uptime_seconds.toFixed(1)
              : "0.0"
          }s).`
        : "Liveness probe unreachable.",
    },
    {
      name: "Backend Readiness",
      endpoint: "/api/v1/health/ready",
      status: loading
        ? "loading"
        : ready?.data?.status
          ? ready.data.status
          : ready?.ok
            ? "ready"
            : "offline",
      message:
        ready?.data?.status === "ready"
          ? "Critical local dependencies are ready to serve requests."
          : ready?.statusCode === 503
            ? "Readiness returned HTTP 503 — critical dependency failed."
            : "Readiness probe unreachable.",
    },
    {
      name: "SQLite Database (Task 1)",
      endpoint: "Core persistence",
      status: loading
        ? "loading"
        : components?.sqlite?.status ||
          ready?.data?.checks?.sqlite?.status ||
          "offline",
      message:
        components?.sqlite?.message ||
        ready?.data?.checks?.sqlite?.message ||
        "Database status unavailable while backend is offline.",
    },
  ];

  const optionalRows = [
    {
      name: "ChromaDB Vector Store (Task 4)",
      status: loading ? "loading" : components?.chromadb?.status || "offline",
      message:
        components?.chromadb?.message ||
        "Status unavailable while backend is offline.",
    },
    {
      name: "LLM Provider",
      status: loading ? "loading" : components?.llm_provider?.status || "offline",
      message:
        components?.llm_provider?.message ||
        "Status unavailable while backend is offline.",
    },
    {
      name: "Embedding Provider",
      status: loading
        ? "loading"
        : components?.embedding_provider?.status || "offline",
      message:
        components?.embedding_provider?.message ||
        "Status unavailable while backend is offline.",
    },
  ];

  const healthyCritical = criticalRows.filter((r) =>
    ["healthy", "alive", "ready"].includes(r.status)
  ).length;
  const healthyOptional = optionalRows.filter((r) =>
    ["healthy", "available", "configured", "ready"].includes(r.status)
  ).length;

  return (
    <div className="space-y-6">
      {/* Header matching Images 2–6 */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex items-start gap-3">
          <span className="mt-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-[#edf4ff] text-[#1463f3]">
            <Activity className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
          </span>
          <div>
            <h1
              id="main-heading"
              tabIndex={-1}
              className="text-[28px] font-bold leading-tight tracking-[-0.025em] text-[#0f172a] focus:outline-none"
            >
              System Status
            </h1>
            <p className="mt-0.5 text-sm text-[#475569]">
              Real-time health separation across critical core services and optional AI or vector dependencies.
            </p>
          </div>
        </div>
        <Button onClick={loadHealth} disabled={loading}>
          <RefreshCw
            className={`h-4 w-4 ${loading ? "animate-spin" : ""}`}
            strokeWidth={2}
            aria-hidden="true"
          />
          {loading ? "Checking…" : "Refresh status"}
        </Button>
      </div>

      {backendUnreachable && (
        <ErrorBanner
          title="Backend Unreachable"
          message={unreachableMessage}
          onRetry={loadHealth}
        />
      )}

      {/* 4 Pastel Summary Cards */}
      <section aria-label="Health summary metrics" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <PastelStatCard
          icon={Server}
          tone="green"
          label="Frontend App"
          value="Running"
          hint="React + Vite SPA"
        />
        <PastelStatCard
          icon={CheckCircle2}
          tone={healthyCritical === 3 ? "blue" : backendUnreachable ? "rose" : "amber"}
          label="Critical Probes"
          value={`${healthyCritical} / 3`}
          hint="Liveness, readiness, SQLite"
        />
        <PastelStatCard
          icon={Cpu}
          tone={healthyOptional === 3 ? "green" : "amber"}
          label="Optional / AI"
          value={`${healthyOptional} / 3`}
          hint="ChromaDB, LLM, embeddings"
        />
        <PastelStatCard
          icon={Database}
          tone="blue"
          label="API Version"
          value={detailed?.ok ? `v${detailed.data.version}` : "—"}
          hint={detailed?.ok ? detailed.data.environment : "Awaiting response"}
        />
      </section>

      <div className="ops-card flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 text-[12.5px]">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-semibold text-[#0f172a]">API Base URL:</span>
          <code className="rounded-md bg-[#f1f5fb] px-2 py-0.5 font-mono text-[11.5px] text-[#334155]">
            {API_BASE_URL}
          </code>
        </div>
        <span className="text-[#64748b]">
          {detailed?.ok
            ? `${detailed.data?.service || "opsflo-ai-backend"} · Checked ${
                detailed.data?.timestamp &&
                !Number.isNaN(new Date(detailed.data.timestamp).getTime())
                  ? new Date(detailed.data.timestamp).toLocaleTimeString()
                  : "just now"
              }`
            : "Confirm FastAPI is running on the configured URL."}
        </span>
      </div>

      {/* Critical Dependencies Table */}
      <section className="ops-card overflow-hidden">
        <div className="border-b border-[#e3e9f2] px-6 py-4">
          <h2 className="text-[15px] font-bold text-[#0f172a]">
            Critical Dependencies
          </h2>
          <p className="mt-0.5 text-xs text-[#64748b]">
            Required for core Task 1 operation and container readiness.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13px]">
            <caption className="visually-hidden">Critical backend dependencies</caption>
            <thead className="border-b border-[#e3e9f2] bg-[#f8fbff] text-[11.5px] font-semibold text-[#64748b]">
              <tr>
                <th scope="col" className="px-6 py-3">Service</th>
                <th scope="col" className="px-6 py-3">Status</th>
                <th scope="col" className="px-6 py-3">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e3e9f2]">
              {criticalRows.map((row) => (
                <tr key={row.name} className="hover:bg-[#f6f9ff]">
                  <th
                    scope="row"
                    className="whitespace-nowrap px-6 py-4 font-semibold text-[#0f172a]"
                  >
                    <p>{row.name}</p>
                    <p className="mt-0.5 font-mono text-[11px] font-normal text-[#64748b]">
                      {row.endpoint}
                    </p>
                  </th>
                  <td className="whitespace-nowrap px-6 py-4">
                    <StatusBadge status={row.status} />
                  </td>
                  <td className="px-6 py-4 text-[#334155]">{row.message}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Optional & AI Services Table */}
      <section className="ops-card overflow-hidden">
        <div className="border-b border-[#e3e9f2] px-6 py-4">
          <h2 className="text-[15px] font-bold text-[#0f172a]">
            Optional & AI Services
          </h2>
          <p className="mt-0.5 text-xs text-[#64748b]">
            When unconfigured or unavailable, Task 1 falls back transparently to
            deterministic rules rather than taking the API offline.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13px]">
            <caption className="visually-hidden">
              Optional AI and vector database dependencies
            </caption>
            <thead className="border-b border-[#e3e9f2] bg-[#f8fbff] text-[11.5px] font-semibold text-[#64748b]">
              <tr>
                <th scope="col" className="px-6 py-3">Service</th>
                <th scope="col" className="px-6 py-3">Status</th>
                <th scope="col" className="px-6 py-3">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e3e9f2]">
              {optionalRows.map((row) => (
                <tr key={row.name} className="hover:bg-[#f6f9ff]">
                  <th
                    scope="row"
                    className="whitespace-nowrap px-6 py-4 font-semibold text-[#0f172a]"
                  >
                    {row.name}
                  </th>
                  <td className="whitespace-nowrap px-6 py-4">
                    <StatusBadge status={row.status} />
                  </td>
                  <td className="px-6 py-4 text-[#334155]">{row.message}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Status Definitions */}
      <section aria-labelledby="legend-heading" className="ops-card p-5">
        <h2 id="legend-heading" className="text-[13px] font-bold text-[#0f172a]">
          Status definitions
        </h2>
        <dl className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {STATUS_LEGEND.map((item) => (
            <div key={item.status} className="flex flex-col items-start gap-1">
              <dt><StatusBadge status={item.status} /></dt>
              <dd className="text-xs text-[#64748b]">{item.description}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}
