import { useState, useCallback, useContext } from "react";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { PublicKey, SystemProgram, Transaction, Keypair } from "@solana/web3.js";
import * as anchor from "@project-serum/anchor";
import * as spl from "@solana/spl-token";
import { InvoiceContext } from "../context/InvoiceContext";
import getDiscriminator from "../lib/getDiscriminator";

const PROGRAM_ID = new PublicKey("C9g1UBrZL1bWJhTaQXdmFjzsjZsjKrKMDdNfro3bvX5A");
const TOKEN_PROGRAM_ID = spl.TOKEN_PROGRAM_ID;
const DEVNET_PAYMENT_MINT_KEY = "devnet_payment_mint";
const DEVNET_MINT_AMOUNT = 1_000_000; // mint 1M test tokens on setup


export const useInvoice = () => {
  const { connection } = useConnection();
  const wallet = useWallet();
  const { addInvoice } = useContext(InvoiceContext);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // ✅ CREATE TOKEN MINT (Real SPL Mint on-chain)
  const createTokenMint = useCallback(async () => {
    try {
      if (!wallet.publicKey) {
        throw new Error("Wallet not connected");
      }
      if (!wallet.signTransaction) {
        throw new Error("Wallet does not support signTransaction");
      }

      const payer = wallet.publicKey;
      const mintKeypair = Keypair.generate();
      const mintRent = await connection.getMinimumBalanceForRentExemption(
        spl.MintLayout.span
      );

      // Build tx: create account + initialize mint (MSME = mint authority)
      const tx = new Transaction();
      const { blockhash } = await connection.getLatestBlockhash();
      tx.recentBlockhash = blockhash;
      tx.feePayer = payer;

      tx.add(
        SystemProgram.createAccount({
          fromPubkey: payer,
          newAccountPubkey: mintKeypair.publicKey,
          space: spl.MintLayout.span,
          lamports: mintRent,
          programId: TOKEN_PROGRAM_ID,
        })
      );

      tx.add(
        spl.createInitializeMintInstruction(
          mintKeypair.publicKey, // mint
          0,                     // decimals
          payer,                 // mintAuthority (MSME)
          null                   // freezeAuthority
        )
      );

      // Mint keypair must sign (new account), wallet signs as payer
      tx.partialSign(mintKeypair);
      const signed = await wallet.signTransaction(tx);
      const txId = await connection.sendRawTransaction(signed.serialize(), {
        skipPreflight: false,
        preflightCommitment: "confirmed",
      });
      await connection.confirmTransaction(txId, "confirmed");

      console.log("✅ SPL Mint created:", mintKeypair.publicKey.toString());
      console.log("   TX:", txId);
      return mintKeypair.publicKey;
    } catch (err) {
      console.error("Error creating mint:", err);
      throw err;
    }
  }, [wallet, connection]);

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
            const data = counterAccount.data;
            invoiceNumber = Number(data.readBigUInt64LE(8));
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
            new PublicKey(tokenMint).toBuffer(),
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

  // ✅ GET OR CREATE DEVNET PAYMENT MINT
  // Auto-creates a test SPL token on devnet for payment, mints tokens to wallet
  const getOrCreatePaymentMint = useCallback(async () => {
    if (!wallet.publicKey || !wallet.signTransaction) {
      throw new Error("Wallet not connected");
    }

    const payer = wallet.publicKey;

    // Check localStorage for existing mint
    const saved = localStorage.getItem(DEVNET_PAYMENT_MINT_KEY);
    if (saved) {
      try {
        const savedMint = new PublicKey(saved);
        const mintInfo = await connection.getAccountInfo(savedMint);
        if (mintInfo && mintInfo.owner.equals(TOKEN_PROGRAM_ID)) {
          console.log("✅ Reusing devnet payment mint:", saved);
          return savedMint;
        }
      } catch {
        // Saved mint is invalid or gone — recreate below
      }
    }

    console.log("🪙 Creating devnet payment token...");

    // 1) Create payment mint (wallet = mint authority)
    const mintKeypair = Keypair.generate();
    const mintRent = await connection.getMinimumBalanceForRentExemption(
      spl.MintLayout.span
    );

    const tx = new Transaction();
    const { blockhash } = await connection.getLatestBlockhash();
    tx.recentBlockhash = blockhash;
    tx.feePayer = payer;

    tx.add(
      SystemProgram.createAccount({
        fromPubkey: payer,
        newAccountPubkey: mintKeypair.publicKey,
        space: spl.MintLayout.span,
        lamports: mintRent,
        programId: TOKEN_PROGRAM_ID,
      })
    );
    tx.add(
      spl.createInitializeMintInstruction(
        mintKeypair.publicKey, 0, payer, null
      )
    );

    // 2) Create ATA for our wallet
    const payerAta = await spl.getAssociatedTokenAddress(
      mintKeypair.publicKey,
      payer
    );
    tx.add(
      spl.createAssociatedTokenAccountInstruction(
        payer, payerAta, payer, mintKeypair.publicKey
      )
    );

    // 3) Mint test tokens to our wallet
    tx.add(
      spl.createMintToInstruction(
        mintKeypair.publicKey, payerAta, payer, DEVNET_MINT_AMOUNT
      )
    );

    tx.partialSign(mintKeypair);
    const signed = await wallet.signTransaction(tx);
    const txId = await connection.sendRawTransaction(signed.serialize(), {
      skipPreflight: false,
      preflightCommitment: "confirmed",
    });
    await connection.confirmTransaction(txId, "confirmed");

    // Save to localStorage for reuse
    localStorage.setItem(
      DEVNET_PAYMENT_MINT_KEY,
      mintKeypair.publicKey.toString()
    );

    console.log("✅ Devnet payment mint created:", mintKeypair.publicKey.toString());
    console.log("   Minted", DEVNET_MINT_AMOUNT, "test tokens to wallet");
    console.log("   TX:", txId);

    return mintKeypair.publicKey;
  }, [wallet, connection]);

  // ✅ BUY TOKENS
  const buyTokens = useCallback(
    async (invoicePdaStr, tokenMintStr, tokenAmount) => {
      try {
        setLoading(true);
        setError(null);

        if (!wallet.publicKey) {
          throw new Error("Wallet not connected");
        }

        if (!wallet.signTransaction) {
          throw new Error("Wallet does not support signTransaction");
        }

        const investor = wallet.publicKey;
        const invoicePda = new PublicKey(invoicePdaStr);
        const tokenMint = new PublicKey(tokenMintStr);

        const rawAmount = Number(tokenAmount);
        if (!Number.isFinite(rawAmount) || rawAmount <= 0) {
          throw new Error("Invalid token amount");
        }
        const buyAmountBn = new anchor.BN(Math.floor(rawAmount));

        // Extract MSME wallet from invoice account data (bytes 8-40)
        const invoiceAccount = await connection.getAccountInfo(invoicePda);
        if (!invoiceAccount?.data) {
          throw new Error("Invoice account not found");
        }
        const msmeWallet = new PublicKey(invoiceAccount.data.slice(8, 40));
        const buyerWallet = new PublicKey(invoiceAccount.data.slice(40, 72));
        const isVerified = invoiceAccount.data.readUInt8(153) === 1;

        // ✅ AUTO-VERIFY: If invoice is not verified, verify it first
        if (!isVerified) {
          if (!investor.equals(buyerWallet)) {
            throw new Error(
              "Invoice is not yet verified. Only the buyer wallet (" +
              buyerWallet.toString().slice(0, 8) + "…) can verify it."
            );
          }

          console.log("📋 Invoice not verified — auto-verifying...");

          const verifyIx = new anchor.web3.TransactionInstruction({
            programId: PROGRAM_ID,
            keys: [
              { pubkey: investor, isSigner: true, isWritable: false },
              { pubkey: invoicePda, isSigner: false, isWritable: true },
            ],
            data: getDiscriminator("verify_invoice"),
          });

          const verifyTx = new Transaction();
          const { blockhash: vbh } = await connection.getLatestBlockhash();
          verifyTx.recentBlockhash = vbh;
          verifyTx.feePayer = investor;
          verifyTx.add(verifyIx);

          const signedVerify = await wallet.signTransaction(verifyTx);
          const verifyTxId = await connection.sendRawTransaction(
            signedVerify.serialize(),
            { skipPreflight: false, preflightCommitment: "confirmed" }
          );
          await connection.confirmTransaction(verifyTxId, "confirmed");
          console.log("✅ Invoice verified! TX:", verifyTxId);

          // Re-fetch invoice to get updated state
          const refreshed = await connection.getAccountInfo(invoicePda);
          if (!refreshed?.data) throw new Error("Failed to re-fetch invoice");
        } else {
          console.log("✅ Invoice already verified");
        }

        // ✅ PRE-FLIGHT: Verify the invoice's token mint is a real SPL mint
        const tokenMintInfo = await connection.getAccountInfo(tokenMint);
        if (!tokenMintInfo) {
          throw new Error(
            "Invoice token mint does not exist on-chain. " +
            "This invoice was created before the mint-creation fix. " +
            "Please create a NEW invoice to get a valid token mint."
          );
        }
        if (!tokenMintInfo.owner.equals(TOKEN_PROGRAM_ID)) {
          throw new Error(
            `Invoice token mint is owned by ${tokenMintInfo.owner.toString()}, ` +
            `not the Token Program. Create a NEW invoice with a valid mint.`
          );
        }
        console.log("✅ Token mint verified:", tokenMint.toString(),
          "owner:", tokenMintInfo.owner.toString(),
          "size:", tokenMintInfo.data.length);

        // Get or create devnet payment token (auto-mints test tokens)
        const paymentMint = await getOrCreatePaymentMint();

        // Derive all required ATAs
        const investorPaymentAta = await spl.getAssociatedTokenAddress(
          paymentMint,
          investor
        );
        const msmePaymentAta = await spl.getAssociatedTokenAddress(
          paymentMint,
          msmeWallet
        );
        const investorTokenAta = await spl.getAssociatedTokenAddress(
          tokenMint,
          investor
        );

        console.log("📤 Building buy tokens transaction...");
        console.log("Investor:", investor.toString());
        console.log("MSME:", msmeWallet.toString());
        console.log("Same wallet?", investor.equals(msmeWallet));
        console.log("Invoice PDA:", invoicePda.toString());
        console.log("Token Mint:", tokenMint.toString());
        console.log("Payment Mint (devnet):", paymentMint.toString());
        console.log("Token Amount:", rawAmount);

        // ✅ CREATE MISSING ATAs IF NEEDED
        const ataCreates = [];
        const [investorPaymentInfo, msmePaymentInfo, investorTokenInfo] =
          await Promise.all([
            connection.getAccountInfo(investorPaymentAta),
            connection.getAccountInfo(msmePaymentAta),
            connection.getAccountInfo(investorTokenAta),
          ]);

        if (!investorPaymentInfo) {
          ataCreates.push(
            spl.createAssociatedTokenAccountInstruction(
              investor, investorPaymentAta, investor, paymentMint
            )
          );
        }
        if (!msmePaymentInfo) {
          ataCreates.push(
            spl.createAssociatedTokenAccountInstruction(
              investor, msmePaymentAta, msmeWallet, paymentMint
            )
          );
        }
        if (!investorTokenInfo) {
          console.log("📝 Creating investor token ATA...");
          ataCreates.push(
            spl.createAssociatedTokenAccountInstruction(
              investor, investorTokenAta, investor, tokenMint
            )
          );
        }

        // ✅ BUILD BUY TOKENS INSTRUCTION
        // On-chain BuyTokens expects 8 accounts:
        //   msme, investor, invoice, token_mint,
        //   investor_usdc, msme_usdc, investor_tokens, token_program
        const instruction = new anchor.web3.TransactionInstruction({
          programId: PROGRAM_ID,
          keys: [
            { pubkey: msmeWallet, isSigner: true, isWritable: true },
            { pubkey: investor, isSigner: true, isWritable: true },
            { pubkey: invoicePda, isSigner: false, isWritable: true },
            { pubkey: tokenMint, isSigner: false, isWritable: true },
            { pubkey: investorPaymentAta, isSigner: false, isWritable: true },
            { pubkey: msmePaymentAta, isSigner: false, isWritable: true },
            { pubkey: investorTokenAta, isSigner: false, isWritable: true },
            { pubkey: TOKEN_PROGRAM_ID, isSigner: false, isWritable: false },
          ],
          data: Buffer.concat([
            getDiscriminator("buy_tokens"),
            buyAmountBn.toBuffer("le", 8),
          ]),
        });

        // ✅ CREATE & SIGN TRANSACTION
        const transaction = new Transaction();
        const { blockhash } = await connection.getLatestBlockhash();

        transaction.recentBlockhash = blockhash;
        transaction.feePayer = investor;

        // Add ATA creation instructions first
        for (const ix of ataCreates) {
          transaction.add(ix);
        }

        // Add main buy instruction
        transaction.add(instruction);

        // Simulate first
        console.log("🔍 Simulating transaction...");
        console.log("   Instructions in tx:", transaction.instructions.length);
        const sim = await connection.simulateTransaction(transaction);
        if (sim.value.logs) {
          console.log("SIM LOGS:");
          sim.value.logs.forEach((log, i) => console.log(`  [${i}]`, log));
        }
        if (sim.value.err) {
          throw new Error(`Simulation failed: ${JSON.stringify(sim.value.err)}`);
        }

        // Sign
        console.log("📝 Signing transaction...");
        const signedTx = await wallet.signTransaction(transaction);
        console.log("✅ Transaction signed");

        // Send
        console.log("📤 Sending transaction...");
        const txId = await connection.sendRawTransaction(signedTx.serialize(), {
          skipPreflight: false,
          preflightCommitment: "confirmed",
        });

        console.log("⏳ Waiting for confirmation...");
        await connection.confirmTransaction(txId, "confirmed");

        console.log("✅ BUY TOKENS SUCCESS:", txId);

        return {
          success: true,
          transactionId: txId,
        };
      } catch (err) {
        console.error("❌ BUY TOKENS ERROR:", err);
        const message =
          err?.message ||
          "Failed to buy tokens. Please retry and confirm your wallet has enough balance.";
        setError(message);
        return { success: false, error: message };
      } finally {
        setLoading(false);
      }
    },
    [wallet, connection, getOrCreatePaymentMint]
  );

  return {
    loading,
    error,
    createTokenMint,
    createInvoice,
    buyTokens,
    getOrCreatePaymentMint,
  };
};