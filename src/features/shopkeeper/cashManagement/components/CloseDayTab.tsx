"use client";

import React from "react";
import { Lock, RefreshCw } from "lucide-react";
import {
  formatPence,
  isCountDifferenceReasonRequired,
  parseAmountToPence,
  type CashSummaryResponse,
  type CredentialType,
} from "../types/cashManagement.types";
import { DenominationCounter } from "./DenominationCounter";
import { CredentialInputs } from "./CredentialInputs";

interface CloseDayTabProps {
  summary: CashSummaryResponse;
  onCloseDay: (payload: {
    countedAtClosePence: number;
    floatKeptPence: number;
    denominations?: Record<string, number>;
    differenceReason?: string;
    staffUserId: string;
    credential: string;
    credentialType: CredentialType;
  }) => Promise<unknown>;
  onReopenDay: (payload: {
    dayId: string;
    reason?: string;
  }) => Promise<unknown>;
  onOpenDayModal: () => void;
  isSubmitting: boolean;
}

/**
 * End-of-day drawer count & close workflow:
 * - Count by denomination -> difference = counted - expected
 * - Reason mandatory strictly if |difference| > cashCountReasonThresholdPence (e.g. £5.00)
 * - Float kept defaults to shop defaultFloatPence (£200.00), creating a held handover for counted - floatKept
 * - Staff PIN or password signs off close
 * - Reopen is owner/manager only
 */
export function CloseDayTab({
  summary,
  onCloseDay,
  onReopenDay,
  onOpenDayModal,
  isSubmitting,
}: CloseDayTabProps) {
  const { shop, isDayOpen, lastClosedDay, balances, teamMembers, permissions } =
    summary;

  const sym = shop.currencySymbol || "£";
  const thresholdPence = shop.cashCountReasonThresholdPence ?? 500;
  const expectedAtClosePence = balances.expectedInDrawerPence;

  const [denominations, setDenominations] = React.useState<
    Record<string, number>
  >({});
  const [countedOverridePence, setCountedOverridePence] = React.useState<
    number | null
  >(null);
  const [floatInput, setFloatInput] = React.useState(
    ((shop.defaultFloatPence ?? 20000) / 100).toFixed(2),
  );
  const [differenceReason, setDifferenceReason] = React.useState("");
  const [staffOverrideId, setStaffOverrideId] = React.useState("");
  const [credentialType, setCredentialType] =
    React.useState<CredentialType>("pin");
  const [credential, setCredential] = React.useState("");
  const [reopenReason, setReopenReason] = React.useState("");

  const countedPence = countedOverridePence ?? expectedAtClosePence;
  const staffUserId =
    staffOverrideId || permissions.actorId || teamMembers[0]?.id || "";

  if (!isDayOpen) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Current day is closed
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Open a new cash day with a counted opening float when the shop
              starts trading.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenDayModal}
            className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700"
          >
            Open next day
          </button>
        </div>

        {lastClosedDay && (
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Last closed day summary
              </span>
              <span className="text-xs text-slate-500">
                Closed by {lastClosedDay.closedByName} ·{" "}
                {lastClosedDay.closedAt
                  ? new Date(lastClosedDay.closedAt).toLocaleString()
                  : ""}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div>
                <div className="text-slate-500">Expected</div>
                <div className="text-sm font-bold text-slate-900">
                  {formatPence(lastClosedDay.expectedAtClosePence, sym)}
                </div>
              </div>
              <div>
                <div className="text-slate-500">Counted</div>
                <div className="text-sm font-bold text-slate-900">
                  {formatPence(lastClosedDay.countedAtClosePence, sym)}
                </div>
              </div>
              <div>
                <div className="text-slate-500">Difference</div>
                <div
                  className={`text-sm font-bold ${
                    (lastClosedDay.differencePence || 0) === 0
                      ? "text-emerald-700"
                      : "text-amber-700"
                  }`}
                >
                  {formatPence(lastClosedDay.differencePence, sym, {
                    signed: true,
                  })}
                </div>
              </div>
              <div>
                <div className="text-slate-500">Float kept for tomorrow</div>
                <div className="text-sm font-bold text-slate-900">
                  {formatPence(lastClosedDay.floatKeptPence, sym)}
                </div>
              </div>
            </div>

            {permissions.canReopenDay && (
              <div className="pt-2 border-t border-slate-200 flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={reopenReason}
                  onChange={(e) => setReopenReason(e.target.value)}
                  placeholder="Optional reason for reopening day"
                  className="flex-1 min-w-[200px] h-9 px-3 rounded-lg border border-slate-300 bg-white text-xs text-slate-900"
                />
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() =>
                    onReopenDay({
                      dayId: lastClosedDay.id,
                      reason: reopenReason.trim() || undefined,
                    })
                  }
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-amber-300 bg-amber-50 text-amber-900 text-xs font-semibold hover:bg-amber-100"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Reopen day (Owner/manager only)
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  const floatKeptPence = parseAmountToPence(floatInput);
  const differencePence = countedPence - expectedAtClosePence;
  const reasonRequired = isCountDifferenceReasonRequired(
    differencePence,
    thresholdPence,
  );
  const handoverAmountPence = Math.max(0, countedPence - floatKeptPence);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (reasonRequired && !differenceReason.trim()) return;
    if (!staffUserId || !credential) return;
    if (floatKeptPence > countedPence) return;

    await onCloseDay({
      countedAtClosePence: countedPence,
      floatKeptPence,
      denominations:
        Object.keys(denominations).length > 0 ? denominations : undefined,
      differenceReason: differenceReason.trim() || undefined,
      staffUserId,
      credential,
      credentialType,
    });
    setCredential("");
    setDifferenceReason("");
    setCountedOverridePence(null);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <DenominationCounter
        currency={shop.currency}
        currencySymbol={sym}
        denominations={denominations}
        onChangeDenominations={setDenominations}
        totalPence={countedPence}
        onChangeTotalPence={setCountedOverridePence}
      />

      {/* Expected vs Counted vs Float kept */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">
            Expected in drawer
          </div>
          <div className="text-xl font-bold text-slate-900 mt-1">
            {formatPence(expectedAtClosePence, sym)}
          </div>
          <div className="text-xs text-slate-500 mt-2">
            Difference (Counted − Expected):{" "}
            <strong
              className={
                differencePence === 0
                  ? "text-emerald-700"
                  : differencePence < 0
                    ? "text-rose-700"
                    : "text-amber-700"
              }
            >
              {formatPence(differencePence, sym, { signed: true })}
            </strong>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <label className="block text-xs font-medium text-slate-500 mb-1">
            Float kept for tomorrow ({sym})
          </label>
          <input
            type="text"
            inputMode="decimal"
            value={floatInput}
            onChange={(e) => setFloatInput(e.target.value)}
            className="w-full h-10 px-3 rounded-lg border border-slate-300 text-base font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
          {floatKeptPence > countedPence ? (
            <p className="text-xs text-rose-600 mt-1">
              Float kept cannot exceed counted cash.
            </p>
          ) : (
            <p className="text-[11px] text-slate-500 mt-1.5">
              Tomorrow opens at {formatPence(floatKeptPence, sym)}
            </p>
          )}
        </div>

        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-5">
          <div className="text-xs font-medium text-emerald-800">
            Owner/manager handover created (Held)
          </div>
          <div className="text-xl font-bold text-emerald-950 mt-1">
            {formatPence(handoverAmountPence, sym)}
          </div>
          <div className="text-[11px] text-emerald-700 mt-1">
            Counted ({formatPence(countedPence, sym)}) − Float kept (
            {formatPence(floatKeptPence, sym)})
          </div>
        </div>
      </div>

      {/* Reason box when difference != 0 (required if |diff| > threshold) */}
      {differencePence !== 0 && (
        <div
          className={`rounded-2xl border p-4 space-y-2 ${
            reasonRequired
              ? "border-rose-300 bg-rose-50"
              : "border-amber-200 bg-amber-50"
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
            <span
              className={reasonRequired ? "text-rose-900" : "text-amber-900"}
            >
              {reasonRequired
                ? `Reason required: difference exceeds shop threshold of ${formatPence(thresholdPence, sym)}`
                : `Within shop threshold (${formatPence(thresholdPence, sym)}) — reason optional`}
            </span>
            <span>
              Posts <code className="font-mono">count_difference</code>{" "}
              {formatPence(differencePence, sym, { signed: true })}
            </span>
          </div>
          <input
            type="text"
            required={reasonRequired}
            value={differenceReason}
            onChange={(e) => setDifferenceReason(e.target.value)}
            placeholder={
              reasonRequired
                ? "Enter reason for drawer difference (required)"
                : "Optional note explaining drawer difference"
            }
            className="w-full h-10 px-3 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>
      )}

      {/* Staff PIN/password sign-off */}
      <CredentialInputs
        label="Staff sign-off to close day"
        teamMembers={teamMembers}
        selectedUserId={staffUserId}
        onSelectUserId={setStaffOverrideId}
        credentialType={credentialType}
        onChangeCredentialType={setCredentialType}
        credential={credential}
        onChangeCredential={setCredential}
      />

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={
            isSubmitting ||
            !staffUserId ||
            !credential ||
            floatKeptPence > countedPence ||
            (reasonRequired && !differenceReason.trim())
          }
          className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 disabled:opacity-50 shadow-sm"
        >
          <Lock className="w-4 h-4" />
          {isSubmitting ? "Closing day..." : "Close day & record handover"}
        </button>
      </div>
    </form>
  );
}
