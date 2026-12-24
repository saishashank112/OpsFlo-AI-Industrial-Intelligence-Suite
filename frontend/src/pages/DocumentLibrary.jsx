import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  Eye,
  File,
  FileText,
  HardDrive,
  Hash,
  Layers,
  RotateCcw,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { Link } from "react-router-dom";
import EmptyState from "../components/common/EmptyState";
import ErrorBanner from "../components/common/ErrorBanner";
import StatusBadge from "../components/common/StatusBadge";
import { SkeletonTable } from "../components/common/Skeleton";
import PastelStatCard from "../components/dashboard/StatCard";
import DocumentUploadPanel from "../components/rag/DocumentUploadPanel";
import DocumentDetailModal from "../components/rag/DocumentDetailModal";
import DeleteConfirmModal from "../components/rag/DeleteConfirmModal";
import { FileTypeBadge, formatFileSize } from "../components/rag/DocumentBadges";
import {
  deleteDocument,
  fetchDocuments,
  fetchRagHealth,
} from "../services/ragService";
import { extractApiError } from "../services/api";
import { formatTimestamp } from "../utils/formatters";
import { useToast } from "../context/ToastContext";

const FILE_TYPES = ["pdf", "txt"];

function DocFileIcon({ fileType }) {
  const isPdf = (fileType || "").toLowerCase() === "pdf";
  return (
    <span
      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-[7px] text-[9px] font-bold tracking-tight ${
        isPdf
          ? "bg-[#ffeef0] text-[#d92d3a] border border-[#fcc9ce]"
          : "bg-[#edf4ff] text-[#1463f3] border border-[#c6dcff]"
      }`}
      aria-hidden="true"
    >
      {isPdf ? "PDF" : "TXT"}
    </span>
  );
}

export default function DocumentLibrary() {
  const { showToast } = useToast();
  const [documents, setDocuments] = useState([]);
  const [allDocuments, setAllDocuments] = useState([]);
  const [ragHealth, setRagHealth] = useState(null);
  const [search, setSearch] = useState("");
  const [fileType, setFileType] = useState("");
  const [indexingStatus, setIndexingStatus] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [actionError, setActionError] = useState(null);
  const [selectedDoc, setSelectedDoc] = useState(null);
  const [modalDoc, setModalDoc] = useState(null);
  const [inspectorOpen, setInspectorOpen] = useState(true);
  const [docToDelete, setDocToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadDocuments = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [filteredRes, allRes, healthRes] = await Promise.allSettled([
        fetchDocuments({ search, fileType, indexingStatus }),
        fetchDocuments(),
        fetchRagHealth(),
      ]);
      if (filteredRes.status === "rejected") {
        throw filteredRes.reason;
      }
      const filteredRows = Array.isArray(filteredRes.value) ? filteredRes.value : [];
      const fullRows =
        allRes.status === "fulfilled" && Array.isArray(allRes.value)
          ? allRes.value
          : filteredRows;

      setDocuments(filteredRows);
      setAllDocuments(fullRows);
      setRagHealth(healthRes.status === "fulfilled" ? healthRes.value : null);

      setSelectedDoc((prev) => {
        if (prev && filteredRows.some((d) => d.id === prev.id)) {
          return filteredRows.find((d) => d.id === prev.id);
        }
        return filteredRows[0] || null;
      });
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setLoading(false);
    }
  }, [search, fileType, indexingStatus]);

  useEffect(() => {
    document.title = "Document Library | OpsFlo AI";
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadDocuments();
    }, 150);
    return () => clearTimeout(timer);
  }, [loadDocuments]);

  const handleConfirmDelete = async () => {
    if (!docToDelete) return;
    const targetName = docToDelete.original_filename;
    setDeleting(true);
    setActionError(null);
    try {
      await deleteDocument(docToDelete.id);
      setDocToDelete(null);
      if (selectedDoc?.id === docToDelete.id) {
        setSelectedDoc(null);
      }
      showToast({
        title: "Document deleted",
        description: `Removed "${targetName}" and its vector chunks.`,
        tone: "success",
      });
      await loadDocuments();
    } catch (err) {
      const msg = extractApiError(err);
      setActionError(msg);
      setDocToDelete(null);
      showToast({ title: "Deletion failed", description: msg, tone: "error" });
      await loadDocuments();
    } finally {
      setDeleting(false);
    }
  };

  const countAll = allDocuments.length;
  const countIndexed = allDocuments.filter((d) => d.indexing_status === "indexed").length;
  const countProcessing = allDocuments.filter(
    (d) => d.indexing_status === "processing" || d.indexing_status === "deleting"
  ).length;
  const countFailed = allDocuments.filter((d) => d.indexing_status === "failed").length;
  const totalChunks =
    ragHealth?.total_vectors ??
    allDocuments.reduce((sum, d) => sum + (Number(d.total_chunks) || 0), 0);
  const indexedPct = countAll > 0 ? `${Math.round((countIndexed / countAll) * 100)}% of total` : "No uploads yet";

  const statusTabs = [
    { key: "", label: "All Documents", count: countAll, Icon: Layers, activeColor: "text-[#1463f3] border-[#1463f3]" },
    { key: "indexed", label: "Indexed", count: countIndexed, Icon: CheckCircle2, activeColor: "text-[#15803d] border-[#15803d]" },
    { key: "processing", label: "Processing", count: countProcessing, Icon: Clock, activeColor: "text-[#d97706] border-[#d97706]" },
    { key: "failed", label: "Failed", count: countFailed, Icon: AlertCircle, activeColor: "text-[#d92d3a] border-[#d92d3a]" },
  ];

  const hasFilters = Boolean(search.trim() || fileType || indexingStatus);
  const handleResetFilters = () => {
    setSearch("");
    setFileType("");
    setIndexingStatus("");
  };

  const handleRowClick = (doc) => {
    setSelectedDoc(doc);
    setInspectorOpen(true);
    if (typeof window !== "undefined" && window.innerWidth < 1280) {
      setModalDoc(doc);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header matching Image 5 */}
      <div className="flex items-start gap-3">
        <span className="mt-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-[#edf4ff] text-[#1463f3]">
          <Layers className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
        </span>
        <div>
          <h1
            id="main-heading"
            tabIndex={-1}
            className="text-[28px] font-bold leading-tight tracking-[-0.025em] text-[#0f172a] focus:outline-none"
          >
            Maintenance Knowledge Library
          </h1>
          <p className="mt-0.5 text-sm text-[#475569]">
            Upload, process, and search your technical manuals and maintenance documents.
          </p>
        </div>
      </div>

      {/* 4 Pastel KPI Cards matching Image 5 */}
      <section aria-label="Knowledge library metrics" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <PastelStatCard
          icon={FileText}
          tone="blue"
          label="Total Documents"
          value={countAll}
          hint="PDF & TXT manuals"
        />
        <PastelStatCard
          icon={Layers}
          tone="blue"
          label="Indexed Chunks"
          value={totalChunks}
          hint="Stored in ChromaDB"
        />
        <PastelStatCard
          icon={CheckCircle2}
          tone="green"
          label="Indexed"
          value={countIndexed}
          hint={indexedPct}
        />
        <PastelStatCard
          icon={Clock}
          tone="amber"
          label="Processing"
          value={countProcessing}
          hint={countFailed > 0 ? `${countFailed} failed` : "Currently indexing"}
        />
      </section>

      {/* Full-width Upload Dropzone matching Image 5 */}
      <DocumentUploadPanel onUploaded={loadDocuments} />

      {actionError && (
        <ErrorBanner title="Document action failed" message={actionError} />
      )}

      {/* Split Workspace: Table (Left) + Docked Document Details (Right on xl+) */}
      <div className="grid items-start gap-5 xl:grid-cols-12">
        <section
          aria-label="Search and filter documents"
          className={`ops-card overflow-hidden ${
            inspectorOpen && selectedDoc ? "xl:col-span-8" : "xl:col-span-12"
          }`}
        >
          {/* Underlined status tabs + inline search & file type filter */}
          <div className="flex flex-col gap-3 border-b border-[#e3e9f2] px-4 pt-3 pb-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-1" role="tablist" aria-label="Filter by indexing status">
              {statusTabs.map(({ key, label, count, Icon, activeColor }) => {
                const isActive = indexingStatus === key;
                return (
                  <button
                    key={label}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setIndexingStatus(key)}
                    className={`inline-flex items-center gap-1.5 border-b-2 px-3 py-2 text-[12.5px] font-semibold transition-colors ${
                      isActive
                        ? activeColor
                        : "border-transparent text-[#64748b] hover:text-[#0f172a]"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{label}</span>
                    <span className="font-mono text-[11.5px] tabular-nums opacity-80">
                      ({count})
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 sm:w-[190px] sm:flex-none">
                <label htmlFor="doc-search" className="visually-hidden">
                  Search documents
                </label>
                <Search
                  className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-[#64748b]"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <input
                  id="doc-search"
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search documents…"
                  className="h-8.5 w-full rounded-[9px] border border-[#cdd6e5] bg-[#f8fbff] pl-8 pr-2.5 text-[12.5px] text-[#0f172a] placeholder:text-[#7c8ca3] focus:border-[#1463f3] focus:bg-white"
                />
              </div>

              <label htmlFor="doc-type-filter" className="visually-hidden">
                File type
              </label>
              <select
                id="doc-type-filter"
                value={fileType}
                onChange={(event) => setFileType(event.target.value)}
                className="h-8.5 rounded-[9px] border border-[#cdd6e5] bg-white px-2.5 text-[12.5px] text-[#0f172a]"
              >
                <option value="">All types</option>
                {FILE_TYPES.map((item) => (
                  <option key={item} value={item}>
                    {item.toUpperCase()}
                  </option>
                ))}
              </select>

              {hasFilters && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  aria-label="Reset document filters"
                  className="inline-flex h-8.5 w-8.5 shrink-0 items-center justify-center rounded-[9px] border border-[#cdd6e5] bg-white text-[#475569] hover:bg-[#f4f7fc]"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          {loading && (
            <div className="p-4">
              <SkeletonTable rows={4} />
            </div>
          )}

          {!loading && error && (
            <div className="p-4">
              <ErrorBanner
                title="Unable to load documents"
                message={error}
                onRetry={loadDocuments}
              />
            </div>
          )}

          {!loading && !error && documents.length === 0 && (
            <div className="p-6">
              <EmptyState
                icon={FileText}
                title={
                  hasFilters
                    ? "No documents match your filters"
                    : "No documents uploaded yet"
                }
                description={
                  hasFilters
                    ? "Try clearing your search term or selecting a different file type or status."
                    : "Upload a PDF or UTF-8 TXT maintenance manual above to extract, chunk, embed, and store it in ChromaDB."
                }
                action={
                  hasFilters && (
                    <button
                      type="button"
                      onClick={handleResetFilters}
                      className="inline-flex h-9 items-center rounded-[10px] border border-[#cdd6e5] bg-white px-4 text-sm font-medium text-[#0f172a] hover:bg-[#f4f7fc]"
                    >
                      Clear filters
                    </button>
                  )
                }
              />
            </div>
          )}

          {!loading && !error && documents.length > 0 && (
            <div
              tabIndex={0}
              role="region"
              aria-label="Uploaded maintenance documents"
              className="overflow-x-auto"
            >
              <table className="w-full min-w-[640px] border-separate border-spacing-0 text-left text-[13px]">
                <caption className="visually-hidden">
                  Uploaded maintenance documents and indexing statuses
                </caption>
                <thead className="bg-[#f8fbff] text-[11.5px] font-semibold text-[#64748b]">
                  <tr>
                    <th scope="col" className="border-b border-[#e3e9f2] px-4 py-3">Document Name</th>
                    <th scope="col" className="border-b border-[#e3e9f2] px-3 py-3">Type</th>
                    <th scope="col" className="border-b border-[#e3e9f2] px-3 py-3">Status</th>
                    <th scope="col" className="border-b border-[#e3e9f2] px-3 py-3">Chunks</th>
                    <th scope="col" className="border-b border-[#e3e9f2] px-3 py-3">Uploaded At</th>
                    <th scope="col" className="border-b border-[#e3e9f2] px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e3e9f2]">
                  {documents.map((doc) => {
                    const isSelected = selectedDoc?.id === doc.id;
                    return (
                      <tr
                        key={doc.id}
                        onClick={() => handleRowClick(doc)}
                        className={`cursor-pointer transition-colors ${
                          isSelected ? "bg-[#edf4ff]" : "hover:bg-[#f6f9ff]"
                        }`}
                      >
                        <th scope="row" className="max-w-[260px] px-4 py-3 font-normal">
                          <div className="flex items-center gap-2.5">
                            <DocFileIcon fileType={doc.file_type} />
                            <div className="min-w-0">
                              <p className="truncate text-[13px] font-semibold text-[#0f172a]">
                                {doc.original_filename}
                              </p>
                              <p className="text-[11px] text-[#64748b]">
                                {formatFileSize(doc.file_size)} · {doc.total_pages}{" "}
                                {doc.total_pages === 1 ? "page" : "pages"}
                              </p>
                            </div>
                          </div>
                        </th>
                        <td className="px-3 py-3">
                          <FileTypeBadge fileType={doc.file_type} />
                        </td>
                        <td className="px-3 py-3">
                          <StatusBadge status={doc.indexing_status} />
                        </td>
                        <td className="px-3 py-3 font-mono text-[12.5px] font-medium tabular-nums text-[#0f172a]">
                          {doc.total_chunks}
                        </td>
                        <td className="whitespace-nowrap px-3 py-3 text-[11.5px] tabular-nums text-[#64748b]">
                          {formatTimestamp(doc.created_at)}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex justify-end gap-1">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedDoc(doc);
                                setModalDoc(doc);
                              }}
                              aria-label={`View details for ${doc.original_filename}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#1463f3] hover:bg-[#dceaff]"
                            >
                              <Eye className="h-4 w-4" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setDocToDelete(doc);
                              }}
                              aria-label={`Delete ${doc.original_filename}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#d92d3a] hover:bg-[#ffeef0]"
                            >
                              <Trash2 className="h-4 w-4" aria-hidden="true" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Right Docked Document Details Inspector on xl+ matching Image 5 */}
        {inspectorOpen && selectedDoc && (
          <aside
            aria-label="Selected document details"
            className="ops-card hidden flex-col p-5 xl:col-span-4 xl:flex"
          >
            <div className="flex items-start justify-between gap-2 border-b border-[#e3e9f2] pb-3.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <DocFileIcon fileType={selectedDoc.file_type} />
                <h2 className="truncate text-[14.5px] font-bold text-[#0f172a]">
                  {selectedDoc.original_filename}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setInspectorOpen(false)}
                aria-label="Close document inspector"
                className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[#64748b] hover:bg-[#f1f5fb]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              {/* Honest status banner matching Image 5 */}
              <div
                className={`flex items-center gap-2 rounded-[10px] border px-3.5 py-2.5 text-[13px] font-semibold ${
                  selectedDoc.indexing_status === "indexed"
                    ? "border-[#b3e5c5] bg-[#e8f8ee] text-[#15803d]"
                    : selectedDoc.indexing_status === "failed"
                      ? "border-[#fcc9ce] bg-[#ffeef0] text-[#d92d3a]"
                      : "border-[#c6dcff] bg-[#edf4ff] text-[#1463f3]"
                }`}
              >
                {selectedDoc.indexing_status === "indexed" ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                ) : selectedDoc.indexing_status === "failed" ? (
                  <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                ) : (
                  <Clock className="h-4 w-4 shrink-0" aria-hidden="true" />
                )}
                <span>
                  {selectedDoc.indexing_status === "indexed"
                    ? "Indexed successfully"
                    : selectedDoc.indexing_status === "failed"
                      ? "Ingestion failed"
                      : `Status: ${selectedDoc.indexing_status}`}
                </span>
              </div>

              {selectedDoc.error_message && (
                <div
                  role="alert"
                  className="rounded-[10px] border border-[#fcc9ce] bg-[#ffeef0] px-3.5 py-2.5 text-[12.5px] text-[#991b1b]"
                >
                  {selectedDoc.error_message}
                </div>
              )}

              <dl className="space-y-3 text-[12.5px]">
                <div className="flex items-start justify-between gap-2">
                  <dt className="flex items-center gap-1.5 text-[#64748b]">
                    <Hash className="h-3.5 w-3.5" aria-hidden="true" /> Document ID
                  </dt>
                  <dd className="max-w-[175px] truncate font-mono text-[11.5px] font-medium text-[#0f172a]" title={selectedDoc.id}>
                    {selectedDoc.id}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="flex items-center gap-1.5 text-[#64748b]">
                    <File className="h-3.5 w-3.5" aria-hidden="true" /> File Type
                  </dt>
                  <dd className="font-semibold uppercase text-[#0f172a]">
                    {selectedDoc.file_type}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="flex items-center gap-1.5 text-[#64748b]">
                    <HardDrive className="h-3.5 w-3.5" aria-hidden="true" /> File Size
                  </dt>
                  <dd className="font-medium tabular-nums text-[#0f172a]">
                    {formatFileSize(selectedDoc.file_size)}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="flex items-center gap-1.5 text-[#64748b]">
                    <Layers className="h-3.5 w-3.5" aria-hidden="true" /> Total Chunks
                  </dt>
                  <dd className="font-mono font-semibold tabular-nums text-[#0f172a]">
                    {selectedDoc.total_chunks}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="flex items-center gap-1.5 text-[#64748b]">
                    <FileText className="h-3.5 w-3.5" aria-hidden="true" /> Pages
                  </dt>
                  <dd className="font-medium tabular-nums text-[#0f172a]">
                    {selectedDoc.total_pages}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="flex items-center gap-1.5 text-[#64748b]">
                    <Calendar className="h-3.5 w-3.5" aria-hidden="true" /> Uploaded At
                  </dt>
                  <dd className="tabular-nums text-[#0f172a]">
                    {formatTimestamp(selectedDoc.created_at)}
                  </dd>
                </div>
                <div className="border-t border-[#e3e9f2] pt-3 flex items-center justify-between gap-2">
                  <dt className="text-[#64748b]">Vector Collection</dt>
                  <dd className="truncate font-mono text-[11px] text-[#334155]">
                    {selectedDoc.vector_collection}
                  </dd>
                </div>
              </dl>

              <div className="grid grid-cols-2 gap-2.5 pt-2">
                <Link
                  to="/rag"
                  className="inline-flex h-10 items-center justify-center gap-1.5 rounded-[10px] bg-[#1463f3] px-3 text-[13px] font-semibold text-white shadow-[0_2px_6px_rgba(20,99,243,0.22)] hover:bg-[#0e52d4]"
                >
                  <BookOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
                  Open in Assistant
                </Link>
                <button
                  type="button"
                  onClick={() => setDocToDelete(selectedDoc)}
                  className="inline-flex h-10 items-center justify-center gap-1.5 rounded-[10px] border border-[#fcc9ce] bg-white px-3 text-[13px] font-semibold text-[#d92d3a] hover:bg-[#ffeef0]"
                >
                  <Trash2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  Delete Document
                </button>
              </div>
            </div>
          </aside>
        )}
      </div>

      <DocumentDetailModal
        documentRecord={modalDoc}
        onClose={() => setModalDoc(null)}
      />

      <DeleteConfirmModal
        documentRecord={docToDelete}
        deleting={deleting}
        onCancel={() => setDocToDelete(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
