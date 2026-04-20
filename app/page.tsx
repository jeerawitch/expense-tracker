'use client';

import { useState } from 'react';
import { useExpenses } from '@/hooks/useExpenses';
import SummaryCards from '@/components/SummaryCards';
import SpendingChart from '@/components/SpendingChart';
import RecentExpenses from '@/components/RecentExpenses';
import CategoryBreakdown from '@/components/CategoryBreakdown';
import Modal from '@/components/Modal';
import ExpenseForm from '@/components/ExpenseForm';
import ExportModal from '@/components/ExportModal';
import { Expense } from '@/lib/types';

export default function DashboardPage() {
  const { expenses, addExpense, isLoaded } = useExpenses();
  const [showForm, setShowForm] = useState(false);
  const [showExport, setShowExport] = useState(false);

  function handleAdd(data: Omit<Expense, 'id' | 'createdAt'>) {
    addExpense(data);
    setShowForm(false);
  }

  if (!isLoaded) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-500 text-sm">Loading your expenses…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-gray-500 text-sm mt-1">Your financial overview at a glance</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowExport(true)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-gray-200 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
          >
            <span>⬇</span>
            <span className="hidden sm:inline">Export</span>
          </button>
          <button
            onClick={() => setShowForm(true)}
            className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 text-white rounded-xl text-sm font-medium hover:bg-indigo-700 transition-colors shadow-sm"
          >
            <span>+</span>
            <span>Add Expense</span>
          </button>
        </div>
      </div>

      <SummaryCards expenses={expenses} />
      <SpendingChart expenses={expenses} />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <RecentExpenses expenses={expenses} />
        <CategoryBreakdown expenses={expenses} />
      </div>

      <Modal isOpen={showForm} onClose={() => setShowForm(false)} title="Add New Expense">
        <ExpenseForm onSubmit={handleAdd} onCancel={() => setShowForm(false)} />
      </Modal>

      <ExportModal
        isOpen={showExport}
        onClose={() => setShowExport(false)}
        expenses={expenses}
      />
    </div>
  );
}
