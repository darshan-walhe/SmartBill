package com.BCSTech.SmartBill.support.dto;

import com.BCSTech.SmartBill.support.model.SupportTicket.TicketCategory;
import com.BCSTech.SmartBill.support.model.SupportTicket.TicketPriority;
import com.BCSTech.SmartBill.support.model.SupportTicket.TicketStatus;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.List;

public class SupportDTOs {

    @Data
    public static class CreateTicketRequest {
        @NotBlank(message = "Subject is required")
        @Size(max = 200, message = "Subject must be under 200 characters")
        private String subject;

        @NotBlank(message = "Description is required")
        @Size(max = 4000, message = "Description must be under 4000 characters")
        private String description;

        @NotNull(message = "Category is required")
        private TicketCategory category;

        @NotNull(message = "Priority is required")
        private TicketPriority priority;
    }

    @Data
    public static class ReplyTicketRequest {
        @NotBlank(message = "Message body is required")
        @Size(max = 4000, message = "Reply must be under 4000 characters")
        private String body;
    }

    @Data
    public static class UpdateTicketStatusRequest {
        @NotNull(message = "Status is required")
        private TicketStatus status;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class TicketMessageResponse {
        private String id;
        private String senderUserId;
        private String senderName;
        private String senderRole;
        private String body;
        private LocalDateTime createdAt;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class TicketSummaryResponse {
        private String id;
        private String companyId;
        private String companyName;
        private String createdByUserId;
        private String createdByName;
        private String createdByEmail;
        private String subject;
        private TicketCategory category;
        private TicketPriority priority;
        private TicketStatus status;
        private int messageCount;
        private LocalDateTime createdAt;
        private LocalDateTime updatedAt;
        private LocalDateTime resolvedAt;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class TicketDetailResponse {
        private String id;
        private String companyId;
        private String companyName;
        private String createdByUserId;
        private String createdByName;
        private String createdByEmail;
        private String subject;
        private String description;
        private TicketCategory category;
        private TicketPriority priority;
        private TicketStatus status;
        private List<TicketMessageResponse> messages;
        private LocalDateTime createdAt;
        private LocalDateTime updatedAt;
        private LocalDateTime resolvedAt;
    }
}
