/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Search,
  Send,
  Lock,
  CheckCircle2,
  Camera,
  Upload,
  RefreshCw,
  Loader2,
  ShieldCheck,
  AlertTriangle,
  ExternalLink,
  Eye,
  EyeOff,
  ChevronRight,
  MapPin,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { consentApi } from "@/features/shopkeeper/consent/api/consent.api";
import { ConsentChannel, ConsentRecord } from "@/features/shopkeeper/consent/types/consent.types";
import { purchaseFlowApi } from "./purchaseFlowApi";
import { PurchaseDraftLine, maskIdentifierShort } from "./purchaseFlowConfig";

export interface CustomerFormData {
  customerId?: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  postcode: string;
  address: string;
}

export interface IdVerificationFormData {
  documentType: "driving_licence" | "passport" | "national_id";
  nameOnId: string;
  idNumber: string;
  expiryDate: string;
  nameMatchesCustomer: boolean;
  unreadableFields: string[];
  confirmedByStaff: boolean;
}

interface StepCustomerAndConsentProps {
  subStage: "customer" | "verify" | "id";
  setSubStage: (stage: "customer" | "verify" | "id") => void;
  existingCustomers: any[];
  customer: CustomerFormData;
  setCustomer: React.Dispatch<React.SetStateAction<CustomerFormData>>;
  onSaveOrLinkCustomer: () => Promise<string | undefined>;
  draftId: string | null;
  lines: PurchaseDraftLine[];
  totalAmount: number;
  currency: string;
  currencySymbol: string;
  termsVersion: string;
  consent: ConsentRecord | null;
  setConsent: (c: ConsentRecord | null) => void;
  idVerif: IdVerificationFormData;
  setIdVerif: React.Dispatch<React.SetStateAction<IdVerificationFormData>>;
  nidFrontFile: File | null;
  setNidFrontFile: (f: File | null) => void;
  nidBackFile: File | null;
  setNidBackFile: (f: File | null) => void;
  nidFrontPreview: string | null;
  setNidFrontPreview: (url: string | null) => void;
  nidBackPreview: string | null;
  setNidBackPreview: (url: string | null) => void;
  isManagerViewer: boolean;
  onContinueToPayment: () => void;
}

export function StepCustomerAndConsent({
  subStage,
  setSubStage,
  existingCustomers,
  customer,
  setCustomer,
  onSaveOrLinkCustomer,
  draftId,
  lines,
  totalAmount,
  currency,
  currencySymbol,
  termsVersion,
  consent,
  setConsent,
  idVerif,
  setIdVerif,
  nidFrontFile,
  setNidFrontFile,
  nidBackFile,
  setNidBackFile,
  nidFrontPreview,
  setNidFrontPreview,
  nidBackPreview,
  setNidBackPreview,
  isManagerViewer,
  onContinueToPayment,
}: StepCustomerAndConsentProps) {
  const [customerSearch, setCustomerSearch] = useState("");
  const [lookingUpPostcode, setLookingUpPostcode] = useState(false);
  const [channel, setChannel] = useState<ConsentChannel>(
    customer.email ? "email" : customer.phone ? "sms" : "email",
  );
  const [isSendingConsent, setIsSendingConsent] = useState(false);

  // Screen 06 Verification State
  const [digits, setDigits] = useState<string[]>(["", "", "", "", "", ""]);
  const [verifyError, setVerifyError] = useState("");
  const [isVerifying, setIsVerifying] = useState(false);
  const [cooldownSecs, setCooldownSecs] = useState(0);
  const [editingContact, setEditingContact] = useState(false);
  const [isPolling, setIsPolling] = useState(false);

  // Screen 07 ID Capture & OCR State
  const [captureSide, setCaptureSide] = useState<"front" | "back">("front");
  const [cameraActive, setCameraActive] = useState(false);
  const [ocrLoading, setOcrLoading] = useState(false);
  const [showFullId, setShowFullId] = useState(false);
  const idVideoRef = useRef<HTMLVideoElement | null>(null);
  const idStreamRef = useRef<MediaStream | null>(null);
  const fileUploadRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (cooldownSecs <= 0) return;
    const t = setTimeout(() => setCooldownSecs((c) => Math.max(0, c - 1)), 1000);
    return () => clearTimeout(t);
  }, [cooldownSecs]);

  // Stop webcam when unmounting ID capture
  useEffect(() => {
    return () => {
      idStreamRef.current?.getTracks().forEach((tr) => tr.stop());
    };
  }, []);

  const filteredCustomers = customerSearch.trim()
    ? existingCustomers.filter((c) => {
        const hay = `${c.firstName || ""} ${c.lastName || ""} ${c.phone || ""} ${c.email || ""}`.toLowerCase();
        return hay.includes(customerSearch.trim().toLowerCase());
      })
    : existingCustomers.slice(0, 5);

  const handlePostcodeLookup = async () => {
    if (!customer.postcode.trim()) {
      toast.error("Enter a postcode first");
      return;
    }
    setLookingUpPostcode(true);
    try {
      const res = await purchaseFlowApi.lookupPostcode(customer.postcode.trim());
      const built = [res.city, res.county, res.postcode, res.country].filter(Boolean).join(", ");
      setCustomer((prev) => ({
        ...prev,
        postcode: res.postcode,
        address: prev.address ? prev.address : built,
      }));
      toast.success(`Resolved area for ${res.postcode} — add street/house number if needed`);
    } catch {
      toast.error("Postcode lookup failed — enter the address manually below");
    } finally {
      setLookingUpPostcode(false);
    }
  };

  const handleSendLinkAndCode = async () => {
    if (!customer.firstName.trim()) {
      toast.error("Customer first name is required");
      return;
    }
    if ((channel === "email" || channel === "both") && !customer.email.trim()) {
      toast.error("Customer email is required for Email / Both channel");
      return;
    }
    if ((channel === "sms" || channel === "both") && !customer.phone.trim()) {
      toast.error("Customer phone is required for SMS / Both channel");
      return;
    }

    setIsSendingConsent(true);
    try {
      const linkedCustomerId = await onSaveOrLinkCustomer();
      const fullName = `${customer.firstName} ${customer.lastName}`.trim();
      const summaryName =
        lines.length === 1
          ? lines[0].productSnapshot.deviceName
          : `${lines[0].productSnapshot.deviceName} + ${lines.length - 1} more`;

      const res = await consentApi.requestConsent({
        customerName: fullName,
        customerEmail: customer.email.trim() || undefined,
        customerPhone: customer.phone.trim() || undefined,
        customerId: linkedCustomerId,
        draftInvoiceId: draftId || undefined,
        itemName: summaryName,
        lineItemsSummary: lines.map((l) => ({
          name: l.productSnapshot.deviceName,
          variantSummary: [l.categoryAttributes.storage, l.categoryAttributes.color].filter(Boolean).join(" "),
          condition: l.categoryAttributes.condition,
          maskedIdentifier: maskIdentifierShort(
            l.identifiers?.[0]?.imeiNumber || l.identifiers?.[0]?.serialNumber,
          ),
          quantity: l.quantity,
          unitCost: l.unitCost,
          lineTotal: l.unitCost * l.quantity,
        })),
        agreedValue: totalAmount,
        currency,
        paymentMethod: "Pending payout choice",
        channel,
        sendEmailNow: channel === "email" || channel === "both",
        termsVersion,
      });

      setConsent(res);
      setCooldownSecs(45);
      setDigits(["", "", "", "", "", ""]);
      setVerifyError("");
      setSubStage("verify");
      toast.success(`Link dispatched to ${res.maskedDestination || "customer"}`);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Failed to send consent link");
    } finally {
      setIsSendingConsent(false);
    }
  };

  const handleDigitInput = (index: number, val: string) => {
    const clean = val.replace(/\D/g, "");
    if (clean.length > 1) {
      const next = [...digits];
      for (let i = 0; i < 6; i++) next[i] = clean[i] || "";
      setDigits(next);
      setVerifyError("");
      return;
    }
    const next = [...digits];
    next[index] = clean;
    setDigits(next);
    setVerifyError("");
    if (clean && index < 5) {
      document.getElementById(`pi-otp-${index + 1}`)?.focus();
    }
  };

  const handleVerifyConsentCode = async () => {
    const code = digits.join("");
    if (code.length !== 6) {
      setVerifyError("Enter the 6-digit code shown on the customer's page.");
      return;
    }
    const identifier = consent?.consentId || consent?.id || consent?.secureToken || consent?.reference;
    if (!identifier) {
      setVerifyError("Consent session missing. Please resend link.");
      return;
    }

    setIsVerifying(true);
    setVerifyError("");
    try {
      const res = await consentApi.verifyCode(identifier, code, {
        draftInvoiceId: draftId || undefined,
        agreedValue: totalAmount,
        termsVersion,
      });

      if (res.allowsCapture || res.approved || res.status === "approved") {
        setConsent({
          ...(consent as ConsentRecord),
          status: "approved",
          verifiedAt: res.verifiedAt || new Date().toISOString(),
          approvedAt: res.approvedAt || new Date().toISOString(),
          allowsCapture: true,
        });
        toast.success("Consent verified — ID capture unlocked!");
        setSubStage("id");
      } else {
        setVerifyError(
          "Customer must open the link, read the terms, and tap 'I agree' first before code verification.",
        );
      }
    } catch (err: any) {
      setVerifyError(err?.response?.data?.message || "Verification failed");
    } finally {
      setIsVerifying(false);
    }
  };

  const handleResendChallenge = async () => {
    const identifier = consent?.consentId || consent?.id || consent?.secureToken || consent?.reference;
    if (!identifier) return;
    try {
      const res = await consentApi.resendCode(identifier, {
        customerEmail: customer.email.trim(),
        customerPhone: customer.phone.trim(),
        channel,
      });
      setConsent({
        ...(consent as ConsentRecord),
        secureToken: res.secureToken || consent?.secureToken,
        secureLink: res.secureLink || consent?.secureLink,
        maskedDestination: res.maskedDestination || consent?.maskedDestination,
        deliveryStatus: res.deliveryStatus,
        status: "pending",
      });
      setCooldownSecs(45);
      setEditingContact(false);
      setDigits(["", "", "", "", "", ""]);
      toast.success(`New link sent to ${res.maskedDestination}`);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Resend failed");
    }
  };

  const handleCheckCustomerAcceptance = async () => {
    const identifier = consent?.consentId || consent?.id || consent?.secureToken || consent?.reference;
    if (!identifier || isPolling) return;
    setIsPolling(true);
    try {
      const fresh = await consentApi.getConsentStatus(identifier);
      setConsent(fresh);
      if (fresh.status === "customer_accepted") {
        toast.success("Customer agreed to terms! Ask them for the 6-digit code shown on their screen.");
      } else if (fresh.status === "approved") {
        toast.success("Consent already approved — ID capture unlocked.");
        setSubStage("id");
      } else {
        toast.info(`Status: ${fresh.status}. Waiting for customer to tap I agree.`);
      }
    } catch {
      toast.error("Could not refresh consent status");
    } finally {
      setIsPolling(false);
    }
  };

  const processIdFiles = async (front: File | null, back: File | null) => {
    if (!front && !back) return;
    setOcrLoading(true);
    try {
      const ocr = await purchaseFlowApi.extractIdOcr(front, back);
      const expectedCustomerName = `${customer.firstName} ${customer.lastName}`.trim().toLowerCase();
      const readName = (ocr.fullName || "").trim();
      const nameMatches =
        Boolean(readName) &&
        Boolean(expectedCustomerName) &&
        (readName.toLowerCase().includes(customer.firstName.trim().toLowerCase()) ||
          expectedCustomerName.includes(readName.toLowerCase()));

      setIdVerif((prev) => ({
        ...prev,
        documentType: ocr.documentType || prev.documentType,
        nameOnId: readName || prev.nameOnId || `${customer.firstName} ${customer.lastName}`.trim(),
        idNumber: ocr.nidNumber || prev.idNumber,
        expiryDate: ocr.expiryDate || prev.expiryDate,
        nameMatchesCustomer: readName ? nameMatches : prev.nameMatchesCustomer,
        unreadableFields: ocr.unreadableFields || [],
      }));

      if (ocr.isValid) {
        toast.success("ID details auto-read for review");
      } else {
        toast.info("Some ID fields could not be read clearly — confirm manually");
      }
    } catch {
      toast.error("OCR extraction failed — you can confirm ID fields manually");
    } finally {
      setOcrLoading(false);
    }
  };

  const handleFilePick = (file: File | null, side: "front" | "back") => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    if (side === "front") {
      setNidFrontFile(file);
      setNidFrontPreview(url);
      void processIdFiles(file, nidBackFile);
    } else {
      setNidBackFile(file);
      setNidBackPreview(url);
      void processIdFiles(nidFrontFile, file);
    }
  };

  const startIdCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      });
      idStreamRef.current = stream;
      setCameraActive(true);
      setTimeout(() => {
        if (idVideoRef.current) idVideoRef.current.srcObject = stream;
      }, 60);
    } catch {
      toast.error("Camera permission unavailable — upload ID photo instead");
    }
  };

  const snapIdPhoto = () => {
    const video = idVideoRef.current;
    if (!video) return;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 720;
    const ctx = canvas.getContext("2d");
    ctx?.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob((blob) => {
      if (!blob) return;
      const f = new File([blob], `id_${captureSide}_${Date.now()}.jpg`, { type: "image/jpeg" });
      handleFilePick(f, captureSide);
      idStreamRef.current?.getTracks().forEach((tr) => tr.stop());
      setCameraActive(false);
    }, "image/jpeg", 0.92);
  };

  // ==================== SUB-STAGE 1: CUSTOMER (SCREEN 05) ====================
  if (subStage === "customer") {
    return (
      <div className="space-y-5">
        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <Input
              value={customerSearch}
              onChange={(e) => setCustomerSearch(e.target.value)}
              placeholder="Find existing: name, phone, email"
              className="h-11 pl-10 rounded-2xl bg-slate-50 font-semibold"
            />
          </div>

          {filteredCustomers.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {filteredCustomers.map((c) => (
                <button
                  key={c._id}
                  type="button"
                  onClick={() => {
                    setCustomer({
                      customerId: c._id,
                      firstName: c.firstName || "",
                      lastName: c.lastName || "",
                      email: c.email || "",
                      phone: c.phone || "",
                      postcode: c.postcode || "",
                      address: c.address || "",
                    });
                    if (c.email) setChannel("email");
                    else if (c.phone) setChannel("sms");
                  }}
                  className={`rounded-full border px-3 py-1.5 text-xs font-bold transition-colors ${
                    customer.customerId === c._id
                      ? "border-emerald-600 bg-emerald-50 text-emerald-800"
                      : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
                  }`}
                >
                  {c.firstName} {c.lastName} · {c.phone || c.email}
                </button>
              ))}
            </div>
          )}

          <div className="text-center text-[11px] font-bold uppercase tracking-wider text-slate-400">
            or new / confirm customer details
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              value={customer.firstName}
              onChange={(e) => setCustomer((p) => ({ ...p, firstName: e.target.value }))}
              placeholder="First name *"
              className="h-11 rounded-xl font-semibold"
            />
            <Input
              value={customer.lastName}
              onChange={(e) => setCustomer((p) => ({ ...p, lastName: e.target.value }))}
              placeholder="Last name"
              className="h-11 rounded-xl font-semibold"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              type="email"
              value={customer.email}
              onChange={(e) => setCustomer((p) => ({ ...p, email: e.target.value }))}
              placeholder="Email address"
              className="h-11 rounded-xl font-semibold"
            />
            <Input
              value={customer.phone}
              onChange={(e) => setCustomer((p) => ({ ...p, phone: e.target.value }))}
              placeholder="Mobile phone"
              className="h-11 rounded-xl font-semibold"
            />
          </div>

          <div className="flex gap-2">
            <Input
              value={customer.postcode}
              onChange={(e) => setCustomer((p) => ({ ...p, postcode: e.target.value }))}
              placeholder="Postcode -> lookup area"
              className="h-11 rounded-xl font-semibold"
            />
            <Button
              type="button"
              variant="outline"
              onClick={() => void handlePostcodeLookup()}
              disabled={lookingUpPostcode}
              className="h-11 rounded-xl font-bold gap-1.5 shrink-0"
            >
              {lookingUpPostcode ? <Loader2 className="w-4 h-4 animate-spin" /> : <MapPin className="w-4 h-4" />}
              Lookup
            </Button>
          </div>

          <Input
            value={customer.address}
            onChange={(e) => setCustomer((p) => ({ ...p, address: e.target.value }))}
            placeholder="Street address (auto-filled or manual)"
            className="h-11 rounded-xl font-semibold"
          />
        </div>

        {/* Customer Consent Dispatch Card (Screen 05 Section 2 & 3) */}
        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
          <div className="flex items-start gap-2.5">
            <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <h4 className="font-black text-sm text-slate-900">Customer consent</h4>
              <p className="text-xs text-slate-500 mt-0.5">
                Customer gets a secure link with the invoice preview and terms, plus a 6-digit code. They read, tick agree, and tell you the code.
              </p>
            </div>
          </div>

          <div>
            <div className="text-[11px] font-black uppercase tracking-wider text-slate-400 mb-2">
              Send by
            </div>
            <div className="grid grid-cols-3 gap-2">
              {(["email", "sms", "both"] as ConsentChannel[]).map((ch) => (
                <button
                  key={ch}
                  type="button"
                  onClick={() => setChannel(ch)}
                  className={`h-11 rounded-xl border text-xs font-black capitalize transition-all ${
                    channel === ch
                      ? "border-emerald-600 bg-emerald-50 text-emerald-800 ring-1 ring-emerald-500"
                      : "border-slate-200 bg-white text-slate-700"
                  }`}
                >
                  {ch === "sms" ? "SMS" : ch === "both" ? "Both" : "Email"}
                </button>
              ))}
            </div>
          </div>

          <Button
            type="button"
            disabled={isSendingConsent}
            onClick={() => void handleSendLinkAndCode()}
            className="w-full h-12 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-black gap-2"
          >
            {isSendingConsent ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            Send link &amp; code
          </Button>

          <div className="flex items-center justify-center gap-1.5 text-[11px] font-semibold text-slate-500">
            <Lock className="w-3.5 h-3.5" />
            ID capture and payment stay locked until verified
          </div>
        </div>
      </div>
    );
  }

  // ==================== SUB-STAGE 2: VERIFY CONSENT (SCREEN 06) ====================
  if (subStage === "verify") {
    return (
      <div className="space-y-5">
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-5 text-center">
          <div className="rounded-2xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-left flex items-center justify-between gap-3">
            <div>
              <div className="text-xs font-black text-emerald-900">
                Sent to {consent?.maskedDestination || customer.email || customer.phone}
              </div>
              <div className="text-[11px] text-emerald-700 font-semibold">
                Total: {currencySymbol}{totalAmount.toFixed(2)} · Terms {termsVersion} ·{" "}
                {consent?.deliveryStatus?.email === "sent" ? "Email delivered" : "Link ready"}
              </div>
            </div>
            {consent?.secureLink && (
              <a
                href={consent.secureLink}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-bold text-emerald-800 hover:underline inline-flex items-center gap-1 shrink-0"
              >
                Open link <ExternalLink className="w-3 h-3" />
              </a>
            )}
          </div>

          <div>
            <h3 className="text-lg font-black text-slate-900">Enter the 6-digit code</h3>
            <p className="text-xs text-slate-500 mt-1">
              Ask the customer to read it from their screen after they tap &ldquo;I agree&rdquo;.
            </p>
          </div>

          <div className="flex justify-center gap-2">
            {digits.map((d, idx) => (
              <input
                key={idx}
                id={`pi-otp-${idx}`}
                type="text"
                inputMode="numeric"
                maxLength={1}
                value={d}
                onChange={(e) => handleDigitInput(idx, e.target.value)}
                className="w-11 h-14 text-center text-xl font-black rounded-2xl border border-slate-300 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
            ))}
          </div>

          {verifyError && (
            <div className="rounded-xl bg-red-50 border border-red-200 p-3 text-xs font-semibold text-red-700">
              {verifyError}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-center gap-4 text-xs font-bold">
            <button
              type="button"
              disabled={cooldownSecs > 0}
              onClick={() => void handleResendChallenge()}
              className="text-emerald-700 disabled:text-slate-400 hover:underline"
            >
              {cooldownSecs > 0 ? `Resend in 0:${String(cooldownSecs).padStart(2, "0")}` : "Resend link & code"}
            </button>

            <button
              type="button"
              onClick={() => setEditingContact((v) => !v)}
              className="text-slate-600 hover:underline"
            >
              Change email / phone
            </button>

            <button
              type="button"
              onClick={() => void handleCheckCustomerAcceptance()}
              disabled={isPolling}
              className="text-slate-600 hover:underline inline-flex items-center gap-1"
            >
              <RefreshCw className={`w-3 h-3 ${isPolling ? "animate-spin" : ""}`} />
              Check acceptance ({consent?.status || "pending"})
            </button>
          </div>

          {editingContact && (
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5 space-y-2 text-left">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <Input
                  value={customer.email}
                  onChange={(e) => setCustomer((p) => ({ ...p, email: e.target.value }))}
                  placeholder="Updated email"
                  className="h-10 rounded-xl bg-white text-xs"
                />
                <Input
                  value={customer.phone}
                  onChange={(e) => setCustomer((p) => ({ ...p, phone: e.target.value }))}
                  placeholder="Updated phone"
                  className="h-10 rounded-xl bg-white text-xs"
                />
              </div>
              <Button
                type="button"
                size="sm"
                onClick={() => void handleResendChallenge()}
                className="rounded-xl bg-[#155E63] text-white text-xs font-bold"
              >
                Reissue to updated contact
              </Button>
            </div>
          )}

          <Button
            type="button"
            disabled={isVerifying || digits.join("").length !== 6}
            onClick={() => void handleVerifyConsentCode()}
            className="w-full h-12 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-black gap-2"
          >
            {isVerifying ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
            Verify &amp; capture ID
            <ChevronRight className="w-4 h-4" />
          </Button>
        </div>
      </div>
    );
  }

  // ==================== SUB-STAGE 3: CAPTURE CUSTOMER ID (SCREEN 07) ====================
  const idType = idVerif.documentType;
  const frontLabel = idType === "passport" ? "Photo page" : "Front";
  const backLabel = idType === "passport" ? "Cover (optional)" : "Back";
  const hasRequiredImages = idType === "passport" ? Boolean(nidFrontFile) : Boolean(nidFrontFile && nidBackFile);
  const canContinueToPayment = Boolean(hasRequiredImages && idVerif.nameOnId.trim() && idVerif.idNumber.trim() && idVerif.confirmedByStaff);

  return (
    <div className="space-y-5">
      <div className="rounded-2xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 flex items-center gap-2 text-xs font-black text-emerald-900">
        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
        Consent verified · Ref {consent?.reference || "CN"}
      </div>

      {/* ID Type Tabs + Capture Frame (Screen 07 Section 1) */}
      <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
        <div className="space-y-2">
          <div className="text-xs font-bold text-slate-600">ID type</div>
          <div className="grid grid-cols-3 gap-2">
            {[
              { key: "driving_licence" as const, label: "Driving licence" },
              { key: "passport" as const, label: "Passport" },
              { key: "national_id" as const, label: "National ID" },
            ].map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => setIdVerif((p) => ({ ...p, documentType: t.key }))}
                className={`h-10 rounded-xl border text-xs font-bold transition-all ${
                  idType === t.key
                    ? "border-emerald-600 bg-emerald-50 text-emerald-800 ring-1 ring-emerald-500"
                    : "border-slate-200 bg-white text-slate-700"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* Camera frame */}
        <div className="rounded-2xl bg-slate-900 p-4 text-center text-white space-y-3">
          {cameraActive ? (
            <div className="space-y-3">
              <video ref={idVideoRef} autoPlay playsInline className="w-full h-52 object-cover rounded-xl bg-black" />
              <div className="flex justify-center gap-2">
                <Button type="button" onClick={snapIdPhoto} className="rounded-xl bg-emerald-500 text-slate-950 font-black">
                  Capture {captureSide === "front" ? frontLabel : backLabel}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    idStreamRef.current?.getTracks().forEach((tr) => tr.stop());
                    setCameraActive(false);
                  }}
                  className="rounded-xl text-slate-900 bg-white"
                >
                  Cancel
                </Button>
              </div>
            </div>
          ) : (
            <div className="border-2 border-dashed border-emerald-400/70 rounded-xl py-8 px-4 space-y-3">
              <p className="text-xs font-bold text-slate-200">
                Place the <span className="text-emerald-400">{captureSide === "front" ? frontLabel : backLabel}</span> in the frame
              </p>
              <div className="flex justify-center gap-2">
                <Button
                  type="button"
                  onClick={() => void startIdCamera()}
                  className="rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs gap-1.5"
                >
                  <Camera className="w-3.5 h-3.5" />
                  Use Camera
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => fileUploadRef.current?.click()}
                  className="rounded-xl bg-white text-slate-900 font-bold text-xs gap-1.5"
                >
                  <Upload className="w-3.5 h-3.5" />
                  Upload File
                </Button>
              </div>
              <input
                ref={fileUploadRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => handleFilePick(e.target.files?.[0] || null, captureSide)}
              />
            </div>
          )}
        </div>

        {/* Front & Back Capture Status Pills + Retake */}
        <div className="grid grid-cols-2 gap-3">
          {(["front", "back"] as const).map((side) => {
            const preview = side === "front" ? nidFrontPreview : nidBackPreview;
            const label = side === "front" ? frontLabel : backLabel;
            return (
              <button
                key={side}
                type="button"
                onClick={() => setCaptureSide(side)}
                className={`rounded-2xl border p-3 text-left flex items-center gap-2.5 transition-all ${
                  captureSide === side
                    ? "border-emerald-600 bg-emerald-50/50"
                    : "border-slate-200 bg-white"
                }`}
              >
                {preview ? (
                  <img src={preview} alt={label} className="w-10 h-10 rounded-lg object-cover border" />
                ) : (
                  <div className="w-10 h-10 rounded-lg bg-slate-100 flex items-center justify-center text-slate-400">
                    <Camera className="w-4 h-4" />
                  </div>
                )}
                <div className="min-w-0">
                  <div className="text-xs font-black text-slate-900">{label}</div>
                  <div className={`text-[11px] font-bold ${preview ? "text-emerald-700" : "text-slate-500"}`}>
                    {preview ? "✓ Captured (tap to retake)" : "Tap to capture"}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* OCR Auto-Read & Staff Confirmation (Screen 07 Section 2) */}
      <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div className="text-xs font-black uppercase tracking-wider text-slate-500">
            Read from ID
          </div>
          <span className="text-[11px] font-bold text-emerald-700">
            {ocrLoading ? "Reading ID via OCR..." : "Auto-read · check it"}
          </span>
        </div>

        <div className="space-y-3 text-xs">
          <div>
            <label className="font-bold text-slate-600 block mb-1">Name on ID *</label>
            <Input
              value={idVerif.nameOnId}
              onChange={(e) => {
                const val = e.target.value;
                const matches = val.toLowerCase().includes(customer.firstName.trim().toLowerCase());
                setIdVerif((p) => ({ ...p, nameOnId: val, nameMatchesCustomer: matches }));
              }}
              placeholder="Name printed on ID"
              className="h-10 rounded-xl font-bold"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="font-bold text-slate-600">ID number *</label>
              {isManagerViewer && (
                <button
                  type="button"
                  onClick={() => setShowFullId((s) => !s)}
                  className="text-[11px] font-bold text-emerald-700 inline-flex items-center gap-1"
                >
                  {showFullId ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                  {showFullId ? "Mask" : "Reveal (manager)"}
                </button>
              )}
            </div>
            <Input
              type={showFullId ? "text" : "password"}
              value={idVerif.idNumber}
              onChange={(e) => setIdVerif((p) => ({ ...p, idNumber: e.target.value }))}
              placeholder="Enter or verify ID number"
              className="h-10 rounded-xl font-mono font-bold"
            />
            {idVerif.idNumber && (
              <div className="text-[11px] text-slate-500 mt-1 font-mono">
                Masked view: {maskIdentifierShort(idVerif.idNumber)}
              </div>
            )}
          </div>

          <div>
            <label className="font-bold text-slate-600 block mb-1">Expiry date</label>
            <Input
              value={idVerif.expiryDate}
              onChange={(e) => setIdVerif((p) => ({ ...p, expiryDate: e.target.value }))}
              placeholder="DD/MM/YYYY"
              className="h-10 rounded-xl font-semibold"
            />
          </div>

          <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 border border-slate-200">
            <span className="font-bold text-slate-600">Matches customer</span>
            {idVerif.nameMatchesCustomer ? (
              <span className="text-emerald-700 font-black">✓ Name matches</span>
            ) : (
              <span className="text-amber-700 font-black inline-flex items-center gap-1">
                <AlertTriangle className="w-3.5 h-3.5" /> Review name mismatch
              </span>
            )}
          </div>
        </div>

        <label className="flex items-start gap-2.5 cursor-pointer select-none pt-1">
          <input
            type="checkbox"
            checked={idVerif.confirmedByStaff}
            onChange={(e) => setIdVerif((p) => ({ ...p, confirmedByStaff: e.target.checked }))}
            className="mt-0.5 w-4 h-4 rounded border-slate-300 text-emerald-600"
          />
          <span className="text-xs font-bold text-slate-700">
            I confirm the customer&apos;s ID image is clear, unexpired, and matches the seller details.
          </span>
        </label>
      </div>

      {/* Security Banner + Continue CTA (Screen 07 Section 3) */}
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-3.5 flex items-center gap-2 text-xs font-semibold text-amber-900">
        <Lock className="w-4 h-4 text-amber-600 shrink-0" />
        ID images are encrypted, masked on screen and visible only to managers.
      </div>

      <Button
        type="button"
        disabled={!canContinueToPayment}
        onClick={onContinueToPayment}
        className="w-full h-12 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-black gap-2"
      >
        Continue to payment
        <ChevronRight className="w-4 h-4" />
      </Button>
    </div>
  );
}
