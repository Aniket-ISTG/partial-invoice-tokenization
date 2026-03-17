export default function Badge({ children, tone = "neutral", className = "" }) {
  const tones = {
    neutral: "border-white/10 bg-white/6 text-white/90",
    info: "border-cyan-400/25 bg-cyan-500/10 text-cyan-100",
    success: "border-emerald-400/25 bg-emerald-500/10 text-emerald-100",
    warning: "border-yellow-300/25 bg-yellow-400/10 text-yellow-100",
    danger: "border-rose-400/25 bg-rose-500/10 text-rose-100",
  };

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold ${tones[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

