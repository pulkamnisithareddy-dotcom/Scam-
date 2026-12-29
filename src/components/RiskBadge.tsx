import { AlertTriangle, CheckCircle2, HelpCircle, ShieldAlert } from 'lucide-react';
import type { Language, RiskLevel } from '../types';
import { TRANSLATIONS } from '../i18n/translations';

interface RiskBadgeProps {
  level: RiskLevel;
  score?: number;
  language?: Language;
  compact?: boolean;
}

export function RiskIndicator({ level, score, language = 'en', compact = false }: RiskBadgeProps) {
  const t = TRANSLATIONS[language].risk;
  const config: Record<RiskLevel, { label: string; colorClass: string; Icon: typeof ShieldAlert }> = {
    High: {
      label: t.high,
      colorClass: 'text-rose-300',
      Icon: ShieldAlert,
    },
    Medium: {
      label: t.medium,
      colorClass: 'text-amber-300',
      Icon: AlertTriangle,
    },
    Low: {
      label: t.low,
      colorClass: 'text-emerald-300',
      Icon: CheckCircle2,
    },
    Unverified: {
      label: t.unverified,
      colorClass: 'text-purple-200',
      Icon: HelpCircle,
    },
  };

  const { label, colorClass, Icon } = config[level] ?? config.Unverified;

  return (
    <span className={`inline-flex items-center gap-1.5 font-semibold whitespace-nowrap shrink-0 ${compact ? 'text-xs' : 'text-sm'} ${colorClass}`}>
      <Icon className={compact ? 'h-3.5 w-3.5' : 'h-4 w-4'} aria-hidden="true" />
      <span>{label}</span>
      {typeof score === 'number' && (
        <span className="font-mono tabular-nums text-[#94A3B8] font-normal">
          · {score}/100
        </span>
      )}
    </span>
  );
}
