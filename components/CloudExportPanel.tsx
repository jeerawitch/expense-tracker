'use client';

import { useState, useEffect, useCallback } from 'react';
import { useExpenses } from '@/hooks/useExpenses';
import { useCloudExport } from '@/hooks/useCloudExport';
import {
  ExportTemplate, ExportFormat, CloudDestination, applyTemplate, TEMPLATE_META, DESTINATION_META,
} from '@/lib/cloudExport';
import { exportCSV, exportJSON, exportPDF } from '@/lib/exporters';
import TemplatesTab   from './cloud/TemplatesTab';
import DestinationsTab from './cloud/DestinationsTab';
import ScheduleTab    from './cloud/ScheduleTab';
import HistoryTab     from './cloud/HistoryTab';
import ShareTab       from './cloud/ShareTab';

type Tab = 'templates' | 'destinations' | 'schedule' | 'history' | 'share';

const TABS: { id: Tab; icon: string; label: string }[] = [
  { id: 'templates',    icon: '📋', label: 'Templates'    },
  { id: 'destinations', icon: '🔗', label: 'Destinations' },
  { id: 'schedule',     icon: '⏰', label: 'Schedule'     },
  { id: 'history',      icon: '📜', label: 'History'      },
  { id: 'share',        icon: '🌐', label: 'Share'        },
];

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

export default function CloudExportPanel({ isOpen, onClose }: Props) {
  const [tab, setTab] = useState<Tab>('templates');
  const { expenses } = useExpenses();
  const {
    history, schedules, shares, connections,
    addHistoryRecord, retryExport,
    setConnection,
    addSchedule, toggleSchedule, deleteSchedule,
    createShareLink, revokeShare,
  } = useCloudExport(expenses);

  // Lock scroll + escape
  useEffect(() => {
    document.body.style.overflow = isOpen ? 'hidden' : '';
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    if (isOpen) document.addEventListener('keydown', handler);
    return () => { document.body.style.overflow = ''; document.removeEventListener('keydown', handler); };
  }, [isOpen, onClose]);

  const handleTemplateExport = useCallback(async (template: ExportTemplate, format: ExportFormat) => {
    const filtered = applyTemplate(expenses, template);
    const tmeta = TEMPLATE_META[template];
    const name = `${template}-${new Date().toISOString().split('T')[0]}`;
    await new Promise((r) => setTimeout(r, 300));
    try {
      if (format === 'csv' || format === 'xlsx') exportCSV(filtered, name);
      else if (format === 'json') exportJSON(filtered, name);
      else await exportPDF(filtered, name);
      addHistoryRecord({
        template,
        destination: 'download',
        format: format as any,
        recordCount: filtered.length,
        totalAmount: filtered.reduce((s, e) => s + e.amount, 0),
        status: 'delivered',
        filename: name,
      });
    } catch {
      addHistoryRecord({
        template,
        destination: 'download',
        format: format as any,
        recordCount: filtered.length,
        totalAmount: filtered.reduce((s, e) => s + e.amount, 0),
        status: 'failed',
        filename: name,
      });
    }
  }, [expenses, addHistoryRecord]);

  const handleSendEmail = useCallback(async (email: string, template: ExportTemplate) => {
    const filtered = applyTemplate(expenses, template);
    await new Promise((r) => setTimeout(r, 1500));
    addHistoryRecord({
      template,
      destination: 'email',
      format: 'pdf',
      recordCount: filtered.length,
      totalAmount: filtered.reduce((s, e) => s + e.amount, 0),
      status: 'delivered',
      filename: template,
      destinationDetail: email,
    });
  }, [expenses, addHistoryRecord]);

  const connectedCount = Object.values(connections).filter(Boolean).length;
  const failedCount    = history.filter((r) => r.status === 'failed').length;

  if (!isOpen) return null;

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />

      {/* Slide-over panel */}
      <div className="fixed inset-y-0 right-0 z-50 flex w-full max-w-4xl shadow-2xl">

        {/* Left: dark vertical nav */}
        <div className="w-[200px] flex-shrink-0 bg-slate-900 flex flex-col py-6">
          <div className="px-5 mb-6">
            <div className="flex items-center gap-2">
              <span className="text-xl">☁️</span>
              <div>
                <p className="text-sm font-bold text-white leading-tight">Export Hub</p>
                <p className="text-xs text-slate-400 mt-0.5">ExpenseFlow</p>
              </div>
            </div>
          </div>

          <nav className="flex-1 px-3 space-y-1">
            {TABS.map(({ id, icon, label }) => {
              const badge =
                id === 'history' && failedCount > 0 ? failedCount :
                id === 'destinations' && connectedCount > 0 ? connectedCount : 0;
              return (
                <button
                  key={id}
                  onClick={() => setTab(id)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-all group ${
                    tab === id
                      ? 'bg-white/10 text-white'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-white/5'
                  }`}
                >
                  <span className="text-base w-5 flex-shrink-0 text-center">{icon}</span>
                  <span className="text-sm font-medium flex-1">{label}</span>
                  {badge > 0 && (
                    <span className={`text-xs px-1.5 py-0.5 rounded-full font-semibold ${
                      id === 'history' && failedCount > 0
                        ? 'bg-red-500 text-white'
                        : 'bg-emerald-500 text-white'
                    }`}>
                      {badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Status summary */}
          <div className="px-4 mt-4 space-y-2">
            <div className="rounded-xl bg-white/5 p-3 space-y-2">
              <p className="text-xs text-slate-500 font-semibold uppercase tracking-wide">Status</p>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-400">Integrations</span>
                  <span className="text-xs font-semibold text-white">{connectedCount}/5</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-400">Schedules</span>
                  <span className="text-xs font-semibold text-white">{schedules.filter((s) => s.enabled).length} active</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-400">Shared links</span>
                  <span className="text-xs font-semibold text-white">{shares.length}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Close button */}
          <div className="px-4 mt-4">
            <button
              onClick={onClose}
              className="w-full py-2 rounded-xl border border-white/10 text-slate-400 hover:text-white hover:border-white/20 text-sm transition-colors"
            >
              ✕ Close
            </button>
          </div>
        </div>

        {/* Right: content area */}
        <div className="flex-1 bg-white overflow-y-auto">
          {tab === 'templates'    && <TemplatesTab    expenses={expenses} onExport={handleTemplateExport} />}
          {tab === 'destinations' && <DestinationsTab connections={connections} onConnect={setConnection} onSendEmail={handleSendEmail} />}
          {tab === 'schedule'     && <ScheduleTab     schedules={schedules} onAdd={addSchedule} onToggle={toggleSchedule} onDelete={deleteSchedule} />}
          {tab === 'history'      && <HistoryTab      history={history} onRetry={retryExport} />}
          {tab === 'share'        && <ShareTab        shares={shares} onGenerate={createShareLink} onRevoke={revokeShare} />}
        </div>
      </div>
    </>
  );
}
