"use client";

import React from "react";
import {
  formatPence,
  GBP_DENOMINATIONS,
  parseAmountToPence,
} from "../types/cashManagement.types";

interface DenominationCounterProps {
  currency: string;
  currencySymbol: string;
  denominations: Record<string, number>;
  onChangeDenominations: (next: Record<string, number>) => void;
  totalPence: number;
  onChangeTotalPence: (pence: number) => void;
}

/**
 * Allows counting cash by GBP notes & coins (exact penny math) or typing
 * a counted drawer total directly for quick entry / non-GBP shops.
 */
export function DenominationCounter({
  currency,
  currencySymbol,
  denominations,
  onChangeDenominations,
  totalPence,
  onChangeTotalPence,
}: DenominationCounterProps) {
  const isGbp = currency.toUpperCase() === "GBP" || currencySymbol === "£";
  const [useDirectTotal, setUseDirectTotal] = React.useState(!isGbp);
  const [directDraft, setDirectDraft] = React.useState<string | null>(null);

  const displayedDirect = directDraft ?? (totalPence / 100).toFixed(2);

  const handleQtyChange = (key: string, raw: string) => {
    const qty = Math.max(0, Number.parseInt(raw.replace(/\D/g, "") || "0", 10));
    const next = { ...denominations, [key]: qty };
    onChangeDenominations(next);

    const summed = GBP_DENOMINATIONS.reduce(
      (acc, d) => acc + (next[d.key] || 0) * d.pence,
      0,
    );
    setDirectDraft(null);
    onChangeTotalPence(summed);
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 className="text-sm font-semibold text-slate-900">
            Counted cash in drawer
          </h4>
          <p className="text-xs text-slate-500">
            {useDirectTotal
              ? "Enter exact counted total from the drawer."
              : "Enter note and coin quantities — total updates automatically."}
          </p>
        </div>

        <div className="flex items-center gap-3">
          {isGbp && (
            <button
              type="button"
              onClick={() => {
                setDirectDraft(null);
                setUseDirectTotal((prev) => !prev);
              }}
              className="text-xs font-medium text-emerald-700 hover:underline"
            >
              {useDirectTotal
                ? "Count by notes & coins"
                : "Enter total directly"}
            </button>
          )}
          <div className="px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-sm font-bold text-emerald-800">
            Counted: {formatPence(totalPence, currencySymbol)}
          </div>
        </div>
      </div>

      {useDirectTotal ? (
        <div className="max-w-xs">
          <label className="block text-xs font-medium text-slate-600 mb-1">
            Counted amount ({currencySymbol})
          </label>
          <input
            type="text"
            inputMode="decimal"
            value={displayedDirect}
            onChange={(e) => {
              setDirectDraft(e.target.value);
              onChangeTotalPence(parseAmountToPence(e.target.value));
              onChangeDenominations({});
            }}
            className="w-full h-11 px-3 rounded-lg border border-slate-300 text-base font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            placeholder="0.00"
          />
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
          {GBP_DENOMINATIONS.map((denom) => {
            const qty = denominations[denom.key] || 0;
            const linePence = qty * denom.pence;
            return (
              <div
                key={denom.key}
                className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50/70 px-2.5 py-2"
              >
                <div>
                  <div className="text-xs font-semibold text-slate-800">
                    {denom.label}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {formatPence(linePence, currencySymbol)}
                  </div>
                </div>
                <input
                  type="number"
                  min={0}
                  step={1}
                  value={qty === 0 ? "" : qty}
                  placeholder="0"
                  onChange={(e) => handleQtyChange(denom.key, e.target.value)}
                  className="w-16 h-8 px-2 text-right rounded-md border border-slate-300 bg-white text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
