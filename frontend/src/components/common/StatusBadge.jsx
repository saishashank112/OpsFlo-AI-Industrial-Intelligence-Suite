const STATUS_STYLES = {
  healthy: "border-[#b3e5c5] bg-[#e8f8ee] text-[#15803d]",
  alive: "border-[#b3e5c5] bg-[#e8f8ee] text-[#15803d]",
  ready: "border-[#b3e5c5] bg-[#e8f8ee] text-[#15803d]",
  available: "border-[#b3e5c5] bg-[#e8f8ee] text-[#15803d]",
  configured: "border-[#b3e5c5] bg-[#e8f8ee] text-[#15803d]",
  indexed: "border-[#b3e5c5] bg-[#e8f8ee] text-[#15803d]",

  processing: "border-[#c6dcff] bg-[#edf4ff] text-[#1463f3]",
  loading: "border-[#c6dcff] bg-[#edf4ff] text-[#1463f3]",

  degraded: "border-[#fbdba7] bg-[#fff5e3] text-[#b45309]",
  not_configured: "border-[#fbdba7] bg-[#fff5e3] text-[#b45309]",
  rate_limited: "border-[#fbdba7] bg-[#fff5e3] text-[#b45309]",
  deleting: "border-[#fbdba7] bg-[#fff5e3] text-[#b45309]",

  pending_phase: "border-[#e3e9f2] bg-[#f1f5fb] text-[#475569]",

  unhealthy: "border-[#fcc9ce] bg-[#ffeef0] text-[#d92d3a]",
  unavailable: "border-[#fcc9ce] bg-[#ffeef0] text-[#d92d3a]",
  not_ready: "border-[#fcc9ce] bg-[#ffeef0] text-[#d92d3a]",
  offline: "border-[#fcc9ce] bg-[#ffeef0] text-[#d92d3a]",
  error: "border-[#fcc9ce] bg-[#ffeef0] text-[#d92d3a]",
  failed: "border-[#fcc9ce] bg-[#ffeef0] text-[#d92d3a]",
  unsupported: "border-[#fcc9ce] bg-[#ffeef0] text-[#d92d3a]",
};

const DOT_STYLES = {
  healthy: "bg-[#15803d]",
  alive: "bg-[#15803d]",
  ready: "bg-[#15803d]",
  available: "bg-[#15803d]",
  configured: "bg-[#15803d]",
  indexed: "bg-[#15803d]",

  processing: "bg-[#1463f3]",
  loading: "bg-[#1463f3]",

  degraded: "bg-[#d97706]",
  not_configured: "bg-[#d97706]",
  rate_limited: "bg-[#d97706]",
  deleting: "bg-[#d97706]",

  pending_phase: "bg-[#94a3b8]",

  unhealthy: "bg-[#d92d3a]",
  unavailable: "bg-[#d92d3a]",
  not_ready: "bg-[#d92d3a]",
  offline: "bg-[#d92d3a]",
  error: "bg-[#d92d3a]",
  failed: "bg-[#d92d3a]",
  unsupported: "bg-[#d92d3a]",
};

const DEFAULT_LABELS = {
  healthy: "Healthy",
  alive: "Alive",
  ready: "Ready",
  available: "Available",
  configured: "Configured",
  indexed: "Indexed",
  degraded: "Degraded",
  not_configured: "Not configured",
  rate_limited: "Rate limited",
  processing: "Processing",
  deleting: "Deleting",
  failed: "Failed",
  unavailable: "Unavailable",
  not_ready: "Not ready",
  pending_phase: "Pending",
  unhealthy: "Unhealthy",
  offline: "Offline",
  error: "Error",
  unsupported: "Unsupported",
  loading: "Checking",
};

export default function StatusBadge({ status = "pending_phase", label }) {
  const pillStyle = STATUS_STYLES[status] || STATUS_STYLES.pending_phase;
  const dotStyle = DOT_STYLES[status] || DOT_STYLES.pending_phase;
  const displayLabel = label || DEFAULT_LABELS[status] || status;

  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[11.5px] font-semibold leading-5 ${pillStyle}`}
    >
      <span
        className={`h-1.5 w-1.5 shrink-0 rounded-full ${dotStyle}`}
        aria-hidden="true"
      />
      {displayLabel}
    </span>
  );
}
