export function SkeletonCards({ count = 4 }) {
  return (
    <div
      role="status"
      aria-label="Loading metrics"
      className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
    >
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="ops-card p-5">
          <div className="ops-skeleton h-3 w-24" />
          <div className="ops-skeleton mt-3 h-7 w-16" />
          <div className="ops-skeleton mt-2.5 h-3 w-32" />
        </div>
      ))}
    </div>
  );
}

export function SkeletonTable({ rows = 4 }) {
  return (
    <div role="status" aria-label="Loading records" className="ops-card overflow-hidden">
      <div className="border-b border-[var(--border-subtle)] bg-[#f7f8fa] px-5 py-3">
        <div className="ops-skeleton h-3 w-48" />
      </div>
      <div className="divide-y divide-[var(--border-subtle)]">
        {Array.from({ length: rows }).map((_, idx) => (
          <div key={idx} className="flex items-center justify-between gap-4 px-5 py-4">
            <div className="flex-1 space-y-2">
              <div className="ops-skeleton h-3.5 w-2/3" />
              <div className="ops-skeleton h-2.5 w-24" />
            </div>
            <div className="ops-skeleton h-5 w-20" />
            <div className="ops-skeleton hidden h-5 w-16 sm:block" />
            <div className="ops-skeleton hidden h-5 w-20 md:block" />
          </div>
        ))}
      </div>
    </div>
  );
}
