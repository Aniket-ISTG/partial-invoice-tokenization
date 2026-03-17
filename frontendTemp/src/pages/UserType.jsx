import { useNavigate } from "react-router-dom";
import Card from "../components/ui/Card";
import Button from "../components/ui/Button";

function UserType() {

  const navigate = useNavigate();

  function chooseType(type) {
    localStorage.setItem("userType", type);
    navigate("/home");
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <Card className="w-full max-w-[560px] p-8">
        <div className="text-center">
          <h2 className="text-2xl font-bold tracking-tight text-white">
            Choose your role
          </h2>
          <p className="mt-1 text-sm text-slate-300/80">
            This only changes what actions you see in the UI.
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => chooseType("msme")}
            className="group focus-ring rounded-2xl border border-white/10 bg-white/6 p-5 text-left transition hover:bg-white/10 hover:border-white/14"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="text-base font-semibold text-white">
                  MSME
                </div>
                <div className="mt-1 text-sm text-slate-300/80">
                  Create & tokenize invoices.
                </div>
              </div>
              <div className="mt-0.5 text-[var(--accent)] font-black">
                →
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => chooseType("nonmsme")}
            className="group focus-ring rounded-2xl border border-white/10 bg-white/6 p-5 text-left transition hover:bg-white/10 hover:border-white/14"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="text-base font-semibold text-white">
                  Investor
                </div>
                <div className="mt-1 text-sm text-slate-300/80">
                  Browse and buy invoice tokens.
                </div>
              </div>
              <div className="mt-0.5 text-[var(--accent)] font-black">
                →
              </div>
            </div>
          </button>
        </div>

        <div className="mt-6 flex justify-center">
          <Button variant="ghost" onClick={() => navigate("/")}>
            Back
          </Button>
        </div>
      </Card>
    </div>
  );
}

export default UserType;