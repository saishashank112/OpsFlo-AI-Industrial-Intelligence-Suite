import { useEffect } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  ChevronDown,
  Cpu,
  Database,
  FileText,
  ShieldCheck,
} from "lucide-react";
import "../styles/landing.css";
import heroPlantImg from "../assets/hero-industrial-plant.jpg";
import LandingNavbar from "../components/landing/LandingNavbar";
import CapabilityShowcase from "../components/landing/CapabilityShowcase";
import HowItWorksTimeline from "../components/landing/HowItWorksTimeline";
import ProductExperienceSection from "../components/landing/ProductExperienceSection";
import SafetyAndFooter from "../components/landing/SafetyAndFooter";

const HERO_PILLARS = [
  { icon: Cpu, label: "Task 1 + Task 4 Architecture" },
  { icon: Database, label: "SQLite + Persistent ChromaDB" },
  { icon: FileText, label: "PDF & UTF-8 TXT Manuals" },
  { icon: ShieldCheck, label: "Allow-List Citation Checks" },
];

export default function LandingPage() {
  useEffect(() => {
    document.title = "OpsFlo AI — Industrial Intelligence Suite";

    // IntersectionObserver fallback only when native CSS scroll-driven view()
    // timelines aren't supported and user hasn't requested reduced motion.
    if (
      typeof window === "undefined" ||
      typeof CSS === "undefined" ||
      typeof IntersectionObserver === "undefined" ||
      !window.matchMedia("(prefers-reduced-motion: no-preference)").matches ||
      CSS.supports("(animation-timeline: view()) and (animation-range: entry)")
    ) {
      return undefined;
    }

    const targets = document.querySelectorAll(".ops-lp-reveal");
    targets.forEach((el) => el.classList.add("ops-lp-io-pending"));

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("ops-lp-io-visible");
            entry.target.classList.remove("ops-lp-io-pending");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );

    targets.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  return (
    <div className="ops-landing min-h-dvh bg-[#f5f8fd] text-[#0b162e]">
      <a
        href="#hero-heading"
        className="visually-hidden fixed left-3 top-3 z-50 rounded-[10px] bg-[#1463f3] px-3 py-2 text-sm font-medium text-white shadow-lg"
      >
        Skip to content
      </a>

      <LandingNavbar />

      <main>
        {/* Full-bleed Photorealistic Industrial Hero — no dashboard mockup or floating cards */}
        <section
          id="product"
          className="ops-lp-hero-shell relative overflow-hidden border-b border-[#0d2148] text-white"
        >
          {/* Full-width background photograph */}
          <img
            src={heroPlantImg}
            alt=""
            aria-hidden="true"
            loading="eager"
            decoding="async"
            fetchpriority="high"
            className="ops-lp-hero-photo pointer-events-none absolute inset-0 h-full w-full select-none"
          />

          {/* Dark-navy-to-transparent gradient overlay for crisp text contrast */}
          <div
            aria-hidden="true"
            className="ops-lp-hero-overlay pointer-events-none absolute inset-0"
          />

          {/* Subtle cool-blue atmospheric lighting */}
          <div
            aria-hidden="true"
            className="ops-lp-hero-vignette pointer-events-none absolute inset-0"
          />

          <div className="relative z-10 mx-auto flex min-h-[540px] max-w-[1320px] flex-col justify-between px-4 pt-16 pb-10 sm:min-h-[600px] sm:px-6 sm:pt-20 sm:pb-12 lg:min-h-[660px] lg:px-8 lg:pt-24">
            {/* Left-aligned hero copy — subtle entrance animation for text only */}
            <div className="max-w-[620px]">
              <p className="ops-lp-enter inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1 font-mono text-[11px] font-semibold tracking-[0.06em] text-[#e2ecff] backdrop-blur-xs">
                <span
                  className="h-1.5 w-1.5 rounded-full bg-[#f59e0b]"
                  aria-hidden="true"
                />
                AI-POWERED INDUSTRIAL INTELLIGENCE
              </p>

              <h1
                id="hero-heading"
                tabIndex={-1}
                className="ops-lp-enter ops-lp-delay-1 mt-6 text-[36px] font-semibold leading-[1.07] tracking-[-0.03em] text-white focus:outline-none sm:text-[50px] lg:text-[58px]"
              >
                Turn Maintenance Complexity Into{" "}
                <span className="relative inline-block text-[#60a5fa]">
                  Operational Clarity.
                  <svg
                    viewBox="0 0 280 12"
                    fill="none"
                    aria-hidden="true"
                    className="absolute -bottom-1.5 left-0 w-full"
                  >
                    <path
                      d="M3 8.5C72 2.2 198 2.4 277 7.5"
                      stroke="#f59e0b"
                      strokeWidth="3.2"
                      strokeLinecap="round"
                    />
                  </svg>
                </span>
              </h1>

              <p className="ops-lp-enter ops-lp-delay-2 mt-6 max-w-xl text-[16px] leading-[1.65] text-[#d5e2f7] sm:text-[17.5px]">
                Identify equipment issues, prioritize maintenance complaints, and get
                evidence-grounded answers from your technical documentation — all in
                one intelligent workspace.
              </p>

              <div className="ops-lp-enter ops-lp-delay-3 mt-9 flex flex-wrap items-center gap-3.5">
                <Link
                  to="/dashboard"
                  className="inline-flex h-12 items-center gap-2 rounded-[11px] bg-[#1463f3] px-6 text-[14.5px] font-semibold text-white shadow-[0_8px_24px_rgba(20,99,243,0.38)] transition-[background-color,transform] duration-150 hover:bg-[#2271ff] active:scale-[0.98]"
                >
                  Explore Workspace
                  <ArrowRight className="h-4 w-4" strokeWidth={2.2} aria-hidden="true" />
                </Link>

                <a
                  href="#capabilities"
                  className="inline-flex h-12 items-center gap-2 rounded-[11px] border border-white/25 bg-white/10 px-5 text-[14.5px] font-semibold text-white backdrop-blur-xs transition-colors hover:border-white/45 hover:bg-white/18"
                >
                  Explore Capabilities
                  <ChevronDown className="h-4 w-4 text-[#cbd5e1]" aria-hidden="true" />
                </a>
              </div>
            </div>

            {/* Grounded capability strip along hero foot */}
            <div className="mt-14 grid gap-3 border-t border-white/15 pt-6 sm:grid-cols-2 lg:grid-cols-4">
              {HERO_PILLARS.map(({ icon: Icon, label }) => (
                <div
                  key={label}
                  className="flex items-center gap-2.5 text-[13px] font-medium text-[#d8e5f9]"
                >
                  <Icon
                    className="h-4 w-4 shrink-0 text-[#60a5fa]"
                    strokeWidth={1.9}
                    aria-hidden="true"
                  />
                  <span>{label}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Distinct Capability Modules (Task 1 & Task 4) */}
        <CapabilityShowcase />

        {/* Horizontal Connected Workflow Timeline */}
        <HowItWorksTimeline />

        {/* 4 Alternating Split-Screen Workspace Showcases */}
        <ProductExperienceSection />

        {/* Dark Navy Industrial Safety, Final CTA & Footer */}
        <SafetyAndFooter />
      </main>
    </div>
  );
}
