/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import React, { useState } from "react";
import {
  CheckCircle2,
  Plus,
  ShieldCheck,
  Trash2,
  Loader2,
  AlertCircle,
  ScanLine,
  ChevronRight,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  CATEGORY_FIELD_RULES,
  CATEGORY_LABELS,
  ItemCondition,
  PurchaseDraftLine,
  lookupMarketGuidePrice,
  maskIdentifierShort,
} from "./purchaseFlowConfig";
import { purchaseFlowApi } from "./purchaseFlowApi";

interface StepItemDetailsProps {
  lines: PurchaseDraftLine[];
  activeLineIndex: number;
  setActiveLineIndex: (index: number) => void;
  onUpdateLine: (index: number, next: PurchaseDraftLine) => void;
  onRemoveLine: (index: number) => void;
  onRequestChangeProduct: (index: number, hasEnteredData: boolean) => void;
  onAddAnotherItem: () => void;
  onReviewInvoice: () => void;
  currencySymbol: string;
  isSavingDraft?: boolean;
}

const CONDITIONS: ItemCondition[] = ["New", "A", "B", "C", "Faulty"];

export function StepItemDetails({
  lines,
  activeLineIndex,
  setActiveLineIndex,
  onUpdateLine,
  onRemoveLine,
  onRequestChangeProduct,
  onAddAnotherItem,
  onReviewInvoice,
  currencySymbol,
  isSavingDraft,
}: StepItemDetailsProps) {
  const [checkingUnitIndex, setCheckingUnitIndex] = useState<number | null>(null);
  const line = lines[activeLineIndex];
  if (!line) return null;

  const rules = CATEGORY_FIELD_RULES[line.categoryKey] || CATEGORY_FIELD_RULES.accessories;
  const snap = line.productSnapshot;
  const attrs = line.categoryAttributes || {};

  const updateAttrs = (patch: Record<string, any>) => {
    const updatedAttrs = { ...attrs, ...patch };
    let nextGuide = line.marketGuidePrice;
    if (patch.condition || patch.storage !== undefined) {
      const recalc = lookupMarketGuidePrice(
        snap.model || snap.deviceName,
        updatedAttrs.storage,
        updatedAttrs.condition || "A",
      );
      if (recalc) nextGuide = recalc;
    }
    onUpdateLine(activeLineIndex, {
      ...line,
      categoryAttributes: updatedAttrs,
      marketGuidePrice: nextGuide,
    });
  };

  const toggleIncludedChip = (chip: string) => {
    const current: string[] = Array.isArray(attrs.includedAccessories) ? attrs.includedAccessories : [];
    const next = current.includes(chip) ? current.filter((c) => c !== chip) : [...current, chip];
    updateAttrs({ includedAccessories: next });
  };

  const syncUnitCount = (nextQty: number) => {
    const qty = Math.max(1, Math.floor(nextQty || 1));
    const currentUnits = [...(line.identifiers || [])];
    while (currentUnits.length < qty) {
      currentUnits.push({
        imeiNumber: "",
        serialNumber: "",
        blacklistStatus: "unavailable",
        activationStatus: "unavailable",
        lockStatus: "unavailable",
      });
    }
    onUpdateLine(activeLineIndex, {
      ...line,
      quantity: qty,
      identifiers: currentUnits.slice(0, qty),
    });
  };

  const updateUnit = (unitIdx: number, patch: Record<string, any>) => {
    const nextUnits = (line.identifiers || []).map((u, idx) =>
      idx === unitIdx ? { ...u, ...patch } : u,
    );
    onUpdateLine(activeLineIndex, { ...line, identifiers: nextUnits });
  };

  const runImeiCheck = async (unitIdx: number) => {
    const unit = line.identifiers[unitIdx];
    const imei = unit?.imeiNumber?.trim();
    if (!imei || !/^\d{15}$/.test(imei)) {
      toast.error("Enter a valid 15-digit IMEI before running check");
      return;
    }

    setCheckingUnitIndex(unitIdx);
    updateUnit(unitIdx, {
      blacklistStatus: "pending",
      activationStatus: "pending",
      lockStatus: "pending",
    });

    try {
      const res = await purchaseFlowApi.checkDeviceImei(imei);
      const blacklisted = /blacklisted|lost|stolen/i.test(JSON.stringify(res || ""));
      const fmiOn = /find my[^"]*on|fmi:\s*on|icloud:\s*on/i.test(JSON.stringify(res || ""));
      updateUnit(unitIdx, {
        blacklistStatus: blacklisted ? "blacklisted" : "clean",
        activationStatus: fmiOn ? "locked" : "off",
        lockStatus: /simlock[^"]*locked/i.test(JSON.stringify(res || "")) ? "locked" : "unlocked",
        checkMessage: res?.message || "Verified",
      });
    } catch {
      updateUnit(unitIdx, {
        blacklistStatus: "unavailable",
        activationStatus: "unavailable",
        lockStatus: "unavailable",
        checkMessage: "Live check unavailable",
      });
    } finally {
      setCheckingUnitIndex(null);
    }
  };

  const hasEnteredDetails = Boolean(
    line.notes.trim() ||
      line.unitCost > 0 ||
      line.identifiers.some((u) => u.imeiNumber || u.serialNumber),
  );

  const runningTotal = lines.reduce(
    (sum, item) => sum + Number(item.unitCost || 0) * Math.max(1, Number(item.quantity || 1)),
    0,
  );

  // Build known non-empty spec tiles from catalogue snapshot
  const specTiles = [
    { label: "Brand", value: snap.brand },
    { label: "Released", value: snap.year ? String(snap.year) : "" },
    { label: "Screen", value: attrs.screenSize || snap.specs?.screen || snap.specs?.screenSize },
    { label: "Storage", value: attrs.storage || snap.specs?.storage },
    { label: "Chip", value: attrs.cpu || snap.specs?.chip || snap.specs?.chipset },
    { label: "Model no.", value: snap.modelNumber || snap.partNumber },
    { label: "UPC / EAN", value: line.catalogueBarcode || snap.ean || snap.upc },
  ].filter((t) => Boolean(t.value));

  const marginDiff =
    line.marketGuidePrice && line.unitCost > 0
      ? line.marketGuidePrice - line.unitCost
      : null;

  return (
    <div className="space-y-5">
      {/* Multi-item switcher pills when multiple lines exist */}
      {lines.length > 1 && (
        <div className="flex flex-wrap items-center gap-2">
          {lines.map((l, idx) => (
            <button
              key={l.lineId}
              type="button"
              onClick={() => setActiveLineIndex(idx)}
              className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-bold transition-colors ${
                idx === activeLineIndex
                  ? "border-emerald-600 bg-emerald-600 text-white"
                  : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
              }`}
            >
              <span>
                #{idx + 1} {l.productSnapshot.deviceName}
              </span>
              {lines.length > 1 && (
                <span
                  role="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onRemoveLine(idx);
                  }}
                  className="hover:text-red-200"
                >
                  <Trash2 className="w-3 h-3" />
                </span>
              )}
            </button>
          ))}
        </div>
      )}

      {/* Confirmed Variant + Auto-filled Specs Card (Screen 03 Section 1) */}
      <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            {snap.imageUrl ? (
              <img
                src={snap.imageUrl}
                alt={snap.deviceName}
                className="w-12 h-12 rounded-2xl object-cover border border-slate-200 shrink-0"
              />
            ) : (
              <div className="w-12 h-12 rounded-2xl bg-slate-900 text-white font-black text-sm flex items-center justify-center shrink-0">
                {String(snap.brand || snap.deviceName).slice(0, 3).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                {CATEGORY_LABELS[line.categoryKey] || line.categoryKey}
              </div>
              <h3 className="font-black text-base text-slate-900 truncate">{snap.deviceName}</h3>
              <p className="text-xs text-slate-500 truncate">
                {[attrs.color, snap.brand, attrs.storage].filter(Boolean).join(" · ") || "Catalogue entry"}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onRequestChangeProduct(activeLineIndex, hasEnteredDetails)}
            className="text-xs font-bold text-emerald-700 hover:underline shrink-0"
          >
            Change
          </button>
        </div>

        {specTiles.length > 0 && (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-3.5 space-y-2.5">
            <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-800">
              <CheckCircle2 className="w-4 h-4" />
              Auto-filled from catalogue
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {specTiles.map((s) => (
                <div key={s.label}>
                  <div className="text-[10px] font-bold uppercase text-slate-500">{s.label}</div>
                  <div className="text-xs font-black text-slate-900 truncate">{s.value}</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Staff Unit Details Card (Screen 03 Sections 2-4 & Pages 10-11) */}
      <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm space-y-5">
        <div>
          <h4 className="font-black text-sm text-slate-900">You only fill these</h4>
          <p className="text-xs text-slate-500">Everything else is already done for this category.</p>
        </div>

        {/* Condition Selector */}
        {line.categoryKey !== "vapes" && (
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-700 block">Condition *</label>
            <div className="grid grid-cols-5 gap-2">
              {CONDITIONS.map((cond) => {
                const active = attrs.condition === cond;
                return (
                  <button
                    key={cond}
                    type="button"
                    onClick={() => updateAttrs({ condition: cond })}
                    className={`h-10 rounded-xl border text-xs font-black transition-all ${
                      active
                        ? "border-emerald-600 bg-emerald-50 text-emerald-800 ring-1 ring-emerald-500"
                        : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
                    }`}
                  >
                    {cond}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Battery health & Network Lock (shown only when supported by category) */}
        {(rules.showBatteryHealth || rules.showNetworkLock) && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {rules.showBatteryHealth && (
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 block">Battery health</label>
                <div className="relative">
                  <Input
                    type="number"
                    min={1}
                    max={100}
                    value={attrs.batteryHealth ?? ""}
                    onChange={(e) => updateAttrs({ batteryHealth: e.target.value })}
                    placeholder="e.g. 88"
                    className="h-11 rounded-xl pr-8 font-bold"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                    %
                  </span>
                </div>
              </div>
            )}

            {rules.showNetworkLock && (
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 block">Network</label>
                <div className="grid grid-cols-2 gap-2">
                  {["Unlocked", "Locked"].map((net) => (
                    <button
                      key={net}
                      type="button"
                      onClick={() => updateAttrs({ networkLock: net })}
                      className={`h-11 rounded-xl border text-xs font-bold ${
                        (attrs.networkLock || "Unlocked") === net
                          ? "border-emerald-600 bg-emerald-50 text-emerald-800"
                          : "border-slate-200 text-slate-600"
                      }`}
                    >
                      {net}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Category-specific fields from Pages 10-11 */}
        {rules.extraFields.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {rules.extraFields.map((field) => (
              <div key={field.key} className="space-y-1">
                <label className="text-xs font-bold text-slate-700 block">{field.label}</label>
                {field.type === "select" ? (
                  <select
                    value={attrs[field.key] ?? ""}
                    onChange={(e) => updateAttrs({ [field.key]: e.target.value })}
                    className="w-full h-11 rounded-xl border border-slate-200 px-3 text-sm font-semibold bg-white"
                  >
                    <option value="">Select...</option>
                    {field.options?.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                ) : (
                  <Input
                    type={field.type}
                    value={attrs[field.key] ?? ""}
                    onChange={(e) => updateAttrs({ [field.key]: e.target.value })}
                    placeholder={field.placeholder}
                    className="h-11 rounded-xl font-semibold"
                  />
                )}
              </div>
            ))}
          </div>
        )}

        {/* Separate Unit Identifiers (IMEI / Serial) */}
        {(rules.showImei || rules.showSerial) && (
          <div className="space-y-3 border-t border-slate-100 pt-4">
            <div className="text-xs font-bold text-slate-700">
              Device identifiers {line.quantity > 1 ? `(${line.quantity} units)` : ""}
            </div>
            {line.identifiers.map((unit, uIdx) => (
              <div
                key={`unit-${uIdx}`}
                className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-2.5"
              >
                {line.quantity > 1 && (
                  <div className="text-[11px] font-black uppercase text-slate-500">
                    Unit #{uIdx + 1}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {rules.showImei && (
                    <div className="space-y-1">
                      <label className="text-[11px] font-bold text-slate-600">IMEI (15 digits)</label>
                      <div className="flex gap-1.5">
                        <Input
                          value={unit.imeiNumber}
                          onChange={(e) => updateUnit(uIdx, { imeiNumber: e.target.value })}
                          placeholder="35••••••••••••4"
                          className="h-10 rounded-xl bg-white font-mono text-xs"
                        />
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={checkingUnitIndex === uIdx}
                          onClick={() => void runImeiCheck(uIdx)}
                          className="h-10 rounded-xl text-xs font-bold gap-1 shrink-0"
                        >
                          {checkingUnitIndex === uIdx ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <ScanLine className="w-3.5 h-3.5 text-emerald-600" />
                          )}
                          Check
                        </Button>
                      </div>
                    </div>
                  )}

                  {rules.showSerial && (
                    <div className="space-y-1">
                      <label className="text-[11px] font-bold text-slate-600">Serial number</label>
                      <Input
                        value={unit.serialNumber}
                        onChange={(e) => updateUnit(uIdx, { serialNumber: e.target.value })}
                        placeholder="Device serial number"
                        className="h-10 rounded-xl bg-white font-mono text-xs"
                      />
                    </div>
                  )}
                </div>

                {/* Blacklist / Activation / Lock Check result badge — only shown accurately per state */}
                {unit.imeiNumber && (
                  <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
                    {unit.blacklistStatus === "pending" && (
                      <span className="text-amber-700 bg-amber-100 px-2.5 py-0.5 rounded-full">
                        Check pending...
                      </span>
                    )}
                    {unit.blacklistStatus === "clean" && (
                      <>
                        <span className="inline-flex items-center gap-1 text-emerald-700 bg-emerald-100 px-2.5 py-0.5 rounded-full">
                          <ShieldCheck className="w-3 h-3" /> Not blacklisted
                        </span>
                        <span className="inline-flex items-center gap-1 text-emerald-700 bg-emerald-100 px-2.5 py-0.5 rounded-full">
                          {unit.activationStatus === "off" ? "Find My off" : "Find My locked"}
                        </span>
                      </>
                    )}
                    {unit.blacklistStatus === "blacklisted" && (
                      <span className="inline-flex items-center gap-1 text-red-700 bg-red-100 px-2.5 py-0.5 rounded-full">
                        <AlertCircle className="w-3 h-3" /> Flagged / Blacklisted
                      </span>
                    )}
                    {unit.blacklistStatus === "unavailable" && (
                      <span className="text-slate-500">
                        {unit.checkMessage || "Run check to verify blacklist / activation lock"} ·{" "}
                        {maskIdentifierShort(unit.imeiNumber)}
                      </span>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Included accessories / contents */}
        {rules.includedChips.length > 0 && (
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-700 block">Included</label>
            <div className="flex flex-wrap gap-2">
              {rules.includedChips.map((chip) => {
                const selected = Array.isArray(attrs.includedAccessories) && attrs.includedAccessories.includes(chip);
                return (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => toggleIncludedChip(chip)}
                    className={`rounded-xl border px-3 py-1.5 text-xs font-bold transition-colors ${
                      selected
                        ? "border-emerald-600 bg-emerald-50 text-emerald-800"
                        : "border-slate-200 bg-white text-slate-600"
                    }`}
                  >
                    {chip}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Side-by-side Qty & Purchase price (visible side by side on mobile/narrow screens!) */}
        <div className="grid grid-cols-2 gap-3 pt-2">
          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-700 block">Qty</label>
            <Input
              type="number"
              min={1}
              value={line.quantity}
              onChange={(e) => syncUnitCount(Number(e.target.value))}
              className="h-12 rounded-2xl font-black text-base"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-700 block">Purchase price *</label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-black text-slate-500">
                {currencySymbol}
              </span>
              <Input
                type="number"
                min={0}
                step="0.01"
                value={line.unitCost === 0 ? "" : line.unitCost}
                onChange={(e) =>
                  onUpdateLine(activeLineIndex, {
                    ...line,
                    unitCost: e.target.value === "" ? 0 : Math.max(0, Number(e.target.value)),
                  })
                }
                placeholder="0.00"
                className="h-12 pl-8 rounded-2xl font-black text-base"
              />
            </div>
          </div>
        </div>

        {/* Grade-based Market Guide & Margin Indicator */}
        {line.marketGuidePrice && (
          <div className="rounded-2xl bg-slate-50 border border-slate-200 px-3.5 py-2.5 flex items-center justify-between text-xs">
            <div>
              <span className="text-slate-500 font-semibold">
                Market guide (Grade {attrs.condition || "A"}):{" "}
              </span>
              <strong className="text-slate-900">
                {currencySymbol}
                {line.marketGuidePrice.toFixed(2)}
              </strong>
            </div>
            {marginDiff !== null && (
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                  marginDiff >= 0
                    ? "bg-emerald-100 text-emerald-800"
                    : "bg-amber-100 text-amber-800"
                }`}
              >
                {marginDiff >= 0 ? "Good margin" : "Above guide"}
              </span>
            )}
          </div>
        )}

        {/* Notes (optional) */}
        <div className="space-y-1">
          <label className="text-xs font-bold text-slate-700 block">Notes (optional)</label>
          <Input
            value={line.notes}
            onChange={(e) => onUpdateLine(activeLineIndex, { ...line, notes: e.target.value })}
            placeholder="e.g. light scratch on frame"
            className="h-11 rounded-2xl"
          />
        </div>
      </div>

      {/* Screen 03 Footer CTAs */}
      <div className="space-y-2.5">
        <Button
          type="button"
          variant="outline"
          onClick={onAddAnotherItem}
          className="w-full h-12 rounded-2xl border-emerald-500 text-emerald-700 font-black gap-2"
        >
          <Plus className="w-4 h-4" />
          Add another item
        </Button>

        <Button
          type="button"
          disabled={isSavingDraft}
          onClick={onReviewInvoice}
          className="w-full h-13 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-sm gap-2 shadow-lg shadow-emerald-600/20"
        >
          {isSavingDraft ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Saving draft...
            </>
          ) : (
            <>
              Review invoice · {currencySymbol}
              {runningTotal.toFixed(2)}
              <ChevronRight className="w-4 h-4" />
            </>
          )}
        </Button>
      </div>
    </div>
  );
}
