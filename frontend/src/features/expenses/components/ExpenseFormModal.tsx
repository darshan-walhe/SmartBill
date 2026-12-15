import { useForm } from "react-hook-form";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { expensesApi, type ExpenseSaveRequest } from "../../../api/expenses";
import { Modal } from "../../../components/ui/Modal";
import { Button } from "../../../components/ui/Button";
import { useToast } from "../../../components/ui/Toast";

interface ExpenseFormModalProps {
  isOpen: boolean;
  onClose: () => void;
}

// Common category suggestions via a <datalist> — the backend stores category
// as a free string, not a managed lookup table, so this is purely a
// convenience for typing, not a constraint.
const COMMON_CATEGORIES = ["Rent", "Utilities", "Salaries", "Office Supplies", "Travel", "Marketing", "Insurance", "Others"];

const todayISO = new Date().toISOString().slice(0, 10);
const inputClass =
  "w-full px-4 py-2 border border-outline-variant rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all text-body-md";

export function ExpenseFormModal({ isOpen, onClose }: ExpenseFormModalProps) {
  const { show } = useToast();
  const queryClient = useQueryClient();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ExpenseSaveRequest>({
    defaultValues: { expenseDate: todayISO, paymentMethod: "CASH" },
  });

  function handleClose() {
    reset({ expenseDate: todayISO, paymentMethod: "CASH" });
    onClose();
  }

  const mutation = useMutation({
    mutationFn: expensesApi.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["expenses"] });
      queryClient.invalidateQueries({ queryKey: ["accounts"] });
      show("Expense recorded", "success");
      handleClose();
    },
    onError: (err: Error) => show(err.message, "danger"),
  });

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="Record Expense"
      subtitle="Posts a real journal entry — Dr Expense / Cr Cash-or-Bank"
      icon="receipt_long"
      footer={
        <>
          <Button variant="secondary" onClick={handleClose}>Cancel</Button>
          <Button onClick={handleSubmit((data) => mutation.mutate(data))} isLoading={mutation.isPending}>
            Record Expense
          </Button>
        </>
      }
    >
      <form className="space-y-4" onSubmit={(e) => e.preventDefault()}>
        <div className="flex flex-col gap-1">
          <label className="text-label-md text-on-surface-variant">
            Category <span className="text-error">*</span>
          </label>
          <input
            className={inputClass}
            list="expense-categories"
            placeholder="e.g. Rent, Utilities, Office Supplies"
            {...register("category", { required: "Category is required" })}
          />
          <datalist id="expense-categories">
            {COMMON_CATEGORIES.map((c) => <option key={c} value={c} />)}
          </datalist>
          {errors.category && <span className="text-[10px] text-error">{errors.category.message}</span>}
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-label-md text-on-surface-variant">Payee (optional)</label>
          <input className={inputClass} placeholder="Who was paid" {...register("payee")} />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="flex flex-col gap-1">
            <label className="text-label-md text-on-surface-variant">Expense Date</label>
            <input type="date" className={inputClass} {...register("expenseDate", { required: true })} />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-label-md text-on-surface-variant">Payment Method</label>
            <select className={inputClass} {...register("paymentMethod", { required: true })}>
              <option value="CASH">Cash</option>
              <option value="UPI">UPI</option>
              <option value="CARD">Card</option>
              <option value="BANK_TRANSFER">Bank Transfer</option>
              <option value="CHEQUE">Cheque</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="flex flex-col gap-1">
            <label className="text-label-md text-on-surface-variant">Amount (₹)</label>
            <input
              type="number"
              step="0.01"
              className={inputClass}
              placeholder="0.00"
              {...register("amount", { required: "Required", valueAsNumber: true, min: { value: 0.01, message: "Must be greater than 0" } })}
            />
            {errors.amount && <span className="text-[10px] text-error">{errors.amount.message}</span>}
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-label-md text-on-surface-variant">Tax Amount (₹, optional)</label>
            <input
              type="number"
              step="0.01"
              className={inputClass}
              placeholder="0.00"
              {...register("taxAmount", { valueAsNumber: true, min: { value: 0, message: "Cannot be negative" } })}
            />
          </div>
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-label-md text-on-surface-variant">Notes</label>
          <textarea rows={2} className={`${inputClass} resize-none`} {...register("notes")} />
        </div>
      </form>
    </Modal>
  );
}