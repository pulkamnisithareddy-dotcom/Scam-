import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { CallToolRequestSchema, ListToolsRequestSchema } from '@modelcontextprotocol/sdk/types.js';
import { z } from 'zod';
import { RISK_CONFIG, SUSPICIOUS_TLDS, TRUSTED_BRANDS, URL_SHORTENERS } from '../../config.ts';
import { validateUrlSafely } from '../../security.ts';
import { checkUrlReputationExternal } from '../../services/urlReputation.ts';
import type { SignalCandidate } from './contentServer.ts';

const UrlInput = z.object({
  url: z.string().min(1).max(2048),
});

export interface DomainComparisonEntry {
  submittedDomain: string;
  brand: string;
  officialDomain: string;
  relation: 'official_match' | 'lookalike_warning' | 'unverified_external';
  explanation: string;
}

function levenshtein(a: string, b: string): number {
  const dp: number[][] = Array.from({ length: a.length + 1 }, () => Array(b.length + 1).fill(0));
  for (let i = 0; i <= a.length; i++) dp[i][0] = i;
  for (let j = 0; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  return dp[a.length][b.length];
}

function getBaseDomain(hostname: string): string {
  const parts = hostname.toLowerCase().split('.').filter(Boolean);
  if (parts.length <= 2) return hostname.toLowerCase();
  const secondLast = parts[parts.length - 2];
  const last = parts[parts.length - 1];
  const multiPartTlds = new Set(['co', 'gov', 'org', 'ac', 'net', 'edu']);
  if (last.length === 2 && multiPartTlds.has(secondLast) && parts.length >= 3) {
    return parts.slice(-3).join('.');
  }
  return parts.slice(-2).join('.');
}

export function analyzeDomainStructure(rawUrl: string) {
  const validation = validateUrlSafely(rawUrl);
  const signals: SignalCandidate[] = [];
  const comparisons: DomainComparisonEntry[] = [];

  if (!validation.valid || !validation.hostname || !validation.normalizedUrl) {
    signals.push({
      key: `url_rejected_${validation.rejectionReason || 'invalid'}`,
      toolName: 'domain_analysis_tool',
      category: 'URL Safety Validation',
      severity: validation.rejectionReason === 'malformed' ? 'medium' : 'high',
      title: 'Link was rejected by strict URL safety validation',
      explanation: validation.error || 'Malformed, private, or unsafe URL scheme blocked before analysis.',
      evidence: rawUrl.slice(0, 120),
      weight: validation.rejectionReason === 'malformed' ? 14 : 26,
    });
    return {
      valid: false,
      hostname: '',
      baseDomain: '',
      signals,
      comparisons,
      disclaimer: 'Rejected links are never opened or fetched. These indicators reflect syntax and safety rules only.',
    };
  }

  const parsed = new URL(validation.normalizedUrl);
  const hostname = validation.hostname;
  const baseDomain = getBaseDomain(hostname);
  const labels = hostname.split('.');
  const tld = labels[labels.length - 1] || '';

  if (validation.protocol === 'http:') {
    signals.push({
      key: `insecure_http_${baseDomain}`,
      toolName: 'domain_analysis_tool',
      category: 'Transport Security',
      severity: 'low',
      title: 'Link uses unencrypted HTTP instead of HTTPS',
      explanation: 'Data submitted over HTTP is not encrypted. Avoid entering passwords or personal details on HTTP pages.',
      evidence: validation.normalizedUrl.slice(0, 120),
      weight: RISK_CONFIG.weights.insecureHttp,
    });
  }

  if (validation.isIpLiteral) {
    signals.push({
      key: `ip_literal_${hostname}`,
      toolName: 'domain_analysis_tool',
      category: 'Suspicious Host Structure',
      severity: 'high',
      title: 'URL uses a raw IP address instead of a domain name',
      explanation: 'Public banking and consumer services rarely send users to raw IP addresses. This can obscure the destination owner.',
      evidence: hostname,
      weight: RISK_CONFIG.weights.ipLiteralUrl,
    });
  }

  if (validation.hasCredentials) {
    signals.push({
      key: `embedded_credentials_${baseDomain}`,
      toolName: 'domain_analysis_tool',
      category: 'Deceptive URL Syntax',
      severity: 'high',
      title: 'URL contains embedded "@" user credentials',
      explanation: 'Phishing links sometimes place a trusted brand before "@" so the actual host appears later in the link.',
      evidence: validation.normalizedUrl.replace(/\/\/[^@]+@/, '//[redacted]@'),
      weight: 28,
    });
  }

  if (hostname.includes('xn--')) {
    signals.push({
      key: `punycode_${baseDomain}`,
      toolName: 'domain_analysis_tool',
      category: 'Homograph / Punycode Risk',
      severity: 'high',
      title: 'Domain uses internationalized Punycode encoding (xn--)',
      explanation: 'Punycode domains can visually imitate Latin characters of trusted brands (IDN homograph attacks).',
      evidence: hostname,
      weight: RISK_CONFIG.weights.punycodeDomain,
    });
  }

  if (URL_SHORTENERS.has(baseDomain)) {
    signals.push({
      key: `shortener_${baseDomain}`,
      toolName: 'domain_analysis_tool',
      category: 'Hidden Destination',
      severity: 'medium',
      title: 'URL shortener hides the true destination domain',
      explanation: 'SurakshaNetra never follows shortened links automatically because doing so exposes network telemetry. Verify the sender before clicking.',
      evidence: hostname,
      weight: RISK_CONFIG.weights.urlShortener,
    });
  }

  if (SUSPICIOUS_TLDS.has(tld)) {
    signals.push({
      key: `suspicious_tld_${tld}_${baseDomain}`,
      toolName: 'domain_analysis_tool',
      category: 'Domain Pattern',
      severity: 'medium',
      title: `Domain uses an uncommon high-abuse extension (.${tld})`,
      explanation: `While legitimate sites can exist on .${tld}, low-cost extensions are frequently used in short-lived phishing campaigns. This indicator alone is not proof of fraud.`,
      evidence: baseDomain,
      weight: RISK_CONFIG.weights.suspiciousTld,
    });
  }

  const subdomainDepth = Math.max(0, labels.length - baseDomain.split('.').length);
  if (subdomainDepth >= 2 || (hostname.includes('-') && hostname.split('-').length >= 3)) {
    signals.push({
      key: `suspicious_subdomain_${baseDomain}`,
      toolName: 'domain_analysis_tool',
      category: 'Subdomain Pattern',
      severity: 'medium',
      title: 'Unusual subdomain depth or hyphenated hostname pattern',
      explanation: 'Deeply nested or heavily hyphenated hostnames are sometimes used to push deceptive keywords into the visible part of a link.',
      evidence: hostname,
      weight: RISK_CONFIG.weights.suspiciousSubdomain,
    });
  }

  if (parsed.pathname.includes('%') || /(?:login|verify|kyc|update|secure|account|signin|refund)/i.test(parsed.pathname + parsed.search)) {
    const hasLoginWord = /(?:login|verify|kyc|update|secure|account|signin|refund)/i.test(parsed.pathname);
    if (hasLoginWord && !TRUSTED_BRANDS.some((b) => b.officialDomains.includes(baseDomain))) {
      signals.push({
        key: `path_keyword_${baseDomain}`,
        toolName: 'domain_analysis_tool',
        category: 'Deceptive Path',
        severity: 'low',
        title: 'URL path contains account or verification keywords on an unrecognized domain',
        explanation: 'Words like login, verify, or KYC on an unfamiliar domain warrant extra caution before entering credentials.',
        evidence: parsed.pathname.slice(0, 80),
        weight: RISK_CONFIG.weights.encodedPathTrick,
      });
    }
  }

  // Brand lookalike & comparison analysis
  const normalizedHostLabel = baseDomain.split('.')[0].replace(/0/g, 'o').replace(/1/g, 'l').replace(/3/g, 'e').replace(/5/g, 's');
  let matchedAnyBrand = false;

  for (const ref of TRUSTED_BRANDS) {
    const isOfficial = ref.officialDomains.some((d) => hostname === d || hostname.endsWith(`.${d}`));
    if (isOfficial) {
      matchedAnyBrand = true;
      comparisons.push({
        submittedDomain: hostname,
        brand: ref.brand,
        officialDomain: ref.officialDomains[0],
        relation: 'official_match',
        explanation: `Hostname matches the known official domain pattern (${ref.officialDomains[0]}). Always double-check full link context and HTTPS certificate in your browser.`,
      });
      continue;
    }

    const keywordInHost = ref.keywords.some((kw) => hostname.includes(kw));
    const officialStem = ref.officialDomains[0].split('.')[0];
    const dist = levenshtein(normalizedHostLabel, officialStem);
    const isTyposquat = officialStem.length >= 4 && dist > 0 && dist <= 2;

    if (keywordInHost || isTyposquat) {
      matchedAnyBrand = true;
      comparisons.push({
        submittedDomain: hostname,
        brand: ref.brand,
        officialDomain: ref.officialDomains[0],
        relation: 'lookalike_warning',
        explanation: `Resembles ${ref.brand}, whose known official domain is ${ref.officialDomains[0]}. The submitted base domain (${baseDomain}) does not match.`,
      });
      signals.push({
        key: `lookalike_${ref.officialDomains[0]}_${baseDomain}`,
        toolName: 'domain_analysis_tool',
        category: 'Lookalike / Impersonation',
        severity: 'high',
        title: `Possible lookalike domain resembling ${ref.brand}`,
        explanation: `The domain "${baseDomain}" resembles or includes "${ref.brand}" keywords, but differs from the official domain (${ref.officialDomains[0]}). Structural similarity is a warning sign, not absolute proof of fraud.`,
        evidence: `${hostname} vs ${ref.officialDomains[0]}`,
        weight: RISK_CONFIG.weights.lookalikeDomain,
      });
    }
  }

  if (!matchedAnyBrand) {
    comparisons.push({
      submittedDomain: hostname,
      brand: 'General Web Domain',
      officialDomain: baseDomain,
      relation: 'unverified_external',
      explanation: 'Domain is not in SurakshaNetra’s built-in brand reference catalog. Verify ownership independently before sharing data.',
    });
  }

  return {
    valid: true,
    normalizedUrl: validation.normalizedUrl,
    hostname,
    baseDomain,
    protocol: validation.protocol,
    tld,
    subdomainDepth,
    signals,
    comparisons,
    disclaimer: 'Domain patterns are structural indicators, not definitive proof of fraud or legitimacy. The URL was never opened or visited.',
  };
}

export function createUrlIntelligenceMcpServer(): Server {
  const server = new Server(
    { name: 'surakshanetra-url-server', version: '1.0.0' },
    { capabilities: { tools: {} } }
  );

  server.setRequestHandler(ListToolsRequestSchema, async () => ({
    tools: [
      {
        name: 'url_reputation_tool',
        description:
          'Check a URL against a configured external reputation API (Google Safe Browsing or VirusTotal) without visiting the URL. Rejects unsafe schemes and private IPs, and explicitly reports unavailable if no reputation provider key is configured.',
        inputSchema: {
          type: 'object',
          properties: {
            url: { type: 'string', description: 'URL string to check safely without opening it.' },
          },
          required: ['url'],
        },
      },
      {
        name: 'domain_analysis_tool',
        description:
          'Analyze a URL hostname for lookalike brand names, typosquatting, unusual subdomains, punycode, suspicious TLDs, raw IP literals, and HTTP usage without fetching the destination.',
        inputSchema: {
          type: 'object',
          properties: {
            url: { type: 'string', description: 'URL string whose hostname will be structurally analyzed.' },
          },
          required: ['url'],
        },
      },
    ],
  }));

  server.setRequestHandler(CallToolRequestSchema, async (request) => {
    const { name, arguments: args } = request.params;
    const parsed = UrlInput.safeParse(args);
    if (!parsed.success) {
      return {
        isError: true,
        content: [{ type: 'text', text: JSON.stringify({ error: `Invalid input for ${name}`, details: parsed.error.flatten() }) }],
      };
    }

    if (name === 'url_reputation_tool') {
      const result = await checkUrlReputationExternal(parsed.data.url);
      return { content: [{ type: 'text', text: JSON.stringify(result) }] };
    }

    if (name === 'domain_analysis_tool') {
      const result = analyzeDomainStructure(parsed.data.url);
      return { content: [{ type: 'text', text: JSON.stringify(result) }] };
    }

    return {
      isError: true,
      content: [{ type: 'text', text: JSON.stringify({ error: `Unknown tool: ${name}` }) }],
    };
  });

  return server;
}
