"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type {
  CashExpenseItem,
  PeriodCashMetrics,
} from "../types/dashboard.types";

export type { CashExpenseItem, PeriodCashMetrics };

interface LedgerSummarySubset {
  shop?: {
    currency?: string;
    currencySymbol?: string;
  };
  isDayOpen?: boolean;
  balances?: {
    expectedInDrawer?: number;
    heldForOwner?: number;
    notVerified?: number;
    cashInShopNow?: number;
    withOwnerNotBanked?: number;
    bankedTotal?: number;
  };
  todayFlows?: {
    openingFloatPence?: number;
    cashSales?: number;
    cashRefunds?: number;
    paidIn?: number;
    paidOut?: number;
    cardSales?: number;
    todayTotalSales?: number;
  };
}

/**
 * Shared drawer-metrics hook backed by the single immutable cash ledger
 * (`/cash-management/summary`). All drawer figures come from summed movements.
 */
export function useCashDrawerMetrics(
  shopkeeperId?: string,
  activeShopId?: string | null,
) {
  const queryClient = useQueryClient();

  const {
    data: summary,
    isLoading,
    refetch,
  } = useQuery({
    queryKey: ["cash-management-summary", activeShopId || "default"],
    queryFn: async (): Promise<LedgerSummarySubset> => {
      const response = await api.get("/cash-management/summary", {
        params: {
          ...(activeShopId ? { shopId: activeShopId } : {}),
          period: "today",
        },
      });
      return response.data.data;
    },
    enabled: Boolean(shopkeeperId),
    staleTime: 1000 * 30,
  });

  const expectedInDrawer = Number(summary?.balances?.expectedInDrawer ?? 0);
  const heldForOwner = Number(summary?.balances?.heldForOwner ?? 0);
  const notVerified = Number(summary?.balances?.notVerified ?? 0);
  const cashInShopNow = Number(summary?.balances?.cashInShopNow ?? 0);
  const withOwnerNotBanked = Number(summary?.balances?.withOwnerNotBanked ?? 0);
  const startingDayCash = Number(
    (summary?.todayFlows?.openingFloatPence ?? 0) / 100,
  );
  const cashSales = Number(summary?.todayFlows?.cashSales ?? 0);
  const paidOut = Number(summary?.todayFlows?.paidOut ?? 0);

  const todayMetrics: PeriodCashMetrics = {
    cashSales,
    cashExpenses: paidOut,
    netCash: Math.round((cashSales - paidOut) * 100) / 100,
    invoiceCount: 0,
    expenseCount: 0,
  };

  const invalidateAll = async () => {
    await refetch();
    await queryClient.invalidateQueries({
      queryKey: ["cash-management-summary"],
    });
    await queryClient.invalidateQueries({ queryKey: ["cash-drawer-metrics"] });
  };

  return {
    startingDayCash,
    expectedInDrawer,
    availableCashToday: expectedInDrawer,
    heldForOwner,
    notVerified,
    cashInShopNow,
    withOwnerNotBanked,
    currencySymbol: summary?.shop?.currencySymbol || "£",
    isDayOpen: Boolean(summary?.isDayOpen),
    todayMetrics,
    isLoading,
    refetch: invalidateAll,
  };
}
