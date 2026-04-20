import { Expense } from './types';

const KEY = 'expense-tracker-data';

export function loadExpenses(): Expense[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Expense[]) : getSeedData();
  } catch {
    return [];
  }
}

export function saveExpenses(expenses: Expense[]): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(KEY, JSON.stringify(expenses));
}

function getSeedData(): Expense[] {
  const today = new Date();
  const fmt = (d: Date) => d.toISOString().split('T')[0];
  const ago = (days: number) => {
    const d = new Date(today);
    d.setDate(d.getDate() - days);
    return fmt(d);
  };

  const seed: Expense[] = [
    { id: '1', date: ago(1), amount: 45.5, category: 'Food', description: 'Grocery shopping', createdAt: new Date().toISOString() },
    { id: '2', date: ago(2), amount: 32.0, category: 'Transportation', description: 'Uber rides', createdAt: new Date().toISOString() },
    { id: '3', date: ago(3), amount: 120.0, category: 'Bills', description: 'Electric bill', createdAt: new Date().toISOString() },
    { id: '4', date: ago(4), amount: 18.99, category: 'Entertainment', description: 'Netflix subscription', createdAt: new Date().toISOString() },
    { id: '5', date: ago(5), amount: 85.0, category: 'Shopping', description: 'New shirt and jeans', createdAt: new Date().toISOString() },
    { id: '6', date: ago(6), amount: 22.75, category: 'Food', description: 'Lunch with friends', createdAt: new Date().toISOString() },
    { id: '7', date: ago(8), amount: 55.0, category: 'Bills', description: 'Internet bill', createdAt: new Date().toISOString() },
    { id: '8', date: ago(10), amount: 14.99, category: 'Entertainment', description: 'Spotify subscription', createdAt: new Date().toISOString() },
    { id: '9', date: ago(12), amount: 67.3, category: 'Food', description: 'Restaurant dinner', createdAt: new Date().toISOString() },
    { id: '10', date: ago(15), amount: 40.0, category: 'Transportation', description: 'Gas station', createdAt: new Date().toISOString() },
    { id: '11', date: ago(20), amount: 200.0, category: 'Shopping', description: 'Amazon order', createdAt: new Date().toISOString() },
    { id: '12', date: ago(25), amount: 9.99, category: 'Other', description: 'App subscription', createdAt: new Date().toISOString() },
  ];
  saveExpenses(seed);
  return seed;
}
