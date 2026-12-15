import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { adminApi } from "../../../api/admin";
import { auditLogApi } from "../../../api/auditLogs";
import { Icon } from "../../../components/Icon";

export function AdminDashboardPage() {
  const { data: companiesPage, isLoading: companiesLoading } = useQuery({
    queryKey: ["admin", "dashboard", "companies"],
    queryFn: () => adminApi.listCompanies(0, 100),
  });

  const { data: usersPage, isLoading: usersLoading } = useQuery({
    queryKey: ["admin", "dashboard", "users"],
    queryFn: () => adminApi.listUsers(0, 100),
  });

  const { data: auditPage, isLoading: auditsLoading } = useQuery({
    queryKey: ["admin", "dashboard", "audits"],
    queryFn: () => auditLogApi.listAll(0, 6),
  });

  const companies = companiesPage?.content ?? [];
  const totalCompanies = companiesPage?.totalElements ?? 0;
  const activeCompanies = companies.filter((c) => c.active).length;
  const suspendedCompanies = companies.filter((c) => !c.active).length;

  const users = usersPage?.content ?? [];
  const totalUsers = usersPage?.totalElements ?? 0;
  const superAdmins = users.filter((u) => u.role === "SUPER_ADMIN").length;

  const planCounts = {
    FREE: companies.filter((c) => c.subscriptionPlan === "FREE").length,
    BASIC: companies.filter((c) => c.subscriptionPlan === "BASIC").length,
    PRO: companies.filter((c) => c.subscriptionPlan === "PRO").length,
    ENTERPRISE: companies.filter((c) => c.subscriptionPlan === "ENTERPRISE").length,
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-headline-lg text-on-surface">Platform Overview</h1>
          <p className="text-body-md text-on-surface-variant">
            Live metrics across all registered tenant companies, users, and audit activity.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            to="/admin/tenants"
            className="px-4 py-2 rounded-lg bg-primary text-on-primary text-label-md font-bold hover:opacity-90 transition-opacity flex items-center gap-1.5"
          >
            <Icon name="corporate_fare" size={18} />
            Manage Tenants
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-label-md text-on-surface-variant uppercase tracking-wider">Total Companies</span>
            <Icon name="corporate_fare" className="text-primary" />
          </div>
          <p className="text-headline-lg font-bold text-on-surface">
            {companiesLoading ? "—" : totalCompanies}
          </p>
          <p className="text-label-md text-on-surface-variant mt-1">
            {activeCompanies} active · {suspendedCompanies} deactivated
          </p>
        </div>

        <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-label-md text-on-surface-variant uppercase tracking-wider">Platform Users</span>
            <Icon name="group" className="text-secondary" />
          </div>
          <p className="text-headline-lg font-bold text-on-surface">
            {usersLoading ? "—" : totalUsers}
          </p>
          <p className="text-label-md text-on-surface-variant mt-1">
            {superAdmins} super admin{superAdmins === 1 ? "" : "s"}
          </p>
        </div>

        <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-label-md text-on-surface-variant uppercase tracking-wider">Paid Tenants</span>
            <Icon name="workspace_premium" className="text-tertiary" />
          </div>
          <p className="text-headline-lg font-bold text-on-surface">
            {companiesLoading ? "—" : planCounts.BASIC + planCounts.PRO + planCounts.ENTERPRISE}
          </p>
          <p className="text-label-md text-on-surface-variant mt-1">
            {planCounts.FREE} on Free tier
          </p>
        </div>

        <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-label-md text-on-surface-variant uppercase tracking-wider">Audit Events</span>
            <Icon name="history_edu" className="text-primary" />
          </div>
          <p className="text-headline-lg font-bold text-on-surface">
            {auditsLoading ? "—" : auditPage?.totalElements ?? 0}
          </p>
          <p className="text-label-md text-on-surface-variant mt-1">
            Platform-wide activity trail
          </p>
        </div>
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Plan Distribution */}
        <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-headline-md text-on-surface">Subscription Tiers</h2>
            <Link to="/admin/plans" className="text-label-md text-primary font-bold hover:underline">
              Manage Plans
            </Link>
          </div>
          <div className="space-y-3">
            {(["FREE", "BASIC", "PRO", "ENTERPRISE"] as const).map((tier) => {
              const count = planCounts[tier];
              const pct = companies.length > 0 ? Math.round((count / companies.length) * 100) : 0;
              return (
                <div key={tier} className="space-y-1">
                  <div className="flex justify-between text-body-md">
                    <span className="font-semibold text-on-surface">{tier}</span>
                    <span className="font-mono text-on-surface-variant">{count} ({pct}%)</span>
                  </div>
                  <div className="h-2 rounded-full bg-surface-container overflow-hidden">
                    <div className="h-full bg-primary rounded-full" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Recent Audit Activity */}
        <div className="lg:col-span-2 bg-surface-container-lowest border border-outline-variant rounded-xl p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-headline-md text-on-surface">Recent Platform Activity</h2>
            <Link to="/admin/audits" className="text-label-md text-primary font-bold hover:underline">
              View All
            </Link>
          </div>
          {auditsLoading ? (
            <p className="text-body-md text-on-surface-variant">Loading recent events…</p>
          ) : (auditPage?.content.length ?? 0) === 0 ? (
            <p className="text-body-md text-on-surface-variant">No audit events recorded yet.</p>
          ) : (
            <ul className="divide-y divide-outline-variant/50">
              {auditPage!.content.map((entry) => (
                <li key={entry.id} className="py-2.5 flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-body-md text-on-surface truncate">{entry.description}</p>
                    <p className="text-label-md text-on-surface-variant font-mono">
                      {entry.action} · {entry.entityType}
                    </p>
                  </div>
                  <span className="text-label-md text-on-surface-variant whitespace-nowrap font-mono">
                    {new Date(entry.createdAt).toLocaleDateString("en-IN")}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
