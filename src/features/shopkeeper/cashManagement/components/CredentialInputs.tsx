"use client";

import React from "react";
import { Lock, KeyRound, Eye, EyeOff } from "lucide-react";
import type {
  CashTeamMemberDto,
  CredentialType,
} from "../types/cashManagement.types";

interface CredentialInputsProps {
  label: string;
  teamMembers: CashTeamMemberDto[];
  selectedUserId: string;
  onSelectUserId?: (userId: string) => void;
  lockUserSelect?: boolean;
  credentialType: CredentialType;
  onChangeCredentialType: (type: CredentialType) => void;
  credential: string;
  onChangeCredential: (value: string) => void;
  onlyOwnersOrManagers?: boolean;
}

/**
 * Shared credential block for selecting a shop actor (or showing fixed actor)
 * and confirming with either their 4-digit PIN or their imoscan login password.
 * Never logs or persists raw secrets.
 */
export function CredentialInputs({
  label,
  teamMembers,
  selectedUserId,
  onSelectUserId,
  lockUserSelect = false,
  credentialType,
  onChangeCredentialType,
  credential,
  onChangeCredential,
  onlyOwnersOrManagers = false,
}: CredentialInputsProps) {
  const [showSecret, setShowSecret] = React.useState(false);
  const [renderTimestamp] = React.useState(() => Date.now());

  const visibleMembers = onlyOwnersOrManagers
    ? teamMembers.filter((m) => m.isOwnerOrManager)
    : teamMembers;

  const selectedMember = visibleMembers.find((m) => m.id === selectedUserId);
  const lockedUntil = selectedMember?.lockedUntil
    ? new Date(selectedMember.lockedUntil)
    : null;
  const isLocked = Boolean(
    lockedUntil && lockedUntil.getTime() > renderTimestamp,
  );

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-wide text-slate-600">
          {label}
        </span>
        <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 text-xs">
          <button
            type="button"
            onClick={() => {
              onChangeCredentialType("pin");
              onChangeCredential("");
            }}
            className={`px-2.5 py-1 rounded-md font-medium transition ${
              credentialType === "pin"
                ? "bg-emerald-600 text-white"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            4-digit PIN
          </button>
          <button
            type="button"
            onClick={() => {
              onChangeCredentialType("password");
              onChangeCredential("");
            }}
            className={`px-2.5 py-1 rounded-md font-medium transition ${
              credentialType === "password"
                ? "bg-emerald-600 text-white"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Login password
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">
            {onlyOwnersOrManagers ? "Owner / manager" : "Team member"}
          </label>
          {lockUserSelect ? (
            <div className="h-10 px-3 rounded-lg border border-slate-200 bg-white flex items-center text-sm font-medium text-slate-800">
              {selectedMember?.name || "Selected team member"}
              {selectedMember?.jobRole ? (
                <span className="ml-2 text-xs text-slate-400">
                  ({selectedMember.jobRole})
                </span>
              ) : null}
            </div>
          ) : (
            <select
              value={selectedUserId}
              onChange={(e) => onSelectUserId?.(e.target.value)}
              className="w-full h-10 px-3 rounded-lg border border-slate-200 bg-white text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              <option value="">Choose person...</option>
              {visibleMembers.map((member) => (
                <option key={member.id} value={member.id}>
                  {member.name} ({member.jobRole || member.role})
                  {credentialType === "pin" && !member.hasPin
                    ? " — no PIN set"
                    : ""}
                </option>
              ))}
            </select>
          )}
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">
            {credentialType === "pin"
              ? "4-digit PIN"
              : "imoscan login password"}
          </label>
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
              {credentialType === "pin" ? (
                <KeyRound className="w-4 h-4" />
              ) : (
                <Lock className="w-4 h-4" />
              )}
            </span>
            <input
              type={showSecret ? "text" : "password"}
              inputMode={credentialType === "pin" ? "numeric" : "text"}
              maxLength={credentialType === "pin" ? 4 : 128}
              value={credential}
              autoComplete="new-password"
              onChange={(e) => {
                const val =
                  credentialType === "pin"
                    ? e.target.value.replace(/\D/g, "").slice(0, 4)
                    : e.target.value;
                onChangeCredential(val);
              }}
              placeholder={
                credentialType === "pin"
                  ? "Enter 4 digits"
                  : "Enter imoscan password"
              }
              className="w-full h-10 pl-9 pr-10 rounded-lg border border-slate-200 bg-white text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
            <button
              type="button"
              onClick={() => setShowSecret((v) => !v)}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              aria-label={showSecret ? "Hide credential" : "Show credential"}
            >
              {showSecret ? (
                <EyeOff className="w-4 h-4" />
              ) : (
                <Eye className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>
      </div>

      {isLocked && lockedUntil ? (
        <p className="text-xs font-medium text-rose-600">
          Temporarily locked after 5 incorrect attempts until{" "}
          {lockedUntil.toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          })}
          .
        </p>
      ) : credentialType === "pin" &&
        selectedMember &&
        !selectedMember.hasPin ? (
        <p className="text-xs text-amber-700">
          {selectedMember.name} does not have a 4-digit PIN set yet — switch to
          Login password or set a Cash PIN first.
        </p>
      ) : null}
    </div>
  );
}
