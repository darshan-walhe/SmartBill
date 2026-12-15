package com.BCSTech.SmartBill.expense.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public class ExpenseDTOs {

    @Data
    public static class SaveRequest {

        @NotBlank(message = "Category is required")
        private String category;

        private String payee;

        @NotNull(message = "Expense date is required")
        private LocalDate expenseDate;

        @NotBlank(message = "Payment method is required")
        private String paymentMethod;

        @NotNull(message = "Amount is required")
        @DecimalMin(value = "0.01", message = "Amount must be greater than 0")
        private BigDecimal amount;

        @DecimalMin(value = "0.00", message = "Tax amount cannot be negative")
        private BigDecimal taxAmount;

        private String notes;
    }

    @Data
    @Builder
    public static class ExpenseResponse {
        private String id;
        private String expenseNumber;
        private String category;
        private String payee;
        private LocalDate expenseDate;
        private String paymentMethod;
        private BigDecimal amount;
        private BigDecimal taxAmount;
        private BigDecimal totalAmount;
        private String notes;
        private String createdBy;
        private LocalDateTime createdAt;
    }

    @Data
    @Builder
    public static class CategoryBreakdown {
        private String category;
        private BigDecimal totalAmount;
        private BigDecimal percentage;
    }

    @Data
    @Builder
    public static class ExpenseStats {
        private BigDecimal totalThisMonth;
        private BigDecimal totalThisYear;
        private List<CategoryBreakdown> categoryBreakdown; // for the current month
    }
}