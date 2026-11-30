export interface ApiMeta {
  page: number;
  limit: number;
  total: number;
  totalPage: number;
}

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  statusCode: number;
  data: T;
  meta?: ApiMeta;
}

export interface Shopkeeper {
  _id: string;
  shopName: string;
  shopAddress: string;
  totalReviews: number;
  averageRating: number;
}

export interface TechnicianDetails {
  name?: string;
  companyName?: string;
  phone?: string;
  email?: string;
  address?: string;
}

export interface TechnicianRecord {
  _id: string;
  name: string;
  companyName?: string;
  phone?: string;
  email?: string;
  address?: string;
}

export interface RepairRequestPayload {
  firstName: string;
  email: string;
  phoneNumber: string;
  price: number;
  deviceModel: string;
  IMEINumber?: string;
  description: string;
  technician?: string;
  technicianId?: string;
  technicianDetails?: TechnicianDetails;
  status?: string;
  category?: string;
  brand?: string;
  modelName?: string;
  modelCode?: string;
  releaseYear?: string;
  colour?: string;
  condition?: string;
  serialType?: string;
  serialNumber?: string;
  customerId?: string;
  devicePasscode?: {
    type: "none" | "pin" | "password" | "pattern";
    value: string;
    clear?: boolean;
  };
  photoType?: "booking" | "completion" | "note";
  issues?: any[];
  evidencePhotos?: any[];
  images?: File[];
}

export type RepairRequestStatus =
  | "submitted"
  | "request_submitted"
  | "in_review"
  | "inReview"
  | "inProgress"
  | "order-assigned"
  | "diagnosing"
  | "waiting-for-parts"
  | "quote_sent"
  | "quote-sent"
  | "quote_accepted"
  | "quote_rejected"
  | "approved"
  | "rejected"
  | "repair_in_progress"
  | "start-work"
  | "ready-for-collection"
  | "completed"
  | "collected"
  | "reassigned"
  | "quote-resent"
  | "unable-to-repair";

export interface ShopkeeperNote {
  _id?: string;
  message: string;
  date: string;
  cost?: number;
  estimatedDays?: number;
  status?: string;
  images?: { public_id: string; url: string }[];
}
export interface UserNote {
  _id?: string;
  message: string;
  date: string;
  cost?: number;
  estimatedDays?: number;
  status?: string;
}

export interface ShopkeeperNotePayload {
  message: string;
  date?: string;
  cost?: number;
  estimatedDays?: number;
  images?: File[];
}

export interface RepairRequest {
  technicianFeedback?: string;
  _id: string;
  shopkeeperId:
    | string
    | {
        _id?: string;
        shopName?: string;
        shopAddress?: string;
      };
  userId:
    | string
    | {
        _id: string;
        firstName: string;
        lastName?: string;
        email?: string;
        phone?: string;
        location?: string;
      };
  firstName: string;
  email: string;
  phoneNumber?: string;
  phone?: string;
  price?: number;
  quotedPrice?: number;
  totalEstimatedPrice?: number;
  totalAmount?: number;
  deviceModel: string;
  IMEINumber?: string;
  description: string;
  technician?: string;
  technicianId?: string;
  technicianDetails?: TechnicianDetails;
  status: RepairRequestStatus;
  images?: { public_id: string; url: string }[];
  timeline?: unknown[];
  shopkeeperNotes?: ShopkeeperNote[];
  createdAt: string;
  updatedAt: string;
  userNotes?: UserNote[];
  waitingForPartsDays?: number;
  waitingForPartsDescription?: string;
  unableToRepairReason?: string;
  unableToRepairNote?: string;
  unableToRepairCustomerMessage?: string;
  orderNumber?: string;
  category?: string;
  brand?: string;
  modelName?: string;
  modelCode?: string;
  releaseYear?: string;
  colour?: string;
  condition?: string;
  serialType?: string;
  serialNumber?: string;
  customerId?: string;
  devicePasscode?: {
    type?: "none" | "pin" | "password" | "pattern";
    hasPasscode?: boolean;
    maskedValue?: string;
  };
  issues?: any[];
  evidencePhotos?: any[];
  history?: any[];
}
