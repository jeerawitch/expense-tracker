'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  ExportRecord, ScheduledExport, ShareLink, ConnectionState,
  CloudDestination, ExportTemplate, ExportFormat, RecurringInterval,
  loadHistory, saveHistory, loadSchedules, saveSchedules,
  loadShares, saveShares, loadConnections, saveConnections,
  makeNextRun, generateShareId, makeShareUrl, applyTemplate,
} from '@/lib/cloudExport';
import { Expense } from '@/lib/types';
import { getTotalAmount } from '@/lib/utils';
import { format, addDays, addMonths } from 'date-fns';

export function useCloudExport(expenses: Expense[]) {
  const [history,     setHistory]     = useState<ExportRecord[]>([]);
  const [schedules,   setSchedules]   = useState<ScheduledExport[]>([]);
  const [shares,      setShares]      = useState<ShareLink[]>([]);
  const [connections, setConnections] = useState<ConnectionState>({
    googleSheets: false, dropbox: false, onedrive: false, notion: false, airtable: false,
  });
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    setHistory(loadHistory());
    setSchedules(loadSchedules());
    setShares(loadShares());
    setConnections(loadConnections());
    setIsLoaded(true);
  }, []);

  // ── History ────────────────────────────────────────────────

  const addHistoryRecord = useCallback((record: Omit<ExportRecord, 'id' | 'timestamp'>) => {
    const entry: ExportRecord = {
      ...record,
      id: `h${Date.now()}`,
      timestamp: new Date().toISOString(),
    };
    setHistory((prev) => {
      const next = [entry, ...prev];
      saveHistory(next);
      return next;
    });
    return entry;
  }, []);

  const retryExport = useCallback((record: ExportRecord) => {
    const updated = { ...record, id: `h${Date.now()}`, timestamp: new Date().toISOString(), status: 'delivered' as const };
    setHistory((prev) => {
      const next = [updated, ...prev];
      saveHistory(next);
      return next;
    });
  }, []);

  // ── Connections ────────────────────────────────────────────

  const setConnection = useCallback((service: keyof ConnectionState, value: boolean) => {
    setConnections((prev) => {
      const next = { ...prev, [service]: value };
      saveConnections(next);
      return next;
    });
  }, []);

  // ── Schedules ──────────────────────────────────────────────

  const addSchedule = useCallback((s: Omit<ScheduledExport, 'id' | 'nextRun'>) => {
    const schedule: ScheduledExport = {
      ...s,
      id: `s${Date.now()}`,
      nextRun: makeNextRun(s.interval),
    };
    setSchedules((prev) => {
      const next = [schedule, ...prev];
      saveSchedules(next);
      return next;
    });
  }, []);

  const toggleSchedule = useCallback((id: string) => {
    setSchedules((prev) => {
      const next = prev.map((s) =>
        s.id === id ? { ...s, enabled: !s.enabled } : s
      );
      saveSchedules(next);
      return next;
    });
  }, []);

  const deleteSchedule = useCallback((id: string) => {
    setSchedules((prev) => {
      const next = prev.filter((s) => s.id !== id);
      saveSchedules(next);
      return next;
    });
  }, []);

  // ── Share links ────────────────────────────────────────────

  const createShareLink = useCallback((
    template: ExportTemplate,
    opts: { expiryDays?: number; passwordProtected: boolean }
  ): ShareLink => {
    const id = generateShareId();
    const link: ShareLink = {
      id,
      url: makeShareUrl(id),
      template,
      createdAt: new Date().toISOString(),
      expiresAt: opts.expiryDays
        ? addDays(new Date(), opts.expiryDays).toISOString()
        : undefined,
      passwordProtected: opts.passwordProtected,
      accessCount: 0,
    };
    setShares((prev) => {
      const next = [link, ...prev];
      saveShares(next);
      return next;
    });
    return link;
  }, []);

  const revokeShare = useCallback((id: string) => {
    setShares((prev) => {
      const next = prev.filter((s) => s.id !== id);
      saveShares(next);
      return next;
    });
  }, []);

  // ── Template preview data ──────────────────────────────────

  const getTemplateStats = useCallback((template: ExportTemplate) => {
    const filtered = applyTemplate(expenses, template);
    return {
      count: filtered.length,
      total: getTotalAmount(filtered),
      filtered,
    };
  }, [expenses]);

  return {
    history, schedules, shares, connections, isLoaded,
    addHistoryRecord, retryExport,
    setConnection,
    addSchedule, toggleSchedule, deleteSchedule,
    createShareLink, revokeShare,
    getTemplateStats,
  };
}
