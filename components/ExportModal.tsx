'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import { format } from 'date-fns';
import { Expense, CATEGORIES, Category, CATEGORY_COLORS, CATEGORY_ICONS } from '@/lib/types';
import { formatCurrency, formatDate, getTotalAmount } from '@/lib/utils';
import { ExportFormat, ExportOptions, filterForExport, exportCSV, exportJSON, exportPDF } from '@/lib/exporters';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  expenses: Expense[];
}

const FORMAT_META: Record<ExportFormat, { label: string; icon: string; ext: string; desc: string; color: string }> = {
  csv: {
    label: 'CSV',
    icon: '📊',
    ext: '.csv',
    desc: 'Spreadsheet-compatible. Opens in Excel, Google Sheets, Numbers.',
    color: 'emerald',
  },
  json: {
    label: 'JSON',
    icon: '{ }',
    ext: '.json',
    desc: 'Structured data format. Ideal for developers and data pipelines.',
    color: 'blue',
  },
  pdf: {
    label: 'PDF',
    icon: '📄',
    ext: '.pdf',
    desc: 'Formatted report with summary. Ready to print or share.',
    color: 'rose',
  },
};

const COLOR_CLASSES: Record<string, { border: string; bg: string; text: string; ring: string }> = {
  emerald: { border: 'border-emerald-400', bg: 'bg-emerald-50', text: 'text-emerald-700', ring: 'ring-emerald-200' },
  blue: { border: 'border-blue-400', bg: 'bg-blue-50', text: 'text-blue-700', ring: 'ring-blue-200' },
  rose: { border: 'border-rose-400', bg: 'bg-rose-50', text: 'text-rose-700', ring: 'ring-rose-200' },
};

type ExportStep = 'idle' | 'exporting' | 'done' | 'error';

export default function ExportModal({ isOpen, onClose, expenses }: Props) {
  const today = format(new Date(), 'yyyy-MM-dd');

  const [format_,  setFormat] = useState<ExportFormat>('csv');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo,   setDateTo]   = useState('');
  const [selectedCategories, setSelectedCategories] = useState<Category[]>([...CATEGORIES]);
  const [filename, setFilename] = useState(`expenses-${today}`);
  const [step,     setStep]     = useState<ExportStep>('idle');
  const [errorMsg, setErrorMsg] = useState('');
  const [previewPage, setPreviewPage] = useState(0);

  const PREVIEW_PAGE_SIZE = 5;

  // Reset state when modal opens
  useEffect(() => {
    if (isOpen) {
      setFormat('csv');
      setDateFrom('');
      setDateTo('');
      setSelectedCategories([...CATEGORIES]);
      setFilename(`expenses-${today}`);
      setStep('idle');
      setErrorMsg('');
      setPreviewPage(0);
    }
  }, [isOpen, today]);

  // Close on Escape
  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    if (isOpen) document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [isOpen, onClose]);

  const filtered = useMemo(() =>
    filterForExport(expenses, { dateFrom, dateTo, categories: selectedCategories }),
    [expenses, dateFrom, dateTo, selectedCategories]
  );

  const totalPages = Math.ceil(filtered.length / PREVIEW_PAGE_SIZE);
  const previewSlice = filtered.slice(
    previewPage * PREVIEW_PAGE_SIZE,
    (previewPage + 1) * PREVIEW_PAGE_SIZE
  );

  function toggleCategory(cat: Category) {
    setSelectedCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
    setPreviewPage(0);
  }

  function toggleAllCategories() {
    setSelectedCategories((prev) =>
      prev.length === CATEGORIES.length ? [] : [...CATEGORIES]
    );
    setPreviewPage(0);
  }

  const handleExport = useCallback(async () => {
    if (!filtered.length) return;
    setStep('exporting');
    setErrorMsg('');
    try {
      const name = filename.trim() || `expenses-${today}`;
      await new Promise((r) => setTimeout(r, 400)); // brief delay for UX feedback
      if (format_ === 'csv') exportCSV(filtered, name);
      else if (format_ === 'json') exportJSON(filtered, name);
      else await exportPDF(filtered, name);
      setStep('done');
      setTimeout(() => setStep('idle'), 2500);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Export failed');
      setStep('error');
    }
  }, [filtered, filename, format_, today]);

  if (!isOpen) return null;

  const meta = FORMAT_META[format_];
  const colors = COLOR_CLASSES[meta.color];
  const total = getTotalAmount(filtered);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
      onClick={(e) => { if (e.currentTarget === e.target) onClose(); }}
    >
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden">

        {/* ── Header ──────────────────────────────────────── */}
        <div className="flex items-center justify-between px-7 py-5 border-b border-gray-100 flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center text-white text-lg">
              ⬇
            </div>
            <div>
              <h2 className="text-lg font-semibold text-gray-900">Export Data</h2>
              <p className="text-xs text-gray-400 mt-0.5">Choose format, filter, and download your expense records</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-xl text-gray-400 hover:text-gray-600 hover:bg-gray-100 flex items-center justify-center transition-colors text-lg"
          >
            ✕
          </button>
        </div>

        {/* ── Scrollable body ─────────────────────────────── */}
        <div className="flex-1 overflow-y-auto">
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.4fr] divide-y lg:divide-y-0 lg:divide-x divide-gray-100">

            {/* ── LEFT: Controls ──────────────────────────── */}
            <div className="p-7 space-y-7">

              {/* Step 1: Format */}
              <section>
                <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-3">
                  1 · Export Format
                </h3>
                <div className="grid grid-cols-3 gap-3">
                  {(Object.entries(FORMAT_META) as [ExportFormat, typeof FORMAT_META['csv']][]).map(([fmt, m]) => {
                    const c = COLOR_CLASSES[m.color];
                    const active = format_ === fmt;
                    return (
                      <button
                        key={fmt}
                        onClick={() => setFormat(fmt)}
                        className={`relative flex flex-col items-center gap-1.5 p-4 rounded-2xl border-2 text-center transition-all ${
                          active
                            ? `${c.border} ${c.bg} ring-4 ${c.ring}`
                            : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                        }`}
                      >
                        {active && (
                          <span className={`absolute top-2 right-2 w-4 h-4 rounded-full ${c.bg} border ${c.border} flex items-center justify-center`}>
                            <span className={`w-2 h-2 rounded-full bg-current ${c.text}`} />
                          </span>
                        )}
                        <span className="text-2xl">{m.icon}</span>
                        <span className={`text-sm font-bold ${active ? c.text : 'text-gray-700'}`}>
                          {m.label}
                        </span>
                        <span className="text-xs text-gray-400 leading-snug">{m.ext}</span>
                      </button>
                    );
                  })}
                </div>
                <p className="mt-3 text-xs text-gray-400 leading-relaxed bg-gray-50 rounded-xl px-4 py-2.5">
                  {meta.desc}
                </p>
              </section>

              {/* Step 2: Date range */}
              <section>
                <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-3">
                  2 · Date Range
                </h3>
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { label: 'From', value: dateFrom, onChange: (v: string) => { setDateFrom(v); setPreviewPage(0); } },
                    { label: 'To',   value: dateTo,   onChange: (v: string) => { setDateTo(v);   setPreviewPage(0); } },
                  ].map(({ label, value, onChange }) => (
                    <div key={label}>
                      <label className="block text-xs text-gray-500 mb-1 font-medium">{label}</label>
                      <input
                        type="date"
                        value={value}
                        onChange={(e) => onChange(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200 focus:border-indigo-400 bg-white"
                      />
                    </div>
                  ))}
                </div>
                {(dateFrom || dateTo) && (
                  <button
                    onClick={() => { setDateFrom(''); setDateTo(''); setPreviewPage(0); }}
                    className="mt-2 text-xs text-indigo-500 hover:text-indigo-700"
                  >
                    Clear date filter
                  </button>
                )}
              </section>

              {/* Step 3: Categories */}
              <section>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-widest">
                    3 · Categories
                  </h3>
                  <button
                    onClick={toggleAllCategories}
                    className="text-xs text-indigo-500 hover:text-indigo-700 font-medium"
                  >
                    {selectedCategories.length === CATEGORIES.length ? 'Deselect all' : 'Select all'}
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {CATEGORIES.map((cat) => {
                    const active = selectedCategories.includes(cat);
                    const color = CATEGORY_COLORS[cat];
                    return (
                      <button
                        key={cat}
                        onClick={() => toggleCategory(cat)}
                        className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-sm transition-all ${
                          active ? 'border-transparent' : 'border-gray-200 opacity-50 hover:opacity-70'
                        }`}
                        style={active ? { backgroundColor: `${color}18`, borderColor: `${color}60` } : {}}
                      >
                        <span
                          className="w-4 h-4 rounded flex items-center justify-center text-xs flex-shrink-0 border"
                          style={active
                            ? { backgroundColor: color, borderColor: color, color: '#fff' }
                            : { borderColor: '#d1d5db' }
                          }
                        >
                          {active ? '✓' : ''}
                        </span>
                        <span className="text-sm">{CATEGORY_ICONS[cat]}</span>
                        <span className="font-medium text-gray-700 text-xs truncate">{cat}</span>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Step 4: Filename */}
              <section>
                <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-3">
                  4 · File Name
                </h3>
                <div className="flex items-center gap-0">
                  <input
                    type="text"
                    value={filename}
                    onChange={(e) => setFilename(e.target.value)}
                    placeholder={`expenses-${today}`}
                    className="flex-1 px-4 py-2.5 rounded-l-xl border border-r-0 border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200 focus:border-indigo-400 bg-white"
                  />
                  <span className="px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-r-xl text-sm text-gray-500 font-mono">
                    {FORMAT_META[format_].ext}
                  </span>
                </div>
              </section>
            </div>

            {/* ── RIGHT: Preview ──────────────────────────── */}
            <div className="p-7 flex flex-col gap-5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-widest">
                  Preview
                </h3>
                <span className="text-xs text-gray-400">
                  {filtered.length} record{filtered.length !== 1 ? 's' : ''} matched
                </span>
              </div>

              {filtered.length === 0 ? (
                <div className="flex-1 flex flex-col items-center justify-center py-16 text-gray-400">
                  <span className="text-5xl mb-3">🔍</span>
                  <p className="text-sm font-medium">No records match your filters</p>
                  <p className="text-xs mt-1">Try adjusting the date range or categories</p>
                </div>
              ) : (
                <>
                  {/* Preview table */}
                  <div className="rounded-2xl border border-gray-100 overflow-hidden">
                    <table className="w-full text-xs">
                      <thead>
                        <tr className="bg-gray-50 border-b border-gray-100">
                          <th className="text-left px-4 py-3 font-semibold text-gray-500">Date</th>
                          <th className="text-left px-4 py-3 font-semibold text-gray-500">Description</th>
                          <th className="text-left px-4 py-3 font-semibold text-gray-500">Category</th>
                          <th className="text-right px-4 py-3 font-semibold text-gray-500">Amount</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-50">
                        {previewSlice.map((e) => (
                          <tr key={e.id} className="hover:bg-gray-50/50 transition-colors">
                            <td className="px-4 py-2.5 text-gray-500 whitespace-nowrap">
                              {formatDate(e.date)}
                            </td>
                            <td className="px-4 py-2.5 text-gray-800 max-w-[140px] truncate">
                              {e.description}
                            </td>
                            <td className="px-4 py-2.5">
                              <span
                                className="px-2 py-0.5 rounded-full text-xs font-medium whitespace-nowrap"
                                style={{
                                  backgroundColor: `${CATEGORY_COLORS[e.category]}18`,
                                  color: CATEGORY_COLORS[e.category],
                                }}
                              >
                                {CATEGORY_ICONS[e.category]} {e.category}
                              </span>
                            </td>
                            <td className="px-4 py-2.5 text-right font-semibold text-gray-900 whitespace-nowrap">
                              {formatCurrency(e.amount)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Pagination */}
                  {totalPages > 1 && (
                    <div className="flex items-center justify-between">
                      <button
                        onClick={() => setPreviewPage((p) => Math.max(0, p - 1))}
                        disabled={previewPage === 0}
                        className="px-3 py-1.5 rounded-lg text-xs border border-gray-200 text-gray-600 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        ← Prev
                      </button>
                      <span className="text-xs text-gray-400">
                        Showing {previewPage * PREVIEW_PAGE_SIZE + 1}–
                        {Math.min((previewPage + 1) * PREVIEW_PAGE_SIZE, filtered.length)} of {filtered.length}
                      </span>
                      <button
                        onClick={() => setPreviewPage((p) => Math.min(totalPages - 1, p + 1))}
                        disabled={previewPage >= totalPages - 1}
                        className="px-3 py-1.5 rounded-lg text-xs border border-gray-200 text-gray-600 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        Next →
                      </button>
                    </div>
                  )}

                  {/* Export summary */}
                  <div className="rounded-2xl bg-gray-50 border border-gray-100 p-4 space-y-2.5">
                    <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Export Summary</p>
                    <div className="grid grid-cols-2 gap-3">
                      {[
                        { label: 'Records', value: filtered.length.toString() },
                        { label: 'Total Amount', value: formatCurrency(total) },
                        { label: 'Format', value: `${FORMAT_META[format_].label} (${FORMAT_META[format_].ext})` },
                        { label: 'Filename', value: `${filename || `expenses-${today}`}${FORMAT_META[format_].ext}` },
                      ].map(({ label, value }) => (
                        <div key={label}>
                          <p className="text-xs text-gray-400">{label}</p>
                          <p className="text-sm font-semibold text-gray-800 truncate" title={value}>{value}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* ── Footer / Actions ────────────────────────────── */}
        <div className="flex items-center justify-between px-7 py-5 border-t border-gray-100 bg-gray-50/50 flex-shrink-0 gap-4">
          <div className="text-sm text-gray-500">
            {filtered.length > 0 ? (
              <span>
                <span className="font-semibold text-gray-900">{filtered.length}</span> record{filtered.length !== 1 ? 's' : ''} · {' '}
                <span className="font-semibold text-gray-900">{formatCurrency(total)}</span> total
              </span>
            ) : (
              <span className="text-amber-500 font-medium">⚠ No records selected</span>
            )}
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl border border-gray-200 text-sm font-medium text-gray-700 hover:bg-gray-100 transition-colors"
            >
              Cancel
            </button>

            <button
              onClick={handleExport}
              disabled={filtered.length === 0 || step === 'exporting'}
              className={`relative flex items-center gap-2.5 px-6 py-2.5 rounded-xl text-sm font-semibold shadow-sm transition-all disabled:opacity-50 disabled:cursor-not-allowed ${
                step === 'done'
                  ? 'bg-emerald-500 text-white'
                  : step === 'error'
                  ? 'bg-red-500 text-white'
                  : 'bg-indigo-600 hover:bg-indigo-700 text-white'
              }`}
            >
              {step === 'exporting' && (
                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              )}
              {step === 'done'    && <span>✓</span>}
              {step === 'error'   && <span>✕</span>}
              {step === 'idle' || step === 'exporting' ? (
                <span>
                  {step === 'exporting' ? 'Exporting…' : `Export ${FORMAT_META[format_].label}`}
                </span>
              ) : step === 'done' ? (
                <span>Downloaded!</span>
              ) : (
                <span>Failed — Retry</span>
              )}
            </button>
          </div>
        </div>

        {/* Error message */}
        {step === 'error' && errorMsg && (
          <div className="px-7 pb-4 text-xs text-red-500 bg-gray-50/50">{errorMsg}</div>
        )}
      </div>
    </div>
  );
}
