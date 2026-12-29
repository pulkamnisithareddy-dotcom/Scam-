export const RISK_CONFIG = {
  thresholds: {
    lowMax: 29,
    mediumMax: 69,
    highMin: 70,
  },
  weights: {
    credentialRequest: 28,
    otpRequest: 32,
    paymentUrgency: 24,
    threatLanguage: 18,
    urgencyPressure: 14,
    rewardLure: 18,
    accountVerification: 16,
    lookalikeDomain: 30,
    suspiciousSubdomain: 14,
    suspiciousTld: 14,
    ipLiteralUrl: 26,
    urlShortener: 12,
    insecureHttp: 8,
    punycodeDomain: 24,
    encodedPathTrick: 14,
    senderMismatch: 22,
    reputationMalicious: 48,
    reputationSuspicious: 28,
    keywordClusterCap: 28,
    maxScore: 100,
  },
} as const;

export const SUSPICIOUS_TLDS = new Set([
  'xyz',
  'top',
  'click',
  'zip',
  'mov',
  'tk',
  'ml',
  'ga',
  'cf',
  'gq',
  'buzz',
  'rest',
  'support',
  'vip',
  'live',
  'shop',
  'icu',
  'monster',
  'work',
  'info',
  'cc',
  'online',
  'site',
]);

export const URL_SHORTENERS = new Set([
  'bit.ly',
  'tinyurl.com',
  't.co',
  'goo.gl',
  'ow.ly',
  'is.gd',
  'buff.ly',
  'rb.gy',
  'cutt.ly',
  'shorturl.at',
  'tiny.cc',
  'lnkd.in',
]);

export interface TrustedBrandRef {
  brand: string;
  officialDomains: string[];
  keywords: string[];
}

export const TRUSTED_BRANDS: TrustedBrandRef[] = [
  { brand: 'State Bank of India (SBI)', officialDomains: ['sbi.co.in', 'onlinesbi.sbi'], keywords: ['sbi', 'onlinesbi', 'yono'] },
  { brand: 'HDFC Bank', officialDomains: ['hdfcbank.com'], keywords: ['hdfc', 'hdfcbank'] },
  { brand: 'ICICI Bank', officialDomains: ['icicibank.com'], keywords: ['icici', 'icicibank'] },
  { brand: 'Axis Bank', officialDomains: ['axisbank.com'], keywords: ['axisbank', 'axis'] },
  { brand: 'Paytm', officialDomains: ['paytm.com'], keywords: ['paytm'] },
  { brand: 'PhonePe', officialDomains: ['phonepe.com'], keywords: ['phonepe'] },
  { brand: 'Google', officialDomains: ['google.com', 'accounts.google.com', 'mail.google.com'], keywords: ['google', 'gmail', 'g00gle'] },
  { brand: 'Microsoft', officialDomains: ['microsoft.com', 'login.microsoftonline.com', 'outlook.com'], keywords: ['microsoft', 'outlook', 'office365', 'm1crosoft'] },
  { brand: 'Apple', officialDomains: ['apple.com', 'icloud.com'], keywords: ['apple', 'icloud', 'appleid'] },
  { brand: 'Amazon', officialDomains: ['amazon.in', 'amazon.com'], keywords: ['amazon', 'amaz0n'] },
  { brand: 'Income Tax India', officialDomains: ['incometax.gov.in'], keywords: ['incometax', 'itr', 'refund'] },
  { brand: 'UIDAI / Aadhaar', officialDomains: ['uidai.gov.in', 'myaadhaar.uidai.gov.in'], keywords: ['aadhaar', 'uidai'] },
  { brand: 'India Post', officialDomains: ['indiapost.gov.in'], keywords: ['indiapost'] },
  { brand: 'PayPal', officialDomains: ['paypal.com'], keywords: ['paypal', 'paypa1'] },
  { brand: 'WhatsApp', officialDomains: ['whatsapp.com'], keywords: ['whatsapp'] },
  { brand: 'Meta / Instagram', officialDomains: ['instagram.com', 'facebook.com', 'meta.com'], keywords: ['instagram', 'facebook'] },
];

export const REPORTING_CHANNELS = [
  {
    name: 'National Cyber Crime Reporting Portal (India)',
    url: 'https://cybercrime.gov.in',
    phone: '1930',
    description: 'Report financial cyber fraud, phishing SMS, and online impersonation.',
  },
  {
    name: 'Sanchar Saathi — Chakshu (DoT India)',
    url: 'https://sancharsaathi.gov.in',
    phone: '1930',
    description: 'Report suspected fraud calls, SMS, and WhatsApp messages.',
  },
  {
    name: 'CERT-In',
    url: 'https://www.cert-in.org.in',
    phone: '1800-11-4949',
    description: 'Report cybersecurity incidents and phishing infrastructure.',
  },
  {
    name: 'Bank Official Helpline',
    url: '',
    phone: 'Check card back',
    description: 'Use only the official phone number printed on your physical bank card or official app.',
  },
];
