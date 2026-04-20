'use client';

import { useState } from 'react';
import { useExpenses } from '@/hooks/useExpenses';
import ExpenseFiltersBar from '@/components/ExpenseFilters';
import ExpenseList from '@/components/ExpenseList';
import Modal from '@/components/Modal';
import ExpenseForm from '@/components/ExpenseForm';
import ExportModal from '@/components/ExportModal';
import { Expense } from '@/lib/types';
import { formatCurrency, getTotalAmount } from '@/lib/utils';

export default function ExpensesPage() {
  const {
    expenses,
    filteredExpenses,
    filters,
    setFilters,
    addExpense,
    updateExpense,
    deleteExpense,
    isLoaded,
  } = useExpenses();

  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [showExport, setShowExport] = useState(false);

  function handleAdd(data: Omit<Expense, 'id' | 'createdAt'>) {
    addExpense(data);
    setShowForm(false);
  }

  function handleEdit(data: Omit<Expense, 'id' | 'createdAt'>) {
    if (editingExpense) {
      updateExpense(editingExpense.id, data);
      setEditingExpense(null);
    }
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
          <h1 className="text-2xl font-bold text-gray-900">Expenses</h1>
          <p className="text-gray-500 text-sm mt-1">
            {filteredExpenses.length} expense{filteredExpenses.length !== 1 ? 's' : ''} &middot;{' '}
            <span className="font-medium text-gray-700">
              {formatCurrency(getTotalAmount(filteredExpenses))}
            </span>{' '}
            total
          </p>
        </div>
        <button
          onClick={() => setShowExport(true)}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-gray-200 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
        >
          <span>⬇</span>
          <span className="hidden sm:inline">Export</span>
        </button>
      </div>

      <ExpenseFiltersBar
        filters={filters}
        onChange={setFilters}
        onExport={() => setShowExport(true)}
        onAddNew={() => setShowForm(true)}
        total={filteredExpenses.length}
      />

      <ExpenseList
        expenses={filteredExpenses}
        onEdit={(e) => setEditingExpense(e)}
        onDelete={deleteExpense}
      />

      <Modal isOpen={showForm} onClose={() => setShowForm(false)} title="Add New Expense">
        <ExpenseForm onSubmit={handleAdd} onCancel={() => setShowForm(false)} />
      </Modal>

      <Modal
        isOpen={!!editingExpense}
        onClose={() => setEditingExpense(null)}
        title="Edit Expense"
      >
        <ExpenseForm
          expense={editingExpense}
          onSubmit={handleEdit}
          onCancel={() => setEditingExpense(null)}
        />
      </Modal>

      <ExportModal
        isOpen={showExport}
        onClose={() => setShowExport(false)}
        expenses={expenses}
      />
    </div>
  );
}
