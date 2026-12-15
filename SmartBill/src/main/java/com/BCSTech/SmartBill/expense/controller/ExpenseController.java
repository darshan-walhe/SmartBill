package com.BCSTech.SmartBill.expense.controller;

import com.BCSTech.SmartBill.common.dto.ApiResponse;
import com.BCSTech.SmartBill.common.security.CurrentUser;
import com.BCSTech.SmartBill.expense.dto.ExpenseDTOs.*;
import com.BCSTech.SmartBill.expense.service.ExpenseService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

/**
 * Direct business expenses (rent, utilities, office supplies, etc.) — paid
 * immediately, unlike a Purchase which can carry a balance over time.
 * Every endpoint here is gated to ADMIN/MANAGER/ACCOUNTANT, matching the
 * access level of the Accounts module: expenses post real journal entries,
 * so they're financial-record-sensitive the same way Journal/Cash Book are,
 * not general-purpose data every role should see.
 */
@RestController
@RequestMapping("/api/expenses")
@RequiredArgsConstructor
public class ExpenseController {

    private final ExpenseService expenseService;

    // POST /api/expenses
    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER','ACCOUNTANT')")
    public ResponseEntity<ApiResponse<ExpenseResponse>> create(
            @Valid @RequestBody SaveRequest request,
            @CurrentUser CurrentUser.AuthUser authUser) {

        ExpenseResponse response = expenseService.create(
                authUser.getCompanyId(), authUser.getUserId(), request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Expense recorded successfully", response));
    }

    // GET /api/expenses?category=&page=0&size=10
    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER','ACCOUNTANT')")
    public ResponseEntity<ApiResponse<Page<ExpenseResponse>>> list(
            @RequestParam(required = false) String category,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @CurrentUser CurrentUser.AuthUser authUser) {

        Page<ExpenseResponse> expenses = expenseService.list(
                authUser.getCompanyId(), category, PageRequest.of(page, size));
        return ResponseEntity.ok(ApiResponse.success("Expenses fetched successfully", expenses));
    }

    // GET /api/expenses/{id}
    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER','ACCOUNTANT')")
    public ResponseEntity<ApiResponse<ExpenseResponse>> getById(
            @PathVariable String id,
            @CurrentUser CurrentUser.AuthUser authUser) {

        ExpenseResponse response = expenseService.getById(authUser.getCompanyId(), id);
        return ResponseEntity.ok(ApiResponse.success("Expense fetched successfully", response));
    }

    // PATCH /api/expenses/{id}/void — soft-delete + reversing journal entry
    @PatchMapping("/{id}/void")
    @PreAuthorize("hasAnyRole('ADMIN','ACCOUNTANT')")
    public ResponseEntity<ApiResponse<ExpenseResponse>> voidExpense(
            @PathVariable String id,
            @CurrentUser CurrentUser.AuthUser authUser) {

        ExpenseResponse response = expenseService.voidExpense(
                authUser.getCompanyId(), authUser.getUserId(), id);
        return ResponseEntity.ok(ApiResponse.success("Expense voided successfully", response));
    }

    // GET /api/expenses/stats
    @GetMapping("/stats")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER','ACCOUNTANT')")
    public ResponseEntity<ApiResponse<ExpenseStats>> stats(
            @CurrentUser CurrentUser.AuthUser authUser) {

        ExpenseStats stats = expenseService.stats(authUser.getCompanyId());
        return ResponseEntity.ok(ApiResponse.success("Expense stats fetched successfully", stats));
    }
}