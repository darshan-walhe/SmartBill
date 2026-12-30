import { Routes, Route, Navigate } from "react-router-dom";
import { useAuth } from "./context/AuthContext";
import { AppShell } from "./layouts/AppShell";
import { ProtectedRoute } from "./routes/ProtectedRoute";
import { LandingPage } from "./features/landing/pages/LandingPage";
import { LoginPage } from "./features/auth/pages/LoginPage";
import { RegisterPage } from "./features/auth/pages/RegisterPage";
import { ForgotPasswordPage } from "./features/auth/pages/ForgotPasswordPage";
import { ChangePasswordPage } from "./features/auth/pages/ChangePasswordPage";
import { Dashboard } from "./features/dashboard/Dashboard";
import { CompanyPage } from "./features/company/pages/CompanyPage";
import { TeamPage } from "./features/team/pages/TeamPage";
import { CustomersPage } from "./features/customers/pages/CustomersPage";
import { SuppliersPage } from "./features/suppliers/pages/SuppliersPage";
import { ProductsPage } from "./features/products/pages/ProductsPage";
import { InventoryLedgerPage } from "./features/inventory/pages/InventoryLedgerPage";
import { InvoicesListPage } from "./features/invoices/pages/InvoicesListPage";
import { InvoiceBuilderPage } from "./features/invoices/pages/InvoiceBuilderPage";
import { InvoiceDetailPage } from "./features/invoices/pages/InvoiceDetailPage";
import { PurchasesListPage } from "./features/purchases/pages/PurchasesListPage";
import { PurchaseBuilderPage } from "./features/purchases/pages/PurchaseBuilderPage";
import { PurchaseDetailPage } from "./features/purchases/pages/PurchaseDetailPage";
import { GstReportsPage } from "./features/gst/pages/GstReportsPage";
import { AccountsPage } from "./features/accounts/pages/AccountsPage";
import { ExpensesPage } from "./features/expenses/pages/ExpensesPage";
import { NotificationsPage } from "./features/notifications/pages/NotificationsPage";
import { AdminShell } from "./features/admin/layout/AdminShell";
import { AdminDashboardPage } from "./features/admin/pages/AdminDashboardPage";
import { AdminPlansPage } from "./features/admin/pages/AdminPlansPage";
import { AdminSupportPage } from "./features/admin/pages/AdminSupportPage";
import { TenantsPage } from "./features/admin/pages/TenantsPage";
import { PlatformAuditLogPage } from "./features/admin/pages/PlatformAuditLogPage";
import { SupportPage } from "./features/support/pages/SupportPage";
import { OnboardingPage } from "./features/company/pages/OnboardingPage";
import { ComingSoon } from "./components/ComingSoon";

function RootHome() {
  const { isAuthenticated } = useAuth();
  if (!isAuthenticated) {
    return <LandingPage />;
  }
  return (
    <ProtectedRoute>
      <AppShell />
    </ProtectedRoute>
  );
}

export default function App() {
  return (
    <Routes>
      {/* Public — landing & auth screens */}
      <Route path="/welcome" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/login/otp" element={<Navigate to="/login" replace />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route
        path="/change-password"
        element={
          <ProtectedRoute requireCompany={false} requirePasswordChangeCheck={false}>
            <ChangePasswordPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/onboarding"
        element={
          <ProtectedRoute requireCompany={false}>
            <OnboardingPage />
          </ProtectedRoute>
        }
      />

      {/* Root: Landing page for guests, Dashboard inside AppShell when signed in */}
      <Route path="/" element={<RootHome />}>
        <Route index element={<Dashboard />} />
      </Route>

      {/* Protected — tenant app shell */}
      <Route
        element={
          <ProtectedRoute>
            <AppShell />
          </ProtectedRoute>
        }
      >
        <Route path="/customers" element={<CustomersPage />} />
        <Route path="/suppliers" element={<SuppliersPage />} />
        <Route path="/products" element={<ProductsPage />} />
        <Route path="/inventory" element={<InventoryLedgerPage />} />
        <Route path="/invoices" element={<InvoicesListPage />} />
        <Route path="/invoices/new" element={<InvoiceBuilderPage />} />
        <Route path="/invoices/:id" element={<InvoiceDetailPage />} />
        <Route path="/purchases" element={<PurchasesListPage />} />
        <Route path="/purchases/new" element={<PurchaseBuilderPage />} />
        <Route path="/purchases/:id" element={<PurchaseDetailPage />} />
        <Route path="/company" element={<CompanyPage />} />
        <Route path="/notifications" element={<NotificationsPage />} />
        <Route path="/support" element={<SupportPage />} />
      </Route>

      {/* ADMIN/MANAGER/ACCOUNTANT — accounting, GST & expenses */}
      <Route
        element={
          <ProtectedRoute allowedRoles={["ADMIN", "MANAGER", "ACCOUNTANT"]}>
            <AppShell />
          </ProtectedRoute>
        }
      >
        <Route path="/gst" element={<GstReportsPage />} />
        <Route path="/accounts" element={<AccountsPage />} />
        <Route path="/expenses" element={<ExpensesPage />} />
      </Route>

      {/* ADMIN/MANAGER only — matches backend's hasAnyRole('ADMIN','MANAGER') on GET /api/users */}
      <Route
        element={
          <ProtectedRoute allowedRoles={["ADMIN", "MANAGER"]}>
            <AppShell />
          </ProtectedRoute>
        }
      >
        <Route path="/team" element={<TeamPage />} />
      </Route>

      {/* SUPER_ADMIN only — its own dedicated portal shell (AdminShell), not
          the tenant AppShell — matches the mockups' separate sidebar/topbar */}
      <Route
        path="/admin"
        element={
          <ProtectedRoute allowedRoles={["SUPER_ADMIN"]}>
            <AdminShell />
          </ProtectedRoute>
        }
      >
        <Route index element={<AdminDashboardPage />} />
        <Route path="tenants" element={<TenantsPage />} />
        <Route path="plans" element={<AdminPlansPage />} />
        <Route path="audits" element={<PlatformAuditLogPage />} />
        <Route path="support" element={<AdminSupportPage />} />
      </Route>

      <Route path="*" element={<ComingSoon title="Page not found" phase="—" />} />
    </Routes>
  );
}