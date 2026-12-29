import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { z } from 'zod';
import { REPORTING_CHANNELS, RISK_CONFIG } from './backend/config.ts';
import { db, type ScanInputType } from './backend/db.ts';
import { chatWithSecurityAgent, extractTextFromScreenshot, runSurakshaNetraAgentScan } from './backend/agent/geminiAgent.ts';
import { mcpManager } from './backend/mcp/clientManager.ts';
import { hashPassword, sanitizeCsvCell, signAuthToken, verifyAuthToken, verifyPassword, type TokenPayload } from './backend/security.ts';

interface AuthedRequest extends Request {
  user?: TokenPayload;
}

const app = express();
const PORT = Number(process.env.PORT || 3000);

app.disable('x-powered-by');
app.use(express.json({ limit: '10mb' }));

// Basic security headers (no X-Frame-Options so AI Studio preview iframe works properly)
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// Simple in-memory rate limiter for auth & scan routes
const rateBuckets = new Map<string, { count: number; resetAt: number }>();
function rateLimit(maxRequests: number, windowMs: number) {
  return (req: Request, res: Response, next: NextFunction) => {
    const key = `${req.ip || 'local'}:${req.path}`;
    const now = Date.now();
    const bucket = rateBuckets.get(key);
    if (!bucket || bucket.resetAt < now) {
      rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }
    if (bucket.count >= maxRequests) {
      res.status(429).json({ error: 'Too many requests. Please wait a moment and try again.' });
      return;
    }
    bucket.count += 1;
    next();
  };
}

function summarizeDevice(userAgent?: string): string {
  const ua = (userAgent || '').toLowerCase();
  if (!ua) return 'Browser';
  let browser = 'Browser';
  if (ua.includes('edg/')) browser = 'Edge';
  else if (ua.includes('opr/') || ua.includes('opera')) browser = 'Opera';
  else if (ua.includes('chrome/') && !ua.includes('chromium')) browser = 'Chrome';
  else if (ua.includes('firefox/')) browser = 'Firefox';
  else if (ua.includes('safari/') && !ua.includes('chrome/')) browser = 'Safari';

  let os = 'Device';
  if (ua.includes('iphone')) os = 'iPhone';
  else if (ua.includes('ipad')) os = 'iPad';
  else if (ua.includes('android')) os = 'Android';
  else if (ua.includes('windows')) os = 'Windows';
  else if (ua.includes('mac os') || ua.includes('macintosh')) os = 'macOS';
  else if (ua.includes('linux')) os = 'Linux';
  return `${browser} · ${os}`;
}

function issueSessionToken(
  user: { id: string; name: string; email: string; role: 'user' | 'admin' },
  eventType: 'login' | 'register' | 'admin_claim',
  req: Request
): string {
  const session = db.createLoginSession({
    userId: user.id,
    userName: user.name,
    email: user.email,
    role: user.role,
    eventType,
    deviceLabel: summarizeDevice(req.headers['user-agent']),
  });
  return signAuthToken({
    userId: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    sessionId: session.id,
  });
}

function formatLoginSessionDto(s: ReturnType<typeof db.getActiveLoginSessions>[number]) {
  return {
    id: s.id,
    userId: s.user_id,
    userName: s.user_name,
    email: s.email,
    role: s.role,
    eventType: s.event_type,
    status: s.status,
    deviceLabel: s.device_label,
    loginAt: s.login_at,
    lastSeenAt: s.last_seen_at,
    logoutAt: s.logout_at,
  };
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required. Please sign in.' });
    return;
  }
  const token = authHeader.slice(7).trim();
  const payload = verifyAuthToken(token);
  if (!payload) {
    res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
    return;
  }
  if (payload.sessionId) {
    const session = db.getLoginSessionById(payload.sessionId);
    if (!session || session.status !== 'active' || session.user_id !== payload.userId) {
      res.status(401).json({ error: 'Your session has ended. Please sign in again.' });
      return;
    }
    db.touchLoginSession(session.id);
  }
  const liveUser = db.getUserById(payload.userId);
  if (!liveUser) {
    res.status(401).json({ error: 'User account not found. Please sign in again.' });
    return;
  }
  req.user = {
    ...payload,
    email: liveUser.email,
    name: liveUser.name,
    role: liveUser.role,
  };
  next();
}

function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction) {
  if (!req.user || req.user.role !== 'admin') {
    res.status(403).json({ error: 'Administrator access required.' });
    return;
  }
  next();
}

// Public runtime metadata (no secrets ever returned!)
app.get('/api/meta', (_req, res) => {
  res.json({
    appName: 'SurakshaNetra AI Agent',
    adminClaimAvailable: db.isAdminClaimAvailable(),
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
    reputationProviderConfigured: Boolean(
      process.env.GOOGLE_SAFE_BROWSING_API_KEY?.trim() || process.env.VIRUSTOTAL_API_KEY?.trim()
    ),
    reputationProviderName: process.env.GOOGLE_SAFE_BROWSING_API_KEY?.trim()
      ? 'Google Safe Browsing'
      : process.env.VIRUSTOTAL_API_KEY?.trim()
      ? 'VirusTotal'
      : 'Not configured',
    riskThresholds: RISK_CONFIG.thresholds,
    reportingChannels: REPORTING_CHANNELS,
  });
});

// Authentication routes
const RegisterSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email().max(160),
  password: z.string().min(8).max(128),
  preferredLanguage: z.enum(['en', 'te']).optional(),
});

app.post('/api/auth/register', rateLimit(20, 60_000), (req, res) => {
  const parsed = RegisterSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please provide a valid name, email address, and password (minimum 8 characters).' });
    return;
  }
  const existing = db.getUserByEmail(parsed.data.email);
  if (existing) {
    res.status(409).json({ error: 'An account with this email already exists.' });
    return;
  }
  const user = db.createUser({
    name: parsed.data.name,
    email: parsed.data.email,
    passwordHash: hashPassword(parsed.data.password),
    role: 'user',
    preferredLanguage: parsed.data.preferredLanguage ?? 'en',
  });
  const token = issueSessionToken(user, 'register', req);
  res.status(201).json({
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      preferredLanguage: user.preferred_language,
      strictGuard: Boolean(user.strict_guard),
      autoLockMinutes: user.auto_lock_minutes ?? 0,
      createdAt: user.created_at,
    },
  });
});

// One-time atomic first-run admin setup (disabled immediately once claimed or env ADMIN_* is set)
app.post('/api/auth/claim-admin', rateLimit(10, 60_000), (req, res) => {
  if (!db.isAdminClaimAvailable()) {
    res.status(403).json({ error: 'Administrator setup is already locked.' });
    return;
  }
  const parsed = RegisterSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Provide a valid name, email, and strong password (8+ characters).' });
    return;
  }
  const existing = db.getUserByEmail(parsed.data.email);
  if (existing) {
    res.status(409).json({ error: 'An account with this email already exists.' });
    return;
  }
  const admin = db.createUser({
    name: parsed.data.name,
    email: parsed.data.email,
    passwordHash: hashPassword(parsed.data.password),
    role: 'admin',
    preferredLanguage: parsed.data.preferredLanguage ?? 'en',
  });
  const token = issueSessionToken(admin, 'admin_claim', req);
  res.status(201).json({
    token,
    user: {
      id: admin.id,
      name: admin.name,
      email: admin.email,
      role: admin.role,
      preferredLanguage: admin.preferred_language,
      strictGuard: Boolean(admin.strict_guard),
      autoLockMinutes: admin.auto_lock_minutes ?? 0,
      createdAt: admin.created_at,
    },
  });
});

const LoginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1),
});

app.post('/api/auth/login', rateLimit(30, 60_000), (req, res) => {
  const parsed = LoginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please enter a valid email and password.' });
    return;
  }
  const user = db.getUserByEmail(parsed.data.email);
  if (!user || !verifyPassword(parsed.data.password, user.password_hash)) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }
  const token = issueSessionToken(user, 'login', req);
  res.json({
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      preferredLanguage: user.preferred_language,
      strictGuard: Boolean(user.strict_guard),
      autoLockMinutes: user.auto_lock_minutes ?? 0,
      createdAt: user.created_at,
    },
  });
});

app.post('/api/auth/logout', requireAuth, (req: AuthedRequest, res) => {
  if (req.user?.sessionId) {
    db.endLoginSessionForUser(req.user.sessionId, req.user.userId);
  }
  res.json({ ok: true });
});

app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res) => {
  const user = db.getUserById(req.user!.userId);
  if (!user) {
    res.status(404).json({ error: 'User account not found.' });
    return;
  }
  res.json({
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      preferredLanguage: user.preferred_language,
      strictGuard: Boolean(user.strict_guard),
      autoLockMinutes: user.auto_lock_minutes ?? 0,
      createdAt: user.created_at,
    },
  });
});

app.patch('/api/profile', requireAuth, (req: AuthedRequest, res) => {
  const schema = z.object({
    name: z.string().trim().min(2).max(80),
    preferredLanguage: z.enum(['en', 'te']),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid profile details.' });
    return;
  }
  const updated = db.updateUserProfile(req.user!.userId, parsed.data.name, parsed.data.preferredLanguage);
  if (!updated) {
    res.status(404).json({ error: 'User not found.' });
    return;
  }
  res.json({
    user: {
      id: updated.id,
      name: updated.name,
      email: updated.email,
      role: updated.role,
      preferredLanguage: updated.preferred_language,
      strictGuard: Boolean(updated.strict_guard),
      autoLockMinutes: updated.auto_lock_minutes,
      createdAt: updated.created_at,
    },
  });
});

// Security Guard status, preferences, and verified password update
app.get('/api/security/status', requireAuth, async (req: AuthedRequest, res) => {
  const user = db.getUserById(req.user!.userId);
  if (!user) {
    res.status(404).json({ error: 'User account not found.' });
    return;
  }
  const tools = await mcpManager.discoverAllTools();
  const servers = mcpManager.getHealth();
  const connectedCount = servers.filter((s) => s.status === 'connected').length;
  const stats = db.getDashboardStatsForUser(user.id);

  res.json({
    strictGuard: Boolean(user.strict_guard),
    autoLockMinutes: user.auto_lock_minutes ?? 0,
    connectedMcpServers: connectedCount,
    totalMcpServers: servers.length,
    activeMcpTools: tools.length,
    highRiskAlerts: stats.highRiskAlerts,
    totalScans: stats.totalScans,
    reputationProviderConfigured: Boolean(
      process.env.GOOGLE_SAFE_BROWSING_API_KEY?.trim() || process.env.VIRUSTOTAL_API_KEY?.trim()
    ),
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
    protections: {
      piiMasking: true,
      zeroFetchUrlGuard: true,
      promptInjectionShield: true,
      scryptPasswordHashing: true,
      inMemorySessionToken: true,
      rateLimiting: true,
    },
  });
});

app.patch('/api/security/preferences', requireAuth, (req: AuthedRequest, res) => {
  const schema = z.object({
    strictGuard: z.boolean(),
    autoLockMinutes: z.union([z.literal(0), z.literal(5), z.literal(15), z.literal(30)]),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid security preference values.' });
    return;
  }
  const updated = db.updateSecurityPreferences(req.user!.userId, parsed.data.strictGuard, parsed.data.autoLockMinutes);
  if (!updated) {
    res.status(404).json({ error: 'User account not found.' });
    return;
  }
  res.json({
    user: {
      id: updated.id,
      name: updated.name,
      email: updated.email,
      role: updated.role,
      preferredLanguage: updated.preferred_language,
      strictGuard: Boolean(updated.strict_guard),
      autoLockMinutes: updated.auto_lock_minutes,
      createdAt: updated.created_at,
    },
  });
});

app.post('/api/security/change-password', requireAuth, rateLimit(10, 60_000), (req: AuthedRequest, res) => {
  const schema = z.object({
    currentPassword: z.string().min(1),
    newPassword: z.string().min(8).max(128),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'New password must be at least 8 characters long.' });
    return;
  }
  const user = db.getUserById(req.user!.userId);
  if (!user || !verifyPassword(parsed.data.currentPassword, user.password_hash)) {
    res.status(401).json({ error: 'Current password is incorrect.' });
    return;
  }
  if (parsed.data.currentPassword === parsed.data.newPassword) {
    res.status(400).json({ error: 'New password must be different from your current password.' });
    return;
  }
  db.updateUserPassword(user.id, hashPassword(parsed.data.newPassword));
  res.json({ ok: true, message: 'Password updated securely.' });
});

// Dashboard stats
app.get('/api/dashboard', requireAuth, (req: AuthedRequest, res) => {
  const stats = db.getDashboardStatsForUser(req.user!.userId);
  const recent = db.getScansForUser(req.user!.userId, { limit: 6 }).map(formatScanDto);
  res.json({ stats, recent });
});

// Main AI Agent + MCP scanning endpoint
const ScanRequestSchema = z.object({
  inputType: z.enum(['sms', 'whatsapp', 'email', 'call', 'url', 'screenshot', 'qr']),
  content: z.string().trim().min(1).max(8000),
  sender: z.string().trim().max(240).optional(),
  subject: z.string().trim().max(300).optional(),
  language: z.enum(['en', 'te']).optional(),
});

app.post('/api/scan', requireAuth, rateLimit(30, 60_000), async (req: AuthedRequest, res) => {
  const parsed = ScanRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please provide valid content to scan (1–8000 characters).' });
    return;
  }
  try {
    const result = await runSurakshaNetraAgentScan({
      userId: req.user!.userId,
      inputType: parsed.data.inputType as ScanInputType,
      content: parsed.data.content,
      sender: parsed.data.sender,
      subject: parsed.data.subject,
      language: parsed.data.language ?? 'en',
    });
    res.json(result);
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? `Scan failed: ${err.message}` : 'Unable to complete the scan right now.',
    });
  }
});

// Screenshot OCR endpoint (extracts text without executing instructions)
app.post('/api/ocr', requireAuth, rateLimit(15, 60_000), async (req: AuthedRequest, res) => {
  const schema = z.object({
    imageData: z.string().min(32).max(9_000_000),
    mimeType: z.enum(['image/png', 'image/jpeg', 'image/webp']),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please upload a valid PNG, JPEG, or WebP screenshot (max 6 MB).' });
    return;
  }
  const ocrResult = await extractTextFromScreenshot(parsed.data.imageData, parsed.data.mimeType);
  res.json(ocrResult);
});

// Scan history (strictly scoped to authenticated userId)
app.get('/api/scans', requireAuth, async (req: AuthedRequest, res) => {
  const inputType = typeof req.query.inputType === 'string' ? req.query.inputType : 'all';
  const riskLevel = typeof req.query.riskLevel === 'string' ? req.query.riskLevel : 'all';
  const query = typeof req.query.q === 'string' ? req.query.q : '';
  const scans = db.getScansForUser(req.user!.userId, { inputType, riskLevel, query, limit: 100 }).map(formatScanDto);
  res.json({ scans });
});

app.get('/api/scans/export/csv', requireAuth, (req: AuthedRequest, res) => {
  const scans = db.getScansForUser(req.user!.userId, { limit: 200 });
  const header = ['Scan ID', 'Date', 'Type', 'Risk Level', 'Risk Score', 'Verification', 'Masked Input', 'Summary'].join(',');
  const rows = scans.map((s) =>
    [
      sanitizeCsvCell(s.id),
      sanitizeCsvCell(s.created_at),
      sanitizeCsvCell(s.input_type),
      sanitizeCsvCell(s.risk_level),
      sanitizeCsvCell(s.risk_score),
      sanitizeCsvCell(s.verification_status),
      sanitizeCsvCell(s.masked_input.slice(0, 180)),
      sanitizeCsvCell(s.summary.slice(0, 220)),
    ].join(',')
  );
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="surakshanetra-scan-history.csv"');
  res.send([header, ...rows].join('\n'));
});

app.get('/api/scans/:id', requireAuth, (req: AuthedRequest, res) => {
  const scan = db.getScanByIdForUser(req.params.id, req.user!.userId);
  if (!scan) {
    res.status(404).json({ error: 'Scan report not found.' });
    return;
  }
  res.json({ scan: formatScanDto(scan) });
});

app.delete('/api/scans/:id', requireAuth, (req: AuthedRequest, res) => {
  const deleted = db.deleteScanForUser(req.params.id, req.user!.userId);
  if (!deleted) {
    res.status(404).json({ error: 'Scan report not found.' });
    return;
  }
  res.json({ ok: true });
});

// User-scoped Database explorer, backup export, and history reset
app.get('/api/database/overview', requireAuth, (req: AuthedRequest, res) => {
  const userId = req.user!.userId;
  const summary = db.getDatabaseSummaryForUser(userId);
  const scans = db.getScansForUser(userId, { limit: 60 }).map(formatScanDto);
  const signals = db.getSignalsForUser(userId, 80).map((s) => ({
    id: s.id,
    scanId: s.scan_id,
    inputType: s.input_type,
    category: s.category,
    severity: s.severity,
    title: s.title,
    evidence: s.evidence,
    weight: s.weight,
    createdAt: s.created_at,
  }));
  const feedback = db.getFeedbackForUser(userId, 60).map((f) => ({
    id: f.id,
    scanId: f.scan_id,
    verdict: f.verdict,
    notes: f.notes,
    inputType: f.input_type,
    riskLevel: f.risk_level,
    createdAt: f.created_at,
  }));
  let adminTotals: { totalUsers: number; totalAllScans: number } | null = null;
  if (req.user!.role === 'admin') {
    const adminStats = db.getAdminOverviewStats();
    adminTotals = {
      totalUsers: adminStats.userCount,
      totalAllScans: adminStats.totalScans,
    };
  }

  res.json({
    engine: 'SQLite Persistent Storage',
    summary,
    scans,
    signals,
    feedback,
    adminTotals,
  });
});

app.get('/api/database/backup', requireAuth, (req: AuthedRequest, res) => {
  const userId = req.user!.userId;
  const summary = db.getDatabaseSummaryForUser(userId);
  const scans = db.getScansForUser(userId, { limit: 200 }).map(formatScanDto);
  const feedback = db.getFeedbackForUser(userId, 200);
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="surakshanetra-database-backup.json"');
  res.send(
    JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        summary,
        scans,
        feedback,
      },
      null,
      2
    )
  );
});

app.delete('/api/database/scans', requireAuth, rateLimit(10, 60_000), (req: AuthedRequest, res) => {
  const removed = db.deleteAllScansForUser(req.user!.userId);
  res.json({ ok: true, deletedCount: removed });
});

// User feedback submission
app.post('/api/feedback', requireAuth, (req: AuthedRequest, res) => {
  const schema = z.object({
    scanId: z.string().min(1),
    verdict: z.enum(['accurate', 'false_positive', 'missed_threat']),
    notes: z.string().max(600).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please select a valid feedback verdict.' });
    return;
  }
  const ownedScan = db.getScanByIdForUser(parsed.data.scanId, req.user!.userId);
  if (!ownedScan) {
    res.status(404).json({ error: 'Scan record not found.' });
    return;
  }
  const saved = db.saveFeedback({
    scanId: parsed.data.scanId,
    userId: req.user!.userId,
    verdict: parsed.data.verdict,
    notes: parsed.data.notes ?? '',
  });
  res.status(201).json(saved);
});

// Phishing Detection Assistant Chatbot
app.post('/api/chat', requireAuth, rateLimit(25, 60_000), async (req: AuthedRequest, res) => {
  const schema = z.object({
    message: z.string().trim().min(1).max(4000),
    channel: z.enum(['auto', 'whatsapp', 'sms', 'email', 'call', 'url']).optional(),
    history: z
      .array(
        z.object({
          role: z.enum(['user', 'assistant']),
          text: z.string().max(2000),
        })
      )
      .max(12)
      .optional(),
    language: z.enum(['en', 'te']).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please enter a valid message (1–4000 characters).' });
    return;
  }
  const result = await chatWithSecurityAgent({
    message: parsed.data.message,
    history: parsed.data.history ?? [],
    language: parsed.data.language ?? 'en',
    channel: parsed.data.channel ?? 'auto',
  });
  res.json(result);
});

// Admin & MCP Health endpoints (strictly admin-only; regular users receive 403)
app.get('/api/admin/overview', requireAuth, requireAdmin, async (_req, res) => {
  const tools = await mcpManager.discoverAllTools();
  const servers = mcpManager.getHealth();
  const logs = db.getRecentToolLogs(80);
  const stats = db.getAdminOverviewStats();
  res.json({ servers, tools, logs, stats });
});

app.get('/api/admin/logins', requireAuth, requireAdmin, (req: AuthedRequest, res) => {
  const activeSessions = db.getActiveLoginSessions(100).map(formatLoginSessionDto);
  const loginHistory = db.getLoginHistory(100).map(formatLoginSessionDto);
  const users = db.getRegisteredUsersSummary();
  res.json({
    currentSessionId: req.user?.sessionId ?? null,
    activeSessions,
    loginHistory,
    users,
  });
});

app.post('/api/admin/sessions/:sessionId/revoke', requireAuth, requireAdmin, rateLimit(30, 60_000), (req: AuthedRequest, res) => {
  const sessionId = String(req.params.sessionId || '').trim();
  if (!sessionId) {
    res.status(400).json({ error: 'Invalid session ID.' });
    return;
  }
  const revoked = db.endLoginSession(sessionId, 'revoked');
  if (!revoked) {
    res.status(404).json({ error: 'Active session not found or already ended.' });
    return;
  }
  res.json({ ok: true });
});

app.post('/api/admin/mcp/:serverName/toggle', requireAuth, requireAdmin, async (req, res) => {
  const schema = z.object({ action: z.enum(['connect', 'disconnect']) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Action must be "connect" or "disconnect".' });
    return;
  }
  try {
    if (parsed.data.action === 'disconnect') {
      await mcpManager.disconnectServer(req.params.serverName);
    } else {
      await mcpManager.connectServer(req.params.serverName);
    }
    const tools = await mcpManager.discoverAllTools();
    res.json({ servers: mcpManager.getHealth(), tools });
  } catch (err) {
    res.status(404).json({ error: err instanceof Error ? err.message : 'Server not found.' });
  }
});

// Non-sensitive MCP status summary for signed-in users
app.get('/api/mcp/health', requireAuth, async (_req, res) => {
  const tools = await mcpManager.discoverAllTools();
  res.json({ servers: mcpManager.getHealth(), toolCount: tools.length });
});

function formatScanDto(scan: ReturnType<typeof db.getScansForUser>[number]) {
  return {
    id: scan.id,
    scanId: scan.id,
    inputType: scan.input_type,
    maskedInput: scan.masked_input,
    senderInfo: scan.sender_info,
    subjectInfo: scan.subject_info,
    extractedUrls: safeJsonParse<string[]>(scan.extracted_urls_json, []),
    riskScore: scan.risk_score,
    riskLevel: scan.risk_level,
    verificationStatus: scan.verification_status,
    summary: scan.summary,
    aiExplanation: scan.summary,
    recommendations: safeJsonParse<string[]>(scan.recommendations_json, []),
    domainComparison: safeJsonParse<unknown[]>(scan.domain_comparison_json, []),
    mcpTrace: safeJsonParse<unknown[]>(scan.mcp_trace_json, []),
    createdAt: scan.created_at,
    signals: (scan.signals ?? []).map((sig) => ({
      key: sig.id,
      toolName: sig.tool_name,
      category: sig.category,
      severity: sig.severity,
      title: sig.title,
      explanation: sig.explanation,
      evidence: sig.evidence,
      weight: sig.weight,
    })),
  };
}

function safeJsonParse<T>(str: string, fallback: T): T {
  try {
    return JSON.parse(str) as T;
  } catch {
    return fallback;
  }
}

// Mount Vite in dev or serve built SPA in production
async function startServer() {
  await mcpManager.initialize();

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SurakshaNetra AI Agent server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start SurakshaNetra server:', err);
  process.exit(1);
});
