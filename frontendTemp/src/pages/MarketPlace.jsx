import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useWallet } from "@solana/wallet-adapter-react";
import { useFetchInvoices } from "../hooks/useFetchInvoices";
import AppShell from "../components/layout/AppShell";
import Input from "../components/ui/Input";
import Card from "../components/ui/Card";
import Spinner from "../components/ui/Spinner";
import Alert from "../components/ui/Alert";
import InvoiceCard from "../components/invoices/InvoiceCard";

export default function MarketPlace() {
  const navigate = useNavigate();
  const { publicKey } = useWallet();
  const { invoices, loading, error } = useFetchInvoices();
  const [searchTerm, setSearchTerm] = useState("");

  const handleDetails = (invoice) => {
    navigate(`/invoice/${invoice.invoicePda}`);
  };

  const handleBuy = (invoice) => {
    if (!publicKey) {
      alert("Please connect your wallet first");
      return;
    }
    navigate(`/invoice/${invoice.invoicePda}/buy`);
  };

  const q = searchTerm.trim().toLowerCase();
  const filteredInvoices = invoices.filter((invoice) => {
    if (!q) return true;
    return (
      (invoice.owner || "").toLowerCase().includes(q) ||
      (invoice.buyerWallet || "").toLowerCase().includes(q) ||
      (invoice.invoicePda || "").toLowerCase().includes(q)
    );
  });

  if (loading) {
    return (
      <AppShell>
        <div className="py-20">
          <Spinner label="Loading invoices from blockchain…" />
        </div>
      </AppShell>
    );
  }

  if (error) {
    return (
      <AppShell>
        <div className="mx-auto max-w-2xl py-16">
          <Alert variant="danger" title="Couldn’t load invoices">
            {error}
          </Alert>
          <p className="mt-3 text-sm text-slate-300/80">
            Check your devnet connection and wallet, then refresh.
          </p>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="mb-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-white">
              Marketplace
            </h1>
            <p className="mt-1 text-sm text-slate-300/80">
              Search by owner, buyer, or invoice address.
            </p>
          </div>
          <div className="w-full sm:max-w-md">
            <Input
              type="text"
              placeholder="Search…"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>
      </div>

      {filteredInvoices.length === 0 ? (
        <Card className="p-10 text-center">
          <div className="text-white/90 font-semibold">
            {searchTerm ? "No invoices match your search" : "No invoices found"}
          </div>
          <div className="mt-1 text-sm text-slate-300/80">
            Try a different query, or create a new invoice if you’re an MSME.
          </div>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
          {filteredInvoices.map((invoice) => (
            <InvoiceCard
              key={invoice.invoicePda}
              invoice={invoice}
              onDetails={() => handleDetails(invoice)}
              onBuy={() => handleBuy(invoice)}
            />
          ))}
        </div>
      )}
    </AppShell>
  );
}