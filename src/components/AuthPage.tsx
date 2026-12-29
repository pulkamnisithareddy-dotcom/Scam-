import { useState, type FormEvent } from 'react';
import { ArrowLeft, Loader2, ShieldCheck } from 'lucide-react';
import type { Language, RuntimeMeta, UserProfile } from '../types';
import { apiRequest, setAuthToken } from '../utils/api';

interface AuthPageProps {
  initialMode: 'login' | 'register' | 'admin-claim';
  language: Language;
  meta: RuntimeMeta | null;
  onBack: () => void;
  onAuthenticated: (user: UserProfile) => void;
}

export function AuthPage({ initialMode, language, meta, onBack, onAuthenticated }: AuthPageProps) {
  const [mode, setMode] = useState<'login' | 'register' | 'admin-claim'>(
    initialMode === 'admin-claim' && meta?.adminClaimAvailable ? 'admin-claim' : initialMode === 'register' ? 'register' : 'login'
  );
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const endpoint =
        mode === 'login' ? '/api/auth/login' : mode === 'admin-claim' ? '/api/auth/claim-admin' : '/api/auth/register';
      const payload =
        mode === 'login'
          ? { email, password }
          : { name, email, password, preferredLanguage: language };
      const res = await apiRequest<{ token: string; user: UserProfile }>(endpoint, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setAuthToken(res.token);
      onAuthenticated(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#0A1628] text-[#F1F5F9] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-[#233F6B] bg-[#112440] p-8 shadow-sm">
        <button
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#94A3B8] hover:text-sky-300 transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back to overview</span>
        </button>

        <div className="mt-6 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#233F6B] bg-sky-500/20 text-sky-300">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h1 className="font-display text-xl font-bold text-[#F1F5F9]">
              {mode === 'login' ? 'Sign in to SurakshaNetra' : mode === 'admin-claim' ? 'First-Run Admin Setup' : 'Create your account'}
            </h1>
            <p className="text-xs text-[#94A3B8]">
              {mode === 'admin-claim'
                ? 'One-time setup to claim the local administrator role and lock setup.'
                : 'Your scan history is masked and scoped strictly to your account.'}
            </p>
          </div>
        </div>

        <div className="mt-6 flex items-center gap-1 rounded-lg border border-[#233F6B] bg-[#0D1E38] p-1">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError('');
            }}
            className={`flex-1 rounded-md py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              mode === 'login' ? 'bg-sky-500 text-white' : 'text-[#94A3B8] hover:text-sky-200'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError('');
            }}
            className={`flex-1 rounded-md py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              mode === 'register' ? 'bg-sky-500 text-white' : 'text-[#94A3B8] hover:text-sky-200'
            }`}
          >
            Register
          </button>
          {meta?.adminClaimAvailable && (
            <button
              type="button"
              onClick={() => {
                setMode('admin-claim');
                setError('');
              }}
              className={`flex-1 rounded-md py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                mode === 'admin-claim' ? 'bg-purple-600 text-white' : 'text-[#94A3B8] hover:text-purple-200'
              }`}
            >
              Admin Setup
            </button>
          )}
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {mode !== 'login' && (
            <div>
              <label htmlFor="auth-name" className="block text-xs font-semibold text-[#CBD5E1]">
                Full Name
              </label>
              <input
                id="auth-name"
                type="text"
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ananya Reddy"
                className="mt-1.5 w-full rounded-lg border border-[#233F6B] bg-[#0B1930] px-3.5 py-2.5 text-sm text-[#F1F5F9] placeholder:text-[#647D9E] focus:border-sky-400 focus:outline-none"
              />
            </div>
          )}

          <div>
            <label htmlFor="auth-email" className="block text-xs font-semibold text-[#CBD5E1]">
              Email Address
            </label>
            <input
              id="auth-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@college.edu"
              className="mt-1.5 w-full rounded-lg border border-[#233F6B] bg-[#0B1930] px-3.5 py-2.5 text-sm text-[#F1F5F9] placeholder:text-[#647D9E] focus:border-sky-400 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="auth-password" className="block text-xs font-semibold text-[#CBD5E1]">
              Password {mode !== 'login' && <span className="text-[#87627E] font-normal">(minimum 8 characters)</span>}
            </label>
            <input
              id="auth-password"
              type="password"
              required
              minLength={mode === 'login' ? 1 : 8}
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="mt-1.5 w-full rounded-lg border border-[#233F6B] bg-[#0B1930] px-3.5 py-2.5 text-sm text-[#F1F5F9] placeholder:text-[#647D9E] focus:border-sky-400 focus:outline-none"
            />
          </div>

          {error && (
            <div role="alert" className="rounded-lg border border-rose-500/45 bg-rose-950/50 px-3.5 py-2.5 text-xs text-rose-200">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-sky-500 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-sky-400 disabled:opacity-60"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            <span>
              {mode === 'login' ? 'Sign In' : mode === 'admin-claim' ? 'Claim Admin & Continue' : 'Create Account'}
            </span>
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-[#94A3B8]">
          Passwords are salted and hashed with scrypt on the server. Session tokens remain in memory only.
        </p>
      </div>
    </div>
  );
}
