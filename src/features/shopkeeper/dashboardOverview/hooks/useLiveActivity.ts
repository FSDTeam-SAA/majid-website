"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { getShopkeeperLiveActivity } from "../api/dashboard.api";
import type { LiveActivityCategory } from "../types/dashboard.types";

interface UseLiveActivityOptions {
  shopkeeperId?: string;
  shopId?: string | null;
  category?: LiveActivityCategory;
  limit?: number;
  paused?: boolean;
  enabled?: boolean;
}

export function useLiveActivity({
  shopkeeperId,
  shopId,
  category = "all",
  limit = 6,
  paused = false,
  enabled = true,
}: UseLiveActivityOptions) {
  return useQuery({
    queryKey: [
      "shopkeeper-live-activity",
      shopkeeperId ?? null,
      shopId ?? null,
      category,
      limit,
    ],
    queryFn: () =>
      getShopkeeperLiveActivity({
        shopkeeperId,
        shopId,
        category,
        limit,
      }),
    enabled: Boolean(shopkeeperId) && enabled,
    refetchInterval: paused ? false : 10_000,
    placeholderData: keepPreviousData,
  });
}
