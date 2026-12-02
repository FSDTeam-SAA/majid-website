/* eslint-disable @typescript-eslint/no-explicit-any */
import axiosInstance from "@/lib/instance/axios-instance";

export interface BarcodeLookupResponse {
  status: "exact" | "multiple" | "not_found" | "invalid_barcode";
  code: string;
  barcodeValid: boolean;
  format?: string;
  validationReason?: string;
  candidates: any[];
  item: any | null;
  externalMatch?: any | null;
  message?: string;
}

export const purchaseFlowApi = {
  lookupBarcode: async (code: string, includeExternal = true): Promise<BarcodeLookupResponse> => {
    const res = await axiosInstance.get(
      `/master-catalogue/lookup/${encodeURIComponent(code.trim())}?external=${includeExternal ? "true" : "false"}`,
    );
    return res.data?.data;
  },

  searchCatalogue: async (params: {
    query?: string;
    category?: string;
    subType?: string;
    brand?: string;
    page?: number;
    limit?: number;
  }) => {
    const sp = new URLSearchParams();
    if (params.query) sp.set("query", params.query);
    if (params.category) sp.set("category", params.category);
    if (params.subType) sp.set("subType", params.subType);
    if (params.brand) sp.set("brand", params.brand);
    sp.set("page", String(params.page || 1));
    sp.set("limit", String(params.limit || 24));
    const res = await axiosInstance.get(`/master-catalogue/search?${sp.toString()}`);
    return {
      results: (res.data?.data || []) as any[],
      meta: res.data?.meta || {},
    };
  },

  getModelVariants: async (params: { model: string; brand?: string; category?: string }) => {
    const sp = new URLSearchParams({ model: params.model });
    if (params.brand) sp.set("brand", params.brand);
    if (params.category) sp.set("category", params.category);
    const res = await axiosInstance.get(`/master-catalogue/variants?${sp.toString()}`);
    return res.data?.data as {
      model: string;
      totalVariants: number;
      storages: string[];
      colours: string[];
      connectivities: string[];
      variants: any[];
    };
  },

  getRecentlyBought: async (category?: string) => {
    const sp = new URLSearchParams();
    if (category) sp.set("category", category);
    const res = await axiosInstance.get(`/invoices/purchase/recent?${sp.toString()}`);
    return (res.data?.data || []) as any[];
  },

  savePurchaseDraft: async (payload: {
    draftId?: string | null;
    customerInfo?: string | null;
    purchaseItems: any[];
    currency?: string;
  }) => {
    const res = await axiosInstance.post("/invoices/purchase/draft", payload);
    return res.data?.data;
  },

  completePurchase: async (formData: FormData) => {
    const res = await axiosInstance.post("/invoices/purchase/complete", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return res.data?.data;
  },

  addPurchaseToInventory: async (invoiceId: string) => {
    const res = await axiosInstance.post(`/invoices/${invoiceId}/add-to-inventory`);
    return res.data?.data;
  },

  sendInvoiceEmail: async (payload: {
    email: string;
    invoiceRef?: string;
    invoiceId?: string;
    amountLabel?: string;
    customerName?: string;
    pdfUrl?: string;
  }) => {
    const res = await axiosInstance.post("/invoices/send-email", payload);
    return res.data;
  },

  extractIdOcr: async (frontFile: File | null, backFile: File | null) => {
    const fd = new FormData();
    if (frontFile) fd.append("nid_front", frontFile);
    if (backFile) fd.append("nid_back", backFile);
    const res = await axiosInstance.post("/ocr/extract-nid", fd, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return res.data?.data as {
      nidNumber: string | null;
      fullName?: string | null;
      expiryDate?: string | null;
      documentType?: "driving_licence" | "passport" | "national_id" | null;
      unreadableFields?: string[];
      isValid: boolean;
      message: string;
    };
  },

  checkDeviceImei: async (imei: string) => {
    const res = await axiosInstance.post("/device/check-v2", { imei });
    return res.data?.data;
  },

  lookupPostcode: async (postcode: string) => {
    const clean = postcode.replace(/\s+/g, "").toUpperCase();
    const res = await fetch(`https://api.postcodes.io/postcodes/${encodeURIComponent(clean)}`);
    if (!res.ok) throw new Error("Postcode not found");
    const json = await res.json();
    const r = json.result || {};
    return {
      postcode: r.postcode || postcode,
      city: r.admin_district || r.post_town || r.parish || "",
      county: r.admin_county || r.region || "",
      country: r.country || "United Kingdom",
    };
  },
};
