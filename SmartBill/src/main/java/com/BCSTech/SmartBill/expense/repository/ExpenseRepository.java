package com.BCSTech.SmartBill.expense.repository;

import com.BCSTech.SmartBill.expense.model.Expense;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.data.mongodb.repository.Query;

import java.time.LocalDate;
import java.util.List;

public interface ExpenseRepository extends MongoRepository<Expense, String> {

    Page<Expense> findByCompanyIdAndActiveTrueOrderByExpenseDateDesc(String companyId, Pageable pageable);

    Page<Expense> findByCompanyIdAndActiveTrueAndCategoryOrderByExpenseDateDesc(
            String companyId, String category, Pageable pageable);

    // Used by ExpenseService.stats() — inclusive of both boundary dates.
    @Query("{ 'companyId': ?0, 'active': true, 'expenseDate': { $gte: ?1, $lte: ?2 } }")
    List<Expense> findByCompanyIdAndActiveTrueAndExpenseDateBetween(
            String companyId, LocalDate from, LocalDate to);
}