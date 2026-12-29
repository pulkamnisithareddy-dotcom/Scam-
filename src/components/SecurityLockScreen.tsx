import { useState, type FormEvent } from 'react';
import { Eye, EyeOff, Loader2, Lock, LogOut, ShieldCheck } from 'lucide-react';
import type { Language, UserProfile } from '../types';
import { apiRequest, setAuthToken } from '../utils/api';

interface SecurityLockScreenProps {
  user: UserProfile;
  language?: Language;
  onUnlocked: (user: UserProfile) => void;
  onSignOut: () => void;
}

export function SecurityLockScreen({
  user,
  language = 'en',
  onUnlocked,
  onSignOut,
}: SecurityLockScreenProps) {
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const isTe = language === 'te';

  async function handleUnlock(e: FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await apiRequest<{ token: string; user: UserProfile }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: user.email, password }),
      });
      setAuthToken(res.token);
      setPassword('');
      onUnlocked(res.user);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : isTe
          ? 'తప్పు పాస్‌వర్డ్. దయచేసి మళ్లీ ప్రయత్నించండి.'
          : 'Incorrect password. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0A1628] px-4">
      <div className="w-full max-w-md rounded-3xl border border-[#2D5086] bg-[#112440] p-8 shadow-sm">
        <div className="flex flex-col items-center text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-emerald-500/45 bg-emerald-950/50 text-emerald-300">
            <Lock className="h-7 w-7" aria-hidden="true" />
          </div>
          <h2 className="mt-4 font-display text-2xl font-bold text-[#F1F5F9]">
            {isTe ? 'సెక్యూరిటీ లాక్' : 'Security Lock'}
          </h2>
          <p className="mt-1.5 text-sm text-[#94A3B8]">
            {isTe
              ? `మీ ఖాతాను (${user.email}) రక్షించడానికి యాప్ లాక్ చేయబడింది.`
              : 'SurakshaNetra is protected with Security Lock for '}
            {!isTe && <span className="font-semibold text-[#F1F5F9]">{user.email}</span>}
            {!isTe && '.'}
          </p>
        </div>

        <form onSubmit={handleUnlock} className="mt-6 space-y-4">
          <div>
            <label htmlFor="security-lock-password" className="block text-xs font-semibold text-[#CBD5E1]">
              {isTe ? 'అన్‌లాక్ చేయడానికి మీ పాస్‌వర్డ్ నమోదు చేయండి' : 'Enter your password to unlock'}
            </label>
            <div className="relative mt-1.5">
              <input
                id="security-lock-password"
                type={showPassword ? 'text' : 'password'}
                required
                autoFocus
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-[#233F6B] bg-[#0B1930] pl-3.5 pr-10 py-2.5 text-sm text-[#F1F5F9] placeholder:text-[#647D9E] focus:border-sky-400 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#7D93B2] hover:text-sky-300"
              >
                {showPassword ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
              </button>
            </div>
          </div>

          {error && (
            <div role="alert" className="rounded-lg border border-rose-500/45 bg-rose-950/50 px-3.5 py-2 text-xs text-rose-200">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading || !password}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60 transition-colors"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <ShieldCheck className="h-4 w-4" aria-hidden="true" />}
            <span>{isTe ? 'యాప్ అన్‌లాక్ చేయండి' : 'Unlock Security Lock'}</span>
          </button>
        </form>

        <button
          type="button"
          onClick={onSignOut}
          className="mt-4 w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#233F6B] bg-[#112440] px-4 py-2 text-xs font-semibold text-[#94A3B8] hover:bg-[#163055] hover:text-sky-200 transition-colors"
        >
          <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{isTe ? 'బదులుగా సైన్ అవుట్ చేయండి' : 'Sign Out Instead'}</span>
        </button>
      </div>
    </div>
  );
}
