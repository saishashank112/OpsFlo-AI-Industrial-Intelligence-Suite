import {
  Brain,
  MessageSquareQuote,
  Search,
  UploadCloud,
} from "lucide-react";

const STEPS = [
  {
    num: "01",
    title: "Capture",
    description:
      "Submit a free-text maintenance complaint or upload technical PDF and TXT documents.",
    icon: UploadCloud,
    accent: "text-[#1463f3] bg-[#edf4ff] border-[#c6dcff]",
  },
  {
    num: "02",
    title: "Understand",
    description:
      "AI classifies complaints into validated categories and indexes document content into page-aware chunks.",
    icon: Brain,
    accent: "text-[#6d28d9] bg-[#f3efff] border-[#ddd6fe]",
  },
  {
    num: "03",
    title: "Retrieve",
    description:
      "Search relevant technical passages using Gemini embeddings and cosine similarity filtering in ChromaDB.",
    icon: Search,
    accent: "text-[#0f766e] bg-[#e7f8f6] border-[#99e5dc]",
  },
  {
    num: "04",
    title: "Respond",
    description:
      "Receive grounded answers with traceable source citations, or honest insufficient-evidence refusals.",
    icon: MessageSquareQuote,
    accent: "text-[#b45309] bg-[#fff5e3] border-[#fbdba7]",
  },
];

export default function HowItWorksTimeline() {
  return (
    <section
      id="how-it-works"
      className="border-y border-[#e2e8f2] bg-white py-20 lg:py-24"
    >
      <div className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8">
        <div className="ops-lp-reveal flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div className="max-w-xl">
            <p className="inline-flex items-center gap-2 font-mono text-xs font-medium tracking-[0.06em] text-[#1463f3] uppercase">
              <span className="inline-block h-[2px] w-6 bg-[#f59e0b]" aria-hidden="true" />
              How It Works
            </p>
            <h2 className="mt-3 text-[30px] font-semibold leading-[1.15] tracking-[-0.025em] text-[#0b162e] sm:text-[36px]">
              Four traceable steps from signal to cited answer
            </h2>
          </div>
          <p className="max-w-sm text-[14px] leading-relaxed text-[#64748b]">
            Every step writes explicit metadata so operators can inspect how a result was
            produced and which document supported it.
          </p>
        </div>

        {/* Horizontal connected timeline on lg+, clean vertical rail on mobile/tablet */}
        <div className="relative mt-14">
          {/* Desktop dashed animated connector */}
          <svg
            aria-hidden="true"
            viewBox="0 0 1000 4"
            preserveAspectRatio="none"
            className="pointer-events-none absolute top-[28px] left-[8%] right-[8%] hidden h-1 w-[84%] lg:block"
          >
            <line
              x1="0"
              y1="2"
              x2="1000"
              y2="2"
              stroke="#93baf9"
              strokeWidth="2.5"
              className="ops-lp-flow-line"
            />
          </svg>

          <ol className="relative grid gap-8 md:grid-cols-2 lg:grid-cols-4 lg:gap-6">
            {STEPS.map(({ num, title, description, icon: Icon, accent }) => (
              <li
                key={num}
                className="ops-lp-reveal relative flex flex-col gap-4 rounded-[16px] border border-[#e6ecf5] bg-[#fafcff] p-6 lg:border-transparent lg:bg-transparent lg:p-0"
              >
                <div className="flex items-center gap-3.5 lg:flex-col lg:items-start lg:gap-5">
                  <span
                    className={`relative z-10 flex h-14 w-14 shrink-0 items-center justify-center rounded-[14px] border bg-white shadow-[0_6px_16px_rgba(7,20,51,0.06)] ${accent}`}
                  >
                    <Icon className="h-6 w-6" strokeWidth={1.85} aria-hidden="true" />
                  </span>
                  <div className="lg:pt-1">
                    <span className="font-mono text-[12px] font-semibold text-[#1463f3]">
                      {num}
                    </span>
                    <h3 className="text-[18px] font-semibold tracking-[-0.015em] text-[#0b162e]">
                      {title}
                    </h3>
                  </div>
                </div>
                <p className="text-[14px] leading-relaxed text-[#42526b]">
                  {description}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
