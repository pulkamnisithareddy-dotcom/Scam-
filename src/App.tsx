import { useEffect, useState } from 'react';
import { AdminDashboard } from './components/AdminDashboard';
import { AssistantChat } from './components/AssistantChat';
import { AuthPage } from './components/AuthPage';
import { AwarenessHub } from './components/AwarenessHub';
import { Dashboard } from './components/Dashboard';
import { DatabaseView } from './components/DatabaseView';
import { LandingPage } from './components/LandingPage';
import { Layout } from './components/Layout';
import { ProfileSettings } from './components/ProfileSettings';
import { RiskResultView } from './components/RiskResultView';
import { ScanHistory } from './components/ScanHistory';
import { ScannerWorkbench } from './components/ScannerWorkbench';
import { SecurityGuard } from './components/SecurityGuard';
import { SecurityLockScreen } from './components/SecurityLockScreen';
import { WelcomePage } from './components/WelcomePage';
import type { AppView, Language, RuntimeMeta, ScanReport, UserProfile } from './types';
import { apiRequest, setAuthToken } from './utils/api';

export default function App() {
  const [meta, setMeta] = useState<RuntimeMeta | null>(null);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [authView, setAuthView] = useState<'none' | 'login' | 'register' | 'admin-claim'>('none');
  const [activeView, setActiveView] = useState<AppView>('dashboard');
  const [previousView, setPreviousView] = useState<AppView>('dashboard');
  const [selectedReport, setSelectedReport] = useState<ScanReport | null>(null);
  const [language, setLanguage] = useState<Language>('en');
  const [locked, setLocked] = useState(false);

  useEffect(() => {
    apiRequest<RuntimeMeta>('/api/meta')
      .then(setMeta)
      .catch(() => {
        // Leave meta null cleanly on startup fetch issue
      });
  }, []);

  function lockSession() {
    void apiRequest('/api/auth/logout', { method: 'POST' }).catch(() => {});
    setAuthToken(null);
    setLocked(true);
  }

  useEffect(() => {
    const minutes = user?.autoLockMinutes ?? 0;
    if (!user || locked || minutes <= 0) return;

    let timerId = window.setTimeout(lockSession, minutes * 60_000);
    const resetTimer = () => {
      window.clearTimeout(timerId);
      timerId = window.setTimeout(lockSession, minutes * 60_000);
    };

    const events: Array<keyof WindowEventMap> = ['mousemove', 'keydown', 'click', 'touchstart', 'scroll'];
    for (const eventName of events) {
      window.addEventListener(eventName, resetTimer, { passive: true });
    }

    return () => {
      window.clearTimeout(timerId);
      for (const eventName of events) {
        window.removeEventListener(eventName, resetTimer);
      }
    };
  }, [user, locked]);

  function handleAuthenticated(profile: UserProfile) {
    setUser(profile);
    setLanguage(profile.preferredLanguage);
    setLocked(false);
    setAuthView('none');
    setActiveView('welcome');
    apiRequest<RuntimeMeta>('/api/meta').then(setMeta).catch(() => {});
  }

  function handleSignOut() {
    void apiRequest('/api/auth/logout', { method: 'POST' }).catch(() => {});
    setAuthToken(null);
    setUser(null);
    setLocked(false);
    setSelectedReport(null);
    setAuthView('none');
    setActiveView('welcome');
  }

  function handleOpenReport(report: ScanReport) {
    setPreviousView(activeView);
    setSelectedReport(report);
    setActiveView('result');
  }

  if (!user) {
    if (authView !== 'none') {
      return (
        <AuthPage
          initialMode={authView}
          language={language}
          meta={meta}
          onBack={() => setAuthView('none')}
          onAuthenticated={handleAuthenticated}
        />
      );
    }
    return (
      <LandingPage
        language={language}
        onLanguageChange={setLanguage}
        onOpenAuth={(mode) => setAuthView(mode)}
        meta={meta}
      />
    );
  }

  if (locked) {
    return (
      <SecurityLockScreen
        user={user}
        language={language}
        onUnlocked={(updatedUser) => {
          setUser(updatedUser);
          setLocked(false);
        }}
        onSignOut={handleSignOut}
      />
    );
  }

  return (
    <Layout
      user={user}
      language={language}
      activeView={activeView}
      onNavigate={(view) => setActiveView(view)}
      onLanguageChange={setLanguage}
      onSignOut={handleSignOut}
      onLockNow={lockSession}
    >
      {activeView === 'welcome' && (
        <WelcomePage
          user={user}
          language={language}
          onNavigate={setActiveView}
        />
      )}

      {activeView === 'dashboard' && (
        <Dashboard
          language={language}
          onNavigate={setActiveView}
          onOpenReport={handleOpenReport}
        />
      )}

      {activeView === 'guard' && (
        <SecurityGuard
          user={user}
          language={language}
          onUserUpdated={setUser}
          onLockNow={lockSession}
          onQuickScanResult={handleOpenReport}
        />
      )}

      {(activeView === 'whatsapp' ||
        activeView === 'sms' ||
        activeView === 'email' ||
        activeView === 'call' ||
        activeView === 'url' ||
        activeView === 'screenshot') && (
        <ScannerWorkbench
          key={activeView}
          mode={activeView}
          language={language}
          onScanComplete={handleOpenReport}
          onSwitchMode={setActiveView}
        />
      )}

      {activeView === 'result' && selectedReport && (
        <RiskResultView
          report={selectedReport}
          language={language}
          strictGuard={user.strictGuard ?? true}
          onBack={() => setActiveView(previousView === 'result' ? 'history' : previousView)}
          onScanAnother={() => setActiveView('dashboard')}
          onOpenHelp={() => setActiveView('awareness')}
        />
      )}

      {activeView === 'history' && (
        <ScanHistory
          language={language}
          onOpenReport={handleOpenReport}
          onStartScan={() => setActiveView('sms')}
        />
      )}

      {activeView === 'database' && (
        <DatabaseView
          language={language}
          onOpenReport={handleOpenReport}
        />
      )}

      {activeView === 'assistant' && <AssistantChat language={language} onOpenFullScan={handleOpenReport} />}

      {activeView === 'awareness' && <AwarenessHub language={language} />}

      {activeView === 'admin' && user.role === 'admin' && <AdminDashboard />}

      {activeView === 'profile' && (
        <ProfileSettings
          user={user}
          meta={meta}
          language={language}
          onUserUpdated={setUser}
          onLanguageChange={setLanguage}
        />
      )}
    </Layout>
  );
}
