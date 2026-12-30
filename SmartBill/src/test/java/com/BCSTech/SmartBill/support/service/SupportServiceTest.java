package com.BCSTech.SmartBill.support.service;

import com.BCSTech.SmartBill.audit.service.AuditService;
import com.BCSTech.SmartBill.common.exception.AppException;
import com.BCSTech.SmartBill.company.model.Company;
import com.BCSTech.SmartBill.company.repository.CompanyRepository;
import com.BCSTech.SmartBill.support.dto.SupportDTOs.*;
import com.BCSTech.SmartBill.support.model.SupportTicket;
import com.BCSTech.SmartBill.support.model.SupportTicket.*;
import com.BCSTech.SmartBill.support.repository.SupportTicketRepository;
import com.BCSTech.SmartBill.user.model.Role;
import com.BCSTech.SmartBill.user.model.User;
import com.BCSTech.SmartBill.user.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class SupportServiceTest {

    @Mock private SupportTicketRepository ticketRepository;
    @Mock private CompanyRepository companyRepository;
    @Mock private UserRepository userRepository;
    @Mock private AuditService auditService;

    private SupportService supportService;

    @BeforeEach
    void setUp() {
        supportService = new SupportService(
                ticketRepository, companyRepository, userRepository, auditService);
    }

    @Test
    void getCompanyTicket_rejectsDifferentTenant() {
        SupportTicket ticket = SupportTicket.builder()
                .id("t-1")
                .companyId("comp-1")
                .build();
        when(ticketRepository.findById("t-1")).thenReturn(Optional.of(ticket));

        assertThrows(AppException.class,
                () -> supportService.getCompanyTicket("comp-2", "t-1"));
    }

    @Test
    void replyAsAdmin_movesOpenTicketToInProgress() {
        SupportTicket ticket = SupportTicket.builder()
                .id("t-1")
                .companyId("comp-1")
                .subject("Need help")
                .status(TicketStatus.OPEN)
                .build();
        User admin = User.builder()
                .id("admin-1")
                .name("Platform Super Admin")
                .role(Role.SUPER_ADMIN)
                .build();

        when(ticketRepository.findById("t-1")).thenReturn(Optional.of(ticket));
        when(userRepository.findById("admin-1")).thenReturn(Optional.of(admin));
        when(ticketRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));

        ReplyTicketRequest req = new ReplyTicketRequest();
        req.setBody("Looking into this now.");

        TicketDetailResponse res = supportService.replyAsAdmin("admin-1", "t-1", req);

        assertEquals(TicketStatus.IN_PROGRESS, res.getStatus());
        assertEquals(1, res.getMessages().size());
        assertEquals("Looking into this now.", res.getMessages().get(0).getBody());
    }
}
