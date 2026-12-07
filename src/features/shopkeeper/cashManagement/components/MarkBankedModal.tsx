"use client";

import React from "react";
import { Landmark, X } from "lucide-react";
import {
  formatPence,
  parseAmountToPence,
  type OwnerHandoverDto,
} from "../types/cashManagement.types";

interface MarkBankedModalProps {
  open: boolean;
  onClose: () => void;
  handover: OwnerHandoverDto | null;
  currencySymbol: string;
  isSubmitting: boolean;
  onSubmit: (payload: {
    handoverId: string;
    bankedAt: string;
    bankReference: string;
    bankedAmountPence: number;
    bankDifferenceNote?: string;
  }) => Promise<unknown>;
}

function MarkBankedModalInner({
  onClose,
  handover,
  currencySymbol,
  isSubmitting,
  onSubmit,
}: Omit<MarkBankedModalProps, "open"> & { handover: OwnerHandoverDto }) {
  const [bankedAt, setBankedAt] = React.useState(() =>
    new Date().toISOString().slice(0, 10),
  );
  const [bankReference, setBankReference] = React.useState("");
  const [bankedAmountInput, setBankedAmountInput] = React.useState(
    (handover.amountPence / 100).toFixed(2),
  );
  const [bankDifferenceNote, setBankDifferenceNote] = React.useState("");

  const bankedAmountPence = parseAmountToPence(bankedAmountInput);
  const diffPence = bankedAmountPence - handover.amountPence;
  const needsDiffNote = diffPence !== 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bankReference.trim() || bankedAmountPence <= 0) return;
    if (needsDiffNote && !bankDifferenceNote.trim()) return;

    await onSubmit({
      handoverId: handover.id,
      bankedAt: bankedAt || new Date().toISOString(),
      bankReference: bankReference.trim(),
      bankedAmountPence,
      bankDifferenceNote: bankDifferenceNote.trim() || undefined,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div className="w-full max-w-md rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <Landmark className="w-5 h-5 text-emerald-600" />
            <div>
              <h3 className="text-lg font-bold text-slate-900">
                Mark {handover.handoverCode} banked
              </h3>
              <p className="text-xs text-slate-500">
                Banking records owner deposit only — shop cash figures stay
                unchanged.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 flex items-center justify-between text-sm">
            <span className="text-emerald-800 font-medium">
              Verified handover amount
            </span>
            <span className="font-bold text-emerald-900">
              {formatPence(handover.amountPence, currencySymbol)}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Deposit date
              </label>
              <input
                type="date"
                required
                value={bankedAt}
                onChange={(e) => setBankedAt(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Amount banked ({currencySymbol})
              </label>
              <input
                type="text"
                inputMode="decimal"
                required
                value={bankedAmountInput}
                onChange={(e) => setBankedAmountInput(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Paying-in reference
            </label>
            <input
              type="text"
              required
              value={bankReference}
              onChange={(e) => setBankReference(e.target.value)}
              placeholder="e.g. Barclays slip #44192"
              className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          {needsDiffNote && (
            <div className="rounded-xl border border-amber-300 bg-amber-50 p-3.5 space-y-2">
              <div className="text-xs font-semibold text-amber-900">
                Difference from verified amount:{" "}
                {formatPence(diffPence, currencySymbol, { signed: true })}
              </div>
              <input
                type="text"
                required
                value={bankDifferenceNote}
                onChange={(e) => setBankDifferenceNote(e.target.value)}
                placeholder="Note explaining difference (required)"
                className="w-full h-9 px-3 rounded-lg border border-amber-300 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>
          )}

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
              disabled={
                isSubmitting ||
                !bankReference.trim() ||
                bankedAmountPence <= 0 ||
                (needsDiffNote && !bankDifferenceNote.trim())
              }
              className="px-5 py-2 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 disabled:opacity-50"
            >
              {isSubmitting ? "Saving..." : "Confirm banked"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/**
 * Records owner/manager paying verified cash into the bank.
 * Banking never changes any shop cash figure; if banked != verified, shows
 * the exact difference and requires an explanatory note.
 */
export function MarkBankedModal(props: MarkBankedModalProps) {
  if (!props.open || !props.handover) return null;
  return (
    <MarkBankedModalInner
      key={props.handover.id}
      {...props}
      handover={props.handover}
    />
  );
}
