import { useState, type FormEvent } from 'react';
import { CheckCircle2, Loader2 } from 'lucide-react';
import type { Language, RuntimeMeta, UserProfile } from '../types';
import { apiRequest } from '../utils/api';

interface ProfileSettingsProps {
  user: UserProfile;
  meta: RuntimeMeta | null;
  language: Language;
  onUserUpdated: (user: UserProfile) => void;
  onLanguageChange: (lang: Language) => void;
}

export function ProfileSettings({ user, meta, language, onUserUpdated, onLanguageChange }: ProfileSettingsProps) {
  const [name, setName] = useState(user.name);
  const [lang, setLang] = useState<Language>(language);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    setError('');
    try {
      const res = await apiRequest<{ user: UserProfile }>('/api/profile', {
        method: 'PATCH',
        body: JSON.stringify({ name, preferredLanguage: lang }),
      });
      onUserUpdated(res.user);
      onLanguageChange(lang);
      setSaved(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save settings.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F1F5F9]">Profile &amp; Settings</h1>
        <p className="mt-1.5 text-sm text-[#94A3B8]">Manage your account preferences and view connected service availability.</p>
      </div>

      <form onSubmit={handleSave} className="rounded-2xl border border-[#233F6B] bg-[#112440] p-6 space-y-5">
        <div className="flex items-center gap-4 pb-5 border-b border-[#1C3254]">
          <img
            src="/src/assets/images/analyst_avatar_1798440840359.jpg"
            alt={user.name}
            referrerPolicy="no-referrer"
            className="h-14 w-14 rounded-full object-cover border border-[#233F6B]"
          />
          <div>
            <div className="font-display text-base font-semibold text-[#F1F5F9]">{user.name}</div>
            <div className="text-xs text-[#94A3B8]">
              <span>{user.email}</span>
              <span aria-hidden="true"> · </span>
              <span className="capitalize font-semibold text-purple-300">{user.role}</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="prof-name" className="block text-xs font-semibold text-[#CBD5E1]">Display Name</label>
            <input
              id="prof-name"
              type="text"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-[#233F6B] bg-[#0B1930] px-3.5 py-2.5 text-sm text-[#F1F5F9] focus:border-sky-400 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="prof-lang" className="block text-xs font-semibold text-[#CBD5E1]">Preferred Language</label>
            <select
              id="prof-lang"
              value={lang}
              onChange={(e) => setLang(e.target.value as Language)}
              className="mt-1.5 w-full rounded-lg border border-[#233F6B] bg-[#0B1930] px-3.5 py-2.5 text-sm text-[#F1F5F9] focus:border-sky-400 focus:outline-none"
            >
              <option value="en">English</option>
              <option value="te">తెలుగు (Telugu)</option>
            </select>
          </div>
        </div>

        {error && <div className="text-xs text-rose-300">{error}</div>}
        {saved && (
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-300">
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            <span>Profile preferences saved.</span>
          </div>
        )}

        <div className="pt-2">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-lg bg-sky-500 px-5 py-2 text-sm font-semibold text-white hover:bg-sky-400 disabled:opacity-60 transition-colors"
          >
            {saving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            <span>Save Changes</span>
          </button>
        </div>
      </form>

      <div className="rounded-xl border border-[#233F6B] bg-[#112440] p-6">
        <h2 className="font-display text-base font-semibold text-[#F1F5F9]">Runtime Integration Overview</h2>
        <div className="mt-4 divide-y divide-[#1C3254] text-sm">
          <div className="py-3 flex items-center justify-between gap-4">
            <span className="text-[#CBD5E1]">Gemini AI Agent (server-side)</span>
            <span className={meta?.geminiConfigured ? 'text-emerald-300 text-xs font-semibold' : 'text-amber-300 text-xs font-semibold'}>
              {meta?.geminiConfigured ? 'Configured' : 'Not configured (MCP rule mode active)'}
            </span>
          </div>
          <div className="py-3 flex items-center justify-between gap-4">
            <span className="text-[#CBD5E1]">External URL Reputation Provider</span>
            <span className={meta?.reputationProviderConfigured ? 'text-emerald-300 text-xs font-semibold' : 'text-amber-300 text-xs font-semibold'}>
              {meta?.reputationProviderConfigured ? meta.reputationProviderName : 'Not configured (checks labeled Unverified)'}
            </span>
          </div>
          <div className="py-3 flex items-center justify-between gap-4">
            <span className="text-[#CBD5E1]">Risk Thresholds</span>
            <span className="font-mono text-xs text-purple-300 font-medium tabular-nums">
              Low 0–{meta?.riskThresholds.lowMax ?? 29} · Med 30–{meta?.riskThresholds.mediumMax ?? 69} · High {meta?.riskThresholds.highMin ?? 70}–100
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
