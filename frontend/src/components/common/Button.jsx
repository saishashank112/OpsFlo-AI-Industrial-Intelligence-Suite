const VARIANTS = {
  primary:
    "bg-[#1463f3] text-white border border-transparent hover:bg-[#0e52d4] shadow-[0_2px_6px_rgba(20,99,243,0.22)]",
  secondary:
    "bg-white text-[#0f172a] border border-[#cdd6e5] hover:bg-[#f4f7fc] hover:border-[#94a3b8]",
  danger:
    "bg-[#d92d3a] text-white border border-transparent hover:bg-[#b91c1c]",
  ghost:
    "bg-transparent text-[#475569] border border-transparent hover:bg-[#eef3fb] hover:text-[#0f172a]",
};

const SIZES = {
  sm: "h-8 px-3 text-xs gap-1.5",
  md: "h-10 px-4 text-sm gap-2",
  lg: "h-11 px-5 text-sm gap-2",
};

export default function Button({
  variant = "primary",
  size = "md",
  className = "",
  type = "button",
  children,
  ...props
}) {
  return (
    <button
      type={type}
      className={[
        "inline-flex items-center justify-center rounded-[10px] font-medium whitespace-nowrap transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-55",
        VARIANTS[variant] || VARIANTS.primary,
        SIZES[size] || SIZES.md,
        className,
      ].join(" ")}
      {...props}
    >
      {children}
    </button>
  );
}
