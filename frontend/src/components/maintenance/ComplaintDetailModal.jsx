import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import {
  CategoryBadge,
  MethodBadge,
  PriorityBadge,
  TicketStatusBadge,
} from "./ComplaintBadges";
import StatusBadge from "../common/StatusBadge";
import { formatFallbackReason, formatTimestamp } from "../../utils/formatters";

export default function ComplaintDetailModal({ complaint, onClose }) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (complaint) {
      if (typeof dialog.showModal === "function" && !dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [complaint]);

  if (!complaint) return null;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="complaint-detail-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === dialogRef.current) onClose();
      }}
      className="fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-dvh w-[min(100vw,30rem)] border-l border-[var(--border-subtle)] bg-white p-0 text-[var(--text-primary)] shadow-[var(--shadow-md)] backdrop:bg-[#0d1526]/35"
    >
      <div className="flex h-full flex-col">
        <div className="flex h-14 shrink-0 items-center justify-between border-b border-[var(--border-subtle)] px-6">
          <h2 id="complaint-detail-title" className="text-[15px] font-semibold text-[var(--text-primary)]">
            Complaint Details
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-control)] text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
            aria-label="Close complaint details"
          >
            <X className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>

        <div className="ops-scroll min-h-0 flex-1 space-y-6 overflow-y-auto p-6">
          <div className="flex flex-wrap gap-2">
            <CategoryBadge category={complaint.category} />
            <PriorityBadge priority={complaint.priority} />
            <TicketStatusBadge status={complaint.status} />
            <MethodBadge method={complaint.classification_method} />
          </div>

          <div>
            <p className="text-xs font-medium text-[var(--text-muted)]">Original complaint</p>
            <p className="mt-1.5 rounded-[var(--radius-control)] border border-[var(--border-subtle)] bg-[var(--bg-app)] p-4 text-sm leading-relaxed text-[var(--text-primary)]">
              {complaint.complaint}
            </p>
          </div>

          <div>
            <p className="text-xs font-medium text-[var(--text-muted)]">Reasoning</p>
            <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-secondary)]">
              {complaint.reasoning}
            </p>
          </div>

          <dl className="space-y-4 border-t border-[var(--border-subtle)] pt-5 text-sm">
            <div>
              <dt className="text-xs font-medium text-[var(--text-muted)]">Complaint ID</dt>
              <dd className="mt-1 break-all font-mono text-xs text-[var(--text-primary)]">
                {complaint.id}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-[var(--text-muted)]">Provider status</dt>
              <dd className="mt-1.5">
                <StatusBadge status={complaint.provider_status} />
              </dd>
            </div>
            {complaint.fallback_reason && (
              <div>
                <dt className="text-xs font-medium text-[var(--text-muted)]">Fallback reason</dt>
                <dd className="mt-1 text-sm text-[var(--text-primary)]">
                  {formatFallbackReason(complaint.fallback_reason)}{" "}
                  <code className="ml-1 rounded bg-[var(--bg-subtle)] px-1.5 py-0.5 text-xs text-[var(--text-secondary)]">
                    {complaint.fallback_reason}
                  </code>
                </dd>
              </div>
            )}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <dt className="text-xs font-medium text-[var(--text-muted)]">Created at</dt>
                <dd className="mt-1 text-xs tabular-nums text-[var(--text-secondary)]">
                  {formatTimestamp(complaint.created_at)}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-[var(--text-muted)]">Updated at</dt>
                <dd className="mt-1 text-xs tabular-nums text-[var(--text-secondary)]">
                  {formatTimestamp(complaint.updated_at)}
                </dd>
              </div>
            </div>
          </dl>
        </div>

        <div className="flex shrink-0 justify-end border-t border-[var(--border-subtle)] bg-[var(--bg-app)] px-6 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 items-center rounded-[var(--radius-control)] border border-[var(--border-strong)] bg-white px-4 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
          >
            Close
          </button>
        </div>
      </div>
    </dialog>
  );
}
