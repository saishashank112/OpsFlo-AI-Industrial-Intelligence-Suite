import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Brain,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Layers,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import EmptyState from "../components/common/EmptyState";
import ErrorBanner from "../components/common/ErrorBanner";
import StatusBadge from "../components/common/StatusBadge";
import { SkeletonTable } from "../components/common/Skeleton";
import PastelStatCard from "../components/dashboard/StatCard";
import {
  CategoryBadge,
  MethodBadge,
  PriorityBadge,
  TicketStatusBadge,
} from "../components/maintenance/ComplaintBadges";
import ComplaintDetailModal from "../components/maintenance/ComplaintDetailModal";
import {
  fetchComplaints,
  fetchMaintenanceStatistics,
} from "../services/maintenanceService";
import { extractApiError } from "../services/api";
import {
  formatFallbackReason,
  formatTimestamp,
  shortenId,
} from "../utils/formatters";

const CATEGORIES = ["Electrical", "Mechanical", "Sensor", "Unknown"];
const PRIORITIES = ["High", "Medium", "Low"];
const STATUSES = ["Open", "In Progress", "Resolved"];
const PAGE_SIZE = 8;

export default function ComplaintHistory() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialSearch = searchParams.get("search") || "";

  const [complaints, setComplaints] = useState([]);
  const [stats, setStats] = useState(null);
  const [search, setSearch] = useState(initialSearch);
  const [category, setCategory] = useState("");
  const [priority, setPriority] = useState("");
  const [ticketStatus, setTicketStatus] = useState("");
  const [page, setPage] = useState(1);
  const [selectedComplaint, setSelectedComplaint] = useState(null);
  const [drawerComplaint, setDrawerComplaint] = useState(null);
  const [inspectorOpen, setInspectorOpen] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Sync top-bar global Ctrl+K search into local search input
  useEffect(() => {
    const paramSearch = searchParams.get("search") || "";
    if (paramSearch !== search) {
      setSearch(paramSearch);
      setPage(1);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const loadComplaints = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [listRes, statsRes] = await Promise.allSettled([
        fetchComplaints({ search, category, priority }),
        fetchMaintenanceStatistics(),
      ]);
      if (listRes.status === "rejected") {
        throw listRes.reason;
      }
      const rows = Array.isArray(listRes.value) ? listRes.value : [];
      setComplaints(rows);
      setStats(statsRes.status === "fulfilled" ? statsRes.value : null);
      setSelectedComplaint((prev) => {
        if (prev && rows.some((r) => r.id === prev.id)) {
          return rows.find((r) => r.id === prev.id);
        }
        return rows[0] || null;
      });
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setLoading(false);
    }
  }, [search, category, priority]);

  useEffect(() => {
    document.title = "Complaint History | OpsFlo AI";
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadComplaints();
    }, 150);
    return () => clearTimeout(timer);
  }, [loadComplaints]);

  const visibleComplaints = useMemo(() => {
    if (!ticketStatus) return complaints;
    return complaints.filter((item) => item.status === ticketStatus);
  }, [complaints, ticketStatus]);

  const totalPages = Math.max(1, Math.ceil(visibleComplaints.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedComplaints = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return visibleComplaints.slice(start, start + PAGE_SIZE);
  }, [visibleComplaints, safePage]);

  const kpiTotal = stats?.total_complaints ?? complaints.length;
  const kpiHigh =
    stats?.by_priority?.High ??
    complaints.filter((item) => item.priority === "High").length;
  const kpiInProgress =
    stats?.by_status?.["In Progress"] ??
    complaints.filter((item) => item.status === "In Progress").length;
  const kpiResolved =
    stats?.by_status?.Resolved ??
    complaints.filter((item) => item.status === "Resolved").length;

  const hasActiveFilters = Boolean(
    search.trim() || category || priority || ticketStatus
  );

  const handleResetFilters = () => {
    setSearch("");
    setCategory("");
    setPriority("");
    setTicketStatus("");
    setPage(1);
    if (searchParams.has("search")) {
      const next = new URLSearchParams(searchParams);
      next.delete("search");
      setSearchParams(next, { replace: true });
    }
  };

  const handleSelectRow = (item) => {
    setSelectedComplaint(item);
    setInspectorOpen(true);
    // Open modal drawer on viewports narrower than xl (1280px) where docked side panel is hidden
    if (typeof window !== "undefined" && window.innerWidth < 1280) {
      setDrawerComplaint(item);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header matching Image 4 */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1
            id="main-heading"
            tabIndex={-1}
            className="text-[28px] font-bold leading-tight tracking-[-0.025em] text-[#0f172a] focus:outline-none"
          >
            Maintenance Complaint History
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            View, search, and inspect all persisted maintenance complaints in SQLite.
          </p>
        </div>
        <Link
          to="/maintenance"
          className="inline-flex h-10 shrink-0 items-center gap-2 rounded-[10px] bg-[#1463f3] px-4 text-sm font-medium text-white shadow-[0_3px_10px_rgba(20,99,243,0.25)] transition-colors hover:bg-[#0e52d4]"
        >
          <Plus className="h-4 w-4" strokeWidth={2.2} aria-hidden="true" />
          New Complaint
        </Link>
      </div>

      {/* 4 Pastel KPI Cards matching Image 4 */}
      <section aria-label="Complaint summary counts" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <PastelStatCard
          icon={Layers}
          tone="blue"
          label="Total Complaints"
          value={kpiTotal}
        />
        <PastelStatCard
          icon={AlertTriangle}
          tone="rose"
          label="High Priority"
          value={kpiHigh}
        />
        <PastelStatCard
          icon={Clock}
          tone="amber"
          label="In Progress"
          value={kpiInProgress}
        />
        <PastelStatCard
          icon={CheckCircle2}
          tone="green"
          label="Resolved"
          value={kpiResolved}
        />
      </section>

      {/* Split Workspace: Table (Left) + Docked Details Panel (Right on xl+) */}
      <div className="grid items-start gap-5 xl:grid-cols-12">
        <section
          aria-label="Search and filter complaints"
          className={`ops-card overflow-hidden ${
            inspectorOpen && selectedComplaint ? "xl:col-span-8" : "xl:col-span-12"
          }`}
        >
          {/* Compact Inline Toolbar matching Image 4 */}
          <div className="grid gap-2.5 border-b border-[#e3e9f2] p-4 sm:grid-cols-2 lg:flex lg:flex-wrap lg:items-center">
            <div className="relative flex-1 lg:min-w-[200px]">
              <label htmlFor="history-search" className="visually-hidden">
                Search complaints
              </label>
              <Search
                className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#64748b]"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <input
                id="history-search"
                type="search"
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setPage(1);
                }}
                placeholder="Search by complaint or reasoning…"
                className="h-9 w-full rounded-[10px] border border-[#cdd6e5] bg-[#f8fbff] pl-9 pr-3 text-[13px] text-[#0f172a] placeholder:text-[#7c8ca3] focus:border-[#1463f3] focus:bg-white"
              />
            </div>

            <div className="flex items-center gap-2">
              <label htmlFor="history-category" className="visually-hidden">
                Category
              </label>
              <select
                id="history-category"
                value={category}
                onChange={(event) => {
                  setCategory(event.target.value);
                  setPage(1);
                }}
                className="h-9 rounded-[10px] border border-[#cdd6e5] bg-white px-3 text-[13px] text-[#0f172a]"
              >
                <option value="">All Categories</option>
                {CATEGORIES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2">
              <label htmlFor="history-priority" className="visually-hidden">
                Priority
              </label>
              <select
                id="history-priority"
                value={priority}
                onChange={(event) => {
                  setPriority(event.target.value);
                  setPage(1);
                }}
                className="h-9 rounded-[10px] border border-[#cdd6e5] bg-white px-3 text-[13px] text-[#0f172a]"
              >
                <option value="">All Priorities</option>
                {PRIORITIES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2">
              <label htmlFor="history-status" className="visually-hidden">
                Status
              </label>
              <select
                id="history-status"
                value={ticketStatus}
                onChange={(event) => {
                  setTicketStatus(event.target.value);
                  setPage(1);
                }}
                className="h-9 rounded-[10px] border border-[#cdd6e5] bg-white px-3 text-[13px] text-[#0f172a]"
              >
                <option value="">All Status</option>
                {STATUSES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  aria-label="Reset filters"
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border border-[#cdd6e5] bg-white text-[#475569] hover:bg-[#f4f7fc]"
                >
                  <RotateCcw className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          {loading && (
            <div className="p-4">
              <SkeletonTable rows={5} />
            </div>
          )}

          {!loading && error && (
            <div className="p-4">
              <ErrorBanner
                title="Unable to load complaints"
                message={error}
                onRetry={loadComplaints}
              />
            </div>
          )}

          {!loading && !error && visibleComplaints.length === 0 && (
            <div className="p-6">
              <EmptyState
                icon={Search}
                title={
                  hasActiveFilters
                    ? "No complaints match your filters"
                    : "No complaints recorded yet"
                }
                description={
                  hasActiveFilters
                    ? "Try clearing your search term or selecting a different category, priority, or status."
                    : "Submit your first maintenance complaint to start building history."
                }
                action={
                  hasActiveFilters ? (
                    <button
                      type="button"
                      onClick={handleResetFilters}
                      className="inline-flex h-9 items-center rounded-[10px] border border-[#cdd6e5] bg-white px-4 text-sm font-medium text-[#0f172a] hover:bg-[#f4f7fc]"
                    >
                      Clear filters
                    </button>
                  ) : (
                    <Link
                      to="/maintenance"
                      className="inline-flex h-9 items-center rounded-[10px] bg-[#1463f3] px-4 text-sm font-medium text-white hover:bg-[#0e52d4]"
                    >
                      Submit complaint
                    </Link>
                  )
                }
              />
            </div>
          )}

          {!loading && !error && visibleComplaints.length > 0 && (
            <>
              <div
                tabIndex={0}
                role="region"
                aria-label="Maintenance complaint history"
                className="overflow-x-auto"
              >
                <table className="w-full min-w-[700px] border-separate border-spacing-0 text-left text-[13px]">
                  <caption className="visually-hidden">
                    Maintenance complaint history table
                  </caption>
                  <thead className="bg-[#f8fbff] text-[11.5px] font-semibold text-[#64748b]">
                    <tr>
                      <th scope="col" className="border-b border-[#e3e9f2] px-4 py-3">ID</th>
                      <th scope="col" className="border-b border-[#e3e9f2] px-4 py-3">Complaint</th>
                      <th scope="col" className="border-b border-[#e3e9f2] px-3 py-3">Category</th>
                      <th scope="col" className="border-b border-[#e3e9f2] px-3 py-3">Priority</th>
                      <th scope="col" className="border-b border-[#e3e9f2] px-3 py-3">Status</th>
                      <th scope="col" className="border-b border-[#e3e9f2] px-3 py-3">Method</th>
                      <th scope="col" className="border-b border-[#e3e9f2] px-3 py-3">Created At</th>
                      <th scope="col" className="border-b border-[#e3e9f2] px-4 py-3 text-right">
                        View
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e3e9f2]">
                    {pagedComplaints.map((item) => {
                      const isSelected = selectedComplaint?.id === item.id;
                      return (
                        <tr
                          key={item.id}
                          onClick={() => handleSelectRow(item)}
                          className={`cursor-pointer transition-colors ${
                            isSelected ? "bg-[#edf4ff]" : "hover:bg-[#f6f9ff]"
                          }`}
                        >
                          <td className="px-4 py-3 font-mono text-[11.5px] font-medium text-[#334155]">
                            #{shortenId(item.id).slice(0, 6)}
                          </td>
                          <th
                            scope="row"
                            className="max-w-[230px] px-4 py-3 font-medium text-[#0f172a]"
                          >
                            <p className="line-clamp-2 text-[13px] leading-snug">
                              {item.complaint}
                            </p>
                          </th>
                          <td className="px-3 py-3">
                            <CategoryBadge category={item.category} />
                          </td>
                          <td className="px-3 py-3">
                            <PriorityBadge priority={item.priority} />
                          </td>
                          <td className="px-3 py-3">
                            <TicketStatusBadge status={item.status} />
                          </td>
                          <td className="px-3 py-3">
                            <MethodBadge method={item.classification_method} compact />
                          </td>
                          <td className="whitespace-nowrap px-3 py-3 text-[11.5px] tabular-nums text-[#64748b]">
                            {formatTimestamp(item.created_at)}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedComplaint(item);
                                setDrawerComplaint(item);
                              }}
                              aria-label={`View details for complaint ${shortenId(item.id)}`}
                              className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[#1463f3] hover:bg-[#dceaff]"
                            >
                              <ArrowRight className="h-4 w-4" aria-hidden="true" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Clean Footer Pagination matching Image 4 */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#e3e9f2] px-4 py-3 text-[12.5px] text-[#64748b]">
                <p className="tabular-nums">
                  Showing {(safePage - 1) * PAGE_SIZE + 1}–
                  {Math.min(safePage * PAGE_SIZE, visibleComplaints.length)} of{" "}
                  {visibleComplaints.length}{" "}
                  {visibleComplaints.length === 1 ? "complaint" : "complaints"}
                </p>

                {totalPages > 1 && (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={safePage === 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      aria-label="Previous page"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#cdd6e5] bg-white text-[#334155] hover:bg-[#f4f7fc] disabled:opacity-40"
                    >
                      <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                    </button>
                    {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => setPage(p)}
                        className={`inline-flex h-8 min-w-8 items-center justify-center rounded-lg px-2 text-xs font-semibold ${
                          p === safePage
                            ? "bg-[#1463f3] text-white"
                            : "border border-[#cdd6e5] bg-white text-[#334155] hover:bg-[#f4f7fc]"
                        }`}
                      >
                        {p}
                      </button>
                    ))}
                    <button
                      type="button"
                      disabled={safePage === totalPages}
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                      aria-label="Next page"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#cdd6e5] bg-white text-[#334155] hover:bg-[#f4f7fc] disabled:opacity-40"
                    >
                      <ChevronRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                )}
              </div>
            </>
          )}
        </section>

        {/* Right Docked Complaint Details Panel on xl+ matching Image 4 */}
        {inspectorOpen && selectedComplaint && (
          <aside
            aria-label="Selected complaint details"
            className="ops-card hidden flex-col p-5 xl:col-span-4 xl:flex"
          >
            <div className="flex items-center justify-between border-b border-[#e3e9f2] pb-3.5">
              <h2 className="text-[16px] font-bold text-[#0f172a]">
                Complaint Details
              </h2>
              <button
                type="button"
                onClick={() => setInspectorOpen(false)}
                aria-label="Close complaint inspector"
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[#64748b] hover:bg-[#f1f5fb] hover:text-[#0f172a]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-md bg-[#f1f5fb] px-2.5 py-1 font-mono text-[12px] font-semibold text-[#0f172a]">
                  #{shortenId(selectedComplaint.id).slice(0, 6)}
                </span>
                <TicketStatusBadge status={selectedComplaint.status} />
              </div>

              <div>
                <p className="text-[14px] font-semibold leading-snug text-[#0f172a]">
                  {selectedComplaint.complaint}
                </p>
                <p className="mt-1.5 flex items-center gap-1.5 text-[12px] tabular-nums text-[#64748b]">
                  <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                  {formatTimestamp(selectedComplaint.created_at)}
                </p>
              </div>

              {/* AI Classification Tinted Card matching Image 4 */}
              <div className="rounded-[12px] border border-[#dce7fb] bg-[#f4f8ff] p-4">
                <p className="flex items-center gap-1.5 text-[13px] font-bold text-[#0f172a]">
                  <Sparkles className="h-4 w-4 text-[#1463f3]" aria-hidden="true" />
                  AI Classification
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <div>
                    <p className="mb-1 text-[10.5px] font-medium text-[#64748b]">Category</p>
                    <CategoryBadge category={selectedComplaint.category} />
                  </div>
                  <div>
                    <p className="mb-1 text-[10.5px] font-medium text-[#64748b]">Priority</p>
                    <PriorityBadge priority={selectedComplaint.priority} />
                  </div>
                  <div>
                    <p className="mb-1 text-[10.5px] font-medium text-[#64748b]">Method</p>
                    <MethodBadge method={selectedComplaint.classification_method} compact />
                  </div>
                </div>
              </div>

              {/* AI Reasoning Box */}
              <div>
                <p className="flex items-center gap-1.5 text-[13px] font-bold text-[#0f172a]">
                  <Brain className="h-4 w-4 text-[#1463f3]" aria-hidden="true" />
                  AI Reasoning
                </p>
                <p className="mt-2 rounded-[10px] border border-[#e3e9f2] bg-[#f8fafc] p-3.5 text-[13px] leading-relaxed text-[#334155]">
                  {selectedComplaint.reasoning}
                </p>
              </div>

              <dl className="space-y-2.5 border-t border-[#e3e9f2] pt-3.5 text-[12px]">
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-[#64748b]">Provider status</dt>
                  <dd>
                    <StatusBadge status={selectedComplaint.provider_status} />
                  </dd>
                </div>
                {selectedComplaint.fallback_reason && (
                  <div className="flex items-start justify-between gap-2">
                    <dt className="text-[#64748b]">Fallback reason</dt>
                    <dd className="text-right text-[#b45309]">
                      {formatFallbackReason(selectedComplaint.fallback_reason)}
                    </dd>
                  </div>
                )}
                <div>
                  <dt className="text-[#64748b]">Full Record UUID</dt>
                  <dd className="mt-0.5 break-all font-mono text-[11px] text-[#334155]">
                    {selectedComplaint.id}
                  </dd>
                </div>
              </dl>

              <p className="rounded-[10px] border border-[#e3e9f2] bg-[#f8fbff] px-3 py-2 text-[11.5px] leading-snug text-[#64748b]">
                Persisted as an immutable Task 1 intake record in SQLite (status updates are not exposed in this API version).
              </p>
            </div>
          </aside>
        )}
      </div>

      {/* Slide-over modal drawer when clicking View or on < xl screens */}
      <ComplaintDetailModal
        complaint={drawerComplaint}
        onClose={() => setDrawerComplaint(null)}
      />
    </div>
  );
}
