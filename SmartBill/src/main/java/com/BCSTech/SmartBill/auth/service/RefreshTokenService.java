package com.BCSTech.SmartBill.auth.service;

import com.BCSTech.SmartBill.auth.model.RefreshToken;
import com.BCSTech.SmartBill.auth.repository.RefreshTokenRepository;
import com.BCSTech.SmartBill.common.exception.AppException;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.HexFormat;
import java.util.List;

@Service
@RequiredArgsConstructor
public class RefreshTokenService {

    private final RefreshTokenRepository refreshTokenRepository;

    @Value("${app.jwt.refresh-expiration-ms:604800000}")
    private long refreshExpirationMs;

    private static final SecureRandom SECURE_RANDOM = new SecureRandom();

    public String createRefreshToken(String userId) {
        byte[] bytes = new byte[48];
        SECURE_RANDOM.nextBytes(bytes);
        String rawToken = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);

        RefreshToken entity = RefreshToken.builder()
                .tokenHash(hashToken(rawToken))
                .userId(userId)
                .expiresAt(LocalDateTime.now().plus(Duration.ofMillis(refreshExpirationMs)))
                .revoked(false)
                .build();

        refreshTokenRepository.save(entity);
        return rawToken;
    }

    /**
     * Validates a refresh token and revokes it immediately (single-use rotation).
     * Returns the userId associated with the token.
     */
    public String consumeAndRotate(String rawToken) {
        RefreshToken token = refreshTokenRepository.findByTokenHash(hashToken(rawToken))
                .orElseThrow(() -> AppException.unauthorized("Invalid refresh token."));

        if (token.isRevoked()) {
            // Possible token reuse — revoke all active tokens for this user
            revokeAllForUser(token.getUserId());
            throw AppException.unauthorized("Refresh token has been revoked. Please sign in again.");
        }
        if (token.getExpiresAt().isBefore(LocalDateTime.now())) {
            token.setRevoked(true);
            refreshTokenRepository.save(token);
            throw AppException.unauthorized("Refresh token has expired. Please sign in again.");
        }

        token.setRevoked(true);
        refreshTokenRepository.save(token);
        return token.getUserId();
    }

    public void revokeToken(String rawToken) {
        if (rawToken == null || rawToken.isBlank()) {
            return;
        }
        refreshTokenRepository.findByTokenHash(hashToken(rawToken))
                .ifPresent(t -> {
                    t.setRevoked(true);
                    refreshTokenRepository.save(t);
                });
    }

    public void revokeAllForUser(String userId) {
        if (userId == null || userId.isBlank()) {
            return;
        }
        List<RefreshToken> active = refreshTokenRepository.findByUserIdAndRevokedFalse(userId);
        if (!active.isEmpty()) {
            active.forEach(t -> t.setRevoked(true));
            refreshTokenRepository.saveAll(active);
        }
    }

    private String hashToken(String rawToken) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hash = digest.digest(rawToken.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(hash);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 algorithm not available", e);
        }
    }
}
