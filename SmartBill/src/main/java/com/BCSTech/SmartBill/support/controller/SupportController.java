package com.BCSTech.SmartBill.support.controller;

import com.BCSTech.SmartBill.common.dto.ApiResponse;
import com.BCSTech.SmartBill.common.security.CurrentUser;
import com.BCSTech.SmartBill.support.dto.SupportDTOs.*;
import com.BCSTech.SmartBill.support.service.SupportService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/support/tickets")
@RequiredArgsConstructor
public class SupportController {

    private final SupportService supportService;

    @PostMapping
    public ResponseEntity<ApiResponse<TicketDetailResponse>> createTicket(
            @Valid @RequestBody CreateTicketRequest request,
            @CurrentUser CurrentUser.AuthUser authUser) {

        TicketDetailResponse ticket = supportService.createTicket(
                authUser.getCompanyId(), authUser.getUserId(), request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Support ticket created successfully", ticket));
    }

    @GetMapping
    public ResponseEntity<ApiResponse<Page<TicketSummaryResponse>>> listTickets(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @CurrentUser CurrentUser.AuthUser authUser) {

        Page<TicketSummaryResponse> tickets =
                supportService.listCompanyTickets(authUser.getCompanyId(), page, size);
        return ResponseEntity.ok(ApiResponse.success("Support tickets fetched successfully", tickets));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<TicketDetailResponse>> getTicket(
            @PathVariable String id,
            @CurrentUser CurrentUser.AuthUser authUser) {

        TicketDetailResponse ticket =
                supportService.getCompanyTicket(authUser.getCompanyId(), id);
        return ResponseEntity.ok(ApiResponse.success("Support ticket fetched successfully", ticket));
    }

    @PostMapping("/{id}/reply")
    public ResponseEntity<ApiResponse<TicketDetailResponse>> replyToTicket(
            @PathVariable String id,
            @Valid @RequestBody ReplyTicketRequest request,
            @CurrentUser CurrentUser.AuthUser authUser) {

        TicketDetailResponse ticket = supportService.replyAsTenant(
                authUser.getCompanyId(), authUser.getUserId(), id, request);
        return ResponseEntity.ok(ApiResponse.success("Reply sent successfully", ticket));
    }
}
