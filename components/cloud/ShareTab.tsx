'use client';

import { useState, useEffect, useCallback } from 'react';
import { formatDistanceToNow, format } from 'date-fns';
import { ShareLink, ExportTemplate, TEMPLATE_META, generateShareId, makeShareUrl } from '@/lib/cloudExport';

const EXPIRY_OPTIONS = [
  { label: '24 hours', days: 1 },
  { label: '7 days',   days: 7 },
  { label: '30 days',  days: 30 },
  { label: 'Never',    days: 0 },
];

interface Props {
  shares: ShareLink[];
  onGenerate: (template: ExportTemplate, opts: { expiryDays?: number; passwordProtected: boolean }) => ShareLink;
  onRevoke: (id: string) => void;
}

export default function ShareTab({ shares, onGenerate, onRevoke }: Props) {
  const [template, setTemplate]     = useState<ExportTemplate>('monthly-summary');
  const [expiryIdx, setExpiryIdx]   = useState(2);
  const [passwordOn, setPasswordOn] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [activeLink, setActiveLink] = useState<ShareLink | null>(null);
  const [qrDataUrl, setQrDataUrl]   = useState('');
  const [copied, setCopied]         = useState(false);

  useEffect(() => {
    if (!activeLink) { setQrDataUrl(''); return; }
    let cancelled = false;
    import('qrcode').then(({ default: QRCode }) => {
      QRCode.toDataURL(activeLink.url, {
        width: 160,
        margin: 2,
        color: { dark: '#1e293b', light: '#ffffff' },
      }).then((url) => { if (!cancelled) setQrDataUrl(url); });
    });
    return () => { cancelled = true; };
  }, [activeLink]);

  const handleGenerate = useCallback(async () => {
    setGenerating(true);
    await new Promise((r) => setTimeout(r, 900));
    const opt = EXPIRY_OPTIONS[expiryIdx];
    const link = onGenerate(template, {
      expiryDays: opt.days || undefined,
      passwordProtected: passwordOn,
    });
    setActiveLink(link);
    setGenerating(false);
  }, [template, expiryIdx, passwordOn, onGenerate]);

  function handleCopy(url: string) {
    navigator.clipboard.writeText(url).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  const tmplEntries = Object.entries(TEMPLATE_META) as [ExportTemplate, typeof TEMPLATE_META[ExportTemplate]][];

  return (
    <div className="p-6 space-y-6">
      <div>
        <h2 className="text-base font-semibold text-gray-900">Share & Collaborate</h2>
        <p className="text-xs text-gray-400 mt-1">Generate secure, time-limited links to share your expense data.</p>
      </div>

      {/* Generate new link */}
      <div className="rounded-2xl border border-violet-200 bg-gradient-to-br from-violet-50 to-indigo-50 p-5 space-y-4">
        <p className="text-xs font-semibold text-violet-600 uppercase tracking-wider">Generate New Link</p>

        <div>
          <label className="block text-xs text-gray-500 mb-1.5 font-medium">Template</label>
          <div className="grid grid-cols-1 gap-1.5">
            {tmplEntries.map(([id, m]) => (
              <button
                key={id}
                onClick={() => setTemplate(id)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl border text-left transition-all ${
                  template === id
                    ? 'border-violet-400 bg-white ring-2 ring-violet-100'
                    : 'border-transparent hover:border-gray-200 hover:bg-white/70'
                }`}
              >
                <span className="text-base">{m.icon}</span>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold text-gray-900">{m.label}</p>
                  <p className="text-xs text-gray-400 truncate">{m.tagline}</p>
                </div>
                {template === id && <span className="text-violet-500 text-xs">✓</span>}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs text-gray-500 mb-1.5 font-medium">Expires in</label>
            <div className="grid grid-cols-2 gap-1.5">
              {EXPIRY_OPTIONS.map((o, i) => (
                <button
                  key={i}
                  onClick={() => setExpiryIdx(i)}
                  className={`py-2 px-2 rounded-xl border text-xs font-medium transition-all ${
                    expiryIdx === i
                      ? 'border-violet-400 bg-white text-violet-700 ring-2 ring-violet-100'
                      : 'border-gray-200 bg-white/60 text-gray-600 hover:border-gray-300'
                  }`}
                >
                  {o.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs text-gray-500 mb-1.5 font-medium">Security</label>
            <button
              onClick={() => setPasswordOn(!passwordOn)}
              className={`w-full flex items-center gap-2 px-3 py-2.5 rounded-xl border text-xs font-medium transition-all ${
                passwordOn
                  ? 'border-amber-400 bg-amber-50 text-amber-700 ring-2 ring-amber-100'
                  : 'border-gray-200 bg-white/60 text-gray-600 hover:border-gray-300'
              }`}
            >
              <span className="text-base">{passwordOn ? '🔒' : '🔓'}</span>
              <span>{passwordOn ? 'Password set' : 'No password'}</span>
            </button>
            {passwordOn && (
              <p className="text-xs text-amber-600 mt-1.5">Viewer will be prompted for a password.</p>
            )}
          </div>
        </div>

        <button
          onClick={handleGenerate}
          disabled={generating}
          className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-sm font-semibold transition-colors disabled:opacity-60"
        >
          {generating && <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />}
          {generating ? 'Generating…' : '✦ Generate Link'}
        </button>
      </div>

      {/* Generated link result */}
      {activeLink && (
        <div className="rounded-2xl border-2 border-emerald-300 bg-emerald-50 p-5 space-y-4">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <p className="text-xs font-semibold text-emerald-700">Link Generated</p>
          </div>

          <div className="flex gap-4">
            {/* QR code */}
            <div className="flex-shrink-0">
              {qrDataUrl ? (
                <img src={qrDataUrl} alt="QR code" className="w-24 h-24 rounded-xl border-2 border-white shadow-sm" />
              ) : (
                <div className="w-24 h-24 rounded-xl border-2 border-emerald-200 bg-white flex items-center justify-center">
                  <span className="w-5 h-5 border-2 border-emerald-300 border-t-emerald-600 rounded-full animate-spin" />
                </div>
              )}
              <p className="text-xs text-center text-emerald-600 mt-1.5 font-medium">Scan QR</p>
            </div>

            {/* URL + details */}
            <div className="flex-1 min-w-0 space-y-2.5">
              <div className="flex items-center gap-2">
                <code className="flex-1 text-xs bg-white px-3 py-2 rounded-lg border border-emerald-200 truncate text-gray-700 font-mono">
                  {activeLink.url}
                </code>
                <button
                  onClick={() => handleCopy(activeLink.url)}
                  className={`px-3 py-2 rounded-lg text-xs font-semibold transition-all flex-shrink-0 ${
                    copied ? 'bg-emerald-500 text-white' : 'bg-white border border-emerald-200 text-emerald-700 hover:bg-emerald-50'
                  }`}
                >
                  {copied ? '✓ Copied' : 'Copy'}
                </button>
              </div>

              <div className="flex flex-wrap gap-2">
                <span className="text-xs px-2 py-0.5 rounded-full bg-white border border-emerald-200 text-emerald-700">
                  {TEMPLATE_META[activeLink.template].icon} {TEMPLATE_META[activeLink.template].label}
                </span>
                {activeLink.expiresAt && (
                  <span className="text-xs px-2 py-0.5 rounded-full bg-white border border-emerald-200 text-emerald-700">
                    Expires {formatDistanceToNow(new Date(activeLink.expiresAt), { addSuffix: true })}
                  </span>
                )}
                {activeLink.passwordProtected && (
                  <span className="text-xs px-2 py-0.5 rounded-full bg-amber-100 border border-amber-200 text-amber-700">
                    🔒 Password protected
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Active links */}
      {shares.length > 0 && (
        <div>
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-3">
            Active Links ({shares.length})
          </p>
          <div className="space-y-2">
            {shares.map((link) => (
              <div key={link.id} className="group flex items-center gap-3 p-3.5 rounded-xl border border-gray-100 bg-white hover:border-gray-200 transition-all">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-semibold text-gray-700">
                      {TEMPLATE_META[link.template].icon} {TEMPLATE_META[link.template].label}
                    </span>
                    {link.passwordProtected && <span className="text-xs">🔒</span>}
                    <span className="text-xs text-gray-400">
                      {link.accessCount} views
                    </span>
                    {link.expiresAt && (
                      <span className={`text-xs ${new Date(link.expiresAt) < new Date() ? 'text-red-500' : 'text-gray-400'}`}>
                        {new Date(link.expiresAt) < new Date()
                          ? '⚠ Expired'
                          : `Expires ${formatDistanceToNow(new Date(link.expiresAt), { addSuffix: true })}`}
                      </span>
                    )}
                  </div>
                  <code className="text-xs text-gray-400 font-mono truncate block mt-0.5">
                    {link.url}
                  </code>
                </div>
                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    onClick={() => handleCopy(link.url)}
                    className="px-2.5 py-1.5 text-xs font-medium text-gray-600 hover:bg-gray-100 rounded-lg border border-gray-200"
                  >
                    Copy
                  </button>
                  <button
                    onClick={() => onRevoke(link.id)}
                    className="px-2.5 py-1.5 text-xs font-medium text-red-500 hover:bg-red-50 rounded-lg border border-transparent hover:border-red-100"
                  >
                    Revoke
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
