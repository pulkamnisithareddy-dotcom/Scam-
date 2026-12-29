import { useState, type FormEvent } from 'react';
import { Loader2, Lock, LogOut, ShieldCheck } from 'lucide-react';
import type { UserProfile } from '../types';
import { apiRequest, setAuthToken } from '../utils/api';

interface SessionLockScreenProps {
  user: UserProfile;
  onUnlocked: (user: UserProfile) => void;
  onSignOut: () => void;
}

export function SessionLockScreen({ user, onUnlocked, onSignOut }: SessionLockScreenProps) {
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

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
      setError(err instanceof Error ? err.message : 'Incorrect password. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#FCE7F3]/95 backdrop-blur-md px-4">
      <div className="w-full max-w-md rounded-2xl border border-pink-300 bg-white p-8 shadow-sm">
        <div className="flex flex-col items-center text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full border border-pink-200 bg-pink-100 text-pink-700">
            <Lock className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="mt-4 font-display text-2xl font-bold text-[#2D1628]">Session Locked</h2>
          <p className="mt-1.5 text-sm text-[#6B4A62]">
            Security Guard locked this screen to protect your account (<span className="font-medium text-[#2D1628]">{user.email}</span>).
          </p>
        </div>

        <form onSubmit={handleUnlock} className="mt-6 space-y-4">
          <div>
            <label htmlFor="unlock-password" className="block text-xs font-semibold text-[#4A2B42]">
              Enter your password to resume
            </label>
            <input
              id="unlock-password"
              type="password"
              required
              autoFocus
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="mt-1.5 w-full rounded-lg border border-pink-200 bg-[#FFF8FB] px-3.5 py-2.5 text-sm text-[#2D1628] placeholder:text-[#9D7893] focus:border-pink-500 focus:outline-none"
            />
          </div>

          {error && (
            <div role="alert" className="rounded-lg border border-rose-300 bg-rose-50 px-3.5 py-2 text-xs text-rose-800">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading || !password}
            className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-pink-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-pink-700 disabled:opacity-60 transition-colors"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <ShieldCheck className="h-4 w-4" aria-hidden="true" />}
            <span>Unlock Session</span>
          </button>
        </form>

        <button
          type="button"
          onClick={onSignOut}
          className="mt-4 w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-pink-200 bg-white px-4 py-2 text-xs font-semibold text-[#6B4A62] hover:bg-pink-50 hover:text-pink-800 transition-colors"
        >
          <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Sign Out Instead</span>
        </button>
      </div>
    </div>
  );
}
