import { validateUrlSafely } from '../security.ts';

export interface UrlReputationResult {
  url: string;
  validUrl: boolean;
  provider: string;
  status: 'clean' | 'suspicious' | 'malicious' | 'unavailable' | 'rejected';
  verified: boolean;
  threatTypes: string[];
  details: string;
  checkedAt: string;
}

/**
 * Checks a submitted URL against a configured external reputation API
 * (Google Safe Browsing v4 or VirusTotal v3) WITHOUT ever visiting or fetching the target URL.
 * When no API key is configured, explicitly returns status: 'unavailable' and verified: false
 * so downstream risk scoring never treats missing evidence as proof of safety.
 */
export async function checkUrlReputationExternal(rawUrl: string): Promise<UrlReputationResult> {
  const checkedAt = new Date().toISOString();
  const validation = validateUrlSafely(rawUrl);

  if (!validation.valid || !validation.normalizedUrl) {
    return {
      url: rawUrl,
      validUrl: false,
      provider: 'input_validator',
      status: 'rejected',
      verified: false,
      threatTypes: [validation.rejectionReason || 'invalid_url'],
      details: validation.error || 'URL failed strict safety validation.',
      checkedAt,
    };
  }

  const safeBrowsingKey = process.env.GOOGLE_SAFE_BROWSING_API_KEY?.trim();
  const virusTotalKey = process.env.VIRUSTOTAL_API_KEY?.trim();

  if (safeBrowsingKey) {
    try {
      const endpoint = `https://safebrowsing.googleapis.com/v4/threatMatches:find?key=${encodeURIComponent(safeBrowsingKey)}`;
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 5000);
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          client: { clientId: 'surakshanetra-ai', clientVersion: '1.0.0' },
          threatInfo: {
            threatTypes: ['MALWARE', 'SOCIAL_ENGINEERING', 'UNWANTED_SOFTWARE', 'POTENTIALLY_HARMFUL_APPLICATION'],
            platformTypes: ['ANY_PLATFORM'],
            threatEntryTypes: ['URL'],
            threatEntries: [{ url: validation.normalizedUrl }],
          },
        }),
      });
      clearTimeout(timer);

      if (!response.ok) {
        return {
          url: validation.normalizedUrl,
          validUrl: true,
          provider: 'Google Safe Browsing',
          status: 'unavailable',
          verified: false,
          threatTypes: [],
          details: `Reputation provider returned HTTP ${response.status}. Verification could not be completed.`,
          checkedAt,
        };
      }

      const data = (await response.json()) as { matches?: Array<{ threatType?: string }> };
      const threatTypes = Array.from(new Set((data.matches ?? []).map((m) => m.threatType || 'THREAT')));
      if (threatTypes.length > 0) {
        return {
          url: validation.normalizedUrl,
          validUrl: true,
          provider: 'Google Safe Browsing',
          status: 'malicious',
          verified: true,
          threatTypes,
          details: `Google Safe Browsing reported known threat categories: ${threatTypes.join(', ')}.`,
          checkedAt,
        };
      }

      return {
        url: validation.normalizedUrl,
        validUrl: true,
        provider: 'Google Safe Browsing',
        status: 'clean',
        verified: true,
        threatTypes: [],
        details: 'No active threat matches were returned by Google Safe Browsing at this time. Newly created phishing domains may not yet be listed.',
        checkedAt,
      };
    } catch {
      return {
        url: validation.normalizedUrl,
        validUrl: true,
        provider: 'Google Safe Browsing',
        status: 'unavailable',
        verified: false,
        threatTypes: [],
        details: 'Reputation provider request timed out or failed. Missing evidence does not confirm the link is safe.',
        checkedAt,
      };
    }
  }

  if (virusTotalKey) {
    try {
      const urlId = Buffer.from(validation.normalizedUrl).toString('base64url');
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 5000);
      const response = await fetch(`https://www.virustotal.com/api/v3/urls/${urlId}`, {
        method: 'GET',
        headers: { 'x-apikey': virusTotalKey },
        signal: controller.signal,
      });
      clearTimeout(timer);

      if (response.status === 404) {
        return {
          url: validation.normalizedUrl,
          validUrl: true,
          provider: 'VirusTotal',
          status: 'unavailable',
          verified: false,
          threatTypes: [],
          details: 'URL has no cached VirusTotal report. SurakshaNetra never submits or visits private URLs automatically.',
          checkedAt,
        };
      }
      if (!response.ok) {
        return {
          url: validation.normalizedUrl,
          validUrl: true,
          provider: 'VirusTotal',
          status: 'unavailable',
          verified: false,
          threatTypes: [],
          details: `VirusTotal returned HTTP ${response.status}. Verification could not be completed.`,
          checkedAt,
        };
      }

      const data = (await response.json()) as {
        data?: { attributes?: { last_analysis_stats?: { malicious?: number; suspicious?: number } } };
      };
      const stats = data.data?.attributes?.last_analysis_stats ?? {};
      const maliciousCount = stats.malicious ?? 0;
      const suspiciousCount = stats.suspicious ?? 0;

      if (maliciousCount > 0) {
        return {
          url: validation.normalizedUrl,
          validUrl: true,
          provider: 'VirusTotal',
          status: 'malicious',
          verified: true,
          threatTypes: ['MALICIOUS_URL'],
          details: `VirusTotal cached analysis flagged this URL as malicious by ${maliciousCount} security engine(s).`,
          checkedAt,
        };
      }
      if (suspiciousCount > 0) {
        return {
          url: validation.normalizedUrl,
          validUrl: true,
          provider: 'VirusTotal',
          status: 'suspicious',
          verified: true,
          threatTypes: ['SUSPICIOUS_URL'],
          details: `VirusTotal cached analysis flagged this URL as suspicious by ${suspiciousCount} security engine(s).`,
          checkedAt,
        };
      }
      return {
        url: validation.normalizedUrl,
        validUrl: true,
        provider: 'VirusTotal',
        status: 'clean',
        verified: true,
        threatTypes: [],
        details: 'No cached malicious or suspicious verdicts in VirusTotal. Automated checks do not guarantee safety.',
        checkedAt,
      };
    } catch {
      return {
        url: validation.normalizedUrl,
        validUrl: true,
        provider: 'VirusTotal',
        status: 'unavailable',
        verified: false,
        threatTypes: [],
        details: 'VirusTotal request failed or timed out. Missing evidence does not prove the URL is safe.',
        checkedAt,
      };
    }
  }

  return {
    url: validation.normalizedUrl,
    validUrl: true,
    provider: 'unconfigured',
    status: 'unavailable',
    verified: false,
    threatTypes: [],
    details: 'No external URL reputation provider key (GOOGLE_SAFE_BROWSING_API_KEY or VIRUSTOTAL_API_KEY) is configured. Domain structure was analyzed locally without visiting the destination.',
    checkedAt,
  };
}
