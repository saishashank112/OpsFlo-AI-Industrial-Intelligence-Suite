import { FileText } from "lucide-react";
import { shortenId } from "../../utils/formatters";

export default function RetrievalResultCard({ item, rank }) {
  return (
    <article className="rounded-xl border border-slate-200 bg-white p-5">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-3.5">
        <div className="flex items-start gap-2.5 min-w-0">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-blue-50 text-xs font-semibold text-blue-800">
            {rank}
          </span>
          <div className="min-w-0">
            <h3 className="flex items-center gap-1.5 break-all text-sm font-semibold text-slate-900">
              <FileText className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
              <span>{item.filename}</span>
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              {item.page_number !== null && item.page_number !== undefined
                ? `Page ${item.page_number} · `
                : ""}
              Chunk #{item.chunk_index} · Doc{" "}
              <span className="font-mono">{shortenId(item.document_id)}</span>
            </p>
          </div>
        </div>

        <div className="text-right">
          <p className="inline-flex items-center rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-xs font-semibold tabular-nums text-blue-900">
            Similarity: {item.similarity.toFixed(3)}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">
            Relevance score (not AI confidence)
          </p>
        </div>
      </div>

      <p className="mt-4 whitespace-pre-wrap text-sm leading-relaxed text-slate-800">
        {item.content}
      </p>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-[11px] text-slate-500">
        <span className="font-mono">chunk_id: {item.chunk_id}</span>
        <span className="tabular-nums">cosine distance: {item.distance.toFixed(3)}</span>
      </div>
    </article>
  );
}
