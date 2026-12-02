"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import {
  ArrowLeft,
  Calendar,
  Camera,
  Check,
  CheckCircle2,
  Copy,
  Cpu,
  HardDrive,
  Layers,
  Monitor,
  PackageCheck,
  Palette,
  QrCode,
  Receipt,
  Scale,
  SearchX,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Tag,
  Wifi,
  Ruler,
  Radio,
  Gauge,
} from "lucide-react";
import { toast } from "sonner";
import {
  CatalogLookupResult,
  CatalogProductItem,
  CatalogProductVariation,
} from "../types/scanDevice.types";
import {
  lookupCatalogBarcodeApi,
  searchCatalogProductsApi,
} from "../api/scanDevice.api";

interface CatalogScanResultViewProps {
  result: CatalogLookupResult;
  onBack: () => void;
  onSelectResult?: (updated: CatalogLookupResult) => void;
}

const SPEC_ORDER = [
  "Release Year",
  "Display",
  "Chip",
  "Memory (Storage)",
  "RAM",
  "GPU",
  "VRAM",
  "Resolution",
  "Refresh Rate",
  "Case Size",
  "Rear Camera",
  "Front Camera",
  "Connectivity",
  "SIM",
  "Colour",
  "Model Number",
  "Part Number",
  "UPC/EAN",
  "Dimensions",
  "Weight",
];

function preferredBarcode(item?: CatalogProductItem | null, fallbackCode = ""): string {
  if (!item) return fallbackCode;
  return (
    String(item.ean || item.upc || item.barcode || item.gtin14 || item.sku || "").trim() ||
    fallbackCode
  );
}

function buildFallbackSpecs(
  rawSpecs: Record<string, string> | undefined,
  item: CatalogProductItem | null,
  fallbackCode: string,
): Record<string, string> {
  const result: Record<string, string> = {};
  if (rawSpecs) {
    for (const [k, v] of Object.entries(rawSpecs)) {
      if (k.trim() && v && String(v).trim() && String(v).trim() !== "-") {
        result[k.trim()] = String(v).trim();
      }
    }
  }
  if (Object.keys(result).length === 0 && item) {
    const nested = (item.specs || {}) as Record<string, unknown>;
    const put = (label: string, val: unknown) => {
      const s = val == null ? "" : String(val).trim();
      if (s && s !== "-") result[label] = s;
    };
    put("Release Year", item.year ?? nested.year);
    put("Display", nested.display);
    put("Chip", nested.chip);
    put("Memory (Storage)", item.storage);
    put("RAM", nested.ram);
    put("GPU", nested.gpu);
    put("VRAM", nested.vram);
    put("Resolution", nested.resolution);
    put("Refresh Rate", nested.refreshRate);
    put("Case Size", nested.caseSize);
    put("Rear Camera", nested.rearCamera);
    put("Front Camera", nested.frontCamera);
    put("Connectivity", item.connectivity ?? nested.connectivity);
    put("SIM", nested.sim);
    put("Colour", item.colour);
    put("Model Number", item.modelNumber);
    put("Part Number", item.partNumber);
    put("UPC/EAN", preferredBarcode(item, fallbackCode));
    put("Dimensions", nested.dimensions);
    put("Weight", nested.weight);
  }
  return result;
}

function colourHexForName(name: string): string {
  const n = name.toLowerCase();
  if (n.includes("black") || n.includes("midnight") || n.includes("graphite")) return "#1F2937";
  if (n.includes("white") || n.includes("starlight")) return "#F3F4F6";
  if (n.includes("silver") || n.includes("titanium") || n.includes("grey") || n.includes("gray")) {
    return "#9CA3AF";
  }
  if (n.includes("blue") || n.includes("navy") || n.includes("ultramarine")) return "#1D4ED8";
  if (n.includes("orange") || n.includes("copper")) return "#EA580C";
  if (n.includes("green") || n.includes("sage") || n.includes("teal")) return "#16A34A";
  if (n.includes("gold") || n.includes("desert") || n.includes("yellow")) return "#D97706";
  if (n.includes("pink") || n.includes("rose")) return "#EC4899";
  if (n.includes("purple") || n.includes("lavender")) return "#7C3AED";
  if (n.includes("red")) return "#DC2626";
  return "#84CC16";
}

function specIcon(label: string) {
  const k = label.toLowerCase();
  if (k.includes("year")) return Calendar;
  if (k.includes("display") || k.includes("resolution")) return Monitor;
  if (k.includes("chip") || k.includes("gpu") || k.includes("ram")) return Cpu;
  if (k.includes("memory") || k.includes("storage") || k.includes("vram")) return HardDrive;
  if (k.includes("camera")) return Camera;
  if (k.includes("connect")) return Wifi;
  if (k.includes("sim")) return Radio;
  if (k.includes("colour") || k.includes("color")) return Palette;
  if (k.includes("model")) return Smartphone;
  if (k.includes("part")) return Tag;
  if (k.includes("upc") || k.includes("ean")) return QrCode;
  if (k.includes("dimension") || k.includes("size")) return Ruler;
  if (k.includes("weight")) return Scale;
  if (k.includes("refresh")) return Gauge;
  return Sparkles;
}

export const CatalogScanResultView = ({
  result,
  onBack,
  onSelectResult,
}: CatalogScanResultViewProps) => {
  const router = useRouter();
  const pathname = usePathname();
  const isShopkeeperRoute = pathname?.startsWith("/shopkeeper");

  const [payload, setPayload] = useState<CatalogLookupResult>(result);
  const [isSwitching, setIsSwitching] = useState(false);

  useEffect(() => {
    setPayload(result);
  }, [result]);

  const activeItem = payload.item || payload.candidates?.[0] || null;
  const candidates = payload.candidates || [];
  const variations = payload.variations || [];
  const variantMatrix = payload.variantMatrix || [];

  const memoryOptions = useMemo(() => {
    if (payload.memoryOptions && payload.memoryOptions.length > 0) {
      return payload.memoryOptions;
    }
    const seen = new Set<string>();
    const list: string[] = [];
    for (const v of variantMatrix) {
      const s = String(v.storage || "").trim();
      if (s && !seen.has(s.toLowerCase())) {
        seen.add(s.toLowerCase());
        list.push(s);
      }
    }
    return list;
  }, [payload.memoryOptions, variantMatrix]);

  const structuredSpecs = useMemo(
    () => buildFallbackSpecs(payload.structuredSpecs, activeItem, payload.code),
    [payload.structuredSpecs, activeItem, payload.code],
  );

  const orderedSpecs = useMemo(() => {
    const entries: Array<[string, string]> = [];
    const seen = new Set<string>();
    for (const key of SPEC_ORDER) {
      if (structuredSpecs[key]) {
        entries.push([key, structuredSpecs[key]]);
        seen.add(key);
      }
    }
    for (const [k, v] of Object.entries(structuredSpecs)) {
      if (!seen.has(k) && v) {
        entries.push([k, v]);
      }
    }
    return entries;
  }, [structuredSpecs]);

  const reloadByBarcode = async (
    barcode: string,
    fallbackItem?: CatalogProductItem | null,
  ) => {
    setIsSwitching(true);
    try {
      const fresh = await lookupCatalogBarcodeApi(barcode, false);
      if (fresh?.item) {
        const merged: CatalogLookupResult = {
          ...fresh,
          candidates:
            candidates.length > 1 && (!fresh.candidates || fresh.candidates.length <= 1)
              ? candidates
              : fresh.candidates,
        };
        setPayload(merged);
        onSelectResult?.(merged);
        return;
      }
    } catch {
      // Fallback below
    } finally {
      setIsSwitching(false);
    }

    if (fallbackItem) {
      const updated: CatalogLookupResult = {
        ...payload,
        item: fallbackItem,
        structuredSpecs: buildFallbackSpecs(undefined, fallbackItem, payload.code),
      };
      setPayload(updated);
      onSelectResult?.(updated);
    }
  };

  const handleSelectColorVariant = async (variation: CatalogProductVariation) => {
    const targetColour = variation.colour.toLowerCase().trim();
    const currentStorage = String(activeItem?.storage || "").toLowerCase().trim();

    let match =
      variantMatrix.find(
        (v) =>
          String(v.colour || "").toLowerCase().trim() === targetColour &&
          (!currentStorage ||
            String(v.storage || "").toLowerCase().trim() === currentStorage),
      ) ||
      variantMatrix.find(
        (v) => String(v.colour || "").toLowerCase().trim() === targetColour,
      ) ||
      variation.sampleItem ||
      null;

    const code = match
      ? preferredBarcode(match, variation.barcode || "")
      : String(variation.barcode || "");
    if (code && code !== preferredBarcode(activeItem, "")) {
      await reloadByBarcode(code, match);
    } else if (match) {
      const updated: CatalogLookupResult = {
        ...payload,
        item: match,
        structuredSpecs: buildFallbackSpecs(undefined, match, payload.code),
      };
      setPayload(updated);
    }
  };

  const handleSelectMemory = async (storage: string) => {
    const targetStorage = storage.trim().toLowerCase();
    const currentColour = String(activeItem?.colour || "").toLowerCase().trim();

    let match: CatalogProductItem | null =
      variantMatrix.find(
        (v) =>
          String(v.storage || "").toLowerCase().trim() === targetStorage &&
          (!currentColour ||
            String(v.colour || "").toLowerCase().trim() === currentColour),
      ) ||
      variantMatrix.find(
        (v) => String(v.storage || "").toLowerCase().trim() === targetStorage,
      ) ||
      null;

    if (!match && activeItem?.model) {
      setIsSwitching(true);
      try {
        const res = await searchCatalogProductsApi({
          query: `${activeItem.model} ${storage}`,
          brand: activeItem.brand,
          limit: 12,
        });
        if (res.results.length > 0) {
          match =
            res.results.find(
              (r) =>
                String(r.storage || "").toLowerCase().trim() === targetStorage &&
                (!currentColour ||
                  String(r.colour || "").toLowerCase().trim() === currentColour),
            ) || res.results[0];
        }
      } catch {
        // Ignore and keep current state
      } finally {
        setIsSwitching(false);
      }
    }

    if (!match) return;
    const code = preferredBarcode(match, "");
    if (code && code !== preferredBarcode(activeItem, "")) {
      await reloadByBarcode(code, match);
    } else {
      setPayload({
        ...payload,
        item: match,
        structuredSpecs: buildFallbackSpecs(undefined, match, payload.code),
      });
    }
  };

  const handleCopyText = async (text: string, label: string) => {
    if (!text) return;
    await navigator.clipboard.writeText(text);
    toast.success(`${label} copied`);
  };

  const handleCopyAllSpecs = async () => {
    if (!activeItem) return;
    const lines = [
      String(activeItem.deviceName || activeItem.model || "Product"),
      `UPC/EAN: ${preferredBarcode(activeItem, payload.code)}`,
      ...orderedSpecs.map(([k, v]) => `${k}: ${v}`),
    ];
    await navigator.clipboard.writeText(lines.join("\n"));
    toast.success("Full product specifications copied");
  };

  const code = preferredBarcode(activeItem, payload.code);
  const isPreloaded = payload.isPreloaded !== false;
  const isMulti = payload.status === "multiple" && candidates.length > 1;
  const isFound = Boolean(activeItem) && payload.status !== "not_found" && payload.status !== "invalid_barcode";

  const activeVariantSub = [activeItem?.storage, activeItem?.colour]
    .filter(Boolean)
    .join(" – ");

  return (
    <div className="min-h-full p-4 md:p-10 bg-background font-poppins">
      <div className="max-w-4xl mx-auto space-y-5">
        {/* Top bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 rounded-2xl border border-border bg-card px-4 py-2.5 text-sm font-bold text-foreground hover:border-[#84CC16] transition-all cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Scanner
          </button>

          <h1 className="text-xl md:text-2xl font-black text-foreground tracking-tight">
            Scan Result
          </h1>

          {isFound && (
            <button
              type="button"
              onClick={handleCopyAllSpecs}
              className="inline-flex items-center gap-2 rounded-2xl border border-border bg-card px-4 py-2.5 text-sm font-bold text-foreground hover:border-[#84CC16] transition-all cursor-pointer"
            >
              <Copy className="w-4 h-4 text-[#84CC16]" />
              Copy Specs
            </button>
          )}
        </div>

        {/* Callout 2: Verification Status */}
        <div
          className={`flex items-center gap-4 rounded-3xl border p-4 md:p-5 ${
            !isFound
              ? "border-red-500/30 bg-red-500/10"
              : isMulti
                ? "border-amber-500/30 bg-amber-500/10"
                : "border-emerald-500/30 bg-emerald-500/10"
          }`}
        >
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-white ${
              !isFound
                ? "bg-red-500"
                : isMulti
                  ? "bg-amber-500"
                  : "bg-emerald-500"
            }`}
          >
            {!isFound ? (
              <SearchX className="h-6 w-6" />
            ) : isMulti ? (
              <Layers className="h-6 w-6" />
            ) : (
              <CheckCircle2 className="h-6 w-6" />
            )}
          </div>
          <div>
            <p className="text-base md:text-lg font-extrabold text-foreground">
              {!isFound
                ? payload.status === "invalid_barcode"
                  ? "Invalid Barcode"
                  : "Product Not Found"
                : isMulti
                  ? "Multiple Matches Found"
                  : "Item Verified"}
            </p>
            <p
              className={`text-xs md:text-sm font-semibold ${
                !isFound
                  ? "text-red-600 dark:text-red-400"
                  : isMulti
                    ? "text-amber-700 dark:text-amber-400"
                    : "text-emerald-700 dark:text-emerald-400"
              }`}
            >
              {!isFound
                ? payload.validationReason ||
                  payload.message ||
                  "No matching item found in IMOSCAN Product Catalog"
                : isMulti
                  ? `${candidates.length} catalog matches found — select the exact variant below`
                  : `Match found in ${payload.sourceLabel || "IMOSCAN Product Catalog"}`}
            </p>
          </div>
        </div>

        {isSwitching && (
          <div className="h-1 w-full overflow-hidden rounded-full bg-muted">
            <div className="h-full w-1/2 animate-pulse rounded-full bg-[#84CC16]" />
          </div>
        )}

        {/* Multiple matches selector */}
        {candidates.length > 1 && (
          <div className="rounded-3xl border border-border bg-card p-5 space-y-3">
            <p className="text-sm font-bold text-foreground">
              Select Matching Product Variant
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {candidates.slice(0, 8).map((cand, idx) => {
                const candCode = preferredBarcode(cand, "");
                const selected = candCode === code;
                const candTitle =
                  cand.deviceName || `${cand.brand || ""} ${cand.model || ""}`.trim();
                const candMeta = [cand.storage, cand.colour, cand.modelNumber]
                  .filter(Boolean)
                  .join(" • ");
                return (
                  <button
                    key={`${candCode}-${idx}`}
                    type="button"
                    onClick={() => reloadByBarcode(candCode, cand)}
                    className={`flex items-center justify-between gap-3 rounded-2xl border p-3 text-left transition-all cursor-pointer ${
                      selected
                        ? "border-[#84CC16] bg-[#84CC16]/10"
                        : "border-border bg-background hover:border-[#84CC16]/50"
                    }`}
                  >
                    <div>
                      <p className="text-sm font-bold text-foreground">{candTitle}</p>
                      {candMeta && (
                        <p className="text-xs text-muted-foreground">{candMeta}</p>
                      )}
                    </div>
                    {selected && <Check className="h-4 w-4 text-[#84CC16] shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {activeItem ? (
          <>
            {/* Callout 3 & 4: Product Image + Header + Preloaded Catalog Badge */}
            <div className="rounded-3xl border border-border bg-card p-5 md:p-6">
              <div className="flex flex-col sm:flex-row gap-5 items-start">
                <div className="w-full sm:w-40 h-44 rounded-2xl border border-border bg-white flex items-center justify-center p-3 shrink-0 overflow-hidden">
                  {activeItem.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={activeItem.imageUrl}
                      alt={activeItem.deviceName || activeItem.model || "Product"}
                      className="max-h-full max-w-full object-contain"
                    />
                  ) : (
                    <div className="flex flex-col items-center gap-2 text-muted-foreground">
                      <PackageCheck className="h-10 w-10 text-[#84CC16]" />
                      <span className="text-xs font-bold uppercase tracking-wider">
                        {activeItem.brand || "IMOSCAN"}
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex-1 space-y-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    {activeItem.brand && (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1 text-xs font-bold text-foreground">
                        {activeItem.brand}
                      </span>
                    )}
                    {activeItem.category && (
                      <span className="inline-flex items-center rounded-full bg-[#84CC16]/15 px-3 py-1 text-xs font-bold text-[#65a30d] dark:text-[#a3e635]">
                        {activeItem.category}
                      </span>
                    )}
                  </div>

                  <h2 className="text-2xl font-black text-foreground leading-tight">
                    {activeItem.deviceName || activeItem.model}
                  </h2>

                  {activeVariantSub && (
                    <p className="text-base font-bold text-foreground/90">
                      {activeVariantSub}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-sm text-muted-foreground">
                    {activeItem.modelNumber && (
                      <span>
                        Model:{" "}
                        <strong className="text-foreground">
                          {activeItem.modelNumber}
                        </strong>
                      </span>
                    )}
                    {code && (
                      <button
                        type="button"
                        onClick={() => handleCopyText(code, "UPC/EAN")}
                        className="inline-flex items-center gap-1.5 hover:text-foreground transition-colors cursor-pointer"
                      >
                        <span>
                          UPC/EAN:{" "}
                          <strong className="font-mono text-foreground">
                            {code}
                          </strong>
                        </span>
                        <Copy className="h-3.5 w-3.5 text-[#84CC16]" />
                      </button>
                    )}
                  </div>

                  <div className="pt-1">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1 text-xs font-extrabold ${
                        isPreloaded
                          ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                          : "border-blue-500/40 bg-blue-500/15 text-blue-700 dark:text-blue-300"
                      }`}
                    >
                      <Check className="h-3.5 w-3.5" />
                      {isPreloaded ? "Preloaded Catalog" : "External Catalog Lookup"}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Callout 5: Full Specifications */}
            <div className="rounded-3xl border border-border bg-card p-5 md:p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-base md:text-lg font-extrabold text-foreground flex items-center gap-2">
                  <span className="h-7 w-7 rounded-xl bg-[#84CC16]/15 flex items-center justify-center">
                    <PackageCheck className="h-4 w-4 text-[#65a30d]" />
                  </span>
                  Specifications
                </h3>
              </div>

              {orderedSpecs.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Basic catalog item matched. Extended hardware specs are not listed for this SKU.
                </p>
              ) : (
                <div className="divide-y divide-border/60">
                  {orderedSpecs.map(([label, value]) => {
                    const IconComponent = specIcon(label);
                    return (
                      <div
                        key={label}
                        className="grid grid-cols-1 sm:grid-cols-[200px_1fr] gap-1 sm:gap-4 py-3 text-sm items-start"
                      >
                        <div className="flex items-center gap-2.5 text-muted-foreground font-medium">
                          <IconComponent className="h-4 w-4 shrink-0" />
                          <span>{label}</span>
                        </div>
                        <div className="font-semibold text-foreground break-words">
                          {value}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Callout 6: Variants (Same Model) */}
            {variations.length > 0 && (
              <div className="rounded-3xl border border-border bg-card p-5 md:p-6">
                <h3 className="text-base md:text-lg font-extrabold text-foreground flex items-center gap-2 mb-4">
                  <Palette className="h-4 w-4 text-[#84CC16]" />
                  Variants (Same Model)
                </h3>
                <div className="flex gap-3 overflow-x-auto pb-2">
                  {variations.map((v) => {
                    const selected =
                      v.colour.toLowerCase().trim() ===
                      String(activeItem.colour || "").toLowerCase().trim();
                    return (
                      <button
                        key={v.colour}
                        type="button"
                        disabled={isSwitching}
                        onClick={() => handleSelectColorVariant(v)}
                        className={`relative flex w-28 shrink-0 flex-col items-center gap-2 rounded-2xl border p-3 transition-all cursor-pointer ${
                          selected
                            ? "border-emerald-500 bg-emerald-500/10 ring-2 ring-emerald-500/20"
                            : "border-border bg-background hover:border-[#84CC16]/60"
                        }`}
                      >
                        {selected && (
                          <span className="absolute right-2 top-2 rounded-full bg-emerald-500 p-0.5 text-white">
                            <Check className="h-3 w-3" />
                          </span>
                        )}
                        <div className="h-16 w-16 flex items-center justify-center rounded-xl bg-white p-1 border border-border/50 overflow-hidden">
                          {v.imageUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={v.imageUrl}
                              alt={v.colour}
                              className="max-h-full max-w-full object-contain"
                            />
                          ) : (
                            <span
                              className="h-8 w-8 rounded-full border border-border"
                              style={{ backgroundColor: colourHexForName(v.colour) }}
                            />
                          )}
                        </div>
                        <span className="text-xs font-bold text-foreground text-center line-clamp-1">
                          {v.colour}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Callout 7: Memory Options */}
            {memoryOptions.length > 0 && (
              <div className="rounded-3xl border border-border bg-card p-5 md:p-6">
                <h3 className="text-base md:text-lg font-extrabold text-foreground flex items-center gap-2 mb-4">
                  <HardDrive className="h-4 w-4 text-emerald-500" />
                  Memory Options
                </h3>
                <div className="flex flex-wrap gap-2.5">
                  {memoryOptions.map((mem) => {
                    const selected =
                      mem.toLowerCase().trim() ===
                      String(activeItem.storage || "").toLowerCase().trim();
                    return (
                      <button
                        key={mem}
                        type="button"
                        disabled={isSwitching}
                        onClick={() => handleSelectMemory(mem)}
                        className={`rounded-2xl border px-5 py-2.5 text-sm font-bold transition-all cursor-pointer ${
                          selected
                            ? "border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                            : "border-border bg-background text-foreground hover:border-[#84CC16]"
                        }`}
                      >
                        {mem}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Flow Step 5: Use for Purchase / Invoice */}
            {isShopkeeperRoute && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => router.push("/shopkeeper/invoice/create-invoice")}
                  className="inline-flex items-center justify-center gap-2 rounded-2xl border-2 border-[#84CC16] bg-card px-5 py-3.5 text-sm font-extrabold text-foreground hover:bg-[#84CC16]/10 transition-all cursor-pointer"
                >
                  <Receipt className="h-4 w-4 text-[#84CC16]" />
                  Use in Invoice
                </button>
                <button
                  type="button"
                  onClick={() => router.push("/shopkeeper/invoice/purchase-invoice")}
                  className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#84CC16] hover:bg-[#76b813] px-5 py-3.5 text-sm font-black text-white shadow-lg shadow-lime-500/20 transition-all cursor-pointer"
                >
                  <ShoppingBag className="h-4 w-4" />
                  Use in Purchase
                </button>
              </div>
            )}
          </>
        ) : (
          <div className="rounded-3xl border border-border bg-card p-8 text-center space-y-4">
            <SearchX className="h-12 w-12 text-muted-foreground mx-auto" />
            <div>
              <p className="text-base font-bold text-foreground">
                Searched: {payload.code}
              </p>
              <p className="text-sm text-muted-foreground mt-1 max-w-md mx-auto">
                Scan a UPC/EAN barcode on the box, enter a manufacturer model number (e.g. A3526), SKU, or product name.
              </p>
            </div>
            <button
              type="button"
              onClick={onBack}
              className="rounded-2xl bg-[#84CC16] hover:bg-[#76b813] px-6 py-3 text-sm font-black text-white transition-all cursor-pointer"
            >
              Scan Another Product
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
