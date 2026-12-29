import { useEffect, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  Eye,
  EyeOff,
  GlobeLock,
  KeyRound,
  Loader2,
  Lock,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import type { Language, ScanReport, SecurityGuardStatus, UserProfile } from '../types';
import { apiRequest } from '../utils/api';

interface SecurityGuardProps {
  user: UserProfile;
  language: Language;
  onUserUpdated: (user: UserProfile) => void;
  onLockNow: () => void;
  onQuickScanResult: (report: ScanReport) => void;
}

interface PermissionCheckRow {
  name: string;
  label: string;
  state: 'granted' | 'denied' | 'prompt' | 'unavailable';
}

function evaluatePasswordLocally(pwd: string): {
  score: number;
  label: string;
  color: string;
  tips: string[];
} {
  if (!pwd) {
    return { score: 0, label: 'Enter a sample password to test', color: '#E9D5FF', tips: [] };
  }
  const tips: string[] = [];
  let score = 0;

  if (pwd.length >= 8) score += 20;
  else tips.push('Use at least 8 characters (12+ is much stronger).');
  if (pwd.length >= 12) score += 15;

  if (/[a-z]/.test(pwd)) score += 15;
  else tips.push('Add lowercase letters.');

  if (/[A-Z]/.test(pwd)) score += 15;
  else tips.push('Add uppercase letters.');

  if (/\d/.test(pwd)) score += 15;
  else tips.push('Include numbers.');

  if (/[^A-Za-z0-9]/.test(pwd)) score += 20;
  else tips.push('Add a symbol such as !, @, #, or $.');

  if (/(1234|abcd|qwerty|password|admin|welcome|0000|1111)/i.test(pwd)) {
    score = Math.max(10, score - 30);
    tips.push('Avoid predictable patterns like 1234, qwerty, or "password".');
  }

  const finalScore = Math.min(100, score);
  if (finalScore >= 80) return { score: finalScore, label: 'Strong', color: '#059669', tips };
  if (finalScore >= 50) return { score: finalScore, label: 'Moderate', color: '#D97706', tips };
  return { score: finalScore, label: 'Weak', color: '#E11D48', tips };
}

export function SecurityGuard({
  user,
  language,
  onUserUpdated,
  onLockNow,
  onQuickScanResult,
}: SecurityGuardProps) {
  const [status, setStatus] = useState<SecurityGuardStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Guard preference form state
  const [strictGuard, setStrictGuard] = useState(user.strictGuard ?? true);
  const [autoLockMinutes, setAutoLockMinutes] = useState(user.autoLockMinutes ?? 0);
  const [savingPrefs, setSavingPrefs] = useState(false);
  const [prefsMessage, setPrefsMessage] = useState('');

  // Local password strength tester (never transmitted!)
  const [samplePwd, setSamplePwd] = useState('');
  const [showSamplePwd, setShowSamplePwd] = useState(false);
  const pwdCheck = evaluatePasswordLocally(samplePwd);

  // Real browser permissions & connection audit
  const [permissions, setPermissions] = useState<PermissionCheckRow[]>([]);
  const isHttps = typeof window !== 'undefined' && (window.location.protocol === 'https:' || window.location.hostname === 'localhost');

  // Clipboard safety inspection (user-triggered only!)
  const [clipboardNotice, setClipboardNotice] = useState('');
  const [clipboardBusy, setClipboardBusy] = useState(false);

  // Change account password form
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwdSaving, setPwdSaving] = useState(false);
  const [pwdMsg, setPwdMsg] = useState('');
  const [pwdErr, setPwdErr] = useState('');

  async function loadGuardStatus() {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest<SecurityGuardStatus>('/api/security/status');
      setStatus(res);
      setStrictGuard(res.strictGuard);
      setAutoLockMinutes(res.autoLockMinutes);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load Security Guard status.');
    } finally {
      setLoading(false);
    }
  }

  async function loadBrowserPermissions() {
    const items: Array<{ name: string; label: string }> = [
      { name: 'notifications', label: 'Browser Notifications' },
      { name: 'microphone', label: 'Microphone Access' },
      { name: 'camera', label: 'Camera Access' },
      { name: 'geolocation', label: 'Location Access' },
    ];
    if (typeof navigator === 'undefined' || !navigator.permissions) {
      setPermissions(items.map((i) => ({ ...i, state: 'unavailable' })));
      return;
    }
    const results = await Promise.all(
      items.map(async (item) => {
        try {
          const perm = await navigator.permissions.query({ name: item.name as PermissionName });
          return { ...item, state: perm.state as PermissionCheckRow['state'] };
        } catch {
          return { ...item, state: 'unavailable' as const };
        }
      })
    );
    setPermissions(results);
  }

  useEffect(() => {
    void loadGuardStatus();
    void loadBrowserPermissions();
  }, []);

  async function handleSavePreferences(nextStrict: boolean, nextLockMins: number) {
    setSavingPrefs(true);
    setPrefsMessage('');
    setError('');
    try {
      const res = await apiRequest<{ user: UserProfile }>('/api/security/preferences', {
        method: 'PATCH',
        body: JSON.stringify({ strictGuard: nextStrict, autoLockMinutes: nextLockMins }),
      });
      setStrictGuard(nextStrict);
      setAutoLockMinutes(nextLockMins);
      onUserUpdated(res.user);
      setPrefsMessage('Security Guard preferences saved.');
      setTimeout(() => setPrefsMessage(''), 2500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update Security Guard preferences.');
    } finally {
      setSavingPrefs(false);
    }
  }

  async function handleInspectClipboard() {
    setClipboardNotice('');
    setClipboardBusy(true);
    try {
      const text = await navigator.clipboard.readText();
      if (!text || !text.trim()) {
        setClipboardNotice('Your clipboard is currently empty.');
        return;
      }
      const trimmed = text.trim();
      const looksLikeUrl = /^(https?:\/\/|www\.)\S+$/i.test(trimmed) || (/^[a-z0-9.-]+\.[a-z]{2,}(\/\S*)?$/i.test(trimmed) && !trimmed.includes(' '));
      const report = await apiRequest<ScanReport>('/api/scan', {
        method: 'POST',
        body: JSON.stringify({
          inputType: looksLikeUrl ? 'url' : 'sms',
          content: trimmed.slice(0, 4000),
          language,
        }),
      });
      onQuickScanResult(report);
    } catch {
      setClipboardNotice('Clipboard read was blocked by your browser. Paste the text into One-Click Quick Check instead.');
    } finally {
      setClipboardBusy(false);
    }
  }

  async function handleChangePassword(e: FormEvent) {
    e.preventDefault();
    setPwdMsg('');
    setPwdErr('');
    if (newPassword !== confirmPassword) {
      setPwdErr('New password and confirmation do not match.');
      return;
    }
    setPwdSaving(true);
    try {
      await apiRequest('/api/security/change-password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPwdMsg('Account password updated securely.');
    } catch (err) {
      setPwdErr(err instanceof Error ? err.message : 'Unable to update password.');
    } finally {
      setPwdSaving(false);
    }
  }

  const protectionItems = [
    { label: 'PII Auto-Masking', desc: 'Redacts OTPs, emails, phone numbers, and card digits before storage.', active: status?.protections.piiMasking ?? true },
    { label: 'Zero-Fetch URL Guard', desc: 'Suspicious links are inspected offline and never opened or fetched.', active: status?.protections.zeroFetchUrlGuard ?? true },
    { label: 'Prompt-Injection Shield', desc: 'Submitted messages are isolated as untrusted evidence, never AI instructions.', active: status?.protections.promptInjectionShield ?? true },
    { label: 'Salted Password Hashing', desc: 'Account passwords are stored using per-user salted scrypt hashes.', active: status?.protections.scryptPasswordHashing ?? true },
    { label: 'In-Memory Session Token', desc: 'Session tokens stay in runtime memory rather than browser storage.', active: status?.protections.inMemorySessionToken ?? true },
    { label: 'Request Rate Limiting', desc: 'Protects sign-in, password updates, and scan routes from abuse.', active: status?.protections.rateLimiting ?? true },
  ];

  const activeCount = protectionItems.filter((p) => p.active).length;

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F1F5F9]">
            {language === 'te' ? 'సెక్యూరిటీ గార్డ్' : 'Security Guard'}
          </h1>
          <p className="mt-1.5 text-sm text-[#94A3B8]">
            {language === 'te'
              ? 'మీ ఖాతా, బ్రౌజర్ అనుమతులు, పాస్‌వర్డ్ భద్రత మరియు ఆటో-లాక్ రక్షణను ఒకే చోట నియంత్రించండి.'
              : 'Active account protection, browser permission audit, local password check, and quick Security Lock.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            onClick={() => {
              void loadGuardStatus();
              void loadBrowserPermissions();
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#2D5086] bg-[#112440] px-3.5 py-2 text-xs font-semibold text-sky-200 hover:bg-[#163055] transition-colors whitespace-nowrap"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Re-check</span>
          </button>
          <button
            onClick={onLockNow}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 transition-colors whitespace-nowrap"
          >
            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Security Lock</span>
          </button>
        </div>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-rose-500/45 bg-rose-950/50 p-4 text-sm text-rose-200">
          {error}
        </div>
      )}

      {/* Top Guard Overview Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-emerald-500/35 bg-emerald-950/50 p-5">
          <div className="text-xs font-medium text-[#CBD5E1]">Guard Protections</div>
          <div className="mt-2 font-mono text-2xl font-bold text-emerald-300 tabular-nums">
            {activeCount} / {protectionItems.length}
          </div>
          <div className="mt-1 text-xs text-emerald-200">Active server defenses</div>
        </div>

        <div className="rounded-xl border border-purple-500/35 bg-purple-950/50 p-5">
          <div className="text-xs font-medium text-[#CBD5E1]">MCP Guard Servers</div>
          <div className="mt-2 font-mono text-2xl font-bold text-purple-300 tabular-nums">
            {loading ? '—' : `${status?.connectedMcpServers ?? 0} / ${status?.totalMcpServers ?? 3}`}
          </div>
          <div className="mt-1 text-xs text-purple-200">{status?.activeMcpTools ?? 0} tools ready</div>
        </div>

        <div className={`rounded-xl border p-5 ${isHttps ? 'border-teal-500/35 bg-teal-950/50' : 'border-amber-500/35 bg-amber-950/45'}`}>
          <div className="text-xs font-medium text-[#CBD5E1]">Connection Safety</div>
          <div className={`mt-2 font-mono text-2xl font-bold ${isHttps ? 'text-teal-300' : 'text-amber-300'}`}>
            {isHttps ? 'Secure' : 'HTTP'}
          </div>
          <div className="mt-1 text-xs text-[#CBD5E1]">
            {isHttps ? 'Encrypted or local preview' : 'Unencrypted connection detected'}
          </div>
        </div>

        <div className="rounded-xl border border-[#233F6B] bg-[#112440] p-5">
          <div className="text-xs font-medium text-[#CBD5E1]">Auto-Lock Timer</div>
          <div className="mt-2 font-mono text-2xl font-bold text-sky-300 tabular-nums">
            {autoLockMinutes === 0 ? 'Off' : `${autoLockMinutes} min`}
          </div>
          <div className="mt-1 text-xs text-[#94A3B8]">Idle protection lock</div>
        </div>
      </div>

      {/* Guard Controls + Clipboard Scanner */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-2xl border border-[#233F6B] bg-[#112440] p-6 space-y-5">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-sky-400" aria-hidden="true" />
            <h2 className="font-display text-base font-semibold text-[#F1F5F9]">Guard Preferences</h2>
          </div>

          <div className="flex items-start justify-between gap-4 py-3 border-b border-[#1C3254]">
            <div>
              <div className="text-sm font-semibold text-[#F1F5F9]">Strict Warning Mode</div>
              <p className="mt-0.5 text-xs text-[#94A3B8]">
                Highlights even mild warning cues and unverified links prominently across your account.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={strictGuard}
              disabled={savingPrefs}
              onClick={() => void handleSavePreferences(!strictGuard, autoLockMinutes)}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
                strictGuard ? 'bg-sky-500' : 'bg-[#223B63]'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-[#112440] transition-transform ${
                  strictGuard ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-2">
            <div>
              <div className="text-sm font-semibold text-[#F1F5F9]">Idle Auto-Lock Timer</div>
              <p className="mt-0.5 text-xs text-[#94A3B8]">
                Automatically lock the app after inactivity on shared or college computers.
              </p>
            </div>
            <select
              value={autoLockMinutes}
              disabled={savingPrefs}
              aria-label="Idle auto-lock timer"
              onChange={(e) => void handleSavePreferences(strictGuard, Number(e.target.value))}
              className="rounded-lg border border-[#233F6B] bg-[#0B1930] px-3 py-2 text-xs font-medium text-[#F1F5F9] focus:border-sky-400 focus:outline-none"
            >
              <option value={0}>Off (Manual lock)</option>
              <option value={5}>After 5 minutes</option>
              <option value={15}>After 15 minutes</option>
              <option value={30}>After 30 minutes</option>
            </select>
          </div>

          {prefsMessage && (
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-300">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              <span>{prefsMessage}</span>
            </div>
          )}
        </div>

        {/* One-Click Clipboard Guard */}
        <div className="lg:col-span-5 rounded-2xl border border-teal-500/35 bg-teal-950/45 p-6 flex flex-col justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <ClipboardCheck className="h-5 w-5 text-teal-300" aria-hidden="true" />
              <h2 className="font-display text-base font-semibold text-[#F1F5F9]">Clipboard Guard</h2>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[#CBD5E1]">
              Copied a suspicious SMS or link? Click below to inspect whatever is currently in your clipboard using MCP security tools — we only read it when you click.
            </p>
          </div>

          <div className="space-y-2.5">
            <button
              type="button"
              disabled={clipboardBusy}
              onClick={() => void handleInspectClipboard()}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60 transition-colors"
            >
              {clipboardBusy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <ClipboardCheck className="h-4 w-4" aria-hidden="true" />}
              <span>Scan My Clipboard Now</span>
            </button>
            {clipboardNotice && <p className="text-xs text-[#CBD5E1]">{clipboardNotice}</p>}
          </div>
        </div>
      </div>

      {/* Password Strength Tester + Change Password */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Local Password Strength Tester */}
        <div className="rounded-2xl border border-purple-500/35 bg-purple-950/45 p-6 space-y-4">
          <div className="flex items-center gap-2">
            <KeyRound className="h-5 w-5 text-purple-300" aria-hidden="true" />
            <div>
              <h2 className="font-display text-base font-semibold text-[#F1F5F9]">Password Strength Check</h2>
              <p className="text-xs text-[#94A3B8]">Checked 100% locally in your browser — never sent or saved.</p>
            </div>
          </div>

          <div className="relative">
            <input
              type={showSamplePwd ? 'text' : 'password'}
              value={samplePwd}
              onChange={(e) => setSamplePwd(e.target.value)}
              placeholder="Type a test password pattern (not your real bank password)"
              className="w-full rounded-lg border border-purple-500/35 bg-[#112440] pl-3.5 pr-10 py-2.5 text-sm text-[#F1F5F9] placeholder:text-[#647D9E] focus:border-purple-500 focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowSamplePwd((v) => !v)}
              aria-label={showSamplePwd ? 'Hide password' : 'Show password'}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#94A3B8] hover:text-purple-300"
            >
              {showSamplePwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[#F1F5F9]">{pwdCheck.label}</span>
              <span className="font-mono text-[#94A3B8] tabular-nums">{pwdCheck.score}/100</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-purple-500/20">
              <div
                className="h-full rounded-full transition-all duration-200"
                style={{ width: `${pwdCheck.score}%`, backgroundColor: pwdCheck.color }}
              />
            </div>
          </div>

          {pwdCheck.tips.length > 0 && (
            <ul className="space-y-1 text-xs text-[#CBD5E1]">
              {pwdCheck.tips.map((tip) => (
                <li key={tip} className="flex items-start gap-1.5">
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" aria-hidden="true" />
                  <span>{tip}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Account Password Update */}
        <form onSubmit={handleChangePassword} className="rounded-2xl border border-[#233F6B] bg-[#112440] p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Lock className="h-5 w-5 text-sky-400" aria-hidden="true" />
            <div>
              <h2 className="font-display text-base font-semibold text-[#F1F5F9]">Update Account Password</h2>
              <p className="text-xs text-[#94A3B8]">Requires your current password and updates with salted scrypt hashing.</p>
            </div>
          </div>

          <input
            type="password"
            required
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            placeholder="Current password"
            className="w-full rounded-lg border border-[#233F6B] bg-[#0B1930] px-3.5 py-2 text-sm text-[#F1F5F9] placeholder:text-[#647D9E] focus:border-sky-400 focus:outline-none"
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="New password (8+ chars)"
              className="w-full rounded-lg border border-[#233F6B] bg-[#0B1930] px-3.5 py-2 text-sm text-[#F1F5F9] placeholder:text-[#647D9E] focus:border-sky-400 focus:outline-none"
            />
            <input
              type="password"
              required
              minLength={8}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Confirm new password"
              className="w-full rounded-lg border border-[#233F6B] bg-[#0B1930] px-3.5 py-2 text-sm text-[#F1F5F9] placeholder:text-[#647D9E] focus:border-sky-400 focus:outline-none"
            />
          </div>

          {pwdErr && <div className="text-xs text-rose-300">{pwdErr}</div>}
          {pwdMsg && (
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-300">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              <span>{pwdMsg}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={pwdSaving}
            className="inline-flex items-center gap-2 rounded-lg bg-sky-500 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-400 disabled:opacity-60 transition-colors"
          >
            {pwdSaving && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
            <span>Change Password</span>
          </button>
        </form>
      </div>

      {/* Browser Permissions & Active Backend Guards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl border border-sky-500/35 bg-[#112440] p-6">
          <div className="flex items-center gap-2">
            <GlobeLock className="h-5 w-5 text-sky-300" aria-hidden="true" />
            <h2 className="font-display text-base font-semibold text-[#F1F5F9]">Browser Permission Audit</h2>
          </div>
          <p className="mt-1 text-xs text-[#94A3B8]">Live check of permissions currently granted to this site in your browser.</p>
          <div className="mt-4 divide-y divide-sky-100">
            {permissions.map((perm) => (
              <div key={perm.name} className="py-2.5 flex items-center justify-between gap-4 text-sm">
                <span className="text-[#F1F5F9]">{perm.label}</span>
                <span
                  className={`text-xs font-semibold capitalize ${
                    perm.state === 'granted' ? 'text-amber-300' : perm.state === 'denied' ? 'text-emerald-300' : 'text-[#94A3B8]'
                  }`}
                >
                  {perm.state === 'granted' ? 'Allowed' : perm.state === 'denied' ? 'Blocked' : perm.state === 'prompt' ? 'Ask first' : 'Not exposed'}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-[#233F6B] bg-[#112440] p-6">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-emerald-600" aria-hidden="true" />
            <h2 className="font-display text-base font-semibold text-[#F1F5F9]">Built-in App Protections</h2>
          </div>
          <div className="mt-4 divide-y divide-[#1C3254]">
            {protectionItems.map((item) => (
              <div key={item.label} className="py-2.5 flex items-start justify-between gap-3">
                <div>
                  <div className="text-sm font-medium text-[#F1F5F9]">{item.label}</div>
                  <div className="text-xs text-[#94A3B8]">{item.desc}</div>
                </div>
                <span className={`text-xs font-semibold shrink-0 ${item.active ? 'text-emerald-300' : 'text-rose-300'}`}>
                  {item.active ? 'Active' : 'Off'}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
