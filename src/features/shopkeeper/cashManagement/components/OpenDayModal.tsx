"use client";

import React from "react";
import { X } from "lucide-react";
import {
  formatPence,
  type CashDayDto,
  type CashTeamMemberDto,
  type CredentialType,
} from "../types/cashManagement.types";
import { DenominationCounter } from "./DenominationCounter";
import { CredentialInputs } from "./CredentialInputs";

interface OpenDayModalProps {
  open: boolean;
  onClose: () => void;
  currency: string;
  currencySymbol: string;
  defaultFloatPence: number;
  lastClosedDay: CashDayDto | null;
  teamMembers: CashTeamMemberDto[];
  defaultActorId: string;
  isSubmitting: boolean;
  onSubmit: (payload: {
    openingCountedPence: number;
    denominations?: Record<string, number>;
    differenceReason?: string;
    staffUserId?: string;
    credential?: string;
    credentialType?: CredentialType;
  }) => Promise<unknown>;
}

function OpenDayModalInner({
  onClose,
  currency,
  currencySymbol,
  defaultFloatPence,
  lastClosedDay,
  teamMembers,
  defaultActorId,
  isSubmitting,
  onSubmit,
}: Omit<OpenDayModalProps, "open">) {
  const prevFloatPence = lastClosedDay?.floatKeptPence ?? null;
  const hasPrevFloat = prevFloatPence !== null && prevFloatPence !== undefined;

  const [denominations, setDenominations] = React.useState<
    Record<string, number>
  >({});
  const [totalPence, setTotalPence] = React.useState<number>(
    hasPrevFloat ? prevFloatPence! : defaultFloatPence,
  );
  const [differenceReason, setDifferenceReason] = React.useState("");
  const [staffUserId, setStaffUserId] = React.useState(
    defaultActorId || teamMembers[0]?.id || "",
  );
  const [credentialType, setCredentialType] =
    React.useState<CredentialType>("pin");
  const [credential, setCredential] = React.useState("");

  const diffPence = hasPrevFloat ? totalPence - prevFloatPence! : 0;
  const reasonRequired = hasPrevFloat && diffPence !== 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (reasonRequired && !differenceReason.trim()) return;
    await onSubmit({
      openingCountedPence: totalPence,
      denominations:
        Object.keys(denominations).length > 0 ? denominations : undefined,
      differenceReason: differenceReason.trim() || undefined,
      staffUserId: credential ? staffUserId : undefined,
      credential: credential || undefined,
      credentialType: credential ? credentialType : undefined,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 overflow-y-auto">
      <div className="w-full max-w-2xl rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden my-8">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <div>
            <h3 className="text-lg font-bold text-slate-900">Open cash day</h3>
            <p className="text-xs text-slate-500">
              Count the cash drawer before taking sales. Nothing carries over
              silently.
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

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {hasPrevFloat && (
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 flex flex-wrap items-center justify-between gap-2 text-sm">
              <span className="text-slate-600">
                Last night&apos;s float kept:
              </span>
              <span className="font-bold text-slate-900">
                {formatPence(prevFloatPence, currencySymbol)}
              </span>
            </div>
          )}

          <DenominationCounter
            currency={currency}
            currencySymbol={currencySymbol}
            denominations={denominations}
            onChangeDenominations={setDenominations}
            totalPence={totalPence}
            onChangeTotalPence={setTotalPence}
          />

          {reasonRequired && (
            <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 space-y-2">
              <div className="text-xs font-semibold text-amber-900">
                Opening count differs from last night&apos;s float kept by{" "}
                {formatPence(diffPence, currencySymbol, { signed: true })} — a{" "}
                <code className="font-mono">count_difference</code> line will be
                recorded.
              </div>
              <input
                type="text"
                required
                value={differenceReason}
                onChange={(e) => setDifferenceReason(e.target.value)}
                placeholder="Reason for opening difference (required)"
                className="w-full h-10 px-3 rounded-lg border border-amber-300 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>
          )}

          <CredentialInputs
            label="Signed by (optional if signed in, or enter PIN/password)"
            teamMembers={teamMembers}
            selectedUserId={staffUserId}
            onSelectUserId={setStaffUserId}
            credentialType={credentialType}
            onChangeCredentialType={setCredentialType}
            credential={credential}
            onChangeCredential={setCredential}
          />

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
                isSubmitting || (reasonRequired && !differenceReason.trim())
              }
              className="px-5 py-2 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 disabled:opacity-50"
            >
              {isSubmitting ? "Opening..." : "Open day with counted float"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/**
 * Opens the shop's cash day with a counted opening float.
 * Automatically checks last night's float_kept and requires a reason if different.
 */
export function OpenDayModal(props: OpenDayModalProps) {
  if (!props.open) return null;
  return <OpenDayModalInner {...props} />;
}
