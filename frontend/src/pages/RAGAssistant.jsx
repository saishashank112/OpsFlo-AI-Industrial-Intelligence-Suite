import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  BookOpen,
  ChevronDown,
  ChevronUp,
  FileText,
  Info,
  Layers,
  Loader2,
  Plus,
  Send,
  Sparkles,
  Zap,
} from "lucide-react";
import StatusBadge from "../components/common/StatusBadge";
import EmptyState from "../components/common/EmptyState";
import ErrorBanner from "../components/common/ErrorBanner";
import AnswerMessageCard from "../components/rag/AnswerMessageCard";
import { askRagAssistant, fetchRagHealth } from "../services/ragService";
import { extractApiError } from "../services/api";
import { useToast } from "../context/ToastContext";

const EXAMPLE_QUESTIONS = [
  "Why might a conveyor motor overheat?",
  "How should proximity sensors be inspected?",
  "Preventive maintenance checks for motors",
];

const MAX_QUERY_LENGTH = 1000;

function getMessageCitations(entry) {
  const raw = entry?.response?.citations;
  return Array.isArray(raw) ? raw : [];
}

function EvidenceCard({ citation, index, highlighted, onSelect }) {
  const [expanded, setExpanded] = useState(false);
  const longExcerpt = (citation.excerpt || "").length > 220;

  return (
    <div
      role="button"
      tabIndex={0}
      aria-pressed={highlighted}
      onClick={onSelect}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onSelect?.();
        }
      }}
      className={`cursor-pointer rounded-[12px] border p-4 transition-colors ${
        highlighted
          ? "border-[#1463f3] bg-[#f4f8ff] shadow-[0_2px_8px_rgba(20,99,243,0.1)]"
          : "border-[#e3e9f2] bg-[#fafcff] hover:border-[#b7d3fc]"
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#dceaff] font-mono text-[11px] font-bold text-[#1463f3]">
            {index + 1}
          </span>
          <p className="truncate text-[13px] font-bold text-[#0f172a]" title={citation.filename}>
            {citation.filename}
          </p>
        </div>
        {citation.page_number !== null && citation.page_number !== undefined && (
          <span className="shrink-0 rounded-full border border-[#c6dcff] bg-[#edf4ff] px-2 py-0.5 font-mono text-[10.5px] font-semibold text-[#1463f3]">
            Page {citation.page_number}
          </span>
        )}
      </div>

      <p
        className={`mt-2.5 whitespace-pre-wrap text-[12.5px] leading-relaxed text-[#334155] ${
          !expanded && longExcerpt ? "line-clamp-4" : ""
        }`}
      >
        “{citation.excerpt}”
      </p>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#e3e9f2] pt-2">
        <div className="min-w-0 space-y-0.5 font-mono text-[10.5px] text-[#64748b]">
          {citation.document_id && (
            <p className="truncate" title={citation.document_id}>
              doc: {citation.document_id}
            </p>
          )}
          <p className="truncate" title={citation.chunk_id}>
            chunk: {citation.chunk_id}
          </p>
        </div>
        {longExcerpt && (
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              setExpanded((prev) => !prev);
            }}
            className="inline-flex shrink-0 items-center gap-1 text-[11px] font-semibold text-[#1463f3] hover:text-[#0e52d4]"
          >
            {expanded ? "Collapse" : "Expand"}
            {expanded ? (
              <ChevronUp className="h-3 w-3" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-3 w-3" aria-hidden="true" />
            )}
          </button>
        )}
      </div>
    </div>
  );
}

export default function RAGAssistant() {
  const { showToast } = useToast();
  const nextMessageIdRef = useRef(1);
  const [health, setHealth] = useState(null);
  const [healthError, setHealthError] = useState(null);
  const [query, setQuery] = useState("");
  const [topK, setTopK] = useState(5);
  const [validationError, setValidationError] = useState("");
  const [requestError, setRequestError] = useState("");
  const [asking, setAsking] = useState(false);
  const [messages, setMessages] = useState([]);
  const [activeMessageId, setActiveMessageId] = useState(null);
  const [activeChunkId, setActiveChunkId] = useState(null);

  const loadHealth = useCallback(async () => {
    setHealthError(null);
    try {
      const data = await fetchRagHealth();
      setHealth(data);
    } catch (err) {
      setHealthError(extractApiError(err));
    }
  }, []);

  useEffect(() => {
    document.title = "RAG Assistant | OpsFlo AI";
    loadHealth();
  }, [loadHealth]);

  const handleAsk = async (rawQuery) => {
    if (asking) return;
    setRequestError("");

    const trimmed = rawQuery.trim();
    if (trimmed.length < 3) {
      setValidationError("Please enter a question with at least 3 characters.");
      return;
    }
    if (trimmed.length > MAX_QUERY_LENGTH) {
      setValidationError(`Question must not exceed ${MAX_QUERY_LENGTH} characters.`);
      return;
    }

    setValidationError("");
    setAsking(true);
    try {
      const data = await askRagAssistant(trimmed, topK);
      const citations = Array.isArray(data?.citations) ? data.citations : [];
      const normalizedResponse = { ...data, citations };
      const id = `msg-${Date.now()}-${nextMessageIdRef.current}`;
      nextMessageIdRef.current += 1;
      const timestamp = new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      });

      setMessages((prev) => [
        ...prev,
        { id, query: trimmed, response: normalizedResponse, timestamp },
      ]);
      setActiveMessageId(id);
      setActiveChunkId(citations[0]?.chunk_id || null);
      setQuery("");
    } catch (err) {
      setRequestError(extractApiError(err));
    } finally {
      setAsking(false);
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    handleAsk(query);
  };

  const handleClear = () => {
    setMessages([]);
    setActiveMessageId(null);
    setActiveChunkId(null);
    setRequestError("");
    setValidationError("");
    showToast({ title: "Conversation cleared", tone: "info", duration: 2500 });
  };

  const handleFocusMessage = (messageId) => {
    const target = messages.find((m) => m.id === messageId);
    setActiveMessageId(messageId);
    const citations = getMessageCitations(target);
    setActiveChunkId(citations[0]?.chunk_id || null);
  };

  const handleSelectCitation = (messageId, chunkId) => {
    setActiveMessageId(messageId);
    setActiveChunkId(chunkId);
  };

  const indexedCount = health?.indexed_documents ?? 0;
  const activeEntry =
    messages.find((m) => m.id === activeMessageId) ||
    messages[messages.length - 1] ||
    null;
  const activeCitations = getMessageCitations(activeEntry);
  const selectedIsInsufficient =
    activeEntry && activeCitations.length === 0;

  return (
    <div className="space-y-5">
      {/* Header matching Image 6 */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex items-start gap-3">
          <span className="mt-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-[#edf4ff] text-[#1463f3]">
            <Sparkles className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
          </span>
          <div>
            <h1
              id="main-heading"
              tabIndex={-1}
              className="text-[28px] font-bold leading-tight tracking-[-0.025em] text-[#0f172a] focus:outline-none"
            >
              RAG Maintenance Assistant
            </h1>
            <p className="mt-0.5 text-sm text-[#475569]">
              Ask technical questions and get evidence-grounded answers from your uploaded documents.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {messages.length > 0 && (
            <button
              type="button"
              onClick={handleClear}
              disabled={asking}
              className="inline-flex h-9 items-center gap-1.5 rounded-[10px] border border-[#cdd6e5] bg-white px-3.5 text-[13px] font-semibold text-[#0f172a] transition-colors hover:bg-[#f4f7fc] disabled:opacity-55"
            >
              <Plus className="h-4 w-4 text-[#1463f3]" aria-hidden="true" />
              New Chat
            </button>
          )}
          <Link
            to="/documents"
            className="inline-flex h-9 items-center gap-1.5 rounded-[10px] border border-[#cdd6e5] bg-white px-3.5 text-[13px] font-medium text-[#0f172a] transition-colors hover:bg-[#f4f7fc]"
          >
            <FileText className="h-4 w-4 text-[#1463f3]" aria-hidden="true" />
            Document Library
          </Link>
        </div>
      </div>

      {healthError && (
        <ErrorBanner
          title="Unable to reach RAG health endpoint"
          message={healthError}
          onRetry={loadHealth}
        />
      )}

      {/* Compact live RAG health status strip */}
      {health && (
        <div className="ops-card flex flex-wrap items-center gap-x-6 gap-y-2.5 px-5 py-3 text-[12.5px]">
          <div>
            <span className="text-[#64748b]">Indexed documents: </span>
            <strong className="font-mono tabular-nums text-[#0f172a]">
              {health.indexed_documents}
            </strong>
          </div>
          <div>
            <span className="text-[#64748b]">Vector chunks: </span>
            <strong className="font-mono tabular-nums text-[#0f172a]">
              {health.total_vectors ?? "—"}
            </strong>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-[#64748b]">Vector store:</span>
            <StatusBadge status={health.chromadb?.status || "unavailable"} />
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-[#64748b]">Embedding provider:</span>
            <StatusBadge status={health.embedding_provider?.status || "not_configured"} />
          </div>
        </div>
      )}

      {/* Split Workspace matching Image 6: Chat Stream (Left) + Sources & Evidence (Right) */}
      <div className="grid items-start gap-5 xl:grid-cols-12">
        {/* Left: Conversation + Suggestions + Composer */}
        <div className="flex flex-col gap-4 xl:col-span-8">
          <div className="min-h-[340px] space-y-5">
            {messages.length > 0 ? (
              <section aria-label="Conversation history" className="space-y-5">
                {messages.map((entry) => (
                  <AnswerMessageCard
                    key={entry.id}
                    entry={entry}
                    isActiveMessage={activeEntry?.id === entry.id}
                    activeChunkId={activeEntry?.id === entry.id ? activeChunkId : null}
                    onFocusMessage={handleFocusMessage}
                    onSelectCitation={handleSelectCitation}
                  />
                ))}
              </section>
            ) : !asking && health && indexedCount === 0 ? (
              <EmptyState
                icon={FileText}
                title="No indexed documents available"
                description="Upload PDF or TXT maintenance manuals in the Document Library before asking grounded questions."
                action={
                  <Link
                    to="/documents"
                    className="inline-flex h-10 items-center gap-1.5 rounded-[10px] bg-[#1463f3] px-4 text-sm font-medium text-white hover:bg-[#0e52d4]"
                  >
                    Go to Document Library
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                }
              />
            ) : (
              <section className="ops-card flex flex-col items-center justify-center px-6 py-12 text-center">
                <span className="flex h-12 w-12 items-center justify-center rounded-[14px] bg-[#edf4ff] text-[#1463f3]">
                  <BookOpen className="h-6 w-6" aria-hidden="true" />
                </span>
                <h2 className="mt-4 text-[17px] font-bold text-[#0f172a]">
                  Ready to search your maintenance documentation
                </h2>
                <p className="mt-1.5 max-w-md text-[13.5px] leading-relaxed text-[#64748b]">
                  Every answer is grounded strictly in retrieved ChromaDB passages with
                  allow-list verified citations. Unsupported questions are refused instead of guessed.
                </p>
              </section>
            )}

            {asking && (
              <div className="ops-card flex items-center gap-3 px-5 py-4 text-sm text-[#475569]">
                <Loader2 className="h-4 w-4 animate-spin text-[#1463f3]" aria-hidden="true" />
                Retrieving relevant passages and validating citations…
              </div>
            )}
          </div>

          {requestError && (
            <ErrorBanner
              title="Assistant request failed"
              message={requestError}
              onRetry={query.trim().length >= 3 ? () => handleAsk(query) : undefined}
            />
          )}

          {/* Try Asking Suggestions matching Image 6 */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 text-[12px] font-bold text-[#0f172a]">
              <Zap className="h-3.5 w-3.5 text-[#f59e0b]" aria-hidden="true" />
              Try asking
            </span>
            {EXAMPLE_QUESTIONS.map((sample) => (
              <button
                key={sample}
                type="button"
                disabled={asking}
                onClick={() => setQuery(sample)}
                className="rounded-full border border-[#c6dcff] bg-[#edf4ff] px-3 py-1 text-[12px] font-medium text-[#1463f3] transition-colors hover:bg-[#dceaff] disabled:opacity-55"
              >
                {sample}
              </button>
            ))}
          </div>

          {/* Rounded White Composer matching Image 6 */}
          <form onSubmit={handleSubmit} noValidate className="space-y-2.5">
            <div className="ops-card flex flex-col gap-2 p-2.5 sm:flex-row sm:items-end">
              <div className="flex-1 min-w-0">
                <label htmlFor="rag-question-input" className="visually-hidden">
                  Ask a maintenance question
                </label>
                <textarea
                  id="rag-question-input"
                  rows={2}
                  value={query}
                  maxLength={MAX_QUERY_LENGTH}
                  onChange={(event) => {
                    setQuery(event.target.value);
                    if (validationError) setValidationError("");
                  }}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" && !event.shiftKey) {
                      event.preventDefault();
                      handleAsk(query);
                    }
                  }}
                  aria-invalid={validationError ? "true" : undefined}
                  aria-describedby={validationError ? "rag-question-error" : "rag-question-hint"}
                  placeholder="Ask a maintenance question…"
                  className="w-full resize-none rounded-[10px] border border-transparent bg-transparent px-3 py-2 text-[14px] text-[#0f172a] placeholder:text-[#94a3b8] focus:border-[#c6dcff] focus:bg-[#f8fbff]"
                />
              </div>

              <div className="flex shrink-0 items-center justify-end gap-2 px-1 pb-1">
                <label htmlFor="rag-top-k" className="text-[11px] font-medium text-[#64748b]">
                  Top-K
                </label>
                <select
                  id="rag-top-k"
                  value={topK}
                  onChange={(event) => setTopK(Number(event.target.value))}
                  className="h-9 rounded-[9px] border border-[#cdd6e5] bg-[#f8fbff] px-2 text-xs font-semibold text-[#0f172a]"
                >
                  {[1, 3, 5, 8, 10].map((val) => (
                    <option key={val} value={val}>
                      {val}
                    </option>
                  ))}
                </select>

                <button
                  type="submit"
                  disabled={asking}
                  aria-label="Ask Assistant"
                  className="inline-flex h-10 items-center gap-1.5 rounded-[10px] bg-[#1463f3] px-4 text-sm font-semibold text-white shadow-[0_2px_6px_rgba(20,99,243,0.24)] transition-colors hover:bg-[#0e52d4] disabled:opacity-55"
                >
                  {asking ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Send className="h-4 w-4" aria-hidden="true" />
                  )}
                  <span className="hidden sm:inline">Ask</span>
                </button>
              </div>
            </div>

            {validationError && (
              <p
                id="rag-question-error"
                role="alert"
                className="px-1 text-xs font-medium text-[#d92d3a]"
              >
                {validationError}
              </p>
            )}

            <p id="rag-question-hint" className="flex items-start gap-1.5 px-1 text-[11.5px] leading-snug text-[#64748b]">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#64748b]" aria-hidden="true" />
              <span>
                Answers are generated from your uploaded documents and may be incomplete.
                Always follow approved site procedures and qualified personnel. Press{" "}
                <kbd className="ops-kbd">Enter</kbd> to send.
              </span>
            </p>
          </form>
        </div>

        {/* Right Docked Sources & Evidence Panel matching Image 6 */}
        <aside
          aria-label="Sources and evidence"
          className="ops-card p-5 xl:col-span-4 xl:sticky xl:top-6"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-[15px] font-bold text-[#0f172a]">
              <Layers className="h-4 w-4 text-[#1463f3]" aria-hidden="true" />
              Sources & Evidence
            </h2>
            <span className="rounded-full border border-[#e3e9f2] bg-[#f4f7fc] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#475569]">
              {activeCitations.length}{" "}
              {activeCitations.length === 1 ? "source" : "sources"}
            </span>
          </div>
          <p className="mt-1 text-[12px] text-[#64748b]">
            Retrieved document passages that support the selected answer.
          </p>

          <div className="mt-4 space-y-3">
            {activeCitations.length === 0 ? (
              <div className="rounded-[12px] border border-dashed border-[#cdd6e5] bg-[#f8fbff] px-4 py-10 text-center">
                <FileText className="mx-auto h-6 w-6 text-[#94a3b8]" aria-hidden="true" />
                <p className="mt-2.5 text-[13px] font-semibold text-[#334155]">
                  {selectedIsInsufficient
                    ? "No supporting evidence for this answer"
                    : "No supporting sources yet"}
                </p>
                <p className="mt-1 text-[12px] text-[#64748b]">
                  {selectedIsInsufficient
                    ? "The uploaded documents did not provide citable passages for the selected response."
                    : "Citations and exact document excerpts will appear here after asking a question."}
                </p>
              </div>
            ) : (
              activeCitations.map((citation, index) => (
                <EvidenceCard
                  key={`${activeEntry.id}-${citation.chunk_id}`}
                  citation={citation}
                  index={index}
                  highlighted={activeChunkId === citation.chunk_id}
                  onSelect={() => handleSelectCitation(activeEntry.id, citation.chunk_id)}
                />
              ))
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
