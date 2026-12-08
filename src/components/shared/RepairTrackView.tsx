"use client";

import React, { useEffect, useState } from "react";
import {
  CheckCircle2,
  Clock,
  MapPin,
  Phone,
  Search,
  Wrench,
  AlertTriangle,
} from "lucide-react";

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ||
  "https://api.imoscan.com/api/v1";

export interface PublicTrackStep {
  key: string;
  label: string;
  subtitle: string;
  completed: boolean;
  active: boolean;
}

export interface PublicRepairTrackData {
  jobNumber: string;
  firstName: string;
  device: string;
  repairSummary: string;
  status: string;
  statusLabel: string;
  sideState: "waiting-for-part" | "cant-be-repaired" | null;
  currentStepIndex: number;
  steps: PublicTrackStep[];
  readyBy: string | null;
  quoteP: number;
  paidP: number;
  toPayP: number;
  currencySymbol: string;
  shop: {
    name: string;
    address: string;
    hours: string;
    phone: string;
  };
}

function formatPence(pence: number, symbol = "£"): string {
  const pounds = (Math.abs(Math.round(pence)) / 100).toFixed(2);
  return `${symbol}${pounds}`;
}

function formatReadyBy(value: string | null): string {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

export default function RepairTrackView({
  initialJobCode,
}: {
  initialJobCode?: string;
}) {
  const parsedInitial = React.useMemo(() => {
    if (!initialJobCode) return { job: "", code: "" };
    const cleaned = decodeURIComponent(initialJobCode).trim().toUpperCase();
    const lastDash = cleaned.lastIndexOf("-");
    return lastDash > 0
      ? { job: cleaned.slice(0, lastDash), code: cleaned.slice(lastDash + 1) }
      : { job: "", code: "" };
  }, [initialJobCode]);

  const [job, setJob] = useState(parsedInitial.job);
  const [code, setCode] = useState(parsedInitial.code);
  const [loading, setLoading] = useState(Boolean(initialJobCode));
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<PublicRepairTrackData | null>(null);

  const fetchStatus = async (params: {
    jobCode?: string;
    job?: string;
    code?: string;
  }) => {
    setLoading(true);
    setError(null);
    try {
      const url = params.jobCode
        ? `${API_BASE}/repair-request/public/track/${encodeURIComponent(params.jobCode)}`
        : `${API_BASE}/repair-request/public/track?job=${encodeURIComponent(
            params.job || "",
          )}&code=${encodeURIComponent(params.code || "")}`;
      const res = await fetch(url, { cache: "no-store" });
      const json = await res.json();
      if (!res.ok || !json?.success) {
        setData(null);
        setError(
          json?.message ||
            "Repair job not found. Check your job number and code.",
        );
      } else {
        setData(json.data);
      }
    } catch {
      setError("Unable to reach the tracking server. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!initialJobCode) return;
    let active = true;
    const cleaned = decodeURIComponent(initialJobCode).trim().toUpperCase();
    (async () => {
      try {
        const url = `${API_BASE}/repair-request/public/track/${encodeURIComponent(cleaned)}`;
        const res = await fetch(url, { cache: "no-store" });
        const json = await res.json();
        if (!active) return;
        if (!res.ok || !json?.success) {
          setData(null);
          setError(
            json?.message ||
              "Repair job not found. Check your job number and code.",
          );
        } else {
          setData(json.data);
          setError(null);
        }
      } catch {
        if (active)
          setError("Unable to reach the tracking server. Please try again.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [initialJobCode]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!job.trim() || !code.trim()) {
      setError("Please enter both your job number and 4-character code.");
      return;
    }
    fetchStatus({
      job: job.trim().toUpperCase(),
      code: code.trim().toUpperCase(),
    });
  };

  return (
    <div className="min-h-screen bg-slate-50 py-10 px-4">
      <div className="mx-auto max-w-lg">
        {/* Lookup form */}
        <div className="mb-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-3 flex items-center gap-2">
            <Wrench className="h-5 w-5 text-emerald-600" />
            <h1 className="text-lg font-bold text-slate-900">
              Track Your Repair
            </h1>
          </div>
          <p className="mb-4 text-sm text-slate-600">
            Enter the job number and 4-character code from your booking
            confirmation receipt.
          </p>
          <form
            onSubmit={handleSubmit}
            className="grid grid-cols-1 gap-3 sm:grid-cols-3"
          >
            <input
              type="text"
              placeholder="Job (e.g. RP-1048)"
              value={job}
              onChange={(e) => setJob(e.target.value.toUpperCase())}
              className="rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm uppercase text-slate-900 focus:border-emerald-500 focus:outline-none sm:col-span-1"
            />
            <input
              type="text"
              placeholder="Code (e.g. 7K2Q)"
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              className="rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm uppercase text-slate-900 focus:border-emerald-500 focus:outline-none sm:col-span-1"
            />
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
            >
              <Search className="h-4 w-4" />
              {loading ? "Checking..." : "Check"}
            </button>
          </form>
        </div>

        {error && (
          <div className="mb-6 flex items-start gap-2 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {data && (
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            {/* Header */}
            <div className="border-b border-slate-100 bg-slate-900 p-5 text-white">
              <div className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
                {data.shop.name}
              </div>
              <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-mono text-xl font-bold">
                  Repair {data.jobNumber}
                </h2>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-bold ${
                    data.sideState === "cant-be-repaired"
                      ? "bg-red-500/20 text-red-200"
                      : data.sideState === "waiting-for-part"
                        ? "bg-amber-500/20 text-amber-200"
                        : "bg-emerald-500/20 text-emerald-200"
                  }`}
                >
                  {data.statusLabel}
                </span>
              </div>
              <p className="mt-2 text-sm text-slate-200">
                Hi {data.firstName} &middot; {data.device} ({data.repairSummary}
                )
              </p>
              {data.readyBy && (
                <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-300">
                  <Clock className="h-3.5 w-3.5" />
                  Ready by {formatReadyBy(data.readyBy)}
                </p>
              )}
            </div>

            {/* Steps */}
            <div className="p-5">
              {data.sideState && (
                <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs font-medium text-amber-900">
                  {data.sideState === "waiting-for-part"
                    ? "Current status: Waiting for part to arrive."
                    : "Current status: Unable to repair — please contact the shop."}
                </div>
              )}

              <ol className="space-y-4">
                {data.steps.map((step, idx) => {
                  const isDone = step.completed;
                  const isActive = step.active;
                  return (
                    <li key={step.key} className="flex items-start gap-3">
                      <div
                        className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs font-bold ${
                          isDone
                            ? "border-emerald-600 bg-emerald-600 text-white"
                            : isActive
                              ? "border-emerald-600 bg-emerald-50 text-emerald-700"
                              : "border-slate-300 bg-white text-slate-400"
                        }`}
                      >
                        {isDone ? (
                          <CheckCircle2 className="h-4 w-4" />
                        ) : (
                          idx + 1
                        )}
                      </div>
                      <div className="flex-1">
                        <div
                          className={`text-sm font-semibold ${
                            isDone || isActive
                              ? "text-slate-900"
                              : "text-slate-400"
                          }`}
                        >
                          {step.label}
                        </div>
                        <div
                          className={`text-xs ${
                            isDone || isActive
                              ? "text-slate-600"
                              : "text-slate-400"
                          }`}
                        >
                          {step.subtitle}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ol>

              {/* Financials */}
              <div className="mt-6 grid grid-cols-3 gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-center">
                <div>
                  <div className="text-[11px] font-medium text-slate-500">
                    Quote
                  </div>
                  <div className="text-sm font-bold text-slate-900">
                    {formatPence(data.quoteP, data.currencySymbol)}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] font-medium text-slate-500">
                    Paid
                  </div>
                  <div className="text-sm font-bold text-emerald-700">
                    {formatPence(data.paidP, data.currencySymbol)}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] font-medium text-slate-500">
                    To pay
                  </div>
                  <div className="text-sm font-bold text-slate-900">
                    {formatPence(data.toPayP, data.currencySymbol)}
                  </div>
                </div>
              </div>

              {/* Shop footer */}
              <div className="mt-5 border-t border-slate-100 pt-4 text-xs text-slate-600 space-y-1">
                {data.shop.address && (
                  <div className="flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-slate-400" />
                    <span>{data.shop.address}</span>
                  </div>
                )}
                <div className="flex items-center justify-between gap-2">
                  <span>{data.shop.hours}</span>
                  {data.shop.phone && (
                    <a
                      href={`tel:${data.shop.phone}`}
                      className="inline-flex items-center gap-1 font-semibold text-emerald-700 hover:underline"
                    >
                      <Phone className="h-3.5 w-3.5" />
                      {data.shop.phone}
                    </a>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
