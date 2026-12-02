"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ShieldCheck,
  Smartphone,
  Banknote,
  FileText,
  CheckCircle2,
  AlertCircle,
  Info,
} from "lucide-react";

interface ConsentLineSummary {
  name: string;
  variantSummary?: string;
  condition?: string;
  maskedIdentifier?: string;
  quantity: number;
  unitCost: number;
  lineTotal: number;
}

interface ConsentData {
  id: string;
  reference: string;
  secureToken: string;
  customerName: string;
  itemName: string;
  lineItemsSummary?: ConsentLineSummary[];
  agreedValue: number;
  currency: string;
  paymentMethod: string;
  status:
    | "pending"
    | "customer_accepted"
    | "verified"
    | "approved"
    | "declined"
    | "expired";
  shopName: string;
  shopLogo?: string | null;
  expiresAt: string;
  approvedAt?: string;
  termsVersion: string;
  revealCode?: string;
  termsSnapshot?: {
    quickTermsUrl?: string;
    fullTermsUrl?: string;
    termsVersion?: string;
    bullets?: string[];
    privacyNoticeSummary?: string;
  };
}

export default function CustomerConsentPage() {
  const params = useParams();
  const router = useRouter();
  const token = params?.token as string;

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [consent, setConsent] = useState<ConsentData | null>(null);
  const [revealedCode, setRevealedCode] = useState<string>("");

  // Screen 06: 1 = Review & Agree, 2 = Code Revealed (after customer taps "I agree"), 3 = Verified/Approved
  const [step, setStep] = useState<1 | 2 | 3>(1);

  const [confirmAge18, setConfirmAge18] = useState(false);
  const [confirmOwnership, setConfirmOwnership] = useState(false);
  const [confirmTermsAgreed, setConfirmTermsAgreed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  const apiBase =
    process.env.NEXT_PUBLIC_API_URL || "https://api.imoscan.com/api/v1";

  useEffect(() => {
    if (!token) return;

    async function fetchConsent() {
      try {
        setLoading(true);
        setError("");
        const res = await fetch(`${apiBase}/consent/public/${token}`);
        const data = await res.json();

        if (!res.ok || !data.success) {
          throw new Error(data.message || "Unable to load consent request");
        }

        const c: ConsentData = data.data;
        setConsent(c);
        if (c.revealCode) setRevealedCode(c.revealCode);

        if (c.status === "approved") {
          setStep(3);
        } else if (c.status === "customer_accepted") {
          setStep(2);
        } else if (c.status === "expired" || c.status === "declined") {
          setError("This consent request has expired or was declined.");
        } else {
          setStep(1);
        }
      } catch (err: unknown) {
        const msg =
          err instanceof Error ? err.message : "Failed to load consent request";
        setError(msg);
      } finally {
        setLoading(false);
      }
    }

    void fetchConsent();
  }, [token, apiBase]);

  const handleAgreeAndRevealCode = async () => {
    if (!confirmAge18 || !confirmOwnership || !confirmTermsAgreed) {
      setSubmitError("Please confirm all required declarations before clicking I agree.");
      return;
    }

    try {
      setSubmitting(true);
      setSubmitError("");

      const res = await fetch(`${apiBase}/consent/approve/${token}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          confirmAge18,
          confirmOwnership,
          confirmTermsAgreed,
          deviceMetadata:
            typeof window !== "undefined" ? window.navigator.userAgent : "Browser",
        }),
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.message || "Failed to record agreement");
      }

      const code = data.data?.revealCode || "";
      setRevealedCode(code);
      setStep(data.data?.approved ? 3 : 2);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to confirm agreement";
      setSubmitError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDecline = async () => {
    if (!confirm("Are you sure you want to decline this transaction?")) return;
    try {
      await fetch(`${apiBase}/consent/decline/${token}`, { method: "POST" });
      router.push("/");
    } catch {
      // ignore
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4 text-white">
        <div className="w-10 h-10 border-3 border-emerald-500 border-t-transparent rounded-full animate-spin mb-4" />
        <p className="text-slate-400 text-sm">Loading consent request...</p>
      </div>
    );
  }

  if (error || !consent) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4 text-white">
        <div className="max-w-md w-full bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center shadow-xl">
          <div className="w-14 h-14 bg-red-500/10 text-red-400 rounded-full flex items-center justify-center mx-auto mb-4">
            <AlertCircle className="w-7 h-7" />
          </div>
          <h2 className="text-xl font-bold mb-2">Consent Request Expired or Invalid</h2>
          <p className="text-slate-400 text-sm mb-6 leading-relaxed">
            {error ||
              "This consent link is no longer valid or has already expired. Ask the shop to send a fresh link."}
          </p>
          <Link
            href="/"
            className="inline-block bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-semibold px-6 py-2.5 rounded-xl transition"
          >
            Return to Homepage
          </Link>
        </div>
      </div>
    );
  }

  const lines =
    consent.lineItemsSummary && consent.lineItemsSummary.length > 0
      ? consent.lineItemsSummary
      : [
          {
            name: consent.itemName,
            quantity: 1,
            unitCost: consent.agreedValue,
            lineTotal: consent.agreedValue,
          },
        ];

  const termsBullets =
    consent.termsSnapshot?.bullets && consent.termsSnapshot.bullets.length > 0
      ? consent.termsSnapshot.bullets
      : [
          "I own this item and can sell it",
          "I agree my ID can be photographed and kept for the legal record period",
          "I accept the shop's purchase terms",
        ];

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4 sm:p-6 text-white">
      <div className="w-full max-w-[440px] bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow-2xl flex flex-col">
        <div className="px-5 py-3.5 bg-slate-950/70 border-b border-slate-800 flex items-center justify-between text-xs text-slate-400">
          <span className="font-semibold text-emerald-400 tracking-wider">imoscan.com</span>
          <span className="bg-slate-800 px-2 py-0.5 rounded text-[11px] font-mono">
            {consent.reference}
          </span>
        </div>

        <div className="p-6 flex-1 flex flex-col">
          {/* Shop Header */}
          <div className="flex items-center gap-3 mb-5">
            {consent.shopLogo ? (
              <img
                src={consent.shopLogo}
                alt={consent.shopName}
                className="w-10 h-10 rounded-xl object-contain bg-white p-1"
              />
            ) : (
              <div className="w-10 h-10 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center font-black text-xs text-emerald-400">
                {consent.shopName.slice(0, 3).toUpperCase()}
              </div>
            )}
            <div>
              <h2 className="text-base font-bold text-slate-100">
                Confirm your sale to {consent.shopName}
              </h2>
              <p className="text-[11px] text-slate-400">Terms v{consent.termsVersion}</p>
            </div>
          </div>

          {/* STEP 1: REVIEW DETAILS & TAP I AGREE (Screen 06) */}
          {step === 1 && (
            <div className="flex-1 flex flex-col">
              <p className="text-xs text-slate-300 mb-3 font-medium">
                Hi <strong>{consent.customerName}</strong>, please check and agree:
              </p>

              {/* Items Summary */}
              <div className="bg-slate-950 rounded-2xl border border-slate-800 p-4 mb-4 space-y-3 text-xs">
                {lines.map((line, i) => (
                  <div key={i} className="flex items-start justify-between gap-3">
                    <div>
                      <div className="font-bold text-slate-100 flex items-center gap-1.5">
                        <Smartphone className="w-3.5 h-3.5 text-emerald-400" />
                        {line.name}
                        {line.quantity > 1 ? ` × ${line.quantity}` : ""}
                      </div>
                      <div className="text-[11px] text-slate-400 mt-0.5">
                        {[
                          line.condition ? `Grade ${line.condition}` : "",
                          line.maskedIdentifier ? `IMEI/SN ${line.maskedIdentifier}` : "",
                          new Date().toLocaleDateString(),
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </div>
                    </div>
                    <div className="font-mono font-bold text-emerald-400 shrink-0">
                      {consent.currency} {Number(line.lineTotal).toFixed(2)}
                    </div>
                  </div>
                ))}

                <div className="border-t border-slate-800 pt-2.5 flex items-center justify-between">
                  <span className="text-slate-400 flex items-center gap-1.5 font-semibold">
                    <Banknote className="w-4 h-4" /> Total agreed payout
                  </span>
                  <span className="font-mono font-extrabold text-base text-emerald-400">
                    {consent.currency} {Number(consent.agreedValue).toFixed(2)}
                  </span>
                </div>
              </div>

              {/* Terms Bullets + Links */}
              <div className="bg-slate-950/60 border border-slate-800 rounded-2xl p-3.5 mb-4 text-xs space-y-2">
                <ul className="list-disc pl-4 space-y-1 text-slate-300">
                  {termsBullets.map((b, i) => (
                    <li key={i}>{b}</li>
                  ))}
                </ul>
                <div className="pt-1 flex gap-3">
                  <Link
                    href="/terms-conditions"
                    target="_blank"
                    className="text-[11px] text-emerald-400 font-semibold flex items-center gap-1 hover:underline"
                  >
                    <FileText className="w-3 h-3" /> Read full terms
                  </Link>
                  <Link
                    href="/privacy-policy"
                    target="_blank"
                    className="text-[11px] text-slate-400 font-semibold flex items-center gap-1 hover:underline"
                  >
                    <Info className="w-3 h-3" /> Privacy notice
                  </Link>
                </div>
              </div>

              {/* Confirmation Checkboxes */}
              <div className="space-y-2.5 mb-4 text-xs">
                <label className="flex items-start gap-2.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={confirmAge18}
                    onChange={(e) => setConfirmAge18(e.target.checked)}
                    className="mt-0.5 w-4 h-4 rounded border-slate-700 bg-slate-950 text-emerald-500"
                  />
                  <span className="text-slate-300">I confirm I am aged 18 or over.</span>
                </label>
                <label className="flex items-start gap-2.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={confirmOwnership}
                    onChange={(e) => setConfirmOwnership(e.target.checked)}
                    className="mt-0.5 w-4 h-4 rounded border-slate-700 bg-slate-950 text-emerald-500"
                  />
                  <span className="text-slate-300">
                    I own these items, have the right to sell them, and accounts (iCloud / Google) are removed.
                  </span>
                </label>
                <label className="flex items-start gap-2.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={confirmTermsAgreed}
                    onChange={(e) => setConfirmTermsAgreed(e.target.checked)}
                    className="mt-0.5 w-4 h-4 rounded border-slate-700 bg-slate-950 text-emerald-500"
                  />
                  <span className="text-slate-300 font-semibold">I agree to the terms</span>
                </label>
              </div>

              {submitError && (
                <div className="mb-3 text-xs font-semibold text-red-400 bg-red-500/10 border border-red-500/20 rounded-xl p-3 text-center">
                  {submitError}
                </div>
              )}

              <div className="space-y-2 mt-auto">
                <button
                  type="button"
                  onClick={handleAgreeAndRevealCode}
                  disabled={
                    submitting ||
                    !confirmAge18 ||
                    !confirmOwnership ||
                    !confirmTermsAgreed
                  }
                  className="w-full bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 font-extrabold py-3.5 rounded-xl transition text-sm"
                >
                  {submitting ? "Generating code..." : "I agree"}
                </button>
                <button
                  type="button"
                  onClick={handleDecline}
                  className="w-full text-slate-400 hover:text-slate-200 font-semibold py-2 text-xs"
                >
                  Decline
                </button>
              </div>
            </div>
          )}

          {/* STEP 2: CODE REVEALED AFTER CUSTOMER AGREEMENT (Screen 06 Section 3) */}
          {step === 2 && (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-4 space-y-5">
              <div className="w-14 h-14 bg-emerald-500/15 text-emerald-400 rounded-2xl flex items-center justify-center border border-emerald-500/30">
                <ShieldCheck className="w-8 h-8" />
              </div>

              <div>
                <h2 className="text-lg font-extrabold text-white">
                  Your code (show the shop)
                </h2>
                <p className="text-xs text-slate-400 mt-1">
                  Tell or show this 6-digit code to the staff member to unlock ID capture.
                </p>
              </div>

              <div className="w-full bg-slate-950 border-2 border-emerald-500/50 rounded-2xl py-5 px-4">
                <div className="font-mono text-3xl font-black tracking-[0.25em] text-emerald-400">
                  {revealedCode
                    ? `${revealedCode.slice(0, 3)} ${revealedCode.slice(3)}`
                    : "••••••"}
                </div>
                <div className="text-[11px] text-slate-400 mt-2">
                  Ref {consent.reference} · Agreed {consent.currency} {Number(consent.agreedValue).toFixed(2)}
                </div>
              </div>

              <p className="text-[11px] text-slate-400 leading-relaxed">
                By agreeing, you confirmed ownership and consent for ID verification in accordance with the 28-day retention notice.
              </p>
            </div>
          )}

          {/* STEP 3: APPROVED BY SHOP */}
          {step === 3 && (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-6 space-y-4">
              <div className="w-16 h-16 bg-emerald-500/20 text-emerald-400 rounded-full flex items-center justify-center border border-emerald-500/30">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h2 className="text-xl font-bold text-slate-100">Consent Verified &amp; Recorded</h2>
              <p className="text-xs text-slate-400 max-w-xs leading-relaxed">
                Thank you, <strong>{consent.customerName}</strong>. Reference{" "}
                <strong className="text-slate-200">{consent.reference}</strong> has been verified by{" "}
                {consent.shopName}.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
