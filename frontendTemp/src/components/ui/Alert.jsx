export default function Alert({ title, children, variant = "info", className = "" }) {
  const styles = {
    info: "border-cyan-400/25 bg-cyan-500/10 text-cyan-100",
    warning: "border-yellow-300/25 bg-yellow-400/10 text-yellow-100",
    danger: "border-rose-400/25 bg-rose-500/10 text-rose-100",
    success: "border-emerald-400/25 bg-emerald-500/10 text-emerald-100",
  };

  return (
    <div className={`rounded-2xl border px-4 py-3 ${styles[variant]} ${className}`}>
      {title && <div className="font-semibold mb-0.5">{title}</div>}
      <div className="text-sm opacity-95">{children}</div>
    </div>
  );
}

