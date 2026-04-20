'use client';

import { Expense } from '@/lib/types';
import { formatCurrency, getTotalAmount, getCurrentMonthExpenses, getTopCategory } from '@/lib/utils';

interface Props {
  expenses: Expense[];
}

export default function SummaryCards({ expenses }: Props) {
  const total = getTotalAmount(expenses);
  const monthlyExpenses = getCurrentMonthExpenses(expenses);
  const monthlyTotal = getTotalAmount(monthlyExpenses);
  const topCategory = getTopCategory(expenses);
  const avgExpense = expenses.length ? total / expenses.length : 0;

  const cards = [
    {
      title: 'Total Spending',
      value: formatCurrency(total),
      sub: `${expenses.length} expense${expenses.length !== 1 ? 's' : ''}`,
      icon: '💸',
      gradient: 'from-indigo-500 to-purple-600',
    },
    {
      title: 'This Month',
      value: formatCurrency(monthlyTotal),
      sub: `${monthlyExpenses.length} this month`,
      icon: '📅',
      gradient: 'from-blue-500 to-cyan-500',
    },
    {
      title: 'Top Category',
      value: topCategory ?? '—',
      sub: topCategory ? formatCurrency(
        expenses.filter((e) => e.category === topCategory).reduce((s, e) => s + e.amount, 0)
      ) : 'No data',
      icon: '🏆',
      gradient: 'from-orange-400 to-pink-500',
    },
    {
      title: 'Avg per Expense',
      value: formatCurrency(avgExpense),
      sub: 'average transaction',
      icon: '📈',
      gradient: 'from-emerald-400 to-teal-500',
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {cards.map((card) => (
        <div
          key={card.title}
          className={`bg-gradient-to-br ${card.gradient} rounded-2xl p-5 text-white shadow-lg`}
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm font-medium opacity-90">{card.title}</span>
            <span className="text-2xl">{card.icon}</span>
          </div>
          <div className="text-2xl font-bold mb-1 truncate">{card.value}</div>
          <div className="text-xs opacity-80">{card.sub}</div>
        </div>
      ))}
    </div>
  );
}
