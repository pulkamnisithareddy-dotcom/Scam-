import { useState } from 'react';
import { CheckCircle2, ExternalLink, LifeBuoy, ShieldCheck, XCircle } from 'lucide-react';
import type { Language } from '../types';

interface QuizQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

const QUIZ_DATA: Record<Language, QuizQuestion[]> = {
  en: [
    {
      question: 'A stranger sends a UPI QR code saying “Scan this and enter your PIN to receive Rs. 5,000 refund.” What should you do?',
      options: [
        'Scan and enter the PIN quickly before it expires',
        'Refuse — UPI PIN is only ever required to send money, never to receive it',
        'Forward the QR code to a friend to test first',
      ],
      correctIndex: 1,
      explanation: 'You never need to enter a UPI PIN or scan a collect QR code to receive money into your account.',
    },
    {
      question: 'You receive an email from "Bank Security <alerts.verify@gmail.com>" claiming your account will be blocked in 2 hours. What is the biggest red flag?',
      options: [
        'It uses a polite greeting',
        'The sender uses a free webmail address and urgent threat pressure',
        'The email mentions your bank name',
      ],
      correctIndex: 1,
      explanation: 'Official banks do not send urgent account-suspension notices from free personal webmail domains like gmail.com.',
    },
    {
      question: 'A URL reads "https://sbi-kyc-update.example.xyz/login". What does the domain structure indicate?',
      options: [
        'It is definitely verified because it starts with https://',
        'The base domain does not match official sbi.co.in and looks like a lookalike pattern',
        'It is safe as long as there is a padlock icon',
      ],
      correctIndex: 1,
      explanation: 'HTTPS only encrypts the connection to whoever owns the server — phishing sites routinely use HTTPS on lookalike domains.',
    },
    {
      question: 'An automated scan returns a Low Risk score (10/100), but external URL reputation was unavailable. How should you treat the link?',
      options: [
        'Completely guaranteed safe to enter passwords',
        'Still verify the sender independently because automated checks never guarantee safety',
        'Disable browser protections before opening',
      ],
      correctIndex: 1,
      explanation: 'Missing reputation data is never proof of safety, and even Low scores are advisory rather than guarantees.',
    },
  ],
  te: [
    {
      question: 'ఒక వ్యక్తి QR కోడ్ పంపి "రూ. 5,000 రీఫండ్ రావడానికి స్కాన్ చేసి మీ UPI PIN నమోదు చేయండి" అంటే ఏమి చేయాలి?',
      options: [
        'వెంటనే స్కాన్ చేసి PIN నమోదు చేయాలి',
        'తిరస్కరించాలి — డబ్బు పొందడానికి UPI PIN ఎప్పుడూ అవసరం లేదు',
        'పరీక్ష కోసం స్నేహితుడికి ఫార్వర్డ్ చేయాలి',
      ],
      correctIndex: 1,
      explanation: 'డబ్బు పంపడానికి మాత్రమే UPI PIN అవసరం అవుతుంది; డబ్బు పొందడానికి ఎప్పుడూ అవసరం లేదు.',
    },
    {
      question: 'HTTPS మరియు ప్యాడ్‌లాక్ ఐకాన్ ఉన్న ప్రతి వెబ్‌సైట్ నిజమైనదేనా?',
      options: [
        'అవును, 100% సురక్షితం',
        'కాదు — ఫిషింగ్ సైట్లు కూడా నకిలీ డొమైన్‌లపై HTTPS ఉపయోగిస్తాయి',
        'ప్రభుత్వ వెబ్‌సైట్లకు మాత్రమే HTTPS ఉంటుంది',
      ],
      correctIndex: 1,
      explanation: 'HTTPS కేవలం కనెక్షన్‌ను ఎన్‌క్రిప్ట్ చేస్తుంది మాత్రమే; డొమైన్ నిజమైనదో కాదో తప్పక తనిఖీ చేయాలి.',
    },
  ],
};

const EMERGENCY_STEPS = [
  'Turn off mobile data or Wi-Fi briefly if you accidentally installed an unknown APK or remote-access app (like AnyDesk or TeamViewer).',
  'Call your bank using the official number printed on the back of your card to block debit/credit cards, UPI, or net banking immediately.',
  'If money was debited, dial the national cyber fraud helpline 1930 right away to help freeze suspicious transfers.',
  'Change passwords for your email, banking, and social accounts from a different trusted device, and enable 2-step verification.',
  'Take screenshots of messages, sender numbers, transaction IDs, and links, then file a complaint at cybercrime.gov.in.',
];

interface AwarenessHubProps {
  language: Language;
}

export function AwarenessHub({ language }: AwarenessHubProps) {
  const questions = QUIZ_DATA[language];
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [checkedSteps, setCheckedSteps] = useState<Record<number, boolean>>({});

  const answeredCount = Object.keys(answers).length;
  const correctCount = questions.reduce((acc, q, i) => acc + (answers[i] === q.correctIndex ? 1 : 0), 0);
  const completedSteps = EMERGENCY_STEPS.filter((_, idx) => checkedSteps[idx]).length;

  const tips = [
    {
      title: 'Zero OTP Sharing',
      body: 'Banks, police, couriers, and government portals never request OTPs, CVVs, ATM PINs, or net-banking passwords over SMS or calls.',
      style: 'bg-rose-950/50 border-rose-500/35',
      icon: 'text-rose-600',
    },
    {
      title: 'Inspect the Base Domain',
      body: 'In "sbi-alert.example.xyz", the true owner is "example.xyz" — not SBI. Ignore deceptive subdomains before the base domain.',
      style: 'bg-teal-950/50 border-teal-500/35',
      icon: 'text-teal-600',
    },
    {
      title: 'Pause on Urgency',
      body: '“Account blocked in 2 hours” or “digital arrest” threats are designed to stop you from calling the official helpline to double-check.',
      style: 'bg-amber-950/45 border-amber-500/35',
      icon: 'text-amber-600',
    },
    {
      title: 'Reject Remote Access Apps',
      body: 'Never install AnyDesk, TeamViewer, or QuickSupport at the request of an unsolicited caller claiming to fix KYC or refunds.',
      style: 'bg-purple-950/50 border-purple-500/35',
      icon: 'text-purple-600',
    },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F1F5F9]">
          {language === 'te' ? 'సైబర్ భద్రతా అవగాహన & క్విజ్' : 'Cybersecurity Awareness & Quiz'}
        </h1>
        <p className="mt-1.5 text-sm text-[#94A3B8]">
          {language === 'te'
            ? 'సాధారణ మోసాలను గుర్తించే విధానం, అధికారిక ఫిర్యాదు ఛానెళ్లు మరియు ప్రాక్టీస్ క్విజ్.'
            : 'Practical defense habits, emergency recovery checklist, verified reporting channels, and a quick quiz.'}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-5 overflow-hidden rounded-2xl border border-[#233F6B] bg-[#112440]">
          <img
            src="/src/assets/images/awareness_lens_banner_1798440839571.jpg"
            alt="Inspection lens examining digital smartphone and envelope"
            referrerPolicy="no-referrer"
            className="h-full min-h-[220px] w-full object-cover"
          />
        </div>

        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
          {tips.map((tip) => (
            <div key={tip.title} className={`rounded-xl border ${tip.style} p-5`}>
              <div className="inline-flex items-center gap-2">
                <ShieldCheck className={`h-4 w-4 ${tip.icon}`} aria-hidden="true" />
                <span className="font-display text-sm font-semibold text-[#F1F5F9]">{tip.title}</span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-[#CBD5E1]">{tip.body}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Emergency Recovery Checklist */}
      <div className="rounded-2xl border border-rose-500/35 bg-rose-950/40 p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <LifeBuoy className="h-5 w-5 text-rose-600" aria-hidden="true" />
            <div>
              <h2 className="font-display text-lg font-semibold text-[#F1F5F9]">Already Clicked, Shared Info, or Paid?</h2>
              <p className="text-xs text-[#CBD5E1]">Follow these calm, step-by-step actions immediately to limit damage.</p>
            </div>
          </div>
          <span className="font-mono text-xs font-semibold text-rose-300 tabular-nums">
            {completedSteps} / {EMERGENCY_STEPS.length} done
          </span>
        </div>

        <div className="space-y-2.5">
          {EMERGENCY_STEPS.map((step, idx) => {
            const done = Boolean(checkedSteps[idx]);
            return (
              <label
                key={step}
                className={`flex items-start gap-3 rounded-xl border p-3.5 cursor-pointer transition-colors ${
                  done ? 'border-emerald-500/45 bg-emerald-950/50' : 'border-rose-500/35 bg-[#0E1E38] hover:bg-rose-950/40'
                }`}
              >
                <input
                  type="checkbox"
                  checked={done}
                  onChange={() => setCheckedSteps((prev) => ({ ...prev, [idx]: !prev[idx] }))}
                  className="mt-0.5 h-4 w-4 rounded accent-sky-400 shrink-0"
                />
                <span className={`text-sm leading-relaxed ${done ? 'line-through text-[#94A3B8]' : 'text-[#F1F5F9]'}`}>
                  <span className="font-semibold mr-1.5">{idx + 1}.</span>
                  {step}
                </span>
              </label>
            );
          })}
        </div>
      </div>

      {/* Quiz */}
      <div className="rounded-2xl border border-[#233F6B] bg-[#112440] p-6 space-y-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#1C3254] pb-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#F1F5F9]">Security Awareness Quiz</h2>
            <p className="text-xs text-[#94A3B8] mt-0.5">Test how quickly you spot real-world social engineering traps.</p>
          </div>
          <div className="font-mono text-xs font-semibold text-sky-300 tabular-nums">
            Score: {correctCount} / {questions.length}
            {answeredCount === questions.length ? ' · Completed' : ''}
          </div>
        </div>

        <div className="space-y-6">
          {questions.map((q, qIdx) => {
            const picked = answers[qIdx];
            const hasAnswered = typeof picked === 'number';
            return (
              <div key={q.question} className="space-y-3">
                <div className="text-sm font-semibold text-[#F1F5F9]">
                  {qIdx + 1}. {q.question}
                </div>
                <div className="grid grid-cols-1 gap-2">
                  {q.options.map((opt, optIdx) => {
                    const isPicked = picked === optIdx;
                    const isCorrect = optIdx === q.correctIndex;
                    let cls = 'border-[#233F6B] bg-[#0B1930] text-[#CBD5E1] hover:border-sky-400 hover:bg-[#163055]';
                    if (hasAnswered) {
                      if (isCorrect) cls = 'border-emerald-400 bg-emerald-950/50 text-emerald-200 font-medium';
                      else if (isPicked && !isCorrect) cls = 'border-rose-400 bg-rose-950/50 text-rose-200';
                      else cls = 'border-[#1C3254] bg-[#112440] text-[#7D93B2]';
                    }
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setAnswers((prev) => ({ ...prev, [qIdx]: optIdx }))}
                        className={`text-left rounded-lg border px-4 py-2.5 text-xs transition-colors flex items-center justify-between gap-3 ${cls}`}
                      >
                        <span>{opt}</span>
                        {hasAnswered && isCorrect && <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" aria-hidden="true" />}
                        {hasAnswered && isPicked && !isCorrect && <XCircle className="h-4 w-4 text-rose-600 shrink-0" aria-hidden="true" />}
                      </button>
                    );
                  })}
                </div>
                {hasAnswered && <p className="text-xs leading-relaxed text-[#CBD5E1]">{q.explanation}</p>}
              </div>
            );
          })}
        </div>

        {answeredCount > 0 && (
          <button
            onClick={() => setAnswers({})}
            className="rounded-lg border border-[#2D5086] bg-[#112440] px-4 py-2 text-xs font-semibold text-sky-200 hover:bg-[#163055] transition-colors"
          >
            Reset Quiz
          </button>
        )}
      </div>

      {/* Reporting */}
      <div className="rounded-xl border border-[#233F6B] bg-[#112440] p-6">
        <h2 className="font-display text-base font-semibold text-[#F1F5F9]">Official Reporting Channels</h2>
        <div className="mt-4 divide-y divide-[#1C3254]">
          {[
            { name: 'National Cyber Crime Reporting Portal', helpline: '1930', url: 'https://cybercrime.gov.in', note: 'Report financial fraud, phishing, and identity theft in India.' },
            { name: 'Sanchar Saathi — Chakshu', helpline: '1930', url: 'https://sancharsaathi.gov.in', note: 'Report suspected fraud SMS, calls, and WhatsApp numbers.' },
            { name: 'CERT-In', helpline: '1800-11-4949', url: 'https://www.cert-in.org.in', note: 'Report active cybersecurity incidents and phishing domains.' },
          ].map((ch) => (
            <div key={ch.name} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <div className="text-sm font-semibold text-[#F1F5F9]">{ch.name}</div>
                <div className="text-xs text-[#94A3B8]">{ch.note}</div>
              </div>
              <div className="flex items-center gap-4 text-xs shrink-0">
                <span className="font-mono font-semibold text-sky-300 tabular-nums">{ch.helpline}</span>
                <a
                  href={ch.url}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="inline-flex items-center gap-1 font-semibold text-teal-300 hover:text-teal-200"
                >
                  <span>Visit</span>
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
