import { ArrowRight, CheckCircle2, Globe, Lock, MailCheck, MessageCircle, MessageSquareWarning, PhoneCall, QrCode, Shield, ShieldCheck } from 'lucide-react';
import type { Language, RuntimeMeta } from '../types';
import { TRANSLATIONS } from '../i18n/translations';

interface LandingPageProps {
  language: Language;
  onLanguageChange: (lang: Language) => void;
  onOpenAuth: (mode: 'login' | 'register' | 'admin-claim') => void;
  meta: RuntimeMeta | null;
}

export function LandingPage({ language, onLanguageChange, onOpenAuth, meta }: LandingPageProps) {
  const t = TRANSLATIONS[language].landing;
  const brand = TRANSLATIONS[language].brand;

  const featureCards = [
    {
      Icon: MessageCircle,
      bg: 'bg-emerald-50',
      border: 'border-emerald-300',
      iconColor: 'text-emerald-600',
      title: 'WhatsApp Scam Shield',
      desc: 'Detects fake .apk wedding/challan files, 6-digit hijack codes, Telegram job-task groups, and suspicious international numbers.',
    },
    {
      Icon: MessageSquareWarning,
      bg: 'bg-rose-50',
      border: 'border-rose-300',
      iconColor: 'text-rose-600',
      title: 'SMS & Text Shield',
      desc: 'Flags urgency pressure, KYC & FASTag suspension threats, OTP/UPI requests, lottery lures, and Telugu or English scam cues.',
    },
    {
      Icon: MailCheck,
      bg: 'bg-violet-50',
      border: 'border-violet-300',
      iconColor: 'text-violet-600',
      title: 'Email Phishing Shield',
      desc: 'Checks sender & Reply-To mismatches, free webmail impersonation, dangerous attachments, fake invoices, and embedded links.',
    },
    {
      Icon: PhoneCall,
      bg: 'bg-sky-50',
      border: 'border-sky-300',
      iconColor: 'text-sky-600',
      title: 'Call & UPI Scam Shield',
      desc: 'Spots digital arrest scares, fake courier/police threats, screen-share demands, and PIN-to-receive UPI traps.',
    },
    {
      Icon: Globe,
      bg: 'bg-teal-50',
      border: 'border-teal-300',
      iconColor: 'text-teal-600',
      title: 'Offline URL & Domain Inspector',
      desc: 'Compares hostnames against official bank and government domains, flagging typosquatting and raw IP URLs without fetching them.',
    },
    {
      Icon: QrCode,
      bg: 'bg-amber-50',
      border: 'border-amber-300',
      iconColor: 'text-amber-600',
      title: 'Screenshot OCR & QR Scanner',
      desc: 'Extracts text from uploaded screenshots with OCR and decodes QR payloads locally in your browser without opening the link.',
    },
  ];

  return (
    <div className="min-h-screen bg-[#FCE7F3] text-[#2D1628]">
      {/* Strict 3-zone Top Bar Contract */}
      <header className="sticky top-0 z-30 border-b border-pink-200 bg-[#FCE7F3]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-6 py-4">
          <a href="#top" className="font-display text-lg font-bold tracking-tight text-pink-700 whitespace-nowrap shrink-0">
            {brand}
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#5A3550]">
            <a href="#capabilities" className="hover:text-pink-700 transition-colors whitespace-nowrap shrink-0">
              {t.features}
            </a>
            <a href="#architecture" className="hover:text-pink-700 transition-colors whitespace-nowrap shrink-0">
              {t.architecture}
            </a>
            <a href="#privacy" className="hover:text-pink-700 transition-colors whitespace-nowrap shrink-0">
              {t.safety}
            </a>
            <a href="#reporting" className="hover:text-pink-700 transition-colors whitespace-nowrap shrink-0">
              {t.reporting}
            </a>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              onClick={() => onOpenAuth('login')}
              className="rounded-lg bg-pink-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-pink-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pink-600 whitespace-nowrap shrink-0"
            >
              {t.openApp}
            </button>
          </div>
        </div>
      </header>

      <main id="top">
        {/* Hero Split */}
        <section className="mx-auto max-w-7xl px-6 py-16 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <div className="mb-5 flex items-center gap-2 text-xs font-semibold text-pink-700">
                <span>SurakshaNetra AI Agent</span>
                <span aria-hidden="true">·</span>
                <span>Problem Statement PS-08</span>
              </div>
              <h1 className="font-display text-4xl sm:text-5xl font-bold leading-[1.12] tracking-tight text-[#2D1628]">
                {t.heroTitle}
              </h1>
              <p className="mt-6 max-w-xl text-base sm:text-lg leading-relaxed text-[#5A3550]">
                {t.heroSubtitle}
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  onClick={() => onOpenAuth('register')}
                  className="inline-flex items-center gap-2 rounded-lg bg-pink-600 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-pink-700 whitespace-nowrap shrink-0"
                >
                  <span>{t.startScanning}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
                <a
                  href="#architecture"
                  className="inline-flex items-center gap-2 rounded-lg border border-pink-300 bg-white px-6 py-3 text-sm font-semibold text-pink-800 transition-colors hover:bg-pink-50 whitespace-nowrap shrink-0"
                >
                  {t.viewArchitecture}
                </a>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-4 text-xs text-[#6B4A62]">
                <span>Language:</span>
                <div className="inline-flex rounded-lg border border-pink-200 bg-white p-1">
                  <button
                    onClick={() => onLanguageChange('en')}
                    className={`rounded-md px-3 py-1 font-medium transition-colors whitespace-nowrap shrink-0 ${
                      language === 'en' ? 'bg-pink-600 text-white' : 'text-[#6B4A62] hover:text-pink-800'
                    }`}
                  >
                    English
                  </button>
                  <button
                    onClick={() => onLanguageChange('te')}
                    className={`rounded-md px-3 py-1 font-medium transition-colors whitespace-nowrap shrink-0 ${
                      language === 'te' ? 'bg-pink-600 text-white' : 'text-[#6B4A62] hover:text-pink-800'
                    }`}
                  >
                    తెలుగు
                  </button>
                </div>
                {meta?.adminClaimAvailable && (
                  <button
                    onClick={() => onOpenAuth('admin-claim')}
                    className="font-semibold text-teal-700 hover:text-teal-800 underline underline-offset-4 whitespace-nowrap shrink-0"
                  >
                    First-run admin setup
                  </button>
                )}
              </div>

              <p className="mt-6 max-w-xl text-xs leading-relaxed text-[#6B4A62]">
                {t.disclaimer}
              </p>
            </div>

            <div className="lg:col-span-6 flex">
              <div className="relative w-full overflow-hidden rounded-2xl border border-pink-200 bg-white min-h-[300px] lg:min-h-[420px]">
                <img
                  src="/src/assets/images/hero_suraksha_shield_1798440840707.jpg"
                  alt="SurakshaNetra protective sapphire optical lens symbolizing defensive cybersecurity monitoring"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#2D1628]/85 via-transparent to-transparent" />
                <div className="absolute bottom-0 left-0 right-0 p-6 flex flex-wrap items-center justify-between gap-4 text-xs text-pink-50">
                  <div className="flex items-center gap-2 font-medium">
                    <Shield className="h-4 w-4 text-pink-300" aria-hidden="true" />
                    <span>Zero-fetch URL inspection</span>
                  </div>
                  <div className="flex items-center gap-3 font-mono tabular-nums text-pink-100">
                    <span>3 MCP Servers</span>
                    <span aria-hidden="true">·</span>
                    <span>8 Live Tools</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 4-column summary strip below hero split */}
          <div className="mt-14 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Risk Scale', value: '0–100', detail: 'Low (0–29) · Medium (30–69) · High (70–100)', bg: 'bg-white', text: 'text-pink-700', border: 'border-pink-200' },
              { label: 'Security Guard', value: 'Auto-Lock', detail: 'Password strength check & idle lock protection', bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200' },
              { label: 'URL Protection', value: 'No Fetch', detail: 'Never opens or visits suspicious destinations', bg: 'bg-teal-50', text: 'text-teal-700', border: 'border-teal-200' },
              { label: 'Privacy Storage', value: 'PII Masked', detail: 'OTPs, phones, emails & cards redacted', bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200' },
            ].map((item) => (
              <div key={item.label} className={`rounded-xl border ${item.border} ${item.bg} p-6`}>
                <div className="text-xs font-medium text-[#6B4A62]">{item.label}</div>
                <div className={`mt-2 font-mono text-2xl font-bold tabular-nums ${item.text}`}>{item.value}</div>
                <div className="mt-1 text-xs leading-relaxed text-[#5A3550]">{item.detail}</div>
              </div>
            ))}
          </div>
        </section>

        {/* Capabilities */}
        <section id="capabilities" className="border-t border-pink-200 bg-white/70 py-20">
          <div className="mx-auto max-w-7xl px-6">
            <div className="max-w-2xl">
              <h2 className="font-display text-3xl font-bold text-[#2D1628]">Multi-channel scam &amp; phishing inspection</h2>
              <p className="mt-3 text-[#5A3550]">
                Submit suspicious content from SMS, email, links, screenshots, or QR codes. Every scan combines transparent rule evidence with Gemini reasoning.
              </p>
            </div>

            <div className="mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {featureCards.map((feature) => (
                <div key={feature.title} className={`rounded-xl border ${feature.border} ${feature.bg} p-6`}>
                  <feature.Icon className={`h-5 w-5 ${feature.iconColor}`} aria-hidden="true" />
                  <h3 className="mt-4 font-display text-lg font-semibold text-[#2D1628]">{feature.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#5A3550]">{feature.desc}</p>
                </div>
              ))}
            </div>
            <div className="mt-6 flex items-center gap-2 text-xs text-[#6B4A62]">
              <ShieldCheck className="h-4 w-4 text-emerald-600" aria-hidden="true" />
              <span>Includes built-in Security Guard with idle session lock, browser permission audit, and local-only password check.</span>
            </div>
          </div>
        </section>

        {/* Architecture */}
        <section id="architecture" className="border-t border-pink-200 py-20">
          <div className="mx-auto max-w-7xl px-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
              <div className="lg:col-span-5">
                <h2 className="font-display text-3xl font-bold text-[#2D1628]">Real Model Context Protocol execution</h2>
                <p className="mt-4 text-sm leading-relaxed text-[#5A3550]">
                  SurakshaNetra connects a central MCP client to three isolated MCP servers using official <code className="font-mono text-pink-700 font-medium">tools/list</code> discovery and <code className="font-mono text-pink-700 font-medium">tools/call</code> invocation.
                </p>
                <div className="mt-6 overflow-hidden rounded-xl border border-pink-200 bg-white">
                  <img
                    src="/src/assets/images/awareness_lens_banner_1798440839571.jpg"
                    alt="Dark glass smartphone, digital envelope, and hexagonal inspection lens"
                    referrerPolicy="no-referrer"
                    className="h-56 w-full object-cover"
                  />
                </div>
              </div>

              <div className="lg:col-span-7 space-y-4">
                {[
                  {
                    num: '01',
                    name: 'Content & Language Analysis MCP Server',
                    tools: 'message_analysis_tool · phishing_keyword_tool',
                    desc: 'Detects urgency, threats, unexpected rewards, OTP/PIN requests, sender spoofing, and English/Telugu scam patterns.',
                    bg: 'bg-white border-pink-200',
                    toolColor: 'text-pink-700',
                  },
                  {
                    num: '02',
                    name: 'URL & Domain Intelligence MCP Server',
                    tools: 'url_reputation_tool · domain_analysis_tool',
                    desc: 'Validates URL schemes, blocks private/loopback IPs, checks configured reputation providers, and analyzes lookalike brand structures without visiting links.',
                    bg: 'bg-sky-50 border-sky-200',
                    toolColor: 'text-teal-700',
                  },
                  {
                    num: '03',
                    name: 'Risk Scoring & Storage MCP Server',
                    tools: 'risk_assessment_tool · safety_recommendation_tool · scan_history_tool · save_scan_tool',
                    desc: 'Deduplicates evidence into a 0–100 score, flags incomplete checks as Unverified, recommends reporting channels, and stores masked scans in SQLite.',
                    bg: 'bg-purple-50 border-purple-200',
                    toolColor: 'text-purple-700',
                  },
                ].map((srv) => (
                  <div key={srv.num} className={`rounded-xl border ${srv.bg} p-6`}>
                    <h3 className="font-display text-lg font-semibold text-[#2D1628]">
                      {srv.num}. {srv.name}
                    </h3>
                    <p className={`mt-1 font-mono text-xs font-medium ${srv.toolColor}`}>{srv.tools}</p>
                    <p className="mt-2 text-sm leading-relaxed text-[#5A3550]">{srv.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Privacy & Reporting */}
        <section id="privacy" className="border-t border-pink-200 bg-white/80 py-20">
          <div className="mx-auto max-w-7xl px-6 grid grid-cols-1 lg:grid-cols-2 gap-12">
            <div>
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-teal-700">
                <Lock className="h-4 w-4" aria-hidden="true" />
                <span>Defensive Design</span>
              </div>
              <h2 className="mt-3 font-display text-2xl font-bold text-[#2D1628]">Built for privacy and honest uncertainty</h2>
              <ul className="mt-6 space-y-3 text-sm text-[#4A2B42]">
                {[
                  'Submitted messages are wrapped as untrusted data to resist prompt-injection attempts.',
                  'OTPs, phone numbers, email addresses, card digits, and ID numbers are masked before database storage.',
                  'If an external URL reputation API key is missing or unreachable, the check is labeled Unverified — never treated as safe.',
                  'All passwords use salted scrypt hashing and user scan histories are strictly scoped to the signed-in account.',
                ].map((point) => (
                  <li key={point} className="flex items-start gap-3">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div id="reporting">
              <h2 className="font-display text-2xl font-bold text-[#2D1628]">Official fraud reporting channels</h2>
              <p className="mt-2 text-sm text-[#5A3550]">
                If you suspect financial fraud or impersonation, report it through official channels directly.
              </p>
              <div className="mt-6 divide-y divide-pink-100 rounded-xl border border-pink-200 bg-[#FFF5FA]">
                {(meta?.reportingChannels ?? [
                  { name: 'National Cyber Crime Reporting Portal (India)', url: 'https://cybercrime.gov.in', phone: '1930', description: 'Report financial cyber fraud and phishing.' },
                  { name: 'Sanchar Saathi — Chakshu (DoT)', url: 'https://sancharsaathi.gov.in', phone: '1930', description: 'Report suspected fraud SMS, calls, and WhatsApp.' },
                  { name: 'CERT-In', url: 'https://www.cert-in.org.in', phone: '1800-11-4949', description: 'Report phishing domains and security incidents.' },
                ]).slice(0, 3).map((ch) => (
                  <div key={ch.name} className="p-4 flex items-center justify-between gap-4">
                    <div>
                      <div className="text-sm font-semibold text-[#2D1628]">{ch.name}</div>
                      <div className="text-xs text-[#6B4A62] mt-0.5">{ch.description}</div>
                    </div>
                    <div className="font-mono text-xs font-semibold text-pink-700 tabular-nums shrink-0">{ch.phone}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-pink-200 bg-[#FCE7F3] py-8">
        <div className="mx-auto max-w-7xl px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#6B4A62]">
          <span>SurakshaNetra AI Agent — Scam &amp; Phishing Detection Assistant</span>
          <span>Automated checks do not guarantee safety · Never share OTPs or passwords</span>
        </div>
      </footer>
    </div>
  );
}
