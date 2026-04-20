'use client';

import { useState } from 'react';
import { formatDistanceToNow } from 'date-fns';
import { ExportRecord, ExportStatus, TEMPLATE_META, DESTINATION_META } from '@/lib/cloudExport';
import { formatCurrency } from '@/lib/utils';

const STATUS_CONFIG: Record<ExportStatus, { label: string; dot: string; badge: string; icon: string }> = {
  delivered: { label: 'Delivered', dot: 'bg-emerald-400', badge: 'bg-emerald-100 text-emerald-700', icon: '✓' },
  failed:    { label: 'Failed',    dot: 'bg-red-400',     badge: 'bg-red-100 text-red-600',         icon: '✕' },
  pending:   { label: 'Pending',   dot: 'bg-amber-400',   badge: 'bg-amber-100 text-amber-700',     icon: '…' },
  processing:{ label: 'Processing',dot: 'bg-blue-400',    badge: 'bg-blue-100 text-blue-700',       icon: '↻' },
};

type Filter = 'all' | ExportStatus;

interface Props {
  history: ExportRecord[];
  onRetry: (record: ExportRecord) => void;
}

export default function HistoryTab({ history, onRetry }: Props) {
  const [filter, setFilter] = useState<Filter>('all');
  const [retrying, setRetrying] = useState<string | null>(null);

  const filtered = filter === 'all' ? history : history.filter((r) => r.status === filter);

  const counts = {
    all: history.length,
    delivered: history.filter((r) => r.status === 'delivered').length,
    failed: history.filter((r) => r.status === 'failed').length,
    pending: history.filter((r) => r.status === 'pending').length,
  };

  async function handleRetry(record: ExportRecord) {
    setRetrying(record.id);
    await new Promise((r) => setTimeout(r, 1200));
    onRetry(record);
    setRetrying(null);
  }

  return (
    <div className="p-6 space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold text-gray-900">Export History</h2>
          <p className="text-xs text-gray-400 mt-1">Full audit trail of all past exports.</p>
        </div>
        <div className="flex items-center gap-1 text-xs text-gray-400">
          <span className="font-semibold text-gray-700">{counts.delivered}</span> delivered
          {counts.failed > 0 && (
            <>, <span className="font-semibold text-red-500">{counts.failed}</span> failed</>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="flex gap-2 flex-wrap">
        {(['all', 'delivered', 'failed', 'pending'] as Filter[]).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all ${
              filter === f
                ? 'bg-slate-800 text-white'
                : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
            }`}
          >
            {f === 'all' ? 'All' : f.charAt(0).toUpperCase() + f.slice(1)}
            <span className={`ml-1.5 px-1.5 py-0.5 rounded-full text-xs ${
              filter === f ? 'bg-white/20 text-white' : 'bg-white text-gray-600'
            }`}>
              {counts[f as keyof typeof counts] ?? filtered.length}
            </span>
          </button>
        ))}
      </div>

      {/* History list */}
      {filtered.length === 0 ? (
        <div className="text-center py-14 text-gray-400">
          <span className="text-5xl block mb-3">📜</span>
          <p className="text-sm">No export history yet</p>
        </div>
      ) : (
        <div className="space-y-1">
          {filtered.map((record) => {
            const tmeta = TEMPLATE_META[record.template];
            const dmeta = DESTINATION_META[record.destination];
            const scfg  = STATUS_CONFIG[record.status];
            const isRetrying = retrying === record.id;

            return (
              <div
                key={record.id}
                className="group flex items-center gap-4 p-4 rounded-2xl hover:bg-gray-50 transition-colors"
              >
                {/* Status icon */}
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center text-base flex-shrink-0 ${scfg.badge}`}>
                  {scfg.icon}
                </div>

                {/* Details */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-semibold text-gray-900">{tmeta.icon} {tmeta.label}</span>
                    <span className="text-xs text-gray-400">→</span>
                    <span className="text-xs text-gray-600">{dmeta.icon} {dmeta.label}</span>
                    {record.destinationDetail && (
                      <span className="text-xs text-gray-400 truncate max-w-[140px]">({record.destinationDetail})</span>
                    )}
                    <span className={`text-xs px-1.5 py-0.5 rounded font-mono bg-gray-100 text-gray-500`}>
                      {record.format.toUpperCase()}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 mt-0.5">
                    <span className="text-xs text-gray-400">
                      {formatDistanceToNow(new Date(record.timestamp), { addSuffix: true })}
                    </span>
                    <span className="text-xs text-gray-400">
                      {record.recordCount} records · {formatCurrency(record.totalAmount)}
                    </span>
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${scfg.badge}`}>
                      <span className={`inline-block w-1.5 h-1.5 rounded-full mr-1 ${scfg.dot}`} />
                      {scfg.label}
                    </span>
                  </div>
                </div>

                {/* Action */}
                <div className="flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                  {record.status === 'failed' ? (
                    <button
                      onClick={() => handleRetry(record)}
                      disabled={isRetrying}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-red-50 text-red-600 hover:bg-red-100 border border-red-100 disabled:opacity-50"
                    >
                      {isRetrying ? (
                        <span className="w-3 h-3 border-2 border-red-300 border-t-red-600 rounded-full animate-spin" />
                      ) : '↻'}
                      {isRetrying ? 'Retrying…' : 'Retry'}
                    </button>
                  ) : (
                    <button
                      onClick={() => handleRetry(record)}
                      disabled={isRetrying}
                      className="px-3 py-1.5 rounded-lg text-xs font-medium text-gray-500 hover:bg-gray-100 border border-gray-200 disabled:opacity-50"
                    >
                      Re-export
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
