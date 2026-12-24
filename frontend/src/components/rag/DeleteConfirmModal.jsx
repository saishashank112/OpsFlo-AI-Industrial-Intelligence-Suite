import { useEffect, useRef } from "react";
import { Loader2, Trash2 } from "lucide-react";

export default function DeleteConfirmModal({
  documentRecord,
  deleting,
  onCancel,
  onConfirm,
}) {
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
      aria-labelledby="delete-doc-title"
      onCancel={(event) => {
        event.preventDefault();
        if (!deleting) onCancel();
      }}
      className="m-auto w-[min(92vw,28rem)] rounded-[16px] border border-[#e3e9f2] bg-white p-6 text-[#0f172a] shadow-[var(--shadow-md)] backdrop:bg-[#06122e]/45"
    >
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-[#ffeef0] text-[#d92d3a]">
          <Trash2 className="h-5 w-5" aria-hidden="true" />
        </div>
        <div>
          <h2 id="delete-doc-title" className="text-base font-bold text-[#0f172a]">
            Delete Document?
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-[#475569]">
            This will remove{" "}
            <strong className="break-all text-[#0f172a]">
              {documentRecord.original_filename}
            </strong>{" "}
            and all associated ChromaDB vector chunks.
          </p>
        </div>
      </div>

      <div className="mt-6 flex justify-end gap-2.5">
        <button
          type="button"
          onClick={onCancel}
          disabled={deleting}
          className="rounded-[10px] border border-[#cdd6e5] bg-white px-4 py-2 text-sm font-medium text-[#334155] hover:bg-[#f4f7fc] disabled:opacity-60"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={deleting}
          className="inline-flex items-center gap-1.5 rounded-[10px] bg-[#d92d3a] px-4 py-2 text-sm font-semibold text-white hover:bg-[#b91c1c] disabled:opacity-60"
        >
          {deleting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
          {deleting ? "Deleting…" : "Confirm Delete"}
        </button>
      </div>
    </dialog>
  );
}
