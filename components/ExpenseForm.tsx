'use client';

import { useState, useEffect } from 'react';
import { Expense, CATEGORIES, Category } from '@/lib/types';

interface Props {
  expense?: Expense | null;
  onSubmit: (data: Omit<Expense, 'id' | 'createdAt'>) => void;
  onCancel: () => void;
}

interface FormErrors {
  description?: string;
  amount?: string;
  date?: string;
  category?: string;
}

export default function ExpenseForm({ expense, onSubmit, onCancel }: Props) {
  const today = new Date().toISOString().split('T')[0];

  const [form, setForm] = useState({
    description: expense?.description ?? '',
    amount: expense?.amount?.toString() ?? '',
    date: expense?.date ?? today,
    category: expense?.category ?? ('' as Category | ''),
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (expense) {
      setForm({
        description: expense.description,
        amount: expense.amount.toString(),
        date: expense.date,
        category: expense.category,
      });
    }
  }, [expense]);

  function validate(): FormErrors {
    const e: FormErrors = {};
    if (!form.description.trim()) e.description = 'Description is required';
    else if (form.description.trim().length < 2) e.description = 'Must be at least 2 characters';
    if (!form.amount) e.amount = 'Amount is required';
    else if (isNaN(Number(form.amount)) || Number(form.amount) <= 0)
      e.amount = 'Must be a positive number';
    if (!form.date) e.date = 'Date is required';
    if (!form.category) e.category = 'Please select a category';
    return e;
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitted(true);
    const errs = validate();
    if (Object.keys(errs).length > 0) { setErrors(errs); return; }
    onSubmit({
      description: form.description.trim(),
      amount: parseFloat(Number(form.amount).toFixed(2)),
      date: form.date,
      category: form.category as Category,
    });
  }

  function field(key: keyof typeof form, value: string) {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (submitted) {
      const errs = validate();
      setErrors(errs);
    }
  }

  const inputClass = (err?: string) =>
    `w-full px-4 py-2.5 rounded-xl border text-sm transition-colors focus:outline-none focus:ring-2 ${
      err
        ? 'border-red-300 focus:ring-red-200 bg-red-50'
        : 'border-gray-200 focus:ring-indigo-200 focus:border-indigo-400 bg-white'
    }`;

  return (
    <form onSubmit={handleSubmit} className="space-y-5" noValidate>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1.5">Description</label>
        <input
          type="text"
          value={form.description}
          onChange={(e) => field('description', e.target.value)}
          placeholder="e.g. Grocery shopping"
          className={inputClass(errors.description)}
        />
        {errors.description && (
          <p className="mt-1 text-xs text-red-500">{errors.description}</p>
        )}
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">Amount ($)</label>
          <input
            type="number"
            step="0.01"
            min="0.01"
            value={form.amount}
            onChange={(e) => field('amount', e.target.value)}
            placeholder="0.00"
            className={inputClass(errors.amount)}
          />
          {errors.amount && (
            <p className="mt-1 text-xs text-red-500">{errors.amount}</p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">Date</label>
          <input
            type="date"
            value={form.date}
            max={today}
            onChange={(e) => field('date', e.target.value)}
            className={inputClass(errors.date)}
          />
          {errors.date && (
            <p className="mt-1 text-xs text-red-500">{errors.date}</p>
          )}
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1.5">Category</label>
        <select
          value={form.category}
          onChange={(e) => field('category', e.target.value)}
          className={inputClass(errors.category)}
        >
          <option value="">Select a category…</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        {errors.category && (
          <p className="mt-1 text-xs text-red-500">{errors.category}</p>
        )}
      </div>

      <div className="flex gap-3 pt-2">
        <button
          type="button"
          onClick={onCancel}
          className="flex-1 px-4 py-2.5 rounded-xl border border-gray-200 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
        >
          Cancel
        </button>
        <button
          type="submit"
          className="flex-1 px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 transition-colors shadow-sm"
        >
          {expense ? 'Save Changes' : 'Add Expense'}
        </button>
      </div>
    </form>
  );
}
