"use client";

import React from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Landmark,
  RotateCcw,
  ShieldAlert,
  Undo2,
  XCircle,
} from "lucide-react";
import {
  formatHandoverStatusLabel,
  formatPence,
  formatVerifyMethodLabel,
  type CashAuditLogDto,
  type CashSummaryResponse,
  type OwnerHandoverDto,
} from "../types/cashManagement.types";

interface OwnerManagerCashTabProps {
  summary: CashSummaryResponse;
  auditLogs: CashAuditLogDto[];
  highlightedHandoverId?: string | null;
  onOpenNewHandover: () => void;
  onOpenHandOverHeld: (handover: OwnerHandoverDto) => void;
  onOpenVerify: (handover: OwnerHandoverDto) => void;
  onOpenBank: (handover: OwnerHandoverDto) => void;
  onCancelHeld: (payload: {
    handoverId: string;
    reason?: string;
  }) => Promise<unknown>;
  onUndo: (handoverId: string) => Promise<unknown>;
  onResolveQuery: (payload: {
    handoverId: string;
    reason: string;
  }) => Promise<unknown>;
  isMutating: boolean;
}

/**
 * Handover workflow lifecycle tab:
 * Held -> Handed over (orange "Not verified yet") -> Verified (green) -> Banked,
 * plus Cancelled / Queried / 10-minute Undo and Audit Log.
 * Strictly hides Verify, Mark banked, Cancel, Resolve query from Staff accounts.
 */
export function OwnerManagerCashTab({
  summary,
  auditLogs,
  highlightedHandoverId,
  onOpenNewHandover,
  onOpenHandOverHeld,
  onOpenVerify,
  onOpenBank,
  onCancelHeld,
  onUndo,
  onResolveQuery,
  isMutating,
}: OwnerManagerCashTabProps) {
  const { shop, balances, handovers, permissions } = summary;
  const sym = shop.currencySymbol || "£";
  const [resolvingId, setResolvingId] = React.useState<string | null>(null);
  const [resolveNote, setResolveNote] = React.useState("");

  return (
    <div className="space-y-6">
      {/* Status tiles */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">Held in shop</div>
          <div className="text-2xl font-bold text-slate-900 mt-1">
            {formatPence(balances.heldForOwnerPence, sym)}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            Awaiting physical collection
          </div>
        </div>

        <div className="rounded-2xl border border-orange-200 bg-orange-50/50 p-5">
          <div className="text-xs font-semibold text-orange-800">
            Not verified yet
          </div>
          <div className="text-2xl font-bold text-orange-950 mt-1">
            {formatPence(balances.notVerifiedPence, sym)}
          </div>
          <div className="text-[11px] text-orange-700 mt-1">
            Still counted in &ldquo;Cash in shop now&rdquo;
          </div>
        </div>

        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-5">
          <div className="text-xs font-semibold text-emerald-800">
            Verified · With owner/manager
          </div>
          <div className="text-2xl font-bold text-emerald-950 mt-1">
            {formatPence(balances.withOwnerNotBankedPence, sym)}
          </div>
          <div className="text-[11px] text-emerald-700 mt-1">
            Signed as received, not banked yet
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">
            Banked to account
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-1">
            {formatPence(balances.bankedTotalPence, sym)}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            Deposit records only
          </div>
        </div>
      </div>

      {/* Staff read-only permission explanation */}
      {!permissions.isOwnerOrManager && (
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 flex items-center gap-3 text-xs text-slate-700">
          <ShieldAlert className="w-4 h-4 text-slate-500 shrink-0" />
          <span>
            Signed in as <strong>{permissions.actorName}</strong> (
            {permissions.jobRole}). You can record &ldquo;Hand cash to
            owner/manager&rdquo;. Only the named owner or manager can verify
            receipt, mark banked, cancel held handovers, or view All shops.
          </span>
        </div>
      )}

      {/* Handover records */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900">
            Handover records ({handovers.length})
          </h3>
          <button
            type="button"
            onClick={onOpenNewHandover}
            className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-800 hover:bg-slate-50"
          >
            + Hand cash to owner/manager
          </button>
        </div>

        {handovers.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
            No handovers recorded for this shop yet.
          </div>
        ) : (
          <div className="space-y-3">
            {handovers.map((h) => {
              const isHighlighted = highlightedHandoverId === h.id;
              const isOrange = h.status === "handed_over" || h.queried;
              const isGreen = h.status === "verified" || h.status === "banked";

              const canVerifyThis =
                permissions.canVerifyHandover &&
                h.status === "handed_over" &&
                (!h.handedTo || h.handedTo === permissions.actorId);

              return (
                <div
                  key={h.id}
                  className={`rounded-2xl border bg-white overflow-hidden transition ${
                    isHighlighted
                      ? "ring-2 ring-emerald-500 border-emerald-400"
                      : isOrange
                        ? "border-orange-300"
                        : "border-slate-200"
                  }`}
                >
                  <div className="p-5 flex flex-wrap items-start justify-between gap-4">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-800">
                          {h.handoverCode}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                            h.status === "handed_over"
                              ? "bg-orange-100 text-orange-800"
                              : h.status === "verified"
                                ? "bg-emerald-100 text-emerald-800"
                                : h.status === "banked"
                                  ? "bg-teal-100 text-teal-800"
                                  : h.status === "held"
                                    ? "bg-slate-100 text-slate-700"
                                    : "bg-slate-100 text-slate-500 line-through"
                          }`}
                        >
                          {formatHandoverStatusLabel(h.status)}
                        </span>
                        {h.queried && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 text-xs font-semibold">
                            <AlertTriangle className="w-3 h-3" />
                            Query open
                          </span>
                        )}
                        <span className="text-xs text-slate-400">
                          {h.source === "close" ? "End of day close" : "Midday"}{" "}
                          ·{" "}
                          {new Date(h.createdAt).toLocaleString([], {
                            day: "2-digit",
                            month: "short",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      </div>

                      <div className="text-sm text-slate-800">
                        {h.status === "held" ? (
                          <span>
                            Held by <strong>{h.heldByStaffName}</strong>
                          </span>
                        ) : (
                          <span>
                            <strong>
                              {h.handedOverByName || h.heldByStaffName}
                            </strong>{" "}
                            handed to{" "}
                            <strong>
                              {h.handedToName || "Owner / Manager"}
                            </strong>
                          </span>
                        )}
                      </div>

                      {h.note && (
                        <p className="text-xs text-slate-500">Note: {h.note}</p>
                      )}

                      {h.queried && h.queryReason && (
                        <div className="mt-2 rounded-lg bg-orange-50 border border-orange-200 px-3 py-2 text-xs text-orange-900">
                          <strong>Query from {h.queriedByName}:</strong>{" "}
                          {h.queryReason}
                        </div>
                      )}

                      {h.status === "banked" && (
                        <div className="text-xs text-slate-600 mt-1 flex flex-wrap items-center gap-3">
                          <span>
                            Banked{" "}
                            <strong>
                              {formatPence(
                                h.bankedAmountPence ?? h.amountPence,
                                sym,
                              )}
                            </strong>{" "}
                            on{" "}
                            {h.bankedAt
                              ? new Date(h.bankedAt).toLocaleDateString()
                              : "—"}
                          </span>
                          {h.bankReference && (
                            <span className="font-mono text-slate-500">
                              Ref: {h.bankReference}
                            </span>
                          )}
                          {h.bankDifferencePence != null &&
                            h.bankDifferencePence !== 0 && (
                              <span className="text-amber-700 font-medium">
                                Diff:{" "}
                                {formatPence(h.bankDifferencePence, sym, {
                                  signed: true,
                                })}{" "}
                                ({h.bankDifferenceNote})
                              </span>
                            )}
                        </div>
                      )}
                    </div>

                    <div className="flex flex-col items-end gap-2">
                      <div className="text-xl font-bold text-slate-900">
                        {formatPence(h.amountPence, sym)}
                      </div>

                      <div className="flex flex-wrap items-center justify-end gap-2">
                        {h.status === "held" && (
                          <button
                            type="button"
                            onClick={() => onOpenHandOverHeld(h)}
                            className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
                          >
                            Hand over
                          </button>
                        )}

                        {canVerifyThis && (
                          <button
                            type="button"
                            onClick={() => onOpenVerify(h)}
                            className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
                          >
                            Verify / Query
                          </button>
                        )}

                        {h.queried && permissions.canVerifyHandover && (
                          <button
                            type="button"
                            onClick={() => {
                              setResolvingId(h.id);
                              setResolveNote("");
                            }}
                            className="px-3 py-1.5 rounded-lg bg-orange-600 text-white text-xs font-semibold hover:bg-orange-700"
                          >
                            Settle query
                          </button>
                        )}

                        {h.status === "verified" &&
                          permissions.canMarkBanked && (
                            <button
                              type="button"
                              onClick={() => onOpenBank(h)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-emerald-600 text-emerald-700 text-xs font-semibold hover:bg-emerald-50"
                            >
                              <Landmark className="w-3.5 h-3.5" />
                              Mark banked
                            </button>
                          )}

                        {h.status === "held" &&
                          permissions.canCancelHandover && (
                            <button
                              type="button"
                              disabled={isMutating}
                              onClick={() =>
                                onCancelHeld({
                                  handoverId: h.id,
                                  reason: "Returned held cash to drawer",
                                })
                              }
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 text-slate-600 text-xs font-medium hover:text-rose-700 hover:border-rose-200"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                              Cancel to drawer
                            </button>
                          )}

                        {h.canUndo && (
                          <button
                            type="button"
                            disabled={isMutating}
                            onClick={() => onUndo(h.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50"
                            title={
                              h.undoExpiresAt
                                ? `Undo available until ${new Date(h.undoExpiresAt).toLocaleTimeString()}`
                                : "Undo within 10 minutes"
                            }
                          >
                            <Undo2 className="w-3.5 h-3.5" />
                            Undo (10m)
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  {resolvingId === h.id && (
                    <div className="px-5 py-3 bg-orange-50 border-t border-orange-200 flex flex-wrap items-center gap-2">
                      <span className="text-xs font-semibold text-orange-900">
                        Settle query (posts reversing line):
                      </span>
                      <input
                        type="text"
                        value={resolveNote}
                        onChange={(e) => setResolveNote(e.target.value)}
                        placeholder="Resolution note (e.g. Recounted £20 short & adjusted)"
                        className="flex-1 min-w-[200px] h-8 px-2.5 rounded-lg border border-orange-300 bg-white text-xs text-slate-900"
                      />
                      <button
                        type="button"
                        disabled={isMutating || !resolveNote.trim()}
                        onClick={async () => {
                          await onResolveQuery({
                            handoverId: h.id,
                            reason: resolveNote.trim(),
                          });
                          setResolvingId(null);
                        }}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 disabled:opacity-50"
                      >
                        Post settlement
                      </button>
                      <button
                        type="button"
                        onClick={() => setResolvingId(null)}
                        className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs text-slate-700"
                      >
                        Cancel
                      </button>
                    </div>
                  )}

                  {/* Bottom status strip (spec: orange while unverified, green once verified) */}
                  <div
                    className={`px-5 py-2 text-xs font-medium flex flex-wrap items-center justify-between gap-2 ${
                      h.status === "handed_over"
                        ? "bg-orange-500 text-white"
                        : h.queried
                          ? "bg-orange-500 text-white"
                          : isGreen
                            ? "bg-emerald-600 text-white"
                            : h.status === "held"
                              ? "bg-slate-100 text-slate-600"
                              : "bg-slate-100 text-slate-500"
                    }`}
                  >
                    <div className="flex items-center gap-1.5">
                      {h.status === "handed_over" || h.queried ? (
                        <>
                          <Clock className="w-3.5 h-3.5" />
                          <span>
                            Not verified yet
                            {h.handedToName
                              ? ` — waiting for ${h.handedToName} to confirm`
                              : ""}
                          </span>
                        </>
                      ) : isGreen ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>
                            Verified by {h.verifiedByName || "Owner"} ·{" "}
                            {formatVerifyMethodLabel(
                              h.verifyMethod,
                              h.verifyCredential,
                            )}
                          </span>
                        </>
                      ) : h.status === "held" ? (
                        <span>Held safely in shop until collected</span>
                      ) : (
                        <span>Cancelled ({h.cancelReason || "returned"})</span>
                      )}
                    </div>

                    {h.verifiedAt && (
                      <span>
                        {new Date(h.verifiedAt).toLocaleString([], {
                          day: "2-digit",
                          month: "short",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Audit log */}
      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2">
          <RotateCcw className="w-4 h-4 text-slate-500" />
          <h3 className="text-sm font-bold text-slate-900">
            Cash &amp; handover audit log
          </h3>
        </div>
        {auditLogs.length === 0 ? (
          <div className="p-6 text-xs text-slate-500">
            No audit events recorded yet.
          </div>
        ) : (
          <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
            {auditLogs.map((log) => (
              <div
                key={log._id}
                className="px-5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                    {log.action}
                  </span>
                  <span className="text-slate-800 font-medium">
                    {log.actorName}
                  </span>
                  {log.targetUserName && (
                    <span className="text-slate-500">
                      → {log.targetUserName}
                    </span>
                  )}
                  {log.amountPence != null && (
                    <span className="font-semibold text-slate-900">
                      {formatPence(log.amountPence, sym)}
                    </span>
                  )}
                </div>
                <span className="text-slate-400">
                  {new Date(log.createdAt).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
