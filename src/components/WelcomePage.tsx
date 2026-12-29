import {
  ArrowRight,
  CheckCircle2,
  Link2,
  Lock,
  Mail,
  MessageCircle,
  MessageSquareText,
  PhoneCall,
  ScanLine,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import type { AppView, Language, UserProfile } from '../types';

interface WelcomePageProps {
  user: UserProfile;
  language: Language;
  onNavigate: (view: AppView) => void;
}

export function WelcomePage({ user, language, onNavigate }: WelcomePageProps) {
  const isTe = language === 'te';

  const shields: Array<{
    view: AppView;
    title: string;
    desc: string;
    Icon: typeof MessageCircle;
    bg: string;
    border: string;
    iconBox: string;
    labelColor: string;
  }> = [
    {
      view: 'whatsapp',
      title: isTe ? 'WhatsApp రక్షణ' : 'WhatsApp Shield',
      desc: isTe
        ? 'నకిలీ .apk ఫైళ్లు, 6-అంకెల కోడ్ మోసాలు & జాబ్ గ్రూప్‌లను గుర్తించండి.'
        : 'Spot fake .apk invites, 6-digit hijack codes & task-job groups.',
      Icon: MessageCircle,
      bg: 'bg-emerald-950/50',
      border: 'border-emerald-500/45 hover:border-emerald-500',
      iconBox: 'bg-emerald-500/20 border-emerald-500/45 text-emerald-300',
      labelColor: 'text-emerald-200',
    },
    {
      view: 'sms',
      title: isTe ? 'SMS & టెక్స్ట్' : 'SMS & Text Shield',
      desc: isTe
        ? 'అనుమానాస్పద OTP, KYC & FASTag బెదిరింపు సందేశాలను తనిఖీ చేయండి.'
        : 'Check urgent OTP requests, KYC & FASTag suspension texts.',
      Icon: MessageSquareText,
      bg: 'bg-rose-950/50',
      border: 'border-rose-500/45 hover:border-rose-500',
      iconBox: 'bg-rose-500/20 border-rose-500/45 text-rose-300',
      labelColor: 'text-rose-200',
    },
    {
      view: 'email',
      title: isTe ? 'ఇమెయిల్ రక్షణ' : 'Email Shield',
      desc: isTe
        ? 'Reply-To తేడాలు, నకిలీ ఇన్వాయిస్‌లు & ప్రమాదకర అటాచ్‌మెంట్‌లను గుర్తించండి.'
        : 'Detect Reply-To spoofing, fake invoices & risky attachments.',
      Icon: Mail,
      bg: 'bg-violet-950/50',
      border: 'border-violet-500/45 hover:border-violet-500',
      iconBox: 'bg-violet-500/20 border-violet-500/45 text-violet-300',
      labelColor: 'text-violet-200',
    },
    {
      view: 'call',
      title: isTe ? 'కాల్ & UPI రక్షణ' : 'Call & UPI Shield',
      desc: isTe
        ? 'డిజిటల్ అరెస్ట్ బెదిరింపులు & UPI పిన్ ట్రాప్‌లను తనిఖీ చేయండి.'
        : 'Catch digital arrest scares, courier scams & PIN-to-receive traps.',
      Icon: PhoneCall,
      bg: 'bg-sky-950/50',
      border: 'border-sky-500/45 hover:border-sky-500',
      iconBox: 'bg-sky-500/20 border-sky-500/45 text-sky-300',
      labelColor: 'text-sky-200',
    },
    {
      view: 'url',
      title: isTe ? 'URL / లింక్ తనిఖీ' : 'URL & Link Check',
      desc: isTe
        ? 'లింక్ తెరవకుండానే నకిలీ బ్యాంక్ డొమైన్లను తనిఖీ చేయండి.'
        : 'Inspect suspicious links offline without ever opening them.',
      Icon: Link2,
      bg: 'bg-teal-950/50',
      border: 'border-teal-500/45 hover:border-teal-500',
      iconBox: 'bg-teal-500/20 border-teal-500/45 text-teal-300',
      labelColor: 'text-teal-200',
    },
    {
      view: 'screenshot',
      title: isTe ? 'స్క్రీన్‌షాట్ & QR' : 'Screenshot & QR',
      desc: isTe
        ? 'స్క్రీన్‌షాట్ టెక్స్ట్ OCR మరియు సురక్షిత QR స్కానింగ్.'
        : 'Extract text via OCR and decode QR codes safely in your browser.',
      Icon: ScanLine,
      bg: 'bg-amber-950/45',
      border: 'border-amber-500/45 hover:border-amber-500',
      iconBox: 'bg-amber-500/20 border-amber-500/45 text-amber-300',
      labelColor: 'text-amber-200',
    },
  ];

  const firstName = user.name.trim().split(' ')[0] || user.name;

  return (
    <div className="space-y-8">
      {/* Sleek Dark-Blue Welcome Hero */}
      <section className="rounded-3xl border border-sky-400/25 bg-[#0F2240]/90 overflow-hidden shadow-[0_16px_50px_rgba(2,10,28,0.55)] backdrop-blur-sm">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-7 p-7 sm:p-10 flex flex-col justify-center">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-cyan-300">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              <span>{isTe ? 'సురక్షానేత్ర AI ఏజెంట్' : 'SurakshaNetra AI Agent'}</span>
              <span className="text-[#476B9E]" aria-hidden="true">·</span>
              <span className="text-sky-200">Team Nova</span>
            </div>

            <h1 className="mt-3 font-display text-3xl sm:text-4xl lg:text-5xl font-bold leading-tight bg-gradient-to-r from-white via-sky-100 to-cyan-300 bg-clip-text text-transparent">
              {isTe ? `స్వాగతం, ${firstName}!` : `Welcome, ${firstName}!`}
            </h1>
            <p className="mt-3 text-sm sm:text-base leading-relaxed text-[#CBD5E1] max-w-xl">
              {isTe
                ? 'ఏదైనా అనుమానాస్పద WhatsApp సందేశం, SMS, ఇమెయిల్, కాల్, లింక్ లేదా QR కోడ్‌ను క్లిక్ చేసే ముందు ఇక్కడ సురక్షితంగా తనిఖీ చేయండి.'
                : 'Check suspicious WhatsApp forwards, SMS texts, emails, calls, links, or QR codes before you click, reply, or pay.'}
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <button
                onClick={() => onNavigate('dashboard')}
                className="inline-flex items-center gap-2 rounded-xl bg-sky-500 px-5 py-3 text-sm font-semibold text-white hover:bg-sky-400 transition-colors whitespace-nowrap"
              >
                <span>{isTe ? 'డ్యాష్‌బోర్డ్ తెరవండి' : 'Go to Dashboard'}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                onClick={() => onNavigate('assistant')}
                className="inline-flex items-center gap-2 rounded-xl border border-cyan-400/45 bg-cyan-950/50 px-5 py-3 text-sm font-semibold text-cyan-200 hover:bg-cyan-500/20 transition-colors whitespace-nowrap"
              >
                <Sparkles className="h-4 w-4 text-cyan-300" aria-hidden="true" />
                <span>{isTe ? 'ఫిషింగ్ సహాయకుడు' : 'Phishing Assistant'}</span>
              </button>
              <button
                onClick={() => onNavigate('guard')}
                className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/45 bg-emerald-950/50 px-5 py-3 text-sm font-semibold text-emerald-200 hover:bg-emerald-500/20 transition-colors whitespace-nowrap"
              >
                <ShieldCheck className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                <span>{isTe ? 'సెక్యూరిటీ గార్డ్' : 'Open Security Guard'}</span>
              </button>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#94A3B8]">
              <span className="inline-flex items-center gap-1.5">
                <Lock className="h-3.5 w-3.5 text-teal-600" aria-hidden="true" />
                <span>{isTe ? 'వ్యక్తిగత డేటా మాస్క్ చేయబడుతుంది' : 'Personal data masked before saving'}</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                <span>{isTe ? 'అనుమానాస్పద లింక్‌లు తెరవబడవు' : 'Suspicious links are never opened'}</span>
              </span>
            </div>
          </div>

          <div className="lg:col-span-5 relative min-h-[240px] lg:min-h-[320px]">
            <img
              src="/src/assets/images/hero_suraksha_shield_1798440840707.jpg"
              alt="SurakshaNetra protective shield illustration"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#060E1B]/70 via-transparent to-transparent" />
            <div className="absolute bottom-4 left-5 right-5 text-xs font-medium text-slate-100 flex items-center justify-between gap-2">
              <span>{isTe ? 'మీ వ్యక్తిగత సైబర్ రక్షణ సహాయకుడు' : 'Your personal scam protection guide'}</span>
            </div>
          </div>
        </div>
      </section>

      {/* Choose Your Protection Shield */}
      <section className="space-y-4">
        <div>
          <h2 className="font-display text-lg sm:text-xl font-bold text-[#F1F5F9]">
            {isTe ? 'మీరు దేనిని తనిఖీ చేయాలనుకుంటున్నారు?' : 'Choose what you want to protect or scan'}
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-[#94A3B8]">
            {isTe
              ? 'ప్రతి ఛానల్‌కు సులభంగా గుర్తించే రంగు మరియు ప్రత్యేక భద్రతా తనిఖీ ఉంటుంది.'
              : 'Each channel is color-coded so you can jump straight to the right scam detector.'}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {shields.map((item) => (
            <button
              key={item.view}
              onClick={() => onNavigate(item.view)}
              className={`group text-left rounded-2xl border ${item.border} ${item.bg} p-5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_10px_28px_rgba(14,165,233,0.16)]`}
            >
              <div className="flex items-center justify-between">
                <span className={`inline-flex h-10 w-10 items-center justify-center rounded-xl border ${item.iconBox}`}>
                  <item.Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <ArrowRight className="h-4 w-4 text-[#7D93B2] transition-transform group-hover:translate-x-0.5 group-hover:text-sky-300" aria-hidden="true" />
              </div>
              <div className={`mt-4 font-display text-base font-bold ${item.labelColor}`}>{item.title}</div>
              <p className="mt-1 text-xs leading-relaxed text-[#CBD5E1]">{item.desc}</p>
            </button>
          ))}
        </div>
      </section>

      {/* Simple 3-Step Guide */}
      <section className="rounded-2xl border border-[#233F6B] bg-[#112440] p-6 sm:p-8">
        <h2 className="font-display text-lg font-bold text-[#F1F5F9]">
          {isTe ? 'కేవలం 3 సులభ దశల్లో సురక్షితంగా ఉండండి' : 'Stay safe in 3 simple steps'}
        </h2>
        <div className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            {
              step: '01',
              title: isTe ? 'పేస్ట్ చేయండి లేదా అప్‌లోడ్ చేయండి' : 'Paste or upload',
              desc: isTe
                ? 'ఏదైనా WhatsApp, SMS, ఇమెయిల్, లింక్ లేదా స్క్రీన్‌షాట్‌ను ఇక్కడ ఇవ్వండి.'
                : 'Drop in any suspicious text, email, call summary, URL, or screenshot.',
              bg: 'bg-[#132948] border-[#233F6B]',
              numColor: 'text-sky-300',
            },
            {
              step: '02',
              title: isTe ? 'తక్షణ ప్రమాద స్కోర్ చూడండి' : 'Review clear risk clues',
              desc: isTe
                ? '0–100 స్కోరు మరియు ఎందుకు ప్రమాదకరమో సులభంగా అర్థమయ్యేలా చూడండి.'
                : 'See a 0–100 risk score with plain-language warnings and domain checks.',
              bg: 'bg-purple-950/50 border-purple-500/35',
              numColor: 'text-purple-300',
            },
            {
              step: '03',
              title: isTe ? 'సురక్షిత చర్య తీసుకోండి' : 'Take safe next steps',
              desc: isTe
                ? 'బ్లాక్ చేయడం, రిపోర్ట్ చేయడం (1930 / cybercrime.gov.in) వంటి సలహాలను పాటించండి.'
                : 'Follow tailored advice to block, verify officially, or report via 1930.',
              bg: 'bg-emerald-950/50 border-emerald-500/35',
              numColor: 'text-emerald-300',
            },
          ].map((card) => (
            <div key={card.step} className={`rounded-xl border ${card.bg} p-5`}>
              <div className={`font-mono text-sm font-bold ${card.numColor}`}>{card.step}</div>
              <div className="mt-2 font-display text-sm font-semibold text-[#F1F5F9]">{card.title}</div>
              <p className="mt-1 text-xs leading-relaxed text-[#CBD5E1]">{card.desc}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
