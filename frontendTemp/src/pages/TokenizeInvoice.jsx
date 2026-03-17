import { useState, useContext } from "react";
import { useWallet } from "@solana/wallet-adapter-react";
import { PublicKey } from "@solana/web3.js";
import { useInvoice } from "../hooks/useInvoice";
import { InvoiceContext } from "../context/InvoiceContext";
import AppShell from "../components/layout/AppShell";
import Card from "../components/ui/Card";
import Button from "../components/ui/Button";
import Input from "../components/ui/Input";
import Alert from "../components/ui/Alert";

export default function TokenizeInvoice() {
  const { publicKey, connected } = useWallet();
  const { createInvoice, createTokenMint, loading, error } = useInvoice();
  const { addInvoice } = useContext(InvoiceContext);

  const [formData, setFormData] = useState({
    totalAmount: "",
    tokenizeAmount: "",
    discountPercentage: "2",
    buyerWallet: "",
    dueDays: "90",
  });

  const [success, setSuccess] = useState(false);
  const [result, setResult] = useState(null);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!connected) {
      alert("Please connect your wallet first");
      return;
    }

    if (
      !formData.totalAmount ||
      !formData.tokenizeAmount ||
      !formData.buyerWallet
    ) {
      alert("Please fill all required fields");
      return;
    }

    const totalAmount = parseFloat(formData.totalAmount);
    const tokenizeAmount = parseFloat(formData.tokenizeAmount);

    if (tokenizeAmount > totalAmount) {
      alert("Tokenize amount cannot be greater than total amount");
      return;
    }

    try {
      // Validate buyer wallet
      new PublicKey(formData.buyerWallet);

      if (typeof createTokenMint !== "function") {
        throw new Error("Token mint creation is not wired up yet.");
      }

      // Create token mint first
      const mint = await createTokenMint();
      const mintAddress = mint.toBase58();

      // Then create invoice with mint
      const response = await createInvoice(
        totalAmount,
        tokenizeAmount,
        parseInt(formData.discountPercentage),
        formData.buyerWallet,
        parseInt(formData.dueDays),
        mintAddress
      );

      if (response.success) {
        // Add invoice to context so it shows in marketplace
        addInvoice({
          invoicePda: response.invoicePda,
          tokenMint: mintAddress,
          totalAmount,
          tokenizeAmount,
          discountPercentage: parseInt(formData.discountPercentage),
          buyerWallet: formData.buyerWallet,
          dueDays: parseInt(formData.dueDays),
          invoiceNumber: response.invoiceNumber,
          tokensSold: 0,
        });

        setSuccess(true);
        setResult({
          ...response,
          tokenMint: mintAddress,
          totalAmount,
          tokenizeAmount,
          discountPercentage: parseInt(formData.discountPercentage),
          buyerWallet: formData.buyerWallet,
          dueDays: parseInt(formData.dueDays),
          msmeImmediate,
          nonTokenizedAmount,
        });
        setFormData({
          totalAmount: "",
          tokenizeAmount: "",
          discountPercentage: "2",
          buyerWallet: "",
          dueDays: "90",
        });
      } else {
        alert("Error: " + response.error);
      }
    } catch (err) {
      alert("Error: " + err.message);
    }
  };

  const nonTokenizedAmount =
    formData.totalAmount && formData.tokenizeAmount
      ? parseFloat(formData.totalAmount) - parseFloat(formData.tokenizeAmount)
      : 0;

  const msmeImmediate =
    formData.tokenizeAmount && formData.discountPercentage
      ? (parseFloat(formData.tokenizeAmount) *
          (100 - parseInt(formData.discountPercentage))) /
        100
      : 0;

  if (success && result) {
    return (
      <AppShell>
        <div className="mx-auto max-w-xl py-10">
          <Card className="p-8 text-center">
            <h2 className="text-2xl font-bold text-emerald-300">
              Invoice created
            </h2>
            <p className="mt-1 text-sm text-slate-300/80">
              Your invoice is now on-chain and can appear in the marketplace.
            </p>

            <div className="mt-6 rounded-2xl border border-white/10 bg-black/20 p-4 text-left text-sm">
              <div className="grid gap-3">
                <div>
                  <div className="text-slate-400">Invoice PDA</div>
                  <a
                    href={`https://explorer.solana.com/address/${result.invoicePda}?cluster=devnet`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1 block break-all font-mono text-xs text-[var(--accent)]/90 hover:text-[var(--accent)]"
                  >
                    {result.invoicePda}
                  </a>
                </div>

                <div>
                  <div className="text-slate-400">Token mint</div>
                  <a
                    href={`https://explorer.solana.com/address/${result.tokenMint}?cluster=devnet`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1 block break-all font-mono text-xs text-cyan-200/90 hover:text-cyan-200"
                  >
                    {result.tokenMint}
                  </a>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <div className="text-slate-400">Total amount</div>
                    <div className="mt-0.5 font-semibold text-white">
                      ₹{Number(result.totalAmount || 0).toLocaleString("en-IN")}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-400">Tokenized</div>
                    <div className="mt-0.5 font-semibold text-cyan-200">
                      ₹{Number(result.tokenizeAmount || 0).toLocaleString("en-IN")}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 border-t border-white/10 pt-3">
                  <div>
                    <div className="text-slate-400">Immediate to MSME</div>
                    <div className="mt-0.5 font-semibold text-emerald-300">
                      ₹{Number(result.msmeImmediate || 0).toLocaleString("en-IN")}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-400">Non-tokenized</div>
                    <div className="mt-0.5 font-semibold text-sky-200">
                      ₹{Number(result.nonTokenizedAmount || 0).toLocaleString("en-IN")}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-6">
              <Button onClick={() => setSuccess(false)} className="w-full">
                Create another invoice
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
          <h2 className="text-3xl font-bold tracking-tight">Tokenize invoice</h2>
          <p className="mt-1 text-sm text-slate-300/80">
            Create a devnet token mint, then store invoice details on-chain.
          </p>
        </div>

        {!connected && (
          <Alert variant="warning" title="Wallet not connected" className="mb-4">
            Connect your wallet to continue.
          </Alert>
        )}

        {error && (
          <Alert variant="danger" title="On-chain error" className="mb-4">
            {error}
          </Alert>
        )}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Card className="p-6 lg:col-span-7">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-200">
                  Total invoice amount (₹) <span className="text-rose-300">*</span>
                </label>
                <Input
                  type="number"
                  name="totalAmount"
                  placeholder="100000"
                  value={formData.totalAmount}
                  onChange={handleInputChange}
                  disabled={loading || !connected}
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-200">
                  Amount to tokenize (₹) <span className="text-rose-300">*</span>
                </label>
                <Input
                  type="number"
                  name="tokenizeAmount"
                  placeholder="60000"
                  value={formData.tokenizeAmount}
                  onChange={handleInputChange}
                  disabled={loading || !connected}
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-200">
                    Discount (%) <span className="text-rose-300">*</span>
                  </label>
                  <Input
                    type="number"
                    name="discountPercentage"
                    min="0"
                    max="100"
                    value={formData.discountPercentage}
                    onChange={handleInputChange}
                    disabled={loading || !connected}
                  />
                </div>
                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-200">
                    Due in (days) <span className="text-rose-300">*</span>
                  </label>
                  <Input
                    type="number"
                    name="dueDays"
                    min="1"
                    value={formData.dueDays}
                    onChange={handleInputChange}
                    disabled={loading || !connected}
                  />
                </div>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-200">
                  Buyer wallet address <span className="text-rose-300">*</span>
                </label>
                <Input
                  type="text"
                  name="buyerWallet"
                  placeholder="Solana public key"
                  value={formData.buyerWallet}
                  onChange={handleInputChange}
                  disabled={loading || !connected}
                />
              </div>

              <Button
                type="submit"
                disabled={loading || !connected}
                className="w-full py-3 rounded-2xl"
              >
                {loading ? "Creating…" : "Create invoice"}
              </Button>

              <div className="text-center text-xs text-slate-300/70">
                Connected wallet:{" "}
                <span className="font-mono">
                  {publicKey?.toString().slice(0, 8)}…
                </span>
              </div>
            </form>
          </Card>

          <Card className="p-6 lg:col-span-5">
            <div className="text-sm font-semibold text-white">Preview</div>
            <p className="mt-1 text-sm text-slate-300/80">
              This estimate is for UX only; final settlement is on-chain.
            </p>

            {formData.totalAmount && formData.tokenizeAmount ? (
              <div className="mt-5 space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-400">Total</span>
                  <span className="font-semibold text-white">
                    ₹{Number(formData.totalAmount || 0).toLocaleString("en-IN")}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Tokenized</span>
                  <span className="font-semibold text-cyan-200">
                    ₹{Number(formData.tokenizeAmount || 0).toLocaleString("en-IN")}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">You keep</span>
                  <span className="font-semibold text-sky-200">
                    ₹{nonTokenizedAmount.toLocaleString("en-IN")}
                  </span>
                </div>
                <div className="border-t border-white/10 pt-3 flex justify-between">
                  <span className="text-slate-400">Immediate to MSME</span>
                  <span className="font-semibold text-emerald-300">
                    ₹{msmeImmediate.toLocaleString("en-IN")}
                  </span>
                </div>
              </div>
            ) : (
              <div className="mt-5 rounded-2xl border border-white/10 bg-white/5 p-4 text-sm text-slate-300/80">
                Fill in amount fields to see a preview.
              </div>
            )}
          </Card>
        </div>
      </div>
    </AppShell>
  );
}