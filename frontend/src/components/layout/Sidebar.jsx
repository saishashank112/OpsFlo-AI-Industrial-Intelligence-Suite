import { useEffect } from "react";
import { Link, NavLink } from "react-router-dom";
import {
  Activity,
  BarChart3,
  BookOpen,
  ClipboardList,
  ExternalLink,
  FileText,
  Home,
  LayoutGrid,
  PanelLeftClose,
  PanelLeftOpen,
  Wrench,
  X,
} from "lucide-react";
import BrandMark from "../common/BrandMark";
import { API_DOCS_URL } from "../../services/api";
import { SidebarBlueprint } from "../common/IndustrialArtwork";

const PRIMARY_ITEMS = [
  { to: "/dashboard", label: "Overview", icon: LayoutGrid },
  { to: "/maintenance", label: "Maintenance Agent", icon: Wrench },
  { to: "/history", label: "Complaint History", icon: ClipboardList },
  { to: "/rag", label: "RAG Assistant", icon: BookOpen },
  { to: "/documents", label: "Document Library", icon: FileText },
  { to: "/status", label: "System Status", icon: Activity },
];

function SidebarContent({ collapsed, onToggleCollapse, onClose, onNavigate }) {
  return (
    <div className="ops-sidebar-bg relative flex h-full flex-col overflow-hidden text-white">
      {/* Brand Header */}
      <div
        className={`flex h-16 shrink-0 items-center border-b border-white/10 ${
          collapsed ? "justify-center px-2" : "justify-between px-4"
        }`}
      >
        <Link
          to="/"
          onClick={onNavigate}
          className="flex items-center rounded-[10px] py-1 focus-visible:outline-[#60a5fa]"
          title="OpsFlo AI Home"
        >
          <BrandMark compact={collapsed} dark />
        </Link>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation menu"
            className="inline-flex h-9 w-9 items-center justify-center rounded-[10px] text-white/75 hover:bg-white/10 hover:text-white lg:hidden"
          >
            <X className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Primary Navigation */}
      <nav
        aria-label="Primary"
        className="ops-scroll min-h-0 flex-1 overflow-y-auto px-3 py-4"
      >
        <ul className="space-y-1">
          {PRIMARY_ITEMS.map(({ to, label, icon: Icon }) => (
            <li key={to}>
              <NavLink
                to={to}
                onClick={onNavigate}
                title={collapsed ? label : undefined}
                className={({ isActive }) =>
                  [
                    "flex h-10 items-center rounded-[10px] text-[13.5px] font-medium transition-colors duration-150",
                    collapsed ? "justify-center px-0" : "gap-3 px-3.5",
                    isActive
                      ? "bg-[#1463f3] text-white shadow-[0_4px_14px_rgba(20,99,243,0.45)]"
                      : "text-[#c8d6ee] hover:bg-white/10 hover:text-white",
                  ].join(" ")
                }
              >
                <Icon className="h-[18px] w-[18px] shrink-0" strokeWidth={1.75} aria-hidden="true" />
                <span className={collapsed ? "visually-hidden" : "truncate"}>
                  {label}
                </span>
              </NavLink>
            </li>
          ))}
        </ul>

        {/* Secondary Workspace links matching reference images */}
        <div className="mt-7 border-t border-white/10 pt-5">
          {!collapsed && (
            <p className="mb-2 px-3.5 text-[11px] font-medium text-[#7b95c4]">
              Workspace
            </p>
          )}
          <ul className="space-y-1">
            <li>
              <Link
                to="/"
                onClick={onNavigate}
                title={collapsed ? "Product Home" : undefined}
                className={`flex h-9 items-center rounded-[10px] text-[13px] font-medium text-[#b5c7e6] transition-colors hover:bg-white/10 hover:text-white ${
                  collapsed ? "justify-center px-0" : "gap-3 px-3.5"
                }`}
              >
                <Home className="h-[16px] w-[16px] shrink-0" strokeWidth={1.75} aria-hidden="true" />
                <span className={collapsed ? "visually-hidden" : "truncate"}>
                  Product Home
                </span>
              </Link>
            </li>
            <li>
              <a
                href={API_DOCS_URL}
                target="_blank"
                rel="noreferrer"
                title={collapsed ? "API Docs (Swagger)" : undefined}
                className={`flex h-9 items-center rounded-[10px] text-[13px] font-medium text-[#b5c7e6] transition-colors hover:bg-white/10 hover:text-white ${
                  collapsed ? "justify-center px-0" : "justify-between px-3.5"
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <FileText className="h-[16px] w-[16px] shrink-0" strokeWidth={1.75} aria-hidden="true" />
                  <span className={collapsed ? "visually-hidden" : "truncate"}>
                    API Docs
                  </span>
                </span>
                {!collapsed && (
                  <ExternalLink className="h-3.5 w-3.5 shrink-0 opacity-70" aria-hidden="true" />
                )}
              </a>
            </li>
          </ul>
        </div>
      </nav>

      {/* Bottom pinned blueprint artwork + badge + collapse button */}
      <div className="shrink-0 px-3 pb-3 pt-1">
        {!collapsed && (
          <>
            <div className="mb-1 px-1">
              <SidebarBlueprint />
            </div>
            <div className="mb-2.5 flex items-center gap-2.5 rounded-[12px] border border-[#244280] bg-[#0e2558]/80 px-3 py-2.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] bg-[#1463f3]/25 text-[#60a5fa]">
                <BarChart3 className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              </span>
              <p className="text-[11.5px] font-medium leading-tight text-[#dbe8ff]">
                Industrial AI for Smarter Maintenance
              </p>
            </div>
          </>
        )}

        {onToggleCollapse && (
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-expanded={!collapsed}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className={`flex h-9 w-full items-center rounded-[10px] border border-white/15 bg-white/5 text-[12.5px] font-medium text-[#c8d6ee] transition-colors hover:bg-white/10 hover:text-white ${
              collapsed ? "justify-center px-0" : "gap-2.5 px-3"
            }`}
          >
            {collapsed ? (
              <PanelLeftOpen className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            ) : (
              <>
                <PanelLeftClose className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                <span>Collapse sidebar</span>
              </>
            )}
          </button>
        )}
      </div>
    </div>
  );
}

export default function Sidebar({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onClose,
}) {
  useEffect(() => {
    if (!mobileOpen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleKeyDown = (event) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [mobileOpen, onClose]);

  return (
    <>
      {/* Desktop fixed-height independent sidebar (NEVER scrolls with main content) */}
      <aside
        data-testid="desktop-sidebar"
        className={`hidden h-full shrink-0 flex-col transition-[width] duration-200 lg:flex ${
          collapsed ? "w-[72px]" : "w-[244px]"
        }`}
      >
        <SidebarContent
          collapsed={collapsed}
          onToggleCollapse={onToggleCollapse}
        />
      </aside>

      {/* Mobile slide-out drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Workspace navigation"
        >
          <button
            type="button"
            className="fixed inset-0 bg-[#06122e]/55 backdrop-blur-[1px]"
            onClick={onClose}
            aria-label="Dismiss navigation backdrop"
          />
          <aside
            id="mobile-sidebar-drawer"
            className="relative h-full w-[264px] max-w-[85vw] shadow-2xl"
          >
            <SidebarContent
              collapsed={false}
              onClose={onClose}
              onNavigate={onClose}
            />
          </aside>
        </div>
      )}
    </>
  );
}
