'use client';

import { useState, useCallback } from 'react';
import { ConnectionState, CloudDestination, ExportTemplate, TEMPLATE_META, DESTINATION_META } from '@/lib/cloudExport';

type ConnectableService = Exclude<CloudDestination, 'download' | 'email'>;

const CONNECTABLE: ConnectableService[] = ['google-sheets', 'dropbox', 'onedrive', 'notion', 'airtable'];

const SERVICE_DETAILS: Record<ConnectableService, {
  logo: string;
  accentClass: string;
  authPrompt: string;
  scopes: string[];
}> = {
  'google-sheets': {
    logo: '📊',
    accentClass: 'text-emerald-600 bg-emerald-50 border-emerald-200',
    authPrompt: 'Sign in with Google to connect your spreadsheets',
    scopes: ['View and manage your spreadsheets', 'Read your Google account info'],
  },
  dropbox: {
    logo: '📦',
    accentClass: 'text-blue-600 bg-blue-50 border-blue-200',
    authPrompt: 'Connect your Dropbox account',
    scopes: ['Read and write files in /ExpenseFlow folder'],
  },
  onedrive: {
    logo: '☁️',
    accentClass: 'text-sky-600 bg-sky-50 border-sky-200',
    authPrompt: 'Sign in with Microsoft to connect OneDrive',
    scopes: ['Read and write files', 'Sign in and read profile'],
  },
  notion: {
    logo: '📓',
    accentClass: 'text-gray-800 bg-gray-50 border-gray-200',
    authPrompt: 'Connect to your Notion workspace',
    scopes: ['Access selected databases', 'Create and edit pages'],
  },
  airtable: {
    logo: '🗄️',
    accentClass: 'text-teal-600 bg-teal-50 border-teal-200',
    authPrompt: 'Connect to your Airtable base',
    scopes: ['Read and write base data', 'View base schema'],
  },
};

type AuthStep = 'idle' | 'connecting' | 'authorizing' | 'done';

interface Props {
  connections: ConnectionState;
  onConnect: (service: keyof ConnectionState, value: boolean) => void;
  onSendEmail: (email: string, template: ExportTemplate) => Promise<void>;
}

export default function DestinationsTab({ connections, onConnect, onSendEmail }: Props) {
  const [authState, setAuthState] = useState<Record<ConnectableService, AuthStep>>(
    Object.fromEntries(CONNECTABLE.map((s) => [s, 'idle'])) as Record<ConnectableService, AuthStep>
  );
  const [email, setEmail]           = useState('');
  const [emailTemplate, setEmailTemplate] = useState<ExportTemplate>('monthly-summary');
  const [emailStep, setEmailStep]   = useState<'idle' | 'sending' | 'sent'>('idle');
  const [syncingService, setSyncing] = useState<ConnectableService | null>(null);

  const handleConnect = useCallback(async (service: ConnectableService) => {
    setAuthState((p) => ({ ...p, [service]: 'connecting' }));
    await new Promise((r) => setTimeout(r, 800));
    setAuthState((p) => ({ ...p, [service]: 'authorizing' }));
    await new Promise((r) => setTimeout(r, 1400));
    setAuthState((p) => ({ ...p, [service]: 'done' }));
    await new Promise((r) => setTimeout(r, 500));
    onConnect(service as keyof ConnectionState, true);
    setAuthState((p) => ({ ...p, [service]: 'idle' }));
  }, [onConnect]);

  const handleDisconnect = useCallback((service: ConnectableService) => {
    onConnect(service as keyof ConnectionState, false);
  }, [onConnect]);

  const handleSync = useCallback(async (service: ConnectableService) => {
    setSyncing(service);
    await new Promise((r) => setTimeout(r, 1600));
    setSyncing(null);
  }, []);

  const handleSendEmail = useCallback(async () => {
    if (!email.trim()) return;
    setEmailStep('sending');
    await onSendEmail(email, emailTemplate);
    setEmailStep('sent');
    setTimeout(() => setEmailStep('idle'), 3000);
  }, [email, emailTemplate, onSendEmail]);

  const templates = Object.entries(TEMPLATE_META) as [ExportTemplate, typeof TEMPLATE_META[ExportTemplate]][];

  return (
    <div className="p-6 space-y-6">
      <div>
        <h2 className="text-base font-semibold text-gray-900">Destinations & Integrations</h2>
        <p className="text-xs text-gray-400 mt-1">Connect external services to push exports automatically.</p>
      </div>

      {/* Email */}
      <div className="rounded-2xl border border-blue-200 bg-blue-50 p-5 space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-100 flex items-center justify-center text-xl">✉️</div>
          <div>
            <p className="text-sm font-semibold text-gray-900">Email Report</p>
            <p className="text-xs text-gray-500">Send a formatted report directly to any inbox</p>
          </div>
        </div>
        <div className="space-y-3">
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="recipient@example.com"
            className="w-full px-4 py-2.5 rounded-xl border border-blue-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-200"
          />
          <div className="flex items-center gap-3">
            <select
              value={emailTemplate}
              onChange={(e) => setEmailTemplate(e.target.value as ExportTemplate)}
              className="flex-1 px-3 py-2.5 rounded-xl border border-blue-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-200"
            >
              {templates.map(([id, m]) => (
                <option key={id} value={id}>{m.icon} {m.label}</option>
              ))}
            </select>
            <button
              onClick={handleSendEmail}
              disabled={!email.trim() || emailStep !== 'idle'}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold shadow-sm transition-all disabled:opacity-50 ${
                emailStep === 'sent' ? 'bg-emerald-500 text-white' : 'bg-blue-600 hover:bg-blue-700 text-white'
              }`}
            >
              {emailStep === 'sending' && <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />}
              {emailStep === 'sent' ? '✓ Sent!' : emailStep === 'sending' ? 'Sending…' : 'Send Report'}
            </button>
          </div>
        </div>
      </div>

      {/* Cloud integrations */}
      <div>
        <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-3">Cloud Storage</p>
        <div className="space-y-2">
          {CONNECTABLE.map((service) => {
            const details = SERVICE_DETAILS[service];
            const meta = DESTINATION_META[service];
            const isConnected = connections[service as keyof ConnectionState];
            const step = authState[service];
            const isSyncing = syncingService === service;

            return (
              <div
                key={service}
                className={`rounded-xl border p-4 transition-all ${
                  isConnected
                    ? 'border-gray-200 bg-white'
                    : 'border-gray-100 bg-gray-50/50 hover:bg-white hover:border-gray-200'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-white border border-gray-100 flex items-center justify-center text-lg shadow-sm">
                    {details.logo}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-semibold text-gray-900">{meta.label}</p>
                      {isConnected && (
                        <span className="flex items-center gap-1 text-xs text-emerald-600 font-medium">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                          Connected
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-gray-400">{meta.description}</p>
                  </div>

                  {isConnected ? (
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleSync(service)}
                        disabled={isSyncing}
                        className="px-3 py-1.5 rounded-lg text-xs font-medium border border-gray-200 text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                      >
                        {isSyncing ? (
                          <span className="flex items-center gap-1">
                            <span className="w-3 h-3 border-2 border-gray-400/30 border-t-gray-400 rounded-full animate-spin" />
                            Syncing
                          </span>
                        ) : 'Sync Now'}
                      </button>
                      <button
                        onClick={() => handleDisconnect(service)}
                        className="px-3 py-1.5 rounded-lg text-xs font-medium text-red-500 hover:bg-red-50 border border-transparent hover:border-red-100"
                      >
                        Disconnect
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => handleConnect(service)}
                      disabled={step !== 'idle'}
                      className="flex items-center gap-2 px-4 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 text-white hover:bg-slate-700 disabled:opacity-60 transition-all"
                    >
                      {step === 'connecting' && <span className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin" />}
                      {step === 'connecting' ? 'Connecting…'
                        : step === 'authorizing' ? 'Authorizing…'
                        : step === 'done' ? '✓ Done'
                        : 'Connect'}
                    </button>
                  )}
                </div>

                {/* Auth flow detail */}
                {(step === 'connecting' || step === 'authorizing') && (
                  <div className={`mt-3 rounded-lg border px-4 py-3 text-xs ${details.accentClass}`}>
                    {step === 'connecting'
                      ? `Opening ${meta.label} authorization…`
                      : `Granting permissions: ${details.scopes[0]}`}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
