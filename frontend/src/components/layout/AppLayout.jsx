import { useEffect, useRef, useState } from "react";
import {
  Activity,
  BookOpen,
  ClipboardList,
  FileText,
  LayoutGrid,
  Menu,
  Search,
  Wrench,
} from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import Sidebar from "./Sidebar";
import StatusBadge from "../common/StatusBadge";
import { HeaderSkyline } from "../common/IndustrialArtwork";
import { fetchReadiness } from "../../services/healthService";

const ROUTE_META = {
  "/dashboard": { label: "Overview", icon: LayoutGrid },
  "/maintenance": { label: "Maintenance Agent", icon: Wrench },
  "/history": { label: "Complaint History", icon: ClipboardList },
  "/rag": { label: "RAG Assistant", icon: BookOpen },
  "/documents": { label: "Document Library", icon: FileText },
  "/status": { label: "System Status", icon: Activity },
};

export default function AppLayout({ children }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [apiStatus, setApiStatus] = useState("loading");
  const [quickQuery, setQuickQuery] = useState("");
  const searchInputRef = useRef(null);
  const { pathname } = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    let active = true;
    fetchReadiness()
      .then((res) => {
        if (active) setApiStatus(res.ok ? "ready" : "not_ready");
      })
      .catch(() => {
        if (active) setApiStatus("offline");
      });
    return () => {
      active = false;
    };
  }, []);

  // Wire Ctrl+K / Cmd+K shortcut to focus global top-bar search
  useEffect(() => {
    const onKey = (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const handleGlobalSearch = (event) => {
    event.preventDefault();
    const q = quickQuery.trim();
    if (!q) return;
    navigate(`/history?search=${encodeURIComponent(q)}`);
    setQuickQuery("");
  };

  const meta = ROUTE_META[pathname] || { label: "Workspace", icon: LayoutGrid };
  const PageIcon = meta.icon;

  return (
    /* h-dvh + overflow-hidden guarantees the deep navy sidebar stays FIXED while ONLY <main> scrolls */
    <div className="flex h-dvh overflow-hidden bg-[var(--bg-app)]">
      <a
        href="#main-heading"
        className="visually-hidden fixed left-3 top-3 z-50 rounded-[10px] bg-[#1463f3] px-3 py-2 text-sm font-medium text-white shadow-lg"
      >
        Skip to main content
      </a>

      <Sidebar
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
        mobileOpen={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
      />

      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        {/* Crisp white sticky top header matching Images 2–6 */}
        <header className="flex h-[60px] shrink-0 items-center justify-between gap-4 border-b border-[var(--border-subtle)] bg-white px-4 sm:px-6 lg:px-7">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-sidebar-drawer"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] lg:hidden"
            >
              <Menu className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" />
              <span className="visually-hidden">Open navigation menu</span>
            </button>
            <PageIcon
              className="hidden h-[17px] w-[17px] shrink-0 text-[#1463f3] sm:block"
              strokeWidth={2}
              aria-hidden="true"
            />
            <span className="truncate text-[15px] font-semibold text-[#0f172a]">
              {meta.label}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <form
              onSubmit={handleGlobalSearch}
              className="relative hidden md:block"
              role="search"
              aria-label="Global complaint search"
            >
              <Search
                className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#64748b]"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <input
                ref={searchInputRef}
                type="search"
                value={quickQuery}
                onChange={(e) => setQuickQuery(e.target.value)}
                placeholder="Search complaints, documents, or ask…"
                aria-label="Search complaints, documents, or ask a question"
                className="h-9 w-[280px] rounded-[10px] border border-[var(--border-subtle)] bg-[#f6f8fc] pl-9 pr-14 text-[13px] text-[#0f172a] placeholder:text-[#7c8ca3] transition-colors focus:border-[#1463f3] focus:bg-white lg:w-[320px]"
              />
              <span className="ops-kbd pointer-events-none absolute right-2.5 top-[7px]">
                Ctrl K
              </span>
            </form>

            <Link
              to="/status"
              title="View backend system status"
              className="inline-flex items-center gap-2 rounded-full border border-transparent p-1 transition-colors hover:border-[var(--border-subtle)] hover:bg-[var(--bg-subtle)]"
            >
              <StatusBadge
                status={apiStatus}
                label={
                  apiStatus === "ready"
                    ? "Connected"
                    : apiStatus === "not_ready"
                      ? "Not ready"
                      : apiStatus === "offline"
                        ? "Offline"
                        : "Checking"
                }
              />
            </Link>

            <Link
              to="/dashboard"
              className="hidden items-center gap-2 rounded-full pl-1 pr-2.5 py-1 transition-colors hover:bg-[var(--bg-subtle)] sm:inline-flex"
              title="OpsFlo AI Workspace"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#1463f3] text-xs font-semibold text-white">
                OF
              </span>
              <span className="hidden text-[13px] font-medium text-[#0f172a] xl:inline">
                OpsFlo Suite
              </span>
            </Link>
          </div>
        </header>

        {/* Independently scrollable main viewport with faint industrial skyline watermark */}
        <main
          data-testid="workspace-main"
          className="ops-scroll relative min-h-0 flex-1 overflow-y-auto"
        >
          <HeaderSkyline />
          <div className="ops-enter relative z-10 mx-auto w-full max-w-[1400px] px-4 py-6 sm:px-6 lg:px-7">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
