import { apiClient } from "./client";
import type { ApiResponse, Page } from "../types/api";

// Mirrors ExpenseDTOs.SaveRequest
export interface ExpenseSaveRequest {
  category: string;
  payee?: string;
  expenseDate: string; // ISO "yyyy-MM-dd"
  paymentMethod: string;
  amount: number;
  taxAmount?: number;
  notes?: string;
}

// Mirrors ExpenseDTOs.ExpenseResponse
export interface ExpenseResponse {
  id: string;
  expenseNumber: string;
  category: string;
  payee?: string;
  expenseDate: string;
  paymentMethod: string;
  amount: number;
  taxAmount: number;
  totalAmount: number;
  notes?: string;
  createdBy: string;
  createdAt: string;
}

// Mirrors ExpenseDTOs.CategoryBreakdown
export interface ExpenseCategoryBreakdown {
  category: string;
  totalAmount: number;
  percentage: number;
}

// Mirrors ExpenseDTOs.ExpenseStats
export interface ExpenseStats {
  totalThisMonth: number;
  totalThisYear: number;
  categoryBreakdown: ExpenseCategoryBreakdown[]; // current month only
}

async function unwrap<T>(promise: Promise<{ data: ApiResponse<T> }>): Promise<T> {
  const { data } = await promise;
  if (data.data === undefined) throw new Error(data.message ?? "Empty response from server");
  return data.data;
}

export const expensesApi = {
  create: (body: ExpenseSaveRequest) =>
    unwrap<ExpenseResponse>(apiClient.post("/api/expenses", body)),

  list: (category: string | undefined, page = 0, size = 10) =>
    unwrap<Page<ExpenseResponse>>(
      apiClient.get("/api/expenses", { params: { category: category || undefined, page, size } })
    ),

  getById: (id: string) => unwrap<ExpenseResponse>(apiClient.get(`/api/expenses/${id}`)),

  voidExpense: (id: string) => unwrap<ExpenseResponse>(apiClient.patch(`/api/expenses/${id}/void`)),

  stats: () => unwrap<ExpenseStats>(apiClient.get("/api/expenses/stats")),
};