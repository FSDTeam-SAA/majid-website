/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import React from "react";
import Link from "next/link";
import { ChevronRight, Edit3, ShieldAlert, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PurchaseDraftLine, maskIdentifierShort } from "./purchaseFlowConfig";

interface StepReviewInvoiceProps {
  lines: PurchaseDraftLine[];
  totals: {
    itemCount: number;
    subtotal: number;
    taxAmount: number;
    taxName: string;
    totalAmount: number;
  };
  draftReference: string;
  shop: {
    name: string;
    address?: string;
    phone?: string;
    logoUrl?: string;
  };
  termsBullets: string[];
  currencySymbol: string;
  consentInvalidatedNotice?: boolean;
  onEdit: () => void;
  onProceedToCustomer: () => void;
}

export function StepReviewInvoice({
  lines,
  totals,
  draftReference,
  shop,
  termsBullets,
  currencySymbol,
  consentInvalidatedNotice,
  onEdit,
  onProceedToCustomer,
}: StepReviewInvoiceProps) {
  return (
    <div className="space-y-5">
      {consentInvalidatedNotice && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-3.5 flex items-start gap-2.5 text-xs text-amber-900">
          <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <strong>Re-acceptance required:</strong> Items, payout amount, or shop terms changed after customer consent. Customer acceptance will be requested again in step 3.
          </div>
        </div>
      )}

      {/* Active Shop Header & Draft Meta (Screen 04 Section 1) */}
      <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
          <div className="flex items-start gap-3">
            {shop.logoUrl ? (
              <img
                src={shop.logoUrl}
                alt={shop.name}
                className="w-11 h-11 rounded-xl object-contain border border-slate-200 bg-white p-1 shrink-0"
              />
            ) : (
              <div className="h-10 px-3 rounded-xl bg-slate-900 text-white font-black text-xs flex items-center justify-center shrink-0">
                {shop.name
                  .split(" ")
                  .map((w) => w[0])
                  .join("")
                  .slice(0, 3)
                  .toUpperCase() || "SHOP"}
              </div>
            )}
            <div>
              <h3 className="font-black text-sm text-slate-900">{shop.name}</h3>
              {shop.address && <p className="text-xs text-slate-500 mt-0.5">{shop.address}</p>}
              {shop.phone && <p className="text-xs text-slate-500">{shop.phone}</p>}
            </div>
          </div>

          <div className="text-right shrink-0">
            <div className="text-[10px] font-black uppercase tracking-wider text-emerald-700">
              PURCHASE INVOICE
            </div>
            <div className="font-mono font-black text-xs text-slate-900 mt-0.5">
              {draftReference || "PI-[auto no.]"}
            </div>
            <span className="inline-block mt-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-black text-amber-800">
              Draft
            </span>
          </div>
        </div>

        {/* Items Bought Summary (Screen 04 Section 2) */}
        <div className="space-y-3">
          <div className="text-[11px] font-black uppercase tracking-wider text-slate-400">
            ITEMS BOUGHT
          </div>
          {lines.map((line) => {
            const snap = line.productSnapshot;
            const attrs = line.categoryAttributes || {};
            const lineTotal = Number(line.unitCost || 0) * Math.max(1, Number(line.quantity || 1));
            const firstUnit = line.identifiers?.[0];
            const maskedId = firstUnit?.imeiNumber
              ? `IMEI ${maskIdentifierShort(firstUnit.imeiNumber)}`
              : firstUnit?.serialNumber
                ? `SN ${maskIdentifierShort(firstUnit.serialNumber)}`
                : "";

            return (
              <div
                key={line.lineId}
                className="flex items-start justify-between gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 p-3.5"
              >
                <div className="flex items-start gap-3 min-w-0">
                  {snap.imageUrl ? (
                    <img
                      src={snap.imageUrl}
                      alt={snap.deviceName}
                      className="w-10 h-10 rounded-xl object-cover border border-slate-200 shrink-0"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-xl bg-slate-900 text-white font-black text-xs flex items-center justify-center shrink-0">
                      {String(snap.brand || snap.deviceName).slice(0, 3).toUpperCase()}
                    </div>
                  )}

                  <div className="min-w-0">
                    <div className="font-black text-sm text-slate-900">
                      {snap.deviceName}
                      {line.quantity > 1 && (
                        <span className="ml-1.5 text-xs font-bold text-slate-500">
                          × {line.quantity}
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5">
                      {[
                        attrs.color,
                        attrs.condition ? `Grade ${attrs.condition}` : "",
                        attrs.networkLock,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </div>
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {maskedId && (
                        <span className="rounded-md bg-white border border-slate-200 px-2 py-0.5 text-[10px] font-bold text-slate-700 font-mono">
                          {maskedId}
                        </span>
                      )}
                      {attrs.batteryHealth && (
                        <span className="rounded-md bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                          Battery {attrs.batteryHealth}%
                        </span>
                      )}
                      {Array.isArray(attrs.includedAccessories) &&
                        attrs.includedAccessories.map((acc: string) => (
                          <span
                            key={acc}
                            className="rounded-md bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-bold text-emerald-800"
                          >
                            {acc}
                          </span>
                        ))}
                    </div>
                  </div>
                </div>

                <div className="text-right font-mono font-black text-sm text-slate-900 shrink-0">
                  {currencySymbol}
                  {lineTotal.toFixed(2)}
                </div>
              </div>
            );
          })}
        </div>

        {/* Server-Calculated Totals */}
        <div className="border-t border-slate-100 pt-3 space-y-2 text-xs">
          <div className="flex justify-between text-slate-600">
            <span>Items</span>
            <span className="font-bold text-slate-900">{totals.itemCount}</span>
          </div>
          <div className="flex justify-between text-slate-600">
            <span>Subtotal</span>
            <span className="font-mono font-bold text-slate-900">
              {currencySymbol}
              {totals.subtotal.toFixed(2)}
            </span>
          </div>
          <div className="flex justify-between text-slate-600">
            <span>{totals.taxName || "VAT (margin scheme)"}</span>
            <span className="font-mono font-bold text-slate-900">
              {currencySymbol}
              {totals.taxAmount.toFixed(2)}
            </span>
          </div>
          <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-3.5 flex items-center justify-between">
            <span className="text-sm font-black text-emerald-950">Total to pay customer</span>
            <span className="text-xl font-black font-mono text-emerald-800">
              {currencySymbol}
              {totals.totalAmount.toFixed(2)}
            </span>
          </div>
        </div>
      </div>

      {/* Shop's Purchase Terms Block (Screen 04 Section 3) */}
      <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm space-y-2.5">
        <div className="text-[11px] font-black uppercase tracking-wider text-slate-500">
          SELLER CONFIRMS
        </div>
        <ul className="list-disc pl-5 space-y-1 text-xs font-medium text-slate-700">
          {termsBullets.map((bullet, idx) => (
            <li key={idx}>{bullet}</li>
          ))}
        </ul>
        <div className="pt-1">
          <Link
            href="/shopkeeper/settings"
            className="text-xs font-bold text-emerald-700 hover:underline"
          >
            Edit terms in invoice settings
          </Link>
        </div>
      </div>

      {/* Lock Notice */}
      <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5 flex items-center gap-2.5 text-xs text-slate-600 font-semibold">
        <Lock className="w-4 h-4 text-slate-500 shrink-0" />
        Next: customer consents by code, then ID is captured. Payment unlocks after both.
      </div>

      {/* Edit + Add customer CTAs (Screen 04 Section 4) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Button
          type="button"
          variant="outline"
          onClick={onEdit}
          className="h-12 rounded-2xl border-slate-300 font-black gap-2"
        >
          <Edit3 className="w-4 h-4" />
          Edit
        </Button>
        <Button
          type="button"
          onClick={onProceedToCustomer}
          className="h-12 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-black gap-2 shadow-lg shadow-emerald-600/20"
        >
          Add customer
          <ChevronRight className="w-4 h-4" />
        </Button>
      </div>
    </div>
  );
}
