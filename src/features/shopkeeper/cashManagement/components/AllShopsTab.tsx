"use client";

import React from "react";
import { Building2, CheckCircle2, Lock } from "lucide-react";
import {
  formatPence,
  type AllShopsCashResponse,
  type CashPeriodFilter,
} from "../types/cashManagement.types";

interface AllShopsTabProps {
  data?: AllShopsCashResponse;
  isLoading: boolean;
  period: CashPeriodFilter;
  onChangePeriod: (period: CashPeriodFilter) => void;
  onSelectShop: (shopId: string) => void;
}

/**
 * Owner/Manager-only multi-shop cash summary.
 * Uses the exact same grouped ledger query as per-shop screens so
 * 1-shop totals equal that shop's row to the penny.
 */
export function AllShopsTab({
  data,
  isLoading,
  period,
  onChangePeriod,
  onSelectShop,
}: AllShopsTabProps) {
  const sym = data?.shops?.[0]?.shop?.currencySymbol || "£";

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold text-slate-900">
            All shops cash positions
          </h3>
          <p className="text-xs text-slate-500">
            Every total is grouped directly from the same per-shop movement
            query. Balances are right now; sales/payout columns reflect the
            selected period.
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          {(
            [
              { id: "today", label: "Today" },
              { id: "yesterday", label: "Yesterday" },
              { id: "last_week", label: "Last 7 days" },
              { id: "last_month", label: "Last 30 days" },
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

      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
        {isLoading || !data ? (
          <div className="p-8 text-center text-sm text-slate-500">
            Loading shop cash totals...
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  <th className="py-3 px-4">Shop</th>
                  <th className="py-3 px-4">Day status</th>
                  <th className="py-3 px-4 text-right">In drawer</th>
                  <th className="py-3 px-4 text-right">Held in shop</th>
                  <th className="py-3 px-4 text-right">Not verified</th>
                  <th className="py-3 px-4 text-right">Cash in shop now</th>
                  <th className="py-3 px-4 text-right">With owner</th>
                  <th className="py-3 px-4 text-right">Cash sales</th>
                  <th className="py-3 px-4 text-right">Paid out</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.shops.map((row) => {
                  const rowSym = row.shop.currencySymbol || sym;
                  return (
                    <tr
                      key={row.shop.id}
                      onClick={() => onSelectShop(row.shop.id)}
                      className="hover:bg-slate-50 cursor-pointer transition"
                    >
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2 font-semibold text-slate-900">
                          <Building2 className="w-4 h-4 text-emerald-600 shrink-0" />
                          <span>{row.shop.shopName}</span>
                        </div>
                        {row.shop.storeCode && (
                          <div className="text-[11px] text-slate-400 pl-6">
                            {row.shop.storeCode}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {row.isDayOpen ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-xs font-semibold">
                            <CheckCircle2 className="w-3 h-3" />
                            Open
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 text-xs font-medium">
                            <Lock className="w-3 h-3" />
                            Closed
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right font-semibold text-slate-900">
                        {formatPence(
                          row.balances.expectedInDrawerPence,
                          rowSym,
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right text-slate-700">
                        {formatPence(row.balances.heldForOwnerPence, rowSym)}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <span
                          className={
                            row.balances.notVerifiedPence > 0
                              ? "font-semibold text-orange-700"
                              : "text-slate-500"
                          }
                        >
                          {formatPence(row.balances.notVerifiedPence, rowSym)}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right font-bold text-emerald-800">
                        {formatPence(row.balances.cashInShopNowPence, rowSym)}
                      </td>
                      <td className="py-3.5 px-4 text-right text-slate-700">
                        {formatPence(
                          row.balances.withOwnerNotBankedPence,
                          rowSym,
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right text-emerald-700">
                        {formatPence(row.todayFlows.cashSalesPence, rowSym)}
                      </td>
                      <td className="py-3.5 px-4 text-right text-rose-700">
                        {formatPence(row.todayFlows.paidOutPence, rowSym)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="bg-emerald-50/70 border-t-2 border-emerald-200 font-bold text-slate-900">
                  <td className="py-3.5 px-4">
                    Total ({data.shops.length} shop
                    {data.shops.length === 1 ? "" : "s"})
                  </td>
                  <td className="py-3.5 px-4 text-xs text-emerald-800">
                    {data.totals.openShopsCount} open
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    {formatPence(data.totals.expectedInDrawerPence, sym)}
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    {formatPence(data.totals.heldForOwnerPence, sym)}
                  </td>
                  <td className="py-3.5 px-4 text-right text-orange-800">
                    {formatPence(data.totals.notVerifiedPence, sym)}
                  </td>
                  <td className="py-3.5 px-4 text-right text-emerald-950">
                    {formatPence(data.totals.cashInShopNowPence, sym)}
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    {formatPence(data.totals.withOwnerNotBankedPence, sym)}
                  </td>
                  <td className="py-3.5 px-4 text-right text-emerald-800">
                    {formatPence(data.totals.todaySalesPence, sym)}
                  </td>
                  <td className="py-3.5 px-4 text-right text-rose-800">
                    {formatPence(data.totals.todayPaidOutPence, sym)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
