package com.BCSTech.SmartBill.auth.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Data;

/**
 * All auth-related DTOs in one file for clarity.
 * Each is a static nested class.
 */
public class AuthDTOs {

    // ── Register ──────────────────────────────────────────────────────────────
    @Data
    public static class RegisterRequest {

        @NotBlank(message = "Name is required")
        private String name;

        @NotBlank(message = "Email is required")
        @Email(message = "Enter a valid email")
        private String email;

        @NotBlank(message = "Mobile is required")
        @Pattern(regexp = "^[6-9]\\d{9}$", message = "Enter a valid 10-digit Indian mobile number")
        private String mobile;

        @NotBlank(message = "Password is required")
        @Size(min = 8, message = "Password must be at least 8 characters")
        private String password;

        // Optional: company name when registering the first admin
        private String companyName;
    }

    // ── Login with email + password ───────────────────────────────────────────
    @Data
    public static class LoginRequest {

        @NotBlank(message = "Email is required")
        @Email(message = "Enter a valid email")
        private String email;

        @NotBlank(message = "Password is required")
        private String password;
    }

    // ── Request OTP ───────────────────────────────────────────────────────────
    @Data
    public static class OtpRequest {

        @NotBlank(message = "Mobile is required")
        @Pattern(regexp = "^[6-9]\\d{9}$", message = "Enter a valid 10-digit Indian mobile number")
        private String mobile;
    }

    // ── Verify OTP ────────────────────────────────────────────────────────────
    @Data
    public static class OtpVerifyRequest {

        @NotBlank(message = "Mobile is required")
        @Pattern(regexp = "^[6-9]\\d{9}$", message = "Enter a valid 10-digit Indian mobile number")
        private String mobile;

        @NotBlank(message = "OTP is required")
        @Size(min = 6, max = 6, message = "OTP must be 6 digits")
        private String otp;
    }

    // ── Google Login ──────────────────────────────────────────────────────────
    @Data
    public static class GoogleLoginRequest {

        @NotBlank(message = "Google ID token is required")
        private String idToken;  // sent from React after Google sign-in
    }

    // ── Refresh Token ─────────────────────────────────────────────────────────
    @Data
    public static class RefreshTokenRequest {

        @NotBlank(message = "Refresh token is required")
        private String refreshToken;
    }

    // ── Logout ────────────────────────────────────────────────────────────────
    @Data
    public static class LogoutRequest {
        private String refreshToken;
    }

    // ── Forgot Password ───────────────────────────────────────────────────────
    @Data
    public static class ForgotPasswordRequest {

        @NotBlank(message = "Email is required")
        @Email(message = "Enter a valid email")
        private String email;
    }

    // ── Reset Password ────────────────────────────────────────────────────────
    @Data
    public static class ResetPasswordRequest {

        @NotBlank(message = "Email is required")
        @Email(message = "Enter a valid email")
        private String email;

        @NotBlank(message = "Reset code is required")
        @Size(min = 6, max = 6, message = "Reset code must be 6 digits")
        private String code;

        @NotBlank(message = "New password is required")
        @Size(min = 8, message = "Password must be at least 8 characters")
        private String newPassword;
    }

    // ── Change Password (authenticated) ───────────────────────────────────────
    @Data
    public static class ChangePasswordRequest {

        @NotBlank(message = "Current password is required")
        private String currentPassword;

        @NotBlank(message = "New password is required")
        @Size(min = 8, message = "Password must be at least 8 characters")
        private String newPassword;
    }

    // ── Auth Response (returned on successful login/register/OTP verify) ──────
    @Data
    public static class AuthResponse {
        private String accessToken;
        private String refreshToken;
        private String tokenType = "Bearer";
        private String userId;
        private String name;
        private String email;
        private String mobile;
        private String role;
        private String companyId;
        private boolean mustChangePassword;

        public AuthResponse(String accessToken, String refreshToken, String userId, String name,
                            String email, String mobile, String role, String companyId,
                            boolean mustChangePassword) {
            this.accessToken = accessToken;
            this.refreshToken = refreshToken;
            this.userId = userId;
            this.name = name;
            this.email = email;
            this.mobile = mobile;
            this.role = role;
            this.companyId = companyId;
            this.mustChangePassword = mustChangePassword;
        }
    }
}