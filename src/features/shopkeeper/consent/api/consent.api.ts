import axiosInstance from "@/lib/instance/axios-instance";
import {
  ApproveConsentPayload,
  ConsentRecord,
  RequestConsentPayload,
} from "../types/consent.types";

export const consentApi = {
  /**
   * Dispatches or creates a customer consent request
   */
  requestConsent: async (
    payload: RequestConsentPayload,
  ): Promise<ConsentRecord> => {
    const res = await axiosInstance.post("/consent/request", payload);
    return res.data?.data;
  },

  /**
   * Fetches latest consent record and status by ID or Reference
   */
  getConsentStatus: async (identifier: string): Promise<ConsentRecord> => {
    const res = await axiosInstance.get(`/consent/status/${identifier}`);
    return res.data?.data;
  },

  /**
   * Verifies 6-digit code
   */
  verifyCode: async (
    identifier: string,
    code: string,
    binding?: {
      draftInvoiceId?: string;
      agreedValue?: number;
      termsVersion?: string;
    },
  ): Promise<{
    verified: boolean;
    approved?: boolean;
    allowsCapture?: boolean;
    status: string;
    reference?: string;
    verifiedAt?: string;
    approvedAt?: string;
    termsVersion?: string;
  }> => {
    const res = await axiosInstance.post(`/consent/verify/${identifier}`, {
      code: code.trim(),
      ...binding,
    });
    return res.data?.data;
  },

  /**
   * Customer/Shopkeeper confirms declarations and approves consent
   */
  approveConsent: async (
    identifier: string,
    payload: ApproveConsentPayload,
  ): Promise<{
    approved: boolean;
    customerAccepted?: boolean;
    revealCode?: string;
    status: string;
    reference: string;
    approvedAt: string;
    idImageDeleteAfter: string;
    message?: string;
  }> => {
    const res = await axiosInstance.post(
      `/consent/approve/${identifier}`,
      payload,
    );
    return res.data?.data;
  },

  /**
   * Resends verification code to customer
   */
  resendCode: async (
    identifier: string,
    contactPatch?: {
      customerEmail?: string;
      customerPhone?: string;
      channel?: "email" | "sms" | "both" | "copy";
    },
  ): Promise<{
    code?: string;
    secureToken?: string;
    secureLink?: string;
    maskedDestination?: string;
    emailSent?: boolean;
    deliveryStatus?: {
      email?: "sent" | "failed" | "skipped";
      sms?: "queued" | "sent" | "failed" | "skipped";
    };
    expiresAt?: string;
    resendCooldownUntil?: string;
  }> => {
    const res = await axiosInstance.post(
      `/consent/resend/${identifier}`,
      contactPatch || {},
    );
    return res.data?.data;
  },

  /**
   * Declines consent
   */
  declineConsent: async (
    identifier: string,
  ): Promise<{ declined: boolean; status: string; reference: string }> => {
    const res = await axiosInstance.post(`/consent/decline/${identifier}`);
    return res.data?.data;
  },
};
