"use client";

import React from "react";
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import {
  formatMovementTypeLabel,
  formatPence,
  type CashMovementDto,
  type CashPeriodFilter,
  type CashSummaryResponse,
} from "../types/cashManagement.types";

interface TodaysDrawerTabProps {
  summary: CashSummaryResponse;
  period: CashPeriodFilter;
  onChangePeriod: (p: CashPeriodFilter) => void;
  customFrom: string;
  customTo: string;
  onChangeCustomRange: (from: string, to: string) => void;
  highlightedMovementId?: string | null;
  highlightedInvoiceId?: string | null;
  onOpenDayModal: () => void;
  onOpenCashInOut: () => void;
  onReverseMovement: (payload: {
    movementId: string;
    reason: string;
  }) => Promise<unknown>;
  isReversing: boolean;
  onGoToHandoverTab: (handoverId?: string) => void;
}

const MOVEMENT_BADGE_STYLES: Record<string, string> = {
  opening_float: "bg-slate-100 text-slate-700",
  cash_sale: "bg-emerald-100 text-emerald-800",
  cash_refund: "bg-rose-100 text-rose-800",
  paid_in: "bg-teal-100 text-teal-800",
  paid_out: "bg-rose-100 text-rose-800",
  owner_handover: "bg-orange-100 text-orange-800",
  count_difference: "bg-amber-100 text-amber-800",
};

/**
 * Displays right-now balances, the open day's drawer formula bar,
 * the immutable movement ledger, and the separate Period Flow & Reconciliation table.
 */
export function TodaysDrawerTab({
  summary,
  period,
  onChangePeriod,
  customFrom,
  customTo,
  onChangeCustomRange,
  highlightedMovementId,
  highlightedInvoiceId,
  onOpenDayModal,
  onOpenCashInOut,
  onReverseMovement,
  isReversing,
  onGoToHandoverTab,
}: TodaysDrawerTabProps) {
  const {
    shop,
    isDayOpen,
    activeDay,
    balances,
    todayFlows,
    counts,
    movements,
    periodBreakdown,
    permissions,
  } = summary;

  const sym = shop.currencySymbol || "£";
  const [reversingId, setReversingId] = React.useState<string | null>(null);
  const [reverseReason, setReverseReason] = React.useState("");

  const handleConfirmReverse = async (m: CashMovementDto) => {
    if (!reverseReason.trim()) return;
    await onReverseMovement({ movementId: m.id, reason: reverseReason.trim() });
    setReversingId(null);
    setReverseReason("");
  };

  return (
    <div className="space-y-6">
      {/* Open day / auto-open notice */}
      {!isDayOpen ? (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-amber-600 mt-0.5 shrink-0" />
            <div>
              <h3 className="text-sm font-bold text-amber-950">
                Cash day is not open yet
              </h3>
              <p className="text-xs text-amber-800 mt-0.5">
                Every day starts with a counted opening float. Nothing carries
                over silently.
                {summary.lastClosedDay?.floatKeptPence != null
                  ? ` Last night's float kept: ${formatPence(summary.lastClosedDay.floatKeptPence, sym)}.`
                  : ""}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenDayModal}
            className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700"
          >
            Open day &amp; count float
          </button>
        </div>
      ) : activeDay?.autoOpened ? (
        <div className="rounded-2xl border border-orange-200 bg-orange-50 p-4 flex flex-wrap items-center justify-between gap-4">
          <div className="text-xs text-orange-900">
            <strong>Day auto-opened</strong> from first cash movement today.
            Please confirm the counted opening float for accurate variance
            tracking.
          </div>
          <button
            type="button"
            onClick={onOpenDayModal}
            className="px-3.5 py-1.5 rounded-lg bg-orange-600 text-white text-xs font-semibold hover:bg-orange-700"
          >
            Confirm opening float
          </button>
        </div>
      ) : null}

      {/* Right-now balance tiles (zero period ambiguity) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">
            Expected in drawer (right now)
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-1">
            {formatPence(balances.expectedInDrawerPence, sym)}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            Sum of {movements.length} drawer line
            {movements.length === 1 ? "" : "s"} today
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">
            Held &amp; awaiting verify (in shop)
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-1">
            {formatPence(
              balances.heldForOwnerPence + balances.notVerifiedPence,
              sym,
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2 mt-1.5 text-[11px]">
            <span className="text-slate-600">
              Held: {formatPence(balances.heldForOwnerPence, sym)} (
              {counts.heldCount})
            </span>
            {balances.notVerifiedPence > 0 && (
              <span className="px-2 py-0.5 rounded-full bg-orange-100 text-orange-800 font-semibold">
                Not verified: {formatPence(balances.notVerifiedPence, sym)}
              </span>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-5">
          <div className="text-xs font-medium text-emerald-800">
            Cash in shop now
          </div>
          <div className="text-2xl font-bold text-emerald-950 mt-1">
            {formatPence(balances.cashInShopNowPence, sym)}
          </div>
          <div className="text-[11px] text-emerald-700 mt-1">
            Drawer + held + not verified
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">
            With owner/manager (verified)
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-1">
            {formatPence(balances.withOwnerNotBankedPence, sym)}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            Not banked yet · Total banked:{" "}
            {formatPence(balances.bankedTotalPence, sym)}
          </div>
        </div>
      </div>

      {/* Live formula strip */}
      <div className="rounded-2xl border border-slate-200 bg-white px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-slate-600">
          <span>
            Opening float{" "}
            <strong className="text-slate-900">
              {formatPence(todayFlows.openingFloatPence, sym)}
            </strong>
          </span>
          <span>+</span>
          <span>
            Cash sales{" "}
            <strong className="text-emerald-700">
              {formatPence(todayFlows.cashSalesPence, sym)}
            </strong>
          </span>
          <span>−</span>
          <span>
            Refunds{" "}
            <strong className="text-rose-700">
              {formatPence(todayFlows.cashRefundsPence, sym)}
            </strong>
          </span>
          <span>+</span>
          <span>
            Paid in{" "}
            <strong className="text-teal-700">
              {formatPence(todayFlows.paidInPence, sym)}
            </strong>
          </span>
          <span>−</span>
          <span>
            Paid out{" "}
            <strong className="text-rose-700">
              {formatPence(todayFlows.paidOutPence, sym)}
            </strong>
          </span>
          <span>−</span>
          <span>
            Handovers{" "}
            <strong className="text-orange-700">
              {formatPence(todayFlows.ownerHandoversPence, sym)}
            </strong>
          </span>
          {todayFlows.countDifferencesPence !== 0 && (
            <span>
              {" "}
              ± Diff{" "}
              <strong className="text-amber-700">
                {formatPence(todayFlows.countDifferencesPence, sym, {
                  signed: true,
                })}
              </strong>
            </span>
          )}
          <span>=</span>
          <span className="font-bold text-slate-900">
            {formatPence(balances.expectedInDrawerPence, sym)}
          </span>
        </div>

        <div className="text-[11px] text-slate-500">
          Card sales today:{" "}
          <strong className="text-slate-700">
            {formatPence(todayFlows.cardSalesPence, sym)}
          </strong>{" "}
          (not in drawer)
        </div>
      </div>

      {/* Immutable ledger lines for open day */}
      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Today&apos;s drawer lines
            </h3>
            <p className="text-xs text-slate-500">
              Movements cannot be edited or deleted — mistakes are fixed with a
              reversing line.
            </p>
          </div>
          {isDayOpen && (
            <button
              type="button"
              onClick={onOpenCashInOut}
              className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              + Cash in / out
            </button>
          )}
        </div>

        {movements.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            No movements recorded on the current day yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  <th className="py-3 px-4">Time</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">Description &amp; Reference</th>
                  <th className="py-3 px-4">Staff</th>
                  <th className="py-3 px-4 text-right">Amount</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {movements.map((m) => {
                  const isHighlighted =
                    Boolean(
                      highlightedMovementId && m.id === highlightedMovementId,
                    ) ||
                    Boolean(
                      highlightedInvoiceId &&
                      m.invoiceId === highlightedInvoiceId,
                    );
                  const isNotVerifiedHandover =
                    m.type === "owner_handover" &&
                    m.handoverStatus === "handed_over";

                  return (
                    <React.Fragment key={m.id}>
                      <tr
                        className={`transition ${
                          isHighlighted
                            ? "bg-emerald-50 ring-1 ring-inset ring-emerald-400"
                            : isNotVerifiedHandover
                              ? "bg-orange-50/50"
                              : "hover:bg-slate-50/70"
                        }`}
                      >
                        <td className="py-3 px-4 text-xs text-slate-500 whitespace-nowrap">
                          {new Date(m.createdAt).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                              isNotVerifiedHandover
                                ? "bg-orange-100 text-orange-800"
                                : MOVEMENT_BADGE_STYLES[m.type] ||
                                  "bg-slate-100 text-slate-700"
                            }`}
                          >
                            {formatMovementTypeLabel(m.type)}
                          </span>
                          {m.reversedById && (
                            <span className="ml-1.5 text-[11px] text-slate-400">
                              (Reversed)
                            </span>
                          )}
                          {m.reversesId && (
                            <span className="ml-1.5 text-[11px] text-amber-700">
                              (Reversal)
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-slate-800">
                          <div className="font-medium">{m.reason}</div>
                          <div className="flex flex-wrap items-center gap-2 mt-0.5">
                            {m.invoiceRef && (
                              <span className="text-[11px] font-mono text-slate-500">
                                Ref: {m.invoiceRef}
                              </span>
                            )}
                            {m.handoverCode && (
                              <button
                                type="button"
                                onClick={() =>
                                  onGoToHandoverTab(m.handoverId || undefined)
                                }
                                className={`inline-flex items-center gap-1 text-[11px] font-semibold hover:underline ${
                                  isNotVerifiedHandover
                                    ? "text-orange-700"
                                    : "text-emerald-700"
                                }`}
                              >
                                {m.handoverCode}
                                {isNotVerifiedHandover
                                  ? " · Not verified yet"
                                  : m.handoverStatus === "verified" ||
                                      m.handoverStatus === "banked"
                                    ? " · Verified"
                                    : ""}
                                <ExternalLink className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                          {m.createdByName}
                        </td>
                        <td
                          className={`py-3 px-4 text-right font-bold whitespace-nowrap ${
                            m.amountPence > 0
                              ? "text-emerald-700"
                              : m.amountPence < 0
                                ? "text-rose-700"
                                : "text-slate-600"
                          }`}
                        >
                          {formatPence(m.amountPence, sym, { signed: true })}
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          {permissions.canReverseMovement &&
                            !m.reversedById &&
                            !m.reversesId &&
                            m.type !== "opening_float" && (
                              <button
                                type="button"
                                onClick={() => {
                                  setReversingId(m.id);
                                  setReverseReason("");
                                }}
                                className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-rose-700"
                              >
                                <RotateCcw className="w-3.5 h-3.5" />
                                Reverse
                              </button>
                            )}
                        </td>
                      </tr>

                      {reversingId === m.id && (
                        <tr className="bg-rose-50/70">
                          <td colSpan={6} className="px-4 py-3">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-xs font-semibold text-rose-900">
                                Reverse line (
                                {formatPence(-m.amountPence, sym, {
                                  signed: true,
                                })}
                                ):
                              </span>
                              <input
                                type="text"
                                value={reverseReason}
                                onChange={(e) =>
                                  setReverseReason(e.target.value)
                                }
                                placeholder="Reason for reversing line (required)"
                                className="flex-1 min-w-[200px] h-8 px-2.5 rounded-lg border border-rose-300 bg-white text-xs text-slate-900"
                              />
                              <button
                                type="button"
                                disabled={isReversing || !reverseReason.trim()}
                                onClick={() => handleConfirmReverse(m)}
                                className="px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700 disabled:opacity-50"
                              >
                                Post reversal
                              </button>
                              <button
                                type="button"
                                onClick={() => setReversingId(null)}
                                className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs text-slate-700"
                              >
                                Cancel
                              </button>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Period flows & reconciliation check (separate from right-now balances!) */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Period movements &amp; cash-in-shop check
            </h3>
            <p className="text-xs text-slate-500">
              Flows belong to an explicit period; balances are right now only.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: "today", label: "Today" },
                { id: "yesterday", label: "Yesterday" },
                { id: "last_week", label: "Last 7 days" },
                { id: "last_month", label: "Last 30 days" },
                { id: "custom", label: "Custom" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChangePeriod(opt.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                  period === opt.id
                    ? "bg-emerald-600 text-white"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {period === "custom" && (
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <label className="flex items-center gap-1.5 text-slate-600">
              From
              <input
                type="date"
                value={customFrom}
                onChange={(e) => onChangeCustomRange(e.target.value, customTo)}
                className="h-8 px-2 rounded-lg border border-slate-300 text-slate-900"
              />
            </label>
            <label className="flex items-center gap-1.5 text-slate-600">
              To
              <input
                type="date"
                value={customTo}
                onChange={(e) =>
                  onChangeCustomRange(customFrom, e.target.value)
                }
                className="h-8 px-2 rounded-lg border border-slate-300 text-slate-900"
              />
            </label>
          </div>
        )}

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5 text-xs">
          <div className="rounded-xl bg-slate-50 p-3 border border-slate-100">
            <div className="text-slate-500">Start in shop</div>
            <div className="font-bold text-slate-900 mt-1">
              {formatPence(periodBreakdown.cashInShopStartPence, sym)}
            </div>
          </div>
          <div className="rounded-xl bg-emerald-50/70 p-3 border border-emerald-100">
            <div className="text-emerald-700">+ Cash sales</div>
            <div className="font-bold text-emerald-900 mt-1">
              {formatPence(periodBreakdown.salesPence, sym)}
            </div>
          </div>
          <div className="rounded-xl bg-rose-50/70 p-3 border border-rose-100">
            <div className="text-rose-700">− Refunds</div>
            <div className="font-bold text-rose-900 mt-1">
              {formatPence(periodBreakdown.refundsPence, sym)}
            </div>
          </div>
          <div className="rounded-xl bg-teal-50/70 p-3 border border-teal-100">
            <div className="text-teal-700">+ Paid in</div>
            <div className="font-bold text-teal-900 mt-1">
              {formatPence(periodBreakdown.paidInPence, sym)}
            </div>
          </div>
          <div className="rounded-xl bg-rose-50/70 p-3 border border-rose-100">
            <div className="text-rose-700">− Paid out</div>
            <div className="font-bold text-rose-900 mt-1">
              {formatPence(periodBreakdown.paidOutPence, sym)}
            </div>
          </div>
          <div className="rounded-xl bg-amber-50/70 p-3 border border-amber-100">
            <div className="text-amber-700">± Differences</div>
            <div className="font-bold text-amber-900 mt-1">
              {formatPence(periodBreakdown.differencesPence, sym, {
                signed: true,
              })}
            </div>
          </div>
          <div className="rounded-xl bg-slate-50 p-3 border border-slate-200">
            <div className="text-slate-600">− Verified out</div>
            <div className="font-bold text-slate-900 mt-1">
              {formatPence(periodBreakdown.verifiedHandoversPence, sym)}
            </div>
          </div>
          <div className="rounded-xl bg-emerald-50 p-3 border border-emerald-200">
            <div className="text-emerald-800 font-medium">End in shop</div>
            <div className="font-bold text-emerald-950 mt-1">
              {formatPence(periodBreakdown.cashInShopEndPence, sym)}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between text-xs pt-1">
          <div className="flex items-center gap-1.5 text-slate-500">
            <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
            <span>
              Reconciliation equation:{" "}
              <code className="font-mono text-slate-700">
                start + sales − refunds + paid_in − paid_out ± diff − verified =
                end
              </code>
            </span>
          </div>
          <span
            className={`inline-flex items-center gap-1 font-semibold ${
              periodBreakdown.balanced ? "text-emerald-700" : "text-rose-700"
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            {periodBreakdown.balanced
              ? "Reconciled to the penny"
              : `Variance (${formatPence(periodBreakdown.cashInShopEndPence - periodBreakdown.computedEndPence, sym, { signed: true })})`}
          </span>
        </div>
      </div>
    </div>
  );
}
