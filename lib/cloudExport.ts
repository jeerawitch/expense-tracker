import { Expense, CATEGORIES, Category } from './types';
import { format, addDays, addWeeks, addMonths, subDays } from 'date-fns';

// ─── Types ────────────────────────────────────────────────────

export type ExportTemplate =
  | 'full-export'
  | 'tax-report'
  | 'monthly-summary'
  | 'category-analysis'
  | 'recent-30';

export type CloudDestination =
  | 'download'
  | 'email'
  | 'google-sheets'
  | 'dropbox'
  | 'onedrive'
  | 'notion'
  | 'airtable';

export type ExportFormat = 'csv' | 'json' | 'pdf' | 'xlsx';
export type ExportStatus = 'delivered' | 'failed' | 'pending' | 'processing';
export type RecurringInterval = 'daily' | 'weekly' | 'monthly';

export interface ExportRecord {
  id: string;
  timestamp: string;
  template: ExportTemplate;
  destination: CloudDestination;
  format: ExportFormat;
  recordCount: number;
  totalAmount: number;
  status: ExportStatus;
  filename: string;
  destinationDetail?: string;
}

export interface ScheduledExport {
  id: string;
  enabled: boolean;
  interval: RecurringInterval;
  template: ExportTemplate;
  destination: CloudDestination;
  format: ExportFormat;
  nextRun: string;
  lastRun?: string;
  lastStatus?: ExportStatus;
  destinationDetail?: string;
}

export interface ShareLink {
  id: string;
  url: string;
  template: ExportTemplate;
  createdAt: string;
  expiresAt?: string;
  passwordProtected: boolean;
  accessCount: number;
}

export interface ConnectionState {
  googleSheets: boolean;
  dropbox: boolean;
  onedrive: boolean;
  notion: boolean;
  airtable: boolean;
}

// ─── Template metadata ────────────────────────────────────────

export const TEMPLATE_META: Record<ExportTemplate, {
  label: string;
  icon: string;
  description: string;
  color: string;
  tagline: string;
}> = {
  'full-export': {
    label: 'Full Export',
    icon: '📦',
    description: 'All expense records, every field, complete history.',
    color: 'indigo',
    tagline: 'Complete dataset',
  },
  'tax-report': {
    label: 'Tax Report',
    icon: '🧾',
    description: 'Organized by category for tax filing. Includes totals per category and year-end summary.',
    color: 'emerald',
    tagline: 'Ready for accountants',
  },
  'monthly-summary': {
    label: 'Monthly Summary',
    icon: '📅',
    description: 'Month-by-month breakdown with trend comparison and delta indicators.',
    color: 'blue',
    tagline: 'Trend analysis',
  },
  'category-analysis': {
    label: 'Category Analysis',
    icon: '🎯',
    description: 'Deep dive into spending by category with percentage breakdowns and averages.',
    color: 'violet',
    tagline: 'Spending patterns',
  },
  'recent-30': {
    label: 'Last 30 Days',
    icon: '⚡',
    description: 'Quick snapshot of the most recent 30 days of activity.',
    color: 'orange',
    tagline: 'Quick snapshot',
  },
};

export const DESTINATION_META: Record<CloudDestination, {
  label: string;
  icon: string;
  color: string;
  description: string;
}> = {
  download: { label: 'Download', icon: '⬇', color: 'gray', description: 'Save to device' },
  email: { label: 'Email', icon: '✉️', color: 'blue', description: 'Send to inbox' },
  'google-sheets': { label: 'Google Sheets', icon: '📊', color: 'emerald', description: 'Push to spreadsheet' },
  dropbox: { label: 'Dropbox', icon: '📦', color: 'blue', description: 'Save to Dropbox' },
  onedrive: { label: 'OneDrive', icon: '☁️', color: 'sky', description: 'Save to OneDrive' },
  notion: { label: 'Notion', icon: '📓', color: 'gray', description: 'Push to database' },
  airtable: { label: 'Airtable', icon: '🗄️', color: 'teal', description: 'Sync to base' },
};

// ─── Template filters ─────────────────────────────────────────

export function applyTemplate(expenses: Expense[], template: ExportTemplate): Expense[] {
  const now = new Date();
  switch (template) {
    case 'full-export':
      return [...expenses];
    case 'tax-report':
      return expenses.filter((e) => e.date.startsWith(String(now.getFullYear())));
    case 'monthly-summary':
      return expenses.filter((e) => {
        const d = new Date(e.date);
        const diff = (now.getFullYear() - d.getFullYear()) * 12 + now.getMonth() - d.getMonth();
        return diff <= 5;
      });
    case 'category-analysis':
      return [...expenses].sort((a, b) => a.category.localeCompare(b.category));
    case 'recent-30':
      const cutoff = subDays(now, 30).toISOString().split('T')[0];
      return expenses.filter((e) => e.date >= cutoff);
  }
}

// ─── Storage ──────────────────────────────────────────────────

const HISTORY_KEY   = 'expense-export-history';
const SCHEDULES_KEY = 'expense-schedules';
const SHARES_KEY    = 'expense-shares';
const CONNECTIONS_KEY = 'expense-connections';

export function loadHistory(): ExportRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    return raw ? JSON.parse(raw) : seedHistory();
  } catch { return []; }
}

export function saveHistory(records: ExportRecord[]): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(HISTORY_KEY, JSON.stringify(records));
}

export function loadSchedules(): ScheduledExport[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(SCHEDULES_KEY);
    return raw ? JSON.parse(raw) : seedSchedules();
  } catch { return []; }
}

export function saveSchedules(schedules: ScheduledExport[]): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(SCHEDULES_KEY, JSON.stringify(schedules));
}

export function loadShares(): ShareLink[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(SHARES_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch { return []; }
}

export function saveShares(shares: ShareLink[]): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(SHARES_KEY, JSON.stringify(shares));
}

export function loadConnections(): ConnectionState {
  if (typeof window === 'undefined') return defaultConnections();
  try {
    const raw = localStorage.getItem(CONNECTIONS_KEY);
    return raw ? JSON.parse(raw) : defaultConnections();
  } catch { return defaultConnections(); }
}

export function saveConnections(c: ConnectionState): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(CONNECTIONS_KEY, JSON.stringify(c));
}

function defaultConnections(): ConnectionState {
  return { googleSheets: false, dropbox: false, onedrive: false, notion: false, airtable: false };
}

// ─── Seed data ────────────────────────────────────────────────

function seedHistory(): ExportRecord[] {
  const now = new Date();
  const ago = (h: number) => new Date(now.getTime() - h * 3600 * 1000).toISOString();
  const records: ExportRecord[] = [
    { id: 'h1', timestamp: ago(2),   template: 'monthly-summary',   destination: 'email',         format: 'pdf',  recordCount: 28, totalAmount: 1842.5,  status: 'delivered', filename: 'monthly-summary',   destinationDetail: 'me@example.com' },
    { id: 'h2', timestamp: ago(26),  template: 'full-export',       destination: 'google-sheets', format: 'xlsx', recordCount: 47, totalAmount: 3214.8,  status: 'delivered', filename: 'full-export' },
    { id: 'h3', timestamp: ago(50),  template: 'tax-report',        destination: 'download',      format: 'pdf',  recordCount: 47, totalAmount: 3214.8,  status: 'delivered', filename: 'tax-report-2024' },
    { id: 'h4', timestamp: ago(74),  template: 'category-analysis', destination: 'dropbox',       format: 'csv',  recordCount: 47, totalAmount: 3214.8,  status: 'failed',    filename: 'category-analysis', destinationDetail: '/ExpenseFlow' },
    { id: 'h5', timestamp: ago(120), template: 'recent-30',         destination: 'email',         format: 'csv',  recordCount: 12, totalAmount: 711.52,  status: 'delivered', filename: 'recent-30',         destinationDetail: 'me@example.com' },
    { id: 'h6', timestamp: ago(170), template: 'full-export',       destination: 'download',      format: 'json', recordCount: 34, totalAmount: 2100.0,  status: 'delivered', filename: 'full-export' },
  ];
  saveHistory(records);
  return records;
}

function seedSchedules(): ScheduledExport[] {
  const schedules: ScheduledExport[] = [
    {
      id: 's1',
      enabled: true,
      interval: 'monthly',
      template: 'monthly-summary',
      destination: 'email',
      format: 'pdf',
      nextRun: addMonths(new Date(), 1).toISOString(),
      lastRun: subDays(new Date(), 2).toISOString(),
      lastStatus: 'delivered',
      destinationDetail: 'me@example.com',
    },
  ];
  saveSchedules(schedules);
  return schedules;
}

export function makeNextRun(interval: RecurringInterval): string {
  const now = new Date();
  if (interval === 'daily')   return addDays(now, 1).toISOString();
  if (interval === 'weekly')  return addWeeks(now, 1).toISOString();
  return addMonths(now, 1).toISOString();
}

export function generateShareId(): string {
  return Math.random().toString(36).slice(2, 10);
}

export function makeShareUrl(id: string): string {
  return `https://expenseflow.app/share/${id}`;
}
