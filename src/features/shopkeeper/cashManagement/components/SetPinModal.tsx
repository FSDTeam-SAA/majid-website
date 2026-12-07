"use client";

import React from "react";
import { KeyRound, X } from "lucide-react";
import type { CashTeamMemberDto } from "../types/cashManagement.types";

interface SetPinModalProps {
  open: boolean;
  onClose: () => void;
  teamMembers: CashTeamMemberDto[];
  actorId: string;
  isOwnerOrManager: boolean;
  isSubmitting: boolean;
  onSubmit: (payload: {
    targetUserId?: string;
    pin: string;
    currentPassword?: string;
  }) => Promise<unknown>;
}

function SetPinModalInner({
  onClose,
  teamMembers,
  actorId,
  isOwnerOrManager,
  isSubmitting,
  onSubmit,
}: Omit<SetPinModalProps, "open">) {
  const [targetUserId, setTargetUserId] = React.useState(
    actorId || teamMembers[0]?.id || "",
  );
  const [pin, setPin] = React.useState("");
  const [currentPassword, setCurrentPassword] = React.useState("");

  const isSelf = !targetUserId || targetUserId === actorId;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{4}$/.test(pin)) return;
    await onSubmit({
      targetUserId: targetUserId || undefined,
      pin,
      currentPassword: isSelf && currentPassword ? currentPassword : undefined,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div className="w-full max-w-md rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <KeyRound className="w-5 h-5 text-emerald-600" />
            <div>
              <h3 className="text-lg font-bold text-slate-900">
                4-digit Cash PIN
              </h3>
              <p className="text-xs text-slate-500">
                Used to sign day closes, handovers and verification.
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
          {isOwnerOrManager && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Team member
              </label>
              <select
                value={targetUserId}
                onChange={(e) => setTargetUserId(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                {teamMembers.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} ({m.jobRole || m.role})
                    {m.hasPin ? " — PIN set" : " — No PIN"}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              New 4-digit PIN
            </label>
            <input
              type="password"
              inputMode="numeric"
              maxLength={4}
              required
              autoComplete="new-password"
              value={pin}
              onChange={(e) =>
                setPin(e.target.value.replace(/\D/g, "").slice(0, 4))
              }
              placeholder="e.g. 1234"
              className="w-full h-11 px-3 rounded-lg border border-slate-300 text-lg tracking-widest font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          {isSelf && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                imoscan login password (required if no active session
                passwordless update)
              </label>
              <input
                type="password"
                autoComplete="current-password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Enter your imoscan login password"
                className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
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
              disabled={isSubmitting || !/^\d{4}$/.test(pin)}
              className="px-5 py-2 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 disabled:opacity-50"
            >
              {isSubmitting ? "Saving..." : "Save 4-digit PIN"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/** Allows setting or updating the 4-digit PIN used for closing days and verifying handovers. */
export function SetPinModal(props: SetPinModalProps) {
  if (!props.open) return null;
  return <SetPinModalInner key={props.actorId || "pin"} {...props} />;
}
