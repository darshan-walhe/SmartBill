package com.BCSTech.SmartBill.auth.service;

import com.BCSTech.SmartBill.common.exception.AppException;
import com.BCSTech.SmartBill.common.messaging.SmsService;
import com.BCSTech.SmartBill.user.model.OtpToken;
import com.BCSTech.SmartBill.user.repository.OtpTokenRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDateTime;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class OtpServiceTest {

    @Mock
    private OtpTokenRepository otpTokenRepository;

    @Mock
    private SmsService smsService;

    private OtpService otpService;

    @BeforeEach
    void setUp() {
        otpService = new OtpService(otpTokenRepository, smsService);
    }

    @Test
    void generateAndSave_createsSixDigitOtpAndDispatchesSms() {
        when(smsService.sendOtp(eq("9876543210"), anyString(), eq(10))).thenReturn(true);

        String otp = otpService.generateAndSave("9876543210");

        assertEquals(6, otp.length());
        verify(otpTokenRepository).deleteAllByMobile("9876543210");
        verify(otpTokenRepository).save(any(OtpToken.class));
        verify(smsService).sendOtp("9876543210", otp, 10);
    }

    @Test
    void verify_succeedsForValidOtpAndCleansUp() {
        OtpToken token = OtpToken.builder()
                .mobile("9876543210")
                .otp("123456")
                .isUsed(false)
                .attempts(0)
                .expiresAt(LocalDateTime.now().plusMinutes(5))
                .build();
        when(otpTokenRepository.findTopByMobileAndIsUsedFalseOrderByCreatedAtDesc("9876543210"))
                .thenReturn(Optional.of(token));

        otpService.verify("9876543210", "123456");

        assertTrue(token.isUsed());
        verify(otpTokenRepository).deleteAllByMobile("9876543210");
    }

    @Test
    void verify_rejectsWrongOtpAndIncrementsAttempts() {
        OtpToken token = OtpToken.builder()
                .mobile("9876543210")
                .otp("123456")
                .isUsed(false)
                .attempts(0)
                .expiresAt(LocalDateTime.now().plusMinutes(5))
                .build();
        when(otpTokenRepository.findTopByMobileAndIsUsedFalseOrderByCreatedAtDesc("9876543210"))
                .thenReturn(Optional.of(token));

        assertThrows(AppException.class, () -> otpService.verify("9876543210", "000000"));
        assertEquals(1, token.getAttempts());
        verify(otpTokenRepository).save(token);
    }
}
