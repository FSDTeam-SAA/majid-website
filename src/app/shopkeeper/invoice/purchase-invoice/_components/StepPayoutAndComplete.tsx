/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import React, { useState } from "react";
import {
  Banknote,
  Building2,
  CheckCircle2,
  Download,
  Loader2,
  Mail,
  MessageCircle,
  MessageSquare,
  Printer,
  Split,
  Tag,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useCashDrawerMetrics } from "@/features/shopkeeper/dashboardOverview/hooks/useCashDrawerMetrics";
import { purchaseFlowApi } from "./purchaseFlowApi";

export type PayoutMethodType = "cash" | "bank_transfer" | "split" | "store_credit";

interface StepPayoutAndCompleteProps {
  mode: "payout" | "complete";
  shopkeeperId?: string;
  activeShopId?: string | null;
  customerName: string;
  customerEmail?: string;
  customerPhone?: string;
  totalAmount: number;
  currency: string;
  currencySymbol: string;
  itemCount: number;
  firstItemName: string;
  isSubmitting: boolean;
  onSubmitPayout: (params: {
    payoutMethod: PayoutMethodType | "unpaid";
    cashAmount?: number;
    bankTransferAmount?: number;
    transferReference?: string;
    transferStatus?: "pending" | "confirmed";
    bankDetails?: {
      accountHolderName?: string;
      bankName?: string;
      sortCode?: string;
      accountNumber?: string;
    };
    paidAt: string;
  }) => Promise<void>;
  completedInvoice: any | null;
  onDownloadPdf: () => Promise<void>;
  onPrintReceipt: () => void;
  onPrintLabel: () => void;
  onNewPurchase: () => void;
  onViewInvoice: () => void;
}

export function StepPayoutAndComplete({
  mode,
  shopkeeperId,
  activeShopId,
  customerName,
  customerEmail,
  customerPhone,
  totalAmount,
  currency,
  currencySymbol,
  itemCount,
  firstItemName,
  isSubmitting,
  onSubmitPayout,
  completedInvoice,
  onDownloadPdf,
  onPrintReceipt,
  onPrintLabel,
  onNewPurchase,
  onViewInvoice,
}: StepPayoutAndCompleteProps) {
  const { availableCashToday } = useCashDrawerMetrics(shopkeeperId, activeShopId);

  const [payoutMethod, setPayoutMethod] = useState<PayoutMethodType>("cash");
  const [cashSplit, setCashSplit] = useState<string>(String(Math.round((totalAmount / 2) * 100) / 100));
  const [transferSplit, setTransferSplit] = useState<string>(
    String(Math.round((totalAmount - Math.round((totalAmount / 2) * 100) / 100) * 100) / 100),
  );
  const [accountHolderName, setAccountHolderName] = useState(customerName);
  const [bankName, setBankName] = useState("");
  const [sortCode, setSortCode] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [transferReference, setTransferReference] = useState("");
  const [transferStatus, setTransferStatus] = useState<"pending" | "confirmed">("pending");
  const [paidAt, setPaidAt] = useState<string>(() => new Date().toISOString().slice(0, 16));
  const [editingDate, setEditingDate] = useState(false);

  // Screen 09 Completion State
  const [addToInventoryEnabled, setAddToInventoryEnabled] = useState<boolean>(() =>
    Boolean(completedInvoice?.purchaseItems?.some((l: any) => l.linkedInventoryId)),
  );
  const [linkingInventory, setLinkingInventory] = useState(false);
  const [sendingEmail, setSendingEmail] = useState(false);

  if (mode === "payout") {
    const splitCashNum = Number(cashSplit || 0);
    const splitBankNum = Number(transferSplit || 0);
    const splitValid =
      payoutMethod !== "split" ||
      (splitCashNum > 0 && splitBankNum > 0 && Math.abs(splitCashNum + splitBankNum - totalAmount) <= 0.01);

    const handlePayClick = () => {
      if (payoutMethod === "split" && !splitValid) {
        toast.error("Cash + bank transfer must add up to the exact payout total");
        return;
      }
      void onSubmitPayout({
        payoutMethod,
        cashAmount: payoutMethod === "split" ? splitCashNum : payoutMethod === "cash" ? totalAmount : 0,
        bankTransferAmount:
          payoutMethod === "split" ? splitBankNum : payoutMethod === "bank_transfer" ? totalAmount : 0,
        transferReference: transferReference.trim() || undefined,
        transferStatus: payoutMethod === "bank_transfer" || payoutMethod === "split" ? transferStatus : undefined,
        bankDetails:
          payoutMethod === "bank_transfer" || payoutMethod === "split"
            ? { accountHolderName, bankName, sortCode, accountNumber }
            : undefined,
        paidAt: new Date(paidAt).toISOString(),
      });
    };

    const handleSaveUnpaid = () => {
      void onSubmitPayout({
        payoutMethod: "unpaid",
        paidAt: new Date(paidAt).toISOString(),
      });
    };

    return (
      <div className="space-y-5">
        {/* Top Summary Dark Banner (Screen 08 Section 1) */}
        <div className="rounded-3xl bg-slate-950 text-white p-6 space-y-3 shadow-lg">
          <div className="text-xs font-bold text-slate-300">Pay {customerName}</div>
          <div className="text-3xl font-black font-mono">
            {currencySymbol}
            {totalAmount.toFixed(2)}
          </div>
          <div className="flex flex-wrap gap-2 text-[11px] font-bold">
            <span className="rounded-full bg-emerald-500/20 text-emerald-300 px-3 py-1">
              ✓ Consent
            </span>
            <span className="rounded-full bg-emerald-500/20 text-emerald-300 px-3 py-1">
              ✓ ID captured
            </span>
            <span className="rounded-full bg-slate-800 text-slate-300 px-3 py-1">
              {itemCount} {itemCount === 1 ? "item" : "items"}
            </span>
          </div>
        </div>

        {/* How are you paying? (Screen 08 Section 2) */}
        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
          <div className="text-sm font-black text-slate-900">How are you paying?</div>

          {[
            {
              key: "cash" as const,
              title: "Cash from till",
              desc: `Till balance: ${currencySymbol}${Number(availableCashToday || 0).toFixed(2)}`,
              icon: <Banknote className="w-5 h-5" />,
            },
            {
              key: "bank_transfer" as const,
              title: "Bank transfer",
              desc: "Customer bank details & transfer reference (pending or confirmed)",
              icon: <Building2 className="w-5 h-5" />,
            },
            {
              key: "split" as const,
              title: "Split",
              desc: "Part cash, part bank transfer",
              icon: <Split className="w-5 h-5" />,
            },
            {
              key: "store_credit" as const,
              title: "Store credit",
              desc: "Add directly to customer store balance",
              icon: <Wallet className="w-5 h-5" />,
            },
          ].map((opt) => {
            const active = payoutMethod === opt.key;
            return (
              <div
                key={opt.key}
                onClick={() => setPayoutMethod(opt.key)}
                className={`cursor-pointer rounded-2xl border p-4 transition-all ${
                  active
                    ? "border-emerald-600 bg-emerald-50/50 ring-1 ring-emerald-500"
                    : "border-slate-200 bg-white hover:border-slate-300"
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                        active ? "bg-emerald-600 text-white" : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {opt.icon}
                    </div>
                    <div>
                      <div className="text-sm font-black text-slate-900">{opt.title}</div>
                      <div className="text-xs text-slate-500">{opt.desc}</div>
                    </div>
                  </div>
                  <div
                    className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                      active ? "border-emerald-600" : "border-slate-300"
                    }`}
                  >
                    {active && <div className="w-2.5 h-2.5 rounded-full bg-emerald-600" />}
                  </div>
                </div>
              </div>
            );
          })}

          {payoutMethod === "split" && (
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-600 block mb-1">Cash from till</label>
                  <Input
                    type="number"
                    step="0.01"
                    value={cashSplit}
                    onChange={(e) => {
                      const c = e.target.value;
                      setCashSplit(c);
                      const rem = Math.max(0, totalAmount - Number(c || 0));
                      setTransferSplit(String(Math.round(rem * 100) / 100));
                    }}
                    className="h-10 rounded-xl bg-white font-bold"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-600 block mb-1">Bank transfer</label>
                  <Input
                    type="number"
                    step="0.01"
                    value={transferSplit}
                    onChange={(e) => setTransferSplit(e.target.value)}
                    className="h-10 rounded-xl bg-white font-bold"
                  />
                </div>
              </div>
              {!splitValid && (
                <div className="text-xs font-bold text-red-600">
                  Split cash + transfer must equal {currencySymbol}{totalAmount.toFixed(2)}
                </div>
              )}
            </div>
          )}

          {(payoutMethod === "bank_transfer" || payoutMethod === "split") && (
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <Input
                  value={accountHolderName}
                  onChange={(e) => setAccountHolderName(e.target.value)}
                  placeholder="Account holder name"
                  className="h-10 rounded-xl bg-white text-xs font-semibold"
                />
                <Input
                  value={bankName}
                  onChange={(e) => setBankName(e.target.value)}
                  placeholder="Bank name"
                  className="h-10 rounded-xl bg-white text-xs font-semibold"
                />
                <Input
                  value={sortCode}
                  onChange={(e) => setSortCode(e.target.value)}
                  placeholder="Sort code (e.g. 04-00-04)"
                  className="h-10 rounded-xl bg-white text-xs font-mono"
                />
                <Input
                  value={accountNumber}
                  onChange={(e) => setAccountNumber(e.target.value)}
                  placeholder="Account number"
                  className="h-10 rounded-xl bg-white text-xs font-mono"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <Input
                  value={transferReference}
                  onChange={(e) => setTransferReference(e.target.value)}
                  placeholder="Transfer reference"
                  className="h-10 rounded-xl bg-white text-xs font-mono"
                />
                <select
                  value={transferStatus}
                  onChange={(e) => setTransferStatus(e.target.value as "pending" | "confirmed")}
                  className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs font-bold"
                >
                  <option value="pending">Transfer Pending</option>
                  <option value="confirmed">Transfer Confirmed</option>
                </select>
              </div>
            </div>
          )}
        </div>

        {/* Paid on Date + Action Buttons (Screen 08 Section 3) */}
        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs font-bold text-slate-500">Paid on</div>
              {editingDate ? (
                <Input
                  type="datetime-local"
                  value={paidAt}
                  onChange={(e) => setPaidAt(e.target.value)}
                  className="h-9 rounded-xl mt-1 text-xs font-bold"
                />
              ) : (
                <div className="text-sm font-black text-slate-900">
                  {new Date(paidAt).toLocaleString()}
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => setEditingDate((e) => !e)}
              className="text-xs font-bold text-emerald-700 hover:underline"
            >
              {editingDate ? "Done" : "Change"}
            </button>
          </div>

          <Button
            type="button"
            disabled={isSubmitting || !splitValid}
            onClick={handlePayClick}
            className="w-full h-12 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-sm"
          >
            {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
            Pay {currencySymbol}
            {totalAmount.toFixed(2)} &amp; complete
          </Button>

          <Button
            type="button"
            variant="outline"
            disabled={isSubmitting}
            onClick={handleSaveUnpaid}
            className="w-full h-12 rounded-2xl border-slate-300 font-black text-sm"
          >
            Save as unpaid
          </Button>
        </div>
      </div>
    );
  }

  // ==================== SCREEN 09: COMPLETE THE PURCHASE ====================
  const invoiceNum = completedInvoice?.invoiceNumber || "PI-00001";
  const statusLabel =
    completedInvoice?.paymentStatus === "due"
      ? "Unpaid (Due)"
      : completedInvoice?.payoutDetails?.transferStatus === "pending"
        ? "Paid (Transfer pending)"
        : "Paid";
  const hasStockItem = Boolean(
    addToInventoryEnabled ||
      completedInvoice?.itemsIds?.length > 0 ||
      completedInvoice?.purchaseItems?.some((l: any) => l.linkedInventoryId),
  );

  const handleToggleInventory = async () => {
    if (!completedInvoice?._id || linkingInventory || addToInventoryEnabled) return;
    setLinkingInventory(true);
    try {
      await purchaseFlowApi.addPurchaseToInventory(completedInvoice._id);
      setAddToInventoryEnabled(true);
      toast.success("Purchase items linked to inventory — label printing ready");
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Failed to add items to inventory");
    } finally {
      setLinkingInventory(false);
    }
  };

  const handleEmailInvoice = async () => {
    if (!customerEmail?.trim()) {
      toast.error("No email address recorded on this customer");
      return;
    }
    setSendingEmail(true);
    try {
      await purchaseFlowApi.sendInvoiceEmail({
        email: customerEmail.trim(),
        invoiceRef: invoiceNum,
        invoiceId: completedInvoice?._id,
        amountLabel: `${currencySymbol}${totalAmount.toFixed(2)}`,
        customerName,
        pdfUrl: completedInvoice?.invoice?.url,
      });
      toast.success(`Invoice sent to ${customerEmail}`);
    } catch {
      toast.error("Failed to send invoice email");
    } finally {
      setSendingEmail(false);
    }
  };

  const handleWhatsAppShare = () => {
    const msg = encodeURIComponent(
      `Hello ${customerName}, thank you for your sale to our shop.\nInvoice: ${invoiceNum}\nItem: ${firstItemName}\nTotal: ${currencySymbol}${totalAmount.toFixed(2)}\nStatus: ${statusLabel}${
        completedInvoice?.invoice?.url ? `\nReceipt: ${completedInvoice.invoice.url}` : ""
      }`,
    );
    const digits = (customerPhone || "").replace(/\D/g, "");
    window.open(digits ? `https://wa.me/${digits}?text=${msg}` : `https://wa.me/?text=${msg}`, "_blank");
  };

  const handleSmsShare = () => {
    const body = encodeURIComponent(
      `Purchase Invoice ${invoiceNum}: ${firstItemName} (${currencySymbol}${totalAmount.toFixed(2)}) - ${statusLabel}.`,
    );
    window.location.href = `sms:${customerPhone || ""}?&body=${body}`;
  };

  return (
    <div className="space-y-5">
      <div className="text-center space-y-2 pt-2">
        <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-9 h-9" />
        </div>
        <h2 className="text-2xl font-black text-slate-900">Purchase complete</h2>
        <p className="text-xs font-semibold text-slate-500">
          {currencySymbol}
          {totalAmount.toFixed(2)} · {statusLabel} · {customerName}
        </p>
      </div>

      {/* Saved Invoice Status & Add to Inventory Toggle (Screen 09 Section 1) */}
      <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm space-y-3 text-xs">
        <div className="flex justify-between">
          <span className="text-slate-500 font-semibold">Invoice</span>
          <span className="font-mono font-black text-slate-900">{invoiceNum}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-500 font-semibold">Item</span>
          <span className="font-black text-slate-900">
            {firstItemName}
            {itemCount > 1 ? ` (+${itemCount - 1})` : ""}
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-500 font-semibold">Status</span>
          <span className="font-black text-emerald-700">{statusLabel}</span>
        </div>

        <div className="border-t border-slate-100 pt-3 flex items-center justify-between">
          <div>
            <div className="font-black text-slate-900 text-sm">Add to inventory</div>
            <div className="text-[11px] text-slate-500">
              {addToInventoryEnabled ? "Ready to sell with label" : "Tap to create shop stock entry"}
            </div>
          </div>
          <button
            type="button"
            disabled={linkingInventory || addToInventoryEnabled}
            onClick={() => void handleToggleInventory()}
            className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors ${
              addToInventoryEnabled ? "bg-emerald-600" : "bg-slate-300"
            }`}
          >
            <span
              className={`inline-block h-5 w-5 transform rounded-full bg-white transition-transform ${
                addToInventoryEnabled ? "translate-x-6" : "translate-x-1"
              }`}
            />
          </button>
        </div>
      </div>

      {/* Outputs Grid (Screen 09 Section 2 — customer-facing excludes ID images & full bank details) */}
      <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
        <div className="text-xs font-black uppercase tracking-wider text-slate-400">
          Send or save the invoice
        </div>
        <div className="grid grid-cols-3 gap-2.5">
          <Button
            type="button"
            variant="outline"
            onClick={() => void onDownloadPdf()}
            className="h-16 rounded-2xl flex-col gap-1 text-xs font-bold"
          >
            <Download className="w-4 h-4 text-emerald-700" />
            PDF
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={handleWhatsAppShare}
            className="h-16 rounded-2xl flex-col gap-1 text-xs font-bold"
          >
            <MessageCircle className="w-4 h-4 text-emerald-700" />
            WhatsApp
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={sendingEmail}
            onClick={() => void handleEmailInvoice()}
            className="h-16 rounded-2xl flex-col gap-1 text-xs font-bold"
          >
            {sendingEmail ? <Loader2 className="w-4 h-4 animate-spin" /> : <Mail className="w-4 h-4 text-emerald-700" />}
            Email
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={handleSmsShare}
            className="h-16 rounded-2xl flex-col gap-1 text-xs font-bold"
          >
            <MessageSquare className="w-4 h-4 text-emerald-700" />
            SMS
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={onPrintReceipt}
            className="h-16 rounded-2xl flex-col gap-1 text-xs font-bold"
          >
            <Printer className="w-4 h-4 text-emerald-700" />
            Print receipt
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={!hasStockItem}
            onClick={onPrintLabel}
            className="h-16 rounded-2xl flex-col gap-1 text-xs font-bold disabled:opacity-40"
          >
            <Tag className="w-4 h-4 text-emerald-700" />
            Print label
          </Button>
        </div>
      </div>

      {/* Screen 09 Footer Actions */}
      <div className="space-y-2.5">
        <Button
          type="button"
          onClick={onNewPurchase}
          className="w-full h-12 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-black"
        >
          New purchase
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={onViewInvoice}
          className="w-full h-12 rounded-2xl border-slate-300 font-black"
        >
          View invoice
        </Button>
      </div>
    </div>
  );
}
