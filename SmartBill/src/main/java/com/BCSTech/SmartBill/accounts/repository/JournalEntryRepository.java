package com.BCSTech.SmartBill.accounts.repository;

import com.BCSTech.SmartBill.accounts.model.JournalEntry;
import com.BCSTech.SmartBill.accounts.model.JournalEntry.ReferenceType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.data.mongodb.repository.Query;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface JournalEntryRepository extends MongoRepository<JournalEntry, String> {

    Optional<JournalEntry> findByIdAndCompanyId(String id, String companyId);

    // All entries before a date — for Cash Book opening balance
    @Query("{ 'companyId': ?0, 'entryDate': { $lt: ?1 } }")
    List<JournalEntry> findByCompanyIdAndEntryDateBefore(String companyId, LocalDate before);

    // All entries in date range — inclusive of both boundary dates
    @Query(value = "{ 'companyId': ?0, 'entryDate': { $gte: ?1, $lte: ?2 } }", sort = "{ 'entryDate': 1 }")
    List<JournalEntry> findByCompanyIdAndEntryDateBetweenOrderByEntryDateAsc(
            String companyId, LocalDate from, LocalDate to);

    // All entries for a specific invoice / purchase
    List<JournalEntry> findByCompanyIdAndReferenceId(String companyId, String referenceId);

    // All entries of a specific reference type (inclusive of both boundary dates)
    @Query("{ 'companyId': ?0, 'referenceType': ?1, 'entryDate': { $gte: ?2, $lte: ?3 } }")
    List<JournalEntry> findByCompanyIdAndReferenceTypeAndEntryDateBetween(
            String companyId, ReferenceType type, LocalDate from, LocalDate to);

    // Paginated for journal entry list view
    Page<JournalEntry> findByCompanyIdOrderByEntryDateDesc(
            String companyId, Pageable pageable);
}