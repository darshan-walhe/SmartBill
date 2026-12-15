import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { expensesApi, type ExpenseResponse } from "../../../api/expenses";
import { useAuth } from "../../../context/AuthContext";
import { Icon } from "../../../components/Icon";
import { Table, type Column } from "../../../components/ui/Table";
import { ConfirmDialog } from "../../../components/ui/ConfirmDialog";
import { useToast } from "../../../components/ui/Toast";
import { ExpenseFormModal } from "../components/ExpenseFormModal";

const categoryIcon: Record<string, string> = {
  Rent: "home",
  Utilities: "bolt",
  Salaries: "payments",
  "Office Supplies": "inventory_2",
  Travel: "flight",
  Marketing: "campaign",
  Insurance: "shield",
};

function formatINR(n: number): string {
  return `₹${n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

export function ExpensesPage() {
  const { session } = useAuth();
  const { show } = useToast();
  const queryClient = useQueryClient();
  const canCreate = session?.role === "ADMIN" || session?.role === "MANAGER" || session?.role === "ACCOUNTANT";
  const canVoid = session?.role === "ADMIN" || session?.role === "ACCOUNTANT";

  const [page, setPage] = useState(0);
  const [categoryFilter, setCategoryFilter] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [voidTarget, setVoidTarget] = useState<ExpenseResponse | null>(null);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  const { data: stats } = useQuery({ queryKey: ["expenses", "stats"], queryFn: expensesApi.stats });
  const { data, isLoading } = useQuery({
    queryKey: ["expenses", "list", categoryFilter, page],
    queryFn: () => expensesApi.list(categoryFilter, page, 10),
  });

  const voidMutation = useMutation({
    mutationFn: (id: string) => expensesApi.voidExpense(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["expenses"] });
      queryClient.invalidateQueries({ queryKey: ["accounts"] });
      show("Expense voided — journal entry reversed", "success");
      setVoidTarget(null);
    },
    onError: (err: Error) => show(err.message, "danger"),
  });

  if (!canCreate) {
    return (
      <div className="max-w-2xl mx-auto bg-white rounded-xl border border-outline-variant p-10 text-center">
        <Icon name="block" className="text-error mx-auto mb-3" size={32} />
        <h2 className="text-headline-md text-on-surface mb-2">Your role can't access expenses</h2>
        <p className="text-body-md text-on-surface-variant">
          {session?.role} accounts don't have access to expense records.
        </p>
      </div>
    );
  }

  const columns: Column<ExpenseResponse>[] = [
    {
      header: "Vendor & Category",
      cell: (e) => (
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-surface-container-high flex items-center justify-center flex-shrink-0">
            <Icon name={categoryIcon[e.category] ?? "receipt_long"} className="text-primary" />
          </div>
          <div>
            <p className="text-body-md font-bold text-on-surface">{e.payee || e.expenseNumber}</p>
            <p className="text-label-md text-on-surface-variant">{e.category}</p>
          </div>
        </div>
      ),
    },
    { header: "Date", cell: (e) => <span className="text-body-md text-on-surface-variant">{formatDate(e.expenseDate)}</span> },
    { header: "Amount", align: "right", cell: (e) => <span className="font-mono text-numeric-table font-bold">{formatINR(e.totalAmount)}</span> },
    {
      header: "Status",
      align: "center",
      cell: () => (
        <span className="inline-flex items-center px-3 py-1 rounded-full bg-secondary-container/20 text-secondary text-label-md font-bold">
          <span className="w-1.5 h-1.5 rounded-full bg-secondary mr-2" />
          Active
        </span>
      ),
    },
    {
      header: "",
      align: "center",
      cell: (e) =>
        canVoid ? (
          <div className="relative inline-block">
            <button
              onClick={() => setOpenMenuId(openMenuId === e.id ? null : e.id)}
              className="p-1 opacity-60 hover:opacity-100 transition-opacity"
              aria-label={`Actions for ${e.expenseNumber}`}
            >
              <Icon name="more_vert" size={20} className="text-on-surface-variant" />
            </button>
            {openMenuId === e.id && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setOpenMenuId(null)} />
                <div className="absolute right-0 z-20 mt-1 w-40 rounded-lg border border-outline-variant bg-surface py-1 shadow-lg text-left">
                  <button
                    onClick={() => { setVoidTarget(e); setOpenMenuId(null); }}
                    className="flex w-full items-center gap-2 px-3 py-2 text-body-md text-error hover:bg-surface-container-low"
                  >
                    <Icon name="cancel" size={18} /> Void
                  </button>
                </div>
              </>
            )}
          </div>
        ) : null,
    },
  ];

  return (
    <div className="space-y-8">
      <div className="flex justify-between items-end">
        <div>
          <h2 className="text-headline-lg text-on-surface">Expenses Overview</h2>
          <p className="text-body-md text-on-surface-variant">Track and manage your business spendings across categories.</p>
        </div>
        <button
          onClick={() => setFormOpen(true)}
          className="flex items-center gap-2 bg-primary text-on-primary px-6 py-3 rounded-xl font-bold shadow-md hover:brightness-110 active:scale-95 transition-all"
        >
          <Icon name="add" />
          Record Expense
        </button>
      </div>

      {/* Real category breakdown (top 4 by amount, current month) — the
          mockup showed 4 fixed categories each with an invented "Budget"
          and "% Used" progress bar; nothing in ExpenseStats tracks a
          budget, and categories are free-text (not a fixed set of 4), so
          I show whichever categories actually have spend this month. */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {(stats?.categoryBreakdown ?? []).slice(0, 4).map((c) => (
          <div key={c.category} className="bg-surface p-6 rounded-2xl border border-outline-variant shadow-sm">
            <div className="p-3 bg-primary-container/10 rounded-xl text-primary w-fit mb-4">
              <Icon name={categoryIcon[c.category] ?? "receipt_long"} />
            </div>
            <p className="text-label-md text-on-surface-variant font-medium">{c.category}</p>
            <p className="text-headline-md font-bold mb-1">{formatINR(c.totalAmount)}</p>
            <p className="text-[11px] text-on-surface-variant">{c.percentage.toFixed(1)}% of this month's spend</p>
          </div>
        ))}
        {(stats?.categoryBreakdown?.length ?? 0) === 0 && (
          <div className="md:col-span-2 lg:col-span-4 bg-surface p-8 rounded-2xl border border-dashed border-outline-variant text-center text-on-surface-variant">
            No expenses recorded this month yet.
          </div>
        )}
      </div>

      {/* Real Month/Year totals in place of the mockup's Oct-Mar bar chart
          comparing "FY 2023-24 vs FY 2022-23" — ExpenseStats has no
          per-month time series and no prior-year comparison data. */}
      <div className="bg-surface p-8 rounded-2xl border border-outline-variant shadow-sm">
        <h3 className="text-headline-md font-bold mb-6">Spending Summary</h3>
        <div className="grid grid-cols-2 gap-6">
          <div className="text-center p-6 bg-primary-container/10 rounded-xl border border-primary/10">
            <p className="text-label-md text-primary uppercase mb-2">This Month</p>
            <p className="text-headline-lg font-bold text-primary font-tabular">{formatINR(stats?.totalThisMonth ?? 0)}</p>
          </div>
          <div className="text-center p-6 bg-surface-container-low rounded-xl">
            <p className="text-label-md text-on-surface-variant uppercase mb-2">This Year</p>
            <p className="text-headline-lg font-bold text-on-surface font-tabular">{formatINR(stats?.totalThisYear ?? 0)}</p>
          </div>
        </div>
      </div>

      <div className="bg-surface rounded-2xl border border-outline-variant shadow-sm overflow-hidden">
        <div className="px-8 py-6 border-b border-outline-variant flex justify-between items-center">
          <h3 className="text-headline-md font-bold">Recent Expenses</h3>
          <select
            value={categoryFilter}
            onChange={(e) => { setCategoryFilter(e.target.value); setPage(0); }}
            className="border border-outline-variant rounded-lg text-label-md px-3 py-2"
          >
            <option value="">All Categories</option>
            {[...new Set((stats?.categoryBreakdown ?? []).map((c) => c.category))].map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>

        <Table
          columns={columns}
          rows={data?.content ?? []}
          keyOf={(e) => e.id}
          isLoading={isLoading}
          emptyMessage="No expenses recorded yet."
          page={page}
          totalPages={data?.totalPages ?? 0}
          totalElements={data?.totalElements}
          onPageChange={setPage}
          entityLabel="expenses"
        />
      </div>

      <ExpenseFormModal isOpen={formOpen} onClose={() => setFormOpen(false)} />
      <ConfirmDialog
        isOpen={!!voidTarget}
        onClose={() => setVoidTarget(null)}
        onConfirm={() => voidTarget && voidMutation.mutate(voidTarget.id)}
        title="Void this expense?"
        description={`${voidTarget?.expenseNumber} will be voided and its journal entry reversed. This can't be undone.`}
        confirmLabel="Void Expense"
        tone="danger"
        isLoading={voidMutation.isPending}
      />
    </div>
  );
}