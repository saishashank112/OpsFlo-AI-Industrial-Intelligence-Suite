import { CheckCircle2, Info } from "lucide-react";
import {
  CategoryBadge,
  MethodBadge,
  PriorityBadge,
  TicketStatusBadge,
} from "./ComplaintBadges";
import StatusBadge from "../common/StatusBadge";
import { formatFallbackReason, formatTimestamp } from "../../utils/formatters";

export default function ComplaintResultCard({ result }) {
  if (!result) return null;

  const isFallback = result.classification_method === "deterministic_fallback";
  const reasonLabel = formatFallbackReason(result.fallback_reason);

  return (
    <section
      aria-labelledby="result-heading"
      className="ops-card ops-enter p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
        <div className="flex items-center gap-2">
          <CheckCircle2 className="h-[18px] w-[18px] text-[#0f766e]" strokeWidth={1.75} aria-hidden="true" />
          <h2 id="result-heading" className="text-[15px] font-semibold text-[var(--text-primary)]">
            Classification Result
          </h2>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <MethodBadge method={result.classification_method} />
          <TicketStatusBadge status={result.status} />
        </div>
      </div>

      {isFallback && (
        <div className="mt-4 flex items-start gap-2.5 rounded-[var(--radius-control)] border border-[var(--amber-border)] bg-[var(--amber-soft)] px-4 py-3 text-sm text-[#78350f]">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#b45309]" strokeWidth={1.75} aria-hidden="true" />
          <p>
            Classified by the <strong>deterministic rule-based fallback</strong> (not a
            live LLM){reasonLabel ? `: ${reasonLabel}.` : "."}
          </p>
        </div>
      )}

      <div className="mt-5">
        <p className="text-xs font-medium text-[var(--text-muted)]">Original complaint</p>
        <p className="mt-1.5 rounded-[var(--radius-control)] border border-[var(--border-subtle)] bg-[var(--bg-app)] px-4 py-3 text-sm leading-relaxed text-[var(--text-primary)]">
          {result.complaint}
        </p>
      </div>

      <dl className="mt-5 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
        <div className="rounded-[var(--radius-control)] border border-[var(--border-subtle)] p-4">
          <dt className="text-xs font-medium text-[var(--text-muted)]">Category</dt>
          <dd className="mt-2">
            <CategoryBadge category={result.category} />
          </dd>
        </div>

        <div className="rounded-[var(--radius-control)] border border-[var(--border-subtle)] p-4">
          <dt className="text-xs font-medium text-[var(--text-muted)]">Priority</dt>
          <dd className="mt-2">
            <PriorityBadge priority={result.priority} />
          </dd>
        </div>

        <div className="rounded-[var(--radius-control)] border border-[var(--border-subtle)] p-4">
          <dt className="text-xs font-medium text-[var(--text-muted)]">Provider status</dt>
          <dd className="mt-2">
            <StatusBadge status={result.provider_status} />
          </dd>
        </div>

        <div className="rounded-[var(--radius-control)] border border-[var(--border-subtle)] p-4 sm:col-span-2 lg:col-span-3">
          <dt className="text-xs font-medium text-[var(--text-muted)]">Reasoning</dt>
          <dd className="mt-1.5 text-sm leading-relaxed text-[var(--text-secondary)]">
            {result.reasoning}
          </dd>
        </div>

        <div className="rounded-[var(--radius-control)] border border-[var(--border-subtle)] p-4 sm:col-span-2">
          <dt className="text-xs font-medium text-[var(--text-muted)]">Complaint ID</dt>
          <dd className="mt-1 break-all font-mono text-xs text-[var(--text-primary)]">
            {result.id}
          </dd>
        </div>

        <div className="rounded-[var(--radius-control)] border border-[var(--border-subtle)] p-4">
          <dt className="text-xs font-medium text-[var(--text-muted)]">Submitted at</dt>
          <dd className="mt-1 text-sm tabular-nums text-[var(--text-secondary)]">
            {formatTimestamp(result.created_at)}
          </dd>
        </div>

        {result.fallback_reason && (
          <div className="rounded-[var(--radius-control)] border border-[var(--border-subtle)] p-4 sm:col-span-2 lg:col-span-3">
            <dt className="text-xs font-medium text-[var(--text-muted)]">Fallback reason</dt>
            <dd className="mt-1 text-sm text-[var(--text-primary)]">
              {reasonLabel}{" "}
              <code className="ml-1 rounded bg-[var(--bg-subtle)] px-1.5 py-0.5 text-xs text-[var(--text-secondary)]">
                {result.fallback_reason}
              </code>
            </dd>
          </div>
        )}
      </dl>
    </section>
  );
}
