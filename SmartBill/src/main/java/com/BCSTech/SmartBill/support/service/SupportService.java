package com.BCSTech.SmartBill.support.service;

import com.BCSTech.SmartBill.audit.model.AuditLog.Action;
import com.BCSTech.SmartBill.audit.service.AuditService;
import com.BCSTech.SmartBill.common.exception.AppException;
import com.BCSTech.SmartBill.company.model.Company;
import com.BCSTech.SmartBill.company.repository.CompanyRepository;
import com.BCSTech.SmartBill.support.dto.SupportDTOs.*;
import com.BCSTech.SmartBill.support.model.SupportTicket;
import com.BCSTech.SmartBill.support.model.SupportTicket.TicketMessage;
import com.BCSTech.SmartBill.support.model.SupportTicket.TicketStatus;
import com.BCSTech.SmartBill.support.repository.SupportTicketRepository;
import com.BCSTech.SmartBill.user.model.User;
import com.BCSTech.SmartBill.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class SupportService {

    private final SupportTicketRepository ticketRepository;
    private final CompanyRepository companyRepository;
    private final UserRepository userRepository;
    private final AuditService auditService;

    // ── Tenant: create ticket ────────────────────────────────────────────────
    public TicketDetailResponse createTicket(String companyId, String userId, CreateTicketRequest request) {
        if (companyId == null || companyId.isBlank()) {
            throw AppException.badRequest("Please complete company setup before submitting a support ticket.");
        }

        User user = userRepository.findById(userId)
                .orElseThrow(() -> AppException.notFound("User not found"));
        Company company = companyRepository.findById(companyId)
                .orElseThrow(() -> AppException.notFound("Company not found"));

        LocalDateTime now = LocalDateTime.now();
        SupportTicket ticket = SupportTicket.builder()
                .companyId(companyId)
                .companyName(company.getName())
                .createdByUserId(userId)
                .createdByName(user.getName())
                .createdByEmail(user.getEmail())
                .subject(request.getSubject().trim())
                .description(request.getDescription().trim())
                .category(request.getCategory())
                .priority(request.getPriority())
                .status(TicketStatus.OPEN)
                .createdAt(now)
                .updatedAt(now)
                .build();

        ticket = ticketRepository.save(ticket);

        auditService.record(companyId, userId, Action.CREATE, "SUPPORT_TICKET", ticket.getId(),
                "Opened support ticket: " + ticket.getSubject());

        return toDetail(ticket);
    }

    // ── Tenant: list own company tickets ─────────────────────────────────────
    public Page<TicketSummaryResponse> listCompanyTickets(String companyId, int page, int size) {
        if (companyId == null || companyId.isBlank()) {
            throw AppException.badRequest("No company is associated with this account.");
        }
        return ticketRepository
                .findByCompanyIdOrderByUpdatedAtDesc(companyId, PageRequest.of(page, size))
                .map(this::toSummary);
    }

    // ── Tenant: get single ticket ────────────────────────────────────────────
    public TicketDetailResponse getCompanyTicket(String companyId, String ticketId) {
        SupportTicket ticket = ticketRepository.findById(ticketId)
                .orElseThrow(() -> AppException.notFound("Support ticket not found"));
        if (!ticket.getCompanyId().equals(companyId)) {
            throw AppException.forbidden("You do not have access to this support ticket.");
        }
        return toDetail(ticket);
    }

    // ── Tenant: reply to ticket ──────────────────────────────────────────────
    public TicketDetailResponse replyAsTenant(String companyId, String userId,
                                              String ticketId, ReplyTicketRequest request) {
        SupportTicket ticket = ticketRepository.findById(ticketId)
                .orElseThrow(() -> AppException.notFound("Support ticket not found"));
        if (!ticket.getCompanyId().equals(companyId)) {
            throw AppException.forbidden("You do not have access to this support ticket.");
        }
        if (ticket.getStatus() == TicketStatus.CLOSED) {
            throw AppException.badRequest("Closed tickets cannot receive new replies. Please open a new ticket.");
        }

        User user = userRepository.findById(userId)
                .orElseThrow(() -> AppException.notFound("User not found"));

        ticket.getMessages().add(TicketMessage.builder()
                .id(UUID.randomUUID().toString())
                .senderUserId(userId)
                .senderName(user.getName())
                .senderRole(user.getRole().name())
                .body(request.getBody().trim())
                .createdAt(LocalDateTime.now())
                .build());

        if (ticket.getStatus() == TicketStatus.RESOLVED) {
            ticket.setStatus(TicketStatus.OPEN);
            ticket.setResolvedAt(null);
        }
        ticket.setUpdatedAt(LocalDateTime.now());

        ticket = ticketRepository.save(ticket);
        return toDetail(ticket);
    }

    // ── Super Admin: list all tickets ────────────────────────────────────────
    public Page<TicketSummaryResponse> listAllTickets(TicketStatus status, int page, int size) {
        PageRequest pageable = PageRequest.of(page, size);
        Page<SupportTicket> tickets = (status != null)
                ? ticketRepository.findByStatusOrderByUpdatedAtDesc(status, pageable)
                : ticketRepository.findAllByOrderByUpdatedAtDesc(pageable);
        return tickets.map(this::toSummary);
    }

    // ── Super Admin: get any ticket ──────────────────────────────────────────
    public TicketDetailResponse getTicketAdmin(String ticketId) {
        SupportTicket ticket = ticketRepository.findById(ticketId)
                .orElseThrow(() -> AppException.notFound("Support ticket not found"));
        return toDetail(ticket);
    }

    // ── Super Admin: reply to any ticket ─────────────────────────────────────
    public TicketDetailResponse replyAsAdmin(String adminUserId, String ticketId, ReplyTicketRequest request) {
        SupportTicket ticket = ticketRepository.findById(ticketId)
                .orElseThrow(() -> AppException.notFound("Support ticket not found"));

        User admin = userRepository.findById(adminUserId)
                .orElseThrow(() -> AppException.notFound("User not found"));

        ticket.getMessages().add(TicketMessage.builder()
                .id(UUID.randomUUID().toString())
                .senderUserId(adminUserId)
                .senderName(admin.getName())
                .senderRole(admin.getRole().name())
                .body(request.getBody().trim())
                .createdAt(LocalDateTime.now())
                .build());

        if (ticket.getStatus() == TicketStatus.OPEN) {
            ticket.setStatus(TicketStatus.IN_PROGRESS);
        }
        ticket.setUpdatedAt(LocalDateTime.now());

        ticket = ticketRepository.save(ticket);

        auditService.record(ticket.getCompanyId(), adminUserId, Action.UPDATE, "SUPPORT_TICKET",
                ticket.getId(), "Super Admin replied to support ticket: " + ticket.getSubject());

        return toDetail(ticket);
    }

    // ── Super Admin: update ticket status ────────────────────────────────────
    public TicketDetailResponse updateStatus(String adminUserId, String ticketId,
                                             UpdateTicketStatusRequest request) {
        SupportTicket ticket = ticketRepository.findById(ticketId)
                .orElseThrow(() -> AppException.notFound("Support ticket not found"));

        TicketStatus nextStatus = request.getStatus();
        ticket.setStatus(nextStatus);
        if (nextStatus == TicketStatus.RESOLVED || nextStatus == TicketStatus.CLOSED) {
            if (ticket.getResolvedAt() == null) {
                ticket.setResolvedAt(LocalDateTime.now());
            }
        } else {
            ticket.setResolvedAt(null);
        }
        ticket.setUpdatedAt(LocalDateTime.now());

        ticket = ticketRepository.save(ticket);

        auditService.record(ticket.getCompanyId(), adminUserId, Action.UPDATE, "SUPPORT_TICKET",
                ticket.getId(), "Updated ticket status to " + nextStatus);

        return toDetail(ticket);
    }

    private TicketSummaryResponse toSummary(SupportTicket t) {
        return TicketSummaryResponse.builder()
                .id(t.getId())
                .companyId(t.getCompanyId())
                .companyName(t.getCompanyName())
                .createdByUserId(t.getCreatedByUserId())
                .createdByName(t.getCreatedByName())
                .createdByEmail(t.getCreatedByEmail())
                .subject(t.getSubject())
                .category(t.getCategory())
                .priority(t.getPriority())
                .status(t.getStatus())
                .messageCount(t.getMessages() != null ? t.getMessages().size() : 0)
                .createdAt(t.getCreatedAt())
                .updatedAt(t.getUpdatedAt())
                .resolvedAt(t.getResolvedAt())
                .build();
    }

    private TicketDetailResponse toDetail(SupportTicket t) {
        List<TicketMessageResponse> msgs = (t.getMessages() == null ? List.<TicketMessage>of() : t.getMessages())
                .stream()
                .map(m -> TicketMessageResponse.builder()
                        .id(m.getId())
                        .senderUserId(m.getSenderUserId())
                        .senderName(m.getSenderName())
                        .senderRole(m.getSenderRole())
                        .body(m.getBody())
                        .createdAt(m.getCreatedAt())
                        .build())
                .toList();

        return TicketDetailResponse.builder()
                .id(t.getId())
                .companyId(t.getCompanyId())
                .companyName(t.getCompanyName())
                .createdByUserId(t.getCreatedByUserId())
                .createdByName(t.getCreatedByName())
                .createdByEmail(t.getCreatedByEmail())
                .subject(t.getSubject())
                .description(t.getDescription())
                .category(t.getCategory())
                .priority(t.getPriority())
                .status(t.getStatus())
                .messages(msgs)
                .createdAt(t.getCreatedAt())
                .updatedAt(t.getUpdatedAt())
                .resolvedAt(t.getResolvedAt())
                .build();
    }
}
