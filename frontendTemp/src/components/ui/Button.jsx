export default function Button({
  children,
  variant = "primary",
  className = "",
  ...props
}) {
  const base =
    "focus-ring inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 font-semibold transition will-change-transform disabled:opacity-50 disabled:cursor-not-allowed";

  const styles = {
    primary: `btn-primary text-[#0b0f1a] shadow-lg shadow-black/30`,
    secondary: "bg-white/10 hover:bg-white/14 border border-white/10",
    ghost: "bg-transparent hover:bg-white/6 border border-white/10",
    danger: "bg-rose-500/90 hover:bg-rose-500 text-white shadow-lg shadow-black/25",
    success: "bg-emerald-500/90 hover:bg-emerald-500 text-white shadow-lg shadow-black/25",
  };

  return (
    <button className={`${base} ${styles[variant]} ${className}`} {...props}>
      {children}
    </button>
  );
}

