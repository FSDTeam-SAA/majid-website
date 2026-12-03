/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { ChevronLeft } from "lucide-react";
import { pdf } from "@react-pdf/renderer";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useCurrency } from "@/hooks/useCurrency";
import { useMyProfile } from "@/features/shopkeeper/settings/hooks/useSettings";
import { useShop } from "@/features/shopkeeper/shop/store/shop.store";
import { ConsentRecord } from "@/features/shopkeeper/consent/types/consent.types";
import {
  useCreateInvoiceUser,
  useMyInvoiceGet,
} from "@/features/shopkeeper/inventory/hooks/useInvoiceGenaretor";
import { PurchaseInvoicePdfDocument } from "@/features/shopkeeper/invoice/templates/PurchaseInvoiceTemplateRenderer";
import { PurchaseDraftLine, maskIdentifierShort } from "./purchaseFlowConfig";
import { purchaseFlowApi } from "./purchaseFlowApi";
import { StepFindProduct } from "./StepFindProduct";
import { StepItemDetails } from "./StepItemDetails";
import { StepReviewInvoice } from "./StepReviewInvoice";
import {
  CustomerFormData,
  IdVerificationFormData,
  StepCustomerAndConsent,
} from "./StepCustomerAndConsent";
import {
  PayoutMethodType,
  StepPayoutAndComplete,
} from "./StepPayoutAndComplete";

type WizardPhase =
  | "find"
  | "details"
  | "review"
  | "customer"
  | "verify"
  | "id"
  | "pay"
  | "complete";

const DEFAULT_TERMS_BULLETS = [
  "They own the item and have the right to sell it",
  "It is not stolen, financed or blocked",
  "Accounts (iCloud / Google) are removed",
];

export default function CreatePurchaseReceipt() {
  const router = useRouter();
  const { data: session } = useSession();
  const { currency, currencySymbol: symbol, formatCurrency } = useCurrency();
  const { data: profileData } = useMyProfile();
  const { activeShop, activeShopId } = useShop();

  const user = session?.user as
    { id?: string; role?: string; jobRole?: string } | undefined;
  const shopkeeperId = user?.id;
  const { data: customersRes } = useMyInvoiceGet(shopkeeperId || "");
  const { mutateAsync: createCustomerAsync } = useCreateInvoiceUser();

  const isManagerViewer = useMemo(() => {
    const r = String(user?.role || "").toLowerCase();
    if (r === "shopkeeper" || r === "admin") return true;
    return /(manager|supervisor|owner|admin)/i.test(
      String(user?.jobRole || ""),
    );
  }, [user]);

  const activeShopInfo = useMemo(() => {
    const p = profileData?.data;
    return {
      name: activeShop?.shopName || p?.shopName || "Mobile Kit Distribution",
      address: activeShop?.shopAddress || p?.shopAddress || "",
      phone: activeShop?.whatsappNumber || p?.whatsappNumber || p?.phone || "",
      logoUrl: activeShop?.image?.url || p?.image?.url || "",
      termsVersion: activeShop?.purchaseTerms?.version || "2026-12-01",
      termsBullets:
        activeShop?.purchaseTerms?.bullets &&
        activeShop.purchaseTerms.bullets.length > 0
          ? activeShop.purchaseTerms.bullets
          : DEFAULT_TERMS_BULLETS,
    };
  }, [activeShop, profileData]);

  // Wizard state
  const [phase, setPhase] = useState<WizardPhase>("find");
  const [lines, setLines] = useState<PurchaseDraftLine[]>([]);
  const [activeLineIndex, setActiveLineIndex] = useState(0);

  // Discard confirmation when changing product on Screen 03
  const [pendingChangeIndex, setPendingChangeIndex] = useState<number | null>(
    null,
  );

  // Server draft state
  const [draftId, setDraftId] = useState<string | null>(null);
  const [draftReference, setDraftReference] = useState<string>("PI-[auto no.]");
  const [serverTotals, setServerTotals] = useState({
    itemCount: 0,
    subtotal: 0,
    taxAmount: 0,
    taxName: "VAT (margin scheme)",
    totalAmount: 0,
  });
  const [consentInvalidatedNotice, setConsentInvalidatedNotice] =
    useState(false);
  const [isSavingDraft, setIsSavingDraft] = useState(false);

  // Customer + Consent + ID Capture state (Screens 05-07)
  const [customer, setCustomer] = useState<CustomerFormData>({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    postcode: "",
    address: "",
  });
  const [consent, setConsent] = useState<ConsentRecord | null>(null);
  const [idVerif, setIdVerif] = useState<IdVerificationFormData>({
    documentType: "driving_licence",
    nameOnId: "",
    idNumber: "",
    expiryDate: "",
    nameMatchesCustomer: true,
    unreadableFields: [],
    confirmedByStaff: false,
  });
  const [nidFrontFile, setNidFrontFile] = useState<File | null>(null);
  const [nidBackFile, setNidBackFile] = useState<File | null>(null);
  const [nidFrontPreview, setNidFrontPreview] = useState<string | null>(null);
  const [nidBackPreview, setNidBackPreview] = useState<string | null>(null);

  // Payout & Completion state (Screens 08-09)
  const [idempotencyKey, setIdempotencyKey] = useState<string>(
    () => `pi_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
  );
  const [isSubmittingPayout, setIsSubmittingPayout] = useState(false);
  const [completedInvoice, setCompletedInvoice] = useState<any | null>(null);
  const [completedPdfBlob, setCompletedPdfBlob] = useState<Blob | null>(null);

  const stepNumber =
    phase === "find" || phase === "details"
      ? 1
      : phase === "review"
        ? 2
        : phase === "customer" || phase === "verify" || phase === "id"
          ? 3
          : 4;

  const handleSelectLine = (newLine: PurchaseDraftLine) => {
    setLines((prev) => {
      if (pendingChangeIndex !== null && prev[pendingChangeIndex]) {
        const next = [...prev];
        next[pendingChangeIndex] = newLine;
        setActiveLineIndex(pendingChangeIndex);
        setPendingChangeIndex(null);
        return next;
      }
      const next = [...prev, newLine];
      setActiveLineIndex(next.length - 1);
      return next;
    });
    setPhase("details");
  };

  const handleUpdateLine = (index: number, nextLine: PurchaseDraftLine) => {
    setLines((prev) => prev.map((l, idx) => (idx === index ? nextLine : l)));
  };

  const handleRemoveLine = (index: number) => {
    setLines((prev) => {
      const next = prev.filter((_, idx) => idx !== index);
      if (next.length === 0) {
        setPhase("find");
        setActiveLineIndex(0);
      } else if (activeLineIndex >= next.length) {
        setActiveLineIndex(next.length - 1);
      }
      return next;
    });
  };

  const handleRequestChangeProduct = (
    index: number,
    hasEnteredDetails: boolean,
  ) => {
    if (hasEnteredDetails) {
      setPendingChangeIndex(index);
    } else {
      handleRemoveLine(index);
      setPhase("find");
    }
  };

  const saveDraftAndGoToReview = async () => {
    if (lines.length === 0) {
      toast.error("Add at least one item before reviewing");
      return;
    }
    setIsSavingDraft(true);
    try {
      const res = await purchaseFlowApi.savePurchaseDraft({
        draftId,
        customerInfo: customer.customerId || null,
        purchaseItems: lines.map((l) => ({
          ...l,
          lineTotal:
            Number(l.unitCost || 0) * Math.max(1, Number(l.quantity || 1)),
        })),
        currency: currency || "GBP",
      });

      if (res?.draft?._id) setDraftId(res.draft._id);
      if (res?.draft?.draftReference)
        setDraftReference(res.draft.draftReference);
      if (res?.totals) setServerTotals(res.totals);
      if (res?.consentInvalidated) {
        setConsent(null);
        setConsentInvalidatedNotice(true);
      } else {
        setConsentInvalidatedNotice(false);
      }
      setPhase("review");
    } catch (err: any) {
      // Allow offline fallback calculation if draft endpoint rejects only due to connectivity
      const msg = err?.response?.data?.message;
      if (msg) {
        toast.error(msg);
      } else {
        const subtotal = lines.reduce((s, l) => s + l.unitCost * l.quantity, 0);
        setServerTotals({
          itemCount: lines.reduce((s, l) => s + l.quantity, 0),
          subtotal,
          taxAmount: 0,
          taxName: "VAT (margin scheme)",
          totalAmount: subtotal,
        });
        setPhase("review");
      }
    } finally {
      setIsSavingDraft(false);
    }
  };

  const handleSaveOrLinkCustomer = async (): Promise<string | undefined> => {
    if (customer.customerId) return customer.customerId;
    if (!shopkeeperId) return undefined;
    try {
      const created = await createCustomerAsync({
        firstName: customer.firstName.trim(),
        lastName: customer.lastName.trim(),
        email: customer.email.trim(),
        phone: customer.phone.trim(),
        address: [customer.address.trim(), customer.postcode.trim()]
          .filter(Boolean)
          .join(", "),
        shopkeeperId,
      });
      const cid = created?.data?._id || created?._id;
      if (cid) {
        setCustomer((p) => ({ ...p, customerId: cid }));
      }
      return cid;
    } catch {
      return undefined;
    }
  };

  const buildCustomerSafePdfBlob = async (
    invoiceNumberLabel: string,
    paidDateIso: string,
  ) => {
    const doc = (
      <PurchaseInvoicePdfDocument
        customer={{
          firstName: customer.firstName,
          lastName: customer.lastName,
          email: customer.email,
          phone: customer.phone,
          address: [customer.address, customer.postcode]
            .filter(Boolean)
            .join(", "),
          idNumber: maskIdentifierShort(idVerif.idNumber), // Masked on customer-facing PDF!
        }}
        items={lines.map((l) => ({
          name: l.productSnapshot.deviceName,
          storage: l.categoryAttributes.storage || "",
          color: l.categoryAttributes.color || "",
          condition: l.categoryAttributes.condition || "",
          quantity: l.quantity,
          expectedPrice: l.unitCost,
          serials: (l.identifiers || [])
            .map((u) => maskIdentifierShort(u.imeiNumber || u.serialNumber))
            .filter(Boolean),
        }))}
        shopkeeper={{
          ...(profileData?.data || {}),
          shopName: activeShopInfo.name,
          shopAddress: activeShopInfo.address,
          phone: activeShopInfo.phone,
          invoiceNumber: invoiceNumberLabel,
        }}
        total={serverTotals.totalAmount}
        invoiceDate={paidDateIso}
        currency={currency || "GBP"}
        templateId={profileData?.data?.invoiceTemplate || "default"}
      />
    );
    return pdf(doc).toBlob();
  };

  const handleCompletePayout = async (params: {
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
  }) => {
    setIsSubmittingPayout(true);
    try {
      const customerId = await handleSaveOrLinkCustomer();
      if (!customerId) {
        toast.error("Could not link customer record");
        setIsSubmittingPayout(false);
        return;
      }

      const blob = await buildCustomerSafePdfBlob(
        draftReference,
        params.paidAt,
      );
      const pdfFile = new File(
        [blob],
        `purchase_invoice_${customer.firstName || "customer"}.pdf`,
        {
          type: "application/pdf",
        },
      );

      const fd = new FormData();
      if (draftId) fd.append("draftId", draftId);
      fd.append("customerInfo", customerId);
      fd.append(
        "tradeInConsentId",
        String(consent?.consentId || consent?.id || ""),
      );
      fd.append("termsVersion", activeShopInfo.termsVersion);
      fd.append("currency", currency || "GBP");
      fd.append("purchaseItems", JSON.stringify(lines));
      fd.append("payoutMethod", params.payoutMethod);
      if (params.cashAmount !== undefined)
        fd.append("cashAmount", String(params.cashAmount));
      if (params.bankTransferAmount !== undefined) {
        fd.append("bankTransferAmount", String(params.bankTransferAmount));
      }
      if (params.transferReference)
        fd.append("transferReference", params.transferReference);
      if (params.transferStatus)
        fd.append("transferStatus", params.transferStatus);
      if (params.bankDetails)
        fd.append("bankDetails", JSON.stringify(params.bankDetails));
      fd.append("paidAt", params.paidAt);
      fd.append("idempotencyKey", idempotencyKey);
      fd.append("addToInventory", "true");
      fd.append(
        "idVerification",
        JSON.stringify({
          documentType: idVerif.documentType,
          nameOnId: idVerif.nameOnId,
          idNumber: idVerif.idNumber,
          expiryDate: idVerif.expiryDate,
          nameMatchesCustomer: idVerif.nameMatchesCustomer,
          confirmedByStaff: true,
        }),
      );
      fd.append("invoice", pdfFile);
      if (nidFrontFile) fd.append("nid_front", nidFrontFile);
      if (nidBackFile) fd.append("nid_back", nidBackFile);

      const res = await purchaseFlowApi.completePurchase(fd);
      const savedInvoice = res?.invoice || res;
      const finalBlob = await buildCustomerSafePdfBlob(
        savedInvoice?.invoiceNumber || "PI-00001",
        params.paidAt,
      );
      setCompletedPdfBlob(finalBlob);
      setCompletedInvoice(savedInvoice);
      setPhase("complete");
      toast.success(
        res?.idempotentReplay
          ? "Retrieved completed purchase invoice"
          : `Purchase ${savedInvoice?.invoiceNumber || ""} completed!`,
      );
    } catch (err: any) {
      toast.error(
        err?.response?.data?.message || "Failed to complete purchase invoice",
      );
    } finally {
      setIsSubmittingPayout(false);
    }
  };

  const handleDownloadPdf = async () => {
    const blob =
      completedPdfBlob ||
      (await buildCustomerSafePdfBlob(
        completedInvoice?.invoiceNumber || "PI-00001",
        new Date().toISOString(),
      ));
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${completedInvoice?.invoiceNumber || "purchase_invoice"}.pdf`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handlePrintLabel = () => {
    const first = lines[0];
    if (!first) return;
    const win = window.open("", "_blank", "width=420,height=320");
    if (!win) return;
    win.document.write(`
      <html><body style="font-family:sans-serif;padding:16px;">
        <div style="border:2px solid #0f172a;padding:12px;border-radius:8px;max-width:320px;">
          <div style="font-size:11px;color:#64748b;font-weight:700;">${activeShopInfo.name}</div>
          <div style="font-size:15px;font-weight:900;margin:4px 0;">${first.productSnapshot.deviceName}</div>
          <div style="font-size:12px;">Grade ${first.categoryAttributes.condition || "A"} · ${first.categoryAttributes.storage || ""} ${first.categoryAttributes.color || ""}</div>
          <div style="font-family:monospace;font-size:11px;margin-top:6px;">${completedInvoice?.invoiceNumber || ""} · ${maskIdentifierShort(first.identifiers?.[0]?.imeiNumber || first.identifiers?.[0]?.serialNumber)}</div>
        </div>
        <script>window.print();</script>
      </body></html>
    `);
    win.document.close();
  };

  const handleResetNewPurchase = () => {
    setLines([]);
    setActiveLineIndex(0);
    setDraftId(null);
    setDraftReference("PI-[auto no.]");
    setConsent(null);
    setConsentInvalidatedNotice(false);
    setCustomer({
      firstName: "",
      lastName: "",
      email: "",
      phone: "",
      postcode: "",
      address: "",
    });
    setIdVerif({
      documentType: "driving_licence",
      nameOnId: "",
      idNumber: "",
      expiryDate: "",
      nameMatchesCustomer: true,
      unreadableFields: [],
      confirmedByStaff: false,
    });
    setNidFrontFile(null);
    setNidBackFile(null);
    setNidFrontPreview(null);
    setNidBackPreview(null);
    setCompletedInvoice(null);
    setCompletedPdfBlob(null);
    setIdempotencyKey(
      `pi_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    );
    setPhase("find");
  };

  const handleBackNavigation = () => {
    if (phase === "details") setPhase("find");
    else if (phase === "review") setPhase("details");
    else if (phase === "customer") setPhase("review");
    else if (phase === "verify") setPhase("customer");
    else if (phase === "id") setPhase("verify");
    else if (phase === "pay") setPhase("id");
  };

  const titles: Record<WizardPhase, string> = {
    find: "Purchase Invoice",
    details: `Device #${activeLineIndex + 1}`,
    review: "Review invoice",
    customer: "Customer",
    verify: "Verify consent",
    id: "Customer ID",
    pay: "Record payment",
    complete: "Purchase complete",
  };

  return (
    <div className="min-h-screen bg-slate-50/70 py-6 px-4 sm:px-6 font-poppins">
      <div className="max-w-3xl mx-auto space-y-5">
        {/* Top Guided Progress Bar (Screens 01-08) */}
        <div className="flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={
              phase === "find" || phase === "complete"
                ? () => router.push("/shopkeeper/invoice")
                : handleBackNavigation
            }
            className="w-10 h-10 rounded-full border border-slate-200 bg-white flex items-center justify-center hover:bg-slate-100"
            title="Back"
          >
            <ChevronLeft className="w-5 h-5 text-slate-700" />
          </button>
          <h1 className="text-xl font-black text-slate-900">{titles[phase]}</h1>
          <div className="text-xs font-bold text-slate-500 font-mono">
            {phase !== "complete" && serverTotals.totalAmount > 0
              ? formatCurrency(serverTotals.totalAmount, currency)
              : ""}
          </div>
        </div>

        {phase !== "complete" && (
          <div className="grid grid-cols-4 gap-2">
            {[
              { num: 1, label: "1 Item" },
              { num: 2, label: "2 Review" },
              { num: 3, label: "3 Customer" },
              { num: 4, label: "4 Pay" },
            ].map((s) => {
              const active = stepNumber === s.num;
              const done = stepNumber > s.num;
              return (
                <div key={s.num} className="space-y-1">
                  <div
                    className={`h-1.5 rounded-full transition-colors ${
                      active || done ? "bg-emerald-600" : "bg-slate-200"
                    }`}
                  />
                  <div
                    className={`text-[11px] font-black text-center ${
                      active
                        ? "text-emerald-700"
                        : done
                          ? "text-slate-700"
                          : "text-slate-400"
                    }`}
                  >
                    {s.label}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Wizard Step Panels */}
        {phase === "find" && (
          <StepFindProduct
            existingItemsCount={lines.length}
            onSelectLine={handleSelectLine}
            onReviewDraft={() => setPhase("details")}
          />
        )}

        {phase === "details" && (
          <StepItemDetails
            lines={lines}
            activeLineIndex={activeLineIndex}
            setActiveLineIndex={setActiveLineIndex}
            onUpdateLine={handleUpdateLine}
            onRemoveLine={handleRemoveLine}
            onRequestChangeProduct={handleRequestChangeProduct}
            onAddAnotherItem={() => setPhase("find")}
            onReviewInvoice={() => void saveDraftAndGoToReview()}
            currencySymbol={symbol}
            isSavingDraft={isSavingDraft}
          />
        )}

        {phase === "review" && (
          <StepReviewInvoice
            lines={lines}
            totals={serverTotals}
            draftReference={draftReference}
            shop={activeShopInfo}
            termsBullets={activeShopInfo.termsBullets}
            currencySymbol={symbol}
            consentInvalidatedNotice={consentInvalidatedNotice}
            onEdit={() => setPhase("details")}
            onProceedToCustomer={() =>
              setPhase(consent?.allowsCapture ? "id" : "customer")
            }
          />
        )}

        {(phase === "customer" || phase === "verify" || phase === "id") && (
          <StepCustomerAndConsent
            subStage={phase}
            setSubStage={(s) => setPhase(s)}
            existingCustomers={(customersRes as any)?.data || []}
            customer={customer}
            setCustomer={setCustomer}
            onSaveOrLinkCustomer={handleSaveOrLinkCustomer}
            draftId={draftId}
            lines={lines}
            totalAmount={serverTotals.totalAmount}
            currency={currency || "GBP"}
            currencySymbol={symbol}
            termsVersion={activeShopInfo.termsVersion}
            consent={consent}
            setConsent={setConsent}
            idVerif={idVerif}
            setIdVerif={setIdVerif}
            nidFrontFile={nidFrontFile}
            setNidFrontFile={setNidFrontFile}
            nidBackFile={nidBackFile}
            setNidBackFile={setNidBackFile}
            nidFrontPreview={nidFrontPreview}
            setNidFrontPreview={setNidFrontPreview}
            nidBackPreview={nidBackPreview}
            setNidBackPreview={setNidBackPreview}
            isManagerViewer={isManagerViewer}
            onContinueToPayment={() => setPhase("pay")}
          />
        )}

        {(phase === "pay" || phase === "complete") && (
          <StepPayoutAndComplete
            mode={phase === "pay" ? "payout" : "complete"}
            shopkeeperId={shopkeeperId}
            activeShopId={activeShopId}
            customerName={
              `${customer.firstName} ${customer.lastName}`.trim() || "Customer"
            }
            customerEmail={customer.email}
            customerPhone={customer.phone}
            totalAmount={serverTotals.totalAmount}
            currency={currency || "GBP"}
            currencySymbol={symbol}
            itemCount={
              serverTotals.itemCount ||
              lines.reduce((s, l) => s + l.quantity, 0)
            }
            firstItemName={lines[0]?.productSnapshot?.deviceName || "Item"}
            isSubmitting={isSubmittingPayout}
            onSubmitPayout={handleCompletePayout}
            completedInvoice={completedInvoice}
            onDownloadPdf={handleDownloadPdf}
            onPrintReceipt={() => window.print()}
            onPrintLabel={handlePrintLabel}
            onNewPurchase={handleResetNewPurchase}
            onViewInvoice={() => {
              if (completedInvoice?._id) {
                router.push(`/shopkeeper/invoice/${completedInvoice._id}`);
              } else {
                router.push("/shopkeeper/invoice");
              }
            }}
          />
        )}
      </div>

      {/* Confirm Discard Dialog when pressing Change on Screen 03 */}
      <Dialog
        open={pendingChangeIndex !== null}
        onOpenChange={(open) => !open && setPendingChangeIndex(null)}
      >
        <DialogContent className="rounded-3xl max-w-sm">
          <DialogHeader>
            <DialogTitle className="font-black text-base">
              Change selected product?
            </DialogTitle>
          </DialogHeader>
          <p className="text-xs text-slate-600">
            Switching the product will replace the entered condition, price, and
            identifiers for this item line.
          </p>
          <div className="flex gap-2 justify-end pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setPendingChangeIndex(null)}
              className="rounded-xl text-xs font-bold"
            >
              Keep current
            </Button>
            <Button
              type="button"
              onClick={() => {
                if (pendingChangeIndex !== null) {
                  handleRemoveLine(pendingChangeIndex);
                  setPendingChangeIndex(null);
                  setPhase("find");
                }
              }}
              className="rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold"
            >
              Discard &amp; choose another
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
