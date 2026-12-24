import { useEffect } from "react";
import { Link } from "react-router-dom";
import PageHeader from "../components/common/PageHeader";

export default function NotFound() {
  useEffect(() => {
    document.title = "Page Not Found | OpsFlo AI";
  }, []);

  return (
    <div>
      <PageHeader
        meta="Error 404"
        title="Page Not Found"
        subtitle="The requested route does not exist in OpsFlo AI."
      />
      <div className="flex flex-wrap gap-3">
        <Link
          to="/dashboard"
          className="inline-flex h-9 items-center rounded-[var(--radius-control)] bg-[#1d4ed8] px-4 text-sm font-medium text-white hover:bg-[#1e40af]"
        >
          Return to Overview
        </Link>
        <Link
          to="/"
          className="inline-flex h-9 items-center rounded-[var(--radius-control)] border border-[var(--border-strong)] bg-white px-4 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
        >
          Product Home
        </Link>
      </div>
    </div>
  );
}
