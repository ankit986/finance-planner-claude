import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Transaction } from '@/types';
import { toMonthKey, formatMonthYear } from '@/lib/formatters';

export interface CategorySummary {
  category: string;
  total: number;
}

export interface SubcategorySummary {
  subcategory: string;
  category: string;
  total: number;
}

export interface MonthlyTrendPoint {
  month: string;      // "Apr 2026"
  monthKey: string;   // "2026-04"
  income: number;
  expenses: number;
}

interface TransactionState {
  transactions: Transaction[];

  // Actions
  addTransactions: (newTxns: Transaction[]) => void;
  deleteTransaction: (id: string) => void;
  deleteTransactions: (ids: string[]) => void;
  clearAll: () => void;

  // Derived selectors (computed on access)
  totalIncome: () => number;
  totalExpenses: () => number;
  netBalance: () => number;
  transactionsByCategory: () => CategorySummary[];
  topSubcategories: (limit?: number) => SubcategorySummary[];
  monthlyTrend: () => MonthlyTrendPoint[];
}

/** Deduplication key: date (ISO day) + amount + note */
function dedupeKey(t: Transaction): string {
  const day = t.date instanceof Date ? t.date.toISOString().slice(0, 10) : String(t.date);
  return `${day}|${t.amount}|${t.note}`;
}

export const useTransactionStore = create<TransactionState>()(
  persist(
    (set, get) => ({
      transactions: [],

      /** Merge new transactions, skipping duplicates by date+amount+note. */
      addTransactions: (newTxns) => {
        set((state) => {
          const existingKeys = new Set(state.transactions.map(dedupeKey));
          const unique = newTxns.filter((t) => !existingKeys.has(dedupeKey(t)));
          return { transactions: [...state.transactions, ...unique] };
        });
      },

      deleteTransaction: (id) => {
        set((state) => ({
          transactions: state.transactions.filter((t) => t.id !== id),
        }));
      },

      deleteTransactions: (ids) => {
        const idSet = new Set(ids);
        set((state) => ({
          transactions: state.transactions.filter((t) => !idSet.has(t.id)),
        }));
      },

      clearAll: () => set({ transactions: [] }),

      totalIncome: () =>
        get().transactions
          .filter((t) => t.type === 'income')
          .reduce((sum, t) => sum + t.amount, 0),

      totalExpenses: () =>
        get().transactions
          .filter((t) => t.type === 'expense')
          .reduce((sum, t) => sum + t.amount, 0),

      netBalance: () => get().totalIncome() - get().totalExpenses(),

      /** Groups expense transactions by category and sums amounts. */
      transactionsByCategory: () => {
        const map = new Map<string, number>();
        for (const t of get().transactions) {
          if (t.type === 'expense') {
            map.set(t.category, (map.get(t.category) ?? 0) + t.amount);
          }
        }
        return Array.from(map.entries())
          .map(([category, total]) => ({ category, total }))
          .sort((a, b) => b.total - a.total);
      },

      /** Returns top N subcategories by total expense. */
      topSubcategories: (limit = 5) => {
        const map = new Map<string, { category: string; total: number }>();
        for (const t of get().transactions) {
          if (t.type === 'expense') {
            const key = t.subcategory || t.category;
            const existing = map.get(key);
            if (existing) {
              existing.total += t.amount;
            } else {
              map.set(key, { category: t.category, total: t.amount });
            }
          }
        }
        return Array.from(map.entries())
          .map(([subcategory, { category, total }]) => ({ subcategory, category, total }))
          .sort((a, b) => b.total - a.total)
          .slice(0, limit);
      },

      /** Aggregates income and expenses by month, sorted chronologically. */
      monthlyTrend: () => {
        const map = new Map<string, { income: number; expenses: number; date: Date }>();
        for (const t of get().transactions) {
          const date = t.date instanceof Date ? t.date : new Date(t.date);
          const key = toMonthKey(date);
          const existing = map.get(key);
          if (existing) {
            if (t.type === 'income') existing.income += t.amount;
            else existing.expenses += t.amount;
          } else {
            map.set(key, {
              income: t.type === 'income' ? t.amount : 0,
              expenses: t.type === 'expense' ? t.amount : 0,
              date,
            });
          }
        }
        return Array.from(map.entries())
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([monthKey, { income, expenses, date }]) => ({
            monthKey,
            month: formatMonthYear(date),
            income,
            expenses,
          }));
      },
    }),
    {
      name: 'finance-transactions',
      // Revive Date objects from JSON strings after hydration
      onRehydrateStorage: () => (state) => {
        if (state) {
          state.transactions = state.transactions.map((t) => ({
            ...t,
            date: new Date(t.date),
          }));
        }
      },
    }
  )
);
