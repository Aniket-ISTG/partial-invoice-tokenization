import AppShell from "../components/layout/AppShell";
import Card from "../components/ui/Card";

export default function Profile() {

  const userType = localStorage.getItem("userType");

  return (
    <AppShell>
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">Profile</h1>
        <p className="mt-1 text-sm text-slate-300/80">
          Local demo profile details.
        </p>
      </div>

      <Card className="max-w-[520px] p-6">
        <div className="grid grid-cols-1 gap-4">
          <div>
            <div className="text-xs uppercase tracking-wider text-slate-400">
              User type
            </div>
            <div className="mt-1 text-lg font-semibold text-white">
              {userType || "—"}
            </div>
          </div>

          <div className="border-t border-white/10 pt-4">
            <div className="text-xs uppercase tracking-wider text-slate-400">
              Email
            </div>
            <div className="mt-1 font-medium text-white/90">
              demo@gmail.com
            </div>
          </div>

          <div className="border-t border-white/10 pt-4">
            <div className="text-xs uppercase tracking-wider text-slate-400">
              Collateral invested
            </div>
            <div className="mt-1 text-lg font-semibold text-emerald-300">
              ₹0
            </div>
          </div>
        </div>
      </Card>
    </AppShell>
  );
}