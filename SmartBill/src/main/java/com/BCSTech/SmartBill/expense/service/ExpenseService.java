package com.BCSTech.SmartBill.expense.service;

import com.BCSTech.SmartBill.accounts.service.AccountsService;
import com.BCSTech.SmartBill.audit.model.AuditLog.Action;
import com.BCSTech.SmartBill.audit.service.AuditService;
import com.BCSTech.SmartBill.common.exception.AppException;
import com.BCSTech.SmartBill.expense.dto.ExpenseDTOs.*;
import com.BCSTech.SmartBill.expense.model.Expense;
import com.BCSTech.SmartBill.expense.repository.ExpenseRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class ExpenseService {

    private final ExpenseRepository       expenseRepository;
    private final ExpenseNumberGenerator  numberGenerator;
    private final AccountsService         accountsService;
    private final AuditService            auditService;

    public ExpenseResponse create(String companyId, String userId, SaveRequest request) {
        BigDecimal tax = request.getTaxAmount() != null ? request.getTaxAmount() : BigDecimal.ZERO;
        BigDecimal total = request.getAmount().add(tax);

        Expense expense = Expense.builder()
                .companyId(companyId)
                .expenseNumber(numberGenerator.generate(companyId))
                .category(request.getCategory())
                .payee(request.getPayee())
                .expenseDate(request.getExpenseDate())
                .paymentMethod(request.getPaymentMethod())
                .amount(request.getAmount())
                .taxAmount(tax)
                .totalAmount(total)
                .notes(request.getNotes())
                .createdBy(userId)
                .active(true)
                .build();

        expense = expenseRepository.save(expense);

        // Real ledger impact, not just a log entry — matches every other
        // money-moving action in this app (invoices, purchases, payments).
        accountsService.postExpenseEntry(companyId, userId, expense);

        auditService.record(companyId, userId, Action.CREATE, "EXPENSE", expense.getId(),
                "Recorded " + expense.getCategory() + " expense " + expense.getExpenseNumber());

        log.info("Expense {} created for company {}", expense.getExpenseNumber(), companyId);
        return toResponse(expense);
    }

    public Page<ExpenseResponse> list(String companyId, String category, Pageable pageable) {
        Page<Expense> page = (category == null || category.isBlank())
                ? expenseRepository.findByCompanyIdAndActiveTrueOrderByExpenseDateDesc(companyId, pageable)
                : expenseRepository.findByCompanyIdAndActiveTrueAndCategoryOrderByExpenseDateDesc(companyId, category, pageable);
        return page.map(this::toResponse);
    }

    public ExpenseResponse getById(String companyId, String expenseId) {
        Expense expense = getOwnedOrThrow(companyId, expenseId);
        return toResponse(expense);
    }

    // Soft-delete + a real reversing journal entry, rather than a hard
    // delete — same "never erase a financial record" convention as
    // invoice/purchase cancellation elsewhere in this app.
    public ExpenseResponse voidExpense(String companyId, String userId, String expenseId) {
        Expense expense = getOwnedOrThrow(companyId, expenseId);

        if (!expense.isActive()) {
            throw AppException.badRequest("Expense is already voided.");
        }

        expense.setActive(false);
        expense = expenseRepository.save(expense);

        accountsService.reverseEntriesForReference(companyId, userId, expense.getId(),
                LocalDate.now(), "Expense voided — " + expense.getExpenseNumber());

        auditService.record(companyId, userId, Action.DELETE, "EXPENSE", expense.getId(),
                "Voided expense " + expense.getExpenseNumber());

        log.info("Expense {} voided for company {}", expense.getExpenseNumber(), companyId);
        return toResponse(expense);
    }

    public ExpenseStats stats(String companyId) {
        LocalDate today = LocalDate.now();
        LocalDate monthStart = today.withDayOfMonth(1);
        LocalDate yearStart = today.withDayOfMonth(1).withMonth(1);

        List<Expense> thisMonth =
                expenseRepository.findByCompanyIdAndActiveTrueAndExpenseDateBetween(companyId, monthStart, today);
        List<Expense> thisYear =
                expenseRepository.findByCompanyIdAndActiveTrueAndExpenseDateBetween(companyId, yearStart, today);

        BigDecimal totalThisMonth = sum(thisMonth);
        BigDecimal totalThisYear = sum(thisYear);

        Map<String, BigDecimal> byCategory = thisMonth.stream()
                .collect(Collectors.groupingBy(
                        Expense::getCategory,
                        LinkedHashMap::new,
                        Collectors.reducing(BigDecimal.ZERO, Expense::getTotalAmount, BigDecimal::add)));

        List<CategoryBreakdown> breakdown = byCategory.entrySet().stream()
                .map(e -> CategoryBreakdown.builder()
                        .category(e.getKey())
                        .totalAmount(e.getValue())
                        .percentage(totalThisMonth.compareTo(BigDecimal.ZERO) > 0
                                ? e.getValue().multiply(BigDecimal.valueOf(100))
                                .divide(totalThisMonth, 1, RoundingMode.HALF_UP)
                                : BigDecimal.ZERO)
                        .build())
                .collect(Collectors.toList());

        return ExpenseStats.builder()
                .totalThisMonth(totalThisMonth)
                .totalThisYear(totalThisYear)
                .categoryBreakdown(breakdown)
                .build();
    }

    private BigDecimal sum(List<Expense> expenses) {
        return expenses.stream().map(Expense::getTotalAmount).reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    private Expense getOwnedOrThrow(String companyId, String expenseId) {
        Expense expense = expenseRepository.findById(expenseId)
                .orElseThrow(() -> AppException.notFound("Expense not found"));
        if (!expense.getCompanyId().equals(companyId)) {
            // Same tenant-isolation pattern used throughout — a 404 here,
            // not a 403, so a mismatched companyId doesn't confirm to an
            // attacker that a given expenseId exists at all.
            throw AppException.notFound("Expense not found");
        }
        return expense;
    }

    private ExpenseResponse toResponse(Expense e) {
        return ExpenseResponse.builder()
                .id(e.getId())
                .expenseNumber(e.getExpenseNumber())
                .category(e.getCategory())
                .payee(e.getPayee())
                .expenseDate(e.getExpenseDate())
                .paymentMethod(e.getPaymentMethod())
                .amount(e.getAmount())
                .taxAmount(e.getTaxAmount())
                .totalAmount(e.getTotalAmount())
                .notes(e.getNotes())
                .createdBy(e.getCreatedBy())
                .createdAt(e.getCreatedAt())
                .build();
    }
}