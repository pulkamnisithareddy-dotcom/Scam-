import crypto from 'crypto';
import net from 'net';

// Session signing secret: use env var if provided, else cryptographically strong in-memory random bytes
const SESSION_SECRET = process.env.SESSION_SECRET?.trim() || crypto.randomBytes(32).toString('hex');

export interface TokenPayload {
  userId: string;
  email: string;
  name: string;
  role: 'user' | 'admin';
  sessionId?: string;
  exp: number;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

export function signAuthToken(payload: Omit<TokenPayload, 'exp'>, ttlSeconds = 60 * 60 * 24): string {
  const fullPayload: TokenPayload = {
    ...payload,
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
  };
  const encoded = Buffer.from(JSON.stringify(fullPayload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifyAuthToken(token: string): TokenPayload | null {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  const sigBuf = Buffer.from(sig, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as TokenPayload;
    if (!parsed.exp || parsed.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

/**
 * Masks personal information before persisting scan inputs or tool logs.
 * Never alters URL hostnames needed for security audit explanations.
 */
export function maskPII(input: string): string {
  if (!input) return '';
  let text = input;

  // Mask email addresses (keep first 2 chars + domain)
  text = text.replace(/\b([a-zA-Z0-9._%+-]{1,2})[a-zA-Z0-9._%+-]*@([a-zA-Z0-9.-]+\.[a-zA-Z]{2,})\b/g, '$1***@$2');

  // Mask 16-digit / spaced card numbers
  text = text.replace(/\b(?:\d[ -]?){13,19}\b/g, (match) => {
    const digits = match.replace(/\D/g, '');
    if (digits.length >= 13 && digits.length <= 19) {
      return `****-****-****-${digits.slice(-4)}`;
    }
    return match;
  });

  // Mask 12-digit Aadhaar-like numbers (XXXX XXXX XXXX)
  text = text.replace(/\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g, (match) => {
    const digits = match.replace(/\D/g, '');
    if (digits.length === 12) return `XXXX-XXXX-${digits.slice(-4)}`;
    return match;
  });

  // Mask PAN-like identifiers (ABCDE1234F)
  text = text.replace(/\b[A-Z]{5}\d{4}[A-Z]\b/g, 'XXXXX****X');

  // Mask phone numbers (+91 or 10-digit)
  text = text.replace(/(?:\+?\d{1,3}[\s-]?)?(?:\(?\d{3,5}\)?[\s-]?)?\d{3,5}[\s-]?\d{4,5}\b/g, (match) => {
    const digits = match.replace(/\D/g, '');
    if (digits.length >= 10 && digits.length <= 13) {
      return `******${digits.slice(-4)}`;
    }
    return match;
  });

  // Mask explicit OTP numeric codes mentioned right after "OTP" / "code" / "pin"
  text = text.replace(/\b(otp|code|pin|password|passcode)(\s*(?:is|:|-)?\s*)(\d{4,8})\b/gi, '$1$2[REDACTED]');

  return text;
}

export function extractUrls(text: string): string[] {
  if (!text) return [];
  const matches = text.match(/https?:\/\/[^\s<>()"']+|www\.[^\s<>()"']+/gi) || [];
  const cleaned = matches.map((raw) => raw.replace(/[.,;:!?)]+$/, ''));
  return Array.from(new Set(cleaned)).slice(0, 10);
}

function isPrivateOrBlockedIpv4(ip: string): boolean {
  const parts = ip.split('.').map(Number);
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) return true;
  const [a, b] = parts;
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 169 && b === 254) return true; // link-local & cloud metadata
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT
  if (a >= 224) return true; // multicast/reserved
  return false;
}

function isPrivateOrBlockedIpv6(ip: string): boolean {
  const lower = ip.toLowerCase();
  if (lower === '::1' || lower === '::' || lower.startsWith('fe80:') || lower.startsWith('fc') || lower.startsWith('fd')) {
    return true;
  }
  if (lower.startsWith('::ffff:')) {
    const v4 = lower.slice(7);
    if (net.isIP(v4) === 4) return isPrivateOrBlockedIpv4(v4);
  }
  return false;
}

export interface UrlValidationResult {
  valid: boolean;
  normalizedUrl?: string;
  hostname?: string;
  protocol?: string;
  isIpLiteral: boolean;
  hasCredentials: boolean;
  error?: string;
  rejectionReason?: string;
}

/**
 * Strictly validates URLs without ever issuing a network request to them.
 * Rejects unsafe schemes, private/loopback/metadata IPs, and malformed inputs.
 */
export function validateUrlSafely(rawUrl: string): UrlValidationResult {
  if (!rawUrl || typeof rawUrl !== 'string') {
    return { valid: false, isIpLiteral: false, hasCredentials: false, error: 'URL input is empty or invalid.' };
  }

  let candidate = rawUrl.trim();
  if (candidate.length > 2048) {
    return { valid: false, isIpLiteral: false, hasCredentials: false, error: 'URL exceeds maximum allowed length (2048 characters).' };
  }

  // Block dangerous schemes explicitly before prepending https://
  const lower = candidate.toLowerCase();
  if (/^(javascript|data|vbscript|file|ftp|gopher|dict|ldap|chrome|about|blob):/.test(lower)) {
    return {
      valid: false,
      isIpLiteral: false,
      hasCredentials: false,
      error: 'Unsafe URL scheme rejected. Only http:// and https:// links are allowed.',
      rejectionReason: 'unsafe_scheme',
    };
  }

  if (!/^https?:\/\//i.test(candidate)) {
    if (candidate.includes('://')) {
      return {
        valid: false,
        isIpLiteral: false,
        hasCredentials: false,
        error: 'Unsupported URL scheme rejected. Only http:// and https:// links are allowed.',
        rejectionReason: 'unsafe_scheme',
      };
    }
    candidate = `https://${candidate}`;
  }

  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    return {
      valid: false,
      isIpLiteral: false,
      hasCredentials: false,
      error: 'Malformed URL. Please check the link syntax.',
      rejectionReason: 'malformed',
    };
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return {
      valid: false,
      isIpLiteral: false,
      hasCredentials: false,
      error: 'Only http:// and https:// schemes are permitted.',
      rejectionReason: 'unsafe_scheme',
    };
  }

  const hostname = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (!hostname) {
    return { valid: false, isIpLiteral: false, hasCredentials: false, error: 'URL is missing a valid hostname.', rejectionReason: 'malformed' };
  }

  if (
    hostname === 'localhost' ||
    hostname.endsWith('.localhost') ||
    hostname.endsWith('.local') ||
    hostname.endsWith('.internal')
  ) {
    return {
      valid: false,
      isIpLiteral: false,
      hasCredentials: Boolean(parsed.username || parsed.password),
      error: 'Local or internal hostnames are blocked for security (SSRF prevention).',
      rejectionReason: 'private_host',
    };
  }

  const ipType = net.isIP(hostname);
  if (ipType === 4 && isPrivateOrBlockedIpv4(hostname)) {
    return {
      valid: false,
      isIpLiteral: true,
      hasCredentials: Boolean(parsed.username || parsed.password),
      error: 'Private, loopback, or reserved IPv4 addresses are blocked for security.',
      rejectionReason: 'private_ip',
    };
  }

  if (ipType === 6 && isPrivateOrBlockedIpv6(hostname)) {
    return {
      valid: false,
      isIpLiteral: true,
      hasCredentials: Boolean(parsed.username || parsed.password),
      error: 'Private, loopback, or reserved IPv6 addresses are blocked for security.',
      rejectionReason: 'private_ip',
    };
  }

  if (ipType === 0 && !hostname.includes('.')) {
    return {
      valid: false,
      isIpLiteral: false,
      hasCredentials: Boolean(parsed.username || parsed.password),
      error: 'Hostname must include a valid domain extension (e.g., example.com).',
      rejectionReason: 'malformed',
    };
  }

  return {
    valid: true,
    normalizedUrl: parsed.toString(),
    hostname,
    protocol: parsed.protocol,
    isIpLiteral: ipType !== 0,
    hasCredentials: Boolean(parsed.username || parsed.password),
  };
}

/**
 * Neutralizes potential prompt injection attempts by isolating untrusted user input
 * inside clear structural delimiters with explicit non-instruction framing.
 */
export function wrapUntrustedContent(label: string, content: string): string {
  const sanitized = content.replace(/<\/?UNTRUSTED_DATA[^>]*>/gi, '[delimiter-stripped]');
  return `<UNTRUSTED_DATA source="${label}">\n${sanitized}\n</UNTRUSTED_DATA>`;
}

export function sanitizeCsvCell(value: unknown): string {
  const str = String(value ?? '');
  const trimmed = str.replace(/\r?\n/g, ' ');
  const neutralized = /^[=+\-@\t\r]/.test(trimmed) ? `'${trimmed}` : trimmed;
  return `"${neutralized.replace(/"/g, '""')}"`;
}

export function generateId(prefix: string): string {
  return `${prefix}_${crypto.randomBytes(8).toString('hex')}`;
}
