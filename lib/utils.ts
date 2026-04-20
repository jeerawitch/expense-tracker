import { format, parseISO, startOfMonth, endOfMonth, isWithinInterval } from 'date-fns';
import { Expense, Category, CATEGORY_COLORS } from './types';

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
  }).format(amount);
}

export function formatDate(dateStr: string): string {
  try {
    return format(parseISO(dateStr), 'MMM d, yyyy');
  } catch {
    return dateStr;
  }
}

export function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function getTotalAmount(expenses: Expense[]): number {
  return expenses.reduce((sum, e) => sum + e.amount, 0);
}

export function getCurrentMonthExpenses(expenses: Expense[]): Expense[] {
  const now = new Date();
  const start = startOfMonth(now);
  const end = endOfMonth(now);
  return expenses.filter((e) => {
    try {
      const d = parseISO(e.date);
      return isWithinInterval(d, { start, end });
    } catch {
      return false;
    }
  });
}

export function getExpensesByCategory(expenses: Expense[]): Record<Category, number> {
  const result = {} as Record<Category, number>;
  for (const e of expenses) {
    result[e.category] = (result[e.category] || 0) + e.amount;
  }
  return result;
}

export function getTopCategory(expenses: Expense[]): Category | null {
  if (!expenses.length) return null;
  const byCategory = getExpensesByCategory(expenses);
  return (Object.entries(byCategory).sort(([, a], [, b]) => b - a)[0]?.[0] as Category) ?? null;
}

export function getMonthlyTotals(expenses: Expense[]): { month: string; total: number }[] {
  const map: Record<string, number> = {};
  for (const e of expenses) {
    try {
      const key = format(parseISO(e.date), 'MMM yyyy');
      map[key] = (map[key] || 0) + e.amount;
    } catch {
      // skip invalid dates
    }
  }
  return Object.entries(map)
    .map(([month, total]) => ({ month, total }))
    .sort((a, b) => {
      const da = new Date(a.month);
      const db = new Date(b.month);
      return da.getTime() - db.getTime();
    })
    .slice(-6);
}

export function getCategoryChartData(expenses: Expense[]) {
  const byCategory = getExpensesByCategory(expenses);
  return Object.entries(byCategory).map(([category, value]) => ({
    name: category,
    value,
    color: CATEGORY_COLORS[category as Category],
  }));
}

export function exportToCSV(expenses: Expense[]): void {
  const headers = ['Date', 'Description', 'Category', 'Amount'];
  const rows = expenses.map((e) => [
    e.date,
    `"${e.description.replace(/"/g, '""')}"`,
    e.category,
    e.amount.toFixed(2),
  ]);
  const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `expenses-${format(new Date(), 'yyyy-MM-dd')}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}
