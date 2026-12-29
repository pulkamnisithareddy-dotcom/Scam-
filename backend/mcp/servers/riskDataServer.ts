import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { CallToolRequestSchema, ListToolsRequestSchema } from '@modelcontextprotocol/sdk/types.js';
import { z } from 'zod';
import { REPORTING_CHANNELS, RISK_CONFIG } from '../../config.ts';
import { db, type RiskLevel, type ScanInputType } from '../../db.ts';
import type { SignalCandidate } from './contentServer.ts';

const SignalSchema = z.object({
  key: z.string(),
  toolName: z.string(),
  category: z.string(),
  severity: z.enum(['low', 'medium', 'high']),
  title: z.string(),
  explanation: z.string(),
  evidence: z.string(),
  weight: z.number(),
});

const RiskAssessmentInput = z.object({
  signals: z.array(SignalSchema),
  reputationStatus: z.enum(['clean', 'suspicious', 'malicious', 'unavailable', 'rejected', 'not_applicable']).optional(),
  hasUrls: z.boolean().optional(),
  failedTools: z.array(z.string()).optional(),
});

const SafetyRecInput = z.object({
  riskLevel: z.enum(['Low', 'Medium', 'High', 'Unverified']),
  signals: z.array(SignalSchema).optional(),
  hasUrls: z.boolean().optional(),
  channel: z.enum(['sms', 'whatsapp', 'email', 'call', 'url', 'screenshot', 'qr']).optional(),
});

const ScanHistoryInput = z.object({
  userId: z.string().min(1),
  limit: z.number().int().min(1).max(100).optional(),
});

const SaveScanInput = z.object({
  userId: z.string().min(1),
  inputType: z.enum(['sms', 'whatsapp', 'email', 'call', 'url', 'screenshot', 'qr']),
  rawInput: z.string().min(1),
  senderInfo: z.string().optional(),
  subjectInfo: z.string().optional(),
  extractedUrls: z.array(z.string()),
  riskScore: z.number().min(0).max(100),
  riskLevel: z.enum(['Low', 'Medium', 'High', 'Unverified']),
  verificationStatus: z.enum(['verified', 'partial', 'unverified']),
  summary: z.string(),
  recommendations: z.array(z.string()),
  domainComparison: z.array(z.unknown()),
  mcpTrace: z.array(z.unknown()),
  signals: z.array(SignalSchema),
});

export function calculateRiskAssessment(
  rawSignals: SignalCandidate[],
  reputationStatus: string = 'not_applicable',
  hasUrls: boolean = false,
  failedTools: string[] = []
) {
  // Deduplicate signals by key so duplicate patterns are never double-counted
  const deduped = new Map<string, SignalCandidate>();
  for (const sig of rawSignals) {
    const existing = deduped.get(sig.key);
    if (!existing || sig.weight > existing.weight) {
      deduped.set(sig.key, sig);
    }
  }

  const uniqueSignals = Array.from(deduped.values());
  let keywordSubtotal = 0;
  let score = 0;

  for (const sig of uniqueSignals) {
    if (sig.toolName === 'phishing_keyword_tool') {
      const remaining = Math.max(0, RISK_CONFIG.weights.keywordClusterCap - keywordSubtotal);
      const contribution = Math.min(sig.weight, remaining);
      keywordSubtotal += contribution;
      score += contribution;
    } else {
      score += sig.weight;
    }
  }

  if (reputationStatus === 'malicious') {
    score = Math.max(score, 85);
    score += 10;
  } else if (reputationStatus === 'suspicious') {
    score = Math.max(score, 55);
  }

  score = Math.max(0, Math.min(RISK_CONFIG.weights.maxScore, Math.round(score)));

  let riskLevel: RiskLevel;
  if (score >= RISK_CONFIG.thresholds.highMin) {
    riskLevel = 'High';
  } else if (score > RISK_CONFIG.thresholds.lowMax) {
    riskLevel = 'Medium';
  } else {
    riskLevel = 'Low';
  }

  const missingReputation = hasUrls && reputationStatus === 'unavailable';
  const hasToolFailures = failedTools.length > 0;
  const verificationStatus: 'verified' | 'partial' | 'unverified' =
    hasToolFailures
      ? 'unverified'
      : missingReputation
      ? 'partial'
      : 'verified';

  // Critical safety rule: if core analysis tools failed and score is low, mark as Unverified (never imply safety!)
  if (hasToolFailures && riskLevel === 'Low') {
    riskLevel = 'Unverified';
  } else if (missingReputation && riskLevel === 'Low' && uniqueSignals.length === 0) {
    riskLevel = 'Unverified';
  }

  const rationaleParts: string[] = [];
  if (uniqueSignals.length > 0) {
    rationaleParts.push(`Combined ${uniqueSignals.length} unique evidence signal(s) with duplicate suppression (score: ${score}/100).`);
  } else {
    rationaleParts.push('No strong phishing or scam patterns were detected in the automated checks (score: 0/100).');
  }

  if (reputationStatus === 'unavailable' && hasUrls) {
    rationaleParts.push('External URL reputation lookup could not be completed because no reputation provider key is configured or the provider was unreachable. Missing evidence does not prove a link is safe.');
  } else if (reputationStatus === 'malicious') {
    rationaleParts.push('External reputation provider flagged this URL as malicious.');
  }

  if (hasToolFailures) {
    rationaleParts.push(`One or more MCP security tools failed or were disconnected (${failedTools.join(', ')}). Results are incomplete.`);
  }

  rationaleParts.push('Automated risk scores are advisory only and never guarantee safety.');

  return {
    riskScore: score,
    riskLevel,
    verificationStatus,
    signalCount: uniqueSignals.length,
    signals: uniqueSignals.sort((a, b) => b.weight - a.weight),
    rationale: rationaleParts.join(' '),
  };
}

export function buildSafetyRecommendations(
  riskLevel: RiskLevel,
  signals: SignalCandidate[] = [],
  hasUrls = false,
  channel?: string
): {
  recommendations: string[];
  reportingChannels: typeof REPORTING_CHANNELS;
} {
  const recs: string[] = [];
  const categories = new Set(signals.map((s) => s.category));

  if (riskLevel === 'High') {
    recs.push('Do not click any links, download attachments, or reply to this sender.');
    recs.push('Do not share OTPs, passwords, PINs, CVVs, or Aadhaar/PAN details.');
    recs.push('If you already clicked a link or shared credentials, immediately change passwords and contact your bank via its official helpline.');
    recs.push('Block and report the sender and submit a complaint on cybercrime.gov.in (or dial 1930 in India for financial fraud).');
  } else if (riskLevel === 'Medium') {
    recs.push('Pause before responding or opening any link contained in this message.');
    recs.push('Verify the request independently using the organization’s official mobile app or website typed manually in your browser.');
    recs.push('Never install remote-access apps (such as AnyDesk or TeamViewer) requested by unsolicited messages.');
  } else if (riskLevel === 'Unverified') {
    recs.push('Important automated checks could not be completed — treat this item with caution until independently verified.');
    recs.push('Avoid opening embedded links or entering personal details until you confirm the sender through an official channel.');
  } else {
    recs.push('No high-risk signals matched our checks, but automated analysis cannot guarantee safety.');
    recs.push('Double-check the sender identity and exact domain spelling before entering passwords or approving payments.');
  }

  if (channel === 'whatsapp' || categories.has('WhatsApp APK / Malware Lure') || categories.has('WhatsApp Account Takeover')) {
    recs.push('WhatsApp protection: Block & Report the chat inside WhatsApp, turn on Two-Step Verification (Settings → Account), and never open .apk files sent over chat.');
  }
  if (channel === 'email' || categories.has('Risky Email Attachment') || categories.has('Reply-To Mismatch')) {
    recs.push('Email protection: Mark the email as Phishing/Spam, check the true sender & Reply-To headers, and never open unexpected .zip, .exe, .html, or macro attachments.');
  }
  if (channel === 'call' || categories.has('Digital Arrest / Courier Scam') || categories.has('UPI Collect / Refund Scam')) {
    recs.push('Call & UPI protection: Hang up immediately on threats of "digital arrest" or parcel seizures, and never enter your UPI PIN to receive money or refunds.');
  }

  if (categories.has('OTP / Verification Theft')) {
    recs.push('Remember: no legitimate bank or government staff will ever ask for your OTP over phone, SMS, or WhatsApp.');
  }
  if (hasUrls) {
    recs.push('Hover or inspect link hostnames carefully before visiting, and prefer navigating manually via official bookmarks.');
  }

  return {
    recommendations: recs,
    reportingChannels: REPORTING_CHANNELS,
  };
}

export function createRiskDataMcpServer(): Server {
  const server = new Server(
    { name: 'surakshanetra-risk-data-server', version: '1.0.0' },
    { capabilities: { tools: {} } }
  );

  server.setRequestHandler(ListToolsRequestSchema, async () => ({
    tools: [
      {
        name: 'risk_assessment_tool',
        description:
          'Combine deduplicated security signals and reputation verification status into an explainable 0-100 risk score and classification (Low, Medium, High, or Unverified).',
        inputSchema: {
          type: 'object',
          properties: {
            signals: { type: 'array', description: 'List of structured warning signals from prior MCP tools.' },
            reputationStatus: { type: 'string', description: 'Status returned by url_reputation_tool.' },
            hasUrls: { type: 'boolean', description: 'Whether the submission contained URLs.' },
            failedTools: { type: 'array', items: { type: 'string' }, description: 'Names of tools that failed or timed out.' },
          },
          required: ['signals'],
        },
      },
      {
        name: 'safety_recommendation_tool',
        description:
          'Generate concrete safety actions and official reporting channels tailored to the risk level and detected signals.',
        inputSchema: {
          type: 'object',
          properties: {
            riskLevel: { type: 'string', enum: ['Low', 'Medium', 'High', 'Unverified'] },
            signals: { type: 'array', description: 'Detected warning signals.' },
            hasUrls: { type: 'boolean' },
            channel: { type: 'string', enum: ['sms', 'whatsapp', 'email', 'call', 'url', 'screenshot', 'qr'] },
          },
          required: ['riskLevel'],
        },
      },
      {
        name: 'scan_history_tool',
        description: 'Securely retrieve previous masked scan records scoped strictly to the authenticated user_id.',
        inputSchema: {
          type: 'object',
          properties: {
            userId: { type: 'string', description: 'Authenticated user identifier.' },
            limit: { type: 'number', description: 'Maximum number of records to return (1-100).' },
          },
          required: ['userId'],
        },
      },
      {
        name: 'save_scan_tool',
        description: 'Persist a completed scan report to SQLite with personal information masked before storage.',
        inputSchema: {
          type: 'object',
          properties: {
            userId: { type: 'string' },
            inputType: { type: 'string', enum: ['sms', 'whatsapp', 'email', 'call', 'url', 'screenshot', 'qr'] },
            rawInput: { type: 'string' },
            senderInfo: { type: 'string' },
            subjectInfo: { type: 'string' },
            extractedUrls: { type: 'array', items: { type: 'string' } },
            riskScore: { type: 'number' },
            riskLevel: { type: 'string', enum: ['Low', 'Medium', 'High', 'Unverified'] },
            verificationStatus: { type: 'string', enum: ['verified', 'partial', 'unverified'] },
            summary: { type: 'string' },
            recommendations: { type: 'array', items: { type: 'string' } },
            domainComparison: { type: 'array' },
            mcpTrace: { type: 'array' },
            signals: { type: 'array' },
          },
          required: ['userId', 'inputType', 'rawInput', 'extractedUrls', 'riskScore', 'riskLevel', 'verificationStatus', 'summary', 'recommendations', 'domainComparison', 'mcpTrace', 'signals'],
        },
      },
    ],
  }));

  server.setRequestHandler(CallToolRequestSchema, async (request) => {
    const { name, arguments: args } = request.params;

    if (name === 'risk_assessment_tool') {
      const parsed = RiskAssessmentInput.safeParse(args);
      if (!parsed.success) {
        return { isError: true, content: [{ type: 'text', text: JSON.stringify({ error: 'Invalid input for risk_assessment_tool', details: parsed.error.flatten() }) }] };
      }
      const result = calculateRiskAssessment(
        parsed.data.signals,
        parsed.data.reputationStatus,
        parsed.data.hasUrls,
        parsed.data.failedTools
      );
      return { content: [{ type: 'text', text: JSON.stringify(result) }] };
    }

    if (name === 'safety_recommendation_tool') {
      const parsed = SafetyRecInput.safeParse(args);
      if (!parsed.success) {
        return { isError: true, content: [{ type: 'text', text: JSON.stringify({ error: 'Invalid input for safety_recommendation_tool' }) }] };
      }
      const result = buildSafetyRecommendations(
        parsed.data.riskLevel,
        parsed.data.signals ?? [],
        parsed.data.hasUrls ?? false,
        parsed.data.channel
      );
      return { content: [{ type: 'text', text: JSON.stringify(result) }] };
    }

    if (name === 'scan_history_tool') {
      const parsed = ScanHistoryInput.safeParse(args);
      if (!parsed.success) {
        return { isError: true, content: [{ type: 'text', text: JSON.stringify({ error: 'Invalid input for scan_history_tool' }) }] };
      }
      const scans = db.getScansForUser(parsed.data.userId, { limit: parsed.data.limit ?? 20 });
      return { content: [{ type: 'text', text: JSON.stringify({ count: scans.length, scans }) }] };
    }

    if (name === 'save_scan_tool') {
      const parsed = SaveScanInput.safeParse(args);
      if (!parsed.success) {
        return { isError: true, content: [{ type: 'text', text: JSON.stringify({ error: 'Invalid input for save_scan_tool', details: parsed.error.flatten() }) }] };
      }
      const saved = db.saveScan({
        userId: parsed.data.userId,
        inputType: parsed.data.inputType as ScanInputType,
        rawInput: parsed.data.rawInput,
        senderInfo: parsed.data.senderInfo,
        subjectInfo: parsed.data.subjectInfo,
        extractedUrls: parsed.data.extractedUrls,
        riskScore: parsed.data.riskScore,
        riskLevel: parsed.data.riskLevel,
        verificationStatus: parsed.data.verificationStatus,
        summary: parsed.data.summary,
        recommendations: parsed.data.recommendations,
        domainComparison: parsed.data.domainComparison,
        mcpTrace: parsed.data.mcpTrace,
        signals: parsed.data.signals,
      });
      return { content: [{ type: 'text', text: JSON.stringify(saved) }] };
    }

    return {
      isError: true,
      content: [{ type: 'text', text: JSON.stringify({ error: `Unknown tool: ${name}` }) }],
    };
  });

  return server;
}
