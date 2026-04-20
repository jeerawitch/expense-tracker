'use client';

import { ExpenseFilters, CATEGORIES, Category } from '@/lib/types';

interface Props {
  filters: ExpenseFilters;
  onChange: (filters: ExpenseFilters) => void;
  onExport: () => void;
  onAddNew: () => void;
  total: number;
}

export default function ExpenseFiltersBar({
  filters,
  onChange,
  onExport,
  onAddNew,
  total,
}: Props) {
  function set(partial: Partial<ExpenseFilters>) {
    onChange({ ...filters, ...partial });
  }

  const inputClass =
    'px-3 py-2 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200 focus:border-indigo-400 bg-white transition-colors';

  return (
    <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex-1 min-w-[200px]">
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">🔍</span>
            <input
              type="text"
              value={filters.search}
              onChange={(e) => set({ search: e.target.value })}
              placeholder="Search expenses…"
              className="w-full pl-9 pr-4 py-2 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200 focus:border-indigo-400 bg-white"
            />
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={onExport}
            className="flex items-center gap-2 px-4 py-2 rounded-xl border border-gray-200 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
          >
            <span>⬇️</span>
            <span className="hidden sm:inline">Export CSV</span>
          </button>
          <button
            onClick={onAddNew}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 transition-colors shadow-sm"
          >
            <span>+</span>
            <span>Add Expense</span>
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <select
          value={filters.category}
          onChange={(e) => set({ category: e.target.value as Category | 'All' })}
          className={inputClass}
        >
          <option value="All">All Categories</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>

        <div className="flex items-center gap-2">
          <input
            type="date"
            value={filters.dateFrom}
            onChange={(e) => set({ dateFrom: e.target.value })}
            className={inputClass}
          />
          <span className="text-gray-400 text-sm">to</span>
          <input
            type="date"
            value={filters.dateTo}
            onChange={(e) => set({ dateTo: e.target.value })}
            className={inputClass}
          />
        </div>

        {(filters.search || filters.category !== 'All' || filters.dateFrom || filters.dateTo) && (
          <button
            onClick={() => onChange({ search: '', category: 'All', dateFrom: '', dateTo: '' })}
            className="px-3 py-2 rounded-xl text-sm text-red-500 hover:bg-red-50 border border-red-200 transition-colors"
          >
            Clear filters
          </button>
        )}
      </div>

      <p className="text-xs text-gray-400">{total} result{total !== 1 ? 's' : ''} found</p>
    </div>
  );
}
