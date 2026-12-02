import axiosInstance from "@/lib/instance/axios-instance";
import { api } from "@/lib/api";
import { ApiResponse } from "@/features/auth/types/auth.types";

export interface StaffUser {
  _id?: string;
  id?: string;
  staffId?: string;
  firstName?: string;
  lastName?: string;
  name?: string;
  email: string;
  phone?: string;
  role?: string;
  jobRole?: string;
  image?: {
    url?: string;
  } | null;
  referenceFaceUrl?: string;
  referenceFaceEnrolledAt?: string;
  isVerified?: boolean;
  wageType?: "per-day" | "per-hour";
  wageAmount?: number;
  workingDays?: string[];
  weekendDays?: string[];
  idVerificationStatus?: "pending" | "verified" | "rejected";
  idNumber?: string;
  shopId?: string | { _id: string; shopName: string; shopAddress?: string };
  shop?: { _id: string; shopName: string; shopAddress?: string };
  createdAt?: string;
  street?: string;
  location?: string;
  postalCode?: string;
}

export interface StaffCreationPayload {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  phone?: string;
  shopkeeperId: string;
  shopId?: string;
  wageType?: "per-day" | "per-hour";
  wageAmount?: number;
  workingDays?: string[];
  weekendDays?: string[];
  idVerificationStatus?: "pending" | "verified" | "rejected";
  idNumber?: string;
  staffId?: string;
  pin?: string;
  jobRole?: string;
  street?: string;
  location?: string;
  postalCode?: string;
  referenceFaceUrl?: string;
  referenceFaceUrls?: string[];
}

export interface StaffIdVerificationResponse {
  nidNumber: string;
  isValid: boolean;
  message: string;
  processingTime?: number;
}

export const getAllUsersApi = async (): Promise<ApiResponse<StaffUser[]>> => {
  const response = await api.get("/user/all-users");
  return response.data;
};

export const createStaffApi = async (payload: StaffCreationPayload) => {
  const response = await axiosInstance.post("/user/create-staff", payload);
  return response.data;
};

export const verifyStaffIdCardApi = async (payload: {
  frontFile: File;
  backFile?: File | null;
}): Promise<ApiResponse<StaffIdVerificationResponse>> => {
  const formData = new FormData();
  formData.append("nid_front", payload.frontFile);

  if (payload.backFile) {
    formData.append("nid_back", payload.backFile);
  }

  const response = await axiosInstance.post("/ocr/extract-nid", formData);
  return response.data;
};

export const updateStaffReferenceFaceApi = async (
  staffId: string,
  payload: { file?: File; photoUrl?: string },
) => {
  if (payload.file) {
    const formData = new FormData();
    formData.append("image", payload.file);
    const response = await axiosInstance.put(
      `/user/staff/${staffId}/reference-face`,
      formData,
    );
    return response.data;
  }
  const response = await axiosInstance.put(
    `/user/staff/${staffId}/reference-face`,
    {
      photoUrl: payload.photoUrl,
    },
  );
  return response.data;
};
