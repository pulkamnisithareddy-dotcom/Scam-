import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Lock,
  LogOut,
  Power,
  RefreshCw,
  Server,
  ShieldCheck,
  UserCheck,
  Users,
  Wrench,
} from 'lucide-react';
import type {
  AdminLoginsResponse,
  DiscoveredMcpTool,
  McpServerHealth,
  ToolExecutionLog,
} from '../types';
import { apiRequest } from '../utils/api';

interface AdminOverviewResponse {
  servers: McpServerHealth[];
  tools: DiscoveredMcpTool[];
  logs: ToolExecutionLog[];
  stats: {
    userCount: number;
    activeSessionCount: number;
    totalLoginEvents: number;
    totalScans: number;
    highRisk: number;
    mediumRisk: number;
    lowRisk: number;
    unverified: number;
    feedbackTotals: Array<{ verdict: string; count: number }>;
    toolStats: Array<{ toolName: string; calls: number; successes: number; failures: number; avgDurationMs: number }>;
  };
}

type LoginTab = 'active' | 'history' | 'users';

export function AdminDashboard() {
  const [data, setData] = useState<AdminOverviewResponse | null>(null);
  const [logins, setLogins] = useState<AdminLoginsResponse | null>(null);
  const [activeTab, setActiveTab] = useState<LoginTab>('active');
  const [loading, setLoading] = useState(true);
  const [busyServer, setBusyServer] = useState<string | null>(null);
  const [revokingId, setRevokingId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function loadAll() {
    setLoading(true);
    setError('');
    try {
      const [overviewRes, loginsRes] = await Promise.all([
        apiRequest<AdminOverviewResponse>('/api/admin/overview'),
        apiRequest<AdminLoginsResponse>('/api/admin/logins'),
      ]);
      setData(overviewRes);
      setLogins(loginsRes);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load admin console data.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadAll();
  }, []);

  async function handleToggleServer(serverName: string, currentStatus: string) {
    setBusyServer(serverName);
    setError('');
    setNotice('');
    try {
      const action = currentStatus === 'connected' ? 'disconnect' : 'connect';
      await apiRequest(`/api/admin/mcp/${encodeURIComponent(serverName)}/toggle`, {
        method: 'POST',
        body: JSON.stringify({ action }),
      });
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update MCP server state.');
    } finally {
      setBusyServer(null);
    }
  }

  async function handleRevokeSession(sessionId: string, userName: string) {
    setRevokingId(sessionId);
    setError('');
    setNotice('');
    try {
      await apiRequest(`/api/admin/sessions/${encodeURIComponent(sessionId)}/revoke`, {
        method: 'POST',
      });
      setNotice(`Signed out ${userName}'s active session.`);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not end that session.');
    } finally {
      setRevokingId(null);
    }
  }

  function formatEventLabel(eventType: 'login' | 'register' | 'admin_claim') {
    if (eventType === 'register') return 'New Account';
    if (eventType === 'admin_claim') return 'Admin Setup';
    return 'Sign In';
  }

  function renderStatusBadge(status: 'active' | 'logged_out' | 'revoked') {
    if (status === 'active') {
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/40 bg-emerald-950/60 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
          Active
        </span>
      );
    }
    if (status === 'revoked') {
      return (
        <span className="inline-flex items-center rounded-full border border-rose-500/40 bg-rose-950/60 px-2.5 py-0.5 text-[11px] font-semibold text-rose-300">
          Revoked
        </span>
      );
    }
    return (
      <span className="inline-flex items-center rounded-full border border-[#2D5086] bg-[#0B192E] px-2.5 py-0.5 text-[11px] font-medium text-[#94A3B8]">
        Signed Out
      </span>
    );
  }

  function renderRoleBadge(role: 'user' | 'admin') {
    return role === 'admin' ? (
      <span className="inline-flex items-center rounded-full border border-indigo-500/45 bg-indigo-950/60 px-2 py-0.5 text-[11px] font-semibold text-indigo-200">
        Admin
      </span>
    ) : (
      <span className="inline-flex items-center rounded-full border border-sky-500/35 bg-sky-950/50 px-2 py-0.5 text-[11px] font-medium text-sky-200">
        User
      </span>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-indigo-300">
            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Administrator Only</span>
          </div>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold bg-gradient-to-r from-white via-sky-100 to-cyan-300 bg-clip-text text-transparent">
            Admin Console &amp; Login Monitor
          </h1>
          <p className="mt-1.5 text-sm text-[#94A3B8]">
            Private view of who is logged into SurakshaNetra, session controls, live MCP health, and platform metrics.
          </p>
        </div>
        <button
          onClick={() => void loadAll()}
          className="inline-flex items-center gap-2 rounded-lg border border-[#2D5086] bg-[#112440] px-4 py-2 text-xs font-semibold text-sky-200 hover:bg-[#163055] transition-colors whitespace-nowrap shrink-0"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
          <span>Refresh</span>
        </button>
      </div>

      {/* Privacy Guarantee Banner */}
      <div className="flex items-start gap-3 rounded-xl border border-emerald-500/35 bg-emerald-950/35 px-4 py-3 text-xs text-emerald-200">
        <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
        <p className="leading-relaxed">
          <strong className="font-semibold text-emerald-100">Strict login privacy enforced:</strong> Only administrator accounts can access login records, active sessions, or registered users. Standard users can never view anyone else&apos;s login activity or email address.
        </p>
      </div>

      {error && (
        <div role="alert" className="rounded-lg border border-rose-500/45 bg-rose-950/50 px-4 py-3 text-xs text-rose-200">
          {error}
        </div>
      )}

      {notice && (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-500/45 bg-emerald-950/45 px-4 py-3 text-xs text-emerald-200">
          <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" aria-hidden="true" />
          <span>{notice}</span>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {[
          { label: 'Active Logins Now', value: data?.stats.activeSessionCount ?? 0, bg: 'bg-emerald-950/45 border-emerald-500/40', color: 'text-emerald-300' },
          { label: 'Total Sign-Ins', value: data?.stats.totalLoginEvents ?? 0, bg: 'bg-cyan-950/45 border-cyan-500/40', color: 'text-cyan-300' },
          { label: 'Registered Users', value: data?.stats.userCount ?? 0, bg: 'bg-[#112440] border-[#233F6B]', color: 'text-sky-300' },
          { label: 'Platform Scans', value: data?.stats.totalScans ?? 0, bg: 'bg-purple-950/45 border-purple-500/40', color: 'text-purple-300' },
          { label: 'High-Risk Flagged', value: data?.stats.highRisk ?? 0, bg: 'bg-rose-950/45 border-rose-500/40', color: 'text-rose-300' },
        ].map((item) => (
          <div key={item.label} className={`rounded-xl border ${item.bg} p-5`}>
            <div className="text-xs font-medium text-[#94A3B8]">{item.label}</div>
            <div className={`mt-2 font-mono text-2xl font-bold tabular-nums ${item.color}`}>
              {loading ? '—' : item.value}
            </div>
          </div>
        ))}
      </div>

      {/* App Logins & Sessions Section */}
      <div className="rounded-xl border border-[#233F6B] bg-[#112440] p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <UserCheck className="h-5 w-5 text-emerald-400 shrink-0" aria-hidden="true" />
            <div>
              <h2 className="font-display text-base font-semibold text-[#F1F5F9]">App Logins &amp; Active Sessions</h2>
              <p className="text-xs text-[#94A3B8]">
                Track every account currently logged in, device summary, sign-in timestamps, and session status.
              </p>
            </div>
          </div>

          <div className="inline-flex rounded-lg border border-[#233F6B] bg-[#0B192E] p-1 text-xs shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('active')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-semibold transition-colors whitespace-nowrap ${
                activeTab === 'active'
                  ? 'bg-emerald-500/25 text-emerald-200 border border-emerald-500/40'
                  : 'text-[#94A3B8] hover:text-sky-100'
              }`}
            >
              <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Active ({logins?.activeSessions.length ?? 0})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('history')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-semibold transition-colors whitespace-nowrap ${
                activeTab === 'history'
                  ? 'bg-sky-500/25 text-sky-100 border border-sky-500/40'
                  : 'text-[#94A3B8] hover:text-sky-100'
              }`}
            >
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              <span>History ({logins?.loginHistory.length ?? 0})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('users')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-semibold transition-colors whitespace-nowrap ${
                activeTab === 'users'
                  ? 'bg-indigo-500/25 text-indigo-100 border border-indigo-500/40'
                  : 'text-[#94A3B8] hover:text-sky-100'
              }`}
            >
              <Users className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Accounts ({logins?.users.length ?? 0})</span>
            </button>
          </div>
        </div>

        {/* Active Sessions Tab */}
        {activeTab === 'active' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#233F6B] text-[#94A3B8]">
                <tr>
                  <th className="pb-2.5 pr-4 font-semibold">User</th>
                  <th className="pb-2.5 pr-4 font-semibold">Email</th>
                  <th className="pb-2.5 pr-4 font-semibold">Role</th>
                  <th className="pb-2.5 pr-4 font-semibold">Device</th>
                  <th className="pb-2.5 pr-4 font-semibold">Signed In</th>
                  <th className="pb-2.5 pr-4 font-semibold">Last Active</th>
                  <th className="pb-2.5 text-right font-semibold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1C3254]">
                {(logins?.activeSessions ?? []).map((s) => {
                  const isCurrent = s.id === logins?.currentSessionId;
                  return (
                    <tr key={s.id} className="hover:bg-[#163055]/40 transition-colors">
                      <td className="py-3 pr-4 font-semibold text-[#F1F5F9] whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <span>{s.userName}</span>
                          {isCurrent && (
                            <span className="rounded bg-cyan-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-cyan-200 border border-cyan-500/35">
                              You
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 pr-4 font-mono text-[#CBD5E1] whitespace-nowrap">{s.email}</td>
                      <td className="py-3 pr-4 whitespace-nowrap">{renderRoleBadge(s.role)}</td>
                      <td className="py-3 pr-4 text-[#CBD5E1] whitespace-nowrap">{s.deviceLabel}</td>
                      <td className="py-3 pr-4 font-mono text-[#94A3B8] tabular-nums whitespace-nowrap">
                        {new Date(s.loginAt).toLocaleString()}
                      </td>
                      <td className="py-3 pr-4 font-mono text-emerald-300 tabular-nums whitespace-nowrap">
                        {new Date(s.lastSeenAt).toLocaleString()}
                      </td>
                      <td className="py-3 text-right whitespace-nowrap">
                        {isCurrent ? (
                          <span className="text-[11px] text-[#94A3B8]">Current</span>
                        ) : (
                          <button
                            type="button"
                            disabled={revokingId === s.id}
                            onClick={() => void handleRevokeSession(s.id, s.userName)}
                            className="inline-flex items-center gap-1 rounded-md border border-rose-500/45 bg-rose-950/50 px-2.5 py-1 text-[11px] font-semibold text-rose-200 hover:bg-rose-500/25 disabled:opacity-60 transition-colors"
                          >
                            <LogOut className="h-3 w-3" aria-hidden="true" />
                            <span>{revokingId === s.id ? 'Ending...' : 'Sign Out'}</span>
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
                {!loading && (logins?.activeSessions.length ?? 0) === 0 && (
                  <tr>
                    <td colSpan={7} className="py-6 text-center text-[#94A3B8]">
                      No active login sessions recorded yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* Full Login History Tab */}
        {activeTab === 'history' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#233F6B] text-[#94A3B8]">
                <tr>
                  <th className="pb-2.5 pr-4 font-semibold">User</th>
                  <th className="pb-2.5 pr-4 font-semibold">Email</th>
                  <th className="pb-2.5 pr-4 font-semibold">Role</th>
                  <th className="pb-2.5 pr-4 font-semibold">Event</th>
                  <th className="pb-2.5 pr-4 font-semibold">Device</th>
                  <th className="pb-2.5 pr-4 font-semibold">Signed In</th>
                  <th className="pb-2.5 pr-4 font-semibold">Ended At</th>
                  <th className="pb-2.5 text-right font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1C3254]">
                {(logins?.loginHistory ?? []).map((s) => (
                  <tr key={s.id} className="hover:bg-[#163055]/40 transition-colors">
                    <td className="py-3 pr-4 font-semibold text-[#F1F5F9] whitespace-nowrap">{s.userName}</td>
                    <td className="py-3 pr-4 font-mono text-[#CBD5E1] whitespace-nowrap">{s.email}</td>
                    <td className="py-3 pr-4 whitespace-nowrap">{renderRoleBadge(s.role)}</td>
                    <td className="py-3 pr-4 text-sky-200 whitespace-nowrap">{formatEventLabel(s.eventType)}</td>
                    <td className="py-3 pr-4 text-[#CBD5E1] whitespace-nowrap">{s.deviceLabel}</td>
                    <td className="py-3 pr-4 font-mono text-[#94A3B8] tabular-nums whitespace-nowrap">
                      {new Date(s.loginAt).toLocaleString()}
                    </td>
                    <td className="py-3 pr-4 font-mono text-[#94A3B8] tabular-nums whitespace-nowrap">
                      {s.logoutAt ? new Date(s.logoutAt).toLocaleString() : '—'}
                    </td>
                    <td className="py-3 text-right whitespace-nowrap">{renderStatusBadge(s.status)}</td>
                  </tr>
                ))}
                {!loading && (logins?.loginHistory.length ?? 0) === 0 && (
                  <tr>
                    <td colSpan={8} className="py-6 text-center text-[#94A3B8]">
                      No login events recorded yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* Registered Accounts Tab */}
        {activeTab === 'users' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#233F6B] text-[#94A3B8]">
                <tr>
                  <th className="pb-2.5 pr-4 font-semibold">Name</th>
                  <th className="pb-2.5 pr-4 font-semibold">Email</th>
                  <th className="pb-2.5 pr-4 font-semibold">Role</th>
                  <th className="pb-2.5 pr-4 font-semibold">Active Sessions</th>
                  <th className="pb-2.5 pr-4 font-semibold">Last Login</th>
                  <th className="pb-2.5 text-right font-semibold">Joined</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1C3254]">
                {(logins?.users ?? []).map((u) => (
                  <tr key={u.id} className="hover:bg-[#163055]/40 transition-colors">
                    <td className="py-3 pr-4 font-semibold text-[#F1F5F9] whitespace-nowrap">{u.name}</td>
                    <td className="py-3 pr-4 font-mono text-[#CBD5E1] whitespace-nowrap">{u.email}</td>
                    <td className="py-3 pr-4 whitespace-nowrap">{renderRoleBadge(u.role)}</td>
                    <td className="py-3 pr-4 whitespace-nowrap">
                      {u.activeSessions > 0 ? (
                        <span className="font-mono font-semibold text-emerald-300 tabular-nums">
                          {u.activeSessions} online
                        </span>
                      ) : (
                        <span className="text-[#94A3B8]">Offline</span>
                      )}
                    </td>
                    <td className="py-3 pr-4 font-mono text-[#94A3B8] tabular-nums whitespace-nowrap">
                      {u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleString() : 'Never'}
                    </td>
                    <td className="py-3 text-right font-mono text-[#94A3B8] tabular-nums whitespace-nowrap">
                      {new Date(u.createdAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
                {!loading && (logins?.users.length ?? 0) === 0 && (
                  <tr>
                    <td colSpan={6} className="py-6 text-center text-[#94A3B8]">
                      No registered accounts found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Connected MCP Servers */}
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <Server className="h-4 w-4 text-purple-400" aria-hidden="true" />
          <h2 className="font-display text-base font-semibold text-[#F1F5F9]">Connected MCP Servers</h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {(data?.servers ?? []).map((srv) => (
            <div key={srv.serverName} className="rounded-xl border border-[#233F6B] bg-[#112440] p-5 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="font-display text-sm font-semibold text-[#F1F5F9]">{srv.displayName}</div>
                  <span
                    className={`text-xs font-semibold whitespace-nowrap ${
                      srv.status === 'connected' ? 'text-emerald-300' : 'text-rose-300'
                    }`}
                  >
                    {srv.status === 'connected' ? 'Connected' : 'Disconnected'}
                  </span>
                </div>
                <div className="mt-1 font-mono text-xs text-[#94A3B8]">{srv.serverName}</div>
                <div className="mt-3 text-xs text-[#CBD5E1]">
                  <span className="text-[#94A3B8]">Tools ({srv.toolCount}): </span>
                  <span className="font-mono text-purple-300 font-medium">{srv.tools.length > 0 ? srv.tools.join(', ') : 'None discovered'}</span>
                </div>
                {srv.lastError && <div className="mt-2 text-xs text-rose-300">{srv.lastError}</div>}
              </div>

              <button
                type="button"
                disabled={busyServer === srv.serverName}
                onClick={() => void handleToggleServer(srv.serverName, srv.status)}
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                  srv.status === 'connected'
                    ? 'border-rose-500/45 bg-rose-950/50 text-rose-200 hover:bg-rose-500/20'
                    : 'border-emerald-500/45 bg-emerald-950/50 text-emerald-200 hover:bg-emerald-500/20'
                }`}
              >
                <Power className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{srv.status === 'connected' ? 'Simulate Disconnect' : 'Reconnect Server'}</span>
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Discovered Tools */}
      <div className="rounded-xl border border-[#233F6B] bg-[#112440] p-6">
        <div className="flex items-center gap-2">
          <Wrench className="h-4 w-4 text-teal-400" aria-hidden="true" />
          <h2 className="font-display text-base font-semibold text-[#F1F5F9]">Discovered Tools (via MCP tools/list)</h2>
        </div>
        <div className="mt-4 divide-y divide-[#1C3254]">
          {(data?.tools ?? []).map((tool) => (
            <div key={tool.name} className="py-3 flex flex-col sm:flex-row sm:items-start justify-between gap-2">
              <div>
                <div className="font-mono text-xs font-semibold text-purple-300">{tool.name}</div>
                <div className="mt-1 text-xs text-[#CBD5E1] max-w-2xl">{tool.description}</div>
              </div>
              <div className="font-mono text-xs text-[#94A3B8] shrink-0">{tool.serverName}</div>
            </div>
          ))}
          {!loading && (data?.tools.length ?? 0) === 0 && (
            <div className="py-6 text-xs text-[#94A3B8]">No MCP tools are currently discovered. Reconnect servers above.</div>
          )}
        </div>
      </div>

      {/* Recent Tool Execution Logs */}
      <div className="rounded-xl border border-[#233F6B] bg-[#112440] p-6">
        <h2 className="font-display text-base font-semibold text-[#F1F5F9]">Recent Tool Execution Logs</h2>
        <p className="mt-1 text-xs text-[#94A3B8]">Logs tool names, status, and duration without recording sensitive message contents.</p>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#233F6B] text-[#94A3B8]">
              <tr>
                <th className="pb-2 pr-4 font-semibold">Timestamp</th>
                <th className="pb-2 pr-4 font-semibold">Server</th>
                <th className="pb-2 pr-4 font-semibold">Tool</th>
                <th className="pb-2 pr-4 font-semibold">Status</th>
                <th className="pb-2 text-right font-semibold">Duration</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1C3254] font-mono">
              {(data?.logs ?? []).map((log) => (
                <tr key={log.id}>
                  <td className="py-2 pr-4 text-[#94A3B8] tabular-nums whitespace-nowrap">{new Date(log.created_at).toLocaleString()}</td>
                  <td className="py-2 pr-4 text-[#CBD5E1] whitespace-nowrap">{log.server_name}</td>
                  <td className="py-2 pr-4 text-purple-300 font-medium whitespace-nowrap">{log.tool_name}</td>
                  <td className={`py-2 pr-4 font-semibold whitespace-nowrap ${log.status === 'success' ? 'text-emerald-300' : 'text-rose-300'}`}>
                    {log.status}
                  </td>
                  <td className="py-2 text-right text-[#94A3B8] tabular-nums whitespace-nowrap">{log.duration_ms} ms</td>
                </tr>
              ))}
              {!loading && (data?.logs.length ?? 0) === 0 && (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-[#94A3B8] font-sans">
                    No tool calls logged yet. Run a scan to observe live MCP execution logs.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
