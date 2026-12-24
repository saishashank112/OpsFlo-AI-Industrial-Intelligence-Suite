import { Link } from "react-router-dom";
import {
  ArrowRight,
  BarChart2,
  Bot,
  CheckCircle2,
  CloudUpload,
  FileText,
  Layers,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

function DashboardVisual() {
  return (
    <div className="ops-lp-window overflow-hidden rounded-[16px] bg-white">
      <div className="flex items-center justify-between border-b border-[#e3e9f2] bg-[#f8fbff] px-4 py-2 text-[10.5px] font-mono text-[#64748b]">
        <span>/dashboard</span>
        <span>Live SQLite metrics</span>
      </div>
      <div className="bg-[#f4f7fc] p-4 sm:p-5">
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {[
            { l: "Total Complaints", c: "border-[#d7e5fb] bg-[#edf4ff] text-[#1463f3]" },
            { l: "High Priority", c: "border-[#f7d8dc] bg-[#ffeef0] text-[#d92d3a]" },
            { l: "Open / Active", c: "border-[#f6e1b9] bg-[#fff5e3] text-[#b45309]" },
            { l: "Resolved", c: "border-[#c9ebd5] bg-[#e8f8ee] text-[#15803d]" },
          ].map((k) => (
            <div key={k.l} className={`rounded-[10px] border p-2.5 ${k.c}`}>
              <p className="text-[10px] font-semibold leading-tight">{k.l}</p>
              <div className="mt-2 h-2.5 w-10 rounded bg-current opacity-25" />
            </div>
          ))}
        </div>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <div className="rounded-[12px] border border-[#e3e9f2] bg-white p-3.5">
            <p className="flex items-center gap-1.5 text-[11px] font-semibold text-[#0b162e]">
              <BarChart2 className="h-3.5 w-3.5 text-[#1463f3]" aria-hidden="true" />
              Priority Distribution
            </p>
            <div className="mt-3 flex h-[86px] items-end justify-around gap-3 px-4">
              <div className="flex flex-1 flex-col items-center gap-1">
                <div className="h-[52px] w-full max-w-[34px] rounded-t-[5px] bg-[#f4434e]" />
                <span className="text-[10px] text-[#64748b]">High</span>
              </div>
              <div className="flex flex-1 flex-col items-center gap-1">
                <div className="h-[68px] w-full max-w-[34px] rounded-t-[5px] bg-[#f5b82e]" />
                <span className="text-[10px] text-[#64748b]">Med</span>
              </div>
              <div className="flex flex-1 flex-col items-center gap-1">
                <div className="h-[40px] w-full max-w-[34px] rounded-t-[5px] bg-[#18b368]" />
                <span className="text-[10px] text-[#64748b]">Low</span>
              </div>
            </div>
          </div>
          <div className="rounded-[12px] border border-[#e3e9f2] bg-white p-3.5">
            <p className="flex items-center gap-1.5 text-[11px] font-semibold text-[#0b162e]">
              <Layers className="h-3.5 w-3.5 text-[#1463f3]" aria-hidden="true" />
              Knowledge Base (Task 4)
            </p>
            <div className="mt-3 space-y-2 text-[11px]">
              <div className="flex items-center justify-between rounded-[8px] bg-[#f8fbff] px-3 py-2">
                <span className="text-[#42526b]">Indexed Documents</span>
                <span className="font-mono font-semibold text-[#0b162e]">ChromaDB</span>
              </div>
              <div className="flex items-center justify-between rounded-[8px] bg-[#f8fbff] px-3 py-2">
                <span className="text-[#42526b]">Distance Metric</span>
                <span className="font-mono font-semibold text-[#0b162e]">cosine</span>
              </div>
              <div className="flex items-center justify-between rounded-[8px] bg-[#edf4ff] px-3 py-2 font-medium text-[#1463f3]">
                <span>Ask grounded questions</span>
                <ArrowRight className="h-3 w-3" aria-hidden="true" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function ClassificationVisual() {
  return (
    <div className="ops-lp-window overflow-hidden rounded-[16px] bg-white">
      <div className="flex items-center justify-between border-b border-[#e3e9f2] bg-[#f8fbff] px-4 py-2 text-[10.5px] font-mono text-[#64748b]">
        <span>/maintenance & /history</span>
        <span>Split inspector</span>
      </div>
      <div className="grid gap-3 bg-[#f4f7fc] p-4 sm:grid-cols-12 sm:p-5">
        <div className="rounded-[12px] border border-[#e3e9f2] bg-white p-3.5 sm:col-span-7">
          <p className="text-[11px] font-semibold text-[#0b162e]">Complaint History</p>
          <div className="mt-2.5 space-y-1.5 text-[11px]">
            {[
              { id: "#C1", text: "Conveyor motor overheating", cat: "Mechanical", pri: "High", active: true },
              { id: "#C2", text: "Panel breaker tripping", cat: "Electrical", pri: "High" },
              { id: "#C3", text: "Sensor flicker on Line-2", cat: "Sensor", pri: "Medium" },
            ].map((row) => (
              <div
                key={row.id}
                className={`flex items-center justify-between gap-2 rounded-[8px] px-2.5 py-2 ${
                  row.active ? "bg-[#edf4ff] ring-1 ring-[#c6dcff]" : "bg-[#f8fafc]"
                }`}
              >
                <span className="truncate font-medium text-[#0b162e]">
                  <span className="mr-1.5 font-mono text-[10px] text-[#64748b]">{row.id}</span>
                  {row.text}
                </span>
                <span className="shrink-0 rounded-full bg-white px-2 py-0.5 text-[9.5px] font-semibold text-[#42526b] ring-1 ring-[#e2e8f2]">
                  {row.pri}
                </span>
              </div>
            ))}
          </div>
        </div>
        <div className="rounded-[12px] border border-[#dce7fb] bg-white p-3.5 sm:col-span-5">
          <p className="flex items-center gap-1.5 text-[11px] font-semibold text-[#0b162e]">
            <Sparkles className="h-3.5 w-3.5 text-[#1463f3]" aria-hidden="true" />
            AI Analysis Result
          </p>
          <div className="mt-2.5 grid grid-cols-2 gap-1.5">
            <div className="rounded-[8px] bg-[#f3efff] p-2">
              <p className="text-[9px] text-[#64748b]">Category</p>
              <p className="text-[11px] font-semibold text-[#6d28d9]">Mechanical</p>
            </div>
            <div className="rounded-[8px] bg-[#ffeef0] p-2">
              <p className="text-[9px] text-[#64748b]">Priority</p>
              <p className="text-[11px] font-semibold text-[#d92d3a]">High</p>
            </div>
          </div>
          <p className="mt-2.5 rounded-[8px] bg-[#f7faff] p-2 text-[10.5px] leading-snug text-[#42526b]">
            Overheating and abnormal noise point to excessive friction or load.
          </p>
        </div>
      </div>
    </div>
  );
}

function LibraryVisual() {
  return (
    <div className="ops-lp-window overflow-hidden rounded-[16px] bg-white">
      <div className="flex items-center justify-between border-b border-[#e3e9f2] bg-[#f8fbff] px-4 py-2 text-[10.5px] font-mono text-[#64748b]">
        <span>/documents</span>
        <span>PDF & TXT ingestion</span>
      </div>
      <div className="space-y-3 bg-[#f4f7fc] p-4 sm:p-5">
        <div className="flex items-center justify-center gap-3 rounded-[12px] border-2 border-dashed border-[#9bc2fc] bg-[#f4f9ff] px-4 py-4">
          <CloudUpload className="h-5 w-5 text-[#1463f3]" aria-hidden="true" />
          <div className="text-left">
            <p className="text-[12px] font-semibold text-[#0b162e]">
              Drop PDF or UTF-8 TXT maintenance manual
            </p>
            <p className="text-[10.5px] text-[#64748b]">
              Max 10 MB · SHA-256 deduplication · Explicit no-OCR check
            </p>
          </div>
        </div>
        <div className="overflow-hidden rounded-[12px] border border-[#e3e9f2] bg-white">
          {[
            { name: "sensor_inspection_notes.pdf", type: "PDF", status: "Indexed", tc: "bg-[#ffeef0] text-[#d92d3a]" },
            { name: "conveyor_motor_guide.txt", type: "TXT", status: "Indexed", tc: "bg-[#edf4ff] text-[#1463f3]" },
          ].map((doc) => (
            <div
              key={doc.name}
              className="flex items-center justify-between gap-2 border-b border-[#eef2f8] px-3.5 py-2.5 last:border-b-0"
            >
              <span className="flex items-center gap-2 min-w-0">
                <span className={`rounded px-1.5 py-0.5 font-mono text-[9.5px] font-bold ${doc.tc}`}>
                  {doc.type}
                </span>
                <span className="truncate text-[12px] font-medium text-[#0b162e]">
                  {doc.name}
                </span>
              </span>
              <span className="shrink-0 rounded-full border border-[#b3e5c5] bg-[#e8f8ee] px-2 py-0.5 text-[10px] font-semibold text-[#15803d]">
                {doc.status}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function RagVisual() {
  return (
    <div className="ops-lp-window overflow-hidden rounded-[16px] bg-white">
      <div className="flex items-center justify-between border-b border-[#e3e9f2] bg-[#f8fbff] px-4 py-2 text-[10.5px] font-mono text-[#64748b]">
        <span>/rag</span>
        <span>Sources & Evidence</span>
      </div>
      <div className="grid gap-3 bg-[#f4f7fc] p-4 sm:grid-cols-12 sm:p-5">
        <div className="space-y-2.5 sm:col-span-7">
          <div className="ml-auto max-w-[90%] rounded-[12px] rounded-tr-[3px] border border-[#d7e5fb] bg-[#eaf2ff] px-3 py-2 text-[11px] font-medium text-[#0b162e]">
            Why might a conveyor motor overheat?
          </div>
          <div className="flex items-start gap-2">
            <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-[8px] bg-[#edf4ff] text-[#1463f3]">
              <Bot className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
            <div className="flex-1 rounded-[12px] rounded-tl-[3px] border border-[#e3e9f2] bg-white p-3">
              <span className="inline-flex items-center gap-1 rounded-full bg-[#e8f8ee] px-2 py-0.5 text-[9.5px] font-semibold text-[#15803d]">
                <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                Document-Grounded
              </span>
              <p className="mt-1.5 text-[11px] leading-relaxed text-[#334155]">
                Check intake ventilation, bearing lubrication, and belt tension per the
                uploaded motor guide.
              </p>
            </div>
          </div>
        </div>
        <div className="rounded-[12px] border border-[#e3e9f2] bg-white p-3 sm:col-span-5">
          <p className="text-[11px] font-semibold text-[#0b162e]">Evidence panel</p>
          <div className="mt-2 rounded-[9px] border border-[#c6dcff] bg-[#f4f8ff] p-2.5">
            <p className="flex items-center gap-1.5 text-[10.5px] font-semibold text-[#0b162e]">
              <FileText className="h-3 w-3 text-[#1463f3]" aria-hidden="true" />
              motor_guide.txt
            </p>
            <p className="mt-1 text-[10px] leading-snug text-[#42526b]">
              &ldquo;Blocked vents and worn bearings accelerate motor heating.&rdquo;
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

const EXPERIENCE_ROWS = [
  {
    tag: "Operational Dashboard",
    title: "Real SQLite analytics without fabricated charts",
    description:
      "Track complaint volume, priority breakdown, category distribution, and LLM vs deterministic fallback share — plus live Task 4 vector store readiness in one fixed-sidebar workspace.",
    bullets: ["Zero hardcoded demonstration numbers", "Independent scrollable workspace shell"],
    cta: "Open Dashboard",
    to: "/dashboard",
    Visual: DashboardVisual,
    reverse: false,
  },
  {
    tag: "Complaint Classification & History",
    title: "Inspect every intake decision side by side",
    description:
      "Submit complaints on the left, review structured reasoning on the right, and search or filter full history with a docked details inspector and mobile slide-over drawer.",
    bullets: ["Global Ctrl+K search wired to history", "Transparent fallback_reason & provider_status"],
    cta: "Explore History",
    to: "/history",
    Visual: ClassificationVisual,
    reverse: true,
  },
  {
    tag: "Document Library",
    title: "Controlled PDF and TXT ingestion lifecycle",
    description:
      "Upload maintenance manuals with MIME validation, SHA-256 duplicate protection, clear status tabs, and safe multi-step deletion that clears both SQLite metadata and ChromaDB vectors.",
    bullets: ["Preserves PDF page numbers per chunk", "Rejects scanned image-only PDFs honestly"],
    cta: "Manage Documents",
    to: "/documents",
    Visual: LibraryVisual,
    reverse: false,
  },
  {
    tag: "Grounded AI Answers",
    title: "Chat with evidence docked beside every reply",
    description:
      "Click any inline source chip to highlight its exact quoted passage and chunk ID inside the right-hand Sources & Evidence panel. Missing coverage triggers an explicit refusal.",
    bullets: ["Allow-list verified citation metadata", "Industrial safety reminder on every response"],
    cta: "Ask the Assistant",
    to: "/rag",
    Visual: RagVisual,
    reverse: true,
  },
];

export default function ProductExperienceSection() {
  return (
    <section className="bg-[#f5f8fd] py-20 lg:py-24">
      <div className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8">
        <div className="ops-lp-reveal max-w-2xl">
          <p className="inline-flex items-center gap-2 font-mono text-xs font-medium tracking-[0.06em] text-[#1463f3] uppercase">
            <span className="inline-block h-[2px] w-6 bg-[#f59e0b]" aria-hidden="true" />
            Product Experience
          </p>
          <h2 className="mt-3 text-[30px] font-semibold leading-[1.15] tracking-[-0.025em] text-[#0b162e] sm:text-[36px]">
            Built like an operations console, not a demo chatbot
          </h2>
        </div>

        <div className="mt-14 space-y-20 lg:space-y-24">
          {EXPERIENCE_ROWS.map(({ tag, title, description, bullets, cta, to, Visual, reverse }) => (
            <div
              key={tag}
              className="ops-lp-reveal grid items-center gap-10 lg:grid-cols-12 lg:gap-14"
            >
              <div className={`lg:col-span-5 ${reverse ? "lg:order-2" : "lg:order-1"}`}>
                <p className="font-mono text-[11.5px] font-semibold text-[#1463f3]">
                  {tag}
                </p>
                <h3 className="mt-2.5 text-[25px] font-semibold leading-snug tracking-[-0.02em] text-[#0b162e] sm:text-[28px]">
                  {title}
                </h3>
                <p className="mt-3 text-[15px] leading-relaxed text-[#42526b]">
                  {description}
                </p>
                <ul className="mt-5 space-y-2 text-[14px] text-[#334155]">
                  {bullets.map((b) => (
                    <li key={b} className="flex items-center gap-2.5">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-[#1463f3]" aria-hidden="true" />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
                <Link
                  to={to}
                  className="mt-6 inline-flex items-center gap-1.5 text-[14px] font-semibold text-[#1463f3] transition-colors hover:text-[#0e52d4]"
                >
                  {cta}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>

              <div className={`lg:col-span-7 ${reverse ? "lg:order-1" : "lg:order-2"}`}>
                <Visual />
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
