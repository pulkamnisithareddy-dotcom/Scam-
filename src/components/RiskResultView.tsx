import { useEffect, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Info,
  LifeBuoy,
  MessageSquarePlus,
  Printer,
  RotateCcw,
  Server,
  ShieldAlert,
  Square,
  Volume2,
} from 'lucide-react';
import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { Language, ScanReport } from '../types';
import { TRANSLATIONS } from '../i18n/translations';
import { apiRequest } from '../utils/api';
import { getChannelStyle } from '../utils/channelTheme';
import { RiskIndicator } from './RiskBadge';

interface RiskResultViewProps {
  report: ScanReport;
  language: Language;
  strictGuard?: boolean;
  onBack: () => void;
  onScanAnother: () => void;
  onOpenHelp: () => void;
}

export function RiskResultView({
  report,
  language,
  strictGuard = true,
  onBack,
  onScanAnother,
  onOpenHelp,
}: RiskResultViewProps) {
  const t = TRANSLATIONS[language].risk;
  const [verdict, setVerdict] = useState<'accurate' | 'false_positive' | 'missed_threat'>('accurate');
  const [notes, setNotes] = useState('');
  const [feedbackSent, setFeedbackSent] = useState(false);
  const [feedbackError, setFeedbackError] = useState('');
  const [copied, setCopied] = useState(false);
  const [speaking, setSpeaking] = useState(false);

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const dialColor =
    report.riskLevel === 'High'
      ? '#E11D48'
      : report.riskLevel === 'Medium'
      ? '#D97706'
      : report.riskLevel === 'Low'
      ? '#059669'
      : '#7C3AED';

  const circumference = 2 * Math.PI * 52;
  const dashOffset = circumference - (Math.max(0, Math.min(100, report.riskScore)) / 100) * circumference;

  const signalChartData = report.signals.slice(0, 7).map((sig) => ({
    name: sig.category.length > 22 ? `${sig.category.slice(0, 22)}…` : sig.category,
    weight: sig.weight,
    color: sig.severity === 'high' ? '#E11D48' : sig.severity === 'medium' ? '#D97706' : '#0891B2',
  }));

  function handleSpeakResult() {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    const summaryText = `SurakshaNetra result: ${report.riskLevel} risk, score ${report.riskScore} out of 100. ${report.aiExplanation || report.summary}. Recommended next step: ${report.recommendations[0] || ''}`;
    const utter = new SpeechSynthesisUtterance(summaryText);
    utter.lang = language === 'te' ? 'te-IN' : 'en-IN';
    utter.onend = () => setSpeaking(false);
    utter.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utter);
  }

  async function handleCopySummary() {
    const shareText = [
      `SurakshaNetra Security Check: ${report.riskLevel} Risk (${report.riskScore}/100)`,
      report.aiExplanation || report.summary,
      report.recommendations[0] ? `Safety tip: ${report.recommendations[0]}` : '',
      'Note: Automated checks are advisory only. Never share OTPs or PINs.',
    ]
      .filter(Boolean)
      .join('\n');
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  }

  function handleDownloadReport() {
    const lines = [
      'SurakshaNetra AI Agent — Security Scan Report',
      `Scan ID: ${report.scanId}`,
      `Date: ${new Date(report.createdAt).toLocaleString()}`,
      `Input Type: ${report.inputType.toUpperCase()}`,
      `Risk Classification: ${report.riskLevel} (${report.riskScore}/100)`,
      `Verification Status: ${report.verificationStatus}`,
      '',
      '--- Summary ---',
      report.aiExplanation || report.summary,
      '',
      '--- Masked Input ---',
      report.maskedInput,
      '',
      '--- Evidence Signals ---',
      ...(report.signals.length > 0
        ? report.signals.map((s) => `- [${s.severity.toUpperCase()} | +${s.weight}] ${s.title}: ${s.explanation}`)
        : ['- No automated warning signals matched.']),
      '',
      '--- Recommended Next Steps ---',
      ...report.recommendations.map((r) => `- ${r}`),
      '',
      'Disclaimer: Automated risk assessment is advisory only and never guarantees safety.',
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `surakshanetra-report-${report.scanId}.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  async function handleFeedbackSubmit(e: FormEvent) {
    e.preventDefault();
    setFeedbackError('');
    try {
      await apiRequest('/api/feedback', {
        method: 'POST',
        body: JSON.stringify({ scanId: report.scanId, verdict, notes }),
      });
      setFeedbackSent(true);
    } catch (err) {
      setFeedbackError(err instanceof Error ? err.message : 'Unable to save feedback.');
    }
  }

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <button
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#5A3550] hover:text-pink-700 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back</span>
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleSpeakResult}
            className="inline-flex items-center gap-1.5 rounded-lg border border-purple-300 bg-purple-50 px-3 py-2 text-xs font-semibold text-purple-800 hover:bg-purple-100 transition-colors whitespace-nowrap"
          >
            {speaking ? <Square className="h-3.5 w-3.5" aria-hidden="true" /> : <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />}
            <span>{speaking ? 'Stop Audio' : 'Listen'}</span>
          </button>

          <button
            onClick={() => void handleCopySummary()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-teal-300 bg-teal-50 px-3 py-2 text-xs font-semibold text-teal-800 hover:bg-teal-100 transition-colors whitespace-nowrap"
          >
            {copied ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : <Copy className="h-3.5 w-3.5" aria-hidden="true" />}
            <span>{copied ? 'Copied' : 'Copy Summary'}</span>
          </button>

          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-sky-300 bg-sky-50 px-3 py-2 text-xs font-semibold text-sky-800 hover:bg-sky-100 transition-colors whitespace-nowrap"
          >
            <Printer className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Print / PDF</span>
          </button>

          <button
            onClick={handleDownloadReport}
            className="inline-flex items-center gap-1.5 rounded-lg border border-pink-300 bg-white px-3 py-2 text-xs font-semibold text-pink-800 hover:bg-pink-50 transition-colors whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t.downloadReport}</span>
          </button>

          <button
            onClick={onScanAnother}
            className="inline-flex items-center gap-1.5 rounded-lg bg-pink-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-pink-700 transition-colors whitespace-nowrap"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Scan Another</span>
          </button>
        </div>
      </div>

      {strictGuard && (report.riskLevel === 'Medium' || report.riskLevel === 'Unverified' || report.verificationStatus !== 'verified') && (
        <div
          role="status"
          className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 flex items-start gap-2.5 text-xs text-amber-900"
        >
          <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" aria-hidden="true" />
          <span>
            <strong className="font-semibold">Strict Warning Mode:</strong>{' '}
            {report.verificationStatus !== 'verified'
              ? 'External link checks are incomplete or unverified. Treat any link or sender request as untrusted until confirmed through an official app or phone number.'
              : 'Mild warning signals were detected. Pause before clicking links, replying, or sharing personal details.'}
          </span>
        </div>
      )}

      {/* Hero Risk Summary Card */}
      <div className="rounded-2xl border border-pink-200 bg-white p-6 sm:p-8 grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
        <div className="md:col-span-3 flex flex-col items-center">
          <div className="relative h-32 w-32">
            <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90" aria-hidden="true">
              <circle cx="60" cy="60" r="52" fill="none" stroke="#FCE7F3" strokeWidth="10" />
              <circle
                cx="60"
                cy="60"
                r="52"
                fill="none"
                stroke={dialColor}
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-mono text-3xl font-bold text-[#2D1628] tabular-nums">{report.riskScore}</span>
              <span className="font-mono text-xs text-[#6B4A62]">{t.scoreOutOf}</span>
            </div>
          </div>
          <div className="mt-3">
            <RiskIndicator level={report.riskLevel} language={language} />
          </div>
        </div>

        <div className="md:col-span-9 space-y-3">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#6B4A62]">
            {(() => {
              const ch = getChannelStyle(report.inputType);
              const ChIcon = ch.Icon;
              return (
                <span className={`inline-flex items-center gap-1 rounded px-2 py-0.5 font-mono text-[11px] font-semibold uppercase ${ch.chipClass}`}>
                  <ChIcon className="h-3 w-3" aria-hidden="true" />
                  <span>{ch.shortLabel}</span>
                </span>
              );
            })()}
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{new Date(report.createdAt).toLocaleString()}</span>
            <span aria-hidden="true">·</span>
            <span className="capitalize">Verification: {report.verificationStatus}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono">{report.scanId}</span>
          </div>

          <h1 className="font-display text-xl sm:text-2xl font-bold text-[#2D1628]">Risk Analysis Report</h1>
          <p className="text-sm leading-relaxed text-[#4A2B42]">{report.aiExplanation || report.summary}</p>

          {report.geminiNotice && (
            <div className="flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs text-amber-900">
              <Info className="h-4 w-4 shrink-0 mt-0.5 text-amber-700" aria-hidden="true" />
              <span>{report.geminiNotice}</span>
            </div>
          )}

          {report.riskLevel === 'High' && (
            <button
              onClick={onOpenHelp}
              className="no-print inline-flex items-center gap-2 rounded-lg border border-rose-300 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-800 hover:bg-rose-100 transition-colors"
            >
              <LifeBuoy className="h-4 w-4" aria-hidden="true" />
              <span>Already clicked or shared info? Open step-by-step recovery checklist</span>
            </button>
          )}

          <p className="text-xs text-[#6B4A62]">{t.disclaimer}</p>
        </div>
      </div>

      {/* Masked Evidence & Recommendations */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl border border-purple-200 bg-purple-50/60 p-6">
          <h2 className="font-display text-base font-semibold text-[#2D1628]">Masked Input Stored</h2>
          <p className="mt-1 text-xs text-[#6B4A62]">Personal identifiers (OTPs, phone numbers, emails, card digits) are redacted.</p>
          <div className="mt-4 rounded-lg border border-purple-200 bg-white p-4 font-mono text-xs leading-relaxed text-[#2D1628] whitespace-pre-wrap break-words max-h-48 overflow-y-auto">
            {report.maskedInput}
          </div>
          {report.extractedUrls.length > 0 && (
            <div className="mt-4">
              <div className="text-xs font-semibold text-[#5A3550]">Extracted URLs (not opened):</div>
              <ul className="mt-1.5 space-y-1">
                {report.extractedUrls.map((u) => (
                  <li key={u} className="font-mono text-xs text-teal-800 break-all">{u}</li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="rounded-xl border border-teal-200 bg-teal-50/60 p-6">
          <h2 className="font-display text-base font-semibold text-[#2D1628]">{t.recommendedActions}</h2>
          <ul className="mt-4 space-y-3 text-sm text-[#2D1628]">
            {report.recommendations.map((rec) => (
              <li key={rec} className="flex items-start gap-2.5">
                {report.riskLevel === 'High' ? (
                  <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
                ) : report.riskLevel === 'Medium' ? (
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
                ) : (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" aria-hidden="true" />
                )}
                <span className="leading-relaxed">{rec}</span>
              </li>
            ))}
          </ul>

          {report.reportingChannels && report.reportingChannels.length > 0 && (
            <div className="mt-5 pt-4 border-t border-teal-200 flex flex-wrap gap-x-5 gap-y-2 text-xs text-[#5A3550]">
              {report.reportingChannels.slice(0, 2).map((ch) => (
                <div key={ch.name} className="inline-flex items-center gap-1.5">
                  <span className="text-[#2D1628] font-semibold">{ch.name}:</span>
                  <span className="font-mono text-teal-800 font-semibold">{ch.phone}</span>
                  {ch.url && (
                    <a href={ch.url} target="_blank" rel="noreferrer noopener" className="text-teal-700 hover:underline inline-flex items-center gap-0.5">
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Reputation Checks Transparency */}
      {report.reputationChecks && report.reputationChecks.length > 0 && (
        <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-6">
          <h2 className="font-display text-base font-semibold text-[#2D1628]">External URL Reputation Checks</h2>
          <div className="mt-4 divide-y divide-amber-200">
            {report.reputationChecks.map((check, i) => (
              <div key={`${check.url}-${i}`} className="py-3 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-mono text-xs text-teal-800 break-all">{check.url}</div>
                  <div className="mt-1 text-xs text-[#4A2B42]">{check.details}</div>
                </div>
                <div className="text-xs font-semibold shrink-0 text-[#5A3550]">
                  <span>{check.provider}</span>
                  <span aria-hidden="true"> · </span>
                  <span className={check.status === 'malicious' ? 'text-rose-700' : check.status === 'clean' ? 'text-emerald-700' : 'text-amber-800'}>
                    {check.verified ? check.status : 'Unverified / Unavailable'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Visual Signal Breakdown */}
      <div className="rounded-xl border border-pink-200 bg-white p-6 space-y-6">
        <div>
          <h2 className="font-display text-base font-semibold text-[#2D1628]">{t.evidenceSignals}</h2>
          <p className="mt-1 text-xs text-[#6B4A62]">Duplicate signals are suppressed so no indicator is double-counted.</p>
        </div>

        {report.signals.length === 0 ? (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-6 text-sm text-emerald-900">
            No warning signals matched our rule checks. Remember: absence of matched indicators does not guarantee safety.
          </div>
        ) : (
          <>
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={signalChartData} layout="vertical" margin={{ top: 0, right: 20, left: 10, bottom: 0 }}>
                  <XAxis type="number" tick={{ fill: '#6B4A62', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis type="category" dataKey="name" width={150} tick={{ fill: '#4A2B42', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip
                    cursor={{ fill: 'rgba(236, 72, 153, 0.08)' }}
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      border: '1px solid #FBCFE8',
                      borderRadius: 8,
                      fontSize: 12,
                      color: '#2D1628',
                    }}
                  />
                  <Bar dataKey="weight" radius={[0, 4, 4, 0]} maxBarSize={20}>
                    {signalChartData.map((entry, idx) => (
                      <Cell key={`${entry.name}-${idx}`} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-pink-200 text-xs text-[#6B4A62]">
                  <tr>
                    <th className="pb-2.5 pr-4 font-semibold">Signal</th>
                    <th className="pb-2.5 pr-4 font-semibold">Tool</th>
                    <th className="pb-2.5 pr-4 font-semibold">Evidence</th>
                    <th className="pb-2.5 text-right font-semibold">Weight</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-pink-100">
                  {report.signals.map((sig) => (
                    <tr key={sig.key} className="align-top">
                      <td className="py-3 pr-4">
                        <div className="font-semibold text-[#2D1628]">{sig.title}</div>
                        <div className="mt-0.5 text-xs text-[#5A3550] leading-relaxed">{sig.explanation}</div>
                      </td>
                      <td className="py-3 pr-4 font-mono text-xs text-purple-700 whitespace-nowrap">{sig.toolName}</td>
                      <td className="py-3 pr-4 font-mono text-xs text-[#4A2B42] break-all max-w-xs">{sig.evidence}</td>
                      <td className={`py-3 text-right font-mono text-xs font-semibold tabular-nums whitespace-nowrap ${sig.severity === 'high' ? 'text-rose-700' : sig.severity === 'medium' ? 'text-amber-700' : 'text-teal-700'}`}>
                        +{sig.weight}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {/* Domain Comparison */}
      {report.domainComparison.length > 0 && (
        <div className="rounded-xl border border-sky-200 bg-white p-6">
          <h2 className="font-display text-base font-semibold text-[#2D1628]">{t.domainComparison}</h2>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-sky-200 text-xs text-[#6B4A62]">
                <tr>
                  <th className="pb-2.5 pr-4 font-semibold">Brand / Context</th>
                  <th className="pb-2.5 pr-4 font-semibold">Submitted Host</th>
                  <th className="pb-2.5 pr-4 font-semibold">Official Domain</th>
                  <th className="pb-2.5 font-semibold">Assessment</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sky-100">
                {report.domainComparison.map((comp, idx) => (
                  <tr key={`${comp.submittedDomain}-${idx}`} className="align-top">
                    <td className="py-3 pr-4 font-semibold text-[#2D1628] whitespace-nowrap">{comp.brand}</td>
                    <td className="py-3 pr-4 font-mono text-xs text-[#4A2B42] break-all">{comp.submittedDomain}</td>
                    <td className="py-3 pr-4 font-mono text-xs font-semibold text-emerald-700 whitespace-nowrap">{comp.officialDomain}</td>
                    <td className="py-3 text-xs text-[#4A2B42]">
                      <span className={comp.relation === 'lookalike_warning' ? 'text-rose-700 font-semibold' : comp.relation === 'official_match' ? 'text-emerald-700 font-semibold' : 'text-[#5A3550] font-semibold'}>
                        {comp.relation === 'lookalike_warning' ? 'Lookalike warning' : comp.relation === 'official_match' ? 'Official match' : 'External domain'}
                      </span>
                      <div className="mt-0.5 text-[#6B4A62]">{comp.explanation}</div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MCP Execution Trace */}
      <div className="rounded-xl border border-pink-200 bg-white p-6">
        <div className="flex items-center gap-2">
          <Server className="h-4 w-4 text-purple-600" aria-hidden="true" />
          <h2 className="font-display text-base font-semibold text-[#2D1628]">{t.mcpTrace}</h2>
        </div>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-pink-200 text-[#6B4A62]">
              <tr>
                <th className="pb-2 pr-4 font-semibold">MCP Server</th>
                <th className="pb-2 pr-4 font-semibold">Tool Name</th>
                <th className="pb-2 pr-4 font-semibold">Status</th>
                <th className="pb-2 text-right font-semibold">Duration</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-pink-100 font-mono">
              {report.mcpTrace.map((trace, i) => (
                <tr key={`${trace.toolName}-${i}`}>
                  <td className="py-2.5 pr-4 text-[#4A2B42]">{trace.serverName}</td>
                  <td className="py-2.5 pr-4 text-purple-700 font-medium">{trace.toolName}</td>
                  <td className={`py-2.5 pr-4 font-semibold ${trace.status === 'success' ? 'text-emerald-700' : 'text-rose-700'}`}>
                    {trace.status}
                    {trace.errorMessage ? ` — ${trace.errorMessage}` : ''}
                  </td>
                  <td className="py-2.5 text-right text-[#6B4A62] tabular-nums">{trace.durationMs} ms</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Feedback */}
      <div className="no-print rounded-xl border border-pink-200 bg-[#FFF5FA] p-6">
        <div className="flex items-center gap-2">
          <MessageSquarePlus className="h-4 w-4 text-pink-600" aria-hidden="true" />
          <h2 className="font-display text-base font-semibold text-[#2D1628]">Report Detection Feedback</h2>
        </div>
        {feedbackSent ? (
          <div className="mt-3 text-sm font-medium text-emerald-700">Thank you. Your feedback has been recorded to improve SurakshaNetra.</div>
        ) : (
          <form onSubmit={handleFeedbackSubmit} className="mt-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-end">
            <div className="sm:w-52">
              <label htmlFor="fb-verdict" className="block text-xs font-medium text-[#5A3550] mb-1">Verdict</label>
              <select
                id="fb-verdict"
                value={verdict}
                onChange={(e) => setVerdict(e.target.value as 'accurate' | 'false_positive' | 'missed_threat')}
                className="w-full rounded-lg border border-pink-200 bg-white px-3 py-2 text-xs text-[#2D1628] focus:border-pink-500 focus:outline-none"
              >
                <option value="accurate">Accurate assessment</option>
                <option value="false_positive">False positive (legitimate)</option>
                <option value="missed_threat">Missed a real threat</option>
              </select>
            </div>
            <div className="flex-1">
              <label htmlFor="fb-notes" className="block text-xs font-medium text-[#5A3550] mb-1">Optional notes (PII masked automatically)</label>
              <input
                id="fb-notes"
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Share what looked right or wrong..."
                className="w-full rounded-lg border border-pink-200 bg-white px-3 py-2 text-xs text-[#2D1628] placeholder:text-[#9D7893] focus:border-pink-500 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="rounded-lg bg-pink-600 px-4 py-2 text-xs font-semibold text-white hover:bg-pink-700 transition-colors whitespace-nowrap"
            >
              Submit Feedback
            </button>
          </form>
        )}
        {feedbackError && <div className="mt-2 text-xs text-rose-700">{feedbackError}</div>}
      </div>
    </div>
  );
}
