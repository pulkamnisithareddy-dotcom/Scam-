import { Link2, Mail, MessageCircle, MessageSquareText, PhoneCall, QrCode, ScanLine } from 'lucide-react';
import type { ScanInputType } from '../types';

export interface ChannelStyle {
  id: ScanInputType;
  label: string;
  shortLabel: string;
  Icon: typeof MessageSquareText;
  cardBg: string;
  cardBorder: string;
  iconColor: string;
  iconBoxBg: string;
  labelText: string;
  buttonBg: string;
  inputBorder: string;
  focusBorder: string;
  softTint: string;
  chipClass: string;
  barColor: string;
}

export const CHANNEL_STYLES: Record<ScanInputType, ChannelStyle> = {
  whatsapp: {
    id: 'whatsapp',
    label: 'WhatsApp Protection',
    shortLabel: 'WhatsApp',
    Icon: MessageCircle,
    cardBg: 'bg-emerald-50',
    cardBorder: 'border-emerald-300 hover:border-emerald-500',
    iconColor: 'text-emerald-600',
    iconBoxBg: 'bg-emerald-100 border-emerald-300 text-emerald-700',
    labelText: 'text-emerald-800',
    buttonBg: 'bg-emerald-600 hover:bg-emerald-700',
    inputBorder: 'border-emerald-200',
    focusBorder: 'focus:border-emerald-500',
    softTint: 'bg-emerald-50/70',
    chipClass: 'bg-emerald-100 text-emerald-800 border border-emerald-300',
    barColor: '#059669',
  },
  sms: {
    id: 'sms',
    label: 'SMS & Text Protection',
    shortLabel: 'SMS / Text',
    Icon: MessageSquareText,
    cardBg: 'bg-rose-50',
    cardBorder: 'border-rose-300 hover:border-rose-500',
    iconColor: 'text-rose-600',
    iconBoxBg: 'bg-rose-100 border-rose-300 text-rose-700',
    labelText: 'text-rose-800',
    buttonBg: 'bg-rose-600 hover:bg-rose-700',
    inputBorder: 'border-rose-200',
    focusBorder: 'focus:border-rose-500',
    softTint: 'bg-rose-50/70',
    chipClass: 'bg-rose-100 text-rose-800 border border-rose-300',
    barColor: '#E11D48',
  },
  email: {
    id: 'email',
    label: 'Email Protection',
    shortLabel: 'Email',
    Icon: Mail,
    cardBg: 'bg-violet-50',
    cardBorder: 'border-violet-300 hover:border-violet-500',
    iconColor: 'text-violet-600',
    iconBoxBg: 'bg-violet-100 border-violet-300 text-violet-700',
    labelText: 'text-violet-800',
    buttonBg: 'bg-violet-600 hover:bg-violet-700',
    inputBorder: 'border-violet-200',
    focusBorder: 'focus:border-violet-500',
    softTint: 'bg-violet-50/70',
    chipClass: 'bg-violet-100 text-violet-800 border border-violet-300',
    barColor: '#7C3AED',
  },
  call: {
    id: 'call',
    label: 'Call & UPI Protection',
    shortLabel: 'Call / UPI',
    Icon: PhoneCall,
    cardBg: 'bg-sky-50',
    cardBorder: 'border-sky-300 hover:border-sky-500',
    iconColor: 'text-sky-600',
    iconBoxBg: 'bg-sky-100 border-sky-300 text-sky-700',
    labelText: 'text-sky-800',
    buttonBg: 'bg-sky-600 hover:bg-sky-700',
    inputBorder: 'border-sky-200',
    focusBorder: 'focus:border-sky-500',
    softTint: 'bg-sky-50/70',
    chipClass: 'bg-sky-100 text-sky-800 border border-sky-300',
    barColor: '#0284C7',
  },
  url: {
    id: 'url',
    label: 'URL & Link Protection',
    shortLabel: 'Link / URL',
    Icon: Link2,
    cardBg: 'bg-teal-50',
    cardBorder: 'border-teal-300 hover:border-teal-500',
    iconColor: 'text-teal-600',
    iconBoxBg: 'bg-teal-100 border-teal-300 text-teal-700',
    labelText: 'text-teal-800',
    buttonBg: 'bg-teal-600 hover:bg-teal-700',
    inputBorder: 'border-teal-200',
    focusBorder: 'focus:border-teal-500',
    softTint: 'bg-teal-50/70',
    chipClass: 'bg-teal-100 text-teal-800 border border-teal-300',
    barColor: '#0D9488',
  },
  screenshot: {
    id: 'screenshot',
    label: 'Screenshot & OCR',
    shortLabel: 'Screenshot',
    Icon: ScanLine,
    cardBg: 'bg-amber-50',
    cardBorder: 'border-amber-300 hover:border-amber-500',
    iconColor: 'text-amber-600',
    iconBoxBg: 'bg-amber-100 border-amber-300 text-amber-700',
    labelText: 'text-amber-800',
    buttonBg: 'bg-amber-600 hover:bg-amber-700',
    inputBorder: 'border-amber-200',
    focusBorder: 'focus:border-amber-500',
    softTint: 'bg-amber-50/70',
    chipClass: 'bg-amber-100 text-amber-800 border border-amber-300',
    barColor: '#D97706',
  },
  qr: {
    id: 'qr',
    label: 'QR Code Protection',
    shortLabel: 'QR Code',
    Icon: QrCode,
    cardBg: 'bg-orange-50',
    cardBorder: 'border-orange-300 hover:border-orange-500',
    iconColor: 'text-orange-600',
    iconBoxBg: 'bg-orange-100 border-orange-300 text-orange-700',
    labelText: 'text-orange-800',
    buttonBg: 'bg-orange-600 hover:bg-orange-700',
    inputBorder: 'border-orange-200',
    focusBorder: 'focus:border-orange-500',
    softTint: 'bg-orange-50/70',
    chipClass: 'bg-orange-100 text-orange-800 border border-orange-300',
    barColor: '#EA580C',
  },
};

export function getChannelStyle(type: string): ChannelStyle {
  if (type in CHANNEL_STYLES) {
    return CHANNEL_STYLES[type as ScanInputType];
  }
  return CHANNEL_STYLES.sms;
}
