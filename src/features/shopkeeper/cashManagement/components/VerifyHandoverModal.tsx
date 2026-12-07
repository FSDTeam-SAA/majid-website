"use client";

import React from "react";
import { AlertTriangle, CheckCircle2, X } from "lucide-react";
import {
  formatPence,
  type CashTeamMemberDto,
  type CredentialType,
  type OwnerHandoverDto,
} from "../types/cashManagement.types";
import { CredentialInputs } from "./CredentialInputs";

interface VerifyHandoverModalProps {
  open: boolean;
  onClose: () => void;
  handover: OwnerHandoverDto | null;
  currencySymbol: string;
  teamMembers: CashTeamMemberDto[];
  actorId: string;
  isOwnerOrManager: boolean;
  isSubmitting: boolean;
  onVerify: (payload: {
    handoverId: string;
    credential: string;
    credentialType: CredentialType;
    channel: "web" | "app";
  }) => Promise<unknown>;
  onQuery: (payload: {
    handoverId: string;
    reason: string;
  }) => Promise<unknown>;
}

function VerifyHandoverModalInner({
  onClose,
  handover,
  currencySymbol,
  teamMembers,
  actorId,
  isOwnerOrManager,
  isSubmitting,
  onVerify,
  onQuery,
}: Omit<VerifyHandoverModalProps, "open"> & { handover: OwnerHandoverDto }) {
  const [iReceivedExact, setIReceivedExact] = React.useState(true);
  const [credentialType, setCredentialType] =
    React.useState<CredentialType>("pin");
  const [credential, setCredential] = React.useState("");
  const [queryReason, setQueryReason] = React.useState("");

  const isNamedRecipient =
    Boolean(handover.handedTo) && handover.handedTo === actorId;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isOwnerOrManager) return;

    if (iReceivedExact) {
      if (!credential) return;
      await onVerify({
        handoverId: handover.id,
        credential,
        credentialType,
        channel: "web",
      });
    } else {
      if (!queryReason.trim()) return;
      await onQuery({
        handoverId: handover.id,
        reason: queryReason.trim(),
      });
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div className="w-full max-w-lg rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <div>
            <h3 className="text-lg font-bold text-slate-900">
              Verify handover {handover.handoverCode}
            </h3>
            <p className="text-xs text-slate-500">
              {handover.handedOverByName || handover.heldByStaffName} handed to{" "}
              {handover.handedToName || "Owner / Manager"}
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
          <div className="rounded-xl bg-orange-50 border border-orange-200 p-4 flex items-center justify-between">
            <div>
              <div className="text-xs font-medium text-orange-800">
                Amount handed over
              </div>
              <div className="text-2xl font-bold text-slate-900 mt-0.5">
                {formatPence(handover.amountPence, currencySymbol)}
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-orange-100 text-orange-800 text-xs font-semibold">
              Not verified yet
            </span>
          </div>

          {!isOwnerOrManager ? (
            <div className="rounded-xl bg-rose-50 border border-rose-200 p-4 text-sm text-rose-800">
              Staff accounts cannot verify handovers. Only{" "}
              <strong>{handover.handedToName || "the owner/manager"}</strong>{" "}
              can verify with their own PIN or login password.
            </div>
          ) : !isNamedRecipient && handover.handedToName ? (
            <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 text-sm text-amber-900">
              This handover was addressed to{" "}
              <strong>{handover.handedToName}</strong>. Only the named owner or
              manager can verify receipt.
            </div>
          ) : null}

          {isOwnerOrManager && (isNamedRecipient || !handover.handedTo) && (
            <>
              <label className="flex items-start gap-3 p-3.5 rounded-xl border border-slate-200 cursor-pointer hover:bg-slate-50">
                <input
                  type="checkbox"
                  checked={iReceivedExact}
                  onChange={(e) => setIReceivedExact(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                />
                <div className="text-sm">
                  <div className="font-semibold text-slate-900 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />I
                    received {formatPence(handover.amountPence, currencySymbol)}
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Untick if the amount is wrong to send this handover back to{" "}
                    {handover.handedOverByName || handover.heldByStaffName} as a
                    query.
                  </p>
                </div>
              </label>

              {iReceivedExact ? (
                <CredentialInputs
                  label={`Confirm with ${handover.handedToName || "your"} PIN or password`}
                  teamMembers={teamMembers}
                  selectedUserId={handover.handedTo || actorId}
                  lockUserSelect
                  onlyOwnersOrManagers
                  credentialType={credentialType}
                  onChangeCredentialType={setCredentialType}
                  credential={credential}
                  onChangeCredential={setCredential}
                />
              ) : (
                <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 space-y-2">
                  <div className="flex items-center gap-2 text-xs font-semibold text-amber-900">
                    <AlertTriangle className="w-4 h-4" />
                    Send back to staff as a query (stays orange until settled)
                  </div>
                  <textarea
                    rows={3}
                    required
                    value={queryReason}
                    onChange={(e) => setQueryReason(e.target.value)}
                    placeholder="e.g. Bag only contained £280.00 — £20.00 short"
                    className="w-full p-2.5 rounded-lg border border-amber-300 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              )}
            </>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Close
            </button>
            {isOwnerOrManager && (isNamedRecipient || !handover.handedTo) && (
              <button
                type="submit"
                disabled={
                  isSubmitting ||
                  (iReceivedExact ? !credential : !queryReason.trim())
                }
                className={`px-5 py-2 rounded-xl text-white text-sm font-semibold disabled:opacity-50 ${
                  iReceivedExact
                    ? "bg-emerald-600 hover:bg-emerald-700"
                    : "bg-orange-600 hover:bg-orange-700"
                }`}
              >
                {isSubmitting
                  ? "Saving..."
                  : iReceivedExact
                    ? "Confirm receipt (Verify)"
                    : "Untick & raise query"}
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}

/**
 * Allows the named owner/manager to confirm receipt ("I received £X" checked
 * -> PIN/password -> Verified) OR untick "I received" to raise a Query sent
 * back to the staff member (handover remains orange until settled).
 */
export function VerifyHandoverModal(props: VerifyHandoverModalProps) {
  if (!props.open || !props.handover) return null;
  return (
    <VerifyHandoverModalInner
      key={props.handover.id}
      {...props}
      handover={props.handover}
    />
  );
}
