export default function Spinner({ label = "Loading…" }) {
  return (
    <div className="flex items-center justify-center">
      <div className="text-center">
        <div className="mx-auto mb-4 h-12 w-12 animate-spin rounded-full border-b-2 border-[var(--accent)]/80" />
        <p className="text-white/90">{label}</p>
      </div>
    </div>
  );
}

