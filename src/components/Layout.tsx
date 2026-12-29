import { useState, type ReactNode } from 'react';
import {
  Activity,
  BookOpen,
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
    { id: 'welcome', label: t.nav.welcome, Icon: Sparkles, accent: 'text-pink-600' },
    { id: 'dashboard', label: t.nav.dashboard, Icon: LayoutDashboard, accent: 'text-fuchsia-600' },
    { id: 'guard', label: t.nav.guard, Icon: ShieldCheck, accent: 'text-emerald-600' },
    { id: 'whatsapp', label: t.nav.whatsapp, Icon: MessageCircle, accent: 'text-emerald-600' },
    { id: 'sms', label: t.nav.sms, Icon: MessageSquareText, accent: 'text-rose-600' },
    { id: 'email', label: t.nav.email, Icon: Mail, accent: 'text-violet-600' },
    { id: 'call', label: t.nav.call, Icon: PhoneCall, accent: 'text-sky-600' },
    { id: 'url', label: t.nav.url, Icon: Link2, accent: 'text-teal-600' },
    { id: 'screenshot', label: t.nav.screenshot, Icon: ScanLine, accent: 'text-amber-600' },
    { id: 'history', label: t.nav.history, Icon: History, accent: 'text-indigo-600' },
    { id: 'assistant', label: t.nav.assistant, Icon: MessageSquare, accent: 'text-fuchsia-600' },
    { id: 'awareness', label: t.nav.awareness, Icon: BookOpen, accent: 'text-pink-700' },
  ];

  const secondaryNav: Array<{ id: AppView; label: string; Icon: typeof Server; accent: string }> = [
    ...(user.role === 'admin' ? [{ id: 'admin' as AppView, label: t.nav.admin, Icon: Server, accent: 'text-indigo-600' }] : []),
    { id: 'profile', label: t.nav.profile, Icon: User, accent: 'text-pink-700' },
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
    <div className="min-h-screen bg-[#FCE7F3] text-[#2D1628] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-64 shrink-0 flex-col border-r border-pink-200 bg-white/90">
        <div className="px-6 py-5 border-b border-pink-100">
          <button
            onClick={() => handleNavClick('welcome')}
            className="font-display text-lg font-bold tracking-tight text-pink-700 whitespace-nowrap shrink-0"
          >
            {t.brand}
          </button>
          <div className="mt-1 text-xs text-[#6B4A62]">Scam &amp; Phishing Assistant</div>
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
                    ? 'bg-pink-100 text-pink-900'
                    : 'text-[#4A2B42] hover:bg-pink-50 hover:text-pink-900'
                }`}
              >
                <item.Icon className={`h-4 w-4 shrink-0 ${active ? 'text-pink-700' : item.accent}`} aria-hidden="true" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}

          <div className="my-4 border-t border-pink-100" />

          {secondaryNav.map((item) => {
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleNavClick(item.id)}
                className={`w-full flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-pink-100 text-pink-900'
                    : 'text-[#4A2B42] hover:bg-pink-50 hover:text-pink-900'
                }`}
              >
                <item.Icon className={`h-4 w-4 shrink-0 ${active ? 'text-pink-700' : item.accent}`} aria-hidden="true" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="border-t border-pink-100 p-4 bg-[#FFF5FA]">
          <div className="flex items-center gap-3">
            <img
              src="/src/assets/images/analyst_avatar_1798440840359.jpg"
              alt={user.name}
              referrerPolicy="no-referrer"
              className="h-9 w-9 rounded-full object-cover border border-pink-200 shrink-0"
            />
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-semibold text-[#2D1628]">{user.name}</div>
              <div className="truncate text-xs text-[#6B4A62] capitalize">{user.role}</div>
            </div>
          </div>
          <button
            onClick={onSignOut}
            className="mt-3 w-full inline-flex items-center justify-center gap-2 rounded-lg border border-pink-200 bg-white px-3 py-2 text-xs font-medium text-pink-900 transition-colors hover:bg-pink-50"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t.nav.signOut}</span>
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-[#2D1628]/40" onClick={() => setMobileMenuOpen(false)} />
          <div className="relative flex w-72 max-w-[82vw] flex-col bg-white border-r border-pink-200 z-10">
            <div className="flex items-center justify-between px-5 py-4 border-b border-pink-100">
              <span className="font-display text-lg font-bold text-pink-700">{t.brand}</span>
              <button
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation"
                className="p-2 text-[#6B4A62] hover:text-[#2D1628]"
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
                      active ? 'bg-pink-100 text-pink-900' : 'text-[#4A2B42] hover:bg-pink-50'
                    }`}
                  >
                    <item.Icon className={`h-4 w-4 shrink-0 ${item.accent}`} aria-hidden="true" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="border-t border-pink-100 p-4">
              <button
                onClick={onSignOut}
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-pink-200 px-3 py-2 text-xs font-medium text-pink-900"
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
        <header className="sticky top-0 z-20 flex items-center justify-between gap-4 border-b border-pink-200 bg-[#FCE7F3]/90 px-4 sm:px-8 py-3.5 backdrop-blur-md">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation"
              className="lg:hidden rounded-lg border border-pink-200 bg-white p-2 text-pink-800 hover:bg-pink-50"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-[#6B4A62] hidden sm:inline whitespace-nowrap">{t.brand}</span>
              <span className="text-pink-300 hidden sm:inline">/</span>
              <span className="font-semibold text-[#2D1628] truncate">{activeLabel}</span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="inline-flex rounded-lg border border-pink-200 bg-white p-0.5 text-xs">
              <button
                onClick={() => onLanguageChange('en')}
                className={`rounded-md px-2.5 py-1 font-medium transition-colors whitespace-nowrap shrink-0 ${
                  language === 'en' ? 'bg-pink-600 text-white' : 'text-[#6B4A62] hover:text-pink-800'
                }`}
              >
                EN
              </button>
              <button
                onClick={() => onLanguageChange('te')}
                className={`rounded-md px-2.5 py-1 font-medium transition-colors whitespace-nowrap shrink-0 ${
                  language === 'te' ? 'bg-pink-600 text-white' : 'text-[#6B4A62] hover:text-pink-800'
                }`}
              >
                తె
              </button>
            </div>
            {onLockNow && (
              <button
                type="button"
                onClick={onLockNow}
                aria-label="Lock session"
                title="Lock session"
                className="inline-flex items-center gap-1.5 rounded-lg border border-pink-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-pink-800 hover:bg-pink-50 transition-colors whitespace-nowrap shrink-0"
              >
                <Lock className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                <span className="hidden sm:inline">Lock</span>
              </button>
            )}
            <button
              onClick={() => onNavigate('sms')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-pink-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-pink-700 transition-colors whitespace-nowrap shrink-0"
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
