import { forwardRef } from "react";

const Input = forwardRef(function Input({ className = "", ...props }, ref) {
  return (
    <input
      ref={ref}
      className={`focus-ring w-full rounded-xl border border-white/10 bg-[var(--surface-solid)] px-3.5 py-3 text-white placeholder:text-slate-400/80 transition hover:border-white/16 focus:border-[rgba(255,235,167,0.35)] ${className}`}
      {...props}
    />
  );
});

export default Input;

