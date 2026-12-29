import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Check, Copy, Loader2, Mic, MicOff, Send, Shield, Wrench } from 'lucide-react';
import type { Language } from '../types';
import { apiRequest } from '../utils/api';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  toolsUsed?: string[];
  geminiStatus?: string;
}

interface AssistantChatProps {
  language: Language;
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

const STARTER_PROMPTS = {
  en: [
    'How do I spot a fake bank KYC SMS?',
    'Check this text: Urgent! Your account will be blocked in 1 hour, share OTP now.',
    'What should I do immediately after clicking a suspicious link?',
    'Is it safe to scan a QR code to receive money on UPI?',
  ],
  te: [
    'నకిలీ బ్యాంక్ KYC SMS ని ఎలా గుర్తించాలి?',
    'UPI ద్వారా డబ్బు పొందడానికి QR కోడ్ స్కాన్ చేయడం సురక్షితమేనా?',
    'అనుమానాస్పద లింక్ క్లిక్ చేసిన వెంటనే ఏమి చేయాలి?',
  ],
};

export function AssistantChat({ language }: AssistantChatProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text:
        language === 'te'
          ? 'నమస్కారం! నేను సురక్షానేత్ర భద్రతా సహాయకుడిని. సందేహాస్పద SMS, ఇమెయిల్, లింక్ లేదా సైబర్ మోసాల గురించి నన్ను అడగవచ్చు. దయచేసి ఎప్పుడూ మీ అసలు OTP లేదా పాస్‌వర్డ్ ఇక్కడ పంచుకోవద్దు.'
          : 'Hello! I am SurakshaNetra, your defensive cybersecurity assistant. You can ask how to spot scams, report fraud, or paste a suspicious message for quick MCP-assisted guidance. Never share your real OTPs, passwords, or banking credentials.',
    },
  ]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [listening, setListening] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [voiceError, setVoiceError] = useState('');
  const bottomRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  async function sendMessage(text: string) {
    const trimmed = text.trim();
    if (!trimmed || sending) return;

    const userMsg: ChatMessage = { id: `u_${Date.now()}`, role: 'user', text: trimmed };
    const nextHistory = [...messages, userMsg].slice(-10).map((m) => ({ role: m.role, text: m.text }));
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setVoiceError('');
    setSending(true);

    try {
      const res = await apiRequest<{ reply: string; geminiStatus: string; toolsUsed: string[] }>('/api/chat', {
        method: 'POST',
        body: JSON.stringify({
          message: trimmed,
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
      setVoiceError('Voice input is not supported in this browser.');
      return;
    }
    setVoiceError('');
    const rec = new SpeechRec();
    rec.lang = language === 'te' ? 'te-IN' : 'en-IN';
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript?.trim();
      if (transcript) setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
    };
    rec.onerror = () => {
      setListening(false);
      setVoiceError('Microphone access was denied or unavailable.');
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

  return (
    <div className="max-w-4xl flex flex-col h-[calc(100vh-11rem)] min-h-[520px]">
      <div className="mb-4">
        <h1 className="font-display text-2xl font-bold text-[#2D1628]">AI Security Assistant</h1>
        <p className="mt-1 text-sm text-[#6B4A62]">
          Powered by Gemini with live MCP tool access. Treats pasted messages as untrusted evidence.
        </p>
      </div>

      <div className="flex-1 overflow-y-auto rounded-t-2xl border border-pink-200 bg-white p-5 space-y-5">
        {messages.map((msg) => (
          <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div
              className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                msg.role === 'user'
                  ? 'bg-pink-600 text-white'
                  : 'bg-purple-50 border border-purple-200 text-[#2D1628]'
              }`}
            >
              {msg.role === 'assistant' && (
                <div className="mb-1.5 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-purple-700">
                    <Shield className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>SurakshaNetra</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleCopyReply(msg.id, msg.text)}
                    aria-label="Copy reply"
                    className="inline-flex items-center gap-1 text-[11px] text-purple-700 hover:text-purple-900"
                  >
                    {copiedId === msg.id ? <Check className="h-3 w-3" aria-hidden="true" /> : <Copy className="h-3 w-3" aria-hidden="true" />}
                    <span>{copiedId === msg.id ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
              )}
              <div className="whitespace-pre-wrap">{msg.text}</div>
              {msg.toolsUsed && msg.toolsUsed.length > 0 && (
                <div className="mt-2.5 pt-2 border-t border-purple-200 flex items-center gap-1.5 text-xs text-purple-800 font-mono">
                  <Wrench className="h-3 w-3 text-purple-600 shrink-0" aria-hidden="true" />
                  <span>MCP tools used: {Array.from(new Set(msg.toolsUsed)).join(', ')}</span>
                </div>
              )}
            </div>
          </div>
        ))}

        {sending && (
          <div className="flex justify-start">
            <div className="inline-flex items-center gap-2 rounded-xl border border-pink-200 bg-pink-50 px-4 py-3 text-xs text-pink-900">
              <Loader2 className="h-4 w-4 animate-spin text-pink-600" aria-hidden="true" />
              <span>Analyzing request and checking MCP tools...</span>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <div className="border-x border-pink-200 bg-[#FFF5FA] px-4 py-2.5 flex gap-2 overflow-x-auto">
        {STARTER_PROMPTS[language].map((prompt) => (
          <button
            key={prompt}
            type="button"
            disabled={sending}
            onClick={() => void sendMessage(prompt)}
            className="text-xs font-medium text-pink-900 hover:text-white hover:bg-pink-600 border border-pink-200 bg-white rounded-lg px-3 py-1.5 whitespace-nowrap shrink-0 transition-colors"
          >
            {prompt}
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="rounded-b-2xl border border-pink-200 bg-white p-3 space-y-2">
        {voiceError && <div className="text-xs text-rose-700 px-1">{voiceError}</div>}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleToggleMic}
            aria-label={listening ? 'Stop voice input' : 'Speak message'}
            className={`rounded-lg border p-2.5 transition-colors shrink-0 ${
              listening
                ? 'border-rose-400 bg-rose-100 text-rose-800'
                : 'border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100'
            }`}
          >
            {listening ? <MicOff className="h-4 w-4" aria-hidden="true" /> : <Mic className="h-4 w-4" aria-hidden="true" />}
          </button>
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={
              language === 'te'
                ? 'సైబర్ భద్రత ప్రశ్న లేదా అనుమానాస్పద సందేశాన్ని నమోదు చేయండి...'
                : 'Ask a cybersecurity question or paste a suspicious message...'
            }
            className="flex-1 rounded-lg border border-pink-200 bg-[#FFF8FB] px-3.5 py-2.5 text-sm text-[#2D1628] placeholder:text-[#9D7893] focus:border-pink-500 focus:outline-none"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-pink-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-pink-700 disabled:opacity-50 transition-colors shrink-0"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Send</span>
          </button>
        </div>
      </form>
    </div>
  );
}
