import { api } from "@/lib/api";
import {
  ApiResponse,
  RepairRequest,
  RepairRequestPayload,
  Shopkeeper,
  TechnicianDetails,
  TechnicianRecord,
} from "../types/repair-request.types";

export const getShopkeepers = async (params?: {
  search?: string;
  page?: number;
  limit?: number;
  minRating?: number;
  maxRating?: number;
}): Promise<ApiResponse<Shopkeeper[]>> => {
  const response = await api.get("/user/shopkeeper", { params });
  return response.data;
};

export const createRepairRequest = async (
  payload: RepairRequestPayload,
): Promise<ApiResponse<RepairRequest>> => {
  const formData = new FormData();

  formData.append("firstName", payload.firstName);
  formData.append("email", payload.email);
  formData.append("phoneNumber", payload.phoneNumber);
  formData.append("price", payload.price.toString());
  formData.append("deviceModel", payload.deviceModel);
  formData.append("description", payload.description);

  if (payload.technician) {
    formData.append("technician", payload.technician);
  }
  if (payload.technicianId) {
    formData.append("technicianId", payload.technicianId);
  }
  if (payload.technicianDetails) {
    formData.append(
      "technicianDetails",
      JSON.stringify(payload.technicianDetails),
    );
  }

  if (payload.status) {
    formData.append("status", payload.status);
  }

  if (payload.IMEINumber) {
    formData.append("IMEINumber", payload.IMEINumber);
  }

  if (payload.category) formData.append("category", payload.category);
  if (payload.brand) formData.append("brand", payload.brand);
  if (payload.modelName) formData.append("modelName", payload.modelName);
  if (payload.modelCode) formData.append("modelCode", payload.modelCode);
  if (payload.releaseYear) formData.append("releaseYear", payload.releaseYear);
  if (payload.colour) formData.append("colour", payload.colour);
  if (payload.condition) formData.append("condition", payload.condition);
  if (payload.serialType) formData.append("serialType", payload.serialType);
  if (payload.serialNumber) formData.append("serialNumber", payload.serialNumber);
  if (payload.customerId) formData.append("customerId", payload.customerId);
  if (payload.devicePasscode && payload.devicePasscode.type !== "none") {
    formData.append("devicePasscode", JSON.stringify(payload.devicePasscode));
  }
  if (payload.issues) formData.append("issues", JSON.stringify(payload.issues));
  if (payload.evidencePhotos) {
    formData.append("evidencePhotos", JSON.stringify(payload.evidencePhotos));
  }

  if (payload.images && payload.images.length > 0) {
    formData.append("photoType", payload.photoType || "booking");
    payload.images.forEach((file) => {
      formData.append("images", file);
    });
  }

  const response = await api.post("/repair-requests/add", formData);
  return response.data;
};

export const getTechnicians = async (): Promise<ApiResponse<string[]>> => {
  const response = await api.get("/repair-requests/technicians");
  return response.data;
};

export const getSavedTechnicians = async (): Promise<
  ApiResponse<TechnicianRecord[]>
> => {
  const response = await api.get("/technicians");
  return response.data;
};

export const createSavedTechnician = async (
  payload: TechnicianDetails & { name: string },
): Promise<ApiResponse<TechnicianRecord>> => {
  const response = await api.post("/technicians/create", payload);
  return response.data;
};

export const getMyRepairRequests = async (params?: {
  page?: number;
  limit?: number;
  readyForCollection?: boolean;
}): Promise<ApiResponse<RepairRequest[]>> => {
  const response = await api.get("/repair-requests/my-history", { params });
  return response.data;
};

export const getRepairRequestDetails = async (
  id: string,
): Promise<ApiResponse<RepairRequest>> => {
  const response = await api.get(`/repair-requests/${id}`);
  return response.data;
};

export const updateRepairQuoteStatus = async ({
  id,
  status,
  shopkeeperNotesId,
}: {
  id: string;
  status: "approved" | "rejected";
  shopkeeperNotesId?: string;
}): Promise<ApiResponse<RepairRequest>> => {
  const response = await api.put(`/repair-requests/quote-status/${id}`, {
    status,
    shopkeeperNotesId,
  });
  return response.data;
};

export const getShopkeeperRepairRequests = async (params?: {
  page?: number;
  limit?: number;
}): Promise<ApiResponse<RepairRequest[]>> => {
  const response = await api.get("/repair-requests/shopkeepers-history", {
    params,
  });
  return response.data;
};

export const updateRepairRequestStatusByShopkeeper = async ({
  id,
  status,
}: {
  id: string;
  status: string;
}): Promise<ApiResponse<RepairRequest>> => {
  const response = await api.put(`/repair-requests/update-status/${id}`, {
    status,
  });
  return response.data;
};

export const addRepairRequestNote = async ({
  id,
  payload,
}: {
  id: string;
  payload: {
    message: string;
    cost?: number;
    estimatedDays?: number;
    date?: string;
    images?: File[];
  };
}): Promise<ApiResponse<RepairRequest>> => {
  const formData = new FormData();
  formData.append("message", payload.message);
  if (payload.cost) formData.append("cost", payload.cost.toString());
  if (payload.estimatedDays)
    formData.append("estimatedDays", payload.estimatedDays.toString());
  if (payload.date) formData.append("date", payload.date);

  payload.images?.forEach((file) => {
    formData.append("images", file);
  });

  const response = await api.put(`/repair-requests/add-note/${id}`, formData);
  return response.data;
};

export const resentRepairRequestNote = async ({
  id,
  payload,
}: {
  id: string;
  payload: {
    message: string;
    cost?: number;
    estimatedDays?: number;
  };
}): Promise<ApiResponse<RepairRequest>> => {
  const response = await api.put(`/repair-requests/resent-quote/${id}`, {
    message: payload.message,
    cost: payload.cost,
    estimatedDays: payload.estimatedDays,
  });
  return response.data;
};

export const updateRepairReSentQuoteStatus = async ({
  id,
  status,
  waitingForPartsDays,
  waitingForPartsDescription,
  unableToRepairReason,
  unableToRepairNote,
  unableToRepairCustomerMessage,
}: {
  id: string;
  status:
    | "inProgress"
    | "quote_sent"
    | "approved"
    | "rejected"
    | "completed"
    | "inReview"
    | "start-work"
    | "waiting-for-parts"
    | "order-assigned"
    | "diagnosing"
    | "ready-for-collection"
    | "reassigned"
    | "quote-sent"
    | "unable-to-repair";
  waitingForPartsDays?: number;
  waitingForPartsDescription?: string;
  unableToRepairReason?: string;
  unableToRepairNote?: string;
  unableToRepairCustomerMessage?: string;
  userNotesId?: string;
}): Promise<ApiResponse<RepairRequest>> => {
  const response = await api.put(`/repair-requests/update-status/${id}`, {
    status,
    waitingForPartsDays,
    waitingForPartsDescription,
    unableToRepairReason,
    unableToRepairNote,
    unableToRepairCustomerMessage,
  });
  return response.data;
};

export const updateRepairRequestDetails = async ({
  id,
  payload,
}: {
  id: string;
  payload: Record<string, any>;
}): Promise<ApiResponse<RepairRequest>> => {
  const response = await api.put(`/repair-requests/${id}`, payload);
  return response.data;
};

export const uploadRepairRequestPhotos = async ({
  id,
  photoType,
  usedFor,
  images,
}: {
  id: string;
  photoType: "booking" | "completion" | "note";
  usedFor?: string;
  images: File[];
}): Promise<ApiResponse<RepairRequest>> => {
  const formData = new FormData();
  formData.append("photoType", photoType);
  if (usedFor) formData.append("usedFor", usedFor);
  images.forEach((file) => formData.append("images", file));
  const response = await api.post(`/repair-requests/photos/${id}`, formData);
  return response.data;
};

export const revealRepairDevicePasscode = async ({
  id,
  staffPin,
}: {
  id: string;
  staffPin?: string;
}): Promise<
  ApiResponse<{
    hasPasscode: boolean;
    type: string;
    value: string;
    revealedBy?: string;
  }>
> => {
  const response = await api.post(`/repair-requests/reveal-passcode/${id}`, {
    staffPin,
  });
  return response.data;
};

export interface CustomerRepairHistoryData {
  repairs: RepairRequest[];
  devices: string[];
  issues: string[];
  totalRepairs: number;
  recognizedDevicesCount: number;
  mostRecentRepair: RepairRequest | null;
}

export const getCustomerRepairHistory = async (params: {
  phone?: string;
  email?: string;
  customerId?: string;
}): Promise<ApiResponse<CustomerRepairHistoryData>> => {
  const response = await api.get("/repair-requests/customer-history", {
    params,
  });
  return response.data;
};
