"use client";

import React from "react";
import { ArrowDownLeft, ArrowUpRight, X } from "lucide-react";
import { formatPence, parseAmountToPence } from "../types/cashManagement.types";

interface CashInOutModalProps {
  open: boolean;
  onClose: () => void;
  currencySymbol: string;
  expectedInDrawerPence: number;
  isDayOpen: boolean;
  isSubmitting: boolean;
  onSubmit: (payload: {
    type: "paid_in" | "paid_out";
    amountPence: number;
    reason: string;
  }) => Promise<unknown>;
  onOpenDayFirst: () => void;
}

function CashInOutModalInner({
  onClose,
  currencySymbol,
  expectedInDrawerPence,
  isDayOpen,
  isSubmitting,
  onSubmit,
  onOpenDayFirst,
}: Omit<CashInOutModalProps, "open">) {
  const [type, setType] = React.useState<"paid_in" | "paid_out">("paid_out");
  const [amountInput, setAmountInput] = React.useState("");
  const [reason, setReason] = React.useState("");

  const amountPence = parseAmountToPence(amountInput);
  const projectedDrawerPence =
    type === "paid_in"
      ? expectedInDrawerPence + amountPence
      : expectedInDrawerPence - amountPence;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (amountPence <= 0 || !reason.trim()) return;
    await onSubmit({ type, amountPence, reason: reason.trim() });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div className="w-full max-w-md rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <div>
            <h3 className="text-lg font-bold text-slate-900">Cash in / out</h3>
            <p className="text-xs text-slate-500">
              Adds one immutable line to today&apos;s drawer ledger
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {!isDayOpen ? (
          <div className="p-6 space-y-4">
            <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 text-sm text-amber-900">
              Open the cash day with your counted opening float before recording
              paid in / paid out lines.
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-700"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenDayFirst();
                }}
                className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700"
              >
                Open day now
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setType("paid_in")}
                className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border text-sm font-semibold transition ${
                  type === "paid_in"
                    ? "bg-emerald-50 border-emerald-500 text-emerald-800"
                    : "border-slate-200 text-slate-600 hover:bg-slate-50"
                }`}
              >
                <ArrowDownLeft className="w-4 h-4" />
                Paid in (+)
              </button>
              <button
                type="button"
                onClick={() => setType("paid_out")}
                className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border text-sm font-semibold transition ${
                  type === "paid_out"
                    ? "bg-rose-50 border-rose-500 text-rose-800"
                    : "border-slate-200 text-slate-600 hover:bg-slate-50"
                }`}
              >
                <ArrowUpRight className="w-4 h-4" />
                Paid out (−)
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Amount ({currencySymbol})
              </label>
              <input
                type="text"
                inputMode="decimal"
                required
                value={amountInput}
                onChange={(e) => setAmountInput(e.target.value)}
                placeholder="0.00"
                className="w-full h-11 px-3 rounded-xl border border-slate-300 text-base font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Reason (required)
              </label>
              <input
                type="text"
                required
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder={
                  type === "paid_in"
                    ? "e.g. Added £20 change coins from bank"
                    : "e.g. Milk & cleaning supplies / supplier COD"
                }
                className="w-full h-10 px-3 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div className="rounded-xl bg-slate-50 border border-slate-200 px-4 py-3 flex items-center justify-between text-xs">
              <span className="text-slate-600">
                Projected drawer after this line
              </span>
              <span className="font-bold text-slate-900 text-sm">
                {formatPence(projectedDrawerPence, currencySymbol)}
              </span>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting || amountPence <= 0 || !reason.trim()}
                className="px-5 py-2 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 disabled:opacity-50"
              >
                {isSubmitting ? "Saving..." : "Record movement"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

/**
 * Single modal replacing old "Add Cash" / "Payout" / "Set Float" controls:
 * every manual cash entry is either a Paid in or Paid out ledger line with reason.
 */
export function CashInOutModal(props: CashInOutModalProps) {
  if (!props.open) return null;
  return <CashInOutModalInner {...props} />;
}
