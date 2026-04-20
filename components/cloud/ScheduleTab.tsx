'use client';

import { useState } from 'react';
import { format, formatDistanceToNow } from 'date-fns';
import {
  ScheduledExport, ExportTemplate, ExportFormat, RecurringInterval,
  CloudDestination, TEMPLATE_META, DESTINATION_META,
} from '@/lib/cloudExport';

const INTERVALS: { id: RecurringInterval; label: string; desc: string }[] = [
  { id: 'daily',   label: 'Daily',   desc: 'Every day at 8:00 AM' },
  { id: 'weekly',  label: 'Weekly',  desc: 'Every Monday at 8:00 AM' },
  { id: 'monthly', label: 'Monthly', desc: '1st of every month' },
];

const STATUS_STYLE: Record<string, string> = {
  delivered: 'bg-emerald-100 text-emerald-700',
  failed:    'bg-red-100 text-red-600',
  pending:   'bg-amber-100 text-amber-700',
};

interface Props {
  schedules: ScheduledExport[];
  onAdd: (s: Omit<ScheduledExport, 'id' | 'nextRun'>) => void;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
}

export default function ScheduleTab({ schedules, onAdd, onToggle, onDelete }: Props) {
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    interval: 'monthly' as RecurringInterval,
    template: 'monthly-summary' as ExportTemplate,
    destination: 'email' as CloudDestination,
    format: 'pdf' as ExportFormat,
    destinationDetail: '',
  });

  function handleCreate() {
    onAdd({ ...form, enabled: true });
    setShowForm(false);
    setForm({ interval: 'monthly', template: 'monthly-summary', destination: 'email', format: 'pdf', destinationDetail: '' });
  }

  const select = 'w-full px-3 py-2 rounded-xl border border-gray-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-200 focus:border-indigo-400';

  return (
    <div className="p-6 space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold text-gray-900">Scheduled Exports</h2>
          <p className="text-xs text-gray-400 mt-1">Automate recurring reports to run in the background.</p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-800 text-white text-xs font-semibold hover:bg-slate-700 transition-colors"
        >
          {showForm ? '✕ Cancel' : '+ New Schedule'}
        </button>
      </div>

      {/* New schedule form */}
      {showForm && (
        <div className="rounded-2xl border-2 border-dashed border-indigo-200 bg-indigo-50/40 p-5 space-y-4">
          <p className="text-xs font-semibold text-indigo-600 uppercase tracking-wider">Configure Schedule</p>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-gray-500 mb-1.5 font-medium">Template</label>
              <select className={select} value={form.template} onChange={(e) => setForm((p) => ({ ...p, template: e.target.value as ExportTemplate }))}>
                {(Object.entries(TEMPLATE_META) as [ExportTemplate, typeof TEMPLATE_META[ExportTemplate]][]).map(([id, m]) => (
                  <option key={id} value={id}>{m.icon} {m.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1.5 font-medium">Format</label>
              <select className={select} value={form.format} onChange={(e) => setForm((p) => ({ ...p, format: e.target.value as ExportFormat }))}>
                {['csv', 'json', 'pdf', 'xlsx'].map((f) => (
                  <option key={f} value={f}>{f.toUpperCase()}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs text-gray-500 mb-1.5 font-medium">Frequency</label>
            <div className="grid grid-cols-3 gap-2">
              {INTERVALS.map(({ id, label, desc }) => (
                <button
                  key={id}
                  onClick={() => setForm((p) => ({ ...p, interval: id }))}
                  className={`p-3 rounded-xl border text-left transition-all ${
                    form.interval === id
                      ? 'border-indigo-400 bg-indigo-50 ring-2 ring-indigo-100'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <p className="text-xs font-semibold text-gray-800">{label}</p>
                  <p className="text-xs text-gray-400 mt-0.5 leading-tight">{desc}</p>
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-gray-500 mb-1.5 font-medium">Send to</label>
              <select className={select} value={form.destination} onChange={(e) => setForm((p) => ({ ...p, destination: e.target.value as CloudDestination }))}>
                {(['email', 'google-sheets', 'dropbox', 'onedrive', 'notion', 'airtable'] as CloudDestination[]).map((d) => (
                  <option key={d} value={d}>{DESTINATION_META[d].icon} {DESTINATION_META[d].label}</option>
                ))}
              </select>
            </div>
            {form.destination === 'email' && (
              <div>
                <label className="block text-xs text-gray-500 mb-1.5 font-medium">Email address</label>
                <input
                  type="email"
                  placeholder="you@example.com"
                  className={select}
                  value={form.destinationDetail}
                  onChange={(e) => setForm((p) => ({ ...p, destinationDetail: e.target.value }))}
                />
              </div>
            )}
          </div>

          <button
            onClick={handleCreate}
            className="w-full py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 transition-colors"
          >
            Create Schedule
          </button>
        </div>
      )}

      {/* Schedule list */}
      {schedules.length === 0 ? (
        <div className="text-center py-14 text-gray-400">
          <span className="text-5xl block mb-3">⏰</span>
          <p className="text-sm font-medium">No schedules yet</p>
          <p className="text-xs mt-1">Automate your reports with recurring exports.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {schedules.map((s) => {
            const tmeta = TEMPLATE_META[s.template];
            const dmeta = DESTINATION_META[s.destination];
            return (
              <div
                key={s.id}
                className={`rounded-2xl border p-4 transition-all ${
                  s.enabled ? 'border-gray-200 bg-white' : 'border-gray-100 bg-gray-50 opacity-60'
                }`}
              >
                <div className="flex items-start gap-3">
                  {/* Toggle */}
                  <button
                    onClick={() => onToggle(s.id)}
                    className={`mt-0.5 w-10 h-6 rounded-full border-2 flex items-center transition-all flex-shrink-0 ${
                      s.enabled
                        ? 'bg-emerald-500 border-emerald-500 justify-end'
                        : 'bg-gray-200 border-gray-200 justify-start'
                    }`}
                  >
                    <span className="w-4 h-4 rounded-full bg-white shadow mx-0.5 block" />
                  </button>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-semibold text-gray-900">
                        {tmeta.icon} {tmeta.label}
                      </span>
                      <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-medium capitalize">
                        {s.interval}
                      </span>
                      <span className="text-xs text-gray-400">
                        → {dmeta.icon} {dmeta.label}
                        {s.destinationDetail && ` (${s.destinationDetail})`}
                      </span>
                      <span className="text-xs px-1.5 py-0.5 rounded bg-gray-100 text-gray-500 font-mono">
                        {s.format.toUpperCase()}
                      </span>
                    </div>

                    <div className="flex items-center gap-3 mt-1.5 flex-wrap">
                      <span className="text-xs text-indigo-600 font-medium">
                        Next: {formatDistanceToNow(new Date(s.nextRun), { addSuffix: true })}
                      </span>
                      {s.lastRun && (
                        <span className="text-xs text-gray-400">
                          Last run {formatDistanceToNow(new Date(s.lastRun), { addSuffix: true })}
                        </span>
                      )}
                      {s.lastStatus && (
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_STYLE[s.lastStatus] ?? ''}`}>
                          {s.lastStatus}
                        </span>
                      )}
                    </div>
                  </div>

                  <button
                    onClick={() => onDelete(s.id)}
                    className="text-gray-300 hover:text-red-400 transition-colors text-sm px-1 flex-shrink-0"
                    title="Delete schedule"
                  >
                    🗑
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
