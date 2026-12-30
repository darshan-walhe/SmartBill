package com.BCSTech.SmartBill.user.service;

import com.BCSTech.SmartBill.audit.service.AuditService;
import com.BCSTech.SmartBill.common.messaging.EmailService;
import com.BCSTech.SmartBill.company.model.Company;
import com.BCSTech.SmartBill.company.repository.CompanyRepository;
import com.BCSTech.SmartBill.notification.service.NotificationService;
import com.BCSTech.SmartBill.user.dto.UserDTOs.*;
import com.BCSTech.SmartBill.user.model.Role;
import com.BCSTech.SmartBill.user.model.User;
import com.BCSTech.SmartBill.user.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class UserServiceTest {

    @Mock private UserRepository userRepository;
    @Mock private CompanyRepository companyRepository;
    @Mock private PasswordEncoder passwordEncoder;
    @Mock private NotificationService notificationService;
    @Mock private AuditService auditService;
    @Mock private EmailService emailService;

    private UserService userService;

    @BeforeEach
    void setUp() {
        userService = new UserService(
                userRepository, companyRepository, passwordEncoder,
                notificationService, auditService, emailService);
    }

    @Test
    void invite_sendsEmailWithDetailsAndOmitsTempPasswordWhenDelivered() {
        InviteRequest req = new InviteRequest();
        req.setName("Rahul Sharma");
        req.setEmail("rahul@acme.com");
        req.setMobile("9876543210");
        req.setRole(Role.STAFF);

        when(userRepository.existsByEmail("rahul@acme.com")).thenReturn(false);
        when(userRepository.existsByMobile("9876543210")).thenReturn(false);
        when(passwordEncoder.encode(anyString())).thenReturn("hashed-pw");
        when(userRepository.save(any(User.class))).thenAnswer(inv -> {
            User u = inv.getArgument(0);
            u.setId("u-new");
            return u;
        });
        when(companyRepository.findById("comp-1"))
                .thenReturn(Optional.of(Company.builder().id("comp-1").name("Acme Corp").build()));
        when(userRepository.findById("admin-1"))
                .thenReturn(Optional.of(User.builder().id("admin-1").name("Anita Admin").build()));
        when(emailService.sendTeamInviteEmail(
                eq("rahul@acme.com"), eq("Rahul Sharma"), eq("9876543210"),
                eq("Acme Corp"), eq("STAFF"), anyString(), eq("Anita Admin")))
                .thenReturn(true);

        InviteResponse res = userService.invite("comp-1", "admin-1", req);

        assertTrue(res.isEmailSent());
        assertNull(res.getTemporaryPassword());
        assertEquals("rahul@acme.com", res.getUser().getEmail());
        verify(emailService).sendTeamInviteEmail(
                eq("rahul@acme.com"), eq("Rahul Sharma"), eq("9876543210"),
                eq("Acme Corp"), eq("STAFF"), anyString(), eq("Anita Admin"));
    }
}
