"use client";

import React, { useEffect, useRef, useState } from "react";
import { Printer, RefreshCw } from "lucide-react";

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ||
  "https://api.imoscan.com/api/v1";

export default function UnifiedReceiptPrintFrame({
  resourceType,
  resourceId,
  repairMode = "booking",
  token,
}: {
  resourceType: "invoice" | "repair";
  resourceId: string;
  repairMode?: "booking" | "collection";
  token?: string;
}) {
  const [paperWidth, setPaperWidth] = useState<80 | 58>(80);
  const [isReprint, setIsReprint] = useState(false);
  const [html, setHtml] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  const buildEndpoint = (reprintFlag: boolean, width: 80 | 58) =>
    resourceType === "invoice"
      ? `${API_BASE}/invoice/${encodeURIComponent(resourceId)}/receipt?format=html&paper=${width}&reprint=${reprintFlag ? "1" : "0"}`
      : `${API_BASE}/repair-request/${encodeURIComponent(resourceId)}/receipt?mode=${repairMode}&format=html&paper=${width}&reprint=${reprintFlag ? "1" : "0"}`;

  const loadReceipt = async (reprintFlag: boolean, width: 80 | 58) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(buildEndpoint(reprintFlag, width), {
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        cache: "no-store",
      });
      if (!res.ok) {
        throw new Error("Failed to load receipt");
      }
      const text = await res.text();
      setHtml(text);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load receipt");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!resourceId) return;
    let active = true;
    (async () => {
      try {
        const res = await fetch(buildEndpoint(isReprint, paperWidth), {
          headers: token ? { Authorization: `Bearer ${token}` } : undefined,
          cache: "no-store",
        });
        if (!res.ok) throw new Error("Failed to load receipt");
        const text = await res.text();
        if (active) {
          setHtml(text);
          setError(null);
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Could not load receipt",
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resourceId, resourceType, repairMode, paperWidth]);

  const handlePrint = () => {
    iframeRef.current?.contentWindow?.print();
  };

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setPaperWidth(80)}
          className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${
            paperWidth === 80
              ? "border-slate-900 bg-slate-900 text-white"
              : "border-slate-300 bg-white text-slate-700"
          }`}
        >
          80mm (576px)
        </button>
        <button
          type="button"
          onClick={() => setPaperWidth(58)}
          className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${
            paperWidth === 58
              ? "border-slate-900 bg-slate-900 text-white"
              : "border-slate-300 bg-white text-slate-700"
          }`}
        >
          58mm (384px)
        </button>
        <button
          type="button"
          onClick={() => {
            setIsReprint(true);
            loadReceipt(true, paperWidth);
          }}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Mark Reprint
        </button>
        <button
          type="button"
          onClick={handlePrint}
          disabled={!html || loading}
          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
        >
          <Printer className="h-3.5 w-3.5" />
          Print Receipt
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-xs text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="py-10 text-sm text-slate-500">
          Generating receipt...
        </div>
      ) : (
        <div className="w-full overflow-x-auto rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
          <iframe
            ref={iframeRef}
            title="Customer Receipt"
            srcDoc={html}
            className="mx-auto block border-0 bg-white"
            style={{
              width: paperWidth === 58 ? "384px" : "576px",
              height: "820px",
            }}
          />
        </div>
      )}
    </div>
  );
}
