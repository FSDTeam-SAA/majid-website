import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import {
  formatPence,
  isCountDifferenceReasonRequired,
  parseAmountToPence,
  type AllShopsCashResponse,
  type CashSummaryResponse,
} from "./types/cashManagement.types";
import { validateCheckoutPayment } from "../checkout/component/checkoutPayment";
import { OwnerManagerCashTab } from "./components/OwnerManagerCashTab";
import { CloseDayTab } from "./components/CloseDayTab";
import { VerifyHandoverModal } from "./components/VerifyHandoverModal";
import { AllShopsTab } from "./components/AllShopsTab";

function makeSummary(
  overrides?: Partial<CashSummaryResponse>,
): CashSummaryResponse {
  return {
    shop: {
      id: "shop-1",
      shopName: "Mobile Kit Distribution",
      shopAddress: "Unit 22",
      storeCode: "UNIT-22",
      currency: "GBP",
      currencySymbol: "£",
      cashCountReasonThresholdPence: 500,
      defaultFloatPence: 20000,
      isDefault: true,
    },
    isDayOpen: true,
    activeDay: {
      id: "day-1",
      status: "open",
      openedAt: "2026-12-07T09:02:00.000Z",
      openedByName: "Saleem Khan",
      openingCountedPence: 20000,
    },
    lastClosedDay: null,
    balances: {
      expectedInDrawerPence: 36950,
      heldForOwnerPence: 0,
      notVerifiedPence: 30000,
      cashInShopNowPence: 66950,
      withOwnerNotBankedPence: 0,
      bankedTotalPence: 0,
      expectedInDrawer: 369.5,
      heldForOwner: 0,
      notVerified: 300,
      cashInShopNow: 669.5,
      withOwnerNotBanked: 0,
      bankedTotal: 0,
    },
    todayFlows: {
      openingFloatPence: 20000,
      cashSalesPence: 16950,
      cashRefundsPence: 0,
      paidInPence: 0,
      paidOutPence: 0,
      ownerHandoversPence: 0,
      countDifferencesPence: 0,
      cardSalesPence: 0,
      todayTotalSalesPence: 16950,
      cashSales: 169.5,
      cashRefunds: 0,
      paidIn: 0,
      paidOut: 0,
      cardSales: 0,
      todayTotalSales: 169.5,
    },
    counts: {
      heldCount: 0,
      notVerifiedCount: 1,
      pendingVerificationCount: 1,
    },
    movements: [],
    handovers: [
      {
        id: "ho-1",
        handoverCode: "HO-0116",
        shopId: "shop-1",
        shopName: "Mobile Kit Distribution",
        cashDayId: "day-1",
        movementId: "mov-1",
        amountPence: 30000,
        amount: 300,
        source: "midday",
        status: "handed_over",
        queried: false,
        queryReason: null,
        queriedAt: null,
        queriedByName: null,
        heldByStaffId: "staff-1",
        heldByStaffName: "Saleem Khan",
        heldConfirmCredential: "pin",
        handedOverBy: "staff-1",
        handedOverByName: "Saleem Khan",
        handedTo: "owner-1",
        handedToName: "Muhammad Majid",
        handedOverAt: "2026-12-07T12:00:00.000Z",
        verifiedBy: null,
        verifiedByName: null,
        verifiedAt: null,
        verifyMethod: null,
        verifyCredential: null,
        bankedAt: null,
        bankedByName: null,
        bankReference: null,
        bankedAmountPence: null,
        bankedAmount: null,
        bankDifferencePence: null,
        bankDifferenceNote: null,
        cancelledAt: null,
        cancelledByName: null,
        cancelReason: null,
        lastStatusChangedAt: new Date().toISOString(),
        canUndo: true,
        undoExpiresAt: new Date(Date.now() + 600000).toISOString(),
        note: null,
        createdAt: "2026-12-07T12:00:00.000Z",
      },
    ],
    periodBreakdown: {
      period: "today",
      from: "2026-12-07T00:00:00.000Z",
      to: "2026-12-07T23:59:59.999Z",
      cashInShopStartPence: 0,
      salesPence: 16950,
      refundsPence: 0,
      paidInPence: 20000,
      paidOutPence: 0,
      differencesPence: 0,
      verifiedHandoversPence: 0,
      cashInShopEndPence: 66950,
      computedEndPence: 66950,
      balanced: true,
    },
    teamMembers: [
      {
        id: "owner-1",
        name: "Muhammad Majid",
        role: "shopkeeper",
        jobRole: "Owner",
        isOwnerOrManager: true,
        hasPin: true,
        lockedUntil: null,
      },
      {
        id: "staff-1",
        name: "Saleem Khan",
        role: "staff",
        jobRole: "Sales Executive",
        isOwnerOrManager: false,
        hasPin: true,
        lockedUntil: null,
      },
    ],
    permissions: {
      actorId: "owner-1",
      actorName: "Muhammad Majid",
      role: "shopkeeper",
      jobRole: "Owner",
      isOwnerOrManager: true,
      canVerifyHandover: true,
      canMarkBanked: true,
      canReopenDay: true,
      canViewAllShops: true,
      canReverseMovement: true,
      canCancelHandover: true,
    },
    ...overrides,
  };
}

describe("Cash Management Web Ledger", () => {
  test("pence formatting, parsing, and £5.00 count difference threshold", () => {
    expect(formatPence(36950, "£")).toBe("£369.50");
    expect(formatPence(-500, "£")).toBe("-£5.00");
    expect(formatPence(500, "£", { signed: true })).toBe("+£5.00");
    expect(parseAmountToPence("169.50")).toBe(16950);

    // Count £364.50 vs £369.50 => short £5.00 -> NO reason required
    expect(isCountDifferenceReasonRequired(-500, 500)).toBe(false);
    // Count £364.00 vs £369.50 => short £5.50 -> reason REQUIRED
    expect(isCountDifferenceReasonRequired(-550, 500)).toBe(true);
  });

  test("split checkout payment validates and nets change against cash portion", () => {
    const res = validateCheckoutPayment(
      {
        method: "split",
        amountReceived: "100.00",
        cashAmount: "40.00",
        cardAmount: "60.00",
        cardholderName: "",
        cardLastFour: "4242",
        bankName: "",
        accountLastFour: "",
        transactionReference: "AUTH-998",
        amountPaid: "0.00",
        dueDate: "",
        notes: "",
      },
      95.0,
    );

    expect(res.error).toBeUndefined();
    expect(res.payment?.method).toBe("split");
    expect(res.payment?.details.cashAmount).toBe(35); // £40 cash given - £5 change = £35 into drawer
    expect(res.payment?.details.cardAmount).toBe(60);
  });

  test("staff view hides Verify button on orange handover while owner sees Verify / Query", () => {
    const staffSummary = makeSummary({
      permissions: {
        actorId: "staff-1",
        actorName: "Saleem Khan",
        role: "staff",
        jobRole: "Sales Executive",
        isOwnerOrManager: false,
        canVerifyHandover: false,
        canMarkBanked: false,
        canReopenDay: false,
        canViewAllShops: false,
        canReverseMovement: false,
        canCancelHandover: false,
      },
    });

    const { rerender } = render(
      <OwnerManagerCashTab
        summary={staffSummary}
        auditLogs={[]}
        onOpenNewHandover={jest.fn()}
        onOpenHandOverHeld={jest.fn()}
        onOpenVerify={jest.fn()}
        onOpenBank={jest.fn()}
        onCancelHeld={jest.fn()}
        onUndo={jest.fn()}
        onResolveQuery={jest.fn()}
        isMutating={false}
      />,
    );

    expect(screen.getAllByText(/Not verified yet/i).length).toBeGreaterThan(0);
    expect(
      screen.queryByRole("button", { name: /Verify \/ Query/i }),
    ).toBeNull();

    const ownerSummary = makeSummary();
    rerender(
      <OwnerManagerCashTab
        summary={ownerSummary}
        auditLogs={[]}
        onOpenNewHandover={jest.fn()}
        onOpenHandOverHeld={jest.fn()}
        onOpenVerify={jest.fn()}
        onOpenBank={jest.fn()}
        onCancelHeld={jest.fn()}
        onUndo={jest.fn()}
        onResolveQuery={jest.fn()}
        isMutating={false}
      />,
    );

    expect(
      screen.getByRole("button", { name: /Verify \/ Query/i }),
    ).toBeInTheDocument();
  });

  test("CloseDayTab calculates handover from counted minus float and enforces > £5.00 reason", () => {
    const summary = makeSummary();
    render(
      <CloseDayTab
        summary={summary}
        onCloseDay={jest.fn()}
        onReopenDay={jest.fn()}
        onOpenDayModal={jest.fn()}
        isSubmitting={false}
      />,
    );

    expect(screen.getByText("£169.50")).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: /Enter total directly/i }),
    );
    const countedInput = screen.getByDisplayValue("369.50");

    fireEvent.change(countedInput, { target: { value: "364.50" } });
    expect(screen.getByText(/Within shop threshold/i)).toBeInTheDocument();

    fireEvent.change(countedInput, { target: { value: "364.00" } });
    expect(
      screen.getByText(/Reason required: difference exceeds/i),
    ).toBeInTheDocument();
  });

  test("VerifyHandoverModal blocks staff and allows owner to untick I received to query", () => {
    const summary = makeSummary();
    const handover = summary.handovers[0];

    const { rerender } = render(
      <VerifyHandoverModal
        open
        onClose={jest.fn()}
        handover={handover}
        currencySymbol="£"
        teamMembers={summary.teamMembers}
        actorId="staff-1"
        isOwnerOrManager={false}
        isSubmitting={false}
        onVerify={jest.fn()}
        onQuery={jest.fn()}
      />,
    );

    expect(
      screen.getByText(/Staff accounts cannot verify handovers/i),
    ).toBeInTheDocument();

    rerender(
      <VerifyHandoverModal
        open
        onClose={jest.fn()}
        handover={handover}
        currencySymbol="£"
        teamMembers={summary.teamMembers}
        actorId="owner-1"
        isOwnerOrManager
        isSubmitting={false}
        onVerify={jest.fn()}
        onQuery={jest.fn()}
      />,
    );

    const checkbox = screen.getByRole("checkbox");
    expect(checkbox).toBeChecked();
    fireEvent.click(checkbox);
    expect(
      screen.getByRole("button", { name: /Untick & raise query/i }),
    ).toBeInTheDocument();
  });

  test("AllShopsTab single shop row matches Total row to the penny", () => {
    const summary = makeSummary();
    const allShops: AllShopsCashResponse = {
      shops: [
        {
          shop: summary.shop,
          isDayOpen: true,
          activeDay: summary.activeDay,
          lastClosedDay: null,
          balances: summary.balances,
          todayFlows: summary.todayFlows,
          counts: summary.counts,
        },
      ],
      totals: {
        expectedInDrawerPence: summary.balances.expectedInDrawerPence,
        heldForOwnerPence: summary.balances.heldForOwnerPence,
        notVerifiedPence: summary.balances.notVerifiedPence,
        cashInShopNowPence: summary.balances.cashInShopNowPence,
        withOwnerNotBankedPence: summary.balances.withOwnerNotBankedPence,
        bankedTotalPence: summary.balances.bankedTotalPence,
        todaySalesPence: summary.todayFlows.cashSalesPence,
        todayRefundsPence: summary.todayFlows.cashRefundsPence,
        todayPaidInPence: summary.todayFlows.paidInPence,
        todayPaidOutPence: summary.todayFlows.paidOutPence,
        cardSalesTodayPence: summary.todayFlows.cardSalesPence,
        openShopsCount: 1,
        pendingVerificationCount: 1,
        expectedInDrawer: summary.balances.expectedInDrawer,
        heldForOwner: summary.balances.heldForOwner,
        notVerified: summary.balances.notVerified,
        cashInShopNow: summary.balances.cashInShopNow,
        withOwnerNotBanked: summary.balances.withOwnerNotBanked,
        bankedTotal: summary.balances.bankedTotal,
        todaySales: summary.todayFlows.cashSales,
        todayRefunds: summary.todayFlows.cashRefunds,
        todayPaidIn: summary.todayFlows.paidIn,
        todayPaidOut: summary.todayFlows.paidOut,
        cardSalesToday: summary.todayFlows.cardSales,
      },
    };

    render(
      <AllShopsTab
        data={allShops}
        isLoading={false}
        period="today"
        onChangePeriod={jest.fn()}
        onSelectShop={jest.fn()}
      />,
    );

    expect(screen.getByText("Total (1 shop)")).toBeInTheDocument();
    expect(screen.getAllByText("£369.50")).toHaveLength(2);
    expect(screen.getAllByText("£669.50")).toHaveLength(2);
  });
});
