import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  ArrowRight,
  BarChart2,
  Bot,
  CheckCircle2,
  Clock,
  Cpu,
  Database,
  FileText,
  Layers,
  Wrench,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import EmptyState from "../components/common/EmptyState";
import ErrorBanner from "../components/common/ErrorBanner";
import { SkeletonCards, SkeletonTable } from "../components/common/Skeleton";
import PastelStatCard from "../components/dashboard/StatCard";
import {
  CategoryBadge,
  PriorityBadge,
  TicketStatusBadge,
} from "../components/maintenance/ComplaintBadges";
import ComplaintDetailModal from "../components/maintenance/ComplaintDetailModal";
import {
  fetchComplaints,
  fetchMaintenanceStatistics,
} from "../services/maintenanceService";
import { fetchRagHealth } from "../services/ragService";
import { extractApiError } from "../services/api";
import { formatTimestamp, shortenId } from "../utils/formatters";

const CATEGORY_COLORS = {
  Electrical: "#1d6bf3",
  Mechanical: "#8b5cf6",
  Sensor: "#14b8a6",
  Unknown: "#f59e0b",
};

const PRIORITY_COLORS = {
  High: "#f4434e",
  Medium: "#f5b82e",
  Low: "#18b368",
};

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [recentComplaints, setRecentComplaints] = useState([]);
  const [ragHealth, setRagHealth] = useState(null);
  const [selectedComplaint, setSelectedComplaint] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [statsRes, complaintsRes, ragRes] = await Promise.allSettled([
        fetchMaintenanceStatistics(),
        fetchComplaints(),
        fetchRagHealth(),
      ]);
      if (statsRes.status === "rejected" || complaintsRes.status === "rejected") {
        throw statsRes.reason || complaintsRes.reason;
      }
      setStats(statsRes.value);
      setRecentComplaints(complaintsRes.value.slice(0, 5));
      setRagHealth(ragRes.status === "fulfilled" ? ragRes.value : null);
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    document.title = "Overview | OpsFlo AI";
    loadDashboard();
  }, [loadDashboard]);

  const total = stats?.total_complaints ?? 0;
  const llmCount = stats?.by_classification_method?.llm ?? 0;
  const fallbackCount = stats?.by_classification_method?.deterministic_fallback ?? 0;
  const inProgressCount = stats?.by_status?.["In Progress"] ?? 0;
  const openCount = stats?.by_status?.Open ?? 0;
  const resolvedCount = stats?.by_status?.Resolved ?? 0;

  const categoryData = stats
    ? Object.entries(stats.by_category).map(([name, value]) => ({
        name,
        value,
        color: CATEGORY_COLORS[name] || "#64748b",
        pct: total > 0 ? ((value / total) * 100).toFixed(1) : "0.0",
      }))
    : [];

  const priorityData = stats
    ? ["High", "Medium", "Low"].map((name) => ({
        name,
        count: stats.by_priority[name] ?? 0,
        color: PRIORITY_COLORS[name],
      }))
    : [];

  const methodData = [
    { name: "LLM", value: llmCount, color: "#1463f3" },
    { name: "Deterministic Fallback", value: fallbackCount, color: "#b4cefa" },
  ];

  const llmPct = total > 0 ? Math.round((llmCount / total) * 100) : 0;
  const fbPct = total > 0 ? Math.round((fallbackCount / total) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Page Header matching Image 2 */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[13px] font-medium text-[#64748b]">
            Live operational view
          </p>
          <h1
            id="main-heading"
            tabIndex={-1}
            className="mt-0.5 text-[28px] font-bold leading-tight tracking-[-0.025em] text-[#0f172a] focus:outline-none"
          >
            OpsFlo AI Operational Dashboard
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            Real-time insights from your maintenance operations and knowledge base.
          </p>
        </div>

        <Link
          to="/maintenance"
          className="inline-flex h-10 shrink-0 items-center gap-2 rounded-[10px] bg-[#1463f3] px-4 text-sm font-medium text-white shadow-[0_3px_10px_rgba(20,99,243,0.25)] transition-colors hover:bg-[#0e52d4]"
        >
          <Wrench className="h-4 w-4" strokeWidth={1.9} aria-hidden="true" />
          New Complaint
        </Link>
      </div>

      {loading && (
        <div className="space-y-5">
          <SkeletonCards count={4} />
          <SkeletonTable rows={4} />
        </div>
      )}

      {!loading && error && (
        <ErrorBanner
          title="Unable to load dashboard data"
          message={error}
          onRetry={loadDashboard}
        />
      )}

      {!loading && !error && stats && (
        <>
          {/* 4 Pastel KPI Cards matching Image 2 */}
          <section aria-label="Maintenance summary metrics" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <PastelStatCard
              icon={Layers}
              tone="blue"
              label="Total Complaints"
              value={total}
              hint="Persisted in SQLite"
            />
            <PastelStatCard
              icon={AlertTriangle}
              tone="rose"
              label="High Priority"
              value={stats.by_priority.High ?? 0}
              hint="Immediate attention"
            />
            <PastelStatCard
              icon={Clock}
              tone="amber"
              label="Open / In Progress"
              value={openCount + inProgressCount}
              hint={`${openCount} open · ${inProgressCount} active`}
            />
            <PastelStatCard
              icon={CheckCircle2}
              tone="green"
              label="Resolved"
              value={resolvedCount}
              hint="Closed tickets"
            />
          </section>

          {total === 0 ? (
            <EmptyState
              icon={Layers}
              title="No maintenance complaints recorded yet"
              description="Submit your first complaint via the Maintenance Agent to populate the category donut, priority bar chart, and classification insights."
              action={
                <Link
                  to="/maintenance"
                  className="inline-flex h-10 items-center gap-2 rounded-[10px] bg-[#1463f3] px-5 text-sm font-medium text-white hover:bg-[#0e52d4]"
                >
                  <Wrench className="h-4 w-4" aria-hidden="true" />
                  Analyze First Complaint
                </Link>
              }
            />
          ) : (
            /* 3-Column Analytics Row matching Image 2 */
            <section className="grid gap-5 lg:grid-cols-12">
              {/* 1. Complaints by Category Donut */}
              <div className="ops-card p-5 lg:col-span-4">
                <h2 className="flex items-center gap-2 text-[15px] font-bold text-[#0f172a]">
                  <Layers className="h-4 w-4 text-[#1463f3]" aria-hidden="true" />
                  Category distribution
                </h2>
                <div className="mt-4 flex flex-col items-center gap-4 sm:flex-row">
                  <div className="relative h-[160px] w-[160px] shrink-0">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={categoryData}
                          dataKey="value"
                          nameKey="name"
                          innerRadius={50}
                          outerRadius={72}
                          paddingAngle={2}
                          stroke="none"
                        >
                          {categoryData.map((entry) => (
                            <Cell key={entry.name} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                      <span className="text-[22px] font-bold tabular-nums leading-none text-[#0f172a]">
                        {total}
                      </span>
                      <span className="mt-1 text-[10.5px] text-[#64748b]">Complaints</span>
                    </div>
                  </div>

                  <ul className="w-full space-y-2.5 text-[12.5px]">
                    {categoryData.map((row) => (
                      <li key={row.name} className="flex items-center justify-between gap-2">
                        <span className="flex items-center gap-2 text-[#334155]">
                          <span
                            className="h-2.5 w-2.5 shrink-0 rounded-full"
                            style={{ backgroundColor: row.color }}
                          />
                          {row.name}
                        </span>
                        <span className="font-mono text-xs tabular-nums text-[#0f172a]">
                          <strong>{row.value}</strong>{" "}
                          <span className="text-[#64748b]">{row.pct}%</span>
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* 2. Priority Distribution Bar Chart */}
              <div className="ops-card p-5 lg:col-span-4">
                <h2 className="flex items-center gap-2 text-[15px] font-bold text-[#0f172a]">
                  <BarChart2 className="h-4 w-4 text-[#1463f3]" aria-hidden="true" />
                  Priority Distribution
                </h2>
                <div className="mt-4 h-[176px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={priorityData}
                      margin={{ top: 12, right: 8, left: -24, bottom: 0 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#e3e9f2" vertical={false} />
                      <XAxis
                        dataKey="name"
                        tick={{ fill: "#475569", fontSize: 12 }}
                        axisLine={{ stroke: "#cdd6e5" }}
                        tickLine={false}
                      />
                      <YAxis
                        allowDecimals={false}
                        tick={{ fill: "#64748b", fontSize: 11 }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip cursor={{ fill: "#f4f7fc" }} />
                      <Bar dataKey="count" radius={[6, 6, 0, 0]} maxBarSize={48}>
                        {priorityData.map((entry) => (
                          <Cell key={entry.name} fill={entry.color} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* 3. Classification Method Donut */}
              <div className="ops-card p-5 lg:col-span-4">
                <h2 className="flex items-center gap-2 text-[15px] font-bold text-[#0f172a]">
                  <Cpu className="h-4 w-4 text-[#1463f3]" aria-hidden="true" />
                  Classification insights
                </h2>
                <div className="mt-4 flex flex-col items-center gap-4 sm:flex-row">
                  <div className="relative h-[160px] w-[160px] shrink-0">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={methodData}
                          dataKey="value"
                          nameKey="name"
                          innerRadius={50}
                          outerRadius={72}
                          paddingAngle={2}
                          stroke="none"
                        >
                          {methodData.map((entry) => (
                            <Cell key={entry.name} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                      <span className="text-[22px] font-bold tabular-nums leading-none text-[#0f172a]">
                        {total}
                      </span>
                      <span className="mt-1 text-[10.5px] text-[#64748b]">Total</span>
                    </div>
                  </div>

                  <div className="w-full space-y-3 text-[12.5px]">
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-2 text-[#334155]">
                        <span className="h-2.5 w-2.5 rounded-full bg-[#1463f3]" />
                        LLM ({llmPct}%)
                      </span>
                      <span className="font-mono font-semibold tabular-nums text-[#0f172a]">
                        {llmCount} ({llmPct}%)
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-2 text-[#334155]">
                        <span className="h-2.5 w-2.5 rounded-full bg-[#b4cefa]" />
                        Fallback ({fbPct}%)
                      </span>
                      <span className="font-mono font-semibold tabular-nums text-[#0f172a]">
                        {fallbackCount} ({fbPct}%)
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* Bottom 2-Column Row matching Image 2 */}
          <section className="grid gap-5 lg:grid-cols-12">
            {/* Recent Complaints */}
            <div className="ops-card overflow-hidden lg:col-span-7">
              <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-4">
                <h2 className="flex items-center gap-2 text-[15px] font-bold text-[#0f172a]">
                  <Clock className="h-4 w-4 text-[#1463f3]" aria-hidden="true" />
                  Recent complaints
                </h2>
                <Link
                  to="/history"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#1463f3] hover:text-[#0e52d4]"
                >
                  View All
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
              {recentComplaints.length === 0 ? (
                <p className="px-5 py-8 text-center text-sm text-[#64748b]">
                  No complaints submitted yet.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[540px] text-left text-[13px]">
                    <thead className="bg-[#f8fbff] text-[11.5px] font-medium text-[#64748b]">
                      <tr>
                        <th scope="col" className="px-4 py-2.5">ID</th>
                        <th scope="col" className="px-4 py-2.5">Complaint</th>
                        <th scope="col" className="px-4 py-2.5">Category</th>
                        <th scope="col" className="px-4 py-2.5">Priority</th>
                        <th scope="col" className="px-4 py-2.5">Status</th>
                        <th scope="col" className="px-4 py-2.5">Created</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-subtle)]">
                      {recentComplaints.map((item) => (
                        <tr
                          key={item.id}
                          onClick={() => setSelectedComplaint(item)}
                          className="cursor-pointer transition-colors hover:bg-[#f4f8ff]"
                        >
                          <td className="px-4 py-3 font-mono text-[11.5px] text-[#64748b]">
                            #{shortenId(item.id).slice(0, 6)}
                          </td>
                          <td className="max-w-[200px] truncate px-4 py-3 font-medium text-[#0f172a]">
                            {item.complaint}
                          </td>
                          <td className="px-4 py-3">
                            <CategoryBadge category={item.category} />
                          </td>
                          <td className="px-4 py-3">
                            <PriorityBadge priority={item.priority} />
                          </td>
                          <td className="px-4 py-3">
                            <TicketStatusBadge status={item.status} />
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 text-[11.5px] tabular-nums text-[#64748b]">
                            {formatTimestamp(item.created_at)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Knowledge Base (Task 4) card matching Image 2 */}
            <div className="ops-card flex flex-col justify-between p-5 lg:col-span-5">
              <div>
                <div className="flex items-center justify-between">
                  <h2 className="flex items-center gap-2 text-[15px] font-bold text-[#0f172a]">
                    <FileText className="h-4 w-4 text-[#1463f3]" aria-hidden="true" />
                    Knowledge Base (Task 4)
                  </h2>
                  <Link
                    to="/documents"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#1463f3] hover:text-[#0e52d4]"
                  >
                    Open Library
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>

                <div className="mt-4 grid grid-cols-3 gap-2.5">
                  <div className="rounded-[12px] border border-[#e3e9f2] bg-[#f8fbff] p-3">
                    <FileText className="h-4 w-4 text-[#1463f3]" aria-hidden="true" />
                    <p className="mt-2 font-mono text-[18px] font-bold tabular-nums text-[#0f172a]">
                      {ragHealth ? ragHealth.indexed_documents : "—"}
                    </p>
                    <p className="text-[11px] text-[#64748b]">Documents</p>
                  </div>
                  <div className="rounded-[12px] border border-[#e3e9f2] bg-[#f8fbff] p-3">
                    <Layers className="h-4 w-4 text-[#6d28d9]" aria-hidden="true" />
                    <p className="mt-2 font-mono text-[18px] font-bold tabular-nums text-[#0f172a]">
                      {ragHealth ? (ragHealth.total_vectors ?? 0) : "—"}
                    </p>
                    <p className="text-[11px] text-[#64748b]">Indexed Chunks</p>
                  </div>
                  <div className="rounded-[12px] border border-[#e3e9f2] bg-[#f8fbff] p-3">
                    <Database className="h-4 w-4 text-[#0f766e]" aria-hidden="true" />
                    <p className="mt-2 font-mono text-[18px] font-bold tabular-nums text-[#0f172a]">
                      {ragHealth?.retrieval_service?.min_similarity ?? "0.55"}
                    </p>
                    <p className="text-[11px] text-[#64748b]">Min Similarity</p>
                  </div>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between gap-3 rounded-[12px] border border-[#d7e5fb] bg-[#edf4ff] p-4">
                <div className="flex items-start gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-white text-[#1463f3] shadow-[var(--shadow-card)]">
                    <Bot className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-[13px] font-bold text-[#0f172a]">
                      Maintenance Knowledge Assistant
                    </p>
                    <p className="mt-0.5 text-[11.5px] leading-snug text-[#475569]">
                      Ask questions from uploaded manuals and get cited answers.
                    </p>
                  </div>
                </div>
                <Link
                  to="/rag"
                  className="inline-flex h-9 shrink-0 items-center gap-1 rounded-[10px] bg-[#1463f3] px-3.5 text-xs font-semibold text-white hover:bg-[#0e52d4]"
                >
                  Ask Now
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </section>
        </>
      )}

      <ComplaintDetailModal
        complaint={selectedComplaint}
        onClose={() => setSelectedComplaint(null)}
      />
    </div>
  );
}
