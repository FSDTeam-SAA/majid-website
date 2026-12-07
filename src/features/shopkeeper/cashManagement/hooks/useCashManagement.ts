"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  addCashMovement,
  bankOwnerHandover,
  cancelHeldHandover,
  closeCashDay,
  createOwnerHandover,
  getAllShopsCashSummary,
  getCashAuditLogs,
  getCashSummary,
  handOverHeldCash,
  openCashDay,
  queryOwnerHandover,
  reopenCashDay,
  resolveHandoverQuery,
  reverseCashMovement,
  setUserCashPin,
  undoHandoverStatusChange,
  verifyOwnerHandover,
} from "../api/cashManagement.api";
import {
  extractApiErrorMessage,
  type CashPeriodFilter,
} from "../types/cashManagement.types";

export const CASH_KEYS = {
  summary: (
    shopId?: string | null,
    period: CashPeriodFilter = "today",
    from?: string,
    to?: string,
  ) =>
    ["cash-management-summary", shopId || "default", period, from, to] as const,
  allShops: (period: CashPeriodFilter = "today", from?: string, to?: string) =>
    ["cash-management-all-shops", period, from, to] as const,
  auditLogs: (shopId?: string | null) =>
    ["cash-management-audit", shopId || "default"] as const,
};

export function useCashSummary(params: {
  shopId?: string | null;
  period?: CashPeriodFilter;
  from?: string;
  to?: string;
  enabled?: boolean;
}) {
  return useQuery({
    queryKey: CASH_KEYS.summary(
      params.shopId,
      params.period || "today",
      params.from,
      params.to,
    ),
    queryFn: () =>
      getCashSummary({
        shopId: params.shopId,
        period: params.period || "today",
        from: params.from,
        to: params.to,
      }),
    enabled: params.enabled !== false,
    staleTime: 1000 * 15,
  });
}

export function useAllShopsCashSummary(params: {
  period?: CashPeriodFilter;
  from?: string;
  to?: string;
  enabled?: boolean;
}) {
  return useQuery({
    queryKey: CASH_KEYS.allShops(
      params.period || "today",
      params.from,
      params.to,
    ),
    queryFn: () =>
      getAllShopsCashSummary({
        period: params.period || "today",
        from: params.from,
        to: params.to,
      }),
    enabled: params.enabled === true,
    staleTime: 1000 * 15,
  });
}

export function useCashAuditLogs(shopId?: string | null, enabled = true) {
  return useQuery({
    queryKey: CASH_KEYS.auditLogs(shopId),
    queryFn: () => getCashAuditLogs(shopId, 100),
    enabled,
    staleTime: 1000 * 30,
  });
}

export function useCashMutations() {
  const queryClient = useQueryClient();

  const invalidate = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["cash-management-summary"] }),
      queryClient.invalidateQueries({
        queryKey: ["cash-management-all-shops"],
      }),
      queryClient.invalidateQueries({ queryKey: ["cash-management-audit"] }),
      queryClient.invalidateQueries({
        queryKey: ["cash-management-transactions"],
      }),
      queryClient.invalidateQueries({ queryKey: ["cash-drawer-metrics"] }),
      queryClient.invalidateQueries({ queryKey: ["notifications"] }),
    ]);
  };

  const openDayMutation = useMutation({
    mutationFn: openCashDay,
    onSuccess: async () => {
      toast.success("Day opened with counted float");
      await invalidate();
    },
    onError: (err) =>
      toast.error(extractApiErrorMessage(err, "Could not open day")),
  });

  const closeDayMutation = useMutation({
    mutationFn: closeCashDay,
    onSuccess: async () => {
      toast.success("Day closed cleanly. Held handover recorded.");
      await invalidate();
    },
    onError: (err) =>
      toast.error(extractApiErrorMessage(err, "Could not close day")),
  });

  const reopenDayMutation = useMutation({
    mutationFn: reopenCashDay,
    onSuccess: async () => {
      toast.success("Day reopened and close lines reversed");
      await invalidate();
    },
    onError: (err) =>
      toast.error(extractApiErrorMessage(err, "Could not reopen day")),
  });

  const addMovementMutation = useMutation({
    mutationFn: addCashMovement,
    onSuccess: async () => {
      toast.success("Drawer movement recorded");
      await invalidate();
    },
    onError: (err) =>
      toast.error(extractApiErrorMessage(err, "Could not record movement")),
  });

  const reverseMovementMutation = useMutation({
    mutationFn: reverseCashMovement,
    onSuccess: async () => {
      toast.success("Reversing movement posted");
      await invalidate();
    },
    onError: (err) =>
      toast.error(extractApiErrorMessage(err, "Could not reverse line")),
  });

  const createHandoverMutation = useMutation({
    mutationFn: createOwnerHandover,
    onSuccess: async (data) => {
      toast.success(
        data?.status === "verified"
          ? `Handover ${data.handoverCode} verified on the spot`
          : data?.status === "handed_over"
            ? `Handover ${data.handoverCode} handed over (awaiting verification)`
            : `Handover ${data?.handoverCode || ""} saved as held`,
      );
      await invalidate();
    },
    onError: (err) =>
      toast.error(extractApiErrorMessage(err, "Could not create handover")),
  });

  const handOverMutation = useMutation({
    mutationFn: handOverHeldCash,
    onSuccess: async (data) => {
      toast.success(
        data?.status === "verified"
          ? `Handover ${data.handoverCode} verified on the spot`
          : `Handover ${data?.handoverCode || ""} handed over — awaiting owner/manager verification`,
      );
      await invalidate();
    },
    onError: (err) =>
      toast.error(extractApiErrorMessage(err, "Could not hand over cash")),
  });

  const verifyHandoverMutation = useMutation({
    mutationFn: verifyOwnerHandover,
    onSuccess: async (data) => {
      toast.success(`Handover ${data?.handoverCode || ""} verified`);
      await invalidate();
    },
    onError: (err) =>
      toast.error(extractApiErrorMessage(err, "Verification failed")),
  });

  const queryHandoverMutation = useMutation({
    mutationFn: queryOwnerHandover,
    onSuccess: async () => {
      toast.warning("Handover marked as queried and sent back to staff");
      await invalidate();
    },
    onError: (err) =>
      toast.error(extractApiErrorMessage(err, "Could not submit query")),
  });

  const resolveQueryMutation = useMutation({
    mutationFn: resolveHandoverQuery,
    onSuccess: async () => {
      toast.success("Handover query settled with reversing movement");
      await invalidate();
    },
    onError: (err) =>
      toast.error(extractApiErrorMessage(err, "Could not resolve query")),
  });

  const bankHandoverMutation = useMutation({
    mutationFn: bankOwnerHandover,
    onSuccess: async () => {
      toast.success("Handover marked as banked");
      await invalidate();
    },
    onError: (err) =>
      toast.error(extractApiErrorMessage(err, "Could not mark banked")),
  });

  const cancelHandoverMutation = useMutation({
    mutationFn: cancelHeldHandover,
    onSuccess: async () => {
      toast.success("Held handover cancelled and returned to drawer");
      await invalidate();
    },
    onError: (err) =>
      toast.error(extractApiErrorMessage(err, "Could not cancel handover")),
  });

  const undoHandoverMutation = useMutation({
    mutationFn: undoHandoverStatusChange,
    onSuccess: async () => {
      toast.success("Last status change undone");
      await invalidate();
    },
    onError: (err) =>
      toast.error(
        extractApiErrorMessage(err, "Could not undo handover change"),
      ),
  });

  const setPinMutation = useMutation({
    mutationFn: setUserCashPin,
    onSuccess: async () => {
      toast.success("4-digit Cash PIN saved");
      await invalidate();
    },
    onError: (err) =>
      toast.error(extractApiErrorMessage(err, "Could not update PIN")),
  });

  return {
    openDay: openDayMutation.mutateAsync,
    isOpeningDay: openDayMutation.isPending,
    closeDay: closeDayMutation.mutateAsync,
    isClosingDay: closeDayMutation.isPending,
    reopenDay: reopenDayMutation.mutateAsync,
    isReopeningDay: reopenDayMutation.isPending,
    addMovement: addMovementMutation.mutateAsync,
    isAddingMovement: addMovementMutation.isPending,
    reverseMovement: reverseMovementMutation.mutateAsync,
    isReversingMovement: reverseMovementMutation.isPending,
    createHandover: createHandoverMutation.mutateAsync,
    isCreatingHandover: createHandoverMutation.isPending,
    handOverHeld: handOverMutation.mutateAsync,
    isHandingOver: handOverMutation.isPending,
    verifyHandover: verifyHandoverMutation.mutateAsync,
    isVerifyingHandover: verifyHandoverMutation.isPending,
    queryHandover: queryHandoverMutation.mutateAsync,
    isQueryingHandover: queryHandoverMutation.isPending,
    resolveQuery: resolveQueryMutation.mutateAsync,
    isResolvingQuery: resolveQueryMutation.isPending,
    bankHandover: bankHandoverMutation.mutateAsync,
    isBankingHandover: bankHandoverMutation.isPending,
    cancelHandover: cancelHandoverMutation.mutateAsync,
    isCancellingHandover: cancelHandoverMutation.isPending,
    undoHandover: undoHandoverMutation.mutateAsync,
    isUndoingHandover: undoHandoverMutation.isPending,
    setCashPin: setPinMutation.mutateAsync,
    isSettingPin: setPinMutation.isPending,
  };
}
