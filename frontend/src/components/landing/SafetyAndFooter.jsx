import { Link } from "react-router-dom";
import {
  ArrowRight,
  Ban,
  Eye,
  FileCheck2,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  Workflow,
} from "lucide-react";
import BrandMark from "../common/BrandMark";
import { API_DOCS_URL } from "../../services/api";

const SAFETY_PILLARS = [
  {
    icon: FileCheck2,
    title: "Evidence-grounded answers",
    description:
      "Generation is restricted to retrieved chunks from uploaded manuals. Missing coverage returns an explicit insufficient-evidence refusal.",
  },
  {
    icon: Eye,
    title: "Traceable citations",
    description:
      "Every cited chunk ID is validated against the retrieval allow-list; filenames, pages, and excerpts come from trusted metadata, never the LLM.",
  },
  {
    icon: Workflow,
    title: "Transparent classification",
    description:
      "Each complaint record reports llm vs deterministic_fallback along with provider status and fallback reason.",
  },
  {
    icon: UserCheck,
    title: "Human supervision",
    description:
      "Designed as decision support for qualified maintenance personnel operating under approved site procedures.",
  },
  {
    icon: Ban,
    title: "No autonomous machine control",
    description:
      "OpsFlo AI never actuates physical equipment, claims a machine is safe, or bypasses interlocks and guards.",
  },
  {
    icon: ShieldAlert,
    title: "No invented safety procedures",
    description:
      "Prompt-injection boundaries treat uploaded text as untrusted data and refuse unsupported lockout/tagout or isolation steps.",
  },
];

export default function SafetyAndFooter() {
  return (
    <>
      {/* Visually Distinct Dark Navy Industrial Safety & Trust Section */}
      <section
        id="safety"
        className="ops-lp-navy-band relative overflow-hidden py-20 text-white lg:py-24"
      >
        <div
          aria-hidden="true"
          className="ops-lp-grid-dark pointer-events-none absolute inset-0 opacity-60"
        />
        <div className="relative z-10 mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8">
          <div className="ops-lp-reveal grid gap-10 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-7">
              <span className="inline-flex items-center gap-2 rounded-full border border-[#f59e0b]/40 bg-[#f59e0b]/15 px-3 py-1 font-mono text-[11px] font-semibold text-[#fcd34d]">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Industrial Safety & Trust
              </span>
              <h2 className="mt-4 text-[30px] font-semibold leading-[1.12] tracking-[-0.025em] text-white sm:text-[40px]">
                AI That Supports Decisions. Not Unsafe Automation.
              </h2>
            </div>
            <p className="text-[15px] leading-relaxed text-[#c6d6f0] lg:col-span-5">
              OpsFlo AI is a maintenance decision-support platform. It does not replace
              qualified personnel, approved site procedures, or equipment safety controls.
              We make no unverified compliance or certification claims.
            </p>
          </div>

          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {SAFETY_PILLARS.map(({ icon: Icon, title, description }) => (
              <div
                key={title}
                className="ops-lp-reveal rounded-[14px] border border-white/12 bg-white/[0.05] p-6 backdrop-blur-xs transition-colors hover:border-white/25 hover:bg-white/[0.08]"
              >
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-[10px] border border-[#60a5fa]/30 bg-[#1463f3]/20 text-[#93c5fd]">
                  <Icon className="h-5 w-5" strokeWidth={1.8} aria-hidden="true" />
                </span>
                <h3 className="mt-4 text-[16px] font-semibold text-white">{title}</h3>
                <p className="mt-2 text-[13.5px] leading-relaxed text-[#bfd0ec]">
                  {description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Final Conversion CTA */}
      <section className="relative overflow-hidden border-t border-[#e2e8f2] bg-white py-20 lg:py-24">
        <div
          aria-hidden="true"
          className="ops-lp-grid pointer-events-none absolute inset-0 opacity-75"
        />
        <div className="relative z-10 mx-auto max-w-[1000px] px-4 text-center sm:px-6 lg:px-8">
          <div className="ops-lp-reveal rounded-[24px] border border-[#dce5f2] bg-[linear-gradient(135deg,#071433_0%,#0c2459_60%,#12377d_100%)] px-6 py-14 text-white shadow-[0_24px_56px_rgba(7,20,51,0.18)] sm:px-12">
            <h2 className="mx-auto max-w-2xl text-[28px] font-semibold leading-[1.15] tracking-[-0.025em] sm:text-[38px]">
              Bring Intelligence to Your Maintenance Workflow.
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-[15.5px] leading-relaxed text-[#cddcf4]">
              Explore a smarter way to understand maintenance issues and technical knowledge.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
              <Link
                to="/dashboard"
                className="inline-flex h-12 items-center gap-2 rounded-[11px] bg-[#1463f3] px-6 text-[14.5px] font-semibold text-white shadow-[0_6px_20px_rgba(20,99,243,0.42)] transition-colors hover:bg-[#2271ff]"
              >
                Open OpsFlo AI Workspace
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                to="/status"
                className="inline-flex h-12 items-center gap-2 rounded-[11px] border border-white/25 bg-white/10 px-6 text-[14.5px] font-medium text-white transition-colors hover:bg-white/18"
              >
                Inspect System Status
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Premium Footer — strictly real routes + local FastAPI docs */}
      <footer className="bg-[#050f26] text-[#bfd0ec]">
        <div className="mx-auto max-w-[1320px] px-4 py-14 sm:px-6 lg:px-8">
          <div className="grid gap-10 md:grid-cols-12">
            <div className="md:col-span-5">
              <BrandMark dark />
              <p className="mt-4 max-w-sm text-[13px] leading-relaxed text-[#94a9cf]">
                Industrial intelligence platform pairing Task 1 (Intelligent Maintenance
                Agent) and Task 4 (RAG Maintenance Assistant) with SQLite persistence and
                ChromaDB vector retrieval.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-8 text-[13.5px] sm:grid-cols-3 md:col-span-7">
              <div>
                <p className="font-semibold text-white">Product</p>
                <ul className="mt-3.5 space-y-2.5 text-[#a7bcdb]">
                  <li><a href="#product" className="hover:text-white">Overview</a></li>
                  <li><a href="#capabilities" className="hover:text-white">Capabilities</a></li>
                  <li><a href="#how-it-works" className="hover:text-white">How It Works</a></li>
                  <li><a href="#safety" className="hover:text-white">Safety</a></li>
                </ul>
              </div>

              <div>
                <p className="font-semibold text-white">Workspace</p>
                <ul className="mt-3.5 space-y-2.5 text-[#a7bcdb]">
                  <li><Link to="/dashboard" className="hover:text-white">Dashboard</Link></li>
                  <li><Link to="/maintenance" className="hover:text-white">Maintenance Agent</Link></li>
                  <li><Link to="/history" className="hover:text-white">Complaint History</Link></li>
                  <li><Link to="/documents" className="hover:text-white">Document Library</Link></li>
                  <li><Link to="/rag" className="hover:text-white">RAG Assistant</Link></li>
                </ul>
              </div>

              <div>
                <p className="font-semibold text-white">Platform</p>
                <ul className="mt-3.5 space-y-2.5 text-[#a7bcdb]">
                  <li><Link to="/status" className="hover:text-white">System Status</Link></li>
                  <li>
                    <a
                      href={API_DOCS_URL}
                      target="_blank"
                      rel="noreferrer"
                      className="hover:text-white"
                    >
                      API Documentation
                    </a>
                  </li>
                </ul>
              </div>
            </div>
          </div>

          <div className="mt-12 flex flex-col gap-3 border-t border-white/10 pt-6 text-[12px] text-[#8fa6cb] sm:flex-row sm:items-center sm:justify-between">
            <p>
              Safety disclaimer: Decision support only — always follow approved site
              procedures and consult qualified maintenance personnel.
            </p>
            <p className="shrink-0 font-mono text-[11px]">OpsFlo AI · Task 1 + Task 4</p>
          </div>
        </div>
      </footer>
    </>
  );
}
