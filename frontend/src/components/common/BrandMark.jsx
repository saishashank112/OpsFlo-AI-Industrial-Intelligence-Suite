/**
 * Gear + Lightning bolt brand mark matching the OpsFlo AI reference images.
 */
export default function BrandMark({ compact = false, dark = false }) {
  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <svg
        width="32"
        height="32"
        viewBox="0 0 36 36"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <path
          d="M18 3.5L20.5 6.8L24.5 5.9L25.4 9.9L29.3 11L28.5 15L31.7 17.7L29.3 21.1L30.8 24.9L27.1 26.8L26.9 30.9L22.8 30.9L20.7 34.4L17 32.7L13.3 34.4L11.2 30.9L7.1 30.9L6.9 26.8L3.2 24.9L4.7 21.1L2.3 17.7L5.5 15L4.7 11L8.6 9.9L9.5 5.9L13.5 6.8L16 3.5H18Z"
          fill={dark ? "#ffffff" : "#1463f3"}
        />
        <circle cx="17" cy="19" r="9" fill={dark ? "#0b1f4d" : "#ffffff"} />
        <path
          d="M18.6 12.2L13.2 19.6H17L15.4 25.8L20.8 18.4H17L18.6 12.2Z"
          fill={dark ? "#60a5fa" : "#f59e0b"}
        />
      </svg>
      {!compact && (
        <span className="flex flex-col leading-tight">
          <span
            className={`text-[16px] font-bold tracking-[-0.02em] ${
              dark ? "text-white" : "text-[#0f172a]"
            }`}
          >
            OpsFlo <span className={dark ? "text-[#60a5fa]" : "text-[#1463f3]"}>AI</span>
          </span>
          <span
            className={`text-[10.5px] font-medium ${
              dark ? "text-[#94a3b8]" : "text-[#64748b]"
            }`}
          >
            Industrial Intelligence Suite
          </span>
        </span>
      )}
    </span>
  );
}
