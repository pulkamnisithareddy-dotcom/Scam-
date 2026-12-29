import { useEffect, useState } from 'react';
import { Download, Search, Trash2 } from 'lucide-react';
import type { Language, ScanReport } from '../types';
import { apiRequest, downloadAuthenticatedCsv } from '../utils/api';
import { getChannelStyle } from '../utils/channelTheme';
import { RiskIndicator } from './RiskBadge';

interface ScanHistoryProps {
  language: Language;
  onOpenReport: (report: ScanReport) => void;
  onStartScan: () => void;
}

export function ScanHistory({ language, onOpenReport, onStartScan }: ScanHistoryProps) {
  const [scans, setScans] = useState<ScanReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [riskFilter, setRiskFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');

  async function loadScans() {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (riskFilter !== 'all') params.set('riskLevel', riskFilter);
      if (typeFilter !== 'all') params.set('inputType', typeFilter);
      if (query.trim()) params.set('q', query.trim());
      const res = await apiRequest<{ scans: ScanReport[] }>(`/api/scans?${params.toString()}`);
      setScans(res.scans);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load scan history.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadScans();
    }, 150);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [riskFilter, typeFilter, query]);

  async function handleDelete(scanId: string) {
    try {
      await apiRequest(`/api/scans/${scanId}`, { method: 'DELETE' });
      setScans((prev) => prev.filter((s) => s.scanId !== scanId));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete scan record.');
    }
  }

  async function handleExportCsv() {
    try {
      await downloadAuthenticatedCsv('/api/scans/export/csv', 'surakshanetra-scan-history.csv');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not export CSV.');
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F1F5F9]">Scan History</h1>
          <p className="mt-1.5 text-sm text-[#94A3B8]">
            All records contain masked inputs only and are scoped strictly to your account.
          </p>
        </div>

        <button
          onClick={handleExportCsv}
          className="inline-flex items-center gap-2 rounded-lg border border-[#2D5086] bg-[#112440] px-4 py-2 text-xs font-semibold text-sky-200 hover:bg-[#163055] transition-colors whitespace-nowrap shrink-0"
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Export CSV</span>
        </button>
      </div>

      <div className="flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#7D93B2]" aria-hidden="true" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search masked text, sender, or summary..."
            className="w-full rounded-lg border border-[#233F6B] bg-[#112440] pl-9 pr-3.5 py-2.5 text-sm text-[#F1F5F9] placeholder:text-[#647D9E] focus:border-sky-400 focus:outline-none"
          />
        </div>

        <select
          value={riskFilter}
          onChange={(e) => setRiskFilter(e.target.value)}
          aria-label="Filter by risk level"
          className="rounded-lg border border-[#233F6B] bg-[#112440] px-3.5 py-2.5 text-sm text-[#F1F5F9] focus:border-sky-400 focus:outline-none"
        >
          <option value="all">All Risk Levels</option>
          <option value="High">High Risk</option>
          <option value="Medium">Medium Risk</option>
          <option value="Low">Low Risk</option>
          <option value="Unverified">Unverified</option>
        </select>

        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          aria-label="Filter by input type"
          className="rounded-lg border border-[#233F6B] bg-[#112440] px-3.5 py-2.5 text-sm text-[#F1F5F9] focus:border-sky-400 focus:outline-none"
        >
          <option value="all">All Input Types</option>
          <option value="whatsapp">WhatsApp</option>
          <option value="sms">SMS / Text</option>
          <option value="email">Email</option>
          <option value="call">Call / UPI</option>
          <option value="url">URL</option>
          <option value="screenshot">Screenshot</option>
          <option value="qr">QR Code</option>
        </select>
      </div>

      {error && (
        <div role="alert" className="rounded-lg border border-rose-500/45 bg-rose-950/50 px-4 py-3 text-xs text-rose-200">
          {error}
        </div>
      )}

      <div className="rounded-xl border border-[#233F6B] bg-[#112440] overflow-hidden">
        {loading ? (
          <div className="p-6 space-y-3">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-12 animate-pulse rounded bg-[#132948]" />
            ))}
          </div>
        ) : scans.length === 0 ? (
          <div className="p-12 text-center">
            <div className="font-display text-base font-semibold text-[#F1F5F9]">No matching scans found</div>
            <p className="mt-2 text-xs text-[#94A3B8]">Adjust your filters or run a new message, email, or URL scan.</p>
            <button
              onClick={onStartScan}
              className="mt-5 rounded-lg bg-sky-500 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-400 transition-colors"
            >
              Start a Scan
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#233F6B] bg-[#0D1E38] text-xs text-[#94A3B8]">
                <tr>
                  <th className="py-3 px-4 font-semibold">Type</th>
                  <th className="py-3 px-4 font-semibold">Masked Input</th>
                  <th className="py-3 px-4 font-semibold">Risk Assessment</th>
                  <th className="py-3 px-4 font-semibold">Date</th>
                  <th className="py-3 px-4 text-right font-semibold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1C3254]">
                {scans.map((scan) => {
                  const ch = getChannelStyle(scan.inputType);
                  const ChIcon = ch.Icon;
                  return (
                  <tr key={scan.scanId} className="hover:bg-sky-500/10 transition-colors">
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className={`inline-flex items-center gap-1 rounded px-2 py-0.5 font-mono text-[11px] font-semibold uppercase ${ch.chipClass}`}>
                        <ChIcon className="h-3 w-3" aria-hidden="true" />
                        <span>{ch.shortLabel}</span>
                      </span>
                    </td>
                    <td className="py-3.5 px-4 max-w-md">
                      <button
                        onClick={() => onOpenReport(scan)}
                        className="text-left text-sm text-[#F1F5F9] hover:text-sky-300 transition-colors line-clamp-1"
                      >
                        {scan.maskedInput}
                      </button>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <RiskIndicator level={scan.riskLevel} score={scan.riskScore} language={language} compact />
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#94A3B8] tabular-nums whitespace-nowrap">
                      {new Date(scan.createdAt).toLocaleString()}
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-3">
                        <button
                          onClick={() => onOpenReport(scan)}
                          className="text-xs font-semibold text-teal-300 hover:text-teal-200"
                        >
                          Report
                        </button>
                        <button
                          onClick={() => void handleDelete(scan.scanId)}
                          aria-label={`Delete scan ${scan.scanId}`}
                          className="text-[#7D93B2] hover:text-rose-600 transition-colors"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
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
