'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { Expense, ExpenseFilters, Category } from '@/lib/types';
import { loadExpenses, saveExpenses } from '@/lib/storage';
import { generateId } from '@/lib/utils';
import { parseISO, isWithinInterval } from 'date-fns';

export function useExpenses() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [filters, setFilters] = useState<ExpenseFilters>({
    search: '',
    category: 'All',
    dateFrom: '',
    dateTo: '',
  });
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    setExpenses(loadExpenses());
    setIsLoaded(true);
  }, []);

  useEffect(() => {
    if (isLoaded) saveExpenses(expenses);
  }, [expenses, isLoaded]);

  const addExpense = useCallback((data: Omit<Expense, 'id' | 'createdAt'>) => {
    const expense: Expense = {
      ...data,
      id: generateId(),
      createdAt: new Date().toISOString(),
    };
    setExpenses((prev) => [expense, ...prev]);
  }, []);

  const updateExpense = useCallback((id: string, data: Omit<Expense, 'id' | 'createdAt'>) => {
    setExpenses((prev) =>
      prev.map((e) => (e.id === id ? { ...e, ...data } : e))
    );
  }, []);

  const deleteExpense = useCallback((id: string) => {
    setExpenses((prev) => prev.filter((e) => e.id !== id));
  }, []);

  const filteredExpenses = useMemo(() => {
    return expenses.filter((e) => {
      if (filters.search) {
        const q = filters.search.toLowerCase();
        if (
          !e.description.toLowerCase().includes(q) &&
          !e.category.toLowerCase().includes(q)
        ) {
          return false;
        }
      }
      if (filters.category !== 'All' && e.category !== filters.category) {
        return false;
      }
      if (filters.dateFrom || filters.dateTo) {
        try {
          const d = parseISO(e.date);
          const start = filters.dateFrom ? parseISO(filters.dateFrom) : new Date(0);
          const end = filters.dateTo ? parseISO(filters.dateTo) : new Date(8640000000000000);
          if (!isWithinInterval(d, { start, end })) return false;
        } catch {
          return false;
        }
      }
      return true;
    });
  }, [expenses, filters]);

  return {
    expenses,
    filteredExpenses,
    filters,
    setFilters,
    addExpense,
    updateExpense,
    deleteExpense,
    isLoaded,
  };
}
