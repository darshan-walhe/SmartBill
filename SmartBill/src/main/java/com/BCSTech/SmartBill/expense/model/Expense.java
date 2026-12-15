package com.BCSTech.SmartBill.expense.model;

import lombok.*;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

/**
 * A direct business expense (rent, utilities, office supplies, etc.), paid
 * immediately at the time it's recorded — not a payable owed to a vendor
 * over time the way a Purchase is. Every expense posts a real double-entry
 * journal entry (Dr EXPENSE [+ Input GST] / Cr CASH-or-BANK) via
 * AccountsService.postExpenseEntry(), so it actually affects the books —
 * this isn't a cosmetic log.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "expenses")
public class Expense {

    @Id
    private String id;

    @Indexed
    private String companyId;

    // Format: EXP-{YYYY}-{sequence} — see ExpenseNumberGenerator
    private String expenseNumber;

    // Free-text category rather than a managed lookup table — expense
    // categories are typically informal for a small business ("Rent",
    // "Utilities", "Office Supplies") and don't need their own CRUD screen
    // the way product categories do.
    private String category;

    // Who was paid — a landlord, utility company, vendor, etc. Optional,
    // since not every expense has a clear payee (e.g. bank charges).
    private String payee;

    private LocalDate expenseDate;

    // Free string, same convention as Purchase's supplier payment method —
    // parsed defensively against Payment.PaymentMethod in AccountsService.
    private String paymentMethod;

    // Amount before tax
    private BigDecimal amount;

    @Builder.Default
    private BigDecimal taxAmount = BigDecimal.ZERO;

    // amount + taxAmount — stored rather than derived so historical records
    // don't silently change if the calculation logic changes later.
    private BigDecimal totalAmount;

    private String notes;

    private String createdBy;

    // Soft-delete flag. Voiding an expense keeps the record (and posts a
    // reversing journal entry) rather than deleting it outright — nothing
    // else in this system hard-deletes a financial record either.
    @Builder.Default
    private boolean active = true;

    @CreatedDate
    private LocalDateTime createdAt;
}