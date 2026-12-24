export function FileTypeBadge({ fileType }) {
  const upper = (fileType || "").toUpperCase();
  const isPdf = upper === "PDF";
  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-semibold ${
        isPdf
          ? "border-[#fcc9ce] bg-[#ffeef0] text-[#d92d3a]"
          : "border-[#c6dcff] bg-[#edf4ff] text-[#1463f3]"
      }`}
    >
      {upper || "FILE"}
    </span>
  );
}

export function formatFileSize(bytes) {
  if (bytes == null || Number.isNaN(bytes)) return "—";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
