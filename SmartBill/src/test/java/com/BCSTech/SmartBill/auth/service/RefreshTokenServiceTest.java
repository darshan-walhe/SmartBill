package com.BCSTech.SmartBill.auth.service;

import com.BCSTech.SmartBill.auth.model.RefreshToken;
import com.BCSTech.SmartBill.auth.repository.RefreshTokenRepository;
import com.BCSTech.SmartBill.common.exception.AppException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class RefreshTokenServiceTest {

    @Mock
    private RefreshTokenRepository refreshTokenRepository;

    private RefreshTokenService service;

    @BeforeEach
    void setUp() {
        service = new RefreshTokenService(refreshTokenRepository);
        ReflectionTestUtils.setField(service, "refreshExpirationMs", 604800000L);
    }

    @Test
    void createRefreshToken_storesHashAndReturnsRawToken() {
        when(refreshTokenRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));

        String raw = service.createRefreshToken("user-1");

        assertNotNull(raw);
        assertFalse(raw.isBlank());

        ArgumentCaptor<RefreshToken> captor = ArgumentCaptor.forClass(RefreshToken.class);
        verify(refreshTokenRepository).save(captor.capture());
        RefreshToken saved = captor.getValue();
        assertEquals("user-1", saved.getUserId());
        assertFalse(saved.isRevoked());
        assertNotEquals(raw, saved.getTokenHash());
        assertEquals(64, saved.getTokenHash().length()); // SHA-256 hex
    }

    @Test
    void consumeAndRotate_revokesTokenAndReturnsUserId() {
        RefreshToken stored = RefreshToken.builder()
                .id("rt-1")
                .userId("user-1")
                .tokenHash("hash")
                .expiresAt(LocalDateTime.now().plusDays(1))
                .revoked(false)
                .build();
        when(refreshTokenRepository.findByTokenHash(any())).thenReturn(Optional.of(stored));

        String userId = service.consumeAndRotate("raw-token");

        assertEquals("user-1", userId);
        assertTrue(stored.isRevoked());
        verify(refreshTokenRepository).save(stored);
    }

    @Test
    void consumeAndRotate_revokesAllUserTokensOnReuse() {
        RefreshToken reused = RefreshToken.builder()
                .id("rt-1")
                .userId("user-1")
                .tokenHash("hash")
                .expiresAt(LocalDateTime.now().plusDays(1))
                .revoked(true)
                .build();
        RefreshToken otherActive = RefreshToken.builder()
                .id("rt-2")
                .userId("user-1")
                .revoked(false)
                .build();

        when(refreshTokenRepository.findByTokenHash(any())).thenReturn(Optional.of(reused));
        when(refreshTokenRepository.findByUserIdAndRevokedFalse("user-1"))
                .thenReturn(List.of(otherActive));

        assertThrows(AppException.class, () -> service.consumeAndRotate("raw-token"));
        assertTrue(otherActive.isRevoked());
        verify(refreshTokenRepository).saveAll(List.of(otherActive));
    }
}
