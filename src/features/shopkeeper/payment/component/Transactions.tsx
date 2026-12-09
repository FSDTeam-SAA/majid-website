/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { useMyProfile } from "@/features/shopkeeper/settings/hooks/useSettings";
import { useMyInvoiceHistory } from "@/features/shopkeeper/inventory/hooks/useInventory";
import { useShop } from "@/features/shopkeeper/shop/store/shop.store";
import { getCashTransactionsSummary } from "@/features/shopkeeper/cashManagement/api/cashManagement.api";
import { formatHandoverStatusLabel } from "@/features/shopkeeper/cashManagement/types/cashManagement.types";
import { useCurrency } from "@/hooks/useCurrency";
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Loader2,
  Search,
  RotateCcw,
  FileText,
  Download,
  Calendar,
  CreditCard,
  Banknote,
  Package,
  ExternalLink,
  Clock,
  CheckCircle2,
  HandCoins,
} from "lucide-react";
import ReturnInvoiceModal from "@/features/shopkeeper/checkout/component/ReturnInvoiceModal";
import { pdf } from "@react-pdf/renderer";
import CheckoutInvoicePDF from "@/features/shopkeeper/checkout/component/CheckoutInvoicePDF";
import { getShopkeeperDisplayName } from "@/components/shared/shopkeeper/profile-utils";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import ScorePlusButton from "./ScorePlusButton";
import ScoreReviewStatusBadge from "./ScoreReviewStatusBadge";
import ReviewRequestPreviewModal from "./ReviewRequestPreviewModal";
import ReviewStatusDetailsModal from "./ReviewStatusDetailsModal";
import AddCustomerDetailsModal from "./AddCustomerDetailsModal";

export default function Transactions() {
  const { data: profileData } = useMyProfile();
  const shopkeeper = profileData?.data;
  const shopkeeperId = shopkeeper?._id;

  const [searchQuery, setSearchQuery] = useState("");
  const [timeFilter, setTimeFilter] = useState<"all" | "today" | "yesterday">(
    "all",
  );
  const {
    data: response,
    isLoading,
    refetch,
  } = useMyInvoiceHistory(shopkeeperId || "", !!shopkeeperId);
  const { formatCurrency, currency } = useCurrency();

  const [isReturnModalOpen, setIsReturnModalOpen] = useState(false);
  const [selectedReturnInvoice, setSelectedReturnInvoice] = useState<
    any | null
  >(null);

  // Score+ Review and Transaction Details States
  const [selectedInvoiceForReview, setSelectedInvoiceForReview] = useState<
    any | null
  >(null);
  const [isPreviewModalOpen, setIsPreviewModalOpen] = useState(false);

  const [selectedInvoiceForDetails, setSelectedInvoiceForDetails] = useState<
    any | null
  >(null);
  const [isStatusModalOpen, setIsStatusModalOpen] = useState(false);

  const [selectedInvoiceForCustomer, setSelectedInvoiceForCustomer] = useState<
    any | null
  >(null);
  const [isAddCustomerModalOpen, setIsAddCustomerModalOpen] = useState(false);

  const shopName =
    shopkeeper?.shopName ||
    (shopkeeper?.firstName
      ? `${shopkeeper.firstName} ${shopkeeper.lastName || ""}`.trim()
      : "") ||
    getShopkeeperDisplayName(shopkeeper) ||
    "Mobile Kit Distribution";

  const invoices = useMemo(() => response?.data || [], [response]);
  const { activeShopId } = useShop();

  const { data: cashTxSummary } = useQuery({
    queryKey: ["cash-management-transactions", activeShopId || "default"],
    queryFn: () => getCashTransactionsSummary(activeShopId),
    enabled: Boolean(shopkeeperId),
    staleTime: 1000 * 20,
  });

  const combinedRows = useMemo(() => {
    const invoiceEntries = invoices.map((inv: any) => {
      const rawDate =
        inv.createdAt || inv.issueDate || inv.date || inv.updatedAt;
      const parsedTime = rawDate ? new Date(rawDate).getTime() : 0;
      return {
        kind: "invoice" as const,
        id: inv._id,
        sortTime: Number.isNaN(parsedTime) ? 0 : parsedTime,
        createdAt: rawDate,
        inv,
      };
    });

    const handoverEntries = (cashTxSummary?.handovers || [])
      .filter((h) => h.status !== "cancelled")
      .map((h) => {
        const parsedTime = h.createdAt ? new Date(h.createdAt).getTime() : 0;
        return {
          kind: "handover" as const,
          id: `handover-${h.id}`,
          sortTime: Number.isNaN(parsedTime) ? 0 : parsedTime,
          createdAt: h.createdAt,
          h,
        };
      });

    let result = [...invoiceEntries, ...handoverEntries].sort(
      (a, b) => b.sortTime - a.sortTime,
    );

    if (timeFilter !== "all") {
      const todayStart = new Date();
      todayStart.setHours(0, 0, 0, 0);

      const tomorrowStart = new Date(todayStart);
      tomorrowStart.setDate(tomorrowStart.getDate() + 1);

      const yesterdayStart = new Date(todayStart);
      yesterdayStart.setDate(yesterdayStart.getDate() - 1);

      result = result.filter((entry) => {
        if (!entry.createdAt) return false;
        const entryTime = new Date(entry.createdAt).getTime();
        if (Number.isNaN(entryTime)) return false;

        if (timeFilter === "today") {
          return (
            entryTime >= todayStart.getTime() &&
            entryTime < tomorrowStart.getTime()
          );
        }
        if (timeFilter === "yesterday") {
          return (
            entryTime >= yesterdayStart.getTime() &&
            entryTime < todayStart.getTime()
          );
        }
        return true;
      });
    }

    const q = searchQuery.toLowerCase().trim();
    if (!q) return result;

    return result.filter((entry) => {
      if (entry.kind === "handover") {
        const h = entry.h;
        return [
          h.handoverCode,
          h.heldByStaffName,
          h.handedOverByName,
          h.handedToName,
          "owner/manager handover",
          "cash",
          formatHandoverStatusLabel(h.status),
        ]
          .filter(Boolean)
          .some((val) => String(val).toLowerCase().includes(q));
      }
      const inv = entry.inv;
      const c = inv.customerInfo || {};
      const name = `${c.firstName || ""} ${c.lastName || ""}`;
      return [inv._id, inv.invoiceNumber, inv.paymentMethod, name]
        .filter(Boolean)
        .some((val) => String(val).toLowerCase().includes(q));
    });
  }, [invoices, cashTxSummary, searchQuery, timeFilter]);

  const handleGenerateReceipt = async (transaction: any) => {
    try {
      const mappedCart =
        transaction.lineItems?.map((item: any) => ({
          id: item.itemId?._id || item._id,
          name: item.name || item.itemId?.itemName,
          price: Number(item.itemId?.expectedPrice || item.price || 0),
          qty: item.quantity || 1,
          quantity: item.quantity || 1,
          image: item.itemId?.image?.url,
          imeiNumber: item.imeiNumber || item.itemId?.imeiNumber,
          serialNumber: item.serialNumber || item.itemId?.serialNumber,
          upcEan: item.upcEan || item.itemId?.sku,
          units: item.units || item.itemId?.units,
          isDevice: Boolean(
            item.imeiNumber ||
            item.serialNumber ||
            item.upcEan ||
            item.itemId?.imeiNumber ||
            item.itemId?.serialNumber ||
            item.itemId?.units?.length,
          ),
          type: "product",
        })) || [];

      if (mappedCart.length === 0 && transaction.itemsIds?.length) {
        transaction.itemsIds.forEach((item: any) => {
          mappedCart.push({
            id: item._id,
            name: item.itemName,
            price: Number(item.expectedPrice || 0),
            qty: 1,
            quantity: 1,
            image: item.image?.url,
            imeiNumber: item.imeiNumber,
            serialNumber: item.serialNumber,
            upcEan: item.sku,
            units: item.units,
            isDevice: Boolean(
              item.imeiNumber ||
              item.serialNumber ||
              item.sku ||
              item.units?.length,
            ),
            type: "product",
          });
        });
      }

      const total = Number(transaction.totalAmount || 0);
      const amountPaid = Number(transaction.amountPaid || 0);
      const due = Number(transaction.dueAmount || 0);

      const doc = (
        <CheckoutInvoicePDF
          cartItems={mappedCart}
          invoiceNumber={
            transaction.invoiceNumber ||
            transaction._id?.slice(-8).toUpperCase()
          }
          subtotal={total}
          tax={Number(transaction.tax || 0)}
          total={total}
          shopkeeper={shopkeeper}
          customer={transaction.customerInfo}
          paymentMethod={transaction.paymentMethod || "cash"}
          payment={{
            amountPaid,
            dueAmount: due,
            method: transaction.paymentMethod || "cash",
            status: transaction.paymentStatus || "paid",
            details: transaction.paymentDetails || {},
          }}
          currency={transaction.currency || currency}
        />
      );

      const blob = await pdf(doc).toBlob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `receipt_${transaction._id}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);

      toast.success("Receipt generated successfully");
    } catch (error) {
      console.error(error);
      toast.error("Failed to generate receipt");
    }
  };

  const getPaymentIcon = (method: string) => {
    const m = (method || "").toLowerCase();
    if (m === "card" || m === "stripe" || m.includes("ryft")) {
      return <CreditCard className="w-5 h-5 text-indigo-500" />;
    }
    return <Banknote className="w-5 h-5 text-emerald-500" />;
  };

  const getPaymentText = (method: string) => {
    const m = (method || "").toLowerCase();
    if (m === "split") {
      return "Split (Cash + Card)";
    }
    if (m === "card" || m === "stripe" || m.includes("ryft")) {
      return "Card";
    }
    return "Cash";
  };

  return (
    <div className="p-4 md:p-8 space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-1">
        <h1 className="text-3xl font-black tracking-tight text-foreground">
          {getShopkeeperDisplayName(shopkeeper) || "Transactions"}
        </h1>
        <p className="text-sm font-medium text-muted-foreground">
          View and manage your checkout transactions.
        </p>
      </div>

      <Card className="rounded-[28px] border p-0 border-border bg-card overflow-hidden shadow-sm">
        <CardHeader className="bg-surface border-b border-border/60 py-5 px-4 sm:px-6">
          <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 w-full xl:w-auto">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-primary" />
                <CardTitle className="text-lg font-bold">
                  Transactions History
                </CardTitle>
                <span className="text-xs font-black text-muted-foreground bg-background border border-border px-3 py-1.5 rounded-full uppercase tracking-wider ml-2 whitespace-nowrap">
                  Total: {combinedRows.length}
                </span>
              </div>

              {/* Time Filters */}
              <div className="relative z-10 flex bg-slate-100 p-1 rounded-xl w-full sm:w-auto overflow-x-auto hide-scrollbar">
                <button
                  type="button"
                  onClick={() => setTimeFilter("all")}
                  className={`flex-1 sm:flex-none px-4 py-1.5 text-xs font-bold rounded-lg transition-all whitespace-nowrap cursor-pointer ${timeFilter === "all" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-700"}`}
                >
                  All Time
                </button>
                <button
                  type="button"
                  onClick={() => setTimeFilter("today")}
                  className={`flex-1 sm:flex-none px-4 py-1.5 text-xs font-bold rounded-lg transition-all whitespace-nowrap cursor-pointer ${timeFilter === "today" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-700"}`}
                >
                  Today
                </button>
                <button
                  type="button"
                  onClick={() => setTimeFilter("yesterday")}
                  className={`flex-1 sm:flex-none px-4 py-1.5 text-xs font-bold rounded-lg transition-all whitespace-nowrap cursor-pointer ${timeFilter === "yesterday" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-700"}`}
                >
                  Yesterday
                </button>
              </div>
            </div>

            <div className="relative w-full xl:w-72 shrink-0">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search transactions..."
                className="pl-9 rounded-xl border-border bg-background h-10 w-full"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto max-w-[100vw]">
            <Table className="min-w-[800px]">
              <TableHeader className="bg-surface">
                <TableRow className="hover:bg-transparent">
                  <th className="px-6 py-4 text-xs font-black uppercase tracking-wider text-muted-foreground text-left whitespace-nowrap">
                    Payment Method
                  </th>
                  <th className="px-6 py-4 text-xs font-black uppercase tracking-wider text-muted-foreground text-left whitespace-nowrap">
                    Invoice ID
                  </th>
                  <th className="px-6 py-4 text-xs font-black uppercase tracking-wider text-muted-foreground text-left whitespace-nowrap">
                    Customer
                  </th>
                  <th className="px-6 py-4 text-xs font-black uppercase tracking-wider text-muted-foreground text-left whitespace-nowrap">
                    Score+
                  </th>
                  <th className="px-6 py-4 text-xs font-black uppercase tracking-wider text-muted-foreground text-left whitespace-nowrap">
                    Generation Date
                  </th>
                  <th className="px-6 py-4 text-xs font-black uppercase tracking-wider text-muted-foreground text-left whitespace-nowrap">
                    Amount
                  </th>
                  <th className="px-6 py-4 text-xs font-black uppercase tracking-wider text-muted-foreground text-right whitespace-nowrap">
                    Actions
                  </th>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <td colSpan={7} className="h-40 text-center">
                      <div className="flex flex-col items-center justify-center gap-2">
                        <Loader2 className="h-8 w-8 animate-spin text-primary" />
                        <span className="text-sm font-medium text-muted-foreground">
                          Loading transactions...
                        </span>
                      </div>
                    </td>
                  </TableRow>
                ) : combinedRows.length === 0 ? (
                  <TableRow>
                    <td colSpan={7} className="h-40 text-center">
                      <div className="flex flex-col items-center justify-center text-center">
                        <FileText className="mb-3 h-9 w-9 text-slate-300" />
                        <p className="text-sm font-black text-slate-700">
                          No transactions found
                        </p>
                        <p className="mt-1 max-w-xs text-xs font-medium text-slate-500">
                          Try adjusting your search criteria
                        </p>
                      </div>
                    </td>
                  </TableRow>
                ) : (
                  combinedRows.map((entry) => {
                    if (entry.kind === "handover") {
                      const h = entry.h;
                      const formattedHandoverDate = new Date(
                        h.createdAt,
                      ).toLocaleDateString("en-US", {
                        year: "numeric",
                        month: "short",
                        day: "numeric",
                        hour: "numeric",
                        minute: "2-digit",
                      });
                      const isNotVerified =
                        h.status === "handed_over" || h.queried;
                      const isVerified =
                        h.status === "verified" || h.status === "banked";

                      return (
                        <TableRow
                          key={entry.id}
                          className={`transition-all group border-b border-border/50 ${
                            isNotVerified
                              ? "bg-orange-50/40 hover:bg-orange-50/70"
                              : "hover:bg-slate-50/40"
                          }`}
                        >
                          <TableCell className="px-6 py-5 whitespace-nowrap">
                            <div className="flex items-center gap-2">
                              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-50 border border-slate-100 shadow-sm shrink-0">
                                <HandCoins className="w-5 h-5 text-orange-600" />
                              </div>
                              <div className="flex flex-col">
                                <span className="text-sm font-bold text-foreground">
                                  Cash
                                </span>
                                <span className="text-[10px] font-bold text-orange-700 uppercase tracking-wider">
                                  Owner/manager handover
                                </span>
                              </div>
                            </div>
                          </TableCell>

                          <TableCell className="px-6 py-5 font-bold text-slate-600 font-mono text-xs whitespace-nowrap">
                            {h.handoverCode}
                          </TableCell>

                          <TableCell className="px-6 py-5 whitespace-nowrap">
                            <div className="text-sm font-bold text-foreground">
                              {h.status === "held"
                                ? `Held by ${h.heldByStaffName}`
                                : `${h.handedOverByName || h.heldByStaffName} → ${h.handedToName || "Owner/manager"}`}
                            </div>
                          </TableCell>

                          <TableCell className="px-6 py-5 whitespace-nowrap">
                            {isNotVerified ? (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-orange-100 text-orange-800 text-xs font-bold">
                                <Clock className="w-3.5 h-3.5" />
                                Not verified yet
                              </span>
                            ) : isVerified ? (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                Verified
                                {h.status === "banked" ? " · Banked" : ""}
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-semibold">
                                Held in shop
                              </span>
                            )}
                          </TableCell>

                          <TableCell className="px-6 py-5 text-muted-foreground font-bold text-sm whitespace-nowrap">
                            <span className="flex items-center gap-1.5">
                              <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                              {formattedHandoverDate}
                            </span>
                          </TableCell>

                          <TableCell className="px-6 py-5 whitespace-nowrap">
                            <span className="text-[16px] font-black tracking-tight text-slate-900">
                              {formatCurrency(
                                Number(h.amount || 0),
                                cashTxSummary?.shop?.currency || currency,
                              )}
                            </span>
                          </TableCell>

                          <TableCell className="px-6 py-5 text-right whitespace-nowrap">
                            <Link
                              href={`/shopkeeper/payment/cash-management?tab=owner&handoverId=${h.id}`}
                              className={`inline-flex items-center gap-1.5 h-9 px-3 rounded-xl font-bold text-xs transition ${
                                isNotVerified && cashTxSummary?.isOwnerOrManager
                                  ? "bg-orange-600 text-white hover:bg-orange-700"
                                  : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                              }`}
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                              {isNotVerified && cashTxSummary?.isOwnerOrManager
                                ? "Verify handover"
                                : "View handover"}
                            </Link>
                          </TableCell>
                        </TableRow>
                      );
                    }

                    const inv = entry.inv;
                    const formattedDate = new Date(
                      inv.createdAt,
                    ).toLocaleDateString("en-US", {
                      year: "numeric",
                      month: "short",
                      day: "numeric",
                      hour: "numeric",
                      minute: "2-digit",
                    });

                    const isPurchase =
                      String(inv.type || "")
                        .trim()
                        .toLowerCase() === "purchase invoice" ||
                      String(inv.type || "")
                        .trim()
                        .toLowerCase() === "purchase";

                    const resolvedMethod = String(
                      inv.paymentMethod ||
                        inv.paymentType ||
                        inv.customerInfo?.paymentType ||
                        "cash",
                    ).toLowerCase();
                    const mappedMovement =
                      cashTxSummary?.invoiceMovementMap?.[inv._id];
                    const hasCashMovement =
                      Boolean(mappedMovement) ||
                      resolvedMethod === "cash" ||
                      resolvedMethod === "split";
                    const cashDrawerHref = mappedMovement
                      ? `/shopkeeper/payment/cash-management?tab=today&movementId=${mappedMovement.movementId}`
                      : `/shopkeeper/payment/cash-management?tab=today&invoiceId=${inv._id}`;

                    return (
                      <TableRow
                        key={inv._id}
                        className="transition-all hover:bg-slate-50/40 group border-b border-border/50"
                      >
                        {/* Payment Method */}
                        <TableCell className="px-6 py-5 whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-50 border border-slate-100 shadow-sm shrink-0">
                              {isPurchase ? (
                                <Package className="w-5 h-5 text-amber-600" />
                              ) : (
                                getPaymentIcon(resolvedMethod)
                              )}
                            </div>
                            <div className="flex flex-col">
                              <span className="text-sm font-bold text-foreground">
                                {getPaymentText(resolvedMethod)}
                              </span>
                              {isPurchase && (
                                <span className="text-[10px] font-bold text-amber-600 dark:text-amber-400 uppercase tracking-wider">
                                  Stock Purchase
                                </span>
                              )}
                              {hasCashMovement && (
                                <Link
                                  href={cashDrawerHref}
                                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 hover:underline mt-0.5"
                                >
                                  View in cash drawer
                                  <ExternalLink className="w-3 h-3" />
                                </Link>
                              )}
                            </div>
                          </div>
                        </TableCell>

                        {/* Invoice ID */}
                        <TableCell className="px-6 py-5 font-bold text-slate-600 font-mono text-xs whitespace-nowrap">
                          {inv.invoiceNumber ||
                            `#INV-${inv._id.slice(-8).toUpperCase()}`}
                        </TableCell>

                        {/* Customer / Supplier */}
                        <TableCell className="px-6 py-5 whitespace-nowrap">
                          <div className="text-sm font-bold text-foreground">
                            {inv.customerInfo?.firstName
                              ? `${inv.customerInfo.firstName} ${inv.customerInfo.lastName || ""}`.trim()
                              : isPurchase
                                ? "Stock Seller"
                                : "Walk-in"}
                          </div>
                        </TableCell>

                        {/* Score+ Review Column */}
                        <TableCell className="px-6 py-5 whitespace-nowrap">
                          {!isPurchase ? (
                            <div className="flex flex-col items-start gap-1 min-w-[150px]">
                              <ScorePlusButton
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (!inv.customerInfo?.firstName) {
                                    setSelectedInvoiceForCustomer(inv);
                                    setIsAddCustomerModalOpen(true);
                                  } else {
                                    setSelectedInvoiceForReview(inv);
                                    setIsPreviewModalOpen(true);
                                  }
                                }}
                              />

                              {/* Secondary line: Add customer details or ScoreReviewStatusBadge */}
                              {!inv.customerInfo?.firstName ? (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setSelectedInvoiceForCustomer(inv);
                                    setIsAddCustomerModalOpen(true);
                                  }}
                                  className="text-xs font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400 hover:underline cursor-pointer pl-0.5 mt-0.5"
                                >
                                  Add customer details
                                </button>
                              ) : (
                                <ScoreReviewStatusBadge
                                  status={inv.scoreReview?.status || "none"}
                                  reviewUrl={
                                    inv.scoreReview?.reviewUrl ||
                                    shopkeeper?.googleReviewPageUrl
                                  }
                                  onClickBadge={(e) => {
                                    e.stopPropagation();
                                    setSelectedInvoiceForDetails(inv);
                                    setIsStatusModalOpen(true);
                                  }}
                                />
                              )}
                            </div>
                          ) : (
                            <span className="text-xs text-muted-foreground font-medium">
                              —
                            </span>
                          )}
                        </TableCell>

                        {/* Generation Date */}
                        <TableCell className="px-6 py-5 text-muted-foreground font-bold text-sm whitespace-nowrap">
                          <span className="flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            {formattedDate}
                          </span>
                        </TableCell>

                        {/* Amount */}
                        <TableCell className="px-6 py-5 whitespace-nowrap">
                          <span
                            className={`text-[16px] font-black tracking-tight ${
                              isPurchase
                                ? "text-rose-600 dark:text-rose-400"
                                : "text-emerald-600 dark:text-emerald-400"
                            }`}
                          >
                            {isPurchase ? "-" : "+"}
                            {formatCurrency(
                              Number(
                                inv.totalAmount ??
                                  inv.amountPaid ??
                                  inv.customerInfo?.alreadyPaid ??
                                  0,
                              ),
                              inv.currency || currency,
                            )}
                          </span>
                        </TableCell>

                        {/* Actions */}
                        <TableCell className="px-6 py-5 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-2">
                            <Button
                              size="sm"
                              variant="destructive"
                              className="h-9 px-3 font-bold text-xs flex items-center gap-1.5 rounded-xl shadow-sm"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedReturnInvoice(inv);
                                setIsReturnModalOpen(true);
                              }}
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                              Process Refund
                            </Button>

                            <Button
                              size="sm"
                              className="h-9 px-3 bg-primary hover:bg-primary/90 font-bold text-xs flex items-center gap-1.5 rounded-xl shadow-sm text-primary-foreground"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleGenerateReceipt(inv);
                              }}
                            >
                              <Download className="w-3.5 h-3.5" />
                              New Receipt
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <ReturnInvoiceModal
        open={isReturnModalOpen}
        onOpenChange={(nextOpen) => {
          setIsReturnModalOpen(nextOpen);
          if (!nextOpen) setSelectedReturnInvoice(null);
        }}
        shopkeeperId={shopkeeperId}
        initialInvoice={selectedReturnInvoice}
      />

      <ReviewRequestPreviewModal
        open={isPreviewModalOpen}
        onOpenChange={setIsPreviewModalOpen}
        invoice={selectedInvoiceForReview}
        shopName={shopName}
        shopkeeperGoogleReviewUrl={shopkeeper?.googleReviewPageUrl}
        onSuccess={() => {
          refetch();
        }}
      />

      <ReviewStatusDetailsModal
        open={isStatusModalOpen}
        onOpenChange={setIsStatusModalOpen}
        invoice={selectedInvoiceForDetails}
        shopkeeperDefaultGoogleReviewUrl={shopkeeper?.googleReviewPageUrl}
        onSuccess={() => {
          refetch();
        }}
      />

      <AddCustomerDetailsModal
        open={isAddCustomerModalOpen}
        onOpenChange={setIsAddCustomerModalOpen}
        invoice={selectedInvoiceForCustomer}
        onSuccess={() => {
          refetch();
        }}
      />
    </div>
  );
}
