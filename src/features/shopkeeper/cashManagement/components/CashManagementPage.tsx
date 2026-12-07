"use client";

import React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { HandCoins, KeyRound, Lock, Plus } from "lucide-react";
import { useShop } from "@/features/shopkeeper/shop/store/shop.store";
import {
  useAllShopsCashSummary,
  useCashAuditLogs,
  useCashMutations,
  useCashSummary,
} from "../hooks/useCashManagement";
import type {
  CashPeriodFilter,
  CashTabKey,
  OwnerHandoverDto,
} from "../types/cashManagement.types";
import { TodaysDrawerTab } from "./TodaysDrawerTab";
import { OwnerManagerCashTab } from "./OwnerManagerCashTab";
import { CloseDayTab } from "./CloseDayTab";
import { AllShopsTab } from "./AllShopsTab";
import { CashInOutModal } from "./CashInOutModal";
import { OpenDayModal } from "./OpenDayModal";
import { HandoverModal } from "./HandoverModal";
import { VerifyHandoverModal } from "./VerifyHandoverModal";
import { MarkBankedModal } from "./MarkBankedModal";
import { SetPinModal } from "./SetPinModal";

const VALID_TABS: CashTabKey[] = ["today", "owner", "close", "shops"];

/**
 * Main web portal page for Cash Management.
 * Every pound/unit in or out of the drawer is an immutable movement line;
 * every total displayed is summed from those lines.
 */
export default function CashManagementPage() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { activeShopId, setActiveShop } = useShop();

  const rawTab = (searchParams.get("tab") || "today") as CashTabKey;
  const activeTab: CashTabKey = VALID_TABS.includes(rawTab) ? rawTab : "today";
  const paramHandoverId = searchParams.get("handoverId");
  const paramMovementId = searchParams.get("movementId");
  const paramInvoiceId = searchParams.get("invoiceId");

  const [period, setPeriod] = React.useState<CashPeriodFilter>("today");
  const [customFrom, setCustomFrom] = React.useState("");
  const [customTo, setCustomTo] = React.useState("");

  const [showCashInOut, setShowCashInOut] = React.useState(false);
  const [showOpenDay, setShowOpenDay] = React.useState(false);
  const [showPinModal, setShowPinModal] = React.useState(false);
  const [handoverModalState, setHandoverModalState] = React.useState<{
    open: boolean;
    existing: OwnerHandoverDto | null;
  }>({ open: false, existing: null });
  const [verifyTarget, setVerifyTarget] =
    React.useState<OwnerHandoverDto | null>(null);
  const [bankTarget, setBankTarget] = React.useState<OwnerHandoverDto | null>(
    null,
  );

  const summaryQuery = useCashSummary({
    shopId: activeShopId,
    period,
    from: period === "custom" ? customFrom : undefined,
    to: period === "custom" ? customTo : undefined,
  });

  const summary = summaryQuery.data;
  const canViewAllShops = Boolean(summary?.permissions?.canViewAllShops);

  const effectiveTab: CashTabKey =
    activeTab === "shops" && summary && !canViewAllShops ? "today" : activeTab;

  const allShopsQuery = useAllShopsCashSummary({
    period,
    from: period === "custom" ? customFrom : undefined,
    to: period === "custom" ? customTo : undefined,
    enabled: effectiveTab === "shops" && canViewAllShops,
  });

  const auditQuery = useCashAuditLogs(
    activeShopId,
    effectiveTab === "owner" && Boolean(summary),
  );

  const mutations = useCashMutations();

  const navigateTab = React.useCallback(
    (nextTab: CashTabKey, extra?: Record<string, string | null>) => {
      const next = new URLSearchParams(searchParams.toString());
      next.set("tab", nextTab);
      if (extra) {
        for (const [k, v] of Object.entries(extra)) {
          if (v) next.set(k, v);
          else next.delete(k);
        }
      }
      router.replace(`${pathname}?${next.toString()}`, { scroll: false });
    },
    [pathname, router, searchParams],
  );

  // Derive deep-link target without setState-in-effect when arriving from notification
  const deepLinkVerifyTarget = React.useMemo(() => {
    if (
      !summary ||
      !paramHandoverId ||
      !summary.permissions.canVerifyHandover
    ) {
      return null;
    }
    return (
      summary.handovers.find(
        (h) => h.id === paramHandoverId && h.status === "handed_over",
      ) || null
    );
  }, [summary, paramHandoverId]);

  const activeVerifyTarget = verifyTarget ?? deepLinkVerifyTarget;

  if (summaryQuery.isLoading || !summary) {
    return (
      <div className="p-6 max-w-7xl mx-auto">
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          Loading cash ledger...
        </div>
      </div>
    );
  }

  const badgeCount =
    (summary.counts.heldCount || 0) + (summary.counts.notVerifiedCount || 0);
  const sym = summary.shop.currencySymbol || "£";
  const unitName = sym === "£" ? "pound" : "unit";

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6">
      {/* Page Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <div className="text-xs font-medium text-slate-500">
            Payment <span className="mx-1">›</span>
            <span className="text-emerald-700 font-semibold">
              Cash management
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
            Cash management
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Every {unitName} in or out of the drawer is one line. Every total on
            this page is a sum of those lines.
          </p>
        </div>

        {/* Three primary actions (+ subtle Cash PIN button) */}
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setShowPinModal(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-600 hover:bg-slate-50"
            title="Set 4-digit Cash PIN"
          >
            <KeyRound className="w-3.5 h-3.5 text-slate-500" />
            Cash PIN
          </button>

          <button
            type="button"
            onClick={() => setShowCashInOut(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-800 hover:bg-slate-50 shadow-xs"
          >
            <Plus className="w-4 h-4 text-emerald-600" />
            Cash in / out
          </button>

          <button
            type="button"
            onClick={() =>
              setHandoverModalState({ open: true, existing: null })
            }
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-800 hover:bg-slate-50 shadow-xs"
          >
            <HandCoins className="w-4 h-4 text-indigo-600" />
            Hand cash to owner/manager
          </button>

          <button
            type="button"
            onClick={() => {
              if (!summary.isDayOpen) {
                setShowOpenDay(true);
              } else {
                navigateTab("close");
              }
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 shadow-xs"
          >
            <Lock className="w-4 h-4" />
            {summary.isDayOpen ? "Close day" : "Open day"}
          </button>
        </div>
      </div>

      {/* Navigation tabs */}
      <div className="border-b border-slate-200 flex items-center gap-6 overflow-x-auto">
        <button
          type="button"
          onClick={() => navigateTab("today")}
          className={`pb-3 text-sm font-semibold whitespace-nowrap border-b-2 transition ${
            effectiveTab === "today"
              ? "border-emerald-600 text-slate-900"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          Today&apos;s drawer
        </button>

        <button
          type="button"
          onClick={() => navigateTab("owner")}
          className={`pb-3 text-sm font-semibold whitespace-nowrap border-b-2 transition inline-flex items-center gap-2 ${
            effectiveTab === "owner"
              ? "border-emerald-600 text-slate-900"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <span>Owner/manager cash</span>
          {badgeCount > 0 && (
            <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-xs font-bold">
              {badgeCount}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => navigateTab("close")}
          className={`pb-3 text-sm font-semibold whitespace-nowrap border-b-2 transition ${
            effectiveTab === "close"
              ? "border-emerald-600 text-slate-900"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          Close day
        </button>

        {canViewAllShops && (
          <button
            type="button"
            onClick={() => navigateTab("shops")}
            className={`pb-3 text-sm font-semibold whitespace-nowrap border-b-2 transition ${
              effectiveTab === "shops"
                ? "border-emerald-600 text-slate-900"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            All shops
          </button>
        )}
      </div>

      {/* Active tab panel */}
      {effectiveTab === "today" && (
        <TodaysDrawerTab
          summary={summary}
          period={period}
          onChangePeriod={setPeriod}
          customFrom={customFrom}
          customTo={customTo}
          onChangeCustomRange={(f, t) => {
            setCustomFrom(f);
            setCustomTo(t);
          }}
          highlightedMovementId={paramMovementId}
          highlightedInvoiceId={paramInvoiceId}
          onOpenDayModal={() => setShowOpenDay(true)}
          onOpenCashInOut={() => setShowCashInOut(true)}
          onReverseMovement={mutations.reverseMovement}
          isReversing={mutations.isReversingMovement}
          onGoToHandoverTab={(hid) =>
            navigateTab("owner", { handoverId: hid || null })
          }
        />
      )}

      {effectiveTab === "owner" && (
        <OwnerManagerCashTab
          summary={summary}
          auditLogs={auditQuery.data || []}
          highlightedHandoverId={paramHandoverId}
          onOpenNewHandover={() =>
            setHandoverModalState({ open: true, existing: null })
          }
          onOpenHandOverHeld={(h) =>
            setHandoverModalState({ open: true, existing: h })
          }
          onOpenVerify={(h) => setVerifyTarget(h)}
          onOpenBank={(h) => setBankTarget(h)}
          onCancelHeld={mutations.cancelHandover}
          onUndo={mutations.undoHandover}
          onResolveQuery={mutations.resolveQuery}
          isMutating={
            mutations.isCancellingHandover ||
            mutations.isUndoingHandover ||
            mutations.isResolvingQuery
          }
        />
      )}

      {effectiveTab === "close" && (
        <CloseDayTab
          summary={summary}
          onCloseDay={(payload) =>
            mutations.closeDay({
              shopId: summary.shop.id,
              ...payload,
            })
          }
          onReopenDay={mutations.reopenDay}
          onOpenDayModal={() => setShowOpenDay(true)}
          isSubmitting={mutations.isClosingDay || mutations.isReopeningDay}
        />
      )}

      {effectiveTab === "shops" && canViewAllShops && (
        <AllShopsTab
          data={allShopsQuery.data}
          isLoading={allShopsQuery.isLoading}
          period={period}
          onChangePeriod={setPeriod}
          onSelectShop={(selectedShopId) => {
            setActiveShop(selectedShopId);
            navigateTab("today");
          }}
        />
      )}

      {/* Modals */}
      <CashInOutModal
        open={showCashInOut}
        onClose={() => setShowCashInOut(false)}
        currencySymbol={sym}
        expectedInDrawerPence={summary.balances.expectedInDrawerPence}
        isDayOpen={summary.isDayOpen}
        isSubmitting={mutations.isAddingMovement}
        onSubmit={(payload) =>
          mutations.addMovement({ shopId: summary.shop.id, ...payload })
        }
        onOpenDayFirst={() => setShowOpenDay(true)}
      />

      <OpenDayModal
        open={showOpenDay}
        onClose={() => setShowOpenDay(false)}
        currency={summary.shop.currency}
        currencySymbol={sym}
        defaultFloatPence={summary.shop.defaultFloatPence ?? 20000}
        lastClosedDay={summary.lastClosedDay}
        teamMembers={summary.teamMembers}
        defaultActorId={summary.permissions.actorId}
        isSubmitting={mutations.isOpeningDay}
        onSubmit={(payload) =>
          mutations.openDay({ shopId: summary.shop.id, ...payload })
        }
      />

      <HandoverModal
        open={handoverModalState.open}
        onClose={() => setHandoverModalState({ open: false, existing: null })}
        existingHandover={handoverModalState.existing}
        currencySymbol={sym}
        expectedInDrawerPence={summary.balances.expectedInDrawerPence}
        isDayOpen={summary.isDayOpen}
        teamMembers={summary.teamMembers}
        defaultActorId={summary.permissions.actorId}
        isSubmitting={mutations.isCreatingHandover || mutations.isHandingOver}
        onCreateHandover={(payload) =>
          mutations.createHandover({ shopId: summary.shop.id, ...payload })
        }
        onHandOverHeld={mutations.handOverHeld}
      />

      <VerifyHandoverModal
        open={Boolean(activeVerifyTarget)}
        onClose={() => {
          setVerifyTarget(null);
          if (paramHandoverId) {
            navigateTab(effectiveTab, { handoverId: null });
          }
        }}
        handover={activeVerifyTarget}
        currencySymbol={sym}
        teamMembers={summary.teamMembers}
        actorId={summary.permissions.actorId}
        isOwnerOrManager={summary.permissions.canVerifyHandover}
        isSubmitting={
          mutations.isVerifyingHandover || mutations.isQueryingHandover
        }
        onVerify={mutations.verifyHandover}
        onQuery={mutations.queryHandover}
      />

      <MarkBankedModal
        open={Boolean(bankTarget)}
        onClose={() => setBankTarget(null)}
        handover={bankTarget}
        currencySymbol={sym}
        isSubmitting={mutations.isBankingHandover}
        onSubmit={mutations.bankHandover}
      />

      <SetPinModal
        open={showPinModal}
        onClose={() => setShowPinModal(false)}
        teamMembers={summary.teamMembers}
        actorId={summary.permissions.actorId}
        isOwnerOrManager={summary.permissions.isOwnerOrManager}
        isSubmitting={mutations.isSettingPin}
        onSubmit={mutations.setCashPin}
      />
    </div>
  );
}
