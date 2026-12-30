package com.BCSTech.SmartBill.support.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "support_tickets")
public class SupportTicket {

    @Id
    private String id;

    @Indexed
    private String companyId;

    private String companyName;

    @Indexed
    private String createdByUserId;

    private String createdByName;

    private String createdByEmail;

    private String subject;

    private String description;

    @Builder.Default
    private TicketCategory category = TicketCategory.OTHER;

    @Builder.Default
    private TicketPriority priority = TicketPriority.MEDIUM;

    @Indexed
    @Builder.Default
    private TicketStatus status = TicketStatus.OPEN;

    @Builder.Default
    private List<TicketMessage> messages = new ArrayList<>();

    private LocalDateTime resolvedAt;

    @CreatedDate
    private LocalDateTime createdAt;

    @LastModifiedDate
    private LocalDateTime updatedAt;

    public enum TicketCategory {
        BILLING,
        TECHNICAL,
        GST_COMPLIANCE,
        ACCOUNT,
        FEATURE_REQUEST,
        OTHER
    }

    public enum TicketPriority {
        LOW,
        MEDIUM,
        HIGH,
        URGENT
    }

    public enum TicketStatus {
        OPEN,
        IN_PROGRESS,
        RESOLVED,
        CLOSED
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class TicketMessage {
        private String id;
        private String senderUserId;
        private String senderName;
        private String senderRole;
        private String body;
        private LocalDateTime createdAt;
    }
}
