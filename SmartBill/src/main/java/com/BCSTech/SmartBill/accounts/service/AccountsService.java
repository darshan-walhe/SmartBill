package com.BCSTech.SmartBill.accounts.service;

import com.BCSTech.SmartBill.accounts.dto.AccountsDTOs;
import com.BCSTech.SmartBill.accounts.dto.AccountsDTOs.*;
import com.BCSTech.SmartBill.accounts.model.JournalEntry;
import com.BCSTech.SmartBill.accounts.model.JournalEntry.ReferenceType;
import com.BCSTech.SmartBill.accounts.model.JournalLine;
import com.BCSTech.SmartBill.accounts.model.JournalLine.AccountType;
import com.BCSTech.SmartBill.accounts.repository.JournalEntryRepository;
import com.BCSTech.SmartBill.common.exception.AppException;
import com.BCSTech.SmartBill.expense.model.Expense;
import com.BCSTech.SmartBill.invoice.model.Invoice;
import com.BCSTech.SmartBill.invoice.model.Payment;
import com.BCSTech.SmartBill.invoice.repository.InvoiceRepository;
import com.BCSTech.SmartBill.purchase.model.Purchase;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class AccountsService {

    private final JournalEntryRepository journalEntryRepository;
    private final InvoiceRepository      invoiceRepository;

    // ══════════════════════════════════════════════════════════════
    //  JOURNAL ENTRY — AUTO-POSTED FROM INVOICE / PURCHASE
    // ══════════════════════════════════════════════════════════════

    /**
     * Called by InvoiceService when a TAX_INVOICE is confirmed.
     * Posts: Dr Accounts Receivable / Cr Sales Revenue + GST Payable
     */
    public void postInvoiceEntry(String companyId, String userId, Invoice invoice) {
        List<JournalLine> lines = new ArrayList<>();
        BigDecimal rate = invoice.getExchangeRate();

        BigDecimal totalInr    = invoice.getTotalAmountInr();
        BigDecimal taxableInr  = toInr(invoice.getTaxableAmount(), rate);
        BigDecimal cgstInr     = toInr(invoice.getTotalCgst(), rate);
        BigDecimal sgstInr     = toInr(invoice.getTotalSgst(), rate);
        BigDecimal igstInr     = toInr(invoice.getTotalIgst(), rate);
        BigDecimal shippingInr = toInr(invoice.getShippingCharges(), rate);

        // Dr — Accounts Receivable (full invoice amount in INR)
        lines.add(JournalLine.builder()
                .id(UUID.randomUUID().toString())
                .accountType(AccountType.ACCOUNTS_RECEIVABLE)
                .accountName("Accounts Receivable — " + invoice.getCustomerName())
                .debitAmount(totalInr)
                .creditAmount(BigDecimal.ZERO)
                .narration("Invoice " + invoice.getInvoiceNumber())
                .build());

        // Cr — Sales Revenue (taxable amount in INR)
        lines.add(JournalLine.builder()
                .id(UUID.randomUUID().toString())
                .accountType(AccountType.SALES_REVENUE)
                .accountName("Sales Revenue")
                .debitAmount(BigDecimal.ZERO)
                .creditAmount(taxableInr)
                .narration("Invoice " + invoice.getInvoiceNumber())
                .build());

        // Cr — CGST Payable
        if (cgstInr.compareTo(BigDecimal.ZERO) > 0) {
            lines.add(JournalLine.builder()
                    .id(UUID.randomUUID().toString())
                    .accountType(AccountType.CGST_PAYABLE)
                    .accountName("Output CGST Payable")
                    .debitAmount(BigDecimal.ZERO)
                    .creditAmount(cgstInr)
                    .narration("CGST on " + invoice.getInvoiceNumber())
                    .build());
        }

        // Cr — SGST Payable
        if (sgstInr.compareTo(BigDecimal.ZERO) > 0) {
            lines.add(JournalLine.builder()
                    .id(UUID.randomUUID().toString())
                    .accountType(AccountType.SGST_PAYABLE)
                    .accountName("Output SGST Payable")
                    .debitAmount(BigDecimal.ZERO)
                    .creditAmount(sgstInr)
                    .narration("SGST on " + invoice.getInvoiceNumber())
                    .build());
        }

        // Cr — IGST Payable
        if (igstInr.compareTo(BigDecimal.ZERO) > 0) {
            lines.add(JournalLine.builder()
                    .id(UUID.randomUUID().toString())
                    .accountType(AccountType.IGST_PAYABLE)
                    .accountName("Output IGST Payable")
                    .debitAmount(BigDecimal.ZERO)
                    .creditAmount(igstInr)
                    .narration("IGST on " + invoice.getInvoiceNumber())
                    .build());
        }

        // Cr — Shipping (if any)
        if (shippingInr.compareTo(BigDecimal.ZERO) > 0) {
            lines.add(JournalLine.builder()
                    .id(UUID.randomUUID().toString())
                    .accountType(AccountType.INCOME)
                    .accountName("Shipping Income")
                    .debitAmount(BigDecimal.ZERO)
                    .creditAmount(shippingInr)
                    .narration("Shipping on " + invoice.getInvoiceNumber())
                    .build());
        }

        // Balance round-off and any FX conversion residual so Dr == Cr
        BigDecimal totalCredits = taxableInr.add(cgstInr).add(sgstInr).add(igstInr).add(shippingInr);
        BigDecimal roundOffDiff = totalInr.subtract(totalCredits);
        if (roundOffDiff.compareTo(BigDecimal.ZERO) > 0) {
            lines.add(JournalLine.builder()
                    .id(UUID.randomUUID().toString())
                    .accountType(AccountType.INCOME)
                    .accountName("Round Off")
                    .debitAmount(BigDecimal.ZERO)
                    .creditAmount(roundOffDiff)
                    .narration("Round off on " + invoice.getInvoiceNumber())
                    .build());
        } else if (roundOffDiff.compareTo(BigDecimal.ZERO) < 0) {
            lines.add(JournalLine.builder()
                    .id(UUID.randomUUID().toString())
                    .accountType(AccountType.EXPENSE)
                    .accountName("Round Off")
                    .debitAmount(roundOffDiff.abs())
                    .creditAmount(BigDecimal.ZERO)
                    .narration("Round off on " + invoice.getInvoiceNumber())
                    .build());
        }

        saveEntry(companyId, userId, invoice.getInvoiceDate(),
                ReferenceType.INVOICE, invoice.getId(),
                invoice.getInvoiceNumber(),
                "Sales Invoice — " + invoice.getCustomerName(),
                totalInr, lines);
    }

    /**
     * Called when payment is received on an invoice.
     * Posts: Dr Cash/Bank / Cr Accounts Receivable
     */
    public void postPaymentReceivedEntry(String companyId, String userId,
                                         Invoice invoice, Payment payment) {
        String cashAccount = getCashAccountName(payment.getPaymentMethod());

        List<JournalLine> lines = List.of(
                JournalLine.builder()
                        .id(UUID.randomUUID().toString())
                        .accountType(toCashAccountType(payment.getPaymentMethod()))
                        .accountName(cashAccount)
                        .debitAmount(payment.getAmountInr())
                        .creditAmount(BigDecimal.ZERO)
                        .narration("Payment from " + invoice.getCustomerName())
                        .build(),
                JournalLine.builder()
                        .id(UUID.randomUUID().toString())
                        .accountType(AccountType.ACCOUNTS_RECEIVABLE)
                        .accountName("Accounts Receivable — " + invoice.getCustomerName())
                        .debitAmount(BigDecimal.ZERO)
                        .creditAmount(payment.getAmountInr())
                        .narration("Against " + invoice.getInvoiceNumber())
                        .build()
        );

        saveEntry(companyId, userId, payment.getPaymentDate(),
                ReferenceType.PAYMENT_RECEIVED, invoice.getId(),
                invoice.getInvoiceNumber(),
                "Payment received — " + invoice.getCustomerName(),
                payment.getAmountInr(), lines);
    }

    /**
     * Called by PurchaseService when a purchase is confirmed.
     * Posts: Dr Purchase + Input GST / Cr Accounts Payable
     */
    public void postPurchaseEntry(String companyId, String userId, Purchase purchase) {
        List<JournalLine> lines = new ArrayList<>();
        BigDecimal rate = purchase.getExchangeRate();

        BigDecimal totalInr    = purchase.getTotalAmountInr();
        BigDecimal cgstInr     = toInr(purchase.getTotalCgst(), rate);
        BigDecimal sgstInr     = toInr(purchase.getTotalSgst(), rate);
        BigDecimal igstInr     = toInr(purchase.getTotalIgst(), rate);
        // Absorb any FX rounding residual in Purchase so Dr == Cr
        BigDecimal purchaseInr = totalInr.subtract(cgstInr).subtract(sgstInr).subtract(igstInr);

        // Dr — Purchase (taxable amount in INR)
        lines.add(JournalLine.builder()
                .id(UUID.randomUUID().toString())
                .accountType(AccountType.PURCHASE)
                .accountName("Purchase — " + purchase.getSupplierName())
                .debitAmount(purchaseInr)
                .creditAmount(BigDecimal.ZERO)
                .narration("Purchase " + purchase.getPurchaseNumber())
                .build());

        // Dr — Input CGST
        if (cgstInr.compareTo(BigDecimal.ZERO) > 0) {
            lines.add(JournalLine.builder()
                    .id(UUID.randomUUID().toString())
                    .accountType(AccountType.INPUT_CGST)
                    .accountName("Input CGST Receivable")
                    .debitAmount(cgstInr)
                    .creditAmount(BigDecimal.ZERO)
                    .build());
        }

        // Dr — Input SGST
        if (sgstInr.compareTo(BigDecimal.ZERO) > 0) {
            lines.add(JournalLine.builder()
                    .id(UUID.randomUUID().toString())
                    .accountType(AccountType.INPUT_SGST)
                    .accountName("Input SGST Receivable")
                    .debitAmount(sgstInr)
                    .creditAmount(BigDecimal.ZERO)
                    .build());
        }

        // Dr — Input IGST
        if (igstInr.compareTo(BigDecimal.ZERO) > 0) {
            lines.add(JournalLine.builder()
                    .id(UUID.randomUUID().toString())
                    .accountType(AccountType.INPUT_IGST)
                    .accountName("Input IGST Receivable")
                    .debitAmount(igstInr)
                    .creditAmount(BigDecimal.ZERO)
                    .build());
        }

        // Cr — Accounts Payable (full amount in INR)
        lines.add(JournalLine.builder()
                .id(UUID.randomUUID().toString())
                .accountType(AccountType.ACCOUNTS_PAYABLE)
                .accountName("Accounts Payable — " + purchase.getSupplierName())
                .debitAmount(BigDecimal.ZERO)
                .creditAmount(totalInr)
                .narration("Purchase " + purchase.getPurchaseNumber())
                .build());

        saveEntry(companyId, userId, purchase.getPurchaseDate(),
                ReferenceType.PURCHASE, purchase.getId(),
                purchase.getPurchaseNumber(),
                "Purchase — " + purchase.getSupplierName(),
                totalInr, lines);
    }

    /**
     * Called when a payment is made to a supplier against a purchase.
     * Posts: Dr Accounts Payable / Cr Cash/Bank
     */
    public void postPaymentMadeEntry(String companyId, String userId, Purchase purchase,
                                     BigDecimal amountInr, String paymentMethod,
                                     LocalDate paymentDate) {
        Payment.PaymentMethod method = parsePaymentMethod(paymentMethod);
        String cashAccount = getCashAccountName(method);

        List<JournalLine> lines = List.of(
                JournalLine.builder()
                        .id(UUID.randomUUID().toString())
                        .accountType(AccountType.ACCOUNTS_PAYABLE)
                        .accountName("Accounts Payable — " + purchase.getSupplierName())
                        .debitAmount(amountInr)
                        .creditAmount(BigDecimal.ZERO)
                        .narration("Against " + purchase.getPurchaseNumber())
                        .build(),
                JournalLine.builder()
                        .id(UUID.randomUUID().toString())
                        .accountType(toCashAccountType(method))
                        .accountName(cashAccount)
                        .debitAmount(BigDecimal.ZERO)
                        .creditAmount(amountInr)
                        .narration("Payment to " + purchase.getSupplierName())
                        .build()
        );

        saveEntry(companyId, userId, paymentDate != null ? paymentDate : LocalDate.now(),
                ReferenceType.PAYMENT_MADE, purchase.getId(),
                purchase.getPurchaseNumber(),
                "Payment made — " + purchase.getSupplierName(),
                amountInr, lines);
    }

    /**
     * Called when a purchase return is created.
     * Posts the mirror image of postPurchaseEntry:
     * Dr Accounts Payable / Cr Purchase + Input GST
     */
    public void postPurchaseReturnEntry(String companyId, String userId, Purchase returnPurchase) {
        List<JournalLine> lines = new ArrayList<>();
        BigDecimal rate = returnPurchase.getExchangeRate();

        BigDecimal totalInr    = returnPurchase.getTotalAmountInr();
        BigDecimal cgstInr     = toInr(returnPurchase.getTotalCgst(), rate);
        BigDecimal sgstInr     = toInr(returnPurchase.getTotalSgst(), rate);
        BigDecimal igstInr     = toInr(returnPurchase.getTotalIgst(), rate);
        BigDecimal purchaseInr = totalInr.subtract(cgstInr).subtract(sgstInr).subtract(igstInr);

        // Dr — Accounts Payable (reduce liability owed to supplier)
        lines.add(JournalLine.builder()
                .id(UUID.randomUUID().toString())
                .accountType(AccountType.ACCOUNTS_PAYABLE)
                .accountName("Accounts Payable — " + returnPurchase.getSupplierName())
                .debitAmount(totalInr)
                .creditAmount(BigDecimal.ZERO)
                .narration("Purchase return " + returnPurchase.getPurchaseNumber())
                .build());

        // Cr — Purchase (reduce expense)
        lines.add(JournalLine.builder()
                .id(UUID.randomUUID().toString())
                .accountType(AccountType.PURCHASE)
                .accountName("Purchase — " + returnPurchase.getSupplierName())
                .debitAmount(BigDecimal.ZERO)
                .creditAmount(purchaseInr)
                .narration("Purchase return " + returnPurchase.getPurchaseNumber())
                .build());

        // Cr — Input GST (reduce recoverable input tax)
        if (cgstInr.compareTo(BigDecimal.ZERO) > 0) {
            lines.add(JournalLine.builder()
                    .id(UUID.randomUUID().toString())
                    .accountType(AccountType.INPUT_CGST)
                    .accountName("Input CGST Receivable")
                    .debitAmount(BigDecimal.ZERO)
                    .creditAmount(cgstInr)
                    .build());
        }
        if (sgstInr.compareTo(BigDecimal.ZERO) > 0) {
            lines.add(JournalLine.builder()
                    .id(UUID.randomUUID().toString())
                    .accountType(AccountType.INPUT_SGST)
                    .accountName("Input SGST Receivable")
                    .debitAmount(BigDecimal.ZERO)
                    .creditAmount(sgstInr)
                    .build());
        }
        if (igstInr.compareTo(BigDecimal.ZERO) > 0) {
            lines.add(JournalLine.builder()
                    .id(UUID.randomUUID().toString())
                    .accountType(AccountType.INPUT_IGST)
                    .accountName("Input IGST Receivable")
                    .debitAmount(BigDecimal.ZERO)
                    .creditAmount(igstInr)
                    .build());
        }

        saveEntry(companyId, userId, returnPurchase.getPurchaseDate(),
                ReferenceType.PURCHASE, returnPurchase.getId(),
                returnPurchase.getPurchaseNumber(),
                "Purchase return — " + returnPurchase.getSupplierName(),
                totalInr, lines);
    }

    /**
     * Called by ExpenseService when a direct expense (rent, utilities,
     * office supplies, etc.) is recorded — paid immediately, unlike a
     * Purchase which typically owes a balance over time.
     * Posts: Dr EXPENSE / Cr CASH-or-BANK, for the full totalAmount.
     *
     * Deliberately kept to 2 lines rather than splitting the tax portion
     * into INPUT_CGST/INPUT_SGST/INPUT_IGST the way postPurchaseEntry does:
     * Expense only carries a single combined taxAmount field, not a
     * CGST/SGST/IGST breakdown, so there's no real basis for guessing that
     * split (unlike the invoice/purchase 50/50 estimate used for display
     * purposes elsewhere — that's frontend-only and never touches the
     * actual ledger). Simplest honest option: treat the whole totalAmount
     * as the expense.
     */
    public void postExpenseEntry(String companyId, String userId, Expense expense) {
        Payment.PaymentMethod method = parsePaymentMethod(expense.getPaymentMethod());
        String cashAccount = getCashAccountName(method);

        List<JournalLine> lines = List.of(
                JournalLine.builder()
                        .id(UUID.randomUUID().toString())
                        .accountType(AccountType.EXPENSE)
                        .accountName(expense.getCategory() + (expense.getPayee() != null ? " — " + expense.getPayee() : ""))
                        .debitAmount(expense.getTotalAmount())
                        .creditAmount(BigDecimal.ZERO)
                        .narration(expense.getExpenseNumber())
                        .build(),
                JournalLine.builder()
                        .id(UUID.randomUUID().toString())
                        .accountType(toCashAccountType(method))
                        .accountName(cashAccount)
                        .debitAmount(BigDecimal.ZERO)
                        .creditAmount(expense.getTotalAmount())
                        .narration("Payment for " + expense.getExpenseNumber())
                        .build()
        );

        saveEntry(companyId, userId, expense.getExpenseDate(),
                ReferenceType.EXPENSE, expense.getId(),
                expense.getExpenseNumber(),
                expense.getCategory() + " expense" + (expense.getPayee() != null ? " — " + expense.getPayee() : ""),
                expense.getTotalAmount(), lines);
    }

    /**
     * Generic reversal — used when an invoice/purchase is cancelled after
     * being confirmed. Finds every journal entry posted against a reference
     * (the original transaction entry, plus any payment entries against it)
     * and posts a mirror entry with debit/credit swapped, so the net effect
     * on every account touched nets to zero.
     */
    public void reverseEntriesForReference(String companyId, String userId,
                                           String referenceId, LocalDate reversalDate,
                                           String description) {
        List<JournalEntry> originals =
                journalEntryRepository.findByCompanyIdAndReferenceId(companyId, referenceId);

        for (JournalEntry original : originals) {
            List<JournalLine> reversedLines = original.getLines().stream()
                    .map(l -> JournalLine.builder()
                            .id(UUID.randomUUID().toString())
                            .accountType(l.getAccountType())
                            .accountName(l.getAccountName())
                            .debitAmount(l.getCreditAmount())
                            .creditAmount(l.getDebitAmount())
                            .narration("Reversal — " + (l.getNarration() != null ? l.getNarration() : ""))
                            .build())
                    .collect(Collectors.toList());

            saveEntry(companyId, userId, reversalDate,
                    original.getReferenceType(), referenceId, original.getReferenceNumber(),
                    description, original.getTotalAmount(), reversedLines);
        }
    }

    // ══════════════════════════════════════════════════════════════
    //  MANUAL JOURNAL ENTRY
    // ══════════════════════════════════════════════════════════════
    public JournalEntryResponse postManual(String companyId, String userId,
                                           JournalRequest request) {
        if (request.getLines() == null || request.getLines().size() < 2) {
            throw AppException.badRequest("At least two journal lines are required.");
        }

        for (LineRequest line : request.getLines()) {
            BigDecimal dr = line.getDebitAmount() != null ? line.getDebitAmount() : BigDecimal.ZERO;
            BigDecimal cr = line.getCreditAmount() != null ? line.getCreditAmount() : BigDecimal.ZERO;
            if (dr.compareTo(BigDecimal.ZERO) < 0 || cr.compareTo(BigDecimal.ZERO) < 0) {
                throw AppException.badRequest("Debit and credit amounts cannot be negative.");
            }
            if (dr.compareTo(BigDecimal.ZERO) > 0 && cr.compareTo(BigDecimal.ZERO) > 0) {
                throw AppException.badRequest("A journal line cannot have both debit and credit amounts.");
            }
            if (dr.compareTo(BigDecimal.ZERO) == 0 && cr.compareTo(BigDecimal.ZERO) == 0) {
                throw AppException.badRequest("Each journal line must have a positive debit or credit amount.");
            }
        }

        // Validate double-entry rule: sum(Dr) == sum(Cr)
        BigDecimal totalDr = request.getLines().stream()
                .map(l -> l.getDebitAmount() != null ? l.getDebitAmount() : BigDecimal.ZERO)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal totalCr = request.getLines().stream()
                .map(l -> l.getCreditAmount() != null ? l.getCreditAmount() : BigDecimal.ZERO)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        if (totalDr.compareTo(BigDecimal.ZERO) <= 0 || totalDr.compareTo(totalCr) != 0) {
            throw AppException.badRequest(
                    "Journal entry is not balanced. Total Debit: ₹" + totalDr +
                            " ≠ Total Credit: ₹" + totalCr);
        }

        List<JournalLine> lines = request.getLines().stream()
                .map(l -> JournalLine.builder()
                        .id(UUID.randomUUID().toString())
                        .accountType(l.getAccountType())
                        .accountName(l.getAccountName())
                        .debitAmount(l.getDebitAmount() != null
                                ? l.getDebitAmount() : BigDecimal.ZERO)
                        .creditAmount(l.getCreditAmount() != null
                                ? l.getCreditAmount() : BigDecimal.ZERO)
                        .narration(l.getNarration())
                        .build())
                .collect(Collectors.toList());

        JournalEntry entry = saveEntry(companyId, userId,
                request.getEntryDate(), ReferenceType.MANUAL,
                null, null, request.getDescription(), totalDr, lines);

        return toResponse(entry);
    }

    // ══════════════════════════════════════════════════════════════
    //  CASH BOOK
    // ══════════════════════════════════════════════════════════════
    public CashBookResponse getCashBook(String companyId,
                                        LocalDate from, LocalDate to) {
        BigDecimal openingBalance = BigDecimal.ZERO;
        for (JournalEntry prior : journalEntryRepository.findByCompanyIdAndEntryDateBefore(companyId, from)) {
            for (JournalLine line : prior.getLines()) {
                if (line.getAccountType() == AccountType.CASH
                        || line.getAccountType() == AccountType.BANK) {
                    openingBalance = openingBalance
                            .add(line.getDebitAmount())
                            .subtract(line.getCreditAmount());
                }
            }
        }

        List<JournalEntry> entries = journalEntryRepository
                .findByCompanyIdAndEntryDateBetweenOrderByEntryDateAsc(
                        companyId, from, to);

        List<BookEntry> bookEntries = new ArrayList<>();
        BigDecimal runningBalance = openingBalance;
        BigDecimal totalDebit    = BigDecimal.ZERO;
        BigDecimal totalCredit   = BigDecimal.ZERO;

        for (JournalEntry entry : entries) {
            // Cash movements = lines with CASH or BANK account type
            for (JournalLine line : entry.getLines()) {
                if (line.getAccountType() == AccountType.CASH
                        || line.getAccountType() == AccountType.BANK) {

                    BigDecimal debit  = line.getDebitAmount();
                    BigDecimal credit = line.getCreditAmount();

                    runningBalance = runningBalance.add(debit).subtract(credit);
                    totalDebit     = totalDebit.add(debit);
                    totalCredit    = totalCredit.add(credit);

                    bookEntries.add(BookEntry.builder()
                            .date(entry.getEntryDate())
                            .particulars(entry.getDescription())
                            .voucherType(entry.getReferenceType().name())
                            .voucherNumber(entry.getReferenceNumber() != null
                                    ? entry.getReferenceNumber() : entry.getId())
                            .debit(debit.compareTo(BigDecimal.ZERO) > 0 ? debit : null)
                            .credit(credit.compareTo(BigDecimal.ZERO) > 0 ? credit : null)
                            .balance(runningBalance)
                            .build());
                }
            }
        }

        return CashBookResponse.builder()
                .from(from)
                .to(to)
                .openingBalance(openingBalance)
                .totalDebit(totalDebit)
                .totalCredit(totalCredit)
                .closingBalance(runningBalance)
                .entries(bookEntries)
                .build();
    }

    // ══════════════════════════════════════════════════════════════
    //  PROFIT & LOSS REPORT
    // ══════════════════════════════════════════════════════════════
    public ProfitLossReport getProfitLoss(String companyId,
                                          LocalDate from, LocalDate to) {
        List<JournalEntry> entries = journalEntryRepository
                .findByCompanyIdAndEntryDateBetweenOrderByEntryDateAsc(
                        companyId, from, to);

        BigDecimal totalSales       = BigDecimal.ZERO;
        BigDecimal totalOtherIncome = BigDecimal.ZERO;
        BigDecimal totalPurchases   = BigDecimal.ZERO;
        BigDecimal totalExpenses    = BigDecimal.ZERO;

        for (JournalEntry entry : entries) {
            for (JournalLine line : entry.getLines()) {
                switch (line.getAccountType()) {
                    case SALES_REVENUE ->
                            totalSales = totalSales.add(line.getCreditAmount()).subtract(line.getDebitAmount());
                    case INCOME ->
                            totalOtherIncome = totalOtherIncome.add(line.getCreditAmount()).subtract(line.getDebitAmount());
                    case PURCHASE ->
                            totalPurchases = totalPurchases.add(line.getDebitAmount()).subtract(line.getCreditAmount());
                    case EXPENSE ->
                            totalExpenses = totalExpenses.add(line.getDebitAmount()).subtract(line.getCreditAmount());
                    default -> {}
                }
            }
        }

        BigDecimal grossIncome   = totalSales.add(totalOtherIncome);
        BigDecimal grossExpenses = totalPurchases.add(totalExpenses);
        BigDecimal netProfit     = grossIncome.subtract(grossExpenses)
                .setScale(2, RoundingMode.HALF_UP);

        return ProfitLossReport.builder()
                .from(from).to(to)
                .totalSales(totalSales)
                .totalOtherIncome(totalOtherIncome)
                .grossIncome(grossIncome)
                .totalPurchases(totalPurchases)
                .totalExpenses(totalExpenses)
                .grossExpenses(grossExpenses)
                .netProfit(netProfit.abs())
                .isProfit(netProfit.compareTo(BigDecimal.ZERO) >= 0)
                .build();
    }

    // ══════════════════════════════════════════════════════════════
    //  TRIAL BALANCE
    // ══════════════════════════════════════════════════════════════
    public TrialBalanceReport getTrialBalance(String companyId, LocalDate asOf) {
        List<JournalEntry> entries = journalEntryRepository
                .findByCompanyIdAndEntryDateBetweenOrderByEntryDateAsc(
                        companyId, LocalDate.of(2000, 1, 1), asOf);

        // Aggregate by account type
        Map<AccountType, BigDecimal[]> totals = new LinkedHashMap<>();

        for (JournalEntry entry : entries) {
            for (JournalLine line : entry.getLines()) {
                totals.computeIfAbsent(line.getAccountType(),
                        k -> new BigDecimal[]{BigDecimal.ZERO, BigDecimal.ZERO});
                totals.get(line.getAccountType())[0] =
                        totals.get(line.getAccountType())[0].add(line.getDebitAmount());
                totals.get(line.getAccountType())[1] =
                        totals.get(line.getAccountType())[1].add(line.getCreditAmount());
            }
        }

        BigDecimal grandDr = BigDecimal.ZERO;
        BigDecimal grandCr = BigDecimal.ZERO;
        List<TrialBalanceLine> lines = new ArrayList<>();

        for (Map.Entry<AccountType, BigDecimal[]> e : totals.entrySet()) {
            BigDecimal dr  = e.getValue()[0];
            BigDecimal cr  = e.getValue()[1];
            BigDecimal net = dr.subtract(cr);

            grandDr = grandDr.add(dr);
            grandCr = grandCr.add(cr);

            lines.add(TrialBalanceLine.builder()
                    .accountType(e.getKey())
                    .accountName(e.getKey().name().replace('_', ' '))
                    .debitTotal(dr)
                    .creditTotal(cr)
                    .netBalance(net)
                    .build());
        }

        return TrialBalanceReport.builder()
                .asOfDate(asOf)
                .lines(lines)
                .totalDebit(grandDr)
                .totalCredit(grandCr)
                .isBalanced(grandDr.compareTo(grandCr) == 0)
                .build();
    }

    // ══════════════════════════════════════════════════════════════
    //  JOURNAL ENTRY LIST
    // ══════════════════════════════════════════════════════════════
    public Page<JournalEntryResponse> list(String companyId, int page, int size) {
        Pageable pageable = PageRequest.of(page, size, Sort.by("entryDate").descending());
        return journalEntryRepository
                .findByCompanyIdOrderByEntryDateDesc(companyId, pageable)
                .map(this::toResponse);
    }

    public JournalEntryResponse getById(String entryId, String companyId) {
        return toResponse(journalEntryRepository.findByIdAndCompanyId(entryId, companyId)
                .orElseThrow(() -> AppException.notFound("Journal entry not found")));
    }

    // ══════════════════════════════════════════════════════════════
    //  PRIVATE HELPERS
    // ══════════════════════════════════════════════════════════════
    private JournalEntry saveEntry(String companyId, String userId,
                                   LocalDate date, ReferenceType refType,
                                   String refId, String refNumber,
                                   String description, BigDecimal amount,
                                   List<JournalLine> lines) {
        JournalEntry entry = JournalEntry.builder()
                .companyId(companyId)
                .entryDate(date)
                .referenceType(refType)
                .referenceId(refId)
                .referenceNumber(refNumber)
                .description(description)
                .totalAmount(amount)
                .lines(lines)
                .createdBy(userId)
                .build();

        entry = journalEntryRepository.save(entry);
        log.info("Journal entry posted: {} ref: {}", entry.getId(), refNumber);
        return entry;
    }

    private String getCashAccountName(Payment.PaymentMethod method) {
        return switch (method) {
            case CASH         -> "Cash Account";
            case UPI          -> "UPI — Bank Account";
            case CARD         -> "Card — Bank Account";
            case BANK_TRANSFER-> "Bank Account";
            case INTERNATIONAL-> "International — Bank Account";
            case CHEQUE       -> "Cheque — Bank Account";
        };
    }

    private AccountType toCashAccountType(Payment.PaymentMethod method) {
        return switch (method) {
            case CASH -> AccountType.CASH;
            default   -> AccountType.BANK;
        };
    }

    // Supplier payment method arrives as a free-text string from the DTO —
    // fall back to BANK_TRANSFER for anything blank/unrecognized rather than fail the payment.
    private Payment.PaymentMethod parsePaymentMethod(String raw) {
        if (raw == null || raw.isBlank()) return Payment.PaymentMethod.BANK_TRANSFER;
        try {
            return Payment.PaymentMethod.valueOf(raw.trim().toUpperCase());
        } catch (IllegalArgumentException e) {
            log.warn("Unrecognized supplier payment method '{}', defaulting to BANK_TRANSFER", raw);
            return Payment.PaymentMethod.BANK_TRANSFER;
        }
    }

    private BigDecimal toInr(BigDecimal amount, BigDecimal exchangeRate) {
        if (amount == null) return BigDecimal.ZERO;
        BigDecimal rate = (exchangeRate != null && exchangeRate.compareTo(BigDecimal.ZERO) > 0)
                ? exchangeRate : BigDecimal.ONE;
        return amount.multiply(rate).setScale(2, RoundingMode.HALF_UP);
    }

    private JournalEntryResponse toResponse(JournalEntry e) {
        return JournalEntryResponse.builder()
                .id(e.getId())
                .entryDate(e.getEntryDate())
                .referenceType(e.getReferenceType())
                .referenceId(e.getReferenceId())
                .referenceNumber(e.getReferenceNumber())
                .description(e.getDescription())
                .totalAmount(e.getTotalAmount())
                .lines(e.getLines())
                .createdAt(e.getCreatedAt())
                .build();
    }
}