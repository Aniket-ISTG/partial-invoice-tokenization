import { useNavigate } from "react-router-dom";
import AppShell from "../components/layout/AppShell";
import Card from "../components/ui/Card";
import Button from "../components/ui/Button";

export default function Home() {
  const navigate = useNavigate();
  return (
    <AppShell>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <h1 className="text-4xl font-bold tracking-tight text-white">
            Marketplace
          </h1>
          <p className="mt-2 max-w-2xl text-slate-300/80">
            Browse tokenized invoices, evaluate discounts, and buy tokens
            directly from your wallet.
          </p>

          <div className="mt-6 flex flex-wrap gap-3">
            <Button onClick={() => navigate("/marketplace")}>Browse invoices</Button>
            <Button variant="secondary" onClick={() => navigate("/tokenize")}>
              Tokenize an invoice
            </Button>
          </div>
        </div>

        <div className="lg:col-span-5">
          <Card className="p-6">
            <div className="text-sm text-slate-300/80">
              Quick tips
            </div>
            <ul className="mt-3 space-y-2 text-sm text-white/90">
              <li className="flex gap-2">
                <span className="text-[var(--accent)] font-black">•</span>
                Connect Phantom on devnet before buying.
              </li>
              <li className="flex gap-2">
                <span className="text-[var(--accent)] font-black">•</span>
                Verified invoices can be purchased; settlement happens at due date.
              </li>
              <li className="flex gap-2">
                <span className="text-[var(--accent)] font-black">•</span>
                Discounts reduce cost but also impact pricing.
              </li>
            </ul>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}