"use client";

import { useQuery } from "@tanstack/react-query";
import { getShopkeeperDashboardStats } from "../api/dashboard.api";
import type { DashboardFilter } from "../types/dashboard.types";

export const DASHBOARD_OVERVIEW_KEYS = {
  stats: (
    shopkeeperId: string,
    filter: DashboardFilter,
    shopId?: string | null,
  ) =>
    [
      "dashboard-overview",
      "stats",
      shopkeeperId,
      shopId || "all",
      filter,
    ] as const,
};

export function useDashboardOverview(
  shopkeeperId: string | undefined,
  filter: DashboardFilter,
  shopId?: string | null,
) {
  const statsQuery = useQuery({
    queryKey: DASHBOARD_OVERVIEW_KEYS.stats(shopkeeperId || "", filter, shopId),
    queryFn: () =>
      getShopkeeperDashboardStats(shopkeeperId || "", filter, shopId),
    enabled: Boolean(shopkeeperId),
  });

  return {
    stats: statsQuery.data,
    isLoading: statsQuery.isLoading,
    isFetching: statsQuery.isFetching,
    error: statsQuery.error,
    refetch: () => {
      statsQuery.refetch();
    },
  };
}
