/**
 * Pastel tinted KPI card matching reference Images 2, 4, and 5.
 * Never fabricates delta percentages — shows only honest real metadata passed in `hint`.
 */
const THEMES = {
  blue: {
    card: "ops-kpi-blue",
    iconWrap: "bg-[#dceaff] text-[#1463f3]",
    hint: "text-[#1463f3]",
  },
  rose: {
    card: "ops-kpi-rose",
    iconWrap: "bg-[#ffe1e4] text-[#d92d3a]",
    hint: "text-[#d92d3a]",
  },
  amber: {
    card: "ops-kpi-amber",
    iconWrap: "bg-[#ffecd0] text-[#d97706]",
    hint: "text-[#b45309]",
  },
  green: {
    card: "ops-kpi-green",
    iconWrap: "bg-[#d5f3e1] text-[#15803d]",
    hint: "text-[#15803d]",
  },
};

export default function PastelStatCard({
  icon: Icon,
  label,
  value,
  hint,
  tone = "blue",
}) {
  const theme = THEMES[tone] || THEMES.blue;

  return (
    <div className={`${theme.card} flex items-center gap-4 rounded-[14px] px-5 py-4 shadow-[var(--shadow-card)]`}>
      {Icon && (
        <span
          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full ${theme.iconWrap}`}
        >
          <Icon className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
        </span>
      )}
      <div className="min-w-0">
        <p className="truncate text-[13px] font-medium text-[#334155]">{label}</p>
        <p className="mt-0.5 text-[28px] font-bold leading-tight tracking-[-0.02em] tabular-nums text-[#0f172a]">
          {value}
        </p>
        {hint && (
          <p className={`mt-0.5 truncate text-[12px] font-medium ${theme.hint}`}>
            {hint}
          </p>
        )}
      </div>
    </div>
  );
}
