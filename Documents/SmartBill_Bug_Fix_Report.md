# SmartBill — Bug Audit, Fixes & Super Admin Integration Report

**Date:** 2026-12-15  
**Scope:** Full-stack codebase (`SmartBill/` Java 21 / Spring Boot 4.0.7 / MongoDB backend & `frontend/` React 19 / TypeScript 6 / Vite 8 frontend)  

---

## 1. Executive Summary & Verification

A full-codebase audit was performed across ~10.3k LOC of backend Java code and ~11.5k LOC of frontend TypeScript/React code. Critical and high-severity bugs across build/runtime blockers, API contracts, security, multi-tenancy, financial/GST accounting, frontend UX/forms/PDFs, and `SUPER_ADMIN` portal wiring were fixed and verified.

### Build & Lint Verification
- **Backend (`SmartBill/`)**: `bash ./mvnw test-compile` → **BUILD SUCCESS** (106 Java source files compiled).
- **Frontend (`frontend/`)**: `npm run build` (`tsc -b && vite build`) → **Succeeded** (2,184 modules transformed).
- **Frontend Linter (`frontend/`)**: `npm run lint` (`oxlint`) → **0 errors** (2 pre-existing `react(only-export-components)` fast-refresh warnings in `Toast.tsx` and `AuthContext.tsx`).

---

## 2. Bugs Found & Fixed

### 2.1 Build, React Hooks & API Contract Fixes

| # | Issue & Root Cause | Fix Applied | Files |
| :--- | :--- | :--- | :--- |
| 1 | **Linux case-sensitive import failure**: `ExpensesPage.tsx` imported `../components/ExpenseFormModal`, while the file on disk was named `Expenseformmodal.tsx`. | Renamed file to `ExpenseFormModal.tsx`. | `frontend/src/features/expenses/components/ExpenseFormModal.tsx` |
| 2 | **React Rules of Hooks violation**: `GstReportsPage` had an early `return` between `useState` calls when `tabs.length === 0`. | Moved `preset`, `from`, and `to` `useState` calls above the early return. | `frontend/src/features/gst/pages/GstReportsPage.tsx` |
| 3 | **`unwrap<void>` threw on every backend `Void` endpoint**: Backend `ApiResponse.success(String)` omits `data` (`@JsonInclude(NON_NULL)`), causing local `unwrap()` helpers (`if (data.data === undefined) throw ...`) to fail 6 flows (`sendOtp`, `markAllRead`, `customers.delete`, `categories.delete`, `products.delete`, `suppliers.delete`) even on HTTP 200. | Centralized `unwrap` and added `unwrapVoid` in `client.ts`; replaced local `unwrap` functions in API modules. | `frontend/src/api/client.ts`, `auth.ts`, `notifications.ts`, `customers.ts`, `products.ts`, `suppliers.ts`, `admin.ts`, `auditLogs.ts` |
| 4 | **Jackson `boolean is*` serialization mismatch**: Lombok `@Data` on `private boolean isXxx` generates `isXxx()`, which Jackson serializes without `"is"` (`profit`, `balanced`, `refundable`, `return`), while frontend read `isProfit`, `isBalanced`, `isRefundable`, `isReturn` (`undefined` → always falsy). | Added `@JsonProperty("isProfit")`, `@JsonProperty("isBalanced")`, `@JsonProperty("isRefundable")`, and `@JsonProperty("isReturn")`. | `SmartBill/.../accounts/dto/AccountsDTOs.java`, `gst/dto/GstDTOs.java`, `purchase/dto/PurchaseDTOs.java` |

---

### 2.2 Security, Auth, Routing & Multi-Tenancy Fixes

| # | Issue & Root Cause | Fix Applied | Files |
| :--- | :--- | :--- | :--- |
| 5 | **Global unique index on `Invoice.invoiceNumber`**: `@Indexed(unique = true)` was not scoped by `companyId`, causing the second tenant to create `INV-YYYY-0001` to fail with `DuplicateKeyException`. | Replaced with `@CompoundIndex(name = "company_invoice_number", def = "{'companyId': 1, 'invoiceNumber': 1}", unique = true)`. | `SmartBill/.../invoice/model/Invoice.java` |
| 6 | **Stale `companyId` in `JwtFilter`**: `JwtFilter` read `companyId` from the JWT claim instead of the fresh DB `User`. | Exposed `companyId` on `UserDetailsServiceImpl.SmartBillUserDetails` and read it from `UserDetails` in `JwtFilter`. | `SmartBill/.../common/security/UserDetailsServiceImpl.java`, `JwtFilter.java` |
| 7 | **`promoteToSuperAdmin` left `companyId` set**: Former tenant `ADMIN`s could demote/deactivate the `SUPER_ADMIN`, and deactivating the old company locked out the `SUPER_ADMIN`. | Verified target user `isActive()`, prevented promoting a company's last active `ADMIN`, and set `user.setCompanyId(null)`. | `SmartBill/.../admin/service/AdminService.java` |
| 8 | **Null `companyId` 500s for `SUPER_ADMIN` / OTP / Google users**: `CompanyService` passed `null` to `findById(null)` (`IllegalArgumentException` → 500); `Topbar` queried `/api/company` and `/api/notifications/unread-count` even when `companyId` was `null`. | Added `companyId` null/blank guard in `CompanyService` returning 400; gated `Topbar` queries with `enabled: Boolean(session?.companyId)`. | `SmartBill/.../company/service/CompanyService.java`, `frontend/src/layouts/Topbar.tsx` |
| 9 | **Cross-tenant React Query cache leak & auth 401 redirect bugs**: `AuthContext` did not clear `queryClient` on logout/401; `client.ts` redirected on 401s from `/api/auth/*` (e.g., failed Google login on `/register`); `SUPER_ADMIN` landed on `/` instead of `/admin`. | Added `queryClient.clear()` in `logout()` and 401 handler; skipped 401 redirect for `/api/auth/*` URLs; routed `SUPER_ADMIN` to `/admin` on login/register. | `frontend/src/context/AuthContext.tsx`, `api/client.ts`, `features/auth/pages/LoginPage.tsx`, `RegisterPage.tsx` |
| 10 | **Missing rate limits on OTP verify & Google login + wrong logger package**: `/api/auth/otp/verify` and `/api/auth/google` were unthrottled; `application.yaml` logged `com.bcs.billing`. | Added rate-limit rules for `/api/auth/otp/verify` and `/api/auth/google`; updated logger package to `com.BCSTech.SmartBill`. | `SmartBill/.../common/ratelimit/RateLimitFilter.java`, `SmartBill/src/main/resources/application.yaml` |

---

### 2.3 Accounting, GST, Inventory & Business Logic Fixes

| # | Issue & Root Cause | Fix Applied | Files |
| :--- | :--- | :--- | :--- |
| 11 | **Spring Data MongoDB `*Between` excluded boundary dates**: Derived `Between(a, b)` compiled to `$gt a AND $lt b`, dropping first/last days of ranges and making single-day queries (`todayPurchases`, single-day `getTrialBalance`) always empty. | Replaced derived `*Between` methods with inclusive `@Query` (`$gte`, `$lte`) queries. | `InvoiceRepository.java`, `PurchaseRepository.java`, `ExpenseRepository.java`, `JournalEntryRepository.java`, `StockLedgerRepository.java` |
| 12 | **`AccountsService` imbalanced journal entries (`Dr != Cr`) & FX mismatch**: `postInvoiceEntry` omitted `roundOff`, and `postInvoiceEntry`/`postPurchaseEntry`/`postPurchaseReturnEntry` mixed INR (`totalAmountInr`) with transaction-currency revenue/tax lines. | Converted all revenue, purchase, and GST lines to INR using `exchangeRate` (`toInr`), added `Round Off` balancing lines for invoices, and absorbed FX rounding residuals in purchases. | `SmartBill/.../accounts/service/AccountsService.java` |
| 13 | **`AccountsService.getProfitLoss` ignored reversals/returns & `getCashBook` hardcoded `openingBalance = 0`**: P&L ignored reversal debits on `SALES_REVENUE`/`INCOME` and credits on `PURCHASE`/`EXPENSE`; Cash Book started at `0`. | Netted `credit - debit` / `debit - credit` in `getProfitLoss`; added `findByCompanyIdAndEntryDateBefore` to compute Cash Book `openingBalance`; added line-level validation in `postManual`. | `SmartBill/.../accounts/service/AccountsService.java`, `JournalEntryRepository.java` |
| 14 | **Foreign-currency payment balance corruption**: `InvoiceService.recordPayment` and `PurchaseService.recordPayment` updated customer/supplier INR balances using foreign-currency `request.getAmount()` instead of `amountInr`. | Updated both services to pass `amountInr.negate()`. | `SmartBill/.../invoice/service/InvoiceService.java`, `purchase/service/PurchaseService.java` |
| 15 | **`InvoiceService.confirmDraft` & `getSalesStats` gaps**: `confirmDraft` skipped credit-limit validation and flipped status to `UNPAID` before stock deduction; `getSalesStats` included `DRAFT`s and left `totalInvoices` & `totalOutstanding` unset. | Validated credit limit and deducted stock before setting `UNPAID`; excluded `DRAFT` from `sumTotalAmountByCompanyAndDateRange` and populated `totalInvoices` & `totalOutstanding`. | `SmartBill/.../invoice/service/InvoiceService.java`, `InvoiceRepository.java` |
| 16 | **`GstService` included `DRAFT`s and mixed currencies**: GSTR-1, GSTR-3B, HSN, Tax Slab, and FY Filing Status included `DRAFT`/`QUOTATION`/`PROFORMA` invoices and `DRAFT` purchases, and mixed foreign currencies with INR. | Added `findConfirmedByCompanyAndDateRange` (`$nin: ['CANCELLED', 'DRAFT']`), filtered `DRAFT`s in `PurchaseService.getPurchasesInDateRange`, and converted amounts to INR. | `SmartBill/.../gst/service/GstService.java`, `InvoiceRepository.java`, `PurchaseService.java` |
| 17 | **`PaymentRepository` leaked cancelled invoice payments**: Queries did not exclude `CANCELLED` invoices. | Added `.and("paymentStatus").ne(CANCELLED)` to all payment queries. | `SmartBill/.../invoice/repository/PaymentRepository.java` |
| 18 | **`PurchaseService.createReturn` state & price abuse**: Allowed returns against `DRAFT` purchases, trusted client-supplied `unitPrice`/`taxRate`, did not cap against prior returns, and left `original.balanceDue` unchanged. | Rejected `DRAFT` originals, validated items & remaining returnable quantities against prior returns, enforced original `unitPrice`/`taxRate`, and reduced `original.balanceDue`. | `SmartBill/.../purchase/service/PurchaseService.java` |
| 19 | **`ProductService.generateSku` crash, blank barcodes, unowned categories & soft-deletes**: `generateSku` sliced regex-stripped string using original `productName.length()`; blank barcodes collided; `categoryId` wasn't checked against `companyId`; soft-deleted products/customers/suppliers could be transacted with; stock-in triggered low-stock alerts. | Fixed `generateSku` length check, normalized blank `barcode`/`categoryId` to `null`, validated `categoryId` ownership, filtered `active == true` in `getProductOrThrow`/`getByBarcode`/`adjustStock`/`getCustomerOrThrow`/`getSupplierOrThrow`, and restricted low-stock notifications to `delta < 0`. | `SmartBill/.../product/service/ProductService.java`, `customer/service/CustomerService.java`, `supplier/service/SupplierService.java` |
| 20 | **`CompanyService.update` wiped omitted fields & blank GST collided**: Optional fields were unconditionally overwritten with `null`, and `""` `gstNumber` broke the sparse unique index. | Only overwrote non-null fields and normalized blank `gstNumber`/`panNumber` to `null`. | `SmartBill/.../company/service/CompanyService.java` |

---

### 2.4 Frontend UX, Forms, Timezones, PDF & Cache Fixes

| # | Issue & Root Cause | Fix Applied | Files |
| :--- | :--- | :--- | :--- |
| 21 | **UTC vs local date shift (`toISOString().slice(0, 10)`)**: Local midnight in UTC+ timezones (e.g. IST) shifted to the previous day. | Replaced with local `YYYY-MM-DD` formatting. | `frontend/src/features/dashboard/Dashboard.tsx`, `accounts/components/CashBookTab.tsx`, `gst/pages/GstReportsPage.tsx` |
| 22 | **Form validation & blank-string submissions**: `CustomerFormModal` had a TS6/RHF type error (`valueAsNumber` + `pattern`); `CustomerFormModal`, `SupplierFormModal`, and `ProductFormModal` sent `""` for optional fields; `SupplierFormModal` didn't uppercase `gstin`; `PurchaseBuilderPage` coerced `taxRate: 0` to `undefined` and spread stale `fields[index]`. | Fixed `CustomerFormModal` RHF options, normalized blank strings to `undefined`, uppercased `gstin` in `SupplierFormModal`, preserved `0%` `taxRate` via `??`, and spread `watchedItems[index]` in both builders. | `CustomerFormModal.tsx`, `SupplierFormModal.tsx`, `ProductFormModal.tsx`, `PurchaseBuilderPage.tsx`, `InvoiceBuilderPage.tsx` |
| 23 | **Role-gating & navigation**: `/expenses` was missing from `Sidebar`; `Team` was shown to all roles; `/gst`, `/accounts`, `/expenses` lacked `ProtectedRoute` role guards; `Cancel Invoice` was shown for `PAID` invoices. | Added `/expenses` and role-filtered `Team` in `Sidebar`; guarded accounting/expense routes in `App.tsx`; hid `Cancel Invoice` on `PAID` invoices. | `frontend/src/layouts/Sidebar.tsx`, `App.tsx`, `InvoicesListPage.tsx`, `InvoiceDetailPage.tsx` |
| 24 | **PDF, print & pagination/cache bugs**: Purchase PDF rendered corrupted `₹` glyphs in totals and header line overlapped dates; `InvoiceDetailPage` printed the right sidebar; `InventoryLedgerPage` overwrote current balance on page 2+; builders/expenses/stock adjustment skipped cache invalidations. | Used `formatMoneyPdf` and computed `Math.max(y, rightBottom) + 16` in Purchase PDF; added `print:hidden` to `InvoiceDetailPage` sidebar; scoped `lastEntry` to `ledgerPage === 0`; added missing `invalidateQueries` calls. | `PurchaseDetailPage.tsx`, `InvoiceDetailPage.tsx`, `InventoryLedgerPage.tsx`, `InvoiceBuilderPage.tsx`, `PurchaseBuilderPage.tsx`, `ExpensesPage.tsx`, `ExpenseFormModal.tsx`, `StockAdjustmentModal.tsx` |

---

## 3. Super Admin API Integration

All 8 endpoints in `AdminController` (`/api/admin/**`) are now wired to the frontend:

- `GET /api/admin/companies` → `AdminDashboardPage`, `CompaniesListPage`, `AdminPlansPage`
- `GET /api/admin/companies/{id}` → `CompanyDetailModal` ("View details" action in `CompaniesListPage`)
- `PATCH /api/admin/companies/{id}/deactivate` & `/reactivate` → `CompaniesListPage`, `CompanyDetailModal`
- `PATCH /api/admin/companies/{id}/subscription-plan` → `SubscriptionPlanModal` (accessible from `CompaniesListPage`, `CompanyDetailModal`, and `AdminPlansPage`)
- `GET /api/admin/users` & `PATCH /api/admin/users/{id}/promote` → `PlatformUsersPage`, `AdminDashboardPage`
- `GET /api/admin/audit-logs` → `PlatformAuditLogPage`, `AdminDashboardPage`

**New / Updated Admin Files:**
- `frontend/src/features/admin/pages/AdminDashboardPage.tsx` (replaced `/admin` placeholder)
- `frontend/src/features/admin/pages/AdminPlansPage.tsx` (replaced `/admin/plans` placeholder)
- `frontend/src/features/admin/components/CompanyDetailModal.tsx`
- `frontend/src/features/admin/pages/CompaniesListPage.tsx`
- `frontend/src/features/admin/pages/PlatformAuditLogPage.tsx` (null-safe `entityId`)
- `frontend/src/App.tsx`

---

## 4. Remaining Open Items (Phase 4 / Future Enhancements)

- **Transactions & Optimistic Locking**: Add `MongoTransactionManager` + `@Transactional` (requires MongoDB replica set) and `@Version` on `Customer`, `Supplier`, `Product`, `Invoice`, `Purchase`, and `User` to eliminate remaining multi-document partial-failure and concurrency windows.
- **Auth Lifecycle**: Implement refresh tokens (`app.jwt.refresh-expiration-ms` is currently unused), logout/token revocation, password reset, `mustChangePassword` for invited users, and company onboarding for OTP/Google signups (`companyId == null`).
- **Per-User Notification Read State**: Replace shared `Notification.read` boolean on company-wide broadcasts with a `readByUserIds` set or per-user receipt collection.
- **Automated Test Suite & CI**: Add backend unit/integration tests (currently only `SmartBillApplicationTests.contextLoads()` exists, in package `com.BCSTech.SmartBill.SmartBill`), frontend Vitest/Playwright tests, and GitHub Actions CI.
- **TypeScript Strict Mode**: Enable `"strict": true` in `frontend/tsconfig.app.json`.
