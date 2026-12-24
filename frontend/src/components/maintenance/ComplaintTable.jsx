import { Eye } from "lucide-react";
import {
  CategoryBadge,
  MethodBadge,
  PriorityBadge,
  TicketStatusBadge,
} from "./ComplaintBadges";
import { formatTimestamp, shortenId } from "../../utils/formatters";

export default function ComplaintTable({
  complaints,
  caption = "Maintenance complaint history",
  onSelectComplaint,
}) {
  return (
    <div
      tabIndex={0}
      role="region"
      aria-label={caption}
      className="ops-card overflow-x-auto"
    >
      <table className="w-full min-w-[780px] border-separate border-spacing-0 text-left text-sm">
        <caption className="visually-hidden">{caption}</caption>
        <thead className="sticky top-0 z-10 bg-[#f7f8fa] text-xs font-medium text-[var(--text-secondary)]">
          <tr>
            <th scope="col" className="border-b border-[var(--border-subtle)] px-5 py-3">
              Complaint
            </th>
            <th scope="col" className="border-b border-[var(--border-subtle)] px-4 py-3">
              Category
            </th>
            <th scope="col" className="border-b border-[var(--border-subtle)] px-4 py-3">
              Priority
            </th>
            <th scope="col" className="border-b border-[var(--border-subtle)] px-4 py-3">
              Status
            </th>
            <th scope="col" className="border-b border-[var(--border-subtle)] px-4 py-3">
              Method
            </th>
            <th scope="col" className="border-b border-[var(--border-subtle)] px-4 py-3">
              Submitted
            </th>
            {onSelectComplaint && (
              <th scope="col" className="border-b border-[var(--border-subtle)] px-5 py-3 text-right">
                Details
              </th>
            )}
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--border-subtle)]">
          {complaints.map((item) => (
            <tr
              key={item.id}
              className="transition-colors hover:bg-[#f7f8fa]"
            >
              <th scope="row" className="max-w-xs px-5 py-3.5 font-normal text-[var(--text-primary)]">
                <p className="line-clamp-2 text-[13px] font-medium leading-snug text-[var(--text-primary)]">
                  {item.complaint}
                </p>
                <p className="mt-0.5 font-mono text-[11px] text-[var(--text-muted)]">
                  {shortenId(item.id)}
                </p>
              </th>
              <td className="px-4 py-3.5">
                <CategoryBadge category={item.category} />
              </td>
              <td className="px-4 py-3.5">
                <PriorityBadge priority={item.priority} />
              </td>
              <td className="px-4 py-3.5">
                <TicketStatusBadge status={item.status} />
              </td>
              <td className="px-4 py-3.5">
                <MethodBadge method={item.classification_method} />
              </td>
              <td className="whitespace-nowrap px-4 py-3.5 text-xs tabular-nums text-[var(--text-secondary)]">
                {formatTimestamp(item.created_at)}
              </td>
              {onSelectComplaint && (
                <td className="px-5 py-3.5 text-right">
                  <button
                    type="button"
                    onClick={() => onSelectComplaint(item)}
                    aria-label={`View details for complaint ${shortenId(item.id)}`}
                    className="inline-flex h-8 items-center gap-1.5 rounded-[var(--radius-control)] border border-[var(--border-subtle)] bg-white px-2.5 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
                  >
                    <Eye className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                    View
                  </button>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
