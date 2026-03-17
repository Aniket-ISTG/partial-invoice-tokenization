import { Connection, PublicKey } from "@solana/web3.js";

const PROGRAM_ID = new PublicKey("C9g1UBrZL1bWJhTaQXdmFjzsjZsjKrKMDdNfro3bvX5A");

/**
 * Derive invoice PDA for an MSME
 */
export const deriveInvoicePDA = async (msmeWallet) => {
  const [pda, bump] = await PublicKey.findProgramAddress(
    [Buffer.from("invoice"), msmeWallet.toBuffer()],
    PROGRAM_ID
  );
  return { pda, bump };
};

/**
 * Fetch invoice data from blockchain
 * Note: This is a placeholder - actual implementation requires proper borsh decoding
 */
export const fetchInvoice = async (connection, invoicePda) => {
  try {
    const account = await connection.getAccountInfo(invoicePda);
    if (!account) {
      throw new Error("Invoice account not found");
    }

    // TODO: Implement proper borsh decoding when IDL is generated
    // For now, return null to use mock data
    return null;
  } catch (err) {
    console.error("Error fetching invoice:", err);
    return null;
  }
};

/**
 * Fetch all invoices (scan program accounts)
 * Note: This is expensive - in production use indexing
 */
export const fetchAllInvoices = async (connection) => {
  try {
    const accounts = await connection.getProgramAccounts(PROGRAM_ID);
    const invoices = [];

    // TODO: Implement proper account decoding
    // For now, return empty array to use mock data
    return invoices;
  } catch (err) {
    console.error("Error fetching all invoices:", err);
    return [];
  }
};

/**
 * Format invoice for UI display
 */
export const formatInvoiceForUI = (invoice) => {
  return {
    InvoiceAddress: invoice.pda,
    seller: "Unknown MSME",
    buyer: invoice.buyerWallet.toString().substring(0, 8) + "...",
    invoiceAmount: Number(invoice.totalAmount),
    tokenizedAmount: Number(invoice.tokenizedAmount),
    nonTokenizedAmount: Number(invoice.nonTokenizedAmount),
    tokenPrice: 
      (Number(invoice.tokenizedAmount) * (100 - invoice.discount)) /
      Number(invoice.tokenizedAmount),
    tokensAvailable:
      Number(invoice.tokenizedAmount) - Number(invoice.tokensSold),
    tokensSold: Number(invoice.tokensSold),
    discount: invoice.discount,
    status: invoice.isSettled ? "settled" : invoice.isVerified ? "active" : "pending",
    investors: invoice.investors ? invoice.investors.length : 0,
    investorsList: invoice.investors || [],
    isVerified: invoice.isVerified,
    isSettled: invoice.isSettled,
    createdAt: new Date(Number(invoice.createdAt) * 1000),
    dueDate: new Date(Number(invoice.dueDate) * 1000),
    settlementAmount: Number(invoice.settlementAmount),
  };
};

/**
 * Calculate investor's payout
 */
export const calculateInvestorPayout = (
  investorTokens,
  totalTokens,
  settlementAmount
) => {
  if (totalTokens === 0) return 0;
  return Math.floor(
    (investorTokens * settlementAmount) / totalTokens
  );
};

/**
 * Calculate MSME's immediate payment from token sales
 */
export const calculateMSMEImmediate = (tokenizedAmount, discountPercentage) => {
  return (tokenizedAmount * (100 - discountPercentage)) / 100;
};

/**
 * Validate wallet address
 */
export const isValidWallet = (wallet) => {
  try {
    new PublicKey(wallet);
    return true;
  } catch (err) {
    return false;
  }
};

/**
 * Get invoice status badge
 */
export const getInvoiceStatus = (invoice) => {
  if (invoice.isSettled) {
    return { text: "Settled", color: "bg-purple-500/20 text-purple-400" };
  }
  if (invoice.isVerified) {
    return { text: "Active", color: "bg-green-500/20 text-green-400" };
  }
  return { text: "Pending", color: "bg-yellow-500/20 text-yellow-400" };
};

/**
 * Format time remaining
 */
export const getTimeRemaining = (dueDate) => {
  const now = new Date();
  const diff = dueDate - now;
  const days = Math.ceil(diff / (1000 * 60 * 60 * 24));
  
  if (days < 0) return "Overdue";
  if (days === 0) return "Today";
  if (days === 1) return "Tomorrow";
  return `${days} days`;
};