import React, { createContext, useState, useCallback } from "react";

export const InvoiceContext = createContext();

export const InvoiceProvider = ({ children }) => {
  const [invoices, setInvoices] = useState([
    {
      InvoiceAddress: "0xA12F98E7T98WERGHJDF001",
      seller: "ABC Pvt Ltd",
      buyer: "XYZ Ltd",
      invoiceAmount: 100000,
      tokenizedAmount: 60000,
      nonTokenizedAmount: 40000,
      tokenPrice: 0.98,
      tokensAvailable: 50000,
      tokensSold: 10000,
      discount: 2,
      status: "active",
      investors: 3,
      isVerified: true,
      isSettled: false,
      createdAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000),
      dueDate: new Date(Date.now() + 80 * 24 * 60 * 60 * 1000),
      settlementAmount: 0,
    },
    {
      InvoiceAddress: "0xA12F98E7T98WERGHJDF002",
      seller: "TechNova Solutions",
      buyer: "Global Trade Corp",
      invoiceAmount: 250000,
      tokenizedAmount: 150000,
      nonTokenizedAmount: 100000,
      tokenPrice: 0.97,
      tokensAvailable: 80000,
      tokensSold: 70000,
      discount: 3,
      status: "active",
      investors: 5,
      isVerified: true,
      isSettled: false,
      createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
      dueDate: new Date(Date.now() + 85 * 24 * 60 * 60 * 1000),
      settlementAmount: 0,
    },
  ]);

  const addInvoice = useCallback(
    (newInvoice) => {
      // Calculate correct token price
      // Price = (tokenizedAmount * (100 - discount)) / tokenizedAmount
      // Simplifies to: (100 - discount) / 100
      const tokenPrice =
        (100 - newInvoice.discountPercentage) / 100;

      setInvoices((prev) => [
        ...prev,
        {
          InvoiceAddress: newInvoice.invoicePda,
          seller: "Your MSME",
          buyer: newInvoice.buyerWallet.substring(0, 8) + "...",
          invoiceAmount: newInvoice.totalAmount,
          tokenizedAmount: newInvoice.tokenizeAmount,
          nonTokenizedAmount:
            newInvoice.totalAmount - newInvoice.tokenizeAmount,
          tokenPrice: tokenPrice, // Correct price
          tokensAvailable: newInvoice.tokenizeAmount,
          tokensSold: 0,
          discount: newInvoice.discountPercentage,
          status: "pending",
          investors: 0,
          isVerified: false,
          isSettled: false,
          createdAt: new Date(),
          dueDate: new Date(
            Date.now() + newInvoice.dueDays * 24 * 60 * 60 * 1000
          ),
          settlementAmount: 0,
        },
      ]);
    },
    []
  );

  return (
    <InvoiceContext.Provider value={{ invoices, addInvoice }}>
      {children}
    </InvoiceContext.Provider>
  );
};