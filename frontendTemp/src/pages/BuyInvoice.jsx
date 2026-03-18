import { useMemo, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import * as spl from "@solana/spl-token";
import { PublicKey } from "@solana/web3.js";
import { useInvoice } from "../hooks/useInvoice";
import { useFetchInvoices } from "../hooks/useFetchInvoices";
import AppShell from "../components/layout/AppShell";
import Card from "../components/ui/Card";
import Button from "../components/ui/Button";
import Input from "../components/ui/Input";
import Alert from "../components/ui/Alert";

// ✅ USDC Mint on Solana Devnet
const USDC_MINT = new PublicKey(
  "EPjFWdd5Au17zBozp7TVM5wHMHgVnFHmzqtHXdLgS1tE"
);

export default function BuyInvoice() {
  const params = useParams();
  const invoicePdaParam = params.invoicePda || params.id;
  const navigate = useNavigate();
  const { connection } = useConnection();
  const { publicKey, connected } = useWallet();
  const { invoices, loading: invoicesLoading, error: invoicesError } =
    useFetchInvoices();
  const { buyTokens, loading, error } = useInvoice();

  const invoice = useMemo(() => {
    if (!invoicePdaParam) return null;
    const pda = decodeURIComponent(invoicePdaParam);
    return invoices.find((inv) => inv.invoicePda === pda) || null;
  }, [invoices, invoicePdaParam]);

  const [tokenAmount, setTokenAmount] = useState("");
  const [success, setSuccess] = useState(false);
  const [result, setResult] = useState(null);
  const [ownedBalance, setOwnedBalance] = useState(null);

  const walletPkStr = publicKey?.toString() || "";

  if (invoicesLoading) {
    return (
      <AppShell>
        <div className="mx-auto max-w-xl py-16">
          <Card className="p-8 text-center">
            <div className="text-white font-semibold">Loading invoice…</div>
            <div className="mt-1 text-sm text-slate-300/80">
              Fetching invoices from devnet.
            </div>
          </Card>
        </div>
      </AppShell>
    );
  }

  if (invoicesError) {
    return (
      <AppShell>
        <div className="mx-auto max-w-xl py-16">
          <Alert variant="danger" title="Couldn't load invoices">
            {invoicesError}
          </Alert>
          <div className="mt-4">
            <Button variant="secondary" onClick={() => navigate("/marketplace")}>
              Back to Marketplace
            </Button>
          </div>
        </div>
      </AppShell>
    );
  }

  if (!invoice) {
    return (
      <AppShell>
        <div className="mx-auto max-w-xl py-20">
          <Card className="p-8 text-center">
            <div className="text-lg font-semibold text-white">
              Invoice not found
            </div>
            <div className="mt-1 text-sm text-slate-300/80">
              This invoice PDA isn't in the current marketplace fetch. Try returning to the marketplace.
            </div>
            <div className="mt-6">
              <Button onClick={() => navigate("/marketplace")}>
                Back to Marketplace
              </Button>
            </div>
          </Card>
        </div>
      </AppShell>
    );
  }

  const tokens = Number(tokenAmount || 0);
  const tokenPrice =
    typeof invoice.discount === "number"
      ? (100 - invoice.discount) / 100
      : Number(invoice.tokenPrice || 0);

  const totalPrice = tokens * tokenPrice;
  const payout =
    tokens > 0
      ? (tokens / invoice.tokenizedAmount) * invoice.totalAmount
      : 0;
  const profit = payout - totalPrice;
  const tokensAvailable = invoice.tokensAvailable ?? 0;


  const handleBuy = async () => {
    if (!connected) {
      alert("Please connect your wallet");
      return;
    }


    if (!tokenAmount || Number(tokenAmount) <= 0) {
      alert("Please enter a valid amount");
      return;
    }

    if (Number(tokenAmount) > tokensAvailable) {
      alert("Not enough tokens available");
      return;
    }

    const response = await buyTokens(
      invoice.invoicePda,
      invoice.tokenMint,
      Number(tokenAmount)
    );

    if (response.success) {
      try {
        const ata = await spl.getAssociatedTokenAddress(
          new PublicKey(invoice.tokenMint),
          publicKey
        );
        const bal = await connection.getTokenAccountBalance(ata, "confirmed");
        setOwnedBalance(bal?.value?.uiAmount ?? null);
      } catch {
        setOwnedBalance(null);
      }

      setSuccess(true);
      setResult({
        ...response,
        tokensPurchased: Number(tokenAmount),
        amountPaid: totalPrice,
        payout: payout,
      });
      setTokenAmount("");
    } else {
      alert("Error: " + response.error);
    }
  };

  if (success && result) {
    return (
      <AppShell>
        <div className="mx-auto max-w-xl py-10">
          <Card className="p-8 text-center">
            <h2 className="text-2xl font-bold text-emerald-300">
              ✅ Purchase complete
            </h2>
            <p className="mt-1 text-sm text-slate-300/80">
              Tokens were minted to your wallet and payment was sent to the MSME.
            </p>

            <div className="mt-6 rounded-2xl border border-white/10 bg-black/20 p-4 text-left text-sm">
              <div className="grid gap-3">
                <div>
                  <div className="text-slate-400">Transaction</div>
                  <a
                    href={`https://explorer.solana.com/tx/${result.transactionId}?cluster=devnet`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1 block break-all font-mono text-xs text-cyan-400 hover:text-cyan-300"
                  >
                    {result.transactionId}
                  </a>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <div className="text-slate-400">Tokens purchased</div>
                    <div className="mt-0.5 font-semibold text-white">
                      {Number(result.tokensPurchased || 0).toLocaleString("en-IN")}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-400">Token mint</div>
                    <div className="mt-0.5 break-all font-mono text-xs text-cyan-200/90">
                      {invoice.tokenMint}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <div className="text-slate-400">Owned balance (wallet)</div>
                    <div className="mt-0.5 font-semibold text-white">
                      {ownedBalance === null ? "—" : ownedBalance.toLocaleString("en-IN")}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-400">Available after</div>
                    <div className="mt-0.5 font-semibold text-emerald-300">
                      {(tokensAvailable - Number(result.tokensPurchased || 0)).toLocaleString("en-IN")}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <div className="text-slate-400">You paid</div>
                    <div className="mt-0.5 font-semibold text-rose-300">
                      ₹{Number(result.amountPaid || 0).toLocaleString("en-IN", {
                        maximumFractionDigits: 2,
                      })}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-400">Est. payout</div>
                    <div className="mt-0.5 font-semibold text-emerald-300">
                      ₹{Number(result.payout || 0).toLocaleString("en-IN", {
                        maximumFractionDigits: 2,
                      })}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-400">Est. profit</div>
                    <div className="mt-0.5 font-semibold text-white">
                      ₹{Number((result.payout || 0) - (result.amountPaid || 0)).toLocaleString(
                        "en-IN",
                        { maximumFractionDigits: 2 }
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-6 flex gap-3">
              <Button className="w-1/2" onClick={() => navigate("/marketplace")}>
                Marketplace
              </Button>
              <Button
                className="w-1/2"
                variant="secondary"
                onClick={() => setSuccess(false)}
              >
                Buy more
              </Button>
            </div>
          </Card>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="mx-auto max-w-2xl">
        <div className="mb-6">
          <h2 className="text-3xl font-bold tracking-tight">Buy tokens</h2>
          <p className="mt-1 text-sm text-slate-300/80">
            Enter the amount of tokens you want to buy. Pricing reflects the invoice discount.
          </p>
        </div>

        {!connected && (
          <Alert
            variant="warning"
            title="Wallet not connected"
            className="mb-4"
          >
            Connect a wallet (with devnet payment tokens) to buy tokens.
          </Alert>
        )}


        {error && (
          <Alert variant="danger" title="Purchase error" className="mb-4">
            {error}
          </Alert>
        )}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Card className="p-6 lg:col-span-5">
            <div className="text-sm font-semibold text-white">Invoice</div>
            <div className="mt-1 break-all font-mono text-xs text-slate-300/80">
              {invoice.invoicePda}
            </div>

            <div className="mt-5 space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-400">Total amount</span>
                <span className="font-semibold text-white">
                  ₹{invoice.totalAmount.toLocaleString("en-IN")}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Tokenized</span>
                <span className="font-semibold text-cyan-200">
                  ₹{invoice.tokenizedAmount.toLocaleString("en-IN")}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Available tokens</span>
                <span className="font-semibold text-emerald-300">
                  {tokensAvailable.toLocaleString("en-IN")}
                </span>
              </div>
              <div className="border-t border-white/10 pt-3">
                <div className="flex justify-between">
                  <span className="text-slate-400">Discount</span>
                  <span className="font-semibold text-cyan-400">
                    {invoice.discount}%
                  </span>
                </div>
                <div className="mt-2 flex justify-between">
                  <span className="text-slate-400">Token price</span>
                  <span className="font-semibold text-white">
                    ₹{tokenPrice.toFixed(2)}
                  </span>
                </div>
              </div>
            </div>
          </Card>

          <Card className="p-6 lg:col-span-7">
            <label className="mb-2 block text-sm font-semibold text-slate-200">
              Tokens to buy <span className="text-rose-300">*</span>
            </label>
            <Input
              type="number"
              placeholder="e.g., 1000"
              value={tokenAmount}
              onChange={(e) => setTokenAmount(e.target.value)}
              disabled={loading || !connected}
            />

            {tokenAmount && (
              <div className="mt-4 rounded-2xl border border-cyan-400/20 bg-cyan-500/10 p-4 text-sm">
                <div className="font-semibold text-cyan-100">Breakdown</div>
                <div className="mt-3 grid grid-cols-2 gap-3">
                  <div>
                    <div className="text-cyan-100/70">You pay</div>
                    <div className="mt-0.5 font-semibold text-rose-200">
                      ₹{totalPrice.toLocaleString("en-IN", {
                        maximumFractionDigits: 2,
                      })}
                    </div>
                  </div>
                  <div>
                    <div className="text-cyan-100/70">Est. payout</div>
                    <div className="mt-0.5 font-semibold text-emerald-200">
                      ₹{payout.toLocaleString("en-IN", {
                        maximumFractionDigits: 2,
                      })}
                    </div>
                  </div>
                  <div className="col-span-2 border-t border-cyan-400/20 pt-3">
                    <div className="flex justify-between">
                      <span className="text-cyan-100/80 font-semibold">
                        Est. profit
                      </span>
                      <span
                        className={`font-semibold ${
                          profit >= 0 ? "text-emerald-200" : "text-rose-200"
                        }`}
                      >
                        ₹{profit.toLocaleString("en-IN", {
                          maximumFractionDigits: 2,
                        })}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div className="mt-6 flex gap-3">
              <Button
                variant="secondary"
                className="w-1/2"
                onClick={() => navigate("/marketplace")}
              >
                Back
              </Button>
              <Button
                variant="success"
                className="w-1/2"
                onClick={handleBuy}
                disabled={
                  loading ||
                  !connected ||
                  !tokenAmount ||
                  Number(tokenAmount) <= 0 ||
                  Number(tokenAmount) > tokensAvailable ||
                  invoice.isSettled
                }
              >
                {loading ? "Processing…" : "Buy tokens"}
              </Button>
            </div>

            {connected && (
              <div className="mt-4 text-xs text-slate-300/70">
                ✅ Connected: {publicKey?.toString().slice(0, 8)}…
              </div>
            )}
          </Card>
        </div>
      </div>
    </AppShell>
  );
}