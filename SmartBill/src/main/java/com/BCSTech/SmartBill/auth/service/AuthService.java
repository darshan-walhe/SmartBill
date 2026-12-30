package com.BCSTech.SmartBill.auth.service;

import com.BCSTech.SmartBill.auth.dto.AuthDTOs.*;
import com.BCSTech.SmartBill.auth.model.PasswordResetToken;
import com.BCSTech.SmartBill.auth.repository.PasswordResetTokenRepository;
import com.BCSTech.SmartBill.common.exception.AppException;
import com.BCSTech.SmartBill.common.messaging.EmailService;
import com.BCSTech.SmartBill.common.security.JwtUtil;
import com.BCSTech.SmartBill.company.model.Company;
import com.BCSTech.SmartBill.company.repository.CompanyRepository;
import com.BCSTech.SmartBill.company.service.CompanyService;
import com.BCSTech.SmartBill.user.model.AuthProvider;
import com.BCSTech.SmartBill.user.model.Role;
import com.BCSTech.SmartBill.user.model.User;
import com.BCSTech.SmartBill.user.repository.UserRepository;
import com.google.api.client.googleapis.auth.oauth2.GoogleIdToken;
import com.google.api.client.googleapis.auth.oauth2.GoogleIdTokenVerifier;
import com.google.api.client.http.javanet.NetHttpTransport;
import com.google.api.client.json.gson.GsonFactory;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Collections;

@Slf4j
@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtil jwtUtil;
    private final OtpService otpService;
    private final CompanyService companyService;   // ← Phase 2 addition
    private final CompanyRepository companyRepository;
    private final RefreshTokenService refreshTokenService;
    private final PasswordResetTokenRepository passwordResetTokenRepository;
    private final EmailService emailService;

    @Value("${app.google.client-id}")
    private String googleClientId;

    @Value("${app.otp.log-plaintext:false}")
    private boolean logPlaintextOtp;

    private static final int RESET_EXPIRY_MINUTES = 15;
    private static final int RESET_MAX_ATTEMPTS = 5;
    private static final SecureRandom SECURE_RANDOM = new SecureRandom();

    // ── Register ──────────────────────────────────────────────────────────────
    public AuthResponse register(RegisterRequest request) {

        if (userRepository.existsByEmail(request.getEmail())) {
            throw AppException.conflict("An account with this email already exists.");
        }
        if (userRepository.existsByMobile(request.getMobile())) {
            throw AppException.conflict("An account with this mobile number already exists.");
        }

        // 1. Save user first (without companyId)
        User user = User.builder()
                .name(request.getName())
                .email(request.getEmail())
                .mobile(request.getMobile())
                .passwordHash(passwordEncoder.encode(request.getPassword()))
                .role(Role.ADMIN)
                .authProvider(AuthProvider.LOCAL)
                .isActive(true)
                .build();

        user = userRepository.save(user);

        // 2. Create company and link back to user
        // CompanyService.createForUser() saves company + sets user.companyId
        String companyName = (request.getCompanyName() != null && !request.getCompanyName().isBlank())
                ? request.getCompanyName()
                : request.getName() + "'s Business";

        Company company = companyService.createForUser(companyName, user.getId());

        // 3. Reload user (now has companyId set by CompanyService)
        user = userRepository.findById(user.getId())
                .orElseThrow(() -> AppException.notFound("User not found"));

        // 4. Generate JWT + refresh token
        return issueTokens(user);
    }

    // ── Login ─────────────────────────────────────────────────────────────────
    public AuthResponse login(LoginRequest request) {

        User user = userRepository.findByEmail(request.getEmail())
                .orElseThrow(() -> AppException.unauthorized("Invalid email or password."));

        if (!user.isActive()) {
            throw AppException.unauthorized("Your account has been deactivated.");
        }
        if (user.getPasswordHash() == null ||
                !passwordEncoder.matches(request.getPassword(), user.getPasswordHash())) {
            throw AppException.unauthorized("Invalid email or password.");
        }

        updateLastLogin(user);
        return issueTokens(user);
    }

    // ── Send OTP ──────────────────────────────────────────────────────────────
    public void sendOtp(OtpRequest request) {
        if (!userRepository.existsByMobile(request.getMobile())) {
            log.info("OTP requested for unregistered mobile: {}", request.getMobile());
        }
        otpService.generateAndSave(request.getMobile());
    }

    // ── Verify OTP ────────────────────────────────────────────────────────────
    public AuthResponse verifyOtp(OtpVerifyRequest request) {
        otpService.verify(request.getMobile(), request.getOtp());

        User user = userRepository.findByMobile(request.getMobile())
                .orElseGet(() -> {
                    User newUser = User.builder()
                            .mobile(request.getMobile())
                            .name("User")
                            .role(Role.STAFF)
                            .authProvider(AuthProvider.OTP)
                            .isActive(true)
                            .build();
                    return userRepository.save(newUser);
                });

        if (!user.isActive()) {
            throw AppException.unauthorized("Your account has been deactivated.");
        }

        updateLastLogin(user);
        return issueTokens(user);
    }

    // ── Google Login ──────────────────────────────────────────────────────────
    public AuthResponse googleLogin(GoogleLoginRequest request) {
        GoogleIdToken.Payload payload = verifyGoogleToken(request.getIdToken());

        // Without this, anyone controlling a Google account whose email is
        // *unverified* could sign in as (and link to) the real owner's account.
        if (!Boolean.TRUE.equals(payload.getEmailVerified())) {
            throw AppException.unauthorized("Your Google account email is not verified.");
        }

        String googleId = payload.getSubject();
        String email    = payload.getEmail();
        String name     = (String) payload.get("name");

        User user = userRepository.findByGoogleId(googleId)
                .orElseGet(() -> userRepository.findByEmail(email)
                        .map(existing -> {
                            // Already linked to a *different* Google identity: refuse.
                            if (existing.getGoogleId() != null
                                    && !existing.getGoogleId().equals(googleId)) {
                                throw AppException.unauthorized("Google authentication failed.");
                            }
                            // Link only; keep the original authProvider so a LOCAL
                            // account's password login is not silently reclassified.
                            existing.setGoogleId(googleId);
                            return userRepository.save(existing);
                        })
                        .orElseGet(() -> {
                            User newUser = User.builder()
                                    .name(name)
                                    .email(email)
                                    .googleId(googleId)
                                    .role(Role.STAFF)
                                    .authProvider(AuthProvider.GOOGLE)
                                    .isActive(true)
                                    .build();
                            return userRepository.save(newUser);
                        }));

        if (!user.isActive()) {
            throw AppException.unauthorized("Your account has been deactivated.");
        }

        updateLastLogin(user);
        return issueTokens(user);
    }

    // ── Refresh Access Token ──────────────────────────────────────────────────
    public AuthResponse refreshToken(RefreshTokenRequest request) {
        String userId = refreshTokenService.consumeAndRotate(request.getRefreshToken());
        User user = userRepository.findById(userId)
                .orElseThrow(() -> AppException.unauthorized("User account not found."));

        if (!user.isActive()) {
            throw AppException.unauthorized("Your account has been deactivated.");
        }
        if (user.getCompanyId() != null && !user.getCompanyId().isBlank()) {
            boolean companyActive = companyRepository.findById(user.getCompanyId())
                    .map(Company::isActive)
                    .orElse(false);
            if (!companyActive) {
                throw AppException.unauthorized("Your company has been deactivated.");
            }
        }

        return issueTokens(user);
    }

    // ── Logout ────────────────────────────────────────────────────────────────
    public void logout(String userId, LogoutRequest request) {
        if (request != null && request.getRefreshToken() != null && !request.getRefreshToken().isBlank()) {
            refreshTokenService.revokeToken(request.getRefreshToken());
        } else if (userId != null) {
            refreshTokenService.revokeAllForUser(userId);
        }
    }

    // ── Forgot Password ───────────────────────────────────────────────────────
    public void forgotPassword(ForgotPasswordRequest request) {
        String email = request.getEmail().trim().toLowerCase();
        userRepository.findByEmail(email).ifPresent(user -> {
            if (!user.isActive() || user.getPasswordHash() == null) {
                return;
            }
            passwordResetTokenRepository.deleteAllByEmail(email);
            String code = String.valueOf(100000 + SECURE_RANDOM.nextInt(900000));
            PasswordResetToken token = PasswordResetToken.builder()
                    .email(email)
                    .code(code)
                    .expiresAt(LocalDateTime.now().plusMinutes(RESET_EXPIRY_MINUTES))
                    .attempts(0)
                    .used(false)
                    .build();
            passwordResetTokenRepository.save(token);

            boolean sent = emailService.sendPasswordResetEmail(email, code, RESET_EXPIRY_MINUTES);
            if (!sent) {
                if (logPlaintextOtp) {
                    log.info("Password reset code for {}: {} (DEV MODE)", email, code);
                } else {
                    log.info("Password reset code generated for {} ({}****)", email, code.substring(0, 2));
                }
            }
        });
    }

    // ── Reset Password ────────────────────────────────────────────────────────
    public void resetPassword(ResetPasswordRequest request) {
        String email = request.getEmail().trim().toLowerCase();
        PasswordResetToken token = passwordResetTokenRepository
                .findTopByEmailAndUsedFalseOrderByCreatedAtDesc(email)
                .orElseThrow(() -> AppException.badRequest("Invalid or expired reset code."));

        if (token.getExpiresAt().isBefore(LocalDateTime.now())) {
            passwordResetTokenRepository.deleteAllByEmail(email);
            throw AppException.badRequest("Reset code has expired. Please request a new one.");
        }
        if (token.getAttempts() >= RESET_MAX_ATTEMPTS) {
            passwordResetTokenRepository.deleteAllByEmail(email);
            throw AppException.badRequest("Too many incorrect attempts. Please request a new code.");
        }
        if (!token.getCode().equals(request.getCode())) {
            token.setAttempts(token.getAttempts() + 1);
            passwordResetTokenRepository.save(token);
            throw AppException.badRequest("Incorrect reset code.");
        }

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> AppException.notFound("User account not found."));

        user.setPasswordHash(passwordEncoder.encode(request.getNewPassword()));
        user.setMustChangePassword(false);
        userRepository.save(user);

        token.setUsed(true);
        passwordResetTokenRepository.save(token);
        passwordResetTokenRepository.deleteAllByEmail(email);

        refreshTokenService.revokeAllForUser(user.getId());
    }

    // ── Change Password (authenticated) ───────────────────────────────────────
    public AuthResponse changePassword(String userId, ChangePasswordRequest request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> AppException.notFound("User account not found."));

        if (user.getPasswordHash() == null ||
                !passwordEncoder.matches(request.getCurrentPassword(), user.getPasswordHash())) {
            throw AppException.badRequest("Current password is incorrect.");
        }

        user.setPasswordHash(passwordEncoder.encode(request.getNewPassword()));
        user.setMustChangePassword(false);
        user = userRepository.save(user);

        refreshTokenService.revokeAllForUser(userId);
        return issueTokens(user);
    }

    // ── Helpers ───────────────────────────────────────────────────────────────
    private GoogleIdToken.Payload verifyGoogleToken(String idToken) {
        try {
            GoogleIdTokenVerifier verifier = new GoogleIdTokenVerifier.Builder(
                    new NetHttpTransport(), new GsonFactory())
                    .setAudience(Collections.singletonList(googleClientId))
                    .build();

            GoogleIdToken googleIdToken = verifier.verify(idToken);
            if (googleIdToken == null) {
                throw AppException.unauthorized("Invalid Google token.");
            }
            return googleIdToken.getPayload();
        } catch (AppException e) {
            throw e;
        } catch (Exception e) {
            log.error("Google token verification failed", e);
            throw AppException.unauthorized("Google authentication failed.");
        }
    }

    private void updateLastLogin(User user) {
        user.setLastLogin(LocalDateTime.now());
        userRepository.save(user);
    }

    private AuthResponse issueTokens(User user) {
        String accessToken = jwtUtil.generateToken(user.getId(), user.getCompanyId(), user.getRole().name());
        String refreshToken = refreshTokenService.createRefreshToken(user.getId());
        return new AuthResponse(
                accessToken,
                refreshToken,
                user.getId(),
                user.getName(),
                user.getEmail(),
                user.getMobile(),
                user.getRole().name(),
                user.getCompanyId(),
                user.isMustChangePassword()
        );
    }
}