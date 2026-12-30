import { apiClient, unwrap, unwrapVoid } from "./client";
import type { Role } from "../types/api";

// Mirrors AuthDTOs.AuthResponse exactly — returned by register, login,
// otp/verify, and google.
export interface AuthResponse {
  accessToken: string;
  refreshToken?: string;
  tokenType: string;
  userId: string;
  name: string;
  email: string;
  mobile: string;
  role: Role;
  companyId: string | null;
  mustChangePassword?: boolean;
}

export interface RegisterRequest {
  name: string;
  email: string;
  mobile: string;
  password: string;
  companyName?: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface OtpRequest {
  mobile: string;
}

export interface OtpVerifyRequest {
  mobile: string;
  otp: string;
}

export interface GoogleLoginRequest {
  idToken: string;
}

export interface ForgotPasswordRequest {
  email: string;
}

export interface ResetPasswordRequest {
  email: string;
  code: string;
  newPassword: string;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}

export const authApi = {
  register: (body: RegisterRequest) =>
    unwrap<AuthResponse>(apiClient.post("/api/auth/register", body)),

  login: (body: LoginRequest) =>
    unwrap<AuthResponse>(apiClient.post("/api/auth/login", body)),

  sendOtp: (body: OtpRequest) =>
    unwrapVoid(apiClient.post("/api/auth/otp/send", body)),

  verifyOtp: (body: OtpVerifyRequest) =>
    unwrap<AuthResponse>(apiClient.post("/api/auth/otp/verify", body)),

  googleLogin: (body: GoogleLoginRequest) =>
    unwrap<AuthResponse>(apiClient.post("/api/auth/google", body)),

  refresh: (refreshToken: string) =>
    unwrap<AuthResponse>(apiClient.post("/api/auth/refresh", { refreshToken })),

  logout: (refreshToken?: string) =>
    unwrapVoid(apiClient.post("/api/auth/logout", { refreshToken })),

  forgotPassword: (body: ForgotPasswordRequest) =>
    unwrapVoid(apiClient.post("/api/auth/password/forgot", body)),

  resetPassword: (body: ResetPasswordRequest) =>
    unwrapVoid(apiClient.post("/api/auth/password/reset", body)),

  changePassword: (body: ChangePasswordRequest) =>
    unwrap<AuthResponse>(apiClient.post("/api/auth/password/change", body)),
};
