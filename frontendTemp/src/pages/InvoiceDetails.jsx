import { useParams } from "react-router-dom";
import { useContext } from "react";
import AppShell from "../components/layout/AppShell";
import Card from "../components/ui/Card";
import Badge from "../components/ui/Badge";
import { InvoiceContext } from "../context/InvoiceContext";

export default function InvoiceDetails() {

  const { id } = useParams();
  const { invoices } = useContext(InvoiceContext);
  const invoice = invoices.find(
    (inv) => inv.invoicePda === id || inv.InvoiceAddress === id
  );

  return (
    <AppShell>
      <div className="mb-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Invoice</h1>
            <div className="mt-1 break-all font-mono text-xs text-slate-300/70">
              {id}
            </div>
          </div>
          {invoice?.status && (
            <Badge tone={invoice.status === "settled" ? "success" : invoice.status === "active" ? "info" : "warning"}>
              {invoice.status}
            </Badge>
          )}
        </div>
      </div>

      <Card className="p-6">
        {!invoice ? (
          <div className="text-sm text-slate-300/80">
            No local details found for this invoice yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <div className="text-xs uppercase tracking-wider text-slate-400">
                Seller
              </div>
              <div className="mt-1 font-semibold text-white">
                {invoice.seller || "—"}
              </div>
            </div>
            <div>
              <div className="text-xs uppercase tracking-wider text-slate-400">
                Buyer
              </div>
              <div className="mt-1 font-semibold text-white">
                {invoice.buyer || "—"}
              </div>
            </div>
            <div>
              <div className="text-xs uppercase tracking-wider text-slate-400">
                Amount
              </div>
              <div className="mt-1 font-semibold text-white">
                ₹{Number(invoice.invoiceAmount || 0).toLocaleString("en-IN")}
              </div>
            </div>
            <div>
              <div className="text-xs uppercase tracking-wider text-slate-400">
                Token price
              </div>
              <div className="mt-1 font-semibold text-cyan-200">
                {Number(invoice.tokenPrice || 0).toFixed(2)}
              </div>
            </div>
          </div>
        )}
      </Card>
    </AppShell>
  );
}