import { useState, useEffect } from "react";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { PublicKey } from "@solana/web3.js";

const PROGRAM_ID = new PublicKey("C9g1UBrZL1bWJhTaQXdmFjzsjZsjKrKMDdNfro3bvX5A");

export const useFetchInvoices = () => {
  const { connection } = useConnection();
  const { publicKey } = useWallet();
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchInvoices = async () => {
      try {
        setLoading(true);
        setError(null);

        console.log("🔍 Fetching ALL invoices from blockchain...");
 
        // ✅ GET ALL PROGRAM ACCOUNTS (NO FILTER - show everything)
        const accounts = await connection.getProgramAccounts(PROGRAM_ID);

        console.log("📊 Found accounts:", accounts.length);

        // ✅ PARSE INVOICE DATA
        const parsedInvoices = [];

        for (let i = 0; i < accounts.length; i++) {
          const account = accounts[i];
          const data = account.account.data;

          console.log(`\n📄 Account ${i}: Size = ${data.length}`);

          // Skip if too small (likely Counter PDA, which is 8 + 8 = 16 bytes)
          if (data.length < 150) {
            console.log("⏭️  Skipping small account (Counter PDA):", data.length);
            continue;
          }

          try {
            // Invoice struct layout (from Rust):
            // 8 bytes: discriminator (before this data)
            // 32 bytes (offset 8): owner (Pubkey)
            // 32 bytes (offset 40): buyer_wallet (Pubkey)
            // 32 bytes (offset 72): token_mint (Pubkey)
            // 8 bytes (offset 104): total_amount (u64)
            // 8 bytes (offset 112): tokenized_amount (u64)
            // 8 bytes (offset 120): non_tokenized_amount (u64)
            // 8 bytes (offset 128): tokens_sold (u64)
            // 1 byte (offset 136): discount (u8)
            // 8 bytes (offset 137): created_at (i64)
            // 8 bytes (offset 145): due_date (i64)
            // 1 byte (offset 153): is_verified (bool)
            // 1 byte (offset 154): is_settled (bool)
            // 8 bytes (offset 155): settlement_amount (u64)
            // 1 byte (offset 163): bump (u8)
            // 8 bytes (offset 164): invoice_number (u64)

            // ✅ PARSE PUBKEYS
            const owner = new PublicKey(data.slice(8, 40));
            const buyerWallet = new PublicKey(data.slice(40, 72));
            const tokenMint = new PublicKey(data.slice(72, 104));

            console.log("👤 Owner:", owner.toString());
            console.log("🏢 Buyer:", buyerWallet.toString());
            console.log("🪙 Token Mint:", tokenMint.toString());

            // ✅ PARSE NUMBERS
            const totalAmount = data.readBigUInt64LE(104);
            const tokenizedAmount = data.readBigUInt64LE(112);
            const nonTokenizedAmount = data.readBigUInt64LE(120);
            const tokensSold = data.readBigUInt64LE(128);
            const discount = data.readUInt8(136);
            const createdAt = data.readBigInt64LE(137);
            const dueDate = data.readBigInt64LE(145);
            const isVerified = data.readUInt8(153) === 1;
            const isSettled = data.readUInt8(154) === 1;
            const settlementAmount = data.readBigUInt64LE(155);
            const invoiceNumber = data.readBigUInt64LE(164);

            console.log("💰 Total:", Number(totalAmount));
            console.log("📋 Tokenized:", Number(tokenizedAmount));
            console.log("✅ Verified:", isVerified);
            console.log("✔️ Settled:", isSettled);

            // ✅ CALCULATE DERIVED VALUES
            const tokenPrice = discount > 0 ? (100 - discount) / 100 : 0.98;
            const tokensAvailable =
              Number(tokenizedAmount) - Number(tokensSold);
            const progressPercent =
              Number(tokenizedAmount) > 0
                ? (Number(tokensSold) / Number(tokenizedAmount)) * 100
                : 0;

            const invoice = {
              invoicePda: account.pubkey.toString(),
              owner: owner.toString(),
              buyerWallet: buyerWallet.toString(),
              tokenMint: tokenMint.toString(),
              totalAmount: Number(totalAmount),
              tokenizedAmount: Number(tokenizedAmount),
              nonTokenizedAmount: Number(nonTokenizedAmount),
              tokensSold: Number(tokensSold),
              discount,
              createdAt: Number(createdAt),
              dueDate: Number(dueDate),
              isVerified,
              isSettled,
              settlementAmount: Number(settlementAmount),
              invoiceNumber: Number(invoiceNumber),
              isOwner: publicKey ? owner.equals(publicKey) : false,
              tokenPrice,
              tokensAvailable,
              progressPercent,
            };

            console.log("✨ Parsed invoice:", invoice);
            parsedInvoices.push(invoice);
          } catch (parseErr) {
            console.error("❌ Error parsing invoice:", parseErr);
            console.error("Data size:", data.length);
            console.error("First 200 bytes:", data.slice(0, 200));
          }
        }

        console.log("\n🎉 Total parsed invoices:", parsedInvoices.length);
        setInvoices(parsedInvoices);
      } catch (err) {
        console.error("❌ Error fetching invoices:", err);
        setError(err.message || "Failed to fetch invoices");
        setInvoices([]);
      } finally {
        setLoading(false);
      }
    };

    fetchInvoices();
  }, [connection, publicKey]);

  return { invoices, loading, error };
};