/**
 * Subtle industrial facility blueprint silhouettes matching the reference images:
 * - SidebarBlueprint: crisp blue wireframe tower art at bottom of dark navy sidebar
 * - HeaderSkyline: soft faint light-blue skyline watermark behind workspace page titles
 */
export function SidebarBlueprint() {
  return (
    <svg
      viewBox="0 0 220 120"
      fill="none"
      aria-hidden="true"
      className="pointer-events-none w-full select-none opacity-40"
    >
      <g stroke="#3b82f6" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
        {/* Main distillation tower */}
        <path d="M58 118V22L63 14L68 22V118" />
        <line x1="58" y1="38" x2="68" y2="38" />
        <line x1="58" y1="56" x2="68" y2="56" />
        <line x1="58" y1="74" x2="68" y2="74" />
        <line x1="58" y1="92" x2="68" y2="92" />
        {/* Secondary tower */}
        <path d="M88 118V42H104V118" />
        <line x1="88" y1="60" x2="104" y2="60" />
        <line x1="88" y1="80" x2="104" y2="80" />
        <path d="M68 48H88" />
        {/* Storage tanks */}
        <path d="M22 118V82C22 76 48 76 48 82V118" />
        <path d="M118 118V76C118 70 144 70 144 76V118" />
        <path d="M156 118V54H168V118" />
        <path d="M144 86H156" />
        <path d="M180 118V88H206V118" />
        <path d="M48 94H58" />
        {/* Base horizon */}
        <line x1="0" y1="118" x2="220" y2="118" opacity="0.6" />
      </g>
    </svg>
  );
}

export function HeaderSkyline() {
  return (
    <svg
      viewBox="0 0 560 120"
      fill="none"
      aria-hidden="true"
      className="pointer-events-none absolute right-0 top-0 h-32 w-[460px] max-w-[75%] select-none opacity-[0.38]"
    >
      <g fill="#c9dcf8">
        <rect x="170" y="72" width="38" height="48" rx="2" />
        <rect x="218" y="42" width="16" height="78" rx="2" />
        <rect x="242" y="22" width="18" height="98" rx="2" />
        <rect x="272" y="54" width="44" height="66" rx="2" />
        <rect x="326" y="14" width="12" height="106" rx="2" />
        <rect x="346" y="34" width="22" height="86" rx="2" />
        <rect x="378" y="64" width="48" height="56" rx="2" />
        <rect x="434" y="28" width="14" height="92" rx="2" />
        <rect x="456" y="48" width="34" height="72" rx="2" />
        <rect x="500" y="70" width="52" height="50" rx="2" />
        {/* Pipe bridges */}
        <rect x="190" y="62" width="200" height="3" />
        <rect x="260" y="44" width="120" height="3" />
      </g>
    </svg>
  );
}
