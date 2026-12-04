import { api } from "@/lib/api";
import type {
  CashDrawerMetricsResponse,
  CashManagementInput,
  CashManagementResponse,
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

export const getCashManagementByShopkeeper = async (
  shopkeeperId: string,
): Promise<CashManagementResponse | null> => {
  try {
    const response = await api.get(
      `/cash-management/shopkeeper/${shopkeeperId}`,
    );
    return response.data.data;
  } catch (error: unknown) {
    const status = (error as { response?: { status?: number } }).response
      ?.status;

    if (status === 404) {
      return null;
    }

    throw error;
  }
};

export const getCashDrawerMetrics = async (
  shopkeeperId: string,
  shopId?: string | null,
): Promise<CashDrawerMetricsResponse> => {
  const response = await api.get(
    `/cash-management/shopkeeper/${shopkeeperId}/drawer-metrics`,
    {
      params: shopId ? { shopId } : undefined,
    },
  );
  return response.data.data;
};

export const saveCashManagement = async (
  payload: CashManagementInput,
): Promise<CashManagementResponse> => {
  const response = await api.post("/cash-management", payload);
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
