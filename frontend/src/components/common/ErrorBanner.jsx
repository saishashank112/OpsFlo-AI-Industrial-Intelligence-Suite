import { AlertCircle, RefreshCw } from "lucide-react";

export default function ErrorBanner({ title = "Something went wrong", message, onRetry }) {
  return (
    <div
      role="alert"
      className="flex flex-col gap-3 rounded-[var(--radius-card)] border border-[var(--danger-border)] bg-[var(--danger-soft)] p-4 text-sm text-[#7f1d1d] sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex items-start gap-2.5">
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#b91c1c]" strokeWidth={1.75} aria-hidden="true" />
        <div>
          <p className="font-semibold text-[#7f1d1d]">{title}</p>
          {message && <p className="mt-0.5 text-[13px] text-[#991b1b]">{message}</p>}
        </div>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex h-8 shrink-0 items-center justify-center gap-1.5 rounded-[var(--radius-control)] border border-[#fca5a5] bg-white px-3 text-xs font-medium text-[#991b1b] transition-colors hover:bg-[#fee2e2]"
        >
          <RefreshCw className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
          Retry
        </button>
      )}
    </div>
  );
}
