import { useState, useCallback, useContext } from "react";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { PublicKey, SystemProgram, Transaction } from "@solana/web3.js";
import * as anchor from "@project-serum/anchor";
import * as spl from "@solana/spl-token";
import { InvoiceContext } from "../context/InvoiceContext";
import getDiscriminator from "../lib/getDiscriminator";
const PROGRAM_ID = new PublicKey("C9g1UBrZL1bWJhTaQXdmFjzsjZsjKrKMDdNfro3bvX5A");
const USDC_MINT = new PublicKey("EPjFWdd5Au17zBozp7TVM5wHMHgVnFHmzqtHXdLgS1tE");
const TOKEN_PROGRAM_ID = spl.TOKEN_PROGRAM_ID;

export const useInvoice = () => {
  const { connection } = useConnection();
  const wallet = useWallet();
  const { addInvoice } = useContext(InvoiceContext);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // ✅ CREATE TOKEN MINT (Derive PDA)
  const createTokenMint = useCallback(async () => {
    try {
      if (!wallet.publicKey) {
        throw new Error("Wallet not connected");
      }

      // Derive token mint PDA from wallet + "token_mint" seed
      const [tokenMintPda] = await PublicKey.findProgramAddress(
        [
          Buffer.from("token_mint"),
          wallet.publicKey.toBuffer(),
          new anchor.BN(Date.now()).toBuffer("le", 8),
        ],
        PROGRAM_ID
      );

      console.log("Token Mint PDA:", tokenMintPda.toString());
      return tokenMintPda;
    } catch (err) {
      console.error("Error deriving mint:", err);
      throw err;
    }
  }, [wallet.publicKey]);

  // ✅ CREATE INVOICE (Main Function)
  const createInvoice = useCallback(
    async (
      totalAmount,
      tokenizeAmount,
      discountPercentage,
      buyerWallet,
      dueDays,
      tokenMint
    ) => {
      try {
        setLoading(true);
        setError(null);

        if (!wallet.publicKey) {
          throw new Error("Wallet not connected");
        }

        if (!wallet.signTransaction) {
          throw new Error("Wallet does not support transactions");
        }

        const msme = wallet.publicKey;

        // ✅ COUNTER PDA
        const [counterPda] = await PublicKey.findProgramAddress(
          [Buffer.from("invoice_counter"), msme.toBuffer()],
          PROGRAM_ID
        );

        console.log("Counter PDA:", counterPda.toString());

        // ✅ FETCH COUNTER (Get invoice number)
        let invoiceNumber = 0;
        try {
          const counterAccount = await connection.getAccountInfo(counterPda);
          if (counterAccount) {
            // Parse counter manually
            const data = counterAccount.data;
            invoiceNumber = data.readBigUInt64LE(8);
          }
        } catch {
          invoiceNumber = 0;
        }

        console.log("Invoice Number:", invoiceNumber);

        // ✅ INVOICE PDA
        const [invoicePda] = await PublicKey.findProgramAddress(
          [
            Buffer.from("invoice"),
            msme.toBuffer(),
            new anchor.BN(invoiceNumber).toBuffer("le", 8),
          ],
          PROGRAM_ID
        );

        console.log("Invoice PDA:", invoicePda.toString());
        console.log("Token Mint:", tokenMint);

        // ✅ BUILD INSTRUCTION
        const instruction = new anchor.web3.TransactionInstruction({
          programId: PROGRAM_ID,
          keys: [
            {
              pubkey: msme,
              isSigner: true,
              isWritable: true,
            },
            {
              pubkey: counterPda,
              isSigner: false,
              isWritable: true,
            },
            {
              pubkey: invoicePda,
              isSigner: false,
              isWritable: true,
            },
            {
              pubkey: SystemProgram.programId,
              isSigner: false,
              isWritable: false,
            },
          ],
          data: Buffer.concat([
            getDiscriminator("create_invoice"), // create_invoice discriminator
            new anchor.BN(totalAmount).toBuffer("le", 8),
            new anchor.BN(tokenizeAmount).toBuffer("le", 8),
            Buffer.from([discountPercentage]),
            new PublicKey(buyerWallet).toBuffer(),
            new anchor.BN(dueDays).toBuffer("le", 4),
            new PublicKey(tokenMint).toBuffer(), // Token mint as data
          ]),
        });

        // ✅ CREATE TRANSACTION
        const transaction = new Transaction();
        const { blockhash } = await connection.getLatestBlockhash();

        transaction.recentBlockhash = blockhash;
        transaction.feePayer = msme;
        transaction.add(instruction);

        // Simulate to check for errors
        const sim = await connection.simulateTransaction(transaction);
        console.log("SIM LOGS:", sim.value.logs);

        if (sim.value.err) {
          throw new Error(`Simulation failed: ${sim.value.err}`);
        }

        // ✅ SIGN TRANSACTION
        console.log("📝 Signing transaction...");
        const signedTx = await wallet.signTransaction(transaction);
        console.log("✅ Transaction signed");

        // ✅ SEND RAW TRANSACTION
        console.log("📤 Sending transaction...");
        const txId = await connection.sendRawTransaction(
          signedTx.serialize(),
          {
            skipPreflight: false,
            preflightCommitment: "confirmed",
          }
        );

        console.log("TX ID:", txId);

        // ✅ WAIT FOR CONFIRMATION
        console.log("⏳ Waiting for confirmation...");
        await connection.confirmTransaction(txId, "confirmed");
        console.log("✅ Transaction confirmed!");

        // ✅ ADD TO CONTEXT
        addInvoice({
          invoicePda: invoicePda.toString(),
          tokenMint: tokenMint,
          totalAmount,
          tokenizedAmount: tokenizeAmount,
          discountPercentage,
          buyerWallet,
          dueDays,
          invoiceNumber: Number(invoiceNumber),
          tokensSold: 0,
        });

        return {
          success: true,
          transactionId: txId,
          invoicePda: invoicePda.toString(),
          tokenMint: tokenMint,
          invoiceNumber: Number(invoiceNumber),
        };
      } catch (err) {
        console.error("❌ CREATE INVOICE ERROR:", err);
        setError(err.message);
        return { success: false, error: err.message };
      } finally {
        setLoading(false);
      }
    },
    [wallet, connection, addInvoice]
  );

  // ✅ BUY TOKENS
  const buyTokens = useCallback(
    async (invoicePdaStr, tokenMintStr, tokenAmount) => {
      try {
        setLoading(true);
        setError(null);

        if (!wallet.publicKey) {
          throw new Error("Wallet not connected");
        }

        const investor = wallet.publicKey;
        const invoicePda = new PublicKey(invoicePdaStr);
        const tokenMint = new PublicKey(tokenMintStr);

        // Get investor ATAs
        const investorUsdcAta = await spl.getAssociatedTokenAddress(
          USDC_MINT,
          investor
        );
        const investorTokenAta = await spl.getAssociatedTokenAddress(
          tokenMint,
          investor
        );

        // Get MSME USDC ATA (from invoice data)
        const invoiceData = await connection.getAccountInfo(invoicePda);
        const msmeWallet = new PublicKey(invoiceData.data.slice(8, 40));
        const msmeUsdcAta = await spl.getAssociatedTokenAddress(
          USDC_MINT,
          msmeWallet
        );

        // ✅ BUILD BUY TOKENS INSTRUCTION
        const instruction = new anchor.web3.TransactionInstruction({
          programId: PROGRAM_ID,
          keys: [
            {
              pubkey: msmeWallet,
              isSigner: false,
              isWritable: false,
            },
            {
              pubkey: investor,
              isSigner: true,
              isWritable: false,
            },
            {
              pubkey: invoicePda,
              isSigner: false,
              isWritable: true,
            },
            {
              pubkey: tokenMint,
              isSigner: false,
              isWritable: true,
            },
            {
              pubkey: investorUsdcAta,
              isSigner: false,
              isWritable: true,
            },
            {
              pubkey: msmeUsdcAta,
              isSigner: false,
              isWritable: true,
            },
            {
              pubkey: investorTokenAta,
              isSigner: false,
              isWritable: true,
            },
            {
              pubkey: TOKEN_PROGRAM_ID,
              isSigner: false,
              isWritable: false,
            },
          ],
          data: Buffer.concat([
            Buffer.from([102, 6, 139, 245, 0, 0, 0, 0]), // buy_tokens discriminator
            new anchor.BN(tokenAmount).toBuffer("le", 8),
          ]),
        });

        // ✅ CREATE & SIGN TRANSACTION
        const transaction = new Transaction();
        const { blockhash } = await connection.getLatestBlockhash();

        transaction.recentBlockhash = blockhash;
        transaction.feePayer = investor;
        transaction.add(instruction);

        const signedTx = await wallet.signTransaction(transaction);
        const txId = await connection.sendRawTransaction(
          signedTx.serialize(),
          {
            skipPreflight: false,
            preflightCommitment: "confirmed",
          }
        );

        await connection.confirmTransaction(txId, "confirmed");

        console.log("✅ BUY TOKENS SUCCESS:", txId);

        return {
          success: true,
          transactionId: txId,
        };
      } catch (err) {
        console.error("❌ BUY TOKENS ERROR:", err);
        setError(err.message);
        return { success: false, error: err.message };
      } finally {
        setLoading(false);
      }
    },
    [wallet, connection]
  );

  return {
    loading,
    error,
    createTokenMint,
    createInvoice,
    buyTokens,
  };
};