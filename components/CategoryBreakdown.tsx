'use client';

import { Expense, CATEGORIES, CATEGORY_COLORS, CATEGORY_ICONS } from '@/lib/types';
import { formatCurrency, getExpensesByCategory, getTotalAmount } from '@/lib/utils';

interface Props {
  expenses: Expense[];
}

export default function CategoryBreakdown({ expenses }: Props) {
  const byCategory = getExpensesByCategory(expenses);
  const total = getTotalAmount(expenses);

  const sorted = CATEGORIES.filter((c) => byCategory[c]).sort(
    (a, b) => (byCategory[b] || 0) - (byCategory[a] || 0)
  );

  return (
    <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
      <h3 className="text-base font-semibold text-gray-900 mb-5">Category Breakdown</h3>

      {sorted.length === 0 ? (
        <div className="text-center py-8 text-gray-400">
          <span className="text-4xl block mb-2">📊</span>
          <p className="text-sm">No data yet</p>
        </div>
      ) : (
        <div className="space-y-4">
          {sorted.map((category) => {
            const amount = byCategory[category] || 0;
            const pct = total > 0 ? (amount / total) * 100 : 0;
            return (
              <div key={category}>
                <div className="flex items-center justify-between mb-1.5">
                  <div className="flex items-center gap-2">
                    <span className="text-base">{CATEGORY_ICONS[category]}</span>
                    <span className="text-sm font-medium text-gray-700">{category}</span>
                  </div>
                  <div className="text-right">
                    <span className="text-sm font-semibold text-gray-900">
                      {formatCurrency(amount)}
                    </span>
                    <span className="text-xs text-gray-400 ml-2">{pct.toFixed(0)}%</span>
                  </div>
                </div>
                <div className="w-full bg-gray-100 rounded-full h-2">
                  <div
                    className="h-2 rounded-full transition-all duration-500"
                    style={{
                      width: `${pct}%`,
                      backgroundColor: CATEGORY_COLORS[category],
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
