import assert from 'node:assert/strict';
import test from 'node:test';
import { AppDatabase } from '../backend/db.ts';
import { mcpManager } from '../backend/mcp/clientManager.ts';
import { analyzeMessageContent } from '../backend/mcp/servers/contentServer.ts';
import { calculateRiskAssessment } from '../backend/mcp/servers/riskDataServer.ts';
import { analyzeDomainStructure } from '../backend/mcp/servers/urlServer.ts';
import { hashPassword, maskPII, validateUrlSafely, verifyPassword } from '../backend/security.ts';
import { checkUrlReputationExternal } from '../backend/services/urlReputation.ts';

test('genuine message produces Low risk score with no false alarm signals', () => {
  const res = analyzeMessageContent('Hi Priya, reminder that our project review meeting is tomorrow at 10:30 AM in Lab 2.');
  const assessment = calculateRiskAssessment(res.signals, 'not_applicable', false, []);
  assert.equal(assessment.riskLevel, 'Low');
  assert.ok(assessment.riskScore <= 29, `Expected Low score <= 29, got ${assessment.riskScore}`);
});

test('suspicious OTP and KYC phishing SMS produces High risk score', () => {
  const res = analyzeMessageContent(
    'URGENT: Your bank account will be blocked within 2 hours. Update KYC immediately and share your OTP code 482910 to verify.',
    '+919876543210'
  );
  const assessment = calculateRiskAssessment(res.signals, 'unavailable', false, []);
  assert.equal(assessment.riskLevel, 'High');
  assert.ok(assessment.riskScore >= 70, `Expected High score >= 70, got ${assessment.riskScore}`);
  assert.equal(res.hasSensitiveRequest, true);
});

test('lookalike brand domain is flagged without visiting the URL', () => {
  const res = analyzeDomainStructure('https://sbi-kyc-update-alert.example.xyz/login');
  assert.equal(res.valid, true);
  assert.ok(res.signals.some((s) => s.category === 'Lookalike / Impersonation'));
  assert.ok(res.comparisons.some((c) => c.relation === 'lookalike_warning'));
});

test('malformed and unsafe/SSRF URLs are strictly rejected', () => {
  assert.equal(validateUrlSafely('javascript:alert(1)').valid, false);
  assert.equal(validateUrlSafely('file:///etc/passwd').valid, false);
  assert.equal(validateUrlSafely('http://127.0.0.1:8080/admin').valid, false);
  assert.equal(validateUrlSafely('http://169.254.169.254/latest/meta-data/').valid, false);
  assert.equal(validateUrlSafely('http://192.168.1.10/router').valid, false);
  assert.equal(validateUrlSafely('http://localhost:3000').valid, false);
  assert.equal(validateUrlSafely('not-a-valid-host').valid, false);
});

test('missing reputation provider API returns explicit unavailable / unverified result', async () => {
  const prevGsb = process.env.GOOGLE_SAFE_BROWSING_API_KEY;
  const prevVt = process.env.VIRUSTOTAL_API_KEY;
  delete process.env.GOOGLE_SAFE_BROWSING_API_KEY;
  delete process.env.VIRUSTOTAL_API_KEY;
  try {
    const res = await checkUrlReputationExternal('https://example.org/notice');
    assert.equal(res.status, 'unavailable');
    assert.equal(res.verified, false);
  } finally {
    if (prevGsb) process.env.GOOGLE_SAFE_BROWSING_API_KEY = prevGsb;
    if (prevVt) process.env.VIRUSTOTAL_API_KEY = prevVt;
  }
});

test('PII masking redacts emails, phone numbers, card-like digits, and OTP codes', () => {
  const masked = maskPII('Call 9876543210 or email ananya.reddy@example.com with OTP 554433');
  assert.ok(!masked.includes('9876543210'));
  assert.ok(!masked.includes('ananya.reddy@example.com'));
  assert.ok(!masked.includes('554433'));
});

test('MCP dynamic discovery (tools/list), tool execution (tools/call), and disconnect handling', async () => {
  await mcpManager.initialize();
  const tools = await mcpManager.discoverAllTools();
  const toolNames = new Set(tools.map((t) => t.name));
  for (const requiredTool of [
    'message_analysis_tool',
    'phishing_keyword_tool',
    'url_reputation_tool',
    'domain_analysis_tool',
    'risk_assessment_tool',
    'safety_recommendation_tool',
    'scan_history_tool',
    'save_scan_tool',
  ]) {
    assert.ok(toolNames.has(requiredTool), `Missing MCP tool: ${requiredTool}`);
  }

  // Test real tool call
  const callRes = await mcpManager.callTool('phishing_keyword_tool', { text: 'Urgent action required! Click here.' }, 5000, { skipLog: true });
  assert.equal(callRes.ok, true);

  // Simulate disconnecting URL intelligence MCP server
  await mcpManager.disconnectServer('url-intelligence-server');
  const disconnectedRes = await mcpManager.callTool('domain_analysis_tool', { url: 'https://example.com' }, 5000, { skipLog: true });
  assert.equal(disconnectedRes.ok, false);
  assert.equal(disconnectedRes.trace.status, 'disconnected');

  // Reconnect server
  await mcpManager.connectServer('url-intelligence-server');
  const reconnectedRes = await mcpManager.callTool('domain_analysis_tool', { url: 'https://example.com' }, 5000, { skipLog: true });
  assert.equal(reconnectedRes.ok, true);
});

test('SQLite in-memory database enforces password hashing, masked storage, and user scoping', () => {
  const testDb = new AppDatabase(':memory:');
  const hash = hashPassword('StrongPass!2026');
  assert.equal(verifyPassword('StrongPass!2026', hash), true);
  assert.equal(verifyPassword('WrongPass', hash), false);

  const userA = testDb.createUser({ name: 'User A', email: 'a@example.com', passwordHash: hash });
  const userB = testDb.createUser({ name: 'User B', email: 'b@example.com', passwordHash: hash });

  const saved = testDb.saveScan({
    userId: userA.id,
    inputType: 'sms',
    rawInput: 'Share OTP 998877 to 9876543210 immediately',
    extractedUrls: [],
    riskScore: 82,
    riskLevel: 'High',
    verificationStatus: 'verified',
    summary: 'High risk OTP lure',
    recommendations: ['Do not reply'],
    domainComparison: [],
    mcpTrace: [],
    signals: [],
  });

  assert.ok(!saved.maskedInput.includes('998877'));
  assert.equal(testDb.getScansForUser(userA.id).length, 1);
  assert.equal(testDb.getScansForUser(userB.id).length, 0);
  assert.equal(testDb.getScanByIdForUser(saved.scanId, userB.id), null);
  testDb.close();
});

test('Security Guard preferences persist, clamp invalid lock timers, and update password securely', () => {
  const testDb = new AppDatabase(':memory:');
  const initialHash = hashPassword('InitialPass!2026');
  const user = testDb.createUser({ name: 'Guard User', email: 'guard@example.com', passwordHash: initialHash });

  assert.equal(user.strict_guard, 1);
  assert.equal(user.auto_lock_minutes, 0);

  const updated = testDb.updateSecurityPreferences(user.id, false, 15);
  assert.ok(updated);
  assert.equal(updated.strict_guard, 0);
  assert.equal(updated.auto_lock_minutes, 15);

  const clamped = testDb.updateSecurityPreferences(user.id, true, 99);
  assert.ok(clamped);
  assert.equal(clamped.strict_guard, 1);
  assert.equal(clamped.auto_lock_minutes, 0);

  const nextHash = hashPassword('UpdatedPass!2026');
  testDb.updateUserPassword(user.id, nextHash);
  const reloaded = testDb.getUserById(user.id);
  assert.ok(reloaded);
  assert.equal(verifyPassword('InitialPass!2026', reloaded.password_hash), false);
  assert.equal(verifyPassword('UpdatedPass!2026', reloaded.password_hash), true);

  testDb.close();
});

test('WhatsApp APK/hijack, Email Reply-To/attachment, and Call/UPI scams trigger high-severity signals', () => {
  const waRes = analyzeMessageContent(
    'Download Wedding_Invitation.apk and send the 6-digit code sent by mistake. Earn Rs 5000 daily by liking YouTube videos.',
    '+6281234567890',
    undefined,
    'whatsapp'
  );
  assert.ok(waRes.signals.some((s) => s.key === 'whatsapp_apk_lure'));
  assert.ok(waRes.signals.some((s) => s.key === 'whatsapp_hijack_code'));
  assert.ok(waRes.signals.some((s) => s.key === 'sender_unusual_intl_prefix'));

  const emailRes = analyzeMessageContent(
    'Reply-To: claim@protonmail.com\nOpen the attached Invoice_22.zip and confirm updated bank details.',
    'Finance Desk <alerts@company.com>',
    'Overdue Invoice',
    'email'
  );
  assert.ok(emailRes.signals.some((s) => s.key === 'email_reply_to_mismatch'));
  assert.ok(emailRes.signals.some((s) => s.key === 'email_dangerous_attachment'));

  const callRes = analyzeMessageContent(
    'CBI officer said I am under digital arrest for a FedEx parcel and must enter my UPI PIN to receive a refund.',
    '+919900000000',
    undefined,
    'call'
  );
  assert.ok(callRes.signals.some((s) => s.key === 'call_digital_arrest'));
  assert.ok(callRes.signals.some((s) => s.key === 'upi_receive_trick'));

  const testDb = new AppDatabase(':memory:');
  const user = testDb.createUser({
    name: 'Channel User',
    email: 'channels@example.com',
    passwordHash: hashPassword('StrongPass!2026'),
  });
  const savedWa = testDb.saveScan({
    userId: user.id,
    inputType: 'whatsapp',
    rawInput: 'Download Wedding_Invitation.apk',
    extractedUrls: [],
    riskScore: 76,
    riskLevel: 'High',
    verificationStatus: 'verified',
    summary: 'WhatsApp APK lure',
    recommendations: ['Block & report'],
    domainComparison: [],
    mcpTrace: [],
    signals: [],
  });
  const savedCall = testDb.saveScan({
    userId: user.id,
    inputType: 'call',
    rawInput: 'Digital arrest threat',
    extractedUrls: [],
    riskScore: 80,
    riskLevel: 'High',
    verificationStatus: 'verified',
    summary: 'Digital arrest scam',
    recommendations: ['Hang up'],
    domainComparison: [],
    mcpTrace: [],
    signals: [],
  });
  assert.ok(savedWa.scanId);
  assert.ok(savedCall.scanId);
  assert.equal(testDb.getScansForUser(user.id).length, 2);

  const other = testDb.createUser({
    name: 'Other User',
    email: 'other@example.com',
    passwordHash: hashPassword('StrongPass!2026'),
  });
  testDb.saveFeedback({ scanId: savedWa.scanId, userId: user.id, verdict: 'accurate', notes: 'Caught APK lure' });

  const summary = testDb.getDatabaseSummaryForUser(user.id);
  assert.equal(summary.scanCount, 2);
  assert.equal(summary.feedbackCount, 1);
  assert.equal(testDb.getFeedbackForUser(other.id).length, 0);
  assert.equal(testDb.deleteAllScansForUser(other.id), 0);
  assert.equal(testDb.deleteAllScansForUser(user.id), 2);
  assert.equal(testDb.getScansForUser(user.id).length, 0);
  testDb.close();
});

test('Login session tracking records active logins, enforces logout/revocation, and omits password hashes', () => {
  const testDb = new AppDatabase(':memory:');
  const hash = hashPassword('StrongPass!2026');
  const admin = testDb.createUser({ name: 'Admin User', email: 'admin@example.com', passwordHash: hash, role: 'admin' });
  const member = testDb.createUser({ name: 'Member User', email: 'member@example.com', passwordHash: hash, role: 'user' });

  const adminSes = testDb.createLoginSession({
    userId: admin.id,
    userName: admin.name,
    email: admin.email,
    role: admin.role,
    eventType: 'login',
    deviceLabel: 'Chrome · Windows',
  });
  const memberSes = testDb.createLoginSession({
    userId: member.id,
    userName: member.name,
    email: member.email,
    role: member.role,
    eventType: 'login',
    deviceLabel: 'Safari · iPhone',
  });

  assert.equal(testDb.getActiveLoginSessions().length, 2);
  assert.equal(testDb.getLoginHistory().length, 2);

  // User cannot end another user's session via endLoginSessionForUser
  assert.equal(testDb.endLoginSessionForUser(adminSes.id, member.id), false);
  assert.equal(testDb.getLoginSessionById(adminSes.id)?.status, 'active');

  // Admin revoking member's session immediately closes it
  assert.equal(testDb.endLoginSession(memberSes.id, 'revoked'), true);
  assert.equal(testDb.getLoginSessionById(memberSes.id)?.status, 'revoked');
  assert.equal(testDb.getActiveLoginSessions().length, 1);

  // Registered user summary never includes password hashes
  const summaries = testDb.getRegisteredUsersSummary();
  assert.equal(summaries.length, 2);
  assert.equal('password_hash' in summaries[0], false);

  const stats = testDb.getAdminOverviewStats();
  assert.equal(stats.activeSessionCount, 1);
  assert.equal(stats.totalLoginEvents, 2);

  // Own logout closes session
  assert.equal(testDb.endLoginSessionForUser(adminSes.id, admin.id), true);
  assert.equal(testDb.getActiveLoginSessions().length, 0);
  testDb.close();
});



