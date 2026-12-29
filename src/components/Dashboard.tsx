import { useEffect, useState, type FormEvent } from 'react';
import { ArrowRight, ClipboardPaste, Link2, Loader2, Mail, MessageCircle, MessageSquareText, PhoneCall, ScanLine, SearchCheck, Zap } from 'lucide-react';
import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { AppView, DashboardStats, Language, ScanInputType, ScanReport } from '../types';
import { TRANSLATIONS } from '../i18n/translations';
import { apiRequest } from '../utils/api';
import { getChannelStyle } from '../utils/channelTheme';
import { RiskIndicator } from './RiskBadge';

interface DashboardProps {
  language: Language;
  onNavigate: (view: AppView) => void;
  onOpenReport: (report: ScanReport) => void;
}

const OFFICIAL_DOMAIN_LOOKUP = [
  { brand: 'SBI', domain: 'sbi.co.in · onlinesbi.sbi' },
  { brand: 'HDFC Bank', domain: 'hdfcbank.com' },
  { brand: 'ICICI Bank', domain: 'icicibank.com' },
  { brand: 'Axis Bank', domain: 'axisbank.com' },
  { brand: 'Paytm', domain: 'paytm.com' },
  { brand: 'PhonePe', domain: 'phonepe.com' },
  { brand: 'Income Tax', domain: 'incometax.gov.in' },
  { brand: 'UIDAI / Aadhaar', domain: 'uidai.gov.in' },
  { brand: 'India Post', domain: 'indiapost.gov.in' },
  { brand: 'Amazon India', domain: 'amazon.in' },
  { brand: 'Google', domain: 'google.com' },
  { brand: 'PayPal', domain: 'paypal.com' },
];

export function Dashboard({ language, onNavigate, onOpenReport }: DashboardProps) {
  const t = TRANSLATIONS[language].dashboard;
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [recent, setRecent] = useState<ScanReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Quick-Check one-click auto-detect bar state
  const [quickInput, setQuickInput] = useState('');
  const [quickChannel, setQuickChannel] = useState<'auto' | 'whatsapp' | 'sms' | 'email' | 'call' | 'url'>('auto');
  const [quickScanning, setQuickScanning] = useState(false);
  const [quickError, setQuickError] = useState('');

  // Instant official domain lookup filter
  const [brandQuery, setBrandQuery] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    apiRequest<{ stats: DashboardStats; recent: ScanReport[] }>('/api/dashboard')
      .then((res) => {
        if (!active) return;
        setStats(res.stats);
        setRecent(res.recent);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load dashboard statistics.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleQuickPaste() {
    setQuickError('');
    try {
      const text = await navigator.clipboard.readText();
      if (text) setQuickInput(text);
    } catch {
      setQuickError('Clipboard access blocked by browser — please press Ctrl+V (or Cmd+V) directly.');
    }
  }

  async function handleQuickCheck(e: FormEvent) {
    e.preventDefault();
    const trimmed = quickInput.trim();
    if (!trimmed) return;
    setQuickError('');
    setQuickScanning(true);

    const lower = trimmed.toLowerCase();
    const looksLikeUrl =
      /^(https?:\/\/|www\.)\S+$/i.test(trimmed) ||
      (/^[a-z0-9.-]+\.[a-z]{2,}(\/\S*)?$/i.test(trimmed) && !trimmed.includes(' '));
    let detectedType: ScanInputType = 'sms';
    if (quickChannel !== 'auto') {
      detectedType = quickChannel;
    } else if (looksLikeUrl) {
      detectedType = 'url';
    } else if (/whatsapp|\.apk|forwarded many times|6[\s-]?digit code|telegram/i.test(lower)) {
      detectedType = 'whatsapp';
    } else if (/reply-to:|subject:|dear customer|invoice|attachment/i.test(lower)) {
      detectedType = 'email';
    } else if (/digital arrest|upi pin|fedex|caller claimed|cbi officer/i.test(lower)) {
      detectedType = 'call';
    }

    try {
      const report = await apiRequest<ScanReport>('/api/scan', {
        method: 'POST',
        body: JSON.stringify({
          inputType: detectedType,
          content: trimmed,
          language,
        }),
      });
      setQuickInput('');
      onOpenReport(report);
    } catch (err) {
      setQuickError(err instanceof Error ? err.message : 'Quick scan could not be completed.');
    } finally {
      setQuickScanning(false);
    }
  }

  const filteredBrands = OFFICIAL_DOMAIN_LOOKUP.filter(
    (item) =>
      !brandQuery.trim() ||
      item.brand.toLowerCase().includes(brandQuery.trim().toLowerCase()) ||
      item.domain.toLowerCase().includes(brandQuery.trim().toLowerCase())
  );

  const riskChartData = [
    { name: 'Low', count: stats?.lowRiskScans ?? 0, color: '#059669' },
    { name: 'Medium', count: stats?.mediumRiskAlerts ?? 0, color: '#D97706' },
    { name: 'High', count: stats?.highRiskAlerts ?? 0, color: '#E11D48' },
    { name: 'Unverified', count: stats?.unverifiedScans ?? 0, color: '#7C3AED' },
  ];

  const quickScanners: Array<{
    view: AppView;
    title: string;
    desc: string;
    Icon: typeof MessageSquareText;
    bg: string;
    border: string;
    iconBox: string;
  }> = [
    {
      view: 'whatsapp',
      title: 'WhatsApp Shield',
      desc: 'Catch fake .apk invites, 6-digit hijack codes & job groups',
      Icon: MessageCircle,
      bg: 'bg-emerald-50',
      border: 'border-emerald-300 hover:border-emerald-500',
      iconBox: 'bg-emerald-100 text-emerald-700 border-emerald-200',
    },
    {
      view: 'sms',
      title: 'SMS & Text Shield',
      desc: 'Check OTP lures, KYC/FASTag threats & urgency texts',
      Icon: MessageSquareText,
      bg: 'bg-rose-50',
      border: 'border-rose-300 hover:border-rose-500',
      iconBox: 'bg-rose-100 text-rose-700 border-rose-200',
    },
    {
      view: 'email',
      title: 'Email Shield',
      desc: 'Spot Reply-To spoofing, risky attachments & fake invoices',
      Icon: Mail,
      bg: 'bg-violet-50',
      border: 'border-violet-300 hover:border-violet-500',
      iconBox: 'bg-violet-100 text-violet-700 border-violet-200',
    },
    {
      view: 'call',
      title: 'Call & UPI Shield',
      desc: 'Detect digital arrest scares, courier scams & PIN traps',
      Icon: PhoneCall,
      bg: 'bg-sky-50',
      border: 'border-sky-300 hover:border-sky-500',
      iconBox: 'bg-sky-100 text-sky-700 border-sky-200',
    },
    {
      view: 'url',
      title: 'URL & Link Check',
      desc: 'Offline hostname and lookalike inspection (never opened)',
      Icon: Link2,
      bg: 'bg-teal-50',
      border: 'border-teal-300 hover:border-teal-500',
      iconBox: 'bg-teal-100 text-teal-700 border-teal-200',
    },
    {
      view: 'screenshot',
      title: 'Screenshot & QR',
      desc: 'OCR text extraction and safe local QR decoding',
      Icon: ScanLine,
      bg: 'bg-amber-50',
      border: 'border-amber-300 hover:border-amber-500',
      iconBox: 'bg-amber-100 text-amber-700 border-amber-200',
    },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#2D1628]">{t.title}</h1>
        <p className="mt-1.5 text-sm text-[#6B4A62]">{t.subtitle}</p>
      </div>

      {/* One-Click Quick Check Bar */}
      <form onSubmit={handleQuickCheck} className="rounded-2xl border border-pink-300 bg-white p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-2 text-sm font-semibold text-[#2D1628]">
            <Zap className="h-4 w-4 text-pink-600" aria-hidden="true" />
            <span>{language === 'te' ? 'ఒకే క్లిక్ త్వరిత తనిఖీ' : 'One-Click Quick Check'}</span>
          </div>
          <span className="text-xs text-[#6B4A62]">
            {language === 'te' ? 'WhatsApp, SMS, Email, Call లేదా URL ని గుర్తిస్తుంది' : 'Auto-detects WhatsApp, SMS, Email, Call, or URL'}
          </span>
        </div>

        {/* Color-Coded Channel Selector */}
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'auto' as const, label: 'Auto-Detect', cls: 'bg-pink-100 text-pink-800 border-pink-300', activeCls: 'bg-pink-600 text-white border-pink-600' },
            { id: 'whatsapp' as const, label: 'WhatsApp', cls: 'bg-emerald-50 text-emerald-800 border-emerald-300', activeCls: 'bg-emerald-600 text-white border-emerald-600' },
            { id: 'sms' as const, label: 'SMS / Text', cls: 'bg-rose-50 text-rose-800 border-rose-300', activeCls: 'bg-rose-600 text-white border-rose-600' },
            { id: 'email' as const, label: 'Email', cls: 'bg-violet-50 text-violet-800 border-violet-300', activeCls: 'bg-violet-600 text-white border-violet-600' },
            { id: 'call' as const, label: 'Call / UPI', cls: 'bg-sky-50 text-sky-800 border-sky-300', activeCls: 'bg-sky-600 text-white border-sky-600' },
            { id: 'url' as const, label: 'URL', cls: 'bg-teal-50 text-teal-800 border-teal-300', activeCls: 'bg-teal-600 text-white border-teal-600' },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setQuickChannel(opt.id)}
              className={`rounded-md border px-2.5 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap ${
                quickChannel === opt.id ? opt.activeCls : opt.cls
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            value={quickInput}
            onChange={(e) => setQuickInput(e.target.value)}
            placeholder={
              language === 'te'
                ? 'ఏదైనా WhatsApp, SMS, Email లేదా లింక్ ని ఇక్కడ పేస్ట్ చేయండి...'
                : 'Paste any WhatsApp forward, SMS, email, call script, or link here...'
            }
            className="flex-1 rounded-lg border border-pink-200 bg-[#FFF8FB] px-3.5 py-2.5 text-sm text-[#2D1628] placeholder:text-[#9D7893] focus:border-pink-500 focus:outline-none"
          />
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void handleQuickPaste()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-pink-200 bg-[#FFF5FA] px-3 py-2.5 text-xs font-semibold text-pink-800 hover:bg-pink-100 transition-colors whitespace-nowrap"
            >
              <ClipboardPaste className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Paste</span>
            </button>
            <button
              type="submit"
              disabled={quickScanning || !quickInput.trim()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-pink-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-pink-700 disabled:opacity-50 transition-colors whitespace-nowrap"
            >
              {quickScanning && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              <span>{quickScanning ? 'Checking...' : 'Check Now'}</span>
            </button>
          </div>
        </div>
        {quickError && <div className="text-xs text-rose-700">{quickError}</div>}
      </form>

      {error && (
        <div role="alert" className="rounded-xl border border-rose-300 bg-rose-50 p-4 text-sm text-rose-800">
          {error}
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: t.totalScans, value: stats?.totalScans ?? 0, bg: 'bg-white border-pink-200', accent: 'text-pink-700' },
          { label: t.highRisk, value: stats?.highRiskAlerts ?? 0, bg: 'bg-rose-50 border-rose-200', accent: 'text-rose-700' },
          { label: t.mediumRisk, value: stats?.mediumRiskAlerts ?? 0, bg: 'bg-amber-50 border-amber-200', accent: 'text-amber-700' },
          { label: t.lowRisk, value: stats?.lowRiskScans ?? 0, bg: 'bg-emerald-50 border-emerald-200', accent: 'text-emerald-700' },
        ].map((metric) => (
          <div key={metric.label} className={`rounded-xl border ${metric.bg} p-5 sm:p-6`}>
            <div className="text-xs font-medium text-[#6B4A62]">{metric.label}</div>
            {loading ? (
              <div className="mt-3 h-8 w-16 animate-pulse rounded bg-pink-100" />
            ) : (
              <div className={`mt-2 font-mono text-3xl font-bold tabular-nums ${metric.accent}`}>
                {metric.value}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Quick Scanners */}
      <div>
        <h2 className="font-display text-base font-semibold text-[#2D1628] mb-4">{t.quickScan}</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {quickScanners.map((sc) => (
            <button
              key={sc.view}
              onClick={() => onNavigate(sc.view)}
              className={`group text-left rounded-xl border ${sc.border} ${sc.bg} p-5 transition-colors`}
            >
              <div className="flex items-center justify-between">
                <span className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border ${sc.iconBox}`}>
                  <sc.Icon className="h-4.5 w-4.5" aria-hidden="true" />
                </span>
                <ArrowRight className="h-4 w-4 text-[#8B6B82] transition-transform group-hover:translate-x-0.5 group-hover:text-pink-700" aria-hidden="true" />
              </div>
              <div className="mt-3.5 font-display text-sm font-semibold text-[#2D1628]">{sc.title}</div>
              <div className="mt-1 text-xs leading-relaxed text-[#5A3550]">{sc.desc}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Chart + Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-5 rounded-xl border border-pink-200 bg-white p-6 flex flex-col">
          <div className="flex items-baseline justify-between">
            <h2 className="font-display text-base font-semibold text-[#2D1628]">Risk Distribution</h2>
            <span className="font-mono text-xs text-[#6B4A62] tabular-nums">
              Avg score: {stats?.avgRiskScore ?? 0}/100
            </span>
          </div>
          <div className="mt-6 h-56 w-full flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={riskChartData} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
                <XAxis dataKey="name" tick={{ fill: '#5A3550', fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fill: '#8B6B82', fontSize: 11 }} axisLine={false} tickLine={false} />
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
                <Bar dataKey="count" radius={[6, 6, 0, 0]} maxBarSize={44}>
                  {riskChartData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-7 rounded-xl border border-pink-200 bg-white flex flex-col">
          <div className="flex items-center justify-between px-6 py-4 border-b border-pink-100">
            <h2 className="font-display text-base font-semibold text-[#2D1628]">{t.recentActivity}</h2>
            <button
              onClick={() => onNavigate('history')}
              className="text-xs font-semibold text-pink-700 hover:text-pink-800"
            >
              View all
            </button>
          </div>

          {loading ? (
            <div className="p-6 space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-12 animate-pulse rounded-lg bg-pink-50" />
              ))}
            </div>
          ) : recent.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center p-10 text-center">
              <div className="font-display text-base font-semibold text-[#2D1628]">{t.emptyTitle}</div>
              <p className="mt-2 max-w-sm text-xs leading-relaxed text-[#6B4A62]">{t.emptyDesc}</p>
              <button
                onClick={() => onNavigate('sms')}
                className="mt-5 rounded-lg bg-pink-600 px-4 py-2 text-xs font-semibold text-white hover:bg-pink-700 transition-colors"
              >
                {t.runFirstScan}
              </button>
            </div>
          ) : (
            <div className="divide-y divide-pink-100">
              {recent.map((scan) => {
                const ch = getChannelStyle(scan.inputType);
                const ChIcon = ch.Icon;
                return (
                  <button
                    key={scan.scanId}
                    onClick={() => onOpenReport(scan)}
                    className="w-full px-6 py-3.5 text-left flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-pink-50/70 transition-colors"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm text-[#2D1628]">{scan.maskedInput}</div>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#6B4A62]">
                        <span className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase ${ch.chipClass}`}>
                          <ChIcon className="h-3 w-3" aria-hidden="true" />
                          <span>{ch.shortLabel}</span>
                        </span>
                        <span className="tabular-nums">{new Date(scan.createdAt).toLocaleString()}</span>
                      </div>
                    </div>
                    <RiskIndicator level={scan.riskLevel} score={scan.riskScore} language={language} compact />
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Instant Official Website Lookup */}
      <div className="rounded-xl border border-teal-200 bg-teal-50/50 p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <SearchCheck className="h-5 w-5 text-teal-700" aria-hidden="true" />
            <div>
              <h2 className="font-display text-base font-semibold text-[#2D1628]">Official Website Quick Lookup</h2>
              <p className="text-xs text-[#5A3550]">Compare suspicious links against genuine bank &amp; government domains.</p>
            </div>
          </div>
          <input
            type="text"
            value={brandQuery}
            onChange={(e) => setBrandQuery(e.target.value)}
            placeholder="Search bank or portal..."
            className="sm:w-56 rounded-lg border border-teal-200 bg-white px-3 py-2 text-xs text-[#2D1628] placeholder:text-[#8B6B82] focus:border-teal-500 focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {filteredBrands.map((item) => (
            <div key={item.brand} className="rounded-lg border border-teal-200/80 bg-white px-3.5 py-2.5">
              <div className="text-xs font-semibold text-[#2D1628]">{item.brand}</div>
              <div className="mt-0.5 font-mono text-[11px] text-teal-800 truncate">{item.domain}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
