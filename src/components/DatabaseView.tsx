import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  Download,
  FileJson,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import type { DatabaseOverview, Language, ScanReport } from '../types';
import { apiRequest, downloadAuthenticatedCsv } from '../utils/api';
import { getChannelStyle } from '../utils/channelTheme';
import { RiskIndicator } from './RiskBadge';

interface DatabaseViewProps {
  language: Language;
  onOpenReport: (report: ScanReport) => void;
}

type DbTab = 'scans' | 'signals' | 'feedback';

export function DatabaseView({ language, onOpenReport }: DatabaseViewProps) {
  const isTe = language === 'te';
  const [data, setData] = useState<DatabaseOverview | null>(null);
  const [activeTab, setActiveTab] = useState<DbTab>('scans');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);
  const [clearing, setClearing] = useState(false);

  async function loadOverview() {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest<DatabaseOverview>('/api/database/overview');
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load database records.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadOverview();
  }, []);

  async function handleExportJson() {
    setError('');
    try {
      await downloadAuthenticatedCsv('/api/database/backup', 'surakshanetra-database-backup.json');
      setMessage(isTe ? 'JSON బ్యాకప్ డౌన్‌లోడ్ అయింది.' : 'JSON database backup downloaded.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not export JSON backup.');
    }
  }

  async function handleExportCsv() {
    setError('');
    try {
      await downloadAuthenticatedCsv('/api/scans/export/csv', 'surakshanetra-scan-history.csv');
      setMessage(isTe ? 'CSV ఫైల్ డౌన్‌లోడ్ అయింది.' : 'CSV scan export downloaded.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not export CSV.');
    }
  }

  async function handleClearAllScans() {
    setClearing(true);
    setError('');
    setMessage('');
    try {
      const res = await apiRequest<{ ok: boolean; deletedCount: number }>('/api/database/scans', {
        method: 'DELETE',
      });
      setConfirmClear(false);
      setMessage(
        isTe
          ? `${res.deletedCount} స్కాన్ రికార్డులు తొలగించబడ్డాయి.`
          : `Cleared ${res.deletedCount} saved scan record(s) from your account.`
      );
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not clear scan records.');
    } finally {
      setClearing(false);
    }
  }

  const maxChannelCount = Math.max(1, ...(data?.summary.byChannel.map((c) => c.count) ?? [1]));

  return (
    <div className="space-y-7">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-cyan-300">
            <Database className="h-4 w-4" aria-hidden="true" />
            <span>{data?.engine ?? 'SQLite Persistent Storage'}</span>
          </div>
          <h1 className="mt-1.5 font-display text-2xl sm:text-3xl font-bold bg-gradient-to-r from-white via-sky-100 to-cyan-300 bg-clip-text text-transparent">
            {isTe ? 'డేటాబేస్ & రికార్డులు' : 'Database & Saved Records'}
          </h1>
          <p className="mt-1.5 text-sm text-[#94A3B8]">
            {isTe
              ? 'మీ స్కాన్లు, ప్రమాద సంకేతాలు మరియు ఫీడ్‌బ్యాక్ మాస్క్ చేసి మీ ఖాతాకు మాత్రమే భద్రంగా నిల్వ చేయబడతాయి.'
              : 'Browse, back up, or manage your masked scans, warning signals, and feedback stored in the database.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            onClick={() => void loadOverview()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#2D5086] bg-[#112440] px-3 py-2 text-xs font-semibold text-sky-200 hover:bg-[#163055] transition-colors whitespace-nowrap"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Refresh</span>
          </button>
          <button
            onClick={() => void handleExportCsv()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-teal-500/45 bg-teal-950/50 px-3 py-2 text-xs font-semibold text-teal-200 hover:bg-teal-500/20 transition-colors whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Export CSV</span>
          </button>
          <button
            onClick={() => void handleExportJson()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-sky-500 px-3.5 py-2 text-xs font-semibold text-white hover:bg-sky-400 transition-colors whitespace-nowrap"
          >
            <FileJson className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Backup JSON</span>
          </button>
        </div>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-rose-500/45 bg-rose-950/50 px-4 py-3 text-xs text-rose-200">
          {error}
        </div>
      )}

      {message && (
        <div className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/45 bg-emerald-950/50 px-4 py-2.5 text-xs font-semibold text-emerald-200">
          <CheckCircle2 className="h-4 w-4 text-emerald-400" aria-hidden="true" />
          <span>{message}</span>
        </div>
      )}

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-sky-500/35 bg-sky-950/45 p-5">
          <div className="text-xs font-medium text-[#CBD5E1]">{isTe ? 'సేవ్ చేసిన స్కాన్లు' : 'Saved Scans'}</div>
          <div className="mt-2 font-mono text-3xl font-bold text-sky-300 tabular-nums">
            {loading ? '—' : data?.summary.scanCount ?? 0}
          </div>
          <div className="mt-1 text-xs text-[#94A3B8]">Table: scans</div>
        </div>

        <div className="rounded-2xl border border-violet-500/35 bg-violet-950/45 p-5">
          <div className="text-xs font-medium text-[#CBD5E1]">{isTe ? 'ప్రమాద సంకేతాలు' : 'Warning Signals'}</div>
          <div className="mt-2 font-mono text-3xl font-bold text-violet-300 tabular-nums">
            {loading ? '—' : data?.summary.signalCount ?? 0}
          </div>
          <div className="mt-1 text-xs text-[#94A3B8]">Table: signals</div>
        </div>

        <div className="rounded-2xl border border-emerald-500/35 bg-emerald-950/45 p-5">
          <div className="text-xs font-medium text-[#CBD5E1]">{isTe ? 'ఫీడ్‌బ్యాక్ రికార్డులు' : 'Feedback Entries'}</div>
          <div className="mt-2 font-mono text-3xl font-bold text-emerald-300 tabular-nums">
            {loading ? '—' : data?.summary.feedbackCount ?? 0}
          </div>
          <div className="mt-1 text-xs text-[#94A3B8]">Table: feedback</div>
        </div>

        <div className="rounded-2xl border border-amber-500/35 bg-amber-950/40 p-5">
          <div className="text-xs font-medium text-[#CBD5E1]">
            {data?.adminTotals ? 'Total Accounts' : isTe ? 'డేటా రక్షణ' : 'Privacy Mode'}
          </div>
          <div className="mt-2 font-mono text-2xl font-bold text-amber-300 tabular-nums">
            {data?.adminTotals ? data.adminTotals.totalUsers : 'PII Masked'}
          </div>
          <div className="mt-1 text-xs text-[#94A3B8]">
            {data?.adminTotals ? `${data.adminTotals.totalAllScans} global scans` : 'Scoped to your account'}
          </div>
        </div>
      </div>

      {/* Stored Records by Protection Channel */}
      <div className="rounded-2xl border border-[#233F6B] bg-[#0F2038]/90 p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-base font-semibold text-[#F1F5F9]">
            {isTe ? 'ఛానల్ వారీగా నిల్వ చేసిన రికార్డులు' : 'Stored Records by Channel'}
          </h2>
          <span className="inline-flex items-center gap-1.5 text-xs text-emerald-300">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            <span>OTPs, phones &amp; emails masked before saving</span>
          </span>
        </div>

        {loading ? (
          <div className="h-14 animate-pulse rounded-xl bg-[#132948]" />
        ) : !data || data.summary.byChannel.length === 0 ? (
          <div className="text-xs text-[#94A3B8]">
            No scan records are stored yet. Run a WhatsApp, SMS, Email, Call, URL, or Screenshot scan to populate the database.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {data.summary.byChannel.map((item) => {
              const ch = getChannelStyle(item.channel);
              const ChIcon = ch.Icon;
              const pct = Math.max(8, Math.round((item.count / maxChannelCount) * 100));
              return (
                <div key={item.channel} className={`rounded-xl border ${ch.inputBorder} ${ch.cardBg} p-4 space-y-2`}>
                  <div className="flex items-center justify-between gap-2">
                    <span className={`inline-flex items-center gap-1.5 text-xs font-semibold ${ch.labelText}`}>
                      <ChIcon className="h-4 w-4" aria-hidden="true" />
                      <span>{ch.shortLabel}</span>
                    </span>
                    <span className="font-mono text-sm font-bold text-[#F1F5F9] tabular-nums">{item.count}</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-[#0A1628] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{ width: `${pct}%`, backgroundColor: ch.barColor }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Table Browser */}
      <div className="rounded-2xl border border-[#233F6B] bg-[#0F2038]/90 overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1C3254] px-5 py-3.5 bg-[#0D1E38]">
          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: 'scans', label: `Scans (${data?.summary.scanCount ?? 0})` },
                { id: 'signals', label: `Warning Signals (${data?.summary.signalCount ?? 0})` },
                { id: 'feedback', label: `Feedback (${data?.summary.feedbackCount ?? 0})` },
              ] as Array<{ id: DbTab; label: string }>
            ).map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  activeTab === tab.id
                    ? 'bg-sky-500 text-white'
                    : 'border border-[#233F6B] bg-[#112440] text-[#CBD5E1] hover:bg-[#163055]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {!confirmClear ? (
            <button
              type="button"
              disabled={(data?.summary.scanCount ?? 0) === 0}
              onClick={() => setConfirmClear(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-950/40 px-3 py-1.5 text-xs font-semibold text-rose-200 hover:bg-rose-500/25 disabled:opacity-40 transition-colors whitespace-nowrap"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Clear My Scans</span>
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 text-xs text-rose-200 font-medium">
                <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                Delete all your scans?
              </span>
              <button
                type="button"
                disabled={clearing}
                onClick={() => void handleClearAllScans()}
                className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-3 py-1 text-xs font-semibold text-white hover:bg-rose-500"
              >
                {clearing && <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />}
                <span>Yes, Clear</span>
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="rounded-lg border border-[#233F6B] bg-[#112440] px-2.5 py-1 text-xs text-[#CBD5E1]"
              >
                Cancel
              </button>
            </div>
          )}
        </div>

        {loading ? (
          <div className="p-6 space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-11 animate-pulse rounded-lg bg-[#132948]" />
            ))}
          </div>
        ) : activeTab === 'scans' ? (
          !data || data.scans.length === 0 ? (
            <div className="p-10 text-center text-xs text-[#94A3B8]">No saved scan rows in your database yet.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#1C3254] text-[#94A3B8]">
                  <tr>
                    <th className="py-3 px-4 font-semibold">Channel</th>
                    <th className="py-3 px-4 font-semibold">Masked Record</th>
                    <th className="py-3 px-4 font-semibold">Risk</th>
                    <th className="py-3 px-4 font-semibold">Saved At</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1C3254]">
                  {data.scans.map((scan) => {
                    const ch = getChannelStyle(scan.inputType);
                    const ChIcon = ch.Icon;
                    return (
                      <tr key={scan.scanId} className="hover:bg-[#163055] transition-colors">
                        <td className="py-3 px-4 whitespace-nowrap">
                          <span className={`inline-flex items-center gap-1 rounded px-2 py-0.5 font-mono text-[10px] font-semibold uppercase ${ch.chipClass}`}>
                            <ChIcon className="h-3 w-3" aria-hidden="true" />
                            <span>{ch.shortLabel}</span>
                          </span>
                        </td>
                        <td className="py-3 px-4 max-w-md">
                          <button
                            onClick={() => onOpenReport(scan)}
                            className="text-left text-[#F1F5F9] hover:text-sky-300 line-clamp-1"
                          >
                            {scan.maskedInput}
                          </button>
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <RiskIndicator level={scan.riskLevel} score={scan.riskScore} language={language} compact />
                        </td>
                        <td className="py-3 px-4 text-[#94A3B8] tabular-nums whitespace-nowrap">
                          {new Date(scan.createdAt).toLocaleString()}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )
        ) : activeTab === 'signals' ? (
          !data || data.signals.length === 0 ? (
            <div className="p-10 text-center text-xs text-[#94A3B8]">No warning signals recorded yet.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#1C3254] text-[#94A3B8]">
                  <tr>
                    <th className="py-3 px-4 font-semibold">Category</th>
                    <th className="py-3 px-4 font-semibold">Severity</th>
                    <th className="py-3 px-4 font-semibold">Detected Signal</th>
                    <th className="py-3 px-4 text-right font-semibold">Weight</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1C3254]">
                  {data.signals.map((sig) => (
                    <tr key={sig.id} className="hover:bg-[#163055] transition-colors">
                      <td className="py-3 px-4 text-sky-300 font-medium whitespace-nowrap">{sig.category}</td>
                      <td className="py-3 px-4 uppercase font-mono text-[10px] whitespace-nowrap">
                        <span
                          className={
                            sig.severity === 'high'
                              ? 'text-rose-300'
                              : sig.severity === 'medium'
                              ? 'text-amber-300'
                              : 'text-teal-300'
                          }
                        >
                          {sig.severity}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-[#CBD5E1]">{sig.title}</td>
                      <td className="py-3 px-4 text-right font-mono text-[#F1F5F9] tabular-nums">+{sig.weight}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        ) : !data || data.feedback.length === 0 ? (
          <div className="p-10 text-center text-xs text-[#94A3B8]">No feedback entries submitted yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#1C3254] text-[#94A3B8]">
                <tr>
                  <th className="py-3 px-4 font-semibold">Verdict</th>
                  <th className="py-3 px-4 font-semibold">Channel</th>
                  <th className="py-3 px-4 font-semibold">Notes</th>
                  <th className="py-3 px-4 font-semibold">Saved At</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1C3254]">
                {data.feedback.map((fb) => {
                  const ch = getChannelStyle(fb.inputType);
                  return (
                    <tr key={fb.id} className="hover:bg-[#163055] transition-colors">
                      <td className="py-3 px-4 capitalize font-semibold text-emerald-300 whitespace-nowrap">
                        {fb.verdict.replace('_', ' ')}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className={`inline-flex rounded px-2 py-0.5 font-mono text-[10px] uppercase ${ch.chipClass}`}>
                          {ch.shortLabel}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-[#CBD5E1]">{fb.notes || '—'}</td>
                      <td className="py-3 px-4 text-[#94A3B8] tabular-nums whitespace-nowrap">
                        {new Date(fb.createdAt).toLocaleString()}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
