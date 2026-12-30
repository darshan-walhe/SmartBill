import { apiClient, unwrap } from "./client";
import type { AuthResponse } from "./auth";

export type SubscriptionPlan = "FREE" | "BASIC" | "PRO" | "ENTERPRISE";

// Mirrors CompanyDTOs.CompanyResponse
export interface CompanyResponse {
  id: string;
  name: string;
  gstNumber?: string;
  panNumber?: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  country?: string;
  email?: string;
  mobile?: string;
  logoUrl?: string;
  signatureUrl?: string;
  defaultCurrency?: string;
  invoicePrefix?: string;
  invoiceSequence: number;
  financialYearStartMonth: number;
  subscriptionPlan: SubscriptionPlan;
}

// Mirrors CompanyDTOs.UpdateRequest
export interface CompanyUpdateRequest {
  name: string;
  gstNumber?: string;
  panNumber?: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  country?: string;
  email?: string;
  mobile?: string;
  logoUrl?: string;
  signatureUrl?: string;
  defaultCurrency?: string;
  invoicePrefix?: string;
  financialYearStartMonth?: number;
}

export interface CompanyOnboardRequest {
  name: string;
  gstNumber?: string;
  panNumber?: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  country?: string;
  email?: string;
  mobile?: string;
  defaultCurrency?: string;
  invoicePrefix?: string;
}

export const companyApi = {
  get: () => unwrap<CompanyResponse>(apiClient.get("/api/company")),

  onboard: (body: CompanyOnboardRequest) =>
    unwrap<AuthResponse>(apiClient.post("/api/company/onboard", body)),

  update: (body: CompanyUpdateRequest) =>
    unwrap<CompanyResponse>(apiClient.put("/api/company", body)),
};
