export type ConsentChannel = "email" | "sms" | "both" | "copy";

export type ConsentStatus =
  | "pending"
  | "customer_accepted"
  | "verified"
  | "approved"
  | "declined"
  | "expired";

export interface ConsentLineItemSummary {
  name: string;
  variantSummary?: string;
  condition?: string;
  maskedIdentifier?: string;
  quantity: number;
  unitCost: number;
  lineTotal: number;
}

export interface ConsentRecord {
  id?: string;
  consentId?: string;
  draftInvoiceId?: string;
  reference: string;
  secureToken?: string;
  secureLink?: string;
  code?: string;
  revealCode?: string;
  maskedDestination?: string;
  expiresAt?: string;
  resendCooldownUntil?: string;
  copyMessage?: string;
  emailSent?: boolean;
  emailError?: string;
  deliveryStatus?: {
    email?: "sent" | "failed" | "skipped";
    sms?: "queued" | "sent" | "failed" | "skipped";
  };
  status: ConsentStatus;
  customerName: string;
  customerEmail?: string;
  customerPhone?: string;
  itemName: string;
  lineItemsSummary?: ConsentLineItemSummary[];
  agreedValue: number;
  currency: string;
  paymentMethod: string;
  shopName?: string;
  shopLogo?: string;
  channel: ConsentChannel;
  customerAcceptedAt?: string;
  verifiedAt?: string;
  approvedAt?: string;
  termsVersion?: string;
  deviceMetadata?: string;
  idImageDeleteAfter?: string;
  allowsCapture?: boolean;
}

export interface RequestConsentPayload {
  customerName: string;
  customerEmail?: string;
  customerPhone?: string;
  itemName: string;
  lineItemsSummary?: ConsentLineItemSummary[];
  agreedValue: number;
  currency?: string;
  paymentMethod: string;
  channel?: ConsentChannel;
  sendEmailNow?: boolean;
  customerId?: string;
  draftInvoiceId?: string;
  termsVersion?: string;
}

export interface VerifyConsentPayload {
  code: string;
  secureToken?: string;
}

export interface ApproveConsentPayload {
  confirmAge18: boolean;
  confirmOwnership: boolean;
  confirmTermsAgreed: boolean;
  deviceMetadata?: string;
}
