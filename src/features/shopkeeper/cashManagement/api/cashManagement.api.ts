import { api } from "@/lib/api";
import type {
  AllShopsCashResponse,
  CashAuditLogDto,
  CashPeriodFilter,
  CashSummaryResponse,
  CashTransactionsSummaryResponse,
  CredentialType,
} from "../types/cashManagement.types";

export const getCashSummary = async (params: {
  shopId?: string | null;
  period?: CashPeriodFilter;
  from?: string;
  to?: string;
}): Promise<CashSummaryResponse> => {
  const response = await api.get("/cash-management/summary", {
    params: {
      ...(params.shopId ? { shopId: params.shopId } : {}),
      period: params.period || "today",
      ...(params.from ? { from: params.from } : {}),
      ...(params.to ? { to: params.to } : {}),
    },
  });
  return response.data.data;
};

export const getAllShopsCashSummary = async (params: {
  period?: CashPeriodFilter;
  from?: string;
  to?: string;
}): Promise<AllShopsCashResponse> => {
  const response = await api.get("/cash-management/all-shops", {
    params: {
      period: params.period || "today",
      ...(params.from ? { from: params.from } : {}),
      ...(params.to ? { to: params.to } : {}),
    },
  });
  return response.data.data;
};

export const getCashTransactionsSummary = async (
  shopId?: string | null,
): Promise<CashTransactionsSummaryResponse> => {
  const response = await api.get("/cash-management/transactions-summary", {
    params: shopId ? { shopId } : undefined,
  });
  return response.data.data;
};

export const getCashAuditLogs = async (
  shopId?: string | null,
  limit = 100,
): Promise<CashAuditLogDto[]> => {
  const response = await api.get("/cash-management/audit-logs", {
    params: {
      ...(shopId ? { shopId } : {}),
      limit,
    },
  });
  return response.data.data;
};

export const openCashDay = async (payload: {
  shopId?: string;
  openingCountedPence: number;
  denominations?: Record<string, number>;
  differenceReason?: string;
  staffUserId?: string;
  credential?: string;
  credentialType?: CredentialType;
}): Promise<CashSummaryResponse> => {
  const response = await api.post("/cash-management/day/open", payload);
  return response.data.data;
};

export const closeCashDay = async (payload: {
  shopId?: string;
  countedAtClosePence: number;
  floatKeptPence: number;
  denominations?: Record<string, number>;
  differenceReason?: string;
  staffUserId: string;
  credential: string;
  credentialType: CredentialType;
}): Promise<CashSummaryResponse> => {
  const response = await api.post("/cash-management/day/close", payload);
  return response.data.data;
};

export const reopenCashDay = async (payload: {
  dayId: string;
  reason?: string;
}): Promise<CashSummaryResponse> => {
  const response = await api.post(
    `/cash-management/day/${payload.dayId}/reopen`,
    { reason: payload.reason },
  );
  return response.data.data;
};

export const addCashMovement = async (payload: {
  shopId?: string;
  type: "paid_in" | "paid_out";
  amountPence: number;
  reason: string;
}) => {
  const response = await api.post("/cash-management/movements", payload);
  return response.data.data;
};

export const reverseCashMovement = async (payload: {
  movementId: string;
  reason: string;
}) => {
  const response = await api.post(
    `/cash-management/movements/${payload.movementId}/reverse`,
    { reason: payload.reason },
  );
  return response.data.data;
};

export const createOwnerHandover = async (payload: {
  shopId?: string;
  amountPence: number;
  staffUserId: string;
  staffCredential: string;
  staffCredentialType: CredentialType;
  mode: "hold" | "verify_later" | "verify_now";
  handedToUserId?: string;
  ownerCredential?: string;
  ownerCredentialType?: CredentialType;
  note?: string;
}) => {
  const response = await api.post("/cash-management/handovers", payload);
  return response.data.data;
};

export const handOverHeldCash = async (payload: {
  handoverId: string;
  staffUserId: string;
  staffCredential: string;
  staffCredentialType: CredentialType;
  handedToUserId: string;
  verifyMode: "verify_later" | "verify_now";
  ownerCredential?: string;
  ownerCredentialType?: CredentialType;
}) => {
  const response = await api.post(
    `/cash-management/handovers/${payload.handoverId}/hand-over`,
    {
      staffUserId: payload.staffUserId,
      staffCredential: payload.staffCredential,
      staffCredentialType: payload.staffCredentialType,
      handedToUserId: payload.handedToUserId,
      verifyMode: payload.verifyMode,
      ownerCredential: payload.ownerCredential,
      ownerCredentialType: payload.ownerCredentialType,
    },
  );
  return response.data.data;
};

export const verifyOwnerHandover = async (payload: {
  handoverId: string;
  credential: string;
  credentialType: CredentialType;
  channel: "web" | "app";
}) => {
  const response = await api.post(
    `/cash-management/handovers/${payload.handoverId}/verify`,
    {
      credential: payload.credential,
      credentialType: payload.credentialType,
      channel: payload.channel,
    },
  );
  return response.data.data;
};

export const queryOwnerHandover = async (payload: {
  handoverId: string;
  reason: string;
}) => {
  const response = await api.post(
    `/cash-management/handovers/${payload.handoverId}/query`,
    { reason: payload.reason },
  );
  return response.data.data;
};

export const resolveHandoverQuery = async (payload: {
  handoverId: string;
  reason: string;
}) => {
  const response = await api.post(
    `/cash-management/handovers/${payload.handoverId}/resolve-query`,
    { reason: payload.reason },
  );
  return response.data.data;
};

export const bankOwnerHandover = async (payload: {
  handoverId: string;
  bankedAt?: string;
  bankReference: string;
  bankedAmountPence: number;
  bankDifferenceNote?: string;
}) => {
  const response = await api.post(
    `/cash-management/handovers/${payload.handoverId}/bank`,
    {
      bankedAt: payload.bankedAt,
      bankReference: payload.bankReference,
      bankedAmountPence: payload.bankedAmountPence,
      bankDifferenceNote: payload.bankDifferenceNote,
    },
  );
  return response.data.data;
};

export const cancelHeldHandover = async (payload: {
  handoverId: string;
  reason?: string;
}) => {
  const response = await api.post(
    `/cash-management/handovers/${payload.handoverId}/cancel`,
    { reason: payload.reason },
  );
  return response.data.data;
};

export const undoHandoverStatusChange = async (handoverId: string) => {
  const response = await api.post(
    `/cash-management/handovers/${handoverId}/undo`,
  );
  return response.data.data;
};

export const setUserCashPin = async (payload: {
  targetUserId?: string;
  pin: string;
  currentPassword?: string;
}) => {
  const response = await api.put("/cash-management/pin", payload);
  return response.data.data;
};

export const updateCashShopSettings = async (payload: {
  shopId?: string;
  cashCountReasonThresholdPence?: number;
  defaultFloatPence?: number;
}) => {
  const response = await api.put("/cash-management/settings", payload);
  return response.data.data;
};
