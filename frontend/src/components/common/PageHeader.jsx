export default function PageHeader({ title, subtitle, action, meta }) {
  return (
    <div className="mb-6 flex flex-col gap-4 border-b border-[var(--border-subtle)] pb-5 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {meta && (
          <p className="mb-1.5 font-mono text-xs text-[var(--text-muted)]">{meta}</p>
        )}
        <h1
          id="main-heading"
          tabIndex={-1}
          className="text-[24px] font-semibold leading-tight tracking-[-0.02em] text-[var(--text-primary)] focus:outline-none sm:text-[26px]"
        >
          {title}
        </h1>
        {subtitle && (
          <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-[var(--text-secondary)]">
            {subtitle}
          </p>
        )}
      </div>
      {action && <div className="flex shrink-0 flex-wrap items-center gap-2">{action}</div>}
    </div>
  );
}
