import { api } from "@/lib/api";
import type {
  DashboardFilter,
  DashboardStatsResponse,
  LiveActivityCategory,
  LiveActivityData,
} from "../types/dashboard.types";

export const getShopkeeperDashboardStats = async (
  shopkeeperId: string,
  filter: DashboardFilter,
  shopId?: string | null,
): Promise<DashboardStatsResponse> => {
  const response = await api.get("/dashboard/stats", {
    params: {
      filter,
      shopkeeperId,
      ...(shopId ? { shopId } : {}),
    },
  });

  return response.data.data;
};

export const getShopkeeperLiveActivity = async (params: {
  shopkeeperId?: string;
  shopId?: string | null;
  category?: LiveActivityCategory;
  limit?: number;
}): Promise<LiveActivityData> => {
  const response = await api.get("/dashboard/live-activity", {
    params: {
      ...(params.shopkeeperId ? { shopkeeperId: params.shopkeeperId } : {}),
      ...(params.shopId ? { shopId: params.shopId } : {}),
      ...(params.category ? { category: params.category } : {}),
      ...(params.limit ? { limit: params.limit } : {}),
    },
  });
  return response.data.data;
};
