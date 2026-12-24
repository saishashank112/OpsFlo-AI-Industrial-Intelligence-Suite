import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowDown,
  ArrowRight,
  CheckCircle2,
  Cpu,
  Database,
  FileText,
  Layers,
  MessageSquareText,
  Search,
  ShieldCheck,
  Sparkles,
  Wrench,
} from "lucide-react";

const EXAMPLES = [
  {
    id: "mechanical",
    tab: "Conveyor motor",
    complaint:
      "The conveyor belt has suddenly stopped and the motor is making an unusual grinding noise.",
    category: "Mechanical",
    catClass: "border-[#ddd6fe] bg-[#f3efff] text-[#6d28d9]",
    priority: "High",
    priClass: "border-[#fcc9ce] bg-[#ffeef0] text-[#d92d3a]",
    reasoning:
      "Abrupt stoppage paired with abnormal grinding points to a potential mechanical fault requiring prompt inspection.",
    method: "llm",
  },
  {
    id: "electrical",
    tab: "Breaker trip",
    complaint:
      "Main breaker in control panel B tripped twice this shift with faint overheating odor.",
    category: "Electrical",
    catClass: "border-[#c6dcff] bg-[#edf4ff] text-[#1463f3]",
    priority: "High",
    priClass: "border-[#fcc9ce] bg-[#ffeef0] text-[#d92d3a]",
    reasoning:
      "Repeated breaker trips inside a control panel indicate an electrical fault that warrants qualified isolation and testing.",
    method: "llm",
  },
  {
    id: "sensor",
    tab: "Sensor drift",
    complaint:
      "Proximity sensor output on Line-2 flickers intermittently between active and inactive states.",
    category: "Sensor",
    catClass: "border-[#99e5dc] bg-[#e7f8f6] text-[#0f766e]",
    priority: "Medium",
    priClass: "border-[#fbdba7] bg-[#fff5e3] text-[#b45309]",
    reasoning:
      "Intermittent signal fluctuation suggests a sensor alignment, wiring, or calibration check.",
    method: "deterministic_fallback",
  },
];

export default function CapabilityShowcase() {
  const [selectedId, setSelectedId] = useState(EXAMPLES[0].id);
  const current = EXAMPLES.find((e) => e.id === selectedId) || EXAMPLES[0];

  return (
    <section
      id="capabilities"
      className="mx-auto max-w-[1320px] px-4 py-20 sm:px-6 lg:px-8 lg:py-24"
    >
      {/* Section Header */}
      <div className="ops-lp-reveal max-w-2xl">
        <p className="inline-flex items-center gap-2 font-mono text-xs font-medium tracking-[0.06em] text-[#1463f3] uppercase">
          <span className="inline-block h-[2px] w-6 bg-[#f59e0b]" aria-hidden="true" />
          Two Core Modules
        </p>
        <h2 className="mt-3 text-[30px] font-semibold leading-[1.15] tracking-[-0.025em] text-[#0b162e] sm:text-[38px]">
          Focused intelligence for intake and technical knowledge
        </h2>
        <p className="mt-3 text-[15.5px] leading-relaxed text-[#42526b]">
          OpsFlo AI separates structured complaint triage from evidence-grounded manual
          retrieval so each module remains independently testable, explainable, and reliable.
        </p>
      </div>

      {/* Module 1: Complaint-to-Classification Interactive Workflow */}
      <div className="ops-lp-reveal mt-12 grid items-center gap-8 rounded-[20px] border border-[#dce5f2] bg-white p-6 shadow-[0_12px_36px_rgba(7,20,51,0.05)] sm:p-8 lg:grid-cols-12 lg:gap-12 lg:p-10">
        <div className="lg:col-span-5">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#c6dcff] bg-[#edf4ff] px-3 py-1 font-mono text-[11px] font-semibold text-[#1463f3]">
            <Wrench className="h-3.5 w-3.5" aria-hidden="true" />
            Task 1 · Intelligent Maintenance Agent
          </span>
          <h3 className="mt-4 text-[24px] font-semibold leading-snug tracking-[-0.02em] text-[#0b162e] sm:text-[28px]">
            Turn free-text complaints into structured triage records
          </h3>
          <p className="mt-3 text-[14.5px] leading-relaxed text-[#42526b]">
            Operators describe faults in plain language. OpsFlo AI validates structured output
            with Pydantic, separates deterministic priority rules from LLM orchestration, and
            falls back transparently whenever a provider is unavailable.
          </p>

          <ul className="mt-5 space-y-2.5 text-[14px] text-[#334155]">
            {[
              "Classifies Electrical, Mechanical, Sensor, or Unknown",
              "Assigns High, Medium, or Low priority deterministically",
              "Explains reasoning and reports LLM vs rule fallback",
              "Persists timestamped UUID records inside SQLite",
            ].map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#1463f3]" aria-hidden="true" />
                <span>{item}</span>
              </li>
            ))}
          </ul>

          <Link
            to="/maintenance"
            className="mt-7 inline-flex h-10 items-center gap-2 rounded-[10px] bg-[#1463f3] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#0e52d4]"
          >
            Open Maintenance Agent
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        {/* Distinct Visual: Interactive Complaint → Classification Pipeline */}
        <div className="lg:col-span-7">
          <div className="rounded-[16px] border border-[#dce5f2] bg-[#f5f8fd] p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3.5">
              <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Sample complaint workflows">
                {EXAMPLES.map((ex) => {
                  const active = ex.id === selectedId;
                  return (
                    <button
                      key={ex.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setSelectedId(ex.id)}
                      className={`rounded-full border px-3 py-1 text-[12px] font-medium transition-colors ${
                        active
                          ? "border-[#1463f3] bg-[#1463f3] text-white"
                          : "border-[#cdd6e5] bg-white text-[#42526b] hover:border-[#1463f3] hover:text-[#1463f3]"
                      }`}
                    >
                      {ex.tab}
                    </button>
                  );
                })}
              </div>
              <span className="font-mono text-[10.5px] text-[#64748b]">
                Illustrative workflow
              </span>
            </div>

            {/* Step 1: Operator Input */}
            <div className="rounded-[12px] border border-[#dce5f2] bg-white p-4">
              <p className="font-mono text-[10.5px] font-medium text-[#64748b]">
                01 · Free-text complaint input
              </p>
              <p className="mt-1.5 text-[13.5px] leading-relaxed text-[#0b162e]">
                &ldquo;{current.complaint}&rdquo;
              </p>
            </div>

            {/* Connector */}
            <div className="flex items-center justify-center gap-2 py-2 text-[11px] font-medium text-[#1463f3]">
              <ArrowDown className="h-4 w-4" aria-hidden="true" />
              <span className="rounded-full border border-[#c6dcff] bg-[#edf4ff] px-2.5 py-0.5 font-mono text-[10px]">
                Pydantic validation + priority engine
              </span>
            </div>

            {/* Step 2: Structured Output */}
            <div className="rounded-[12px] border border-[#c6dcff] bg-white p-4 shadow-[0_6px_18px_rgba(20,99,243,0.06)]">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e8eef7] pb-2.5">
                <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#0b162e]">
                  <Sparkles className="h-3.5 w-3.5 text-[#1463f3]" aria-hidden="true" />
                  Structured SQLite record
                </span>
                <span
                  className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold ${
                    current.method === "llm"
                      ? "border-[#c6dcff] bg-[#edf4ff] text-[#1463f3]"
                      : "border-[#fbdba7] bg-[#fff5e3] text-[#b45309]"
                  }`}
                >
                  {current.method === "llm" ? (
                    <Sparkles className="h-2.5 w-2.5" aria-hidden="true" />
                  ) : (
                    <Cpu className="h-2.5 w-2.5" aria-hidden="true" />
                  )}
                  {current.method}
                </span>
              </div>

              <div className="mt-3 flex flex-wrap gap-2">
                <span className={`rounded-full border px-2.5 py-0.5 text-[12px] font-semibold ${current.catClass}`}>
                  {current.category}
                </span>
                <span className={`rounded-full border px-2.5 py-0.5 text-[12px] font-semibold ${current.priClass}`}>
                  {current.priority} priority
                </span>
                <span className="rounded-full border border-[#fbdba7] bg-[#fff5e3] px-2.5 py-0.5 text-[12px] font-semibold text-[#b45309]">
                  Open
                </span>
              </div>

              <p className="mt-3 text-[13px] leading-relaxed text-[#42526b]">
                {current.reasoning}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Module 2: Completely Different Visual Composition — Dark-Accented Document-to-Answer Pipeline */}
      <div className="ops-lp-reveal mt-8 grid items-center gap-8 rounded-[20px] border border-[#0e2658] bg-[linear-gradient(145deg,#071433_0%,#0a1e4b_100%)] p-6 text-white shadow-[0_18px_48px_rgba(7,20,51,0.22)] sm:p-8 lg:grid-cols-12 lg:gap-12 lg:p-10">
        {/* Visual FIRST on desktop (alternating composition) */}
        <div className="order-2 lg:order-1 lg:col-span-7">
          <div className="space-y-3">
            {/* Pipeline Top Row: Upload -> Chunk -> Vector Search */}
            <div className="grid gap-3 sm:grid-cols-3">
              {[
                {
                  icon: FileText,
                  step: "Ingest",
                  title: "PDF & TXT",
                  detail: "SHA-256 hash check, size limit, no silent OCR",
                  accent: "text-[#60a5fa] bg-[#1463f3]/20",
                },
                {
                  icon: Layers,
                  step: "Chunk",
                  title: "Page metadata",
                  detail: "Overlapping chunks keeping exact PDF pages",
                  accent: "text-[#fbbf24] bg-[#f59e0b]/20",
                },
                {
                  icon: Database,
                  step: "Retrieve",
                  title: "ChromaDB cosine",
                  detail: "Gemini embeddings + similarity threshold",
                  accent: "text-[#34d399] bg-[#10b981]/20",
                },
              ].map(({ icon: Icon, step, title, detail, accent }) => (
                <div
                  key={step}
                  className="rounded-[12px] border border-white/12 bg-white/[0.06] p-3.5 backdrop-blur-sm"
                >
                  <span className={`inline-flex h-8 w-8 items-center justify-center rounded-[9px] ${accent}`}>
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <p className="mt-2.5 font-mono text-[10px] tracking-[0.04em] text-[#9cb4dd] uppercase">
                    {step}
                  </p>
                  <p className="text-[13.5px] font-semibold text-white">{title}</p>
                  <p className="mt-1 text-[11.5px] leading-snug text-[#bfd0ec]">
                    {detail}
                  </p>
                </div>
              ))}
            </div>

            {/* Grounded Answer + Allow-list Citation Card */}
            <div className="rounded-[14px] border border-white/15 bg-white p-4 text-[#0b162e] shadow-[0_14px_32px_rgba(0,0,0,0.28)] sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#b3e5c5] bg-[#e8f8ee] px-2.5 py-0.5 text-[11px] font-semibold text-[#15803d]">
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  Document-Grounded Answer
                </span>
                <span className="font-mono text-[10.5px] text-[#64748b]">
                  Allow-list verified citation
                </span>
              </div>

              <div className="mt-3 flex items-center gap-2 text-[12px] font-medium text-[#42526b]">
                <Search className="h-3.5 w-3.5 text-[#1463f3]" aria-hidden="true" />
                <span>&ldquo;How should proximity sensors be inspected?&rdquo;</span>
              </div>

              <p className="mt-2 text-[13px] leading-relaxed text-[#0b162e]">
                Check mounting clearance, wipe dust from the sensing face, and inspect connector
                seating according to the uploaded inspection sheet.
              </p>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-[9px] border border-[#dce7fb] bg-[#f4f8ff] px-3 py-2">
                <span className="inline-flex items-center gap-2 text-[12px] font-semibold text-[#0b162e]">
                  <span className="rounded bg-[#ffeef0] px-1.5 py-0.5 font-mono text-[9.5px] font-bold text-[#d92d3a]">
                    PDF
                  </span>
                  sensor_inspection_notes.pdf
                </span>
                <span className="font-mono text-[10.5px] font-semibold text-[#1463f3]">
                  Page 1 · chunk_0000
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Copy Column */}
        <div className="order-1 lg:order-2 lg:col-span-5">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#f59e0b]/35 bg-[#f59e0b]/15 px-3 py-1 font-mono text-[11px] font-semibold text-[#fcd34d]">
            <MessageSquareText className="h-3.5 w-3.5" aria-hidden="true" />
            Task 4 · RAG Maintenance Assistant
          </span>
          <h3 className="mt-4 text-[24px] font-semibold leading-snug tracking-[-0.02em] text-white sm:text-[28px]">
            Answers tied directly to your uploaded manuals
          </h3>
          <p className="mt-3 text-[14.5px] leading-relaxed text-[#c6d6f0]">
            Upload selectable-text PDF and UTF-8 TXT documentation into persistent ChromaDB.
            Every generated citation is checked against retrieved chunk IDs — when manuals
            lack evidence, the assistant refuses instead of inventing procedures.
          </p>

          <ul className="mt-5 space-y-2.5 text-[14px] text-[#dbe6f8]">
            {[
              "Semantic search with cosine distance filtering",
              "Untrusted-document prompt-injection boundaries",
              "Filename, page number, and exact excerpt citations",
              "Safe multi-step deletion removes vectors with metadata",
            ].map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#fbbf24]" aria-hidden="true" />
                <span>{item}</span>
              </li>
            ))}
          </ul>

          <div className="mt-7 flex flex-wrap gap-3">
            <Link
              to="/rag"
              className="inline-flex h-10 items-center gap-2 rounded-[10px] bg-white px-4 text-sm font-semibold text-[#0a1b42] transition-colors hover:bg-[#edf4ff]"
            >
              Open RAG Assistant
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              to="/documents"
              className="inline-flex h-10 items-center gap-2 rounded-[10px] border border-white/25 bg-white/5 px-4 text-sm font-medium text-white transition-colors hover:bg-white/12"
            >
              Document Library
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
