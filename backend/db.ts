import fs from 'fs';
import path from 'path';
import { DatabaseSync } from 'node:sqlite';
import { generateId, hashPassword, maskPII } from './security.ts';

export type ScanInputType = 'sms' | 'whatsapp' | 'email' | 'call' | 'url' | 'screenshot' | 'qr';
export type RiskLevel = 'Low' | 'Medium' | 'High' | 'Unverified';

export interface UserRecord {
  id: string;
  name: string;
  email: string;
  password_hash: string;
  role: 'user' | 'admin';
  preferred_language: 'en' | 'te';
  strict_guard: number;
  auto_lock_minutes: number;
  created_at: string;
}

export interface SignalRecord {
  id: string;
  scan_id: string;
  tool_name: string;
  category: string;
  severity: 'low' | 'medium' | 'high';
  title: string;
  explanation: string;
  evidence: string;
  weight: number;
}

export interface ScanRecord {
  id: string;
  user_id: string;
  input_type: ScanInputType;
  masked_input: string;
  sender_info: string;
  subject_info: string;
  extracted_urls_json: string;
  risk_score: number;
  risk_level: RiskLevel;
  verification_status: 'verified' | 'partial' | 'unverified';
  summary: string;
  recommendations_json: string;
  domain_comparison_json: string;
  mcp_trace_json: string;
  created_at: string;
}

export interface ToolLogRecord {
  id: string;
  server_name: string;
  tool_name: string;
  status: 'success' | 'error' | 'timeout' | 'disconnected';
  duration_ms: number;
  error_message: string;
  created_at: string;
}

export interface LoginSessionRecord {
  id: string;
  user_id: string;
  user_name: string;
  email: string;
  role: 'user' | 'admin';
  event_type: 'login' | 'register' | 'admin_claim';
  status: 'active' | 'logged_out' | 'revoked';
  device_label: string;
  login_at: string;
  last_seen_at: string;
  logout_at: string | null;
}

export class AppDatabase {
  public readonly db: DatabaseSync;
  public readonly dbPath: string;

  constructor(customPath?: string) {
    this.dbPath = customPath || process.env.DATABASE_PATH?.trim() || path.resolve(process.cwd(), 'data', 'surakshanetra.sqlite');
    if (this.dbPath !== ':memory:') {
      const dir = path.dirname(this.dbPath);
      fs.mkdirSync(dir, { recursive: true });
    }
    this.db = new DatabaseSync(this.dbPath);
    this.db.exec('PRAGMA journal_mode = WAL;');
    this.db.exec('PRAGMA foreign_keys = ON;');
    this.initSchema();
    this.syncEnvAdminIfConfigured();
  }

  private initSchema(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        email TEXT NOT NULL UNIQUE,
        password_hash TEXT NOT NULL,
        role TEXT NOT NULL DEFAULT 'user' CHECK(role IN ('user', 'admin')),
        preferred_language TEXT NOT NULL DEFAULT 'en' CHECK(preferred_language IN ('en', 'te')),
        strict_guard INTEGER NOT NULL DEFAULT 1,
        auto_lock_minutes INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS scans (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        input_type TEXT NOT NULL CHECK(input_type IN ('sms', 'whatsapp', 'email', 'call', 'url', 'screenshot', 'qr')),
        masked_input TEXT NOT NULL,
        sender_info TEXT NOT NULL DEFAULT '',
        subject_info TEXT NOT NULL DEFAULT '',
        extracted_urls_json TEXT NOT NULL DEFAULT '[]',
        risk_score INTEGER NOT NULL CHECK(risk_score >= 0 AND risk_score <= 100),
        risk_level TEXT NOT NULL CHECK(risk_level IN ('Low', 'Medium', 'High', 'Unverified')),
        verification_status TEXT NOT NULL DEFAULT 'partial' CHECK(verification_status IN ('verified', 'partial', 'unverified')),
        summary TEXT NOT NULL,
        recommendations_json TEXT NOT NULL DEFAULT '[]',
        domain_comparison_json TEXT NOT NULL DEFAULT '[]',
        mcp_trace_json TEXT NOT NULL DEFAULT '[]',
        created_at TEXT NOT NULL,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS signals (
        id TEXT PRIMARY KEY,
        scan_id TEXT NOT NULL,
        tool_name TEXT NOT NULL,
        category TEXT NOT NULL,
        severity TEXT NOT NULL CHECK(severity IN ('low', 'medium', 'high')),
        title TEXT NOT NULL,
        explanation TEXT NOT NULL,
        evidence TEXT NOT NULL,
        weight INTEGER NOT NULL DEFAULT 0,
        FOREIGN KEY (scan_id) REFERENCES scans(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS feedback (
        id TEXT PRIMARY KEY,
        scan_id TEXT NOT NULL,
        user_id TEXT NOT NULL,
        verdict TEXT NOT NULL CHECK(verdict IN ('accurate', 'false_positive', 'missed_threat')),
        notes TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL,
        FOREIGN KEY (scan_id) REFERENCES scans(id) ON DELETE CASCADE,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS tool_execution_logs (
        id TEXT PRIMARY KEY,
        server_name TEXT NOT NULL,
        tool_name TEXT NOT NULL,
        status TEXT NOT NULL CHECK(status IN ('success', 'error', 'timeout', 'disconnected')),
        duration_ms INTEGER NOT NULL DEFAULT 0,
        error_message TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS app_settings (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS login_sessions (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        user_name TEXT NOT NULL,
        email TEXT NOT NULL,
        role TEXT NOT NULL CHECK(role IN ('user', 'admin')),
        event_type TEXT NOT NULL CHECK(event_type IN ('login', 'register', 'admin_claim')),
        status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active', 'logged_out', 'revoked')),
        device_label TEXT NOT NULL DEFAULT 'Browser',
        login_at TEXT NOT NULL,
        last_seen_at TEXT NOT NULL,
        logout_at TEXT,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      );

      CREATE INDEX IF NOT EXISTS idx_scans_user_created ON scans(user_id, created_at DESC);
      CREATE INDEX IF NOT EXISTS idx_signals_scan ON signals(scan_id);
      CREATE INDEX IF NOT EXISTS idx_logs_created ON tool_execution_logs(created_at DESC);
      CREATE INDEX IF NOT EXISTS idx_login_sessions_status ON login_sessions(status, last_seen_at DESC);
      CREATE INDEX IF NOT EXISTS idx_login_sessions_login_at ON login_sessions(login_at DESC);
    `);

    // Ensure existing databases seamlessly receive Security Guard preference columns
    const cols = this.db.prepare('PRAGMA table_info(users)').all() as unknown as Array<{ name: string }>;
    const colNames = new Set(cols.map((c) => c.name));
    if (!colNames.has('strict_guard')) {
      this.db.exec('ALTER TABLE users ADD COLUMN strict_guard INTEGER NOT NULL DEFAULT 1;');
    }
    if (!colNames.has('auto_lock_minutes')) {
      this.db.exec('ALTER TABLE users ADD COLUMN auto_lock_minutes INTEGER NOT NULL DEFAULT 0;');
    }

    // Zero-data-loss migration to allow 'whatsapp' and 'call' input types on existing SQLite DBs
    const tableSqlRow = this.db
      .prepare("SELECT sql FROM sqlite_master WHERE type='table' AND name='scans'")
      .get() as { sql?: string } | undefined;
    if (tableSqlRow?.sql && !tableSqlRow.sql.includes("'whatsapp'")) {
      this.db.exec('PRAGMA foreign_keys = OFF;');
      try {
        this.db.exec('BEGIN TRANSACTION;');
        this.db.exec(`
          CREATE TABLE scans_new (
            id TEXT PRIMARY KEY,
            user_id TEXT NOT NULL,
            input_type TEXT NOT NULL CHECK(input_type IN ('sms', 'whatsapp', 'email', 'call', 'url', 'screenshot', 'qr')),
            masked_input TEXT NOT NULL,
            sender_info TEXT NOT NULL DEFAULT '',
            subject_info TEXT NOT NULL DEFAULT '',
            extracted_urls_json TEXT NOT NULL DEFAULT '[]',
            risk_score INTEGER NOT NULL CHECK(risk_score >= 0 AND risk_score <= 100),
            risk_level TEXT NOT NULL CHECK(risk_level IN ('Low', 'Medium', 'High', 'Unverified')),
            verification_status TEXT NOT NULL DEFAULT 'partial' CHECK(verification_status IN ('verified', 'partial', 'unverified')),
            summary TEXT NOT NULL,
            recommendations_json TEXT NOT NULL DEFAULT '[]',
            domain_comparison_json TEXT NOT NULL DEFAULT '[]',
            mcp_trace_json TEXT NOT NULL DEFAULT '[]',
            created_at TEXT NOT NULL,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
          );
          INSERT INTO scans_new SELECT * FROM scans;
          DROP TABLE scans;
          ALTER TABLE scans_new RENAME TO scans;
          CREATE INDEX IF NOT EXISTS idx_scans_user_created ON scans(user_id, created_at DESC);
        `);
        this.db.exec('COMMIT;');
      } catch (err) {
        this.db.exec('ROLLBACK;');
        throw err;
      } finally {
        this.db.exec('PRAGMA foreign_keys = ON;');
      }
    }
  }

  private syncEnvAdminIfConfigured(): void {
    const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    const adminPassword = process.env.ADMIN_PASSWORD?.trim();
    if (!adminEmail || !adminPassword) return;
    const existing = this.getUserByEmail(adminEmail);
    if (!existing) {
      this.createUser({
        name: 'SurakshaNetra Admin',
        email: adminEmail,
        passwordHash: hashPassword(adminPassword),
        role: 'admin',
      });
    } else {
      const stmt = this.db.prepare('UPDATE users SET password_hash = ?, role = ? WHERE id = ?');
      stmt.run(hashPassword(adminPassword), 'admin', existing.id);
    }
  }

  public hasAnyAdmin(): boolean {
    const stmt = this.db.prepare("SELECT COUNT(*) AS count FROM users WHERE role = 'admin'");
    const row = stmt.get() as { count: number } | undefined;
    return (row?.count ?? 0) > 0;
  }

  public isAdminClaimAvailable(): boolean {
    const envConfigured = Boolean(process.env.ADMIN_EMAIL?.trim() && process.env.ADMIN_PASSWORD?.trim());
    if (envConfigured) return false;
    return !this.hasAnyAdmin();
  }

  public createUser(params: {
    name: string;
    email: string;
    passwordHash: string;
    role?: 'user' | 'admin';
    preferredLanguage?: 'en' | 'te';
  }): UserRecord {
    const id = generateId('usr');
    const now = new Date().toISOString();
    const email = params.email.trim().toLowerCase();
    const role = params.role ?? 'user';
    const lang = params.preferredLanguage ?? 'en';
    const stmt = this.db.prepare(`
      INSERT INTO users (id, name, email, password_hash, role, preferred_language, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    stmt.run(id, params.name.trim(), email, params.passwordHash, role, lang, now);
    return {
      id,
      name: params.name.trim(),
      email,
      password_hash: params.passwordHash,
      role,
      preferred_language: lang,
      strict_guard: 1,
      auto_lock_minutes: 0,
      created_at: now,
    };
  }

  public getUserByEmail(email: string): UserRecord | null {
    const stmt = this.db.prepare('SELECT * FROM users WHERE email = ?');
    const row = stmt.get(email.trim().toLowerCase()) as UserRecord | undefined;
    return row ?? null;
  }

  public getUserById(id: string): UserRecord | null {
    const stmt = this.db.prepare('SELECT * FROM users WHERE id = ?');
    const row = stmt.get(id) as UserRecord | undefined;
    return row ?? null;
  }

  public updateUserProfile(userId: string, name: string, preferredLanguage: 'en' | 'te'): UserRecord | null {
    const stmt = this.db.prepare('UPDATE users SET name = ?, preferred_language = ? WHERE id = ?');
    stmt.run(name.trim(), preferredLanguage, userId);
    return this.getUserById(userId);
  }

  public updateUserPassword(userId: string, passwordHash: string): void {
    const stmt = this.db.prepare('UPDATE users SET password_hash = ? WHERE id = ?');
    stmt.run(passwordHash, userId);
  }

  public updateSecurityPreferences(userId: string, strictGuard: boolean, autoLockMinutes: number): UserRecord | null {
    const safeMinutes = [0, 5, 15, 30].includes(autoLockMinutes) ? autoLockMinutes : 0;
    const stmt = this.db.prepare('UPDATE users SET strict_guard = ?, auto_lock_minutes = ? WHERE id = ?');
    stmt.run(strictGuard ? 1 : 0, safeMinutes, userId);
    return this.getUserById(userId);
  }

  public saveScan(params: {
    userId: string;
    inputType: ScanInputType;
    rawInput: string;
    senderInfo?: string;
    subjectInfo?: string;
    extractedUrls: string[];
    riskScore: number;
    riskLevel: RiskLevel;
    verificationStatus: 'verified' | 'partial' | 'unverified';
    summary: string;
    recommendations: string[];
    domainComparison: unknown[];
    mcpTrace: unknown[];
    signals: Array<{
      toolName: string;
      category: string;
      severity: 'low' | 'medium' | 'high';
      title: string;
      explanation: string;
      evidence: string;
      weight: number;
    }>;
  }): { scanId: string; createdAt: string; maskedInput: string } {
    const scanId = generateId('scn');
    const createdAt = new Date().toISOString();
    const maskedInput = maskPII(params.rawInput).slice(0, 4000);
    const maskedSender = maskPII(params.senderInfo ?? '').slice(0, 240);
    const maskedSubject = maskPII(params.subjectInfo ?? '').slice(0, 300);

    const insertScan = this.db.prepare(`
      INSERT INTO scans (
        id, user_id, input_type, masked_input, sender_info, subject_info,
        extracted_urls_json, risk_score, risk_level, verification_status,
        summary, recommendations_json, domain_comparison_json, mcp_trace_json, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    insertScan.run(
      scanId,
      params.userId,
      params.inputType,
      maskedInput,
      maskedSender,
      maskedSubject,
      JSON.stringify(params.extractedUrls),
      Math.max(0, Math.min(100, Math.round(params.riskScore))),
      params.riskLevel,
      params.verificationStatus,
      params.summary,
      JSON.stringify(params.recommendations),
      JSON.stringify(params.domainComparison),
      JSON.stringify(params.mcpTrace),
      createdAt
    );

    const insertSignal = this.db.prepare(`
      INSERT INTO signals (id, scan_id, tool_name, category, severity, title, explanation, evidence, weight)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    for (const sig of params.signals) {
      insertSignal.run(
        generateId('sig'),
        scanId,
        sig.toolName,
        sig.category,
        sig.severity,
        sig.title,
        sig.explanation,
        maskPII(sig.evidence).slice(0, 300),
        Math.round(sig.weight)
      );
    }

    return { scanId, createdAt, maskedInput };
  }

  public getScansForUser(
    userId: string,
    filters?: { inputType?: string; riskLevel?: string; query?: string; limit?: number }
  ): Array<ScanRecord & { signals: SignalRecord[] }> {
    const clauses: string[] = ['user_id = ?'];
    const args: Array<string | number> = [userId];

    if (filters?.inputType && filters.inputType !== 'all') {
      clauses.push('input_type = ?');
      args.push(filters.inputType);
    }
    if (filters?.riskLevel && filters.riskLevel !== 'all') {
      clauses.push('risk_level = ?');
      args.push(filters.riskLevel);
    }
    if (filters?.query && filters.query.trim()) {
      clauses.push('(masked_input LIKE ? OR summary LIKE ? OR sender_info LIKE ? OR subject_info LIKE ?)');
      const like = `%${filters.query.trim()}%`;
      args.push(like, like, like, like);
    }

    const limit = Math.min(Math.max(filters?.limit ?? 50, 1), 200);
    args.push(limit);

    const stmt = this.db.prepare(
      `SELECT * FROM scans WHERE ${clauses.join(' AND ')} ORDER BY created_at DESC LIMIT ?`
    );
    const scans = stmt.all(...args) as unknown as ScanRecord[];
    const sigStmt = this.db.prepare('SELECT * FROM signals WHERE scan_id = ? ORDER BY weight DESC');

    return scans.map((scan) => ({
      ...scan,
      signals: sigStmt.all(scan.id) as unknown as SignalRecord[],
    }));
  }

  public getScanByIdForUser(scanId: string, userId: string): (ScanRecord & { signals: SignalRecord[] }) | null {
    const stmt = this.db.prepare('SELECT * FROM scans WHERE id = ? AND user_id = ?');
    const scan = stmt.get(scanId, userId) as ScanRecord | undefined;
    if (!scan) return null;
    const sigStmt = this.db.prepare('SELECT * FROM signals WHERE scan_id = ? ORDER BY weight DESC');
    return {
      ...scan,
      signals: sigStmt.all(scan.id) as unknown as SignalRecord[],
    };
  }

  public deleteScanForUser(scanId: string, userId: string): boolean {
    const stmt = this.db.prepare('DELETE FROM scans WHERE id = ? AND user_id = ?');
    const result = stmt.run(scanId, userId);
    return Number(result.changes) > 0;
  }

  public deleteAllScansForUser(userId: string): number {
    const stmt = this.db.prepare('DELETE FROM scans WHERE user_id = ?');
    const result = stmt.run(userId);
    return Number(result.changes);
  }

  public getSignalsForUser(userId: string, limit = 100): Array<SignalRecord & { input_type: string; created_at: string }> {
    const safeLimit = Math.min(Math.max(limit, 1), 200);
    const stmt = this.db.prepare(`
      SELECT sig.*, sc.input_type, sc.created_at
      FROM signals sig
      INNER JOIN scans sc ON sc.id = sig.scan_id
      WHERE sc.user_id = ?
      ORDER BY sc.created_at DESC, sig.weight DESC
      LIMIT ?
    `);
    return stmt.all(userId, safeLimit) as unknown as Array<SignalRecord & { input_type: string; created_at: string }>;
  }

  public getFeedbackForUser(
    userId: string,
    limit = 100
  ): Array<{ id: string; scan_id: string; verdict: string; notes: string; created_at: string; input_type: string; risk_level: string }> {
    const safeLimit = Math.min(Math.max(limit, 1), 200);
    const stmt = this.db.prepare(`
      SELECT f.id, f.scan_id, f.verdict, f.notes, f.created_at, sc.input_type, sc.risk_level
      FROM feedback f
      INNER JOIN scans sc ON sc.id = f.scan_id
      WHERE f.user_id = ?
      ORDER BY f.created_at DESC
      LIMIT ?
    `);
    return stmt.all(userId, safeLimit) as unknown as Array<{
      id: string;
      scan_id: string;
      verdict: string;
      notes: string;
      created_at: string;
      input_type: string;
      risk_level: string;
    }>;
  }

  public getDatabaseSummaryForUser(userId: string) {
    const scanCount = (this.db.prepare('SELECT COUNT(*) AS c FROM scans WHERE user_id = ?').get(userId) as { c: number }).c;
    const signalCount = (
      this.db
        .prepare('SELECT COUNT(*) AS c FROM signals sig INNER JOIN scans sc ON sc.id = sig.scan_id WHERE sc.user_id = ?')
        .get(userId) as { c: number }
    ).c;
    const feedbackCount = (
      this.db.prepare('SELECT COUNT(*) AS c FROM feedback WHERE user_id = ?').get(userId) as { c: number }
    ).c;
    const byChannel = this.db
      .prepare('SELECT input_type AS channel, COUNT(*) AS count FROM scans WHERE user_id = ? GROUP BY input_type ORDER BY count DESC')
      .all(userId) as unknown as Array<{ channel: string; count: number }>;

    return { scanCount, signalCount, feedbackCount, byChannel };
  }

  public getDashboardStatsForUser(userId: string) {
    const totalsStmt = this.db.prepare(`
      SELECT
        COUNT(*) AS totalScans,
        SUM(CASE WHEN risk_level = 'High' THEN 1 ELSE 0 END) AS highRiskAlerts,
        SUM(CASE WHEN risk_level = 'Medium' THEN 1 ELSE 0 END) AS mediumRiskAlerts,
        SUM(CASE WHEN risk_level = 'Low' THEN 1 ELSE 0 END) AS lowRiskScans,
        SUM(CASE WHEN risk_level = 'Unverified' OR verification_status = 'unverified' THEN 1 ELSE 0 END) AS unverifiedScans,
        AVG(risk_score) AS avgRiskScore
      FROM scans
      WHERE user_id = ?
    `);
    const totals = totalsStmt.get(userId) as Record<string, number | null> | undefined;

    const byTypeStmt = this.db.prepare(`
      SELECT input_type AS inputType, COUNT(*) AS count
      FROM scans
      WHERE user_id = ?
      GROUP BY input_type
    `);
    const byType = byTypeStmt.all(userId) as unknown as Array<{ inputType: string; count: number }>;

    return {
      totalScans: totals?.totalScans ?? 0,
      highRiskAlerts: totals?.highRiskAlerts ?? 0,
      mediumRiskAlerts: totals?.mediumRiskAlerts ?? 0,
      lowRiskScans: totals?.lowRiskScans ?? 0,
      unverifiedScans: totals?.unverifiedScans ?? 0,
      avgRiskScore: Math.round(totals?.avgRiskScore ?? 0),
      byType,
    };
  }

  public saveFeedback(params: {
    scanId: string;
    userId: string;
    verdict: 'accurate' | 'false_positive' | 'missed_threat';
    notes: string;
  }) {
    const id = generateId('fbk');
    const now = new Date().toISOString();
    const stmt = this.db.prepare(`
      INSERT INTO feedback (id, scan_id, user_id, verdict, notes, created_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    stmt.run(id, params.scanId, params.userId, params.verdict, maskPII(params.notes).slice(0, 600), now);
    return { id, createdAt: now };
  }

  public logToolExecution(params: {
    serverName: string;
    toolName: string;
    status: 'success' | 'error' | 'timeout' | 'disconnected';
    durationMs: number;
    errorMessage?: string;
  }): void {
    const stmt = this.db.prepare(`
      INSERT INTO tool_execution_logs (id, server_name, tool_name, status, duration_ms, error_message, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    stmt.run(
      generateId('log'),
      params.serverName,
      params.toolName,
      params.status,
      Math.max(0, Math.round(params.durationMs)),
      maskPII(params.errorMessage ?? '').slice(0, 300),
      new Date().toISOString()
    );
  }

  public getRecentToolLogs(limit = 80): ToolLogRecord[] {
    const stmt = this.db.prepare('SELECT * FROM tool_execution_logs ORDER BY created_at DESC LIMIT ?');
    return stmt.all(Math.min(Math.max(limit, 1), 200)) as unknown as ToolLogRecord[];
  }

  public createLoginSession(params: {
    userId: string;
    userName: string;
    email: string;
    role: 'user' | 'admin';
    eventType: 'login' | 'register' | 'admin_claim';
    deviceLabel: string;
  }): LoginSessionRecord {
    const id = generateId('ses');
    const now = new Date().toISOString();
    const safeDevice = (params.deviceLabel || 'Browser').slice(0, 80);
    const stmt = this.db.prepare(`
      INSERT INTO login_sessions (
        id, user_id, user_name, email, role, event_type, status, device_label, login_at, last_seen_at, logout_at
      ) VALUES (?, ?, ?, ?, ?, ?, 'active', ?, ?, ?, NULL)
    `);
    stmt.run(id, params.userId, params.userName.trim(), params.email.trim().toLowerCase(), params.role, params.eventType, safeDevice, now, now);
    return {
      id,
      user_id: params.userId,
      user_name: params.userName.trim(),
      email: params.email.trim().toLowerCase(),
      role: params.role,
      event_type: params.eventType,
      status: 'active',
      device_label: safeDevice,
      login_at: now,
      last_seen_at: now,
      logout_at: null,
    };
  }

  public getLoginSessionById(sessionId: string): LoginSessionRecord | null {
    const stmt = this.db.prepare('SELECT * FROM login_sessions WHERE id = ?');
    const row = stmt.get(sessionId) as LoginSessionRecord | undefined;
    return row ?? null;
  }

  public touchLoginSession(sessionId: string): void {
    const now = new Date().toISOString();
    const cutoff = new Date(Date.now() - 30_000).toISOString();
    const stmt = this.db.prepare(
      "UPDATE login_sessions SET last_seen_at = ? WHERE id = ? AND status = 'active' AND last_seen_at < ?"
    );
    stmt.run(now, sessionId, cutoff);
  }

  public endLoginSession(sessionId: string, reason: 'logged_out' | 'revoked'): boolean {
    const now = new Date().toISOString();
    const stmt = this.db.prepare(
      "UPDATE login_sessions SET status = ?, logout_at = ?, last_seen_at = ? WHERE id = ? AND status = 'active'"
    );
    const res = stmt.run(reason, now, now, sessionId);
    return Number(res.changes) > 0;
  }

  public endLoginSessionForUser(sessionId: string, userId: string): boolean {
    const now = new Date().toISOString();
    const stmt = this.db.prepare(
      "UPDATE login_sessions SET status = 'logged_out', logout_at = ?, last_seen_at = ? WHERE id = ? AND user_id = ? AND status = 'active'"
    );
    const res = stmt.run(now, now, sessionId, userId);
    return Number(res.changes) > 0;
  }

  public getActiveLoginSessions(limit = 100): LoginSessionRecord[] {
    const safeLimit = Math.min(Math.max(limit, 1), 200);
    const stmt = this.db.prepare(`
      SELECT ls.id, ls.user_id, u.name AS user_name, u.email, u.role, ls.event_type, ls.status,
             ls.device_label, ls.login_at, ls.last_seen_at, ls.logout_at
      FROM login_sessions ls
      INNER JOIN users u ON u.id = ls.user_id
      WHERE ls.status = 'active'
      ORDER BY ls.last_seen_at DESC
      LIMIT ?
    `);
    return stmt.all(safeLimit) as unknown as LoginSessionRecord[];
  }

  public getLoginHistory(limit = 100): LoginSessionRecord[] {
    const safeLimit = Math.min(Math.max(limit, 1), 200);
    const stmt = this.db.prepare(`
      SELECT ls.id, ls.user_id, u.name AS user_name, u.email, u.role, ls.event_type, ls.status,
             ls.device_label, ls.login_at, ls.last_seen_at, ls.logout_at
      FROM login_sessions ls
      INNER JOIN users u ON u.id = ls.user_id
      ORDER BY ls.login_at DESC
      LIMIT ?
    `);
    return stmt.all(safeLimit) as unknown as LoginSessionRecord[];
  }

  public getRegisteredUsersSummary(): Array<{
    id: string;
    name: string;
    email: string;
    role: 'user' | 'admin';
    createdAt: string;
    lastLoginAt: string | null;
    activeSessions: number;
  }> {
    const stmt = this.db.prepare(`
      SELECT
        u.id,
        u.name,
        u.email,
        u.role,
        u.created_at AS createdAt,
        MAX(ls.login_at) AS lastLoginAt,
        SUM(CASE WHEN ls.status = 'active' THEN 1 ELSE 0 END) AS activeSessions
      FROM users u
      LEFT JOIN login_sessions ls ON ls.user_id = u.id
      GROUP BY u.id
      ORDER BY activeSessions DESC, COALESCE(MAX(ls.login_at), u.created_at) DESC
    `);
    const rows = stmt.all() as unknown as Array<{
      id: string;
      name: string;
      email: string;
      role: 'user' | 'admin';
      createdAt: string;
      lastLoginAt: string | null;
      activeSessions: number | null;
    }>;
    return rows.map((r) => ({ ...r, activeSessions: r.activeSessions ?? 0 }));
  }

  public getAdminOverviewStats() {
    const userCount = (this.db.prepare('SELECT COUNT(*) AS c FROM users').get() as { c: number }).c;
    const activeSessionCount = (
      this.db.prepare("SELECT COUNT(*) AS c FROM login_sessions WHERE status = 'active'").get() as { c: number }
    ).c;
    const totalLoginEvents = (this.db.prepare('SELECT COUNT(*) AS c FROM login_sessions').get() as { c: number }).c;
    const scanTotals = this.db.prepare(`
      SELECT
        COUNT(*) AS totalScans,
        SUM(CASE WHEN risk_level = 'High' THEN 1 ELSE 0 END) AS highRisk,
        SUM(CASE WHEN risk_level = 'Medium' THEN 1 ELSE 0 END) AS mediumRisk,
        SUM(CASE WHEN risk_level = 'Low' THEN 1 ELSE 0 END) AS lowRisk,
        SUM(CASE WHEN risk_level = 'Unverified' THEN 1 ELSE 0 END) AS unverified
      FROM scans
    `).get() as Record<string, number | null>;
    const feedbackTotals = this.db.prepare(`
      SELECT verdict, COUNT(*) AS count FROM feedback GROUP BY verdict
    `).all() as unknown as Array<{ verdict: string; count: number }>;
    const toolStats = this.db.prepare(`
      SELECT
        tool_name AS toolName,
        COUNT(*) AS calls,
        SUM(CASE WHEN status = 'success' THEN 1 ELSE 0 END) AS successes,
        SUM(CASE WHEN status != 'success' THEN 1 ELSE 0 END) AS failures,
        AVG(duration_ms) AS avgDurationMs
      FROM tool_execution_logs
      GROUP BY tool_name
      ORDER BY calls DESC
    `).all() as unknown as Array<{
      toolName: string;
      calls: number;
      successes: number;
      failures: number;
      avgDurationMs: number;
    }>;

    return {
      userCount,
      activeSessionCount,
      totalLoginEvents,
      totalScans: scanTotals?.totalScans ?? 0,
      highRisk: scanTotals?.highRisk ?? 0,
      mediumRisk: scanTotals?.mediumRisk ?? 0,
      lowRisk: scanTotals?.lowRisk ?? 0,
      unverified: scanTotals?.unverified ?? 0,
      feedbackTotals,
      toolStats: toolStats.map((t) => ({ ...t, avgDurationMs: Math.round(t.avgDurationMs) })),
    };
  }

  public close(): void {
    this.db.close();
  }
}

export const db = new AppDatabase();
