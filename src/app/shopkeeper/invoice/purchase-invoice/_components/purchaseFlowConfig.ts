/* eslint-disable @typescript-eslint/no-explicit-any */
import tradeInCatalogData from "@/features/shopkeeper/inventory/data/tradeInCatalog.json";

export type PurchaseCategoryKey =
  | "phones"
  | "laptops"
  | "tablets"
  | "vapes"
  | "gaming"
  | "toys"
  | "health-beauty"
  | "home-appliances"
  | "cameras"
  | "drones"
  | "accessories"
  | "audio"
  | "tvs-monitors"
  | "components"
  | "smartwatches";

export type ItemCondition = "New" | "A" | "B" | "C" | "Faulty";

export interface CategoryTileConfig {
  key: PurchaseCategoryKey;
  label: string;
  subtitle: string;
  subTypes?: Array<{ key: string; label: string; subtitle: string; showBrandFilter?: boolean }>;
}

// 12 Screen-01 Tiles in exact handoff order
export const SCREEN_01_CATEGORY_TILES: CategoryTileConfig[] = [
  {
    key: "phones",
    label: "Phones",
    subtitle: "iPhone · Android",
    subTypes: [
      { key: "iphone", label: "iPhone", subtitle: "All Apple models, iPhone 8 to latest" },
      { key: "android", label: "Android", subtitle: "Samsung, Google, OnePlus and more", showBrandFilter: true },
    ],
  },
  {
    key: "laptops",
    label: "Laptops",
    subtitle: "MacBook · Windows",
    subTypes: [
      { key: "macbook", label: "MacBook & Mac", subtitle: "MacBook Air, Pro, iMac, Mac mini" },
      { key: "windows", label: "Windows & PC", subtitle: "Dell, HP, Lenovo, ASUS, Acer", showBrandFilter: true },
    ],
  },
  {
    key: "tablets",
    label: "Tablets",
    subtitle: "iPad · Android",
    subTypes: [
      { key: "ipad", label: "iPad", subtitle: "iPad Pro, Air, Mini & standard" },
      { key: "android-tablet", label: "Android & Fire", subtitle: "Samsung Galaxy Tab, Amazon Fire", showBrandFilter: true },
    ],
  },
  {
    key: "vapes",
    label: "Vapes",
    subtitle: "Pods · Kits",
  },
  {
    key: "gaming",
    label: "Gaming",
    subtitle: "PS · Xbox · Switch",
    subTypes: [
      { key: "playstation", label: "PlayStation", subtitle: "PS5, PS4, PSVR & controllers" },
      { key: "xbox", label: "Xbox", subtitle: "Series X, Series S & controllers" },
      { key: "switch", label: "Nintendo Switch", subtitle: "OLED, Lite, Switch 2 & games" },
    ],
  },
  {
    key: "toys",
    label: "Toys",
    subtitle: "LEGO · RC · Collectables",
  },
  {
    key: "health-beauty",
    label: "Health & Beauty",
    subtitle: "Hair · Shavers",
  },
  {
    key: "home-appliances",
    label: "Home Appliances",
    subtitle: "Kitchen · Floor care",
  },
  {
    key: "cameras",
    label: "Cameras",
    subtitle: "Mirrorless · Action",
  },
  {
    key: "drones",
    label: "Drones",
    subtitle: "DJI · more",
  },
  {
    key: "accessories",
    label: "Accessories",
    subtitle: "Watches · Chargers",
    subTypes: [
      { key: "smartwatches", label: "Smartwatches", subtitle: "Apple Watch, Samsung, Garmin" },
      { key: "chargers", label: "Chargers & Cables", subtitle: "Adapters, leads & power" },
      { key: "care", label: "Cases & Care", subtitle: "Cases, screen & lens protection" },
    ],
  },
  {
    key: "audio",
    label: "Audio",
    subtitle: "AirPods · Speakers",
    subTypes: [
      { key: "airpods", label: "AirPods & Headphones", subtitle: "Earphones, over-ear & ANC" },
      { key: "speakers", label: "Speakers", subtitle: "Sonos, Bose, B&O, JBL" },
    ],
  },
];

export const CATEGORY_LABELS: Record<string, string> = {
  phones: "Phones",
  laptops: "Laptops & computers",
  tablets: "Tablets",
  vapes: "Vapes",
  gaming: "Gaming",
  toys: "Toys",
  "health-beauty": "Health & Beauty",
  "home-appliances": "Home Appliances",
  cameras: "Cameras",
  drones: "Drones",
  accessories: "Accessories",
  smartwatches: "Smartwatches",
  audio: "Audio",
  "tvs-monitors": "TVs & monitors",
  components: "Graphics cards & components",
};

export interface CategoryFieldRule {
  showBatteryHealth: boolean;
  showNetworkLock: boolean;
  showImei: boolean;
  showSerial: boolean;
  includedChips: string[];
  extraFields: Array<{
    key: string;
    label: string;
    type: "text" | "select" | "number";
    options?: string[];
    placeholder?: string;
  }>;
}

export const CATEGORY_FIELD_RULES: Record<string, CategoryFieldRule> = {
  phones: {
    showBatteryHealth: true,
    showNetworkLock: true,
    showImei: true,
    showSerial: true,
    includedChips: ["Box", "Cable", "Charger", "Case"],
    extraFields: [
      { key: "storage", label: "Storage", type: "text", placeholder: "e.g. 256GB" },
      { key: "color", label: "Colour", type: "text", placeholder: "e.g. Desert Titanium" },
    ],
  },
  laptops: {
    showBatteryHealth: true,
    showNetworkLock: false,
    showImei: false,
    showSerial: true,
    includedChips: ["Box", "Original Charger", "Bag / Sleeve"],
    extraFields: [
      { key: "cpu", label: "CPU", type: "text", placeholder: "e.g. M3 Pro / Core i7" },
      { key: "ram", label: "RAM", type: "text", placeholder: "e.g. 16GB" },
      { key: "storage", label: "Storage", type: "text", placeholder: "e.g. 512GB SSD" },
      { key: "gpu", label: "GPU", type: "text", placeholder: "e.g. Integrated / RTX 4060" },
    ],
  },
  tablets: {
    showBatteryHealth: true,
    showNetworkLock: false,
    showImei: true,
    showSerial: true,
    includedChips: ["Box", "Cable", "Charger", "Pencil / Keyboard"],
    extraFields: [
      { key: "storage", label: "Storage", type: "text", placeholder: "e.g. 256GB" },
      { key: "connectivity", label: "Connectivity", type: "select", options: ["Wi-Fi", "Cellular"] },
      { key: "color", label: "Colour", type: "text", placeholder: "e.g. Space Black" },
    ],
  },
  gaming: {
    showBatteryHealth: false,
    showNetworkLock: false,
    showImei: false,
    showSerial: true,
    includedChips: ["Box", "HDMI Cable", "Power Lead", "Original Stand"],
    extraFields: [
      { key: "platform", label: "Platform", type: "text", placeholder: "PS5 / Xbox / Switch" },
      { key: "edition", label: "Edition", type: "text", placeholder: "Disc / Digital / OLED" },
      { key: "controllerCount", label: "Controller count", type: "number", placeholder: "1" },
    ],
  },
  cameras: {
    showBatteryHealth: false,
    showNetworkLock: false,
    showImei: false,
    showSerial: true,
    includedChips: ["Box", "Battery", "Charger", "Strap", "Body Cap"],
    extraFields: [
      { key: "mount", label: "Mount", type: "text", placeholder: "e.g. Sony E / RF" },
      { key: "lensIncluded", label: "Lens included", type: "select", options: ["Body only", "Kit lens", "Other lens"] },
      { key: "shutterCount", label: "Shutter count", type: "number", placeholder: "e.g. 4200" },
    ],
  },
  drones: {
    showBatteryHealth: false,
    showNetworkLock: false,
    showImei: false,
    showSerial: true,
    includedChips: ["Box", "Spare Propellers", "Carry Case", "ND Filters"],
    extraFields: [
      { key: "controllerIncluded", label: "Controller included", type: "select", options: ["DJI RC", "RC-N2 / Standard", "None"] },
      { key: "gogglesIncluded", label: "Goggles included", type: "select", options: ["No", "Yes"] },
      { key: "batteryCount", label: "Battery count", type: "number", placeholder: "1" },
    ],
  },
  accessories: {
    showBatteryHealth: false,
    showNetworkLock: false,
    showImei: false,
    showSerial: true,
    includedChips: ["Box", "Cable", "Adapter", "Manual"],
    extraFields: [
      { key: "compatibility", label: "Compatibility", type: "text", placeholder: "e.g. USB-C / MagSafe" },
      { key: "color", label: "Colour", type: "text", placeholder: "e.g. White" },
    ],
  },
  smartwatches: {
    showBatteryHealth: true,
    showNetworkLock: false,
    showImei: true,
    showSerial: true,
    includedChips: ["Box", "Charging Puck", "Extra Strap"],
    extraFields: [
      { key: "caseSize", label: "Case size", type: "text", placeholder: "e.g. 44mm" },
      { key: "connectivity", label: "Connectivity", type: "select", options: ["GPS", "Cellular"] },
      { key: "actualStrap", label: "Actual strap", type: "text", placeholder: "e.g. Sport Band" },
    ],
  },
  audio: {
    showBatteryHealth: false,
    showNetworkLock: false,
    showImei: false,
    showSerial: true,
    includedChips: ["Box", "Charging Case", "Cable", "Ear Tips", "Transmitter"],
    extraFields: [
      { key: "connectivity", label: "Connectivity", type: "text", placeholder: "Wireless / Bluetooth / Wired" },
      { key: "color", label: "Colour", type: "text", placeholder: "e.g. Black" },
    ],
  },
  "health-beauty": {
    showBatteryHealth: false,
    showNetworkLock: false,
    showImei: false,
    showSerial: true,
    includedChips: ["Box", "Diffuser", "Styling Concentrator", "Travel Pouch"],
    extraFields: [
      { key: "attachments", label: "Actual attachments", type: "text", placeholder: "e.g. 3 nozzles + case" },
      { key: "color", label: "Finish / Colour", type: "text", placeholder: "e.g. Copper / Nickel" },
    ],
  },
  "home-appliances": {
    showBatteryHealth: false,
    showNetworkLock: false,
    showImei: false,
    showSerial: true,
    includedChips: ["Box", "Main Wand / Tool", "Charger Dock", "Crevice Tool"],
    extraFields: [
      { key: "attachments", label: "Actual attachments", type: "text", placeholder: "e.g. Motorbar + wall dock" },
      { key: "capacity", label: "Capacity / Power", type: "text", placeholder: "e.g. 0.76L" },
    ],
  },
  toys: {
    showBatteryHealth: false,
    showNetworkLock: false,
    showImei: false,
    showSerial: false,
    includedChips: ["Box", "Manual / Instructions", "Minifigures", "Charger / Controller"],
    extraFields: [
      { key: "completeness", label: "Completeness", type: "select", options: ["100% Complete", "Sealed", "Incomplete / Missing pieces"] },
      { key: "missingPieces", label: "Missing pieces note", type: "text", placeholder: "Optional details" },
    ],
  },
  vapes: {
    showBatteryHealth: false,
    showNetworkLock: false,
    showImei: false,
    showSerial: false,
    includedChips: ["Original Retail Pack", "Tax Stamp"],
    extraFields: [
      { key: "packCondition", label: "Pack condition", type: "select", options: ["Factory Sealed", "Open Box", "Damaged Outer"] },
      { key: "flavour", label: "Flavour", type: "text", placeholder: "e.g. Blue Razz" },
      { key: "strength", label: "Nicotine strength", type: "text", placeholder: "e.g. 20mg" },
    ],
  },
  "tvs-monitors": {
    showBatteryHealth: false,
    showNetworkLock: false,
    showImei: false,
    showSerial: true,
    includedChips: ["Box", "Stand / Base", "Remote Control", "Power Cable", "HDMI / DP Cable"],
    extraFields: [
      { key: "screenSize", label: "Screen size", type: "text", placeholder: "e.g. 27\"" },
      { key: "resolution", label: "Resolution / Panel", type: "text", placeholder: "e.g. 4K OLED" },
    ],
  },
  components: {
    showBatteryHealth: false,
    showNetworkLock: false,
    showImei: false,
    showSerial: true,
    includedChips: ["Original Box", "Anti-static Bag", "12VHPWR Adapter", "Support Bracket"],
    extraFields: [
      { key: "vram", label: "VRAM / Capacity", type: "text", placeholder: "e.g. 16GB GDDR6X" },
      { key: "partNumber", label: "Manufacturer part no.", type: "text", placeholder: "Optional" },
    ],
  },
};

export interface PurchaseUnitIdentifier {
  imeiNumber: string;
  serialNumber: string;
  blacklistStatus: "clean" | "blacklisted" | "pending" | "unavailable";
  activationStatus: "off" | "locked" | "pending" | "unavailable";
  lockStatus: "unlocked" | "locked" | "pending" | "unavailable";
  checkMessage?: string;
}

export interface PurchaseProductSnapshot {
  deviceName: string;
  brand?: string;
  model?: string;
  modelNumber?: string;
  partNumber?: string;
  upc?: string;
  ean?: string;
  sku?: string;
  imageUrl?: string;
  year?: number;
  specs?: Record<string, any>;
}

export interface PurchaseDraftLine {
  lineId: string;
  categoryKey: PurchaseCategoryKey;
  subType?: string;
  masterCatalogueId?: string;
  catalogueBarcode?: string;
  variantKey?: string;
  productSnapshot: PurchaseProductSnapshot;
  categoryAttributes: Record<string, any>;
  quantity: number;
  unitCost: number;
  marketGuidePrice?: number;
  notes: string;
  identifiers: PurchaseUnitIdentifier[];
  addToInventory: boolean;
}

export function inferPurchaseCategoryKey(rawCategory?: string, subType?: string): PurchaseCategoryKey {
  const s = String(subType || "").toLowerCase();
  if (s === "smartwatches" || s === "watches") return "smartwatches";
  const c = String(rawCategory || "").trim().toLowerCase();
  if (!c) return "phones";
  if (c.includes("smartwatch") || c === "watch") return "smartwatches";
  if (c.includes("smartphone") || c === "phone" || c === "phones") return "phones";
  if (c.includes("laptop") || c.includes("macbook") || c.includes("desktop") || c.includes("mini pc") || c.includes("all-in-one")) return "laptops";
  if (c.includes("tablet") || c.includes("ipad")) return "tablets";
  if (c.includes("vape")) return "vapes";
  if (c.includes("gaming") || c.includes("console")) return "gaming";
  if (c.includes("toy") || c.includes("lego")) return "toys";
  if (c.includes("health") || c.includes("beauty")) return "health-beauty";
  if (c.includes("home appliance") || c.includes("smart home")) return "home-appliances";
  if (c.includes("camera")) return "cameras";
  if (c.includes("drone")) return "drones";
  if (c.includes("audio") || c.includes("speaker") || c.includes("headphone")) return "audio";
  if (c === "tv" || c.includes("monitor")) return "tvs-monitors";
  if (c.includes("graphics") || c.includes("component") || c.includes("gpu")) return "components";
  return "accessories";
}

export function validateGtinClient(rawCode: string): { valid: boolean; isNumeric: boolean; reason?: string } {
  const code = rawCode.trim();
  if (!code) return { valid: false, isNumeric: false, reason: "Enter a barcode" };
  if (!/^\d+$/.test(code)) return { valid: true, isNumeric: false };
  if (![8, 12, 13, 14].includes(code.length)) {
    return { valid: false, isNumeric: true, reason: `Barcode must be 8, 12, 13, or 14 digits (got ${code.length})` };
  }
  const digits = code.split("").map(Number);
  const checkDigit = digits[digits.length - 1];
  let sum = 0;
  for (let i = digits.length - 2, pos = 0; i >= 0; i--, pos++) {
    sum += digits[i] * (pos % 2 === 0 ? 3 : 1);
  }
  const expected = (10 - (sum % 10)) % 10;
  return expected === checkDigit
    ? { valid: true, isNumeric: true }
    : { valid: false, isNumeric: true, reason: "Invalid barcode check digit" };
}

export function lookupMarketGuidePrice(
  productName?: string,
  storage?: string,
  condition: string = "A",
): number | undefined {
  if (!productName) return undefined;
  const normName = productName.toLowerCase().trim();
  const normStorage = (storage || "").toLowerCase().trim();
  const list: any[] = Array.isArray((tradeInCatalogData as any)?.items)
    ? (tradeInCatalogData as any).items
    : Array.isArray(tradeInCatalogData)
      ? (tradeInCatalogData as any)
      : [];

  const hit = list.find((entry) => {
    const m = String(entry.model || entry.deviceName || "").toLowerCase();
    const s = String(entry.storage || "").toLowerCase();
    if (!m) return false;
    const nameMatch = normName.includes(m) || m.includes(normName);
    const storageMatch = !normStorage || !s || s === normStorage;
    return nameMatch && storageMatch;
  });

  if (!hit?.grades && !hit?.prices) return undefined;
  const g = condition.toUpperCase();
  const gradeMap = hit.grades || hit.prices || {};
  const val = gradeMap[g] ?? gradeMap[g.toLowerCase()] ?? gradeMap.A ?? gradeMap.a;
  return typeof val === "number" && val > 0 ? val : undefined;
}

export function maskIdentifierShort(value?: string): string {
  const clean = String(value || "").trim();
  if (!clean) return "";
  if (clean.length <= 4) return clean;
  return `••••${clean.slice(-4)}`;
}

export function mapCatalogueCandidateToLine(
  candidate: any,
  overrideCategory?: PurchaseCategoryKey,
  overrideSubType?: string,
): PurchaseDraftLine {
  const specs = candidate?.specs && typeof candidate.specs === "object" ? candidate.specs : {};
  const inferredCat = inferPurchaseCategoryKey(candidate?.category, overrideSubType);
  const categoryKey = overrideCategory === "accessories" && inferredCat === "smartwatches"
    ? "smartwatches"
    : overrideCategory || inferredCat;

  const attrs: Record<string, any> = {
    condition: categoryKey === "vapes" ? "New" : "A",
    storage: candidate?.storage || specs.storage || "",
    color: candidate?.colour || candidate?.color || specs.colour || specs.color || "",
    connectivity: candidate?.connectivity || specs.connectivity || "",
    networkLock: "Unlocked",
    includedAccessories: [],
    cpu: specs.cpu || specs.chip || specs.chipset || "",
    ram: specs.ram || specs.memory || "",
    gpu: specs.gpu || "",
    screenSize: specs.screen || specs.screenSize || specs.display || "",
    resolution: specs.resolution || "",
    vram: specs.vram || "",
    platform: specs.platform || "",
    edition: specs.edition || "",
    mount: specs.mount || "",
    caseSize: specs.caseSize || candidate?.size || "",
    flavour: specs.flavour || "",
    strength: specs.strength || specs.nicotineStrength || "",
  };

  const marketGuidePrice = lookupMarketGuidePrice(
    candidate?.model || candidate?.deviceName,
    attrs.storage,
    "A",
  );

  return {
    lineId: `line_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    categoryKey,
    subType: overrideSubType,
    masterCatalogueId: candidate?._id ? String(candidate._id) : undefined,
    catalogueBarcode: candidate?.barcode || candidate?.ean || candidate?.upc || undefined,
    variantKey: candidate?.partNumber || candidate?.sku || candidate?.rowId || undefined,
    productSnapshot: {
      deviceName: candidate?.deviceName || `${candidate?.brand || ""} ${candidate?.model || ""}`.trim() || "Custom Item",
      brand: candidate?.brand || undefined,
      model: candidate?.model || undefined,
      modelNumber: candidate?.modelNumber || undefined,
      partNumber: candidate?.partNumber || undefined,
      upc: candidate?.upc || undefined,
      ean: candidate?.ean || undefined,
      sku: candidate?.sku || undefined,
      imageUrl: candidate?.imageUrl || undefined,
      year: candidate?.year ? Number(candidate.year) : undefined,
      specs,
    },
    categoryAttributes: attrs,
    quantity: 1,
    unitCost: marketGuidePrice || 0,
    marketGuidePrice,
    notes: "",
    identifiers: [
      {
        imeiNumber: "",
        serialNumber: "",
        blacklistStatus: "unavailable",
        activationStatus: "unavailable",
        lockStatus: "unavailable",
      },
    ],
    addToInventory: true,
  };
}
