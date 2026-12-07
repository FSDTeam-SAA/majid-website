export type CashMovementType =
  | "opening_float"
  | "cash_sale"
  | "cash_refund"
  | "paid_in"
  | "paid_out"
  | "owner_handover"
  | "count_difference";

export type CashDayStatus = "open" | "closed";

export type HandoverSource = "close" | "midday";

export type HandoverStatus =
  "held" | "handed_over" | "verified" | "banked" | "cancelled";

export type VerifyMethod = "verify_now" | "later_app" | "later_web";

export type CredentialType = "pin" | "password";

export type CashTabKey = "today" | "owner" | "close" | "shops";

export type CashPeriodFilter =
  "today" | "yesterday" | "last_week" | "last_month" | "custom";

export interface CashShopInfo {
  id: string;
  shopName: string;
  shopAddress: string;
  storeCode: string;
  currency: string;
  currencySymbol: string;
  cashCountReasonThresholdPence: number;
  defaultFloatPence: number;
  isDefault: boolean;
}

export interface CashDayDto {
  id: string;
  status: CashDayStatus;
  autoOpened?: boolean;
  openedAt: string;
  openedBy?: string;
  openedByName: string;
  openingCountedPence?: number;
  previousFloatKeptPence?: number | null;
  openingDifferencePence?: number;
  openingDifferenceReason?: string | null;
  closedAt?: string | null;
  closedByName?: string | null;
  expectedAtClosePence?: number | null;
  countedAtClosePence?: number | null;
  differencePence?: number | null;
  differenceReason?: string | null;
  floatKeptPence?: number | null;
  handoverId?: string | null;
}

export interface CashBalancesDto {
  expectedInDrawerPence: number;
  heldForOwnerPence: number;
  notVerifiedPence: number;
  cashInShopNowPence: number;
  withOwnerNotBankedPence: number;
  bankedTotalPence: number;
  expectedInDrawer: number;
  heldForOwner: number;
  notVerified: number;
  cashInShopNow: number;
  withOwnerNotBanked: number;
  bankedTotal: number;
}

export interface CashFlowsDto {
  openingFloatPence: number;
  cashSalesPence: number;
  cashRefundsPence: number;
  paidInPence: number;
  paidOutPence: number;
  ownerHandoversPence: number;
  countDifferencesPence: number;
  cardSalesPence: number;
  todayTotalSalesPence: number;
  cashSales: number;
  cashRefunds: number;
  paidIn: number;
  paidOut: number;
  cardSales: number;
  todayTotalSales: number;
}

export interface CashMovementDto {
  id: string;
  shopId: string;
  cashDayId: string;
  type: CashMovementType;
  amountPence: number;
  amount: number;
  reason: string;
  invoiceId: string | null;
  invoiceRef: string | null;
  handoverId: string | null;
  handoverCode: string | null;
  handoverStatus: HandoverStatus | null;
  handoverQueried: boolean;
  repairRequestId: string | null;
  createdBy: string;
  createdByName: string;
  createdAt: string;
  reversedById: string | null;
  reversesId: string | null;
}

export interface OwnerHandoverDto {
  id: string;
  handoverCode: string;
  shopId: string;
  shopName: string;
  cashDayId: string | null;
  movementId: string | null;
  amountPence: number;
  amount: number;
  source: HandoverSource;
  status: HandoverStatus;
  queried: boolean;
  queryReason: string | null;
  queriedAt: string | null;
  queriedByName: string | null;
  heldByStaffId: string;
  heldByStaffName: string;
  heldConfirmCredential: CredentialType | null;
  handedOverBy: string | null;
  handedOverByName: string | null;
  handedTo: string | null;
  handedToName: string | null;
  handedOverAt: string | null;
  verifiedBy: string | null;
  verifiedByName: string | null;
  verifiedAt: string | null;
  verifyMethod: VerifyMethod | null;
  verifyCredential: CredentialType | null;
  bankedAt: string | null;
  bankedByName: string | null;
  bankReference: string | null;
  bankedAmountPence: number | null;
  bankedAmount: number | null;
  bankDifferencePence: number | null;
  bankDifferenceNote: string | null;
  cancelledAt: string | null;
  cancelledByName: string | null;
  cancelReason: string | null;
  lastStatusChangedAt: string;
  canUndo: boolean;
  undoExpiresAt: string | null;
  note: string | null;
  createdAt: string;
}

export interface CashPeriodBreakdownDto {
  period: string;
  from: string;
  to: string;
  cashInShopStartPence: number;
  salesPence: number;
  refundsPence: number;
  paidInPence: number;
  paidOutPence: number;
  differencesPence: number;
  verifiedHandoversPence: number;
  cashInShopEndPence: number;
  computedEndPence: number;
  balanced: boolean;
}

export interface CashTeamMemberDto {
  id: string;
  name: string;
  role: string;
  jobRole: string;
  isOwnerOrManager: boolean;
  hasPin: boolean;
  lockedUntil: string | null;
}

export interface CashPermissionsDto {
  actorId: string;
  actorName: string;
  role: string;
  jobRole: string;
  isOwnerOrManager: boolean;
  canVerifyHandover: boolean;
  canMarkBanked: boolean;
  canReopenDay: boolean;
  canViewAllShops: boolean;
  canReverseMovement: boolean;
  canCancelHandover: boolean;
}

export interface CashSummaryResponse {
  shop: CashShopInfo;
  isDayOpen: boolean;
  activeDay: CashDayDto | null;
  lastClosedDay: CashDayDto | null;
  balances: CashBalancesDto;
  todayFlows: CashFlowsDto;
  counts: {
    heldCount: number;
    notVerifiedCount: number;
    pendingVerificationCount: number;
  };
  movements: CashMovementDto[];
  handovers: OwnerHandoverDto[];
  periodBreakdown: CashPeriodBreakdownDto;
  teamMembers: CashTeamMemberDto[];
  permissions: CashPermissionsDto;
}

export interface AllShopsCashResponse {
  shops: Array<{
    shop: CashShopInfo;
    isDayOpen: boolean;
    activeDay: CashDayDto | null;
    lastClosedDay: CashDayDto | null;
    balances: CashBalancesDto;
    todayFlows: CashFlowsDto;
    counts: {
      heldCount: number;
      notVerifiedCount: number;
      pendingVerificationCount: number;
    };
  }>;
  totals: {
    expectedInDrawerPence: number;
    heldForOwnerPence: number;
    notVerifiedPence: number;
    cashInShopNowPence: number;
    withOwnerNotBankedPence: number;
    bankedTotalPence: number;
    todaySalesPence: number;
    todayRefundsPence: number;
    todayPaidInPence: number;
    todayPaidOutPence: number;
    cardSalesTodayPence: number;
    openShopsCount: number;
    pendingVerificationCount: number;
    expectedInDrawer: number;
    heldForOwner: number;
    notVerified: number;
    cashInShopNow: number;
    withOwnerNotBanked: number;
    bankedTotal: number;
    todaySales: number;
    todayRefunds: number;
    todayPaidIn: number;
    todayPaidOut: number;
    cardSalesToday: number;
  };
}

export interface CashAuditLogDto {
  _id: string;
  action: string;
  actorName: string;
  actorRole: string;
  targetUserName?: string | null;
  amountPence?: number | null;
  details?: Record<string, unknown>;
  createdAt: string;
}

export interface CashTransactionsSummaryResponse {
  shop: CashShopInfo;
  isDayOpen: boolean;
  balances: CashBalancesDto;
  todayFlows: CashFlowsDto;
  handovers: OwnerHandoverDto[];
  invoiceMovementMap: Record<
    string,
    {
      movementId: string;
      cashDayId: string;
      type: CashMovementType;
      amountPence: number;
    }
  >;
  isOwnerOrManager: boolean;
}

export const GBP_DENOMINATIONS: Array<{
  key: string;
  label: string;
  pence: number;
  kind: "note" | "coin";
}> = [
  { key: "5000", label: "£50", pence: 5000, kind: "note" },
  { key: "2000", label: "£20", pence: 2000, kind: "note" },
  { key: "1000", label: "£10", pence: 1000, kind: "note" },
  { key: "500", label: "£5", pence: 500, kind: "note" },
  { key: "200", label: "£2", pence: 200, kind: "coin" },
  { key: "100", label: "£1", pence: 100, kind: "coin" },
  { key: "50", label: "50p", pence: 50, kind: "coin" },
  { key: "20", label: "20p", pence: 20, kind: "coin" },
  { key: "10", label: "10p", pence: 10, kind: "coin" },
  { key: "5", label: "5p", pence: 5, kind: "coin" },
  { key: "2", label: "2p", pence: 2, kind: "coin" },
  { key: "1", label: "1p", pence: 1, kind: "coin" },
];

/** Formats an integer pence amount with currency symbol, e.g. £369.50 or -£5.00. */
export function formatPence(
  pence: number | null | undefined,
  symbol = "£",
  options?: { signed?: boolean },
): string {
  const safe = Math.trunc(Number(pence || 0));
  const absFormatted = (Math.abs(safe) / 100).toFixed(2);
  if (safe < 0) return `-${symbol}${absFormatted}`;
  if (options?.signed && safe > 0) return `+${symbol}${absFormatted}`;
  return `${symbol}${absFormatted}`;
}

/** Converts a user-entered decimal string (pounds) into integer pence. */
export function parseAmountToPence(value: string): number {
  const cleaned = value.replace(/[^0-9.]/g, "");
  if (!cleaned) return 0;
  const parsed = Number.parseFloat(cleaned);
  if (!Number.isFinite(parsed) || parsed < 0) return 0;
  return Math.round((parsed + Number.EPSILON) * 100);
}

/** Returns whether closing difference requires a mandatory reason under shop rules. */
export function isCountDifferenceReasonRequired(
  differencePence: number,
  thresholdPence: number,
): boolean {
  return Math.abs(differencePence) > thresholdPence;
}

export function formatMovementTypeLabel(type: CashMovementType): string {
  switch (type) {
    case "opening_float":
      return "Opening float";
    case "cash_sale":
      return "Cash sale";
    case "cash_refund":
      return "Cash refund";
    case "paid_in":
      return "Paid in";
    case "paid_out":
      return "Paid out";
    case "owner_handover":
      return "Owner handover";
    case "count_difference":
      return "Count difference";
  }
}

export function formatHandoverStatusLabel(status: HandoverStatus): string {
  switch (status) {
    case "held":
      return "Held in shop";
    case "handed_over":
      return "Not verified yet";
    case "verified":
      return "Verified";
    case "banked":
      return "Banked";
    case "cancelled":
      return "Cancelled";
  }
}

export function formatVerifyMethodLabel(
  method: VerifyMethod | null | undefined,
  credential?: CredentialType | null,
): string {
  const methodText =
    method === "verify_now"
      ? "Verified on spot"
      : method === "later_app"
        ? "Verified via phone app"
        : method === "later_web"
          ? "Verified via web portal"
          : "Verified";
  if (!credential) return methodText;
  return `${methodText} (${credential === "pin" ? "PIN" : "Password"})`;
}

export function extractApiErrorMessage(
  err: unknown,
  fallback = "Something went wrong",
): string {
  const e = err as {
    response?: { data?: { message?: string } };
    message?: string;
  };
  return e?.response?.data?.message || e?.message || fallback;
}
