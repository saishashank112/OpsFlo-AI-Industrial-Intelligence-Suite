import { useCallback, useEffect, useRef, useState } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Brain,
  Calendar,
  Clock,
  Cpu,
  FileText,
  Info,
  Layers,
  Loader2,
  RotateCcw,
  Sparkles,
  Tag,
} from "lucide-react";
import { Link } from "react-router-dom";
import ErrorBanner from "../components/common/ErrorBanner";
import Button from "../components/common/Button";
import StatusBadge from "../components/common/StatusBadge";
import {
  CategoryBadge,
  MethodBadge,
  PriorityBadge,
} from "../components/maintenance/ComplaintBadges";
import { fetchComplaints, submitComplaint } from "../services/maintenanceService";
import { extractApiError } from "../services/api";
import {
  formatFallbackReason,
  formatTimestamp,
  shortenId,
} from "../utils/formatters";
import { useToast } from "../context/ToastContext";

const MIN_LENGTH = 5;
const MAX_LENGTH = 2000;

const EXAMPLE_COMPLAINTS = [
  {
    label: "Motor is overheating",
    text: "The conveyor motor is overheating after 20-30 minutes of operation and there is an unusual burning smell near the housing.",
  },
  {
    label: "Panel breaker keeps tripping",
    text: "Main breaker tripped twice with faint smoke inside control panel B.",
  },
  {
    label: "Sensor not responding",
    text: "Proximity sensor signal is flickering and giving inconsistent readings on Line-2.",
  },
];

const PRIORITY_TILE = {
  High: { bg: "bg-[#ffeef0] border-[#fcc9ce]", icon: "text-[#d92d3a]" },
  Medium: { bg: "bg-[#fff5e3] border-[#fbdba7]", icon: "text-[#d97706]" },
  Low: { bg: "bg-[#e8f8ee] border-[#b3e5c5]", icon: "text-[#15803d]" },
};

const CATEGORY_TILE = {
  Mechanical: { bg: "bg-[#f3efff] border-[#ddd6fe]", icon: "text-[#6d28d9]" },
  Electrical: { bg: "bg-[#edf4ff] border-[#c6dcff]", icon: "text-[#1463f3]" },
  Sensor: { bg: "bg-[#e7f8f6] border-[#99e5dc]", icon: "text-[#0f766e]" },
  Unknown: { bg: "bg-[#fff5e3] border-[#fbdba7]", icon: "text-[#b45309]" },
};

export default function MaintenanceAgent() {
  const { showToast } = useToast();
  const textareaRef = useRef(null);
  const [complaint, setComplaint] = useState("");
  const [validationError, setValidationError] = useState("");
  const [apiError, setApiError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const [recentAnalyses, setRecentAnalyses] = useState([]);
  const [loadingRecent, setLoadingRecent] = useState(true);

  const loadRecent = useCallback(async () => {
    try {
      const data = await fetchComplaints();
      setRecentAnalyses(Array.isArray(data) ? data.slice(0, 5) : []);
    } catch {
      setRecentAnalyses([]);
    } finally {
      setLoadingRecent(false);
    }
  }, []);

  useEffect(() => {
    document.title = "Maintenance Agent | OpsFlo AI";
    loadRecent();
  }, [loadRecent]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setApiError("");

    const trimmed = complaint.trim();
    if (trimmed.length < MIN_LENGTH) {
      setValidationError(
        `Please describe the issue using at least ${MIN_LENGTH} non-whitespace characters.`
      );
      return;
    }
    if (trimmed.length > MAX_LENGTH) {
      setValidationError(`Complaint must not exceed ${MAX_LENGTH} characters.`);
      return;
    }

    setValidationError("");
    setSubmitting(true);
    try {
      const response = await submitComplaint(trimmed);
      if (
        !response ||
        !response.id ||
        !response.category ||
        !response.priority ||
        !response.classification_method
      ) {
        setApiError(
          "Received an unexpected response format from the server. Please verify the API service."
        );
        return;
      }
      setResult(response);
      setComplaint("");
      showToast({
        title: `Classified as ${response.category} (${response.priority})`,
        description:
          response.classification_method === "llm"
            ? "Saved to SQLite via live LLM validation."
            : "Saved to SQLite via deterministic fallback.",
        tone: "success",
      });
      loadRecent();
    } catch (err) {
      const msg = extractApiError(err);
      setApiError(msg);
      showToast({ title: "Classification failed", description: msg, tone: "error" });
    } finally {
      setSubmitting(false);
    }
  };

  const handleAnalyzeAnother = () => {
    setResult(null);
    setComplaint("");
    setValidationError("");
    setApiError("");
    textareaRef.current?.focus();
  };

  const isFallback = result?.classification_method === "deterministic_fallback";
  const reasonLabel = formatFallbackReason(result?.fallback_reason);
  const catTile = CATEGORY_TILE[result?.category] || CATEGORY_TILE.Unknown;
  const priTile = PRIORITY_TILE[result?.priority] || PRIORITY_TILE.Medium;

  return (
    <div className="space-y-6">
      {/* Page Header matching Image 3 */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex items-start gap-3">
          <span className="mt-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-[#edf4ff] text-[#1463f3]">
            <Sparkles className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
          </span>
          <div>
            <h1
              id="main-heading"
              tabIndex={-1}
              className="text-[28px] font-bold leading-tight tracking-[-0.025em] text-[#0f172a] focus:outline-none"
            >
              Intelligent Maintenance Agent
            </h1>
            <p className="mt-0.5 text-sm text-[#475569]">
              Convert raw equipment complaints into structured, actionable maintenance insights.
            </p>
          </div>
        </div>
      </div>

      {/* 2-Column Hero Workspace matching Image 3 */}
      <div className="grid gap-5 lg:grid-cols-2">
        {/* Left: Submit a Maintenance Complaint */}
        <form
          onSubmit={handleSubmit}
          noValidate
          className="ops-card flex flex-col justify-between p-6"
        >
          <div>
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-[9px] bg-[#edf4ff] text-[#1463f3]">
                <FileText className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
              </span>
              <h2 className="text-[16px] font-bold text-[#0f172a]">
                Submit a Maintenance Complaint
              </h2>
            </div>
            <p id="complaint-hint" className="mt-1.5 text-[13px] text-[#64748b]">
              Describe the observed issue, symptom, or abnormal equipment behavior.
            </p>

            <label htmlFor="complaint-input" className="visually-hidden">
              Maintenance Complaint Description
            </label>
            <textarea
              ref={textareaRef}
              id="complaint-input"
              value={complaint}
              onChange={(event) => {
                setComplaint(event.target.value);
                if (validationError) setValidationError("");
              }}
              rows={6}
              maxLength={MAX_LENGTH}
              aria-describedby={
                validationError ? "complaint-hint complaint-error" : "complaint-hint"
              }
              aria-invalid={validationError ? "true" : undefined}
              placeholder="Example: The conveyor belt has suddenly stopped and the motor is making an unusual grinding noise."
              className="mt-4 w-full resize-y rounded-[12px] border border-[#cdd6e5] bg-[#fbfdff] px-4 py-3 text-[13.5px] leading-relaxed text-[#0f172a] placeholder:text-[#94a3b8] transition-colors focus:border-[#1463f3] focus:bg-white"
            />

            <div className="mt-1.5 flex items-center justify-between gap-2">
              {validationError ? (
                <p
                  id="complaint-error"
                  role="alert"
                  className="text-xs font-medium text-[#d92d3a]"
                >
                  {validationError}
                </p>
              ) : (
                <span />
              )}
              <p className="font-mono text-[11.5px] tabular-nums text-[#64748b]">
                {complaint.length} / {MAX_LENGTH} characters
              </p>
            </div>

            <div className="mt-4">
              <p className="text-[12px] font-semibold text-[#334155]">
                Examples (click to try)
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {EXAMPLE_COMPLAINTS.map((sample) => (
                  <button
                    key={sample.label}
                    type="button"
                    disabled={submitting}
                    onClick={() => {
                      setComplaint(sample.text);
                      setValidationError("");
                    }}
                    className="rounded-full border border-[#d7e5fb] bg-[#f4f8ff] px-3 py-1.5 text-[12px] font-medium text-[#334155] transition-colors hover:border-[#1463f3] hover:bg-[#edf4ff] hover:text-[#1463f3] disabled:opacity-60"
                  >
                    {sample.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-6 space-y-3">
            {apiError && (
              <ErrorBanner title="Classification request failed" message={apiError} />
            )}

            <Button
              type="submit"
              disabled={submitting}
              size="lg"
              className="w-full"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Analyzing complaint…
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                  Analyze Complaint
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </>
              )}
            </Button>
          </div>
        </form>

        {/* Right: AI Analysis Result matching Image 3 */}
        <section
          aria-labelledby="result-heading"
          className="ops-card flex flex-col justify-between p-6"
        >
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-[9px] bg-[#edf4ff] text-[#1463f3]">
                  <Layers className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                </span>
                <h2 id="result-heading" className="text-[16px] font-bold text-[#0f172a]">
                  {result ? "Classification Result" : "AI Analysis Result"}
                </h2>
              </div>

              {result ? (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#b3e5c5] bg-[#e8f8ee] px-3 py-0.5 text-[11.5px] font-semibold text-[#15803d]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#15803d]" aria-hidden="true" />
                  Completed
                </span>
              ) : (
                <span className="rounded-full border border-[#e3e9f2] bg-[#f4f7fc] px-3 py-0.5 text-[11.5px] font-medium text-[#64748b]">
                  Awaiting input
                </span>
              )}
            </div>

            {!result ? (
              <div className="mt-6 flex flex-col items-center justify-center rounded-[14px] border border-dashed border-[#cdd6e5] bg-[#f8fbff] px-6 py-14 text-center">
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#edf4ff] text-[#1463f3]">
                  <Sparkles className="h-5 w-5" aria-hidden="true" />
                </span>
                <p className="mt-4 text-[14.5px] font-semibold text-[#0f172a]">
                  Ready to classify a complaint
                </p>
                <p className="mt-1.5 max-w-xs text-[13px] leading-relaxed text-[#64748b]">
                  Enter a maintenance issue on the left to generate a validated category,
                  priority, reasoning, and SQLite record.
                </p>
              </div>
            ) : (
              <div className="mt-5 space-y-4 ops-enter">
                {isFallback && (
                  <div className="flex items-start gap-2.5 rounded-[10px] border border-[#fbdba7] bg-[#fff5e3] px-3.5 py-2.5 text-[12.5px] text-[#92400e]">
                    <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#d97706]" aria-hidden="true" />
                    <p>
                      Classified by the <strong>deterministic rule-based fallback</strong> (not a
                      live LLM){reasonLabel ? `: ${reasonLabel}.` : "."}
                    </p>
                  </div>
                )}

                {/* 3 Pastel Result Tiles */}
                <div className="grid grid-cols-3 gap-3">
                  <div className={`rounded-[12px] border p-3.5 ${catTile.bg}`}>
                    <div className="flex items-center gap-1.5 text-[11.5px] font-medium text-[#475569]">
                      <Tag className={`h-3.5 w-3.5 ${catTile.icon}`} aria-hidden="true" />
                      Category
                    </div>
                    <p className="mt-1.5 text-[16px] font-bold text-[#0f172a]">
                      {result.category}
                    </p>
                  </div>

                  <div className={`rounded-[12px] border p-3.5 ${priTile.bg}`}>
                    <div className="flex items-center gap-1.5 text-[11.5px] font-medium text-[#475569]">
                      <AlertTriangle className={`h-3.5 w-3.5 ${priTile.icon}`} aria-hidden="true" />
                      Priority
                    </div>
                    <p className="mt-1.5 text-[16px] font-bold text-[#0f172a]">
                      {result.priority}
                    </p>
                  </div>

                  <div className="rounded-[12px] border border-[#c6dcff] bg-[#edf4ff] p-3.5">
                    <div className="flex items-center gap-1.5 text-[11.5px] font-medium text-[#475569]">
                      <Activity className="h-3.5 w-3.5 text-[#1463f3]" aria-hidden="true" />
                      Status
                    </div>
                    <p className="mt-1.5 text-[16px] font-bold text-[#0f172a]">
                      {result.status}
                    </p>
                  </div>
                </div>

                {/* AI Reasoning Box */}
                <div className="rounded-[12px] border border-[#e3e9f2] bg-[#f7faff] p-4">
                  <p className="flex items-center gap-1.5 text-[12.5px] font-bold text-[#0f172a]">
                    <Brain className="h-4 w-4 text-[#1463f3]" aria-hidden="true" />
                    AI Reasoning
                  </p>
                  <p className="mt-1.5 text-[13px] leading-relaxed text-[#334155]">
                    {result.reasoning}
                  </p>
                </div>

                {/* Metadata row */}
                <dl className="grid gap-3 border-t border-[#e3e9f2] pt-3.5 sm:grid-cols-2">
                  <div>
                    <dt className="flex items-center gap-1.5 text-[11.5px] font-medium text-[#64748b]">
                      <Cpu className="h-3.5 w-3.5" aria-hidden="true" />
                      Classification Method
                    </dt>
                    <dd className="mt-1.5 flex flex-wrap items-center gap-2">
                      <MethodBadge method={result.classification_method} />
                      <StatusBadge status={result.provider_status} />
                    </dd>
                  </div>

                  <div>
                    <dt className="flex items-center gap-1.5 text-[11.5px] font-medium text-[#64748b]">
                      <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                      Processed At
                    </dt>
                    <dd className="mt-1.5 text-[13px] font-medium tabular-nums text-[#0f172a]">
                      {formatTimestamp(result.created_at)}
                    </dd>
                  </div>

                  <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-2 text-[11.5px] text-[#64748b]">
                    <span>
                      Record ID:{" "}
                      <code className="break-all rounded bg-[#f1f5fb] px-1.5 py-0.5 font-mono text-[#0f172a]">
                        {result.id}
                      </code>
                    </span>
                    {result.fallback_reason && (
                      <span>
                        Fallback:{" "}
                        <code className="rounded bg-[#fff5e3] px-1.5 py-0.5 font-mono text-[#b45309]">
                          {result.fallback_reason}
                        </code>
                      </span>
                    )}
                  </div>
                </dl>
              </div>
            )}
          </div>

          {result && (
            <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <Link
                to="/history"
                className="inline-flex h-10 items-center justify-center gap-2 rounded-[10px] bg-[#1463f3] px-4 text-sm font-medium text-white shadow-[0_2px_6px_rgba(20,99,243,0.22)] transition-colors hover:bg-[#0e52d4]"
              >
                View in History
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Button variant="secondary" onClick={handleAnalyzeAnother}>
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                Analyze Another
              </Button>
            </div>
          )}
        </section>
      </div>

      {/* Bottom Recent Analyses Table matching Image 3 */}
      <section className="ops-card overflow-hidden">
        <div className="flex items-center justify-between border-b border-[#e3e9f2] px-5 py-4">
          <h2 className="flex items-center gap-2 text-[15px] font-bold text-[#0f172a]">
            <Clock className="h-4 w-4 text-[#1463f3]" aria-hidden="true" />
            Recent Analyses
          </h2>
          <Link
            to="/history"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#1463f3] hover:text-[#0e52d4]"
          >
            View All
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        {loadingRecent ? (
          <p className="px-5 py-6 text-center text-sm text-[#64748b]">
            Loading recent analyses…
          </p>
        ) : recentAnalyses.length === 0 ? (
          <p className="px-5 py-6 text-center text-sm text-[#64748b]">
            No analyzed complaints recorded yet. Submit your first complaint above.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-[13px]">
              <thead className="bg-[#f8fbff] text-[11.5px] font-medium text-[#64748b]">
                <tr>
                  <th scope="col" className="px-5 py-2.5">#</th>
                  <th scope="col" className="px-4 py-2.5">Complaint</th>
                  <th scope="col" className="px-4 py-2.5">Category</th>
                  <th scope="col" className="px-4 py-2.5">Priority</th>
                  <th scope="col" className="px-4 py-2.5">Method</th>
                  <th scope="col" className="px-4 py-2.5">Analyzed At</th>
                  <th scope="col" className="px-5 py-2.5 text-right">Inspect</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e3e9f2]">
                {recentAnalyses.map((item) => (
                  <tr
                    key={item.id}
                    onClick={() => setResult(item)}
                    className={`cursor-pointer transition-colors hover:bg-[#f4f8ff] ${
                      result?.id === item.id ? "bg-[#edf4ff]" : ""
                    }`}
                  >
                    <td className="px-5 py-3 font-mono text-[11.5px] text-[#64748b]">
                      #{shortenId(item.id).slice(0, 6)}
                    </td>
                    <td className="max-w-[280px] truncate px-4 py-3 font-medium text-[#0f172a]">
                      {item.complaint}
                    </td>
                    <td className="px-4 py-3">
                      <CategoryBadge category={item.category} />
                    </td>
                    <td className="px-4 py-3">
                      <PriorityBadge priority={item.priority} />
                    </td>
                    <td className="px-4 py-3">
                      <MethodBadge method={item.classification_method} compact />
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-[12px] tabular-nums text-[#64748b]">
                      {formatTimestamp(item.created_at)}
                    </td>
                    <td className="px-5 py-3 text-right">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setResult(item);
                        }}
                        aria-label={`Inspect complaint ${shortenId(item.id)}`}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[#1463f3] hover:bg-[#dceaff]"
                      >
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
