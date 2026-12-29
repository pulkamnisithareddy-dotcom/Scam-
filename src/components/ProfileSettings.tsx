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
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#2D1628]">Profile &amp; Settings</h1>
        <p className="mt-1.5 text-sm text-[#6B4A62]">Manage your account preferences and view connected service availability.</p>
      </div>

      <form onSubmit={handleSave} className="rounded-2xl border border-pink-200 bg-white p-6 space-y-5">
        <div className="flex items-center gap-4 pb-5 border-b border-pink-100">
          <img
            src="/src/assets/images/analyst_avatar_1798440840359.jpg"
            alt={user.name}
            referrerPolicy="no-referrer"
            className="h-14 w-14 rounded-full object-cover border border-pink-200"
          />
          <div>
            <div className="font-display text-base font-semibold text-[#2D1628]">{user.name}</div>
            <div className="text-xs text-[#6B4A62]">
              <span>{user.email}</span>
              <span aria-hidden="true"> · </span>
              <span className="capitalize font-semibold text-purple-700">{user.role}</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="prof-name" className="block text-xs font-semibold text-[#4A2B42]">Display Name</label>
            <input
              id="prof-name"
              type="text"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-pink-200 bg-[#FFF8FB] px-3.5 py-2.5 text-sm text-[#2D1628] focus:border-pink-500 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="prof-lang" className="block text-xs font-semibold text-[#4A2B42]">Preferred Language</label>
            <select
              id="prof-lang"
              value={lang}
              onChange={(e) => setLang(e.target.value as Language)}
              className="mt-1.5 w-full rounded-lg border border-pink-200 bg-[#FFF8FB] px-3.5 py-2.5 text-sm text-[#2D1628] focus:border-pink-500 focus:outline-none"
            >
              <option value="en">English</option>
              <option value="te">తెలుగు (Telugu)</option>
            </select>
          </div>
        </div>

        {error && <div className="text-xs text-rose-700">{error}</div>}
        {saved && (
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            <span>Profile preferences saved.</span>
          </div>
        )}

        <div className="pt-2">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-lg bg-pink-600 px-5 py-2 text-sm font-semibold text-white hover:bg-pink-700 disabled:opacity-60 transition-colors"
          >
            {saving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            <span>Save Changes</span>
          </button>
        </div>
      </form>

      <div className="rounded-xl border border-pink-200 bg-white p-6">
        <h2 className="font-display text-base font-semibold text-[#2D1628]">Runtime Integration Overview</h2>
        <div className="mt-4 divide-y divide-pink-100 text-sm">
          <div className="py-3 flex items-center justify-between gap-4">
            <span className="text-[#4A2B42]">Gemini AI Agent (server-side)</span>
            <span className={meta?.geminiConfigured ? 'text-emerald-700 text-xs font-semibold' : 'text-amber-700 text-xs font-semibold'}>
              {meta?.geminiConfigured ? 'Configured' : 'Not configured (MCP rule mode active)'}
            </span>
          </div>
          <div className="py-3 flex items-center justify-between gap-4">
            <span className="text-[#4A2B42]">External URL Reputation Provider</span>
            <span className={meta?.reputationProviderConfigured ? 'text-emerald-700 text-xs font-semibold' : 'text-amber-700 text-xs font-semibold'}>
              {meta?.reputationProviderConfigured ? meta.reputationProviderName : 'Not configured (checks labeled Unverified)'}
            </span>
          </div>
          <div className="py-3 flex items-center justify-between gap-4">
            <span className="text-[#4A2B42]">Risk Thresholds</span>
            <span className="font-mono text-xs text-purple-700 font-medium tabular-nums">
              Low 0–{meta?.riskThresholds.lowMax ?? 29} · Med 30–{meta?.riskThresholds.mediumMax ?? 69} · High {meta?.riskThresholds.highMin ?? 70}–100
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
