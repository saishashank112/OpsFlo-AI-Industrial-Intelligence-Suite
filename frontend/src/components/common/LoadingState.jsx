import { Loader2 } from "lucide-react";

export default function LoadingState({ label = "Loading data…" }) {
  return (
    <div
      role="status"
      className="flex items-center justify-center gap-2.5 rounded-xl border border-slate-200 bg-white px-6 py-12 text-sm font-medium text-slate-600"
    >
      <Loader2 className="h-4 w-4 animate-spin text-blue-700" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}
