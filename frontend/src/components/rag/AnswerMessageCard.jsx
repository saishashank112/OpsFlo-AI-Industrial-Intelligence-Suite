import {
  AlertTriangle,
  BookOpen,
  Bot,
  ExternalLink,
  Info,
  ShieldCheck,
  User,
} from "lucide-react";

const STATUS_META = {
  answered: {
    label: "Document-Grounded Answer",
    style: "border-[#b3e5c5] bg-[#e8f8ee] text-[#15803d]",
    Icon: ShieldCheck,
  },
  insufficient_evidence: {
    label: "Insufficient Evidence",
    style: "border-[#fbdba7] bg-[#fff5e3] text-[#b45309]",
    Icon: AlertTriangle,
  },
  no_relevant_results: {
    label: "No Relevant Passages",
    style: "border-[#fbdba7] bg-[#fff5e3] text-[#b45309]",
    Icon: AlertTriangle,
  },
  no_documents: {
    label: "No Documents Indexed",
    style: "border-[#e3e9f2] bg-[#f1f5fb] text-[#475569]",
    Icon: BookOpen,
  },
  no_indexed_chunks: {
    label: "No Indexed Chunks",
    style: "border-[#e3e9f2] bg-[#f1f5fb] text-[#475569]",
    Icon: BookOpen,
  },
};

export default function AnswerMessageCard({
  entry,
  isActiveMessage,
  activeChunkId,
  onSelectCitation,
  onFocusMessage,
}) {
  const { query, response, timestamp } = entry;
  const meta =
    STATUS_META[response.answer_status] || STATUS_META.insufficient_evidence;
  const BadgeIcon = meta.Icon;
  const isWarning = response.answer_status !== "answered";
  const citations = response.citations || [];

  return (
    <article className="space-y-4 ops-enter">
      {/* Right-aligned User Question Bubble matching Image 6 */}
      <div className="flex justify-end">
        <div className="flex max-w-[85%] items-start gap-2.5 rounded-[16px] rounded-tr-[4px] border border-[#d7e5fb] bg-[#eaf2ff] px-4 py-3 text-[#0f172a] shadow-[var(--shadow-card)]">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#1463f3] text-white">
            <User className="h-3.5 w-3.5" strokeWidth={2.2} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-[14px] font-semibold leading-snug">{query}</p>
            {timestamp && (
              <p className="mt-1 text-right text-[11px] tabular-nums text-[#64748b]">
                {timestamp}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Left-aligned White Assistant Answer Card matching Image 6 */}
      <div
        onClick={() => onFocusMessage?.(entry.id)}
        className={`flex items-start gap-3 ${isActiveMessage ? "" : "opacity-95 hover:opacity-100"}`}
      >
        <span className="mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px] border border-[#d7e5fb] bg-[#edf4ff] text-[#1463f3]">
          <Bot className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
        </span>

        <div
          className={`min-w-0 flex-1 rounded-[16px] rounded-tl-[4px] border bg-white p-5 shadow-[var(--shadow-card)] transition-colors ${
            isActiveMessage ? "border-[#b7d3fc]" : "border-[#e3e9f2]"
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-0.5 text-[11.5px] font-semibold ${meta.style}`}
            >
              <BadgeIcon className="h-3.5 w-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
              {meta.label}
            </span>
            <span className="font-mono text-[11px] text-[#64748b]">
              {response.retrieval_count} chunk{response.retrieval_count === 1 ? "" : "s"} retrieved
            </span>
          </div>

          <div
            className={`text-[13.5px] leading-[1.65] ${
              isWarning
                ? "rounded-[10px] border border-[#fbdba7] bg-[#fff5e3] px-4 py-3 text-[#78350f]"
                : "text-[#1e293b]"
            }`}
          >
            <p className="whitespace-pre-wrap">{response.answer}</p>
          </div>

          {/* Industrial Safety Note matching Image 6 */}
          <div className="mt-4 flex items-start gap-2.5 rounded-[10px] border border-[#cfe2ff] bg-[#f2f7ff] px-3.5 py-2.5 text-[12px] leading-relaxed text-[#334155]">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#1463f3]" aria-hidden="true" />
            <p>
              <strong>Note:</strong> Follow your site&apos;s approved maintenance procedures and
              consult qualified personnel before performing any inspection or corrective action.
            </p>
          </div>

          {/* Inline clickable source chips matching Image 6 */}
          {citations.length > 0 && (
            <div className="mt-4 border-t border-[#e3e9f2] pt-3.5">
              <p className="mb-2 text-[12px] font-bold text-[#0f172a]">
                Sources ({citations.length})
              </p>
              <div className="flex flex-wrap gap-2.5">
                {citations.map((citation) => {
                  const isPdf = (citation.filename || "").toLowerCase().endsWith(".pdf");
                  const isSelected = activeChunkId === citation.chunk_id;
                  return (
                    <button
                      key={citation.chunk_id}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectCitation?.(entry.id, citation.chunk_id);
                      }}
                      className={`inline-flex items-center gap-2.5 rounded-[10px] border px-3 py-2 text-left transition-colors ${
                        isSelected
                          ? "border-[#1463f3] bg-[#edf4ff]"
                          : "border-[#e3e9f2] bg-[#f8fbff] hover:border-[#9bc2fc] hover:bg-[#edf4ff]"
                      }`}
                    >
                      <span
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-[6px] text-[9px] font-bold ${
                          isPdf
                            ? "border border-[#fcc9ce] bg-[#ffeef0] text-[#d92d3a]"
                            : "border border-[#c6dcff] bg-[#edf4ff] text-[#1463f3]"
                        }`}
                      >
                        {isPdf ? "PDF" : "TXT"}
                      </span>
                      <span className="min-w-0">
                        <span className="block max-w-[190px] truncate text-[12px] font-semibold text-[#0f172a]">
                          {citation.filename}
                        </span>
                        <span className="block font-mono text-[10.5px] text-[#64748b]">
                          {citation.page_number !== null && citation.page_number !== undefined
                            ? `Page ${citation.page_number}`
                            : "Text file"}{" "}
                          · {citation.chunk_id}
                        </span>
                      </span>
                      <ExternalLink className="h-3.5 w-3.5 shrink-0 text-[#1463f3]" aria-hidden="true" />
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
