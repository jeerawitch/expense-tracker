'use client';

import { useState, useCallback } from 'react';
import { Expense } from '@/lib/types';
import { ExportTemplate, ExportFormat, TEMPLATE_META, applyTemplate } from '@/lib/cloudExport';
import { formatCurrency, getTotalAmount } from '@/lib/utils';

const TEMPLATE_ORDER: ExportTemplate[] = [
  'full-export', 'tax-report', 'monthly-summary', 'category-analysis', 'recent-30',
];

const FORMATS: { id: ExportFormat; label: string }[] = [
  { id: 'csv',  label: 'CSV'  },
  { id: 'json', label: 'JSON' },
  { id: 'pdf',  label: 'PDF'  },
  { id: 'xlsx', label: 'XLS'  },
];

const COLOR = {
  indigo: { bg: 'bg-indigo-50', border: 'border-indigo-200', badge: 'bg-indigo-100 text-indigo-700', icon: 'bg-indigo-100' },
  emerald: { bg: 'bg-emerald-50', border: 'border-emerald-200', badge: 'bg-emerald-100 text-emerald-700', icon: 'bg-emerald-100' },
  blue: { bg: 'bg-blue-50', border: 'border-blue-200', badge: 'bg-blue-100 text-blue-700', icon: 'bg-blue-100' },
  violet: { bg: 'bg-violet-50', border: 'border-violet-200', badge: 'bg-violet-100 text-violet-700', icon: 'bg-violet-100' },
  orange: { bg: 'bg-orange-50', border: 'border-orange-200', badge: 'bg-orange-100 text-orange-700', icon: 'bg-orange-100' },
} as Record<string, { bg: string; border: string; badge: string; icon: string }>;

interface Props {
  expenses: Expense[];
  onExport: (template: ExportTemplate, format: ExportFormat) => Promise<void>;
}

type ExportingKey = `${ExportTemplate}-${ExportFormat}`;

export default function TemplatesTab({ expenses, onExport }: Props) {
  const [exporting, setExporting] = useState<ExportingKey | null>(null);
  const [done, setDone] = useState<ExportingKey | null>(null);

  const handleExport = useCallback(async (template: ExportTemplate, fmt: ExportFormat) => {
    const key: ExportingKey = `${template}-${fmt}`;
    setExporting(key);
    setDone(null);
    await onExport(template, fmt);
    setExporting(null);
    setDone(key);
    setTimeout(() => setDone(null), 2500);
  }, [onExport]);

  return (
    <div className="p-6 space-y-4">
      <div>
        <h2 className="text-base font-semibold text-gray-900">Export Templates</h2>
        <p className="text-xs text-gray-400 mt-1">
          Pre-configured exports optimized for different audiences and use cases.
        </p>
      </div>

      <div className="space-y-3">
        {TEMPLATE_ORDER.map((tmpl) => {
          const meta = TEMPLATE_META[tmpl];
          const c = COLOR[meta.color] ?? COLOR.indigo;
          const filtered = applyTemplate(expenses, tmpl);
          const total = getTotalAmount(filtered);

          return (
            <div
              key={tmpl}
              className={`rounded-2xl border ${c.border} ${c.bg} p-5 transition-all hover:shadow-sm`}
            >
              <div className="flex items-start gap-4">
                <div className={`w-10 h-10 rounded-xl ${c.icon} flex items-center justify-center text-xl flex-shrink-0`}>
                  {meta.icon}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-sm font-semibold text-gray-900">{meta.label}</h3>
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${c.badge}`}>
                      {meta.tagline}
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 mt-1 leading-relaxed">{meta.description}</p>

                  <div className="flex items-center gap-4 mt-2.5">
                    <span className="text-xs text-gray-400">
                      <span className="font-semibold text-gray-700">{filtered.length}</span> records
                    </span>
                    <span className="text-xs text-gray-400">
                      <span className="font-semibold text-gray-700">{formatCurrency(total)}</span> total
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 mt-4 pl-14">
                <span className="text-xs text-gray-400 mr-1">Export as:</span>
                {FORMATS.map((fmt) => {
                  const key: ExportingKey = `${tmpl}-${fmt.id}`;
                  const isExporting = exporting === key;
                  const isDone = done === key;
                  const disabled = !!exporting || filtered.length === 0;
                  return (
                    <button
                      key={fmt.id}
                      disabled={disabled}
                      onClick={() => handleExport(tmpl, fmt.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
                        isDone
                          ? 'bg-emerald-500 border-emerald-500 text-white'
                          : isExporting
                          ? 'bg-slate-200 border-slate-200 text-slate-500 cursor-wait'
                          : disabled
                          ? 'opacity-40 cursor-not-allowed border-gray-200 text-gray-500 bg-white'
                          : 'bg-white border-gray-300 text-gray-700 hover:border-gray-400 hover:bg-gray-50'
                      }`}
                    >
                      {isExporting ? '…' : isDone ? '✓' : fmt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
