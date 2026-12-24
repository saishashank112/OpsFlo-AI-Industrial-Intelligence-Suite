export default function EmptyState({
  icon: Icon,
  title,
  description,
  meta,
  action,
}) {
  return (
    <section className="rounded-[var(--radius-card)] border border-dashed border-[var(--border-strong)] bg-white px-6 py-10 text-center">
      {Icon && (
        <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-secondary)]">
          <Icon className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" />
        </div>
      )}
      <h2 className="text-[15px] font-semibold text-[var(--text-primary)]">{title}</h2>
      <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-[var(--text-secondary)]">
        {description}
      </p>
      {meta && (
        <p className="mt-3 font-mono text-xs text-[var(--text-muted)]">{meta}</p>
      )}
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </section>
  );
}
