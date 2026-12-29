import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  FileSearch,
  Globe,
  Link2,
  Loader2,
  Mail,
  MessageCircle,
  MessageSquareText,
  Mic,
  MicOff,
  PhoneCall,
  RotateCcw,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Wrench,
} from 'lucide-react';
import type { Language, PhishingCheckSummary, ScanReport } from '../types';
import { apiRequest } from '../utils/api';
import { getChannelStyle } from '../utils/channelTheme';
import { RiskIndicator } from './RiskBadge';

type AssistantChannel = 'auto' | 'whatsapp' | 'sms' | 'email' | 'call' | 'url';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  channel?: AssistantChannel;
  toolsUsed?: string[];
  geminiStatus?: string;
  phishingCheck?: PhishingCheckSummary | null;
}

interface AssistantChatProps {
  language: Language;
  onOpenFullScan?: (report: ScanReport) => void;
}

type BrowserSpeechRecognition = {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
};

const CHANNEL_OPTIONS: Array<{
  id: AssistantChannel;
  labelEn: string;
  labelTe: string;
  Icon: typeof Sparkles;
  activeCls: string;
}> = [
  {
    id: 'auto',
    labelEn: 'Auto-Detect',
    labelTe: 'ఆటో-గుర్తింపు',
    Icon: Sparkles,
    activeCls: 'border-cyan-400/60 bg-cyan-500/20 text-cyan-200',
  },
  {
    id: 'whatsapp',
    labelEn: 'WhatsApp',
    labelTe: 'WhatsApp',
    Icon: MessageCircle,
    activeCls: 'border-emerald-400/60 bg-emerald-500/20 text-emerald-200',
  },
  {
    id: 'sms',
    labelEn: 'SMS',
    labelTe: 'SMS',
    Icon: MessageSquareText,
    activeCls: 'border-rose-400/60 bg-rose-500/20 text-rose-200',
  },
  {
    id: 'email',
    labelEn: 'Email',
    labelTe: 'ఇమెయిల్',
    Icon: Mail,
    activeCls: 'border-violet-400/60 bg-violet-500/20 text-violet-200',
  },
  {
    id: 'call',
    labelEn: 'Call / UPI',
    labelTe: 'కాల్ / UPI',
    Icon: PhoneCall,
    activeCls: 'border-sky-400/60 bg-sky-500/20 text-sky-200',
  },
  {
    id: 'url',
    labelEn: 'URL',
    labelTe: 'లింక్',
    Icon: Link2,
    activeCls: 'border-teal-400/60 bg-teal-500/20 text-teal-200',
  },
];

const QUICK_CHECKS: Record<Language, Array<{ label: string; channel: AssistantChannel; text: string }>> = {
  en: [
    {
      label: 'Test Bank KYC SMS',
      channel: 'sms',
      text: 'URGENT: Your SBI account will be blocked in 2 hours. Update KYC now at http://sbi-kyc-update-alert.xyz and share your OTP 482910.',
    },
    {
      label: 'Test WhatsApp APK',
      channel: 'whatsapp',
      text: 'Please download Wedding_Invitation.apk to see photos and share the 6-digit code sent to your phone by mistake.',
    },
    {
      label: 'Test Fake Email',
      channel: 'email',
      text: 'Reply-To: claim@protonmail.com\nOverdue Invoice attached (Invoice_2026.zip). Wire payment within 24 hours to avoid suspension.',
    },
    {
      label: 'Test UPI Call Scam',
      channel: 'call',
      text: 'Caller claims to be CBI officer saying I am under digital arrest for a FedEx parcel and asks me to enter my UPI PIN for verification.',
    },
    {
      label: 'How to spot KYC scams?',
      channel: 'auto',
      text: 'How do I spot a fake bank KYC SMS?',
    },
  ],
  te: [
    {
      label: 'నకిలీ KYC SMS పరీక్ష',
      channel: 'sms',
      text: 'URGENT: Your SBI account will be blocked in 2 hours. Update KYC at http://sbi-kyc-update-alert.xyz and share OTP.',
    },
    {
      label: 'UPI QR మోసం గురించి',
      channel: 'auto',
      text: 'UPI ద్వారా డబ్బు పొందడానికి QR కోడ్ స్కాన్ చేయడం సురక్షితమేనా?',
    },
    {
      label: 'లింక్ క్లిక్ చేస్తే ఏం చేయాలి?',
      channel: 'auto',
      text: 'అనుమానాస్పద లింక్ క్లిక్ చేసిన వెంటనే ఏమి చేయాలి?',
    },
    {
      label: 'WhatsApp APK పరీక్ష',
      channel: 'whatsapp',
      text: 'Download Wedding_Invitation.apk and earn Rs 5000 daily by liking YouTube videos.',
    },
  ],
};

function getWelcomeMessage(language: Language): ChatMessage {
  return {
    id: 'welcome',
    role: 'assistant',
    text:
      language === 'te'
        ? 'నమస్కారం! నేను మీ ఫిషింగ్ గుర్తింపు సహాయకుడిని. అనుమానాస్పద WhatsApp సందేశం, SMS, ఇమెయిల్, కాల్ స్క్రిప్ట్ లేదా లింక్‌ను ఇక్కడ పేస్ట్ చేయండి—నేను వెంటనే ప్రమాద స్కోర్, హెచ్చరిక సంకేతాలు మరియు రక్షణ సూచనలు చూపిస్తాను. మీ అసలు OTP లేదా పాస్‌వర్డ్ ఎప్పుడూ పంచుకోవద్దు.'
        : 'Welcome! I am your Phishing Detection Assistant. Paste any suspicious WhatsApp message, SMS, email, call script, or link below—I will check it for phishing red flags, lookalike domains, and urgency lures without ever opening the link. Never paste real OTPs, passwords, or PINs.',
  };
}

export function AssistantChat({ language, onOpenFullScan }: AssistantChatProps) {
  const isTe = language === 'te';
  const [messages, setMessages] = useState<ChatMessage[]>([getWelcomeMessage(language)]);
  const [channel, setChannel] = useState<AssistantChannel>('auto');
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());
  const [listening, setListening] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [voiceError, setVoiceError] = useState('');
  const bottomRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  async function sendMessage(text: string, overrideChannel?: AssistantChannel) {
    const trimmed = text.trim();
    if (!trimmed || sending) return;

    const chosenChannel = overrideChannel ?? channel;
    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      text: trimmed,
      channel: chosenChannel,
    };
    const nextHistory = [...messages, userMsg].slice(-10).map((m) => ({ role: m.role, text: m.text }));
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setVoiceError('');
    setSending(true);

    try {
      const res = await apiRequest<{
        reply: string;
        geminiStatus: string;
        toolsUsed: string[];
        phishingCheck?: PhishingCheckSummary | null;
      }>('/api/chat', {
        method: 'POST',
        body: JSON.stringify({
          message: trimmed,
          channel: chosenChannel,
          history: nextHistory.slice(0, -1),
          language,
        }),
      });
      setMessages((prev) => [
        ...prev,
        {
          id: `a_${Date.now()}`,
          role: 'assistant',
          text: res.reply,
          toolsUsed: res.toolsUsed,
          geminiStatus: res.geminiStatus,
          phishingCheck: res.phishingCheck ?? null,
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `e_${Date.now()}`,
          role: 'assistant',
          text: err instanceof Error ? `Error: ${err.message}` : 'Unable to reach the assistant right now.',
        },
      ]);
    } finally {
      setSending(false);
    }
  }

  async function handleSaveFullReport(msgId: string, check: PhishingCheckSummary) {
    if (savingId) return;
    setSavingId(msgId);
    try {
      const report = await apiRequest<ScanReport>('/api/scan', {
        method: 'POST',
        body: JSON.stringify({
          inputType: check.inputType,
          content: check.sampleText,
          language,
        }),
      });
      setSavedIds((prev) => new Set(prev).add(msgId));
      if (onOpenFullScan) {
        onOpenFullScan(report);
      }
    } catch {
      // Errors stay inline without disruptive alert popups
    } finally {
      setSavingId(null);
    }
  }

  function handleResetChat() {
    setMessages([getWelcomeMessage(language)]);
    setVoiceError('');
  }

  function handleToggleMic() {
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }
    const win = window as unknown as {
      SpeechRecognition?: new () => BrowserSpeechRecognition;
      webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) {
      setVoiceError(isTe ? 'ఈ బ్రౌజర్‌లో వాయిస్ ఇన్‌పుట్ సపోర్ట్ లేదు.' : 'Voice input is not supported in this browser.');
      return;
    }
    setVoiceError('');
    const rec = new SpeechRec();
    rec.lang = isTe ? 'te-IN' : 'en-IN';
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript?.trim();
      if (transcript) setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
    };
    rec.onerror = () => {
      setListening(false);
      setVoiceError(isTe ? 'మైక్రోఫోన్ అందుబాటులో లేదు.' : 'Microphone access was denied or unavailable.');
    };
    rec.onend = () => setListening(false);
    recognitionRef.current = rec;
    setListening(true);
    rec.start();
  }

  async function handleCopyReply(id: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Ignore clipboard failures
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    void sendMessage(input);
  }

  function getScoreBarColor(level: PhishingCheckSummary['riskLevel']) {
    if (level === 'High') return 'bg-rose-500';
    if (level === 'Medium') return 'bg-amber-400';
    if (level === 'Low') return 'bg-emerald-400';
    return 'bg-slate-400';
  }

  return (
    <div className="max-w-5xl flex flex-col h-[calc(100vh-10.5rem)] min-h-[580px]">
      {/* Header */}
      <div className="mb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-cyan-300">
            <ShieldAlert className="h-4 w-4" aria-hidden="true" />
            <span>{isTe ? 'రియల్-టైమ్ మోసం & ఫిషింగ్ విశ్లేషణ' : 'Real-Time Scam & Phishing Inspector'}</span>
          </div>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold bg-gradient-to-r from-white via-sky-100 to-cyan-300 bg-clip-text text-transparent">
            {isTe ? 'ఫిషింగ్ గుర్తింపు సహాయకుడు' : 'Phishing Detection Assistant'}
          </h1>
          <p className="mt-1 text-sm text-[#94A3B8]">
            {isTe
              ? 'WhatsApp, SMS, ఇమెయిల్, కాల్/UPI లేదా లింక్‌లను సురక్షితంగా పేస్ట్ చేసి తక్షణ ప్రమాద స్కోర్ పొందండి.'
              : 'Paste suspicious messages, emails, call scripts, or URLs for instant risk scoring, red flags, and safe next steps.'}
          </p>
        </div>

        <button
          type="button"
          onClick={handleResetChat}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#2D5086] bg-[#112440] px-3 py-2 text-xs font-semibold text-sky-200 hover:bg-[#163055] transition-colors whitespace-nowrap shrink-0"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{isTe ? 'కొత్త చాట్' : 'New Check'}</span>
        </button>
      </div>

      {/* Chat Stream */}
      <div className="flex-1 overflow-y-auto rounded-t-2xl border border-[#233F6B] bg-[#0F2038]/95 p-4 sm:p-6 space-y-5">
        {messages.map((msg) => (
          <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div
              className={`max-w-[92%] sm:max-w-[85%] rounded-2xl px-4 py-3.5 text-sm leading-relaxed ${
                msg.role === 'user'
                  ? 'bg-sky-500 text-white shadow-[0_6px_20px_rgba(14,165,233,0.25)]'
                  : 'bg-[#122847] border border-[#264575] text-[#F1F5F9]'
              }`}
            >
              {msg.role === 'user' && msg.channel && msg.channel !== 'auto' && (
                <div className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-sky-100/85">
                  {msg.channel}
                </div>
              )}

              {msg.role === 'assistant' && (
                <div className="mb-2 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-cyan-300">
                    <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{isTe ? 'ఫిషింగ్ సహాయకుడు' : 'Phishing Assistant'}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleCopyReply(msg.id, msg.text)}
                    aria-label="Copy reply"
                    className="inline-flex items-center gap-1 text-[11px] text-[#94A3B8] hover:text-sky-200 transition-colors"
                  >
                    {copiedId === msg.id ? <Check className="h-3 w-3 text-emerald-400" aria-hidden="true" /> : <Copy className="h-3 w-3" aria-hidden="true" />}
                    <span>{copiedId === msg.id ? (isTe ? 'కాపీ అయింది' : 'Copied') : isTe ? 'కాపీ' : 'Copy'}</span>
                  </button>
                </div>
              )}

              <div className="whitespace-pre-wrap">{msg.text}</div>

              {/* Inline Structured Phishing Verdict Card */}
              {msg.phishingCheck && (() => {
                const check = msg.phishingCheck;
                const chStyle = getChannelStyle(check.inputType);
                const isSaved = savedIds.has(msg.id);
                return (
                  <div className="mt-4 rounded-xl border border-[#2D5086] bg-[#0B192E] p-4 space-y-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <RiskIndicator level={check.riskLevel} language={language} />
                        <span className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold ${chStyle.chipClass}`}>
                          {chStyle.shortLabel}
                        </span>
                      </div>
                      <div className="font-mono text-sm font-bold tabular-nums text-[#F1F5F9]">
                        {check.riskScore}
                        <span className="text-xs font-medium text-[#94A3B8]"> / 100</span>
                      </div>
                    </div>

                    {/* Score Meter */}
                    <div className="h-2 w-full rounded-full bg-[#173054] overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${getScoreBarColor(check.riskLevel)}`}
                        style={{ width: `${Math.max(4, Math.min(100, check.riskScore))}%` }}
                      />
                    </div>

                    {/* Detected Signals */}
                    {check.signals.length > 0 && (
                      <div className="space-y-2">
                        <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-amber-300">
                          <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>
                            {isTe ? `గుర్తించిన ప్రమాద సంకేతాలు (${check.signals.length})` : `Detected Red Flags (${check.signals.length})`}
                          </span>
                        </div>
                        <div className="space-y-1.5">
                          {check.signals.slice(0, 5).map((sig, idx) => (
                            <div
                              key={`${sig.key || sig.title}_${idx}`}
                              className="rounded-lg border border-[#1E3B66] bg-[#10233E] px-3 py-2 text-xs"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-semibold text-[#F1F5F9]">{sig.title}</span>
                                <span
                                  className={`rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase shrink-0 ${
                                    sig.severity === 'high'
                                      ? 'bg-rose-500/20 text-rose-300'
                                      : sig.severity === 'medium'
                                      ? 'bg-amber-500/20 text-amber-300'
                                      : 'bg-sky-500/20 text-sky-300'
                                  }`}
                                >
                                  {sig.severity}
                                </span>
                              </div>
                              {sig.evidence && (
                                <div className="mt-1 font-mono text-[11px] text-[#94A3B8] break-words">
                                  {sig.evidence}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Domain / Lookalike Warnings */}
                    {check.domainComparison.length > 0 && (
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-teal-300">
                          <Globe className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{isTe ? 'డొమైన్ పరిశీలన' : 'Domain Check (never opened)'}</span>
                        </div>
                        {check.domainComparison.slice(0, 3).map((d, idx) => (
                          <div key={`${d.submittedDomain}_${idx}`} className="rounded-lg border border-[#1E3B66] bg-[#10233E] px-3 py-2 text-xs">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="font-mono font-semibold text-cyan-200">{d.submittedDomain}</span>
                              <span
                                className={`text-[10px] font-semibold ${
                                  d.relation === 'lookalike_warning'
                                    ? 'text-rose-300'
                                    : d.relation === 'official_match'
                                    ? 'text-emerald-300'
                                    : 'text-amber-300'
                                }`}
                              >
                                {d.relation === 'lookalike_warning'
                                  ? `Lookalike of ${d.officialDomain}`
                                  : d.relation === 'official_match'
                                  ? 'Official Match'
                                  : 'Unverified External'}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Top Safety Steps */}
                    {check.recommendations.length > 0 && (
                      <div className="space-y-1">
                        <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-emerald-300">
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{isTe ? 'సురక్షిత చర్యలు' : 'Recommended Next Steps'}</span>
                        </div>
                        <ul className="space-y-1 text-xs text-[#CBD5E1] list-disc pl-4">
                          {check.recommendations.slice(0, 3).map((rec, i) => (
                            <li key={i}>{rec}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Save Full Report Action */}
                    <div className="pt-2 border-t border-[#1E3B66] flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] text-[#94A3B8]">
                        {isTe ? 'లింక్‌లు తెరవబడలేదు · డేటా మాస్క్ చేయబడుతుంది' : 'Links never opened · PII masked if saved'}
                      </span>
                      <button
                        type="button"
                        disabled={savingId === msg.id}
                        onClick={() => void handleSaveFullReport(msg.id, check)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-sky-400/50 bg-sky-500/20 px-3 py-1.5 text-xs font-semibold text-sky-200 hover:bg-sky-500/30 disabled:opacity-60 transition-colors"
                      >
                        {savingId === msg.id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                        ) : isSaved ? (
                          <Check className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
                        ) : (
                          <FileSearch className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        <span>
                          {savingId === msg.id
                            ? isTe
                              ? 'సేవ్ అవుతోంది...'
                              : 'Saving...'
                            : isSaved
                            ? isTe
                              ? 'రిపోర్ట్ సేవ్ అయింది'
                              : 'Saved to History'
                            : isTe
                            ? 'పూర్తి రిపోర్ట్ సేవ్ చేయండి'
                            : 'Save Full Report'}
                        </span>
                      </button>
                    </div>
                  </div>
                );
              })()}

              {msg.toolsUsed && msg.toolsUsed.length > 0 && (
                <div className="mt-2.5 pt-2 border-t border-[#1F3A63] flex items-center gap-1.5 text-[11px] text-[#94A3B8] font-mono">
                  <Wrench className="h-3 w-3 text-cyan-400 shrink-0" aria-hidden="true" />
                  <span className="truncate">MCP checks: {Array.from(new Set(msg.toolsUsed)).join(', ')}</span>
                </div>
              )}
            </div>
          </div>
        ))}

        {sending && (
          <div className="flex justify-start">
            <div className="inline-flex items-center gap-2 rounded-xl border border-[#264575] bg-[#122847] px-4 py-3 text-xs text-sky-100">
              <Loader2 className="h-4 w-4 animate-spin text-cyan-400" aria-hidden="true" />
              <span>{isTe ? 'ఫిషింగ్ సంకేతాలు మరియు లింక్‌లను తనిఖీ చేస్తోంది...' : 'Inspecting for phishing lures, lookalike domains & risk signals...'}</span>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Quick Phishing Test & Prompt Chips */}
      <div className="border-x border-[#233F6B] bg-[#0B192E] px-4 py-2.5 flex gap-2 overflow-x-auto">
        {QUICK_CHECKS[language].map((item) => (
          <button
            key={item.label}
            type="button"
            disabled={sending}
            onClick={() => void sendMessage(item.text, item.channel)}
            className="text-xs font-medium text-sky-100 hover:text-white hover:bg-sky-500/80 border border-[#233F6B] bg-[#112440] rounded-lg px-3 py-1.5 whitespace-nowrap shrink-0 transition-colors"
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Input Composer with Channel Selector */}
      <form onSubmit={handleSubmit} className="rounded-b-2xl border border-[#233F6B] bg-[#112440] p-3.5 space-y-2.5">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          {CHANNEL_OPTIONS.map((opt) => {
            const active = channel === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setChannel(opt.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? opt.activeCls
                    : 'border-[#1E3B66] bg-[#0B1930] text-[#94A3B8] hover:text-sky-100 hover:border-[#2D5086]'
                }`}
              >
                <opt.Icon className="h-3 w-3" aria-hidden="true" />
                <span>{isTe ? opt.labelTe : opt.labelEn}</span>
              </button>
            );
          })}
        </div>

        {voiceError && <div className="text-xs text-rose-300 px-1">{voiceError}</div>}

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleToggleMic}
            aria-label={listening ? 'Stop voice input' : 'Speak message'}
            className={`rounded-lg border p-2.5 transition-colors shrink-0 ${
              listening
                ? 'border-rose-400 bg-rose-500/20 text-rose-200'
                : 'border-amber-500/45 bg-amber-950/45 text-amber-200 hover:bg-amber-500/20'
            }`}
          >
            {listening ? <MicOff className="h-4 w-4" aria-hidden="true" /> : <Mic className="h-4 w-4" aria-hidden="true" />}
          </button>
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={
              isTe
                ? 'అనుమానాస్పద సందేశం, ఇమెయిల్, లింక్ పేస్ట్ చేయండి లేదా ప్రశ్న అడగండి...'
                : 'Paste a suspicious message, email, or link—or ask a phishing question...'
            }
            className="flex-1 rounded-lg border border-[#233F6B] bg-[#0B1930] px-3.5 py-2.5 text-sm text-[#F1F5F9] placeholder:text-[#647D9E] focus:border-sky-400 focus:outline-none"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-sky-500 px-4 py-2.5 text-sm font-semibold text-white hover:bg-sky-400 disabled:opacity-50 transition-colors shrink-0"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">{isTe ? 'తనిఖీ' : 'Check'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
