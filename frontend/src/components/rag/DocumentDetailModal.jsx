import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import StatusBadge from "../common/StatusBadge";
import { FileTypeBadge, formatFileSize } from "./DocumentBadges";
import { formatTimestamp } from "../../utils/formatters";

export default function DocumentDetailModal({ documentRecord, onClose }) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (documentRecord) {
      if (typeof dialog.showModal === "function" && !dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [documentRecord]);

  if (!documentRecord) return null;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="document-detail-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === dialogRef.current) onClose();
      }}
      className="m-auto w-[min(92vw,42rem)] rounded-[16px] border border-[#e3e9f2] bg-white p-0 text-[#0f172a] shadow-[var(--shadow-md)] backdrop:bg-[#06122e]/45"
    >
      <div className="flex items-center justify-between border-b border-[#e3e9f2] px-6 py-4">
        <h2 id="document-detail-title" className="text-base font-bold text-[#0f172a]">
          Document Details
        </h2>
        <button
          type="button"
          onClick={onClose}
          className="rounded-[8px] p-1.5 text-[#64748b] hover:bg-[#f1f5fb] hover:text-[#0f172a]"
          aria-label="Close document details"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      <div className="space-y-5 p-6">
        <div className="flex flex-wrap items-center gap-2">
          <FileTypeBadge fileType={documentRecord.file_type} />
          <StatusBadge status={documentRecord.indexing_status} />
          <span className="text-xs text-slate-500">
            {formatFileSize(documentRecord.file_size)}
          </span>
        </div>

        <div>
          <p className="text-xs font-medium text-slate-500">Filename</p>
          <p className="mt-1 break-all text-sm font-semibold text-slate-900">
            {documentRecord.original_filename}
          </p>
        </div>

        {documentRecord.error_message && (
          <div
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-800"
          >
            <p className="font-semibold">Ingestion Error</p>
            <p className="mt-0.5">{documentRecord.error_message}</p>
          </div>
        )}

        <dl className="grid gap-3 border-t border-slate-200 pt-4 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs font-medium text-slate-500">Document ID</dt>
            <dd className="mt-0.5 break-all font-mono text-xs text-slate-800">
              {documentRecord.id}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-500">Vector Collection</dt>
            <dd className="mt-0.5 font-mono text-xs text-slate-800">
              {documentRecord.vector_collection}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-500">Pages</dt>
            <dd className="mt-0.5 tabular-nums text-slate-800">
              {documentRecord.total_pages}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-500">Chunks Indexed</dt>
            <dd className="mt-0.5 tabular-nums text-slate-800">
              {documentRecord.total_chunks}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-500">Extraction Status</dt>
            <dd className="mt-0.5 capitalize text-slate-800">
              {documentRecord.extraction_status}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-500">Uploaded At</dt>
            <dd className="mt-0.5 text-slate-800">
              {formatTimestamp(documentRecord.created_at)}
            </dd>
          </div>
        </dl>
      </div>

      <div className="flex justify-end border-t border-slate-200 px-6 py-3.5">
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50"
        >
          Close
        </button>
      </div>
    </dialog>
  );
}
