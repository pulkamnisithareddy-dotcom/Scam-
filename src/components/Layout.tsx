import { useState, type ReactNode } from 'react';
import {
  Activity,
  BookOpen,
  Database,
  History,
  LayoutDashboard,
  Link2,
  Lock,
  LogOut,
  Mail,
  Menu,
  MessageCircle,
  MessageSquare,
  MessageSquareText,
  PhoneCall,
  ScanLine,
  Server,
  ShieldCheck,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import type { AppView, Language, UserProfile } from '../types';
import { TRANSLATIONS } from '../i18n/translations';

interface LayoutProps {
  user: UserProfile;
  language: Language;
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  onLanguageChange: (lang: Language) => void;
  onSignOut: () => void;
  onLockNow?: () => void;
  children: ReactNode;
}

export function Layout({
  user,
  language,
  activeView,
  onNavigate,
  onLanguageChange,
  onSignOut,
  onLockNow,
  children,
}: LayoutProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const t = TRANSLATIONS[language];

  const primaryNav: Array<{ id: AppView; label: string; Icon: typeof LayoutDashboard; accent: string }> = [
    { id: 'welcome', label: t.nav.welcome, Icon: Sparkles, accent: 'text-sky-400' },
    { id: 'dashboard', label: t.nav.dashboard, Icon: LayoutDashboard, accent: 'text-fuchsia-400' },
    { id: 'guard', label: t.nav.guard, Icon: ShieldCheck, accent: 'text-emerald-600' },
    { id: 'whatsapp', label: t.nav.whatsapp, Icon: MessageCircle, accent: 'text-emerald-600' },
    { id: 'sms', label: t.nav.sms, Icon: MessageSquareText, accent: 'text-rose-600' },
    { id: 'email', label: t.nav.email, Icon: Mail, accent: 'text-violet-600' },
    { id: 'call', label: t.nav.call, Icon: PhoneCall, accent: 'text-sky-600' },
    { id: 'url', label: t.nav.url, Icon: Link2, accent: 'text-teal-600' },
    { id: 'screenshot', label: t.nav.screenshot, Icon: ScanLine, accent: 'text-amber-600' },
    { id: 'history', label: t.nav.history, Icon: History, accent: 'text-indigo-400' },
    { id: 'database', label: t.nav.database, Icon: Database, accent: 'text-cyan-400' },
    { id: 'assistant', label: t.nav.assistant, Icon: MessageSquare, accent: 'text-fuchsia-400' },
    { id: 'awareness', label: t.nav.awareness, Icon: BookOpen, accent: 'text-sky-300' },
  ];

  const secondaryNav: Array<{ id: AppView; label: string; Icon: typeof Server; accent: string }> = [
    ...(user.role === 'admin' ? [{ id: 'admin' as AppView, label: t.nav.admin, Icon: Server, accent: 'text-indigo-400' }] : []),
    { id: 'profile', label: t.nav.profile, Icon: User, accent: 'text-sky-300' },
  ];

  const handleNavClick = (view: AppView) => {
    onNavigate(view);
    setMobileMenuOpen(false);
  };

  const activeLabel =
    primaryNav.find((i) => i.id === activeView)?.label ||
    secondaryNav.find((i) => i.id === activeView)?.label ||
    (activeView === 'result' ? 'Risk Analysis Report' : t.nav.dashboard);

  return (
    <div className="min-h-screen bg-transparent text-[#F1F5F9] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-64 shrink-0 flex-col border-r border-[#233F6B] bg-[#0F2038]/95">
        <div className="px-6 py-5 border-b border-[#1C3254]">
          <button
            onClick={() => handleNavClick('welcome')}
            className="font-display text-lg font-bold tracking-tight bg-gradient-to-r from-sky-300 via-cyan-200 to-white bg-clip-text text-transparent whitespace-nowrap shrink-0"
          >
            {t.brand}
          </button>
          <div className="mt-1 text-xs text-[#94A3B8]">Scam &amp; Phishing Assistant</div>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {primaryNav.map((item) => {
            const active = activeView === item.id || (item.id === 'history' && activeView === 'result');
            return (
              <button
                key={item.id}
                onClick={() => handleNavClick(item.id)}
                className={`w-full flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-sky-500/20 text-sky-100'
                    : 'text-[#CBD5E1] hover:bg-[#163055] hover:text-sky-100'
                }`}
              >
                <item.Icon className={`h-4 w-4 shrink-0 ${active ? 'text-sky-300' : item.accent}`} aria-hidden="true" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}

          <div className="my-4 border-t border-[#1C3254]" />

          {secondaryNav.map((item) => {
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleNavClick(item.id)}
                className={`w-full flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-sky-500/20 text-sky-100'
                    : 'text-[#CBD5E1] hover:bg-[#163055] hover:text-sky-100'
                }`}
              >
                <item.Icon className={`h-4 w-4 shrink-0 ${active ? 'text-sky-300' : item.accent}`} aria-hidden="true" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="border-t border-[#1C3254] p-4 bg-[#0D1E38]">
          <div className="flex items-center gap-3">
            <img
              src="/src/assets/images/analyst_avatar_1798440840359.jpg"
              alt={user.name}
              referrerPolicy="no-referrer"
              className="h-9 w-9 rounded-full object-cover border border-[#233F6B] shrink-0"
            />
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-semibold text-[#F1F5F9]">{user.name}</div>
              <div className="truncate text-xs text-[#94A3B8] capitalize">{user.role}</div>
            </div>
          </div>
          <button
            onClick={onSignOut}
            className="mt-3 w-full inline-flex items-center justify-center gap-2 rounded-lg border border-[#233F6B] bg-[#112440] px-3 py-2 text-xs font-medium text-sky-100 transition-colors hover:bg-[#163055]"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t.nav.signOut}</span>
          </button>
          <p className="mt-3 text-center text-[11px] font-medium text-[#94A3B8]">
            {language === 'te' ? 'నిర్మించినది: ' : 'Built by '}
            <span className="text-cyan-300 font-semibold">Team Nova</span>
          </p>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-[#030914]/70 backdrop-blur-xs" onClick={() => setMobileMenuOpen(false)} />
          <div className="relative flex w-72 max-w-[82vw] flex-col bg-[#112440] border-r border-[#233F6B] z-10">
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#1C3254]">
              <span className="font-display text-lg font-bold text-sky-300">{t.brand}</span>
              <button
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation"
                className="p-2 text-[#94A3B8] hover:text-[#F1F5F9]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
              {[...primaryNav, ...secondaryNav].map((item) => {
                const active = activeView === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => handleNavClick(item.id)}
                    className={`w-full flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                      active ? 'bg-sky-500/20 text-sky-100' : 'text-[#CBD5E1] hover:bg-[#163055]'
                    }`}
                  >
                    <item.Icon className={`h-4 w-4 shrink-0 ${item.accent}`} aria-hidden="true" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="border-t border-[#1C3254] p-4">
              <button
                onClick={onSignOut}
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-[#233F6B] px-3 py-2 text-xs font-medium text-sky-100"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.nav.signOut}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main content area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 flex items-center justify-between gap-4 border-b border-[#233F6B] bg-[#0A1628]/90 px-4 sm:px-8 py-3.5 backdrop-blur-md">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation"
              className="lg:hidden rounded-lg border border-[#233F6B] bg-[#112440] p-2 text-sky-200 hover:bg-[#163055]"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-[#94A3B8] hidden sm:inline whitespace-nowrap">{t.brand}</span>
              <span className="text-sky-300 hidden sm:inline">/</span>
              <span className="font-semibold text-[#F1F5F9] truncate">{activeLabel}</span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="inline-flex rounded-lg border border-[#233F6B] bg-[#112440] p-0.5 text-xs">
              <button
                onClick={() => onLanguageChange('en')}
                className={`rounded-md px-2.5 py-1 font-medium transition-colors whitespace-nowrap shrink-0 ${
                  language === 'en' ? 'bg-sky-500 text-white' : 'text-[#94A3B8] hover:text-sky-200'
                }`}
              >
                EN
              </button>
              <button
                onClick={() => onLanguageChange('te')}
                className={`rounded-md px-2.5 py-1 font-medium transition-colors whitespace-nowrap shrink-0 ${
                  language === 'te' ? 'bg-sky-500 text-white' : 'text-[#94A3B8] hover:text-sky-200'
                }`}
              >
                తె
              </button>
            </div>
            {onLockNow && (
              <button
                type="button"
                onClick={onLockNow}
                aria-label="Security Lock"
                title="Security Lock"
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/45 bg-emerald-950/50 px-2.5 py-1.5 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/20 transition-colors whitespace-nowrap shrink-0"
              >
                <Lock className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                <span className="hidden sm:inline">Security Lock</span>
              </button>
            )}
            <button
              onClick={() => onNavigate('sms')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-sky-500 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-sky-400 transition-colors whitespace-nowrap shrink-0"
            >
              <Activity className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">New Scan</span>
            </button>
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-8 py-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
