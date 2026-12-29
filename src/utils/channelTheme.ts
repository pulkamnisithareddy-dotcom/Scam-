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
    cardBg: 'bg-emerald-950/55',
    cardBorder: 'border-emerald-500/40 hover:border-emerald-400',
    iconColor: 'text-emerald-400',
    iconBoxBg: 'bg-emerald-500/20 border-emerald-400/40 text-emerald-300',
    labelText: 'text-emerald-300',
    buttonBg: 'bg-emerald-600 hover:bg-emerald-500',
    inputBorder: 'border-emerald-500/35',
    focusBorder: 'focus:border-emerald-400',
    softTint: 'bg-[#0B1930]',
    chipClass: 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40',
    barColor: '#10B981',
  },
  sms: {
    id: 'sms',
    label: 'SMS & Text Protection',
    shortLabel: 'SMS / Text',
    Icon: MessageSquareText,
    cardBg: 'bg-rose-950/55',
    cardBorder: 'border-rose-500/40 hover:border-rose-400',
    iconColor: 'text-rose-400',
    iconBoxBg: 'bg-rose-500/20 border-rose-400/40 text-rose-300',
    labelText: 'text-rose-300',
    buttonBg: 'bg-rose-600 hover:bg-rose-500',
    inputBorder: 'border-rose-500/35',
    focusBorder: 'focus:border-rose-400',
    softTint: 'bg-[#0B1930]',
    chipClass: 'bg-rose-500/20 text-rose-300 border border-rose-400/40',
    barColor: '#F43F5E',
  },
  email: {
    id: 'email',
    label: 'Email Protection',
    shortLabel: 'Email',
    Icon: Mail,
    cardBg: 'bg-violet-950/55',
    cardBorder: 'border-violet-500/40 hover:border-violet-400',
    iconColor: 'text-violet-400',
    iconBoxBg: 'bg-violet-500/20 border-violet-400/40 text-violet-300',
    labelText: 'text-violet-300',
    buttonBg: 'bg-violet-600 hover:bg-violet-500',
    inputBorder: 'border-violet-500/35',
    focusBorder: 'focus:border-violet-400',
    softTint: 'bg-[#0B1930]',
    chipClass: 'bg-violet-500/20 text-violet-300 border border-violet-400/40',
    barColor: '#8B5CF6',
  },
  call: {
    id: 'call',
    label: 'Call & UPI Protection',
    shortLabel: 'Call / UPI',
    Icon: PhoneCall,
    cardBg: 'bg-sky-950/55',
    cardBorder: 'border-sky-500/40 hover:border-sky-400',
    iconColor: 'text-sky-400',
    iconBoxBg: 'bg-sky-500/20 border-sky-400/40 text-sky-300',
    labelText: 'text-sky-300',
    buttonBg: 'bg-sky-600 hover:bg-sky-500',
    inputBorder: 'border-sky-500/35',
    focusBorder: 'focus:border-sky-400',
    softTint: 'bg-[#0B1930]',
    chipClass: 'bg-sky-500/20 text-sky-300 border border-sky-400/40',
    barColor: '#38BDF8',
  },
  url: {
    id: 'url',
    label: 'URL & Link Protection',
    shortLabel: 'Link / URL',
    Icon: Link2,
    cardBg: 'bg-teal-950/55',
    cardBorder: 'border-teal-500/40 hover:border-teal-400',
    iconColor: 'text-teal-400',
    iconBoxBg: 'bg-teal-500/20 border-teal-400/40 text-teal-300',
    labelText: 'text-teal-300',
    buttonBg: 'bg-teal-600 hover:bg-teal-500',
    inputBorder: 'border-teal-500/35',
    focusBorder: 'focus:border-teal-400',
    softTint: 'bg-[#0B1930]',
    chipClass: 'bg-teal-500/20 text-teal-300 border border-teal-400/40',
    barColor: '#14B8A6',
  },
  screenshot: {
    id: 'screenshot',
    label: 'Screenshot & OCR',
    shortLabel: 'Screenshot',
    Icon: ScanLine,
    cardBg: 'bg-amber-950/50',
    cardBorder: 'border-amber-500/40 hover:border-amber-400',
    iconColor: 'text-amber-400',
    iconBoxBg: 'bg-amber-500/20 border-amber-400/40 text-amber-300',
    labelText: 'text-amber-300',
    buttonBg: 'bg-amber-600 hover:bg-amber-500',
    inputBorder: 'border-amber-500/35',
    focusBorder: 'focus:border-amber-400',
    softTint: 'bg-[#0B1930]',
    chipClass: 'bg-amber-500/20 text-amber-300 border border-amber-400/40',
    barColor: '#F59E0B',
  },
  qr: {
    id: 'qr',
    label: 'QR Code Protection',
    shortLabel: 'QR Code',
    Icon: QrCode,
    cardBg: 'bg-orange-950/50',
    cardBorder: 'border-orange-500/40 hover:border-orange-400',
    iconColor: 'text-orange-400',
    iconBoxBg: 'bg-orange-500/20 border-orange-400/40 text-orange-300',
    labelText: 'text-orange-300',
    buttonBg: 'bg-orange-600 hover:bg-orange-500',
    inputBorder: 'border-orange-500/35',
    focusBorder: 'focus:border-orange-400',
    softTint: 'bg-[#0B1930]',
    chipClass: 'bg-orange-500/20 text-orange-300 border border-orange-400/40',
    barColor: '#FB923C',
  },
};

export function getChannelStyle(type: string): ChannelStyle {
  if (type in CHANNEL_STYLES) {
    return CHANNEL_STYLES[type as ScanInputType];
  }
  return CHANNEL_STYLES.sms;
}
