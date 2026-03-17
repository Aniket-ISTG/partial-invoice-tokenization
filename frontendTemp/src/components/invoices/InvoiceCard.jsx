import React from "react";

export default function InvoiceCard({ invoice, onDetails, onBuy }) {
  const formatDate = (timestamp) => {
    return new Date(timestamp * 1000).toLocaleDateString();
  };

  const daysRemaining = Math.ceil(
    (invoice.dueDate - Date.now() / 1000) / (24 * 60 * 60)
  );

  const statusBadge = () => {
    if (invoice.isSettled) return "Settled";
    if (invoice.isVerified) return "Verified";
    return "Open";
  };

  const statusColor = () => {
    if (invoice.isSettled) return "bg-green-600/20 text-green-300";
    if (invoice.isVerified) return "bg-blue-600/20 text-blue-300";
    return "bg-yellow-600/20 text-yellow-300";
  };

  return (
    <div className="rounded-lg border border-slate-700 bg-slate-800/50 p-6 hover:border-slate-600 hover:bg-slate-800/70 transition-all">
      {/* Header */}
      <div className="mb-4 flex items-start justify-between">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-2">
            <h3 className="text-lg font-semibold text-white truncate">
              ₹{invoice.totalAmount.toLocaleString()}
            </h3>
            {invoice.isOwner && (
              <span className="px-2 py-1 text-xs font-medium bg-purple-600/20 text-purple-300 rounded">
                Your Invoice
              </span>
            )}
          </div>
          <p className="text-xs text-slate-400 truncate">
            {invoice.invoicePda}
          </p>
        </div>
        <span className={`px-3 py-1 text-xs font-medium rounded ${statusColor()}`}>
          {statusBadge()}
        </span>
      </div>

      {/* Details */}
      <div className="space-y-3 mb-4 text-sm">
        <div className="flex justify-between text-slate-300">
          <span>Tokenized Amount:</span>
          <span className="font-medium text-cyan-300">
            ₹{invoice.tokenizedAmount.toLocaleString()}
          </span>
        </div>

        <div className="flex justify-between text-slate-300">
          <span>Token Price:</span>
          <span className="font-medium text-green-300">
            ₹{invoice.tokenPrice.toFixed(2)}
          </span>
        </div>

        <div className="flex justify-between text-slate-300">
          <span>Available Tokens:</span>
          <span className="font-medium text-white">
            {invoice.tokensAvailable.toLocaleString()}
          </span>
        </div>

        <div className="flex justify-between text-slate-300">
          <span>Discount:</span>
          <span className="font-medium text-orange-300">{invoice.discount}%</span>
        </div>

        <div className="flex justify-between text-slate-300">
          <span>Due Date:</span>
          <span className="font-medium text-white">
            {formatDate(invoice.dueDate)} ({daysRemaining} days)
          </span>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="mb-4">
        <div className="flex justify-between text-xs text-slate-400 mb-1">
          <span>Sold</span>
          <span>{invoice.progressPercent.toFixed(0)}%</span>
        </div>
        <div className="h-2 bg-slate-700 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-cyan-500 to-blue-500 transition-all"
            style={{ width: `${invoice.progressPercent}%` }}
          />
        </div>
      </div>

      {/* Settled Badge */}
      {invoice.isSettled && (
        <div className="mb-4 p-3 bg-green-600/10 border border-green-600/30 rounded">
          <p className="text-xs text-green-300 font-medium">
            ✓ Invoice Settled - Claim available!
          </p>
        </div>
      )}

      {/* Buttons */}
      <div className="flex gap-2">
        <button
          onClick={onDetails}
          className="flex-1 px-3 py-2 text-sm font-medium bg-slate-700 hover:bg-slate-600 text-white rounded transition-colors"
        >
          Details
        </button>
        {!invoice.isSettled && invoice.tokensAvailable > 0 && !invoice.isOwner && (
          <button
            onClick={onBuy}
            className="flex-1 px-3 py-2 text-sm font-medium bg-blue-600 hover:bg-blue-500 text-white rounded transition-colors"
          >
            Buy Tokens
          </button>
        )}
        {invoice.isOwner && !invoice.isSettled && (
          <button
            disabled
            className="flex-1 px-3 py-2 text-sm font-medium bg-slate-600/50 text-slate-400 rounded cursor-not-allowed"
          >
            Your Invoice
          </button>
        )}
      </div>

      {/* Owner Info */}
      <p className="mt-3 text-xs text-slate-400 truncate">
        Owner: {invoice.owner.substring(0, 8)}...
      </p>
    </div>
  );
}