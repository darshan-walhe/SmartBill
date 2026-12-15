package com.BCSTech.SmartBill.expense.service;

import com.BCSTech.SmartBill.common.exception.AppException;
import com.BCSTech.SmartBill.company.model.Company;
import lombok.RequiredArgsConstructor;
import org.springframework.data.mongodb.core.FindAndModifyOptions;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.stereotype.Service;

import java.time.LocalDate;

@Service
@RequiredArgsConstructor
public class ExpenseNumberGenerator {

    private final MongoTemplate mongoTemplate;

    /**
     * Format: EXP-{YYYY}-{sequence padded to 4 digits}
     * Example: EXP-2024-0001
     *
     * Same atomic, per-company findAndModify $inc used by
     * InvoiceNumberGenerator and PurchaseNumberGenerator — safe under
     * concurrent requests, no read-then-write race.
     */
    public String generate(String companyId) {
        Query query = new Query(Criteria.where("id").is(companyId));
        Update update = new Update().inc("expenseSequence", 1);
        FindAndModifyOptions options = FindAndModifyOptions.options()
                .returnNew(false)   // we want the pre-increment value
                .upsert(false);

        Company before = mongoTemplate.findAndModify(query, update, options, Company.class);
        if (before == null) {
            throw AppException.notFound("Company not found");
        }

        int year = LocalDate.now().getYear();
        return String.format("EXP-%d-%04d", year, before.getExpenseSequence());
    }
}