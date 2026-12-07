"use client";

import React from "react";
import { ShieldCheck, Clock, Archive, X } from "lucide-react";
import {
  formatPence,
  parseAmountToPence,
  type CashTeamMemberDto,
  type CredentialType,
  type OwnerHandoverDto,
} from "../types/cashManagement.types";
import { CredentialInputs } from "./CredentialInputs";

interface HandoverModalProps {
  open: boolean;
  onClose: () => void;
  existingHandover?: OwnerHandoverDto | null;
  currencySymbol: string;
  expectedInDrawerPence: number;
  isDayOpen: boolean;
  teamMembers: CashTeamMemberDto[];
  defaultActorId: string;
  isSubmitting: boolean;
  onCreateHandover: (payload: {
    amountPence: number;
    staffUserId: string;
    staffCredential: string;
    staffCredentialType: CredentialType;
    mode: "hold" | "verify_later" | "verify_now";
    handedToUserId?: string;
    ownerCredential?: string;
    ownerCredentialType?: CredentialType;
    note?: string;
  }) => Promise<unknown>;
  onHandOverHeld: (payload: {
    handoverId: string;
    staffUserId: string;
    staffCredential: string;
    staffCredentialType: CredentialType;
    handedToUserId: string;
    verifyMode: "verify_later" | "verify_now";
    ownerCredential?: string;
    ownerCredentialType?: CredentialType;
  }) => Promise<unknown>;
}

function HandoverModalInner({
  onClose,
  existingHandover,
  currencySymbol,
  expectedInDrawerPence,
  isDayOpen,
  teamMembers,
  defaultActorId,
  isSubmitting,
  onCreateHandover,
  onHandOverHeld,
}: Omit<HandoverModalProps, "open">) {
  const ownersAndManagers = React.useMemo(
    () => teamMembers.filter((m) => m.isOwnerOrManager),
    [teamMembers],
  );

  const [amountInput, setAmountInput] = React.useState(
    existingHandover ? (existingHandover.amountPence / 100).toFixed(2) : "",
  );
  const [note, setNote] = React.useState("");
  const [mode, setMode] = React.useState<
    "hold" | "verify_later" | "verify_now"
  >("verify_later");

  const [staffUserId, setStaffUserId] = React.useState(
    defaultActorId || teamMembers[0]?.id || "",
  );
  const [staffCredType, setStaffCredType] =
    React.useState<CredentialType>("pin");
  const [staffCredential, setStaffCredential] = React.useState("");

  const [ownerUserId, setOwnerUserId] = React.useState(
    ownersAndManagers[0]?.id || "",
  );
  const [ownerCredType, setOwnerCredType] =
    React.useState<CredentialType>("pin");
  const [ownerCredential, setOwnerCredential] = React.useState("");

  const isExisting = Boolean(existingHandover);
  const amountPence = existingHandover
    ? existingHandover.amountPence
    : parseAmountToPence(amountInput);

  const needsOwnerPart = mode === "verify_later" || mode === "verify_now";
  const needsOwnerSecret = mode === "verify_now";

  const canSubmit =
    Boolean(staffUserId) &&
    Boolean(staffCredential) &&
    (isExisting || (isDayOpen && amountPence > 0)) &&
    (!needsOwnerPart || Boolean(ownerUserId)) &&
    (!needsOwnerSecret || Boolean(ownerCredential));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;

    if (existingHandover) {
      await onHandOverHeld({
        handoverId: existingHandover.id,
        staffUserId,
        staffCredential,
        staffCredentialType: staffCredType,
        handedToUserId: ownerUserId,
        verifyMode: mode === "verify_now" ? "verify_now" : "verify_later",
        ownerCredential: mode === "verify_now" ? ownerCredential : undefined,
        ownerCredentialType: mode === "verify_now" ? ownerCredType : undefined,
      });
    } else {
      await onCreateHandover({
        amountPence,
        staffUserId,
        staffCredential,
        staffCredentialType: staffCredType,
        mode,
        handedToUserId: needsOwnerPart ? ownerUserId : undefined,
        ownerCredential: mode === "verify_now" ? ownerCredential : undefined,
        ownerCredentialType: mode === "verify_now" ? ownerCredType : undefined,
        note: note.trim() || undefined,
      });
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 overflow-y-auto">
      <div className="w-full max-w-2xl rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden my-8">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <div>
            <h3 className="text-lg font-bold text-slate-900">
              {existingHandover
                ? `Hand over ${existingHandover.handoverCode}`
                : "Hand cash to owner/manager"}
            </h3>
            <p className="text-xs text-slate-500">
              {existingHandover
                ? `Held amount: ${formatPence(existingHandover.amountPence, currencySymbol)} · Held by ${existingHandover.heldByStaffName}`
                : `Moves cash out of the drawer (expected now: ${formatPence(expectedInDrawerPence, currencySymbol)})`}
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

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {!existingHandover && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
                {!isDayOpen && (
                  <p className="mt-1 text-xs text-rose-600">
                    Open the cash day before taking a midday drawer handover.
                  </p>
                )}
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Note (optional)
                </label>
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="e.g. Midday safe lift"
                  className="w-full h-11 px-3 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>
          )}

          {/* Mode selector */}
          <div className="space-y-2">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-600">
              Handover timing
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {!existingHandover && (
                <button
                  type="button"
                  onClick={() => setMode("hold")}
                  className={`p-3 rounded-xl border text-left transition ${
                    mode === "hold"
                      ? "border-slate-900 bg-slate-50 ring-1 ring-slate-900"
                      : "border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                    <Archive className="w-4 h-4 text-slate-600" />
                    Hold in shop
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Keep sealed in shop for collection later.
                  </p>
                </button>
              )}

              <button
                type="button"
                onClick={() => setMode("verify_later")}
                className={`p-3 rounded-xl border text-left transition ${
                  mode === "verify_later"
                    ? "border-orange-500 bg-orange-50 ring-1 ring-orange-500"
                    : "border-slate-200 hover:bg-slate-50"
                }`}
              >
                <div className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                  <Clock className="w-4 h-4 text-orange-600" />
                  Verify later
                </div>
                <p className="text-[11px] text-slate-500 mt-1">
                  Marks &ldquo;Not verified yet&rdquo; (orange) &amp; notifies
                  owner/manager.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setMode("verify_now")}
                className={`p-3 rounded-xl border text-left transition ${
                  mode === "verify_now"
                    ? "border-emerald-600 bg-emerald-50 ring-1 ring-emerald-600"
                    : "border-slate-200 hover:bg-slate-50"
                }`}
              >
                <div className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  Verify now (same device)
                </div>
                <p className="text-[11px] text-slate-500 mt-1">
                  Owner/manager enters PIN or password now → Verified (green).
                </p>
              </button>
            </div>
          </div>

          {/* Part 1: Staff sign-off */}
          <CredentialInputs
            label="Part 1 · Staff member handing over cash"
            teamMembers={teamMembers}
            selectedUserId={staffUserId}
            onSelectUserId={setStaffUserId}
            credentialType={staffCredType}
            onChangeCredentialType={setStaffCredType}
            credential={staffCredential}
            onChangeCredential={setStaffCredential}
          />

          {/* Part 2: Owner/Manager recipient */}
          {needsOwnerPart && (
            <div className="space-y-2">
              {mode === "verify_later" ? (
                <div className="rounded-xl border border-orange-200 bg-orange-50/60 p-4">
                  <label className="block text-xs font-semibold uppercase tracking-wide text-orange-900 mb-2">
                    Part 2 · Handing cash to owner / manager
                  </label>
                  <select
                    value={ownerUserId}
                    onChange={(e) => setOwnerUserId(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-orange-200 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500"
                  >
                    <option value="">Choose owner or manager...</option>
                    {ownersAndManagers.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} ({m.jobRole || m.role})
                      </option>
                    ))}
                  </select>
                  <p className="mt-2 text-xs text-orange-800">
                    Sends a notification so they can confirm with their own PIN
                    from the portal or phone app. Cash remains counted in
                    &ldquo;Cash in shop&rdquo; until verified.
                  </p>
                </div>
              ) : (
                <CredentialInputs
                  label="Part 2 · Owner / manager verifying on the spot"
                  teamMembers={teamMembers}
                  selectedUserId={ownerUserId}
                  onSelectUserId={setOwnerUserId}
                  onlyOwnersOrManagers
                  credentialType={ownerCredType}
                  onChangeCredentialType={setOwnerCredType}
                  credential={ownerCredential}
                  onChangeCredential={setOwnerCredential}
                />
              )}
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
              disabled={!canSubmit || isSubmitting}
              className="px-5 py-2 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 disabled:opacity-50"
            >
              {isSubmitting
                ? "Confirming..."
                : mode === "verify_now"
                  ? "Hand over & verify now"
                  : mode === "verify_later"
                    ? "Hand over (verify later)"
                    : "Save as held in shop"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/**
 * Two-part sheet:
 * Part 1 — Staff confirms who is handing cash over (PIN or imoscan password).
 * Part 2 — Choose Owner/Manager recipient and either Verify now (same device)
 *          or Verify later (leaves status orange "Not verified yet").
 */
export function HandoverModal(props: HandoverModalProps) {
  if (!props.open) return null;
  return (
    <HandoverModalInner
      key={props.existingHandover?.id || "new-handover"}
      {...props}
    />
  );
}
