import { useNavigate } from "react-router-dom";
import WalletConnect from "./WalletConnect";

export default function Navbar() {

  const navigate = useNavigate();
  const userType = localStorage.getItem("userType");

  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-black/20 backdrop-blur-xl">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-8">
        <button
          type="button"
          className="focus-ring group flex items-center gap-3 rounded-xl px-2 py-1.5 transition hover:bg-white/6"
          onClick={() => navigate("/home")}
        >
          <div className="grid h-9 w-9 place-items-center rounded-xl border border-white/10 bg-white/6">
            <span className="font-black text-[var(--accent)]">nr</span>
          </div>
          <div className="text-left leading-tight">
            <div className="text-sm font-semibold text-white">networkrats</div>
            <div className="text-xs text-slate-300/70">Invoice tokenization</div>
          </div>
        </button>

        <nav className="flex items-center gap-2 sm:gap-3">
          <div className="hidden md:flex items-center gap-4">
            <div className="text-sm font-medium text-emerald-300 bg-emerald-900/30 px-3 py-1.5 rounded-lg border border-emerald-500/20">
              Collateral invested: ₹0
            </div>
            <WalletConnect />
          </div>

          <button
            type="button"
            className="focus-ring rounded-xl px-3 py-2 text-sm font-semibold text-white/90 transition hover:bg-white/6 hover:text-white"
            onClick={() => navigate("/marketplace")}
          >
            Marketplace
          </button>

          {userType === "msme" && (
            <button
              type="button"
              className="focus-ring rounded-xl px-3 py-2 text-sm font-semibold text-white/90 transition hover:bg-white/6 hover:text-white"
              onClick={() => navigate("/tokenize")}
            >
              Tokenize
            </button>
          )}

          <button
            type="button"
            className="focus-ring rounded-xl px-3 py-2 text-sm font-semibold text-white/90 transition hover:bg-white/6 hover:text-white"
            onClick={() => navigate("/profile")}
          >
            Profile
          </button>
        </nav>
      </div>
    </header>
  );
}