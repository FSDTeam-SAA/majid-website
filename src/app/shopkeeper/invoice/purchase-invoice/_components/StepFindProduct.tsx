/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import React, { useEffect, useRef, useState } from "react";
import { BrowserMultiFormatReader } from "@zxing/library";
import {
  Search,
  ScanLine,
  Plus,
  ChevronRight,
  ChevronLeft,
  Camera,
  X,
  AlertTriangle,
  Smartphone,
  Laptop,
  Tablet,
  Wind,
  Gamepad2,
  Blocks,
  Sparkles,
  Home,
  CameraIcon,
  Plane,
  Watch,
  Headphones,
  Loader2,
  SparklesIcon,
} from "lucide-react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  CATEGORY_LABELS,
  PurchaseCategoryKey,
  PurchaseDraftLine,
  SCREEN_01_CATEGORY_TILES,
  mapCatalogueCandidateToLine,
  validateGtinClient,
} from "./purchaseFlowConfig";
import { purchaseFlowApi } from "./purchaseFlowApi";

const CATEGORY_ICONS: Record<string, React.ReactNode> = {
  phones: <Smartphone className="w-5 h-5" />,
  laptops: <Laptop className="w-5 h-5" />,
  tablets: <Tablet className="w-5 h-5" />,
  vapes: <Wind className="w-5 h-5" />,
  gaming: <Gamepad2 className="w-5 h-5" />,
  toys: <Blocks className="w-5 h-5" />,
  "health-beauty": <Sparkles className="w-5 h-5" />,
  "home-appliances": <Home className="w-5 h-5" />,
  cameras: <CameraIcon className="w-5 h-5" />,
  drones: <Plane className="w-5 h-5" />,
  accessories: <Watch className="w-5 h-5" />,
  audio: <Headphones className="w-5 h-5" />,
};

interface StepFindProductProps {
  existingItemsCount: number;
  onSelectLine: (line: PurchaseDraftLine) => void;
  onReviewDraft?: () => void;
}

export function StepFindProduct({
  existingItemsCount,
  onSelectLine,
  onReviewDraft,
}: StepFindProductProps) {
  const [selectedCategory, setSelectedCategory] = useState<PurchaseCategoryKey | null>(null);
  const [selectedSubType, setSelectedSubType] = useState<string>("");
  const [selectedBrand, setSelectedBrand] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState<string>("");

  const [results, setResults] = useState<any[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [recentItems, setRecentItems] = useState<any[]>([]);

  // Conflict disambiguation modal
  const [conflictCandidates, setConflictCandidates] = useState<any[]>([]);
  const [conflictCode, setConflictCode] = useState<string>("");

  // Model-family variant refinement modal
  const [variantModalData, setVariantModalData] = useState<{
    baseCandidate: any;
    variants: any[];
    storages: string[];
    colours: string[];
    connectivities: string[];
  } | null>(null);
  const [chosenStorage, setChosenStorage] = useState("");
  const [chosenColour, setChosenColour] = useState("");
  const [chosenConnectivity, setChosenConnectivity] = useState("");

  // Custom manual entry modal
  const [showCustomModal, setShowCustomModal] = useState(false);
  const [customName, setCustomName] = useState("");
  const [customBrand, setCustomBrand] = useState("");
  const [customModelNo, setCustomModelNo] = useState("");

  // Barcode webcam scanner
  const [scannerOpen, setScannerOpen] = useState(false);
  const [cameraPermissionError, setCameraPermissionError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const readerRef = useRef<BrowserMultiFormatReader | null>(null);

  const activeCategoryConfig = SCREEN_01_CATEGORY_TILES.find((c) => c.key === selectedCategory);
  const activeSubTypeConfig = activeCategoryConfig?.subTypes?.find((s) => s.key === selectedSubType);

  // Load shop-specific recently bought products
  useEffect(() => {
    let active = true;
    purchaseFlowApi
      .getRecentlyBought(selectedCategory || undefined)
      .then((rows) => {
        if (active) setRecentItems(rows || []);
      })
      .catch(() => {
        if (active) setRecentItems([]);
      });
    return () => {
      active = false;
    };
  }, [selectedCategory]);

  // Auto-select first sub-type tile on Screen 02 when entering a category with subtypes
  useEffect(() => {
    if (activeCategoryConfig?.subTypes && activeCategoryConfig.subTypes.length > 0 && !selectedSubType) {
      setSelectedSubType(activeCategoryConfig.subTypes[0].key);
    }
  }, [activeCategoryConfig, selectedSubType]);

  // Debounced live search
  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (!trimmed && !selectedCategory) {
      setResults([]);
      return;
    }

    const timer = setTimeout(async () => {
      setIsSearching(true);
      setLookupError(null);
      try {
        const res = await purchaseFlowApi.searchCatalogue({
          query: trimmed || undefined,
          category: selectedCategory || undefined,
          subType: selectedSubType || undefined,
          brand: selectedBrand || undefined,
          limit: 24,
        });
        setResults(res.results || []);
      } catch {
        setResults([]);
      } finally {
        setIsSearching(false);
      }
    }, 220);

    return () => clearTimeout(timer);
  }, [searchQuery, selectedCategory, selectedSubType, selectedBrand]);

  // Barcode webcam scanner lifecycle
  useEffect(() => {
    if (!scannerOpen) {
      readerRef.current?.reset();
      readerRef.current = null;
      return;
    }

    let cancelled = false;
    setCameraPermissionError(null);
    const reader = new BrowserMultiFormatReader();
    readerRef.current = reader;

    const startCamera = async () => {
      try {
        if (!videoRef.current) return;
        await reader.decodeFromVideoDevice(null, videoRef.current, (res) => {
          if (cancelled || !res) return;
          const rawBarcode = res.getText().trim();
          if (rawBarcode) {
            setScannerOpen(false);
            setSearchQuery(rawBarcode);
            void handleBarcodeLookup(rawBarcode);
          }
        });
      } catch (err: any) {
        if (!cancelled) {
          setCameraPermissionError(
            err?.name === "NotAllowedError"
              ? "Camera permission denied. Type the barcode into the search box instead."
              : "Unable to access camera on this device. You can type the barcode manually.",
          );
        }
      }
    };

    const id = setTimeout(startCamera, 120);
    return () => {
      cancelled = true;
      clearTimeout(id);
      reader.reset();
    };
  }, [scannerOpen]);

  const handleBarcodeLookup = async (rawInput?: string) => {
    const code = (rawInput ?? searchQuery).trim();
    if (!code) return;

    const gtinCheck = validateGtinClient(code);
    if (gtinCheck.isNumeric && !gtinCheck.valid) {
      setLookupError(gtinCheck.reason || "Invalid barcode check digit.");
      return;
    }

    setIsSearching(true);
    setLookupError(null);
    try {
      const lookup = await purchaseFlowApi.lookupBarcode(code, true);
      if (lookup.status === "invalid_barcode") {
        setLookupError(lookup.validationReason || "Invalid barcode.");
        return;
      }
      if (lookup.status === "multiple" && lookup.candidates.length > 1) {
        setConflictCode(code);
        setConflictCandidates(lookup.candidates);
        return;
      }
      if (lookup.status === "exact" && lookup.item) {
        onSelectLine(
          mapCatalogueCandidateToLine(
            lookup.item,
            selectedCategory || undefined,
            selectedSubType || undefined,
          ),
        );
        return;
      }
      setLookupError(
        lookup.message ||
          "Barcode not found. Search by model name, scan again, or add a custom item manually.",
      );
    } catch {
      setLookupError("Lookup failed. Try searching by model or adding a custom item manually.");
    } finally {
      setIsSearching(false);
    }
  };

  const handleCandidateSelect = async (candidate: any) => {
    // Check if candidate already has an unambiguous variant (storage + barcode/partNumber)
    if (candidate.partNumber || candidate.barcode || candidate.ean || candidate.upc) {
      // Also check if multiple variants share this model name when clicked from text search
      const modelName = String(candidate.model || "").trim();
      if (!candidate.storage && modelName) {
        try {
          const family = await purchaseFlowApi.getModelVariants({
            model: modelName,
            brand: candidate.brand,
            category: selectedCategory || undefined,
          });
          if (family.totalVariants > 1 && (family.storages.length > 1 || family.colours.length > 1 || family.connectivities.length > 1)) {
            setChosenStorage(family.storages[0] || "");
            setChosenColour(family.colours[0] || "");
            setChosenConnectivity(family.connectivities[0] || "");
            setVariantModalData({
              baseCandidate: candidate,
              variants: family.variants,
              storages: family.storages,
              colours: family.colours,
              connectivities: family.connectivities,
            });
            return;
          }
        } catch {
          // Proceed directly with candidate if variants endpoint unavailable
        }
      }
    }

    onSelectLine(
      mapCatalogueCandidateToLine(
        candidate,
        selectedCategory || undefined,
        selectedSubType || undefined,
      ),
    );
  };

  const confirmVariantChoice = () => {
    if (!variantModalData) return;
    const match =
      variantModalData.variants.find((v) => {
        const sOk = !chosenStorage || !v.storage || v.storage === chosenStorage;
        const cOk = !chosenColour || !v.colour || v.colour === chosenColour;
        const kOk = !chosenConnectivity || !v.connectivity || v.connectivity === chosenConnectivity;
        return sOk && cOk && kOk;
      }) || {
        ...variantModalData.baseCandidate,
        storage: chosenStorage || variantModalData.baseCandidate.storage,
        colour: chosenColour || variantModalData.baseCandidate.colour,
        connectivity: chosenConnectivity || variantModalData.baseCandidate.connectivity,
      };
    setVariantModalData(null);
    onSelectLine(
      mapCatalogueCandidateToLine(match, selectedCategory || undefined, selectedSubType || undefined),
    );
  };

  const handleSelectRecent = (recent: any) => {
    onSelectLine(
      mapCatalogueCandidateToLine(
        {
          deviceName: recent.deviceName,
          brand: recent.brand,
          model: recent.model || recent.deviceName,
          modelNumber: recent.modelNumber,
          partNumber: recent.partNumber,
          upc: recent.upc,
          ean: recent.ean,
          barcode: recent.ean || recent.upc || "",
          imageUrl: recent.imageUrl,
          category: recent.categoryKey,
          storage: recent.storage,
          colour: recent.color,
        },
        (recent.categoryKey as PurchaseCategoryKey) || selectedCategory || undefined,
        recent.subType,
      ),
    );
  };

  const handleCreateCustomItem = () => {
    if (!customName.trim()) {
      toast.error("Enter a product name for your custom item");
      return;
    }
    const line = mapCatalogueCandidateToLine(
      {
        deviceName: customName.trim(),
        brand: customBrand.trim() || undefined,
        model: customName.trim(),
        modelNumber: customModelNo.trim() || undefined,
        barcode: /^\d+$/.test(searchQuery.trim()) ? searchQuery.trim() : undefined,
        category: selectedCategory || "accessories",
      },
      selectedCategory || "accessories",
      selectedSubType || undefined,
    );
    setShowCustomModal(false);
    setCustomName("");
    setCustomBrand("");
    setCustomModelNo("");
    onSelectLine(line);
  };

  const ANDROID_BRANDS = ["Samsung", "Google", "OnePlus", "Xiaomi", "Motorola", "Sony", "ASUS", "Nothing"];

  return (
    <div className="space-y-6">
      {/* Unified Search + Barcode Input (Screen 01 / 02) */}
      <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
        {selectedCategory && (
          <div className="flex items-center justify-between text-xs">
            <button
              type="button"
              onClick={() => {
                setSelectedCategory(null);
                setSelectedSubType("");
                setSelectedBrand("");
                setLookupError(null);
              }}
              className="inline-flex items-center gap-1 font-bold text-[#155E63] hover:underline"
            >
              <ChevronLeft className="w-4 h-4" />
              Purchase &gt; {CATEGORY_LABELS[selectedCategory] || selectedCategory}
            </button>
            <span className="text-slate-400 font-semibold">12 categories index connected</span>
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <Input
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setLookupError(null);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  if (/^\d{8,14}$/.test(searchQuery.trim())) {
                    void handleBarcodeLookup();
                  }
                }
              }}
              placeholder="Search model, A-number (e.g. A3293), part no., SKU, or typed UPC/EAN"
              className="h-12 pl-10 pr-20 rounded-2xl border-slate-200 bg-slate-50 font-semibold"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setLookupError(null);
                }}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-500 hover:text-slate-900"
              >
                Clear
              </button>
            )}
          </div>

          <div className="flex gap-2">
            {/^\d{6,14}$/.test(searchQuery.trim()) && (
              <Button
                type="button"
                onClick={() => void handleBarcodeLookup()}
                disabled={isSearching}
                className="h-12 rounded-2xl bg-[#155E63] hover:bg-[#114A4E] text-white font-bold px-4"
              >
                Lookup barcode
              </Button>
            )}
            <Button
              type="button"
              onClick={() => setScannerOpen(true)}
              className="h-12 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-4 gap-2"
              title="Scan box barcode with camera"
            >
              <ScanLine className="w-4 h-4" />
              Scan Barcode
            </Button>
          </div>
        </div>

        {/* Barcode validation / not-found fallback banner */}
        {lookupError && (
          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5 text-xs text-amber-900">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">{lookupError}</p>
                <p className="text-amber-700 mt-0.5">
                  Search by model name above, scan again, or add a custom item manually.
                </p>
              </div>
            </div>
            <div className="flex gap-2 shrink-0">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="rounded-xl text-xs font-bold"
                onClick={() => setScannerOpen(true)}
              >
                Scan again
              </Button>
              <Button
                type="button"
                size="sm"
                className="rounded-xl text-xs font-bold bg-[#155E63] text-white"
                onClick={() => setShowCustomModal(true)}
              >
                Add custom item
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Category Filter Grid (Screen 01) OR Sub-type & Search Workspace (Screen 02) */}
      {!selectedCategory && !searchQuery.trim() ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-black text-slate-900">What are you buying?</h2>
            <span className="text-xs font-bold text-slate-500">
              12 categories (displays &amp; GPUs also searchable above)
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {SCREEN_01_CATEGORY_TILES.map((cat, idx) => (
              <button
                key={cat.key}
                type="button"
                onClick={() => {
                  setSelectedCategory(cat.key);
                  setSelectedSubType(cat.subTypes?.[0]?.key || "");
                  setSelectedBrand("");
                }}
                className={`group text-left rounded-2xl border p-4 transition-all hover:shadow-md ${
                  idx === 0
                    ? "border-emerald-500/60 bg-emerald-50/40 hover:bg-emerald-50"
                    : "border-slate-200 bg-white hover:border-emerald-400"
                }`}
              >
                <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center mb-3 group-hover:bg-emerald-600 group-hover:text-white transition-colors">
                  {CATEGORY_ICONS[cat.key] || <Smartphone className="w-5 h-5" />}
                </div>
                <div className="font-black text-sm text-slate-900">{cat.label}</div>
                <div className="text-[11px] font-medium text-slate-500 mt-0.5">{cat.subtitle}</div>
              </button>
            ))}
          </div>

          {/* Shop-specific Recently Bought chips even on Home */}
          {recentItems.length > 0 && (
            <div className="rounded-3xl border border-slate-200 bg-white p-5 space-y-2.5">
              <div className="text-[11px] font-black uppercase tracking-wider text-slate-400">
                Recently bought in this shop
              </div>
              <div className="flex flex-wrap gap-2">
                {recentItems.map((recent, idx) => (
                  <button
                    key={`${recent.deviceName}-${idx}`}
                    type="button"
                    onClick={() => handleSelectRecent(recent)}
                    className="rounded-full border border-slate-200 bg-slate-50 hover:border-emerald-500 hover:bg-emerald-50 px-3.5 py-1.5 text-xs font-bold text-slate-700 transition-colors"
                  >
                    {recent.deviceName}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {/* Sub-type selection cards synced with search (Screen 02 step 1) */}
          {activeCategoryConfig?.subTypes && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {activeCategoryConfig.subTypes.map((st) => {
                const active = selectedSubType === st.key;
                return (
                  <button
                    key={st.key}
                    type="button"
                    onClick={() => {
                      setSelectedSubType(st.key);
                      setSelectedBrand("");
                    }}
                    className={`text-left rounded-2xl border p-4 transition-all ${
                      active
                        ? "border-emerald-600 bg-emerald-50/70 ring-1 ring-emerald-500"
                        : "border-slate-200 bg-white hover:border-slate-300"
                    }`}
                  >
                    <div className="font-black text-sm text-slate-900">{st.label}</div>
                    <div className="text-xs text-slate-500 mt-0.5">{st.subtitle}</div>
                  </button>
                );
              })}
            </div>
          )}

          {/* Brand filter chips for Android phones/laptops/tablets (Screen 02) */}
          {activeSubTypeConfig?.showBrandFilter && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-slate-500">Brand filter:</span>
              <button
                type="button"
                onClick={() => setSelectedBrand("")}
                className={`rounded-full px-3 py-1 text-xs font-bold border ${
                  !selectedBrand
                    ? "bg-[#155E63] text-white border-[#155E63]"
                    : "bg-white text-slate-600 border-slate-200"
                }`}
              >
                All brands
              </button>
              {ANDROID_BRANDS.map((b) => (
                <button
                  key={b}
                  type="button"
                  onClick={() => setSelectedBrand(selectedBrand === b ? "" : b)}
                  className={`rounded-full px-3 py-1 text-xs font-bold border ${
                    selectedBrand === b
                      ? "bg-[#155E63] text-white border-[#155E63]"
                      : "bg-white text-slate-600 border-slate-200 hover:border-slate-400"
                  }`}
                >
                  {b}
                </button>
              ))}
            </div>
          )}

          {/* Ranked Results List (Screen 02 step 2 & 3) */}
          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black uppercase tracking-wider text-slate-400">
                {isSearching ? "Searching catalogues..." : `${results.length} matches`}
              </span>
              {isSearching && <Loader2 className="w-4 h-4 animate-spin text-emerald-600" />}
            </div>

            {results.length === 0 && !isSearching ? (
              <div className="py-8 text-center space-y-2">
                <p className="text-sm font-bold text-slate-700">No matching catalogue items found</p>
                <p className="text-xs text-slate-500">
                  Try another search term, clear filters, or add a custom item below.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {results.map((item, idx) => (
                  <button
                    key={item._id || `${item.barcode}-${idx}`}
                    type="button"
                    onClick={() => void handleCandidateSelect(item)}
                    className="w-full py-3 px-2 flex items-center justify-between gap-3 hover:bg-emerald-50/50 rounded-xl transition-colors text-left"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {item.imageUrl ? (
                        <img
                          src={item.imageUrl}
                          alt={item.deviceName}
                          className="w-10 h-10 rounded-xl object-cover border border-slate-200 shrink-0 bg-white"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-xl bg-slate-900 text-white font-black text-xs flex items-center justify-center shrink-0">
                          {String(item.brand || item.deviceName || "IT").slice(0, 2).toUpperCase()}
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="font-bold text-sm text-slate-900 truncate">
                          {item.deviceName}
                        </div>
                        <div className="text-xs text-slate-500 flex flex-wrap gap-x-2">
                          <span>{item.brand || "Unknown"}</span>
                          {item.year && <span>· {item.year}</span>}
                          {item.storage && <span>· {item.storage}</span>}
                          {item.colour && <span>· {item.colour}</span>}
                          {(item.modelNumber || item.partNumber) && (
                            <span className="font-mono text-[11px] text-slate-400">
                              · {item.modelNumber || item.partNumber}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                  </button>
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowCustomModal(true)}
              className="w-full rounded-2xl border border-dashed border-emerald-400 bg-emerald-50/40 hover:bg-emerald-50 p-3 text-xs font-bold text-emerald-800 flex items-center justify-center gap-2 transition-colors"
            >
              <Plus className="w-4 h-4" />
              Not listed? Add custom {selectedCategory ? CATEGORY_LABELS[selectedCategory] || "item" : "item"} manually
            </button>
          </div>

          {/* Shop-specific Recently Bought chips */}
          {recentItems.length > 0 && (
            <div className="rounded-3xl border border-slate-200 bg-white p-5 space-y-2.5">
              <div className="text-[11px] font-black uppercase tracking-wider text-slate-400">
                Recently bought in this shop
              </div>
              <div className="flex flex-wrap gap-2">
                {recentItems.map((recent, idx) => (
                  <button
                    key={`${recent.deviceName}-${idx}`}
                    type="button"
                    onClick={() => handleSelectRecent(recent)}
                    className="rounded-full border border-slate-200 bg-slate-50 hover:border-emerald-500 hover:bg-emerald-50 px-3.5 py-1.5 text-xs font-bold text-slate-700 transition-colors"
                  >
                    {recent.deviceName}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Manual Entry Footer Bar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <button
          type="button"
          onClick={() => setShowCustomModal(true)}
          className="flex-1 rounded-2xl border border-slate-200 bg-white hover:border-emerald-500 p-4 flex items-center justify-between transition-colors shadow-sm"
        >
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-slate-100 flex items-center justify-center text-slate-700">
              <Plus className="w-4 h-4" />
            </div>
            <div className="text-left">
              <div className="text-sm font-black text-slate-900">Can&apos;t find it?</div>
              <div className="text-xs text-slate-500">Add a custom item manually</div>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-slate-400" />
        </button>

        {existingItemsCount > 0 && onReviewDraft && (
          <Button
            type="button"
            onClick={onReviewDraft}
            className="h-auto py-4 px-6 rounded-2xl bg-[#155E63] hover:bg-[#114A4E] text-white font-black"
          >
            Back to draft ({existingItemsCount} {existingItemsCount === 1 ? "item" : "items"})
          </Button>
        )}
      </div>

      {/* Barcode Conflict Selection Dialog (Screen 02 / Page 12) */}
      <Dialog open={conflictCandidates.length > 0} onOpenChange={(open) => !open && setConflictCandidates([])}>
        <DialogContent className="rounded-3xl max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-lg font-black">
              Multiple Matches for Barcode {conflictCode}
            </DialogTitle>
          </DialogHeader>
          <p className="text-xs text-slate-500">
            This barcode matched multiple catalogue entries. Select the exact variant on the box:
          </p>
          <div className="space-y-2 max-h-80 overflow-y-auto">
            {conflictCandidates.map((cand, idx) => (
              <button
                key={`${cand.barcode}-${idx}`}
                type="button"
                onClick={() => {
                  const sel = mapCatalogueCandidateToLine(
                    cand,
                    selectedCategory || undefined,
                    selectedSubType || undefined,
                  );
                  setConflictCandidates([]);
                  onSelectLine(sel);
                }}
                className="w-full text-left rounded-2xl border border-slate-200 hover:border-emerald-500 hover:bg-emerald-50/40 p-3.5 transition-colors"
              >
                <div className="font-bold text-sm text-slate-900">{cand.deviceName}</div>
                <div className="text-xs text-slate-500 mt-0.5">
                  {[cand.brand, cand.storage, cand.colour, cand.modelNumber, cand.partNumber]
                    .filter(Boolean)
                    .join(" · ")}
                </div>
              </button>
            ))}
          </div>
        </DialogContent>
      </Dialog>

      {/* Variant Refinement Dialog (Screen 02 step 3) */}
      <Dialog open={Boolean(variantModalData)} onOpenChange={(open) => !open && setVariantModalData(null)}>
        <DialogContent className="rounded-3xl max-w-md">
          <DialogHeader>
            <DialogTitle className="text-lg font-black">
              Select Variant Options
            </DialogTitle>
          </DialogHeader>
          {variantModalData && (
            <div className="space-y-4">
              <div className="text-sm font-bold text-slate-700">
                {variantModalData.baseCandidate.brand} {variantModalData.baseCandidate.model}
              </div>

              {variantModalData.storages.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-xs font-bold text-slate-500">Storage</div>
                  <div className="flex flex-wrap gap-2">
                    {variantModalData.storages.map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setChosenStorage(st)}
                        className={`rounded-xl border px-3 py-1.5 text-xs font-bold ${
                          chosenStorage === st
                            ? "border-emerald-600 bg-emerald-50 text-emerald-800"
                            : "border-slate-200 text-slate-700"
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {variantModalData.colours.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-xs font-bold text-slate-500">Colour</div>
                  <div className="flex flex-wrap gap-2">
                    {variantModalData.colours.map((col) => (
                      <button
                        key={col}
                        type="button"
                        onClick={() => setChosenColour(col)}
                        className={`rounded-xl border px-3 py-1.5 text-xs font-bold ${
                          chosenColour === col
                            ? "border-emerald-600 bg-emerald-50 text-emerald-800"
                            : "border-slate-200 text-slate-700"
                        }`}
                      >
                        {col}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {variantModalData.connectivities.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-xs font-bold text-slate-500">Connectivity</div>
                  <div className="flex flex-wrap gap-2">
                    {variantModalData.connectivities.map((conn) => (
                      <button
                        key={conn}
                        type="button"
                        onClick={() => setChosenConnectivity(conn)}
                        className={`rounded-xl border px-3 py-1.5 text-xs font-bold ${
                          chosenConnectivity === conn
                            ? "border-emerald-600 bg-emerald-50 text-emerald-800"
                            : "border-slate-200 text-slate-700"
                        }`}
                      >
                        {conn}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <Button
                type="button"
                onClick={confirmVariantChoice}
                className="w-full h-11 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
              >
                Use this variant
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Webcam Barcode Scanner Dialog */}
      <Dialog open={scannerOpen} onOpenChange={setScannerOpen}>
        <DialogContent className="rounded-3xl max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base font-black">
              <Camera className="w-4 h-4 text-emerald-600" />
              Scan Box Barcode (UPC / EAN)
            </DialogTitle>
          </DialogHeader>
          {cameraPermissionError ? (
            <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 text-xs font-semibold text-amber-900">
              {cameraPermissionError}
            </div>
          ) : (
            <div className="relative w-full h-60 rounded-2xl bg-black overflow-hidden">
              <video ref={videoRef} className="w-full h-full object-cover" muted playsInline />
              <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                <div className="w-56 h-28 border-2 border-dashed border-emerald-400 rounded-xl" />
              </div>
            </div>
          )}
          <Button
            type="button"
            variant="outline"
            onClick={() => setScannerOpen(false)}
            className="rounded-xl font-bold"
          >
            <X className="w-4 h-4 mr-1" /> Close Scanner
          </Button>
        </DialogContent>
      </Dialog>

      {/* Custom Manual Item Dialog */}
      <Dialog open={showCustomModal} onOpenChange={setShowCustomModal}>
        <DialogContent className="rounded-3xl max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-lg font-black">
              <SparklesIcon className="w-4 h-4 text-emerald-600" />
              Add Custom Item
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <label className="text-xs font-bold text-slate-600 mb-1 block">
                Category
              </label>
              <select
                value={selectedCategory || "accessories"}
                onChange={(e) => setSelectedCategory(e.target.value as PurchaseCategoryKey)}
                className="w-full h-11 rounded-xl border border-slate-200 px-3 text-sm font-semibold bg-white"
              >
                {Object.entries(CATEGORY_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-bold text-slate-600 mb-1 block">
                Product Name *
              </label>
              <Input
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                placeholder="e.g. Custom Gaming PC or Vintage Lens"
                className="h-11 rounded-xl"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-xs font-bold text-slate-600 mb-1 block">Brand</label>
                <Input
                  value={customBrand}
                  onChange={(e) => setCustomBrand(e.target.value)}
                  placeholder="Optional"
                  className="h-11 rounded-xl"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-600 mb-1 block">Model / Part No.</label>
                <Input
                  value={customModelNo}
                  onChange={(e) => setCustomModelNo(e.target.value)}
                  placeholder="Optional"
                  className="h-11 rounded-xl"
                />
              </div>
            </div>
            <Button
              type="button"
              onClick={handleCreateCustomItem}
              className="w-full h-11 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
            >
              Continue to item details
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
