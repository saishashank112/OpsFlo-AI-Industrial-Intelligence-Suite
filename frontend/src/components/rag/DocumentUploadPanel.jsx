import { useRef, useState } from "react";
import { CheckCircle2, CloudUpload, Loader2 } from "lucide-react";
import ErrorBanner from "../common/ErrorBanner";
import { uploadDocument } from "../../services/ragService";
import { extractApiError } from "../../services/api";
import { useToast } from "../../context/ToastContext";

const MAX_FILE_SIZE_MB = 10;
const MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024;
const ALLOWED_EXTS = [".pdf", ".txt"];

export default function DocumentUploadPanel({ onUploaded }) {
  const inputRef = useRef(null);
  const { showToast } = useToast();
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const validateClientFile = (file) => {
    const name = (file?.name || "").toLowerCase();
    if (!ALLOWED_EXTS.some((ext) => name.endsWith(ext))) {
      return "Unsupported file type. Please choose a PDF (.pdf) or plain text (.txt) file.";
    }
    if (file.size === 0) {
      return "Selected file is empty.";
    }
    if (file.size > MAX_FILE_SIZE_BYTES) {
      return `File exceeds the ${MAX_FILE_SIZE_MB} MB upload limit.`;
    }
    return null;
  };

  const handleFile = async (file) => {
    if (!file) return;
    setError("");
    setSuccessMsg("");

    const validationError = validateClientFile(file);
    if (validationError) {
      setError(validationError);
      return;
    }

    setUploading(true);
    setProgress(0);
    try {
      const result = await uploadDocument(file, setProgress);
      setProgress(100);
      const msg = `Indexed "${result.filename}" (${result.total_pages} page(s), ${result.total_chunks} chunk(s)).`;
      setSuccessMsg(msg);
      showToast({ title: "Document indexed", description: msg, tone: "success" });
      if (onUploaded) onUploaded(result);
    } catch (err) {
      const errMsg = extractApiError(err);
      setError(errMsg);
      showToast({ title: "Upload failed", description: errMsg, tone: "error" });
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  return (
    <section aria-label="Upload maintenance document" className="space-y-3">
      <div
        onDragOver={(event) => {
          event.preventDefault();
          if (!uploading) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          if (uploading) return;
          handleFile(event.dataTransfer?.files?.[0]);
        }}
        className={`flex flex-col items-center justify-center rounded-[16px] border-2 border-dashed px-6 py-7 text-center transition-colors ${
          dragging
            ? "border-[#1463f3] bg-[#e5f0ff]"
            : "border-[#9bc2fc] bg-[#f4f9ff] hover:border-[#5a97f8]"
        }`}
      >
        <div className="mb-2.5 flex h-11 w-11 items-center justify-center rounded-full bg-white text-[#1463f3] shadow-[0_2px_8px_rgba(20,99,243,0.12)]">
          {uploading ? (
            <Loader2 className="h-5 w-5 animate-spin" strokeWidth={2} aria-hidden="true" />
          ) : (
            <CloudUpload className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
          )}
        </div>

        <input
          ref={inputRef}
          id="document-file-input"
          type="file"
          accept=".pdf,.txt,application/pdf,text/plain"
          disabled={uploading}
          onChange={(event) => handleFile(event.target.files?.[0])}
          className="visually-hidden"
        />

        <p className="text-[14.5px] font-semibold text-[#0f172a]">
          {uploading ? (
            progress < 100
              ? `Uploading document… ${progress}%`
              : "Extracting, chunking, embedding, and indexing…"
          ) : (
            <>
              Drag & drop documents here or{" "}
              <button
                type="button"
                disabled={uploading}
                onClick={() => inputRef.current?.click()}
                className="font-bold text-[#1463f3] underline decoration-[#1463f3]/40 underline-offset-2 hover:text-[#0e52d4] disabled:opacity-60"
              >
                click to browse
              </button>
            </>
          )}
        </p>

        <p className="mt-1 text-[12px] text-[#64748b]">
          Supported formats: PDF, TXT <span className="mx-1.5 text-[#cbd5e1]">|</span> Max file size:{" "}
          {MAX_FILE_SIZE_MB} MB <span className="mx-1.5 text-[#cbd5e1]">|</span> No OCR for scanned PDFs{" "}
          <span className="mx-1.5 text-[#cbd5e1]">|</span> SHA-256 deduplication enabled
        </p>

        {uploading && (
          <div className="mt-3.5 w-full max-w-xs">
            <div className="h-1.5 overflow-hidden rounded-full bg-[#dbeafe]">
              <div
                className="h-full rounded-full bg-[#1463f3] transition-all"
                style={{ width: `${Math.max(progress, 8)}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {successMsg && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-[10px] border border-[#b3e5c5] bg-[#e8f8ee] px-4 py-2.5 text-[13px] font-medium text-[#15803d]"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
          <span>{successMsg}</span>
        </div>
      )}

      {error && <ErrorBanner title="Upload failed" message={error} />}
    </section>
  );
}
