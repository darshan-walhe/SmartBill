import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { adminApi, type CompanyAdminSummary } from "../../../api/admin";
import type { SubscriptionPlan } from "../../../api/company";
import { Icon } from "../../../components/Icon";
import { Table, type Column } from "../../../components/ui/Table";
import { SubscriptionPlanModal } from "../components/SubscriptionPlanModal";

const PLAN_SPECS: { plan: SubscriptionPlan; label: string; userLimit: string; summary: string }[] = [
  { plan: "FREE", label: "Free", userLimit: "1 user", summary: "Starter invoicing & basic catalog" },
  { plan: "BASIC", label: "Basic", userLimit: "3 users", summary: "GST reports, purchases & expenses" },
  { plan: "PRO", label: "Pro", userLimit: "10 users", summary: "Full accounting, ledger & multi-user" },
  { plan: "ENTERPRISE", label: "Enterprise", userLimit: "Unlimited", summary: "Custom limits & priority support" },
];

export function AdminPlansPage() {
  const [page, setPage] = useState(0);
  const [planFilter, setPlanFilter] = useState<"ALL" | SubscriptionPlan>("ALL");
  const [planTarget, setPlanTarget] = useState<CompanyAdminSummary | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["admin", "companies", page],
    queryFn: () => adminApi.listCompanies(page, 10),
  });

  const rows = useMemo(() => {
    const list = data?.content ?? [];
    return planFilter === "ALL" ? list : list.filter((c) => c.subscriptionPlan === planFilter);
  }, [data, planFilter]);

  const columns: Column<CompanyAdminSummary>[] = [
    { header: "Company", cell: (c) => <span className="font-bold text-body-md">{c.name}</span> },
    {
      header: "Current Plan",
      cell: (c) => (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-primary/10 text-primary border border-primary/20">
          {c.subscriptionPlan}
        </span>
      ),
    },
    {
      header: "Status",
      cell: (c) => (
        <span className={c.active ? "text-secondary font-medium" : "text-error font-medium"}>
          {c.active ? "Active" : "Deactivated"}
        </span>
      ),
    },
    {
      header: "Contact",
      cell: (c) => <span className="text-body-md text-on-surface-variant">{c.email || c.mobile || "—"}</span>,
    },
    {
      header: "Actions",
      align: "right",
      cell: (c) => (
        <button
          onClick={() => setPlanTarget(c)}
          className="px-3 py-1.5 rounded-lg border border-outline-variant hover:border-primary text-primary text-label-md font-bold inline-flex items-center gap-1.5 transition-colors"
        >
          <Icon name="workspace_premium" size={16} />
          Change Plan
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-headline-lg text-on-surface">Subscription Plans</h1>
        <p className="text-body-md text-on-surface-variant">
          Review tier limits and assign subscription plans to any tenant company.
        </p>
      </div>

      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {PLAN_SPECS.map((spec) => (
          <button
            key={spec.plan}
            type="button"
            onClick={() => setPlanFilter((prev) => (prev === spec.plan ? "ALL" : spec.plan))}
            className={`text-left p-4 rounded-xl border transition-all ${
              planFilter === spec.plan
                ? "bg-primary-container/30 border-primary shadow-sm"
                : "bg-surface-container-lowest border-outline-variant hover:border-primary/50"
            }`}
          >
            <div className="flex items-center justify-between mb-1">
              <span className="text-body-lg font-bold text-on-surface">{spec.label}</span>
              <span className="text-label-md font-mono text-primary">{spec.userLimit}</span>
            </div>
            <p className="text-label-md text-on-surface-variant">{spec.summary}</p>
          </button>
        ))}
      </section>

      <Table
        columns={columns}
        rows={rows}
        keyOf={(c) => c.id}
        isLoading={isLoading}
        emptyMessage="No companies match this plan filter."
        page={page}
        totalPages={data?.totalPages ?? 0}
        totalElements={data?.totalElements}
        onPageChange={setPage}
        entityLabel="companies"
      />

      <SubscriptionPlanModal
        onClose={() => setPlanTarget(null)}
        company={planTarget}
      />
    </div>
  );
}
