export type Language = 'en' | 'te';
export type ScanInputType = 'sms' | 'whatsapp' | 'email' | 'call' | 'url' | 'screenshot' | 'qr';
export type RiskLevel = 'Low' | 'Medium' | 'High' | 'Unverified';

export type AppView =
  | 'welcome'
  | 'dashboard'
  | 'guard'
  | 'whatsapp'
  | 'sms'
  | 'email'
  | 'call'
  | 'url'
  | 'screenshot'
  | 'result'
  | 'history'
  | 'database'
  | 'assistant'
  | 'awareness'
  | 'admin'
  | 'profile';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: 'user' | 'admin';
  preferredLanguage: Language;
  strictGuard?: boolean;
  autoLockMinutes?: number;
  createdAt: string;
}

export interface SecurityGuardStatus {
  strictGuard: boolean;
  autoLockMinutes: number;
  connectedMcpServers: number;
  totalMcpServers: number;
  activeMcpTools: number;
  highRiskAlerts: number;
  totalScans: number;
  reputationProviderConfigured: boolean;
  geminiConfigured: boolean;
  protections: {
    piiMasking: boolean;
    zeroFetchUrlGuard: boolean;
    promptInjectionShield: boolean;
    scryptPasswordHashing: boolean;
    inMemorySessionToken: boolean;
    rateLimiting: boolean;
  };
}

export interface SignalItem {
  key: string;
  toolName: string;
  category: string;
  severity: 'low' | 'medium' | 'high';
  title: string;
  explanation: string;
  evidence: string;
  weight: number;
}

export interface DomainComparisonItem {
  submittedDomain: string;
  brand: string;
  officialDomain: string;
  relation: 'official_match' | 'lookalike_warning' | 'unverified_external';
  explanation: string;
}

export interface McpTraceItem {
  serverName: string;
  toolName: string;
  status: 'success' | 'error' | 'timeout' | 'disconnected';
  durationMs: number;
  errorMessage?: string;
}

export interface ReportingChannel {
  name: string;
  url: string;
  phone: string;
  description: string;
}

export interface ReputationCheckItem {
  url: string;
  provider: string;
  status: string;
  verified: boolean;
  details: string;
}

export interface ScanReport {
  id?: string;
  scanId: string;
  createdAt: string;
  inputType: ScanInputType;
  maskedInput: string;
  senderInfo?: string;
  subjectInfo?: string;
  extractedUrls: string[];
  riskScore: number;
  riskLevel: RiskLevel;
  verificationStatus: 'verified' | 'partial' | 'unverified';
  summary: string;
  aiExplanation: string;
  geminiStatus?: 'active' | 'unavailable' | 'error';
  geminiNotice?: string;
  signals: SignalItem[];
  recommendations: string[];
  reportingChannels?: ReportingChannel[];
  domainComparison: DomainComparisonItem[];
  reputationChecks?: ReputationCheckItem[];
  mcpTrace: McpTraceItem[];
  agentSteps?: string[];
}

export interface DashboardStats {
  totalScans: number;
  highRiskAlerts: number;
  mediumRiskAlerts: number;
  lowRiskScans: number;
  unverifiedScans: number;
  avgRiskScore: number;
  byType: Array<{ inputType: string; count: number }>;
}

export interface RuntimeMeta {
  appName: string;
  adminClaimAvailable: boolean;
  geminiConfigured: boolean;
  reputationProviderConfigured: boolean;
  reputationProviderName: string;
  riskThresholds: { lowMax: number; mediumMax: number; highMin: number };
  reportingChannels: ReportingChannel[];
}

export interface McpServerHealth {
  serverName: string;
  displayName: string;
  status: 'connected' | 'disconnected' | 'error';
  toolCount: number;
  tools: string[];
  lastError: string;
  lastCheckedAt: string;
}

export interface DiscoveredMcpTool {
  serverName: string;
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
}

export interface ToolExecutionLog {
  id: string;
  server_name: string;
  tool_name: string;
  status: 'success' | 'error' | 'timeout' | 'disconnected';
  duration_ms: number;
  error_message: string;
  created_at: string;
}

export interface DatabaseOverview {
  engine: string;
  summary: {
    scanCount: number;
    signalCount: number;
    feedbackCount: number;
    byChannel: Array<{ channel: string; count: number }>;
  };
  scans: ScanReport[];
  signals: Array<{
    id: string;
    scanId: string;
    inputType: string;
    category: string;
    severity: 'low' | 'medium' | 'high';
    title: string;
    evidence: string;
    weight: number;
    createdAt: string;
  }>;
  feedback: Array<{
    id: string;
    scanId: string;
    verdict: string;
    notes: string;
    inputType: string;
    riskLevel: string;
    createdAt: string;
  }>;
  adminTotals: { totalUsers: number; totalAllScans: number } | null;
}

export interface AdminLoginSession {
  id: string;
  userId: string;
  userName: string;
  email: string;
  role: 'user' | 'admin';
  eventType: 'login' | 'register' | 'admin_claim';
  status: 'active' | 'logged_out' | 'revoked';
  deviceLabel: string;
  loginAt: string;
  lastSeenAt: string;
  logoutAt: string | null;
}

export interface AdminUserSummary {
  id: string;
  name: string;
  email: string;
  role: 'user' | 'admin';
  createdAt: string;
  lastLoginAt: string | null;
  activeSessions: number;
}

export interface AdminLoginsResponse {
  currentSessionId: string | null;
  activeSessions: AdminLoginSession[];
  loginHistory: AdminLoginSession[];
  users: AdminUserSummary[];
}

export interface PhishingCheckSummary {
  inputType: ScanInputType;
  riskScore: number;
  riskLevel: RiskLevel;
  verificationStatus: 'verified' | 'partial' | 'unverified';
  extractedUrls: string[];
  signals: SignalItem[];
  domainComparison: DomainComparisonItem[];
  recommendations: string[];
  sampleText: string;
}
