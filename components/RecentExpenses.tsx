'use client';

import Link from 'next/link';
import { Expense, CATEGORY_COLORS, CATEGORY_ICONS } from '@/lib/types';
import { formatCurrency, formatDate } from '@/lib/utils';

interface Props {
  expenses: Expense[];
}

export default function RecentExpenses({ expenses }: Props) {
  const recent = expenses.slice(0, 5);

  return (
    <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
      <div className="flex items-center justify-between mb-5">
        <h3 className="text-base font-semibold text-gray-900">Recent Expenses</h3>
        <Link
          href="/expenses"
          className="text-sm text-indigo-600 hover:text-indigo-700 font-medium"
        >
          View all →
        </Link>
      </div>

      {recent.length === 0 ? (
        <div className="text-center py-8 text-gray-400">
          <span className="text-4xl block mb-2">📭</span>
          <p className="text-sm">No expenses yet</p>
        </div>
      ) : (
        <div className="space-y-3">
          {recent.map((expense) => (
            <div
              key={expense.id}
              className="flex items-center gap-3 p-3 rounded-xl hover:bg-gray-50 transition-colors"
            >
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center text-lg flex-shrink-0"
                style={{ backgroundColor: `${CATEGORY_COLORS[expense.category]}20` }}
              >
                {CATEGORY_ICONS[expense.category]}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900 truncate">
                  {expense.description}
                </p>
                <p className="text-xs text-gray-400">{formatDate(expense.date)}</p>
              </div>
              <div className="text-right flex-shrink-0">
                <p className="text-sm font-semibold text-gray-900">
                  {formatCurrency(expense.amount)}
                </p>
                <span
                  className="text-xs px-2 py-0.5 rounded-full font-medium"
                  style={{
                    backgroundColor: `${CATEGORY_COLORS[expense.category]}20`,
                    color: CATEGORY_COLORS[expense.category],
                  }}
                >
                  {expense.category}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
