import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Menu, X } from "lucide-react";
import BrandMark from "../common/BrandMark";

const NAV_LINKS = [
  { href: "#product", label: "Product" },
  { href: "#capabilities", label: "Capabilities" },
  { href: "#how-it-works", label: "How It Works" },
  { href: "#safety", label: "Safety" },
];

export default function LandingNavbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  return (
    <header
      className={`sticky top-0 z-40 border-b transition-[background-color,border-color,box-shadow] duration-200 ${
        scrolled
          ? "border-[#dce5f2] bg-white/92 shadow-[0_6px_20px_rgba(7,20,51,0.06)] backdrop-blur-md"
          : "border-[#e6ecf5] bg-white/90 backdrop-blur-sm"
      }`}
    >
      <div className="mx-auto flex h-[68px] max-w-[1320px] items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link to="/" className="flex items-center focus-visible:outline-[#1463f3]">
          <BrandMark />
        </Link>

        <nav aria-label="Primary" className="hidden items-center gap-8 md:flex">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="text-[13.5px] font-medium text-[#334155] transition-colors duration-150 hover:text-[#1463f3]"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          <Link
            to="/status"
            className="inline-flex h-9 items-center px-3 text-[13px] font-medium text-[#42526b] transition-colors hover:text-[#0b162e]"
          >
            System Status
          </Link>
          <Link
            to="/dashboard"
            className="inline-flex h-10 items-center gap-1.5 rounded-[10px] bg-[#1463f3] px-4 text-[13.5px] font-semibold text-white shadow-[0_3px_12px_rgba(20,99,243,0.26)] transition-[background-color,transform] duration-150 hover:bg-[#0e52d4] active:scale-[0.98]"
          >
            Open Workspace
            <ArrowRight className="h-3.5 w-3.5" strokeWidth={2.2} aria-hidden="true" />
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-expanded={menuOpen}
          aria-controls="landing-mobile-menu"
          aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
          className="inline-flex h-10 w-10 items-center justify-center rounded-[10px] border border-[#dce5f2] bg-white text-[#0b162e] transition-colors hover:bg-[#f4f7fc] md:hidden"
        >
          {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {menuOpen && (
        <div
          id="landing-mobile-menu"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation"
          className="fixed inset-x-0 top-[68px] bottom-0 z-50 border-t border-[#e2e8f2] bg-white px-5 py-6 md:hidden"
        >
          <nav aria-label="Mobile" className="flex flex-col gap-1">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMenuOpen(false)}
                className="rounded-[10px] px-3 py-3 text-[15px] font-medium text-[#0b162e] transition-colors hover:bg-[#f4f7fd]"
              >
                {link.label}
              </a>
            ))}
            <Link
              to="/status"
              onClick={() => setMenuOpen(false)}
              className="rounded-[10px] px-3 py-3 text-[15px] font-medium text-[#0b162e] transition-colors hover:bg-[#f4f7fd]"
            >
              System Status
            </Link>
            <div className="mt-4 border-t border-[#e2e8f2] pt-4">
              <Link
                to="/dashboard"
                onClick={() => setMenuOpen(false)}
                className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-[10px] bg-[#1463f3] px-5 text-[15px] font-semibold text-white shadow-[0_4px_14px_rgba(20,99,243,0.28)]"
              >
                Open Workspace
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
