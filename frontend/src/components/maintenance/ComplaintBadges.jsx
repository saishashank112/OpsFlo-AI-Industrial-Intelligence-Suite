import { Cpu, Sparkles } from "lucide-react";

const CATEGORY_STYLES = {
  Electrical: "border-[#c6dcff] bg-[#edf4ff] text-[#1463f3]",
  Mechanical: "border-[#ddd6fe] bg-[#f3efff] text-[#6d28d9]",
  Sensor: "border-[#99e5dc] bg-[#e7f8f6] text-[#0f766e]",
  Unknown: "border-[#fbdba7] bg-[#fff5e3] text-[#b45309]",
};

const PRIORITY_STYLES = {
  High: "border-[#fcc9ce] bg-[#ffeef0] text-[#d92d3a]",
  Medium: "border-[#fbdba7] bg-[#fff5e3] text-[#b45309]",
  Low: "border-[#b3e5c5] bg-[#e8f8ee] text-[#15803d]",
};

const TICKET_STATUS_STYLES = {
  Open: "border-[#fbdba7] bg-[#fff5e3] text-[#b45309]",
  "In Progress": "border-[#c6dcff] bg-[#edf4ff] text-[#1463f3]",
  Resolved: "border-[#b3e5c5] bg-[#e8f8ee] text-[#15803d]",
};

export function PriorityBadge({ priority }) {
  const style =
    PRIORITY_STYLES[priority] || "border-[#e3e9f2] bg-[#f1f5fb] text-[#475569]";
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[11.5px] font-semibold leading-5 ${style}`}
    >
      {priority}
    </span>
  );
}

export function CategoryBadge({ category }) {
  const style =
    CATEGORY_STYLES[category] || "border-[#e3e9f2] bg-[#f1f5fb] text-[#334155]";
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[11.5px] font-semibold leading-5 ${style}`}
    >
      {category}
    </span>
  );
}

export function TicketStatusBadge({ status }) {
  const style =
    TICKET_STATUS_STYLES[status] ||
    "border-[#e3e9f2] bg-[#f1f5fb] text-[#475569]";
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[11.5px] font-semibold leading-5 ${style}`}
    >
      {status}
    </span>
  );
}

export function MethodBadge({ method, compact = false }) {
  const isLlm = method === "llm";
  return (
    <span
      className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[11.5px] font-semibold leading-5 ${
        isLlm
          ? "border-[#c6dcff] bg-[#edf4ff] text-[#1463f3]"
          : "border-[#fbdba7] bg-[#fff5e3] text-[#b45309]"
      }`}
    >
      {isLlm ? (
        <Sparkles className="h-3 w-3 shrink-0" strokeWidth={2} aria-hidden="true" />
      ) : (
        <Cpu className="h-3 w-3 shrink-0" strokeWidth={2} aria-hidden="true" />
      )}
      {isLlm ? "LLM" : compact ? "Deterministic" : "Deterministic Fallback"}
    </span>
  );
}
