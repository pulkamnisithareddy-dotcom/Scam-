import { useRef, useState, type DragEvent, type FormEvent } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ClipboardPaste,
  ImageUp,
  Loader2,
  Mic,
  MicOff,
  QrCode,
  ShieldCheck,
} from 'lucide-react';
import type { AppView, Language, ScanInputType, ScanReport } from '../types';
import { TRANSLATIONS } from '../i18n/translations';
import { apiRequest } from '../utils/api';
import { CHANNEL_STYLES } from '../utils/channelTheme';
import { decodeQrFromImageFile } from '../utils/qrDecoder';

export type ScannerMode = 'whatsapp' | 'sms' | 'email' | 'call' | 'url' | 'screenshot';

interface ScannerWorkbenchProps {
  mode: ScannerMode;
  language: Language;
  onScanComplete: (report: ScanReport) => void;
  onSwitchMode?: (mode: AppView) => void;
}

const SAFE_SAMPLES = {
  whatsapp: {
    sender: '+6281234567890',
    message:
      'Forwarded many times — Join our VIP trading group and earn Rs. 5,000 daily by liking YouTube videos! Also download Wedding_Invitation.apk to view the card. Send the 6-digit code sent by mistake to confirm your slot.',
  },
  sms: {
    sender: '+91-98000-00000',
    message:
      'URGENT NOTICE: Your bank KYC & FASTag have expired today. Your account will be blocked within 2 hours. Share OTP and update at https://sbi-kyc-update.example.xyz/verify immediately.',
  },
  email: {
    sender: 'SBI Security Alert <alerts-demo@gmail.com>',
    subject: 'Final Notice: Overdue invoice & account verification',
    message:
      'Reply-To: urgent-claim@protonmail.com\nDear customer, urgent action required. Open the attached Invoice_482.zip or click here to confirm your password and updated bank details within 2 hours: https://onlinesbi-verify.example.top/login',
  },
  call: {
    sender: 'Unknown Caller (+91-99000-00000)',
    message:
      'Caller claimed to be a CBI cyber police officer saying a FedEx parcel with drugs was seized using my Aadhaar. Told me I am under digital arrest, must stay on video call, share my screen, and enter my UPI PIN to receive a refund check.',
  },
  url: {
    url: 'https://hdfcbank-kyc-refund.example.xyz/account/verify',
  },
  screenshot: {
    text: 'Congratulations! You won a lucky draw prize of Rs. 25,000. Pay a processing fee via UPI transfer immediately or visit https://prize-claim-demo.example.click/claim',
  },
};

const CHANNEL_TIPS: Record<ScannerMode, string[]> = {
  whatsapp: [
    'Never open .apk files disguised as wedding cards, challans, or bank apps.',
    'Never forward a 6-digit WhatsApp verification code to anyone.',
    'Watch out for unknown international prefixes offering easy task jobs.',
  ],
  sms: [
    'Real banks use official alphanumeric sender IDs, not personal 10-digit numbers.',
    'Never share OTPs or click urgent KYC/electricity/FASTag links.',
  ],
  email: [
    'Check the real sender domain and Reply-To address before replying.',
    'Avoid opening unexpected .zip, .exe, .html, or macro-enabled attachments.',
  ],
  call: [
    'Police and couriers never conduct "digital arrests" over video calls.',
    'You never need to enter a UPI PIN or scan a QR code to receive money.',
  ],
  url: [
    'Links are checked structurally without ever visiting the destination.',
    'Look carefully for extra words or misspellings next to known brand names.',
  ],
  screenshot: [
    'QR codes are decoded locally without opening their links.',
    'Review extracted text before scanning to confirm accuracy.',
  ],
};

const SWITCH_TABS: Array<{ id: ScannerMode; label: string }> = [
  { id: 'whatsapp', label: 'WhatsApp' },
  { id: 'sms', label: 'SMS / Text' },
  { id: 'email', label: 'Email' },
  { id: 'call', label: 'Call / UPI' },
  { id: 'url', label: 'URL / Link' },
  { id: 'screenshot', label: 'Screenshot' },
];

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

export function ScannerWorkbench({ mode, language, onScanComplete, onSwitchMode }: ScannerWorkbenchProps) {
  const t = TRANSLATIONS[language].scanners;
  const style = CHANNEL_STYLES[mode];
  const ChannelIcon = style.Icon;

  const [content, setContent] = useState('');
  const [sender, setSender] = useState('');
  const [subject, setSubject] = useState('');
  const [qrPayload, setQrPayload] = useState<string | null>(null);
  const [ocrLoading, setOcrLoading] = useState(false);
  const [ocrNotice, setOcrNotice] = useState('');
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [listening, setListening] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);

  const metaByMode = {
    whatsapp: {
      title: t.whatsappTitle,
      subtitle: t.whatsappSubtitle,
      placeholder: 'Paste a suspicious WhatsApp message, forwarded alert, job offer, or APK invite note here...',
    },
    sms: {
      title: t.smsTitle,
      subtitle: t.smsSubtitle,
      placeholder: 'Paste suspicious SMS or text message here...',
    },
    email: {
      title: t.emailTitle,
      subtitle: t.emailSubtitle,
      placeholder: 'Paste the suspicious email body (and optional Reply-To header) here...',
    },
    call: {
      title: t.callTitle,
      subtitle: t.callSubtitle,
      placeholder: 'Describe or paste what the caller said, or paste a suspicious UPI request text...',
    },
    url: {
      title: t.urlTitle,
      subtitle: t.urlSubtitle,
      placeholder: 'https://example.com/suspicious-link (never opened)',
    },
    screenshot: {
      title: t.screenshotTitle,
      subtitle: t.screenshotSubtitle,
      placeholder: 'Uploaded screenshot text or decoded QR link will appear here for review before scanning...',
    },
  }[mode];

  function handleLoadSample() {
    setError('');
    setOcrNotice('');
    setQrPayload(null);
    if (mode === 'whatsapp') {
      setSender(SAFE_SAMPLES.whatsapp.sender);
      setContent(SAFE_SAMPLES.whatsapp.message);
    } else if (mode === 'sms') {
      setSender(SAFE_SAMPLES.sms.sender);
      setContent(SAFE_SAMPLES.sms.message);
    } else if (mode === 'email') {
      setSender(SAFE_SAMPLES.email.sender);
      setSubject(SAFE_SAMPLES.email.subject);
      setContent(SAFE_SAMPLES.email.message);
    } else if (mode === 'call') {
      setSender(SAFE_SAMPLES.call.sender);
      setContent(SAFE_SAMPLES.call.message);
    } else if (mode === 'url') {
      setContent(SAFE_SAMPLES.url.url);
    } else {
      setContent(SAFE_SAMPLES.screenshot.text);
    }
  }

  function handleClear() {
    setContent('');
    setSender('');
    setSubject('');
    setQrPayload(null);
    setOcrNotice('');
    setError('');
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  }

  async function handlePasteClipboard() {
    setError('');
    try {
      const text = await navigator.clipboard.readText();
      if (text) setContent((prev) => (prev ? `${prev}\n${text}` : text));
    } catch {
      setError('Clipboard access is blocked by your browser. Please paste manually using Ctrl+V or Cmd+V.');
    }
  }

  function handleToggleVoiceInput() {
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
      setError('Voice dictation is not supported in this browser. Try Chrome or Edge, or type/paste text.');
      return;
    }
    setError('');
    const recognition = new SpeechRec();
    recognition.lang = language === 'te' ? 'te-IN' : 'en-IN';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript?.trim();
      if (transcript) {
        setContent((prev) => (prev ? `${prev} ${transcript}` : transcript));
      }
    };
    recognition.onerror = () => {
      setListening(false);
      setError('Could not capture voice input. Please check microphone permissions.');
    };
    recognition.onend = () => setListening(false);
    recognitionRef.current = recognition;
    setListening(true);
    recognition.start();
  }

  function handleDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0] ?? null;
    if (file) void handleFileSelect(file);
  }

  async function handleFileSelect(file: File | null) {
    if (!file) return;
    setError('');
    setOcrNotice('');
    setQrPayload(null);

    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setError('Please upload a PNG, JPEG, or WebP image.');
      return;
    }
    if (file.size > 6 * 1024 * 1024) {
      setError('Image size must be under 6 MB.');
      return;
    }

    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(URL.createObjectURL(file));
    setOcrLoading(true);

    try {
      const decodedQr = await decodeQrFromImageFile(file);
      if (decodedQr) setQrPayload(decodedQr);

      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('Could not read uploaded image.'));
        reader.readAsDataURL(file);
      });

      const ocrRes = await apiRequest<{
        text: string;
        urls: string[];
        geminiStatus: 'active' | 'unavailable' | 'error';
        notice?: string;
      }>('/api/ocr', {
        method: 'POST',
        body: JSON.stringify({ imageData: base64, mimeType: file.type }),
      });

      const combinedParts = [
        decodedQr ? `QR Code Payload (not visited): ${decodedQr}` : '',
        ocrRes.text || '',
      ].filter(Boolean);

      if (combinedParts.length > 0) setContent(combinedParts.join('\n\n'));
      if (ocrRes.notice) setOcrNotice(ocrRes.notice);
      else if (!decodedQr && !ocrRes.text) setOcrNotice('No readable text or QR code was detected in this screenshot.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to process screenshot.');
    } finally {
      setOcrLoading(false);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!content.trim()) {
      setError('Please enter or extract content to analyze.');
      return;
    }
    setError('');
    setScanning(true);
    try {
      const effectiveType: ScanInputType =
        mode === 'screenshot' && qrPayload && content.trim().startsWith('QR Code Payload') ? 'qr' : mode;
      const report = await apiRequest<ScanReport>('/api/scan', {
        method: 'POST',
        body: JSON.stringify({
          inputType: effectiveType,
          content: mode === 'screenshot' && qrPayload && !content.includes(qrPayload) ? `${qrPayload}\n${content}` : content,
          sender: mode === 'sms' || mode === 'whatsapp' || mode === 'email' || mode === 'call' ? sender.trim() : undefined,
          subject: mode === 'email' ? subject.trim() : undefined,
          language,
        }),
      });
      onScanComplete(report);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Security analysis could not be completed.');
    } finally {
      setScanning(false);
    }
  }

  return (
    <div className="max-w-4xl space-y-6">
      {/* Color-Coded Channel Switcher */}
      {onSwitchMode && (
        <div className="flex flex-wrap gap-2">
          {SWITCH_TABS.map((tab) => {
            const tabStyle = CHANNEL_STYLES[tab.id];
            const TabIcon = tabStyle.Icon;
            const active = mode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSwitchMode(tab.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? `${tabStyle.buttonBg} border-transparent text-white shadow-sm`
                    : `${tabStyle.cardBg} ${tabStyle.cardBorder} ${tabStyle.labelText}`
                }`}
              >
                <TabIcon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Channel Header Banner */}
      <div className={`rounded-2xl border ${style.cardBorder.split(' ')[0]} ${style.cardBg} p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4`}>
        <div className="flex items-start gap-3.5">
          <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${style.iconBoxBg}`}>
            <ChannelIcon className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F1F5F9]">{metaByMode.title}</h1>
            <p className="mt-1 text-sm text-[#CBD5E1] max-w-2xl">{metaByMode.subtitle}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => void handlePasteClipboard()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-teal-500/45 bg-[#112440] px-3 py-1.5 text-xs font-semibold text-teal-200 hover:bg-teal-950/50 transition-colors whitespace-nowrap"
          >
            <ClipboardPaste className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Paste</span>
          </button>
          {mode !== 'url' && (
            <button
              type="button"
              onClick={handleToggleVoiceInput}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                listening
                  ? 'border-rose-400 bg-rose-500/20 text-rose-200'
                  : 'border-amber-500/45 bg-[#112440] text-amber-200 hover:bg-amber-950/45'
              }`}
            >
              {listening ? <MicOff className="h-3.5 w-3.5" aria-hidden="true" /> : <Mic className="h-3.5 w-3.5" aria-hidden="true" />}
              <span>{listening ? 'Stop' : 'Speak'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleLoadSample}
            className="rounded-lg border border-purple-500/45 bg-[#112440] px-3 py-1.5 text-xs font-semibold text-purple-200 hover:bg-purple-950/50 transition-colors whitespace-nowrap"
          >
            {t.loadSample}
          </button>
          <button
            type="button"
            onClick={handleClear}
            className="rounded-lg border border-[#233F6B] bg-[#112440] px-3 py-1.5 text-xs font-medium text-[#94A3B8] hover:text-sky-200 hover:border-[#2D5086] transition-colors whitespace-nowrap"
          >
            {t.clearBtn}
          </button>
        </div>
      </div>

      {/* Main Scanner Form */}
      <form onSubmit={handleSubmit} className={`rounded-2xl border ${style.inputBorder} bg-[#112440] p-6 space-y-5 shadow-sm`}>
        {(mode === 'sms' || mode === 'whatsapp' || mode === 'call') && (
          <div>
            <label htmlFor="channel-sender" className={`block text-xs font-semibold ${style.labelText}`}>
              {mode === 'whatsapp'
                ? 'WhatsApp Number or Group Name'
                : mode === 'call'
                ? 'Caller Number or UPI ID'
                : 'Sender ID or Phone Number'}{' '}
              <span className="text-[#7D93B2] font-normal">(optional)</span>
            </label>
            <input
              id="channel-sender"
              type="text"
              value={sender}
              onChange={(e) => setSender(e.target.value)}
              placeholder={
                mode === 'whatsapp'
                  ? 'e.g., +6281234567890 or VIP Trading Group'
                  : mode === 'call'
                  ? 'e.g., +91-99000-00000 or refund@ybl'
                  : 'e.g., AX-BANKMSG or +919800000000'
              }
              className={`mt-1.5 w-full rounded-lg border ${style.inputBorder} ${style.softTint} px-3.5 py-2.5 text-sm text-[#F1F5F9] placeholder:text-[#647D9E] ${style.focusBorder} focus:outline-none`}
            />
          </div>
        )}

        {mode === 'email' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="email-sender" className={`block text-xs font-semibold ${style.labelText}`}>
                Sender Name &amp; Address
              </label>
              <input
                id="email-sender"
                type="text"
                value={sender}
                onChange={(e) => setSender(e.target.value)}
                placeholder="Support Team <alerts@example.com>"
                className={`mt-1.5 w-full rounded-lg border ${style.inputBorder} ${style.softTint} px-3.5 py-2.5 text-sm text-[#F1F5F9] placeholder:text-[#647D9E] ${style.focusBorder} focus:outline-none`}
              />
            </div>
            <div>
              <label htmlFor="email-subject" className={`block text-xs font-semibold ${style.labelText}`}>
                Email Subject
              </label>
              <input
                id="email-subject"
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Urgent: Action required on your account"
                className={`mt-1.5 w-full rounded-lg border ${style.inputBorder} ${style.softTint} px-3.5 py-2.5 text-sm text-[#F1F5F9] placeholder:text-[#647D9E] ${style.focusBorder} focus:outline-none`}
              />
            </div>
          </div>
        )}

        {mode === 'screenshot' && (
          <div className="space-y-4">
            <div
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              className={`cursor-pointer rounded-xl border border-dashed p-8 text-center transition-colors ${
                isDragging ? 'border-amber-500 bg-amber-500/20' : 'border-amber-500/45 bg-amber-950/40 hover:border-amber-500 hover:bg-amber-950/45'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={(e) => handleFileSelect(e.target.files?.[0] ?? null)}
                className="hidden"
              />
              {ocrLoading ? (
                <div className="flex flex-col items-center gap-2 text-amber-300">
                  <Loader2 className="h-7 w-7 animate-spin" aria-hidden="true" />
                  <span className="text-sm font-medium">Extracting text and checking for QR codes locally...</span>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-2">
                  <ImageUp className="h-7 w-7 text-amber-600" aria-hidden="true" />
                  <span className="text-sm font-semibold text-[#F1F5F9]">Drag &amp; drop or click to upload a screenshot or QR code</span>
                  <span className="text-xs text-[#94A3B8]">PNG, JPEG, or WebP · Max 6 MB · QR payloads are never visited</span>
                </div>
              )}
            </div>

            {previewUrl && (
              <div className="flex flex-col sm:flex-row gap-4 items-start rounded-lg border border-amber-500/35 bg-amber-950/40 p-3">
                <img
                  src={previewUrl}
                  alt="Uploaded screenshot preview"
                  className="max-h-36 rounded object-contain border border-amber-500/35"
                />
                <div className="space-y-1.5 text-xs text-[#CBD5E1]">
                  <div className="inline-flex items-center gap-1.5 text-emerald-300 font-semibold">
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Image loaded for inspection</span>
                  </div>
                  {qrPayload && (
                    <div className="flex items-start gap-2 pt-1 text-teal-200">
                      <QrCode className="h-4 w-4 shrink-0 mt-0.5 text-teal-600" aria-hidden="true" />
                      <div className="break-all">
                        <span className="font-semibold">QR decoded locally (not opened): </span>
                        <span className="font-mono text-[#F1F5F9]">{qrPayload}</span>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {ocrNotice && (
              <div className="rounded-lg border border-amber-500/45 bg-amber-950/45 px-3.5 py-2.5 text-xs text-amber-200">
                {ocrNotice}
              </div>
            )}
          </div>
        )}

        <div>
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="scan-content" className={`block text-xs font-semibold ${style.labelText}`}>
              {mode === 'url'
                ? 'Suspicious Link (URL)'
                : mode === 'screenshot'
                ? 'Extracted Text & Links (editable before scan)'
                : mode === 'call'
                ? 'Call Summary or UPI Message'
                : mode === 'whatsapp'
                ? 'WhatsApp Message / Forward'
                : 'Message Content'}
            </label>
            <span className="font-mono text-[11px] text-[#7D93B2] tabular-nums">{content.length} chars</span>
          </div>
          {mode === 'url' ? (
            <input
              id="scan-content"
              type="text"
              required
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder={metaByMode.placeholder}
              className={`mt-1.5 w-full rounded-lg border ${style.inputBorder} ${style.softTint} px-3.5 py-3 font-mono text-sm text-[#F1F5F9] placeholder:text-[#647D9E] ${style.focusBorder} focus:outline-none`}
            />
          ) : (
            <textarea
              id="scan-content"
              required
              rows={7}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder={metaByMode.placeholder}
              className={`mt-1.5 w-full rounded-lg border ${style.inputBorder} ${style.softTint} px-3.5 py-3 text-sm leading-relaxed text-[#F1F5F9] placeholder:text-[#647D9E] ${style.focusBorder} focus:outline-none resize-y`}
            />
          )}
        </div>

        {/* Quick Channel Safety Tips */}
        <div className={`rounded-xl border ${style.inputBorder} ${style.softTint} p-4 space-y-1.5`}>
          <div className={`text-xs font-semibold ${style.labelText}`}>{style.label} — Quick Check Tips</div>
          <ul className="space-y-1 text-xs text-[#CBD5E1]">
            {CHANNEL_TIPS[mode].map((tip) => (
              <li key={tip} className="flex items-start gap-2">
                <CheckCircle2 className={`h-3.5 w-3.5 shrink-0 mt-0.5 ${style.iconColor}`} aria-hidden="true" />
                <span>{tip}</span>
              </li>
            ))}
          </ul>
        </div>

        {error && (
          <div role="alert" className="flex items-start gap-2 rounded-lg border border-rose-500/45 bg-rose-950/50 px-3.5 py-2.5 text-xs text-rose-200">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-3 border-t border-[#1C3254]">
          <div className="flex items-start gap-2 text-xs text-[#94A3B8] max-w-lg">
            <ShieldCheck className="h-4 w-4 shrink-0 text-teal-600 mt-0.5" aria-hidden="true" />
            <span>{t.safetyNote}</span>
          </div>

          <button
            type="submit"
            disabled={scanning || ocrLoading}
            className={`inline-flex items-center justify-center gap-2 rounded-lg px-6 py-2.5 text-sm font-semibold text-white transition-colors disabled:opacity-60 whitespace-nowrap shrink-0 ${style.buttonBg}`}
          >
            {scanning && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            <span>{scanning ? t.analyzing : t.analyzeBtn}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
