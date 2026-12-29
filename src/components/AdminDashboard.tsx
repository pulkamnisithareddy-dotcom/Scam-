import { useEffect, useState } from 'react';
import { Power, RefreshCw, Server, Wrench } from 'lucide-react';
import type { DiscoveredMcpTool, McpServerHealth, ToolExecutionLog } from '../types';
import { apiRequest } from '../utils/api';

interface AdminOverviewResponse {
  servers: McpServerHealth[];
  tools: DiscoveredMcpTool[];
  logs: ToolExecutionLog[];
  stats: {
    userCount: number;
    totalScans: number;
    highRisk: number;
    mediumRisk: number;
    lowRisk: number;
    unverified: number;
    feedbackTotals: Array<{ verdict: string; count: number }>;
    toolStats: Array<{ toolName: string; calls: number; successes: number; failures: number; avgDurationMs: number }>;
  };
}

export function AdminDashboard() {
  const [data, setData] = useState<AdminOverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyServer, setBusyServer] = useState<string | null>(null);
  const [error, setError] = useState('');

  async function loadOverview() {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest<AdminOverviewResponse>('/api/admin/overview');
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load admin MCP status.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadOverview();
  }, []);

  async function handleToggleServer(serverName: string, currentStatus: string) {
    setBusyServer(serverName);
    setError('');
    try {
      const action = currentStatus === 'connected' ? 'disconnect' : 'connect';
      await apiRequest(`/api/admin/mcp/${encodeURIComponent(serverName)}/toggle`, {
        method: 'POST',
        body: JSON.stringify({ action }),
      });
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update MCP server state.');
    } finally {
      setBusyServer(null);
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#2D1628]">Admin &amp; MCP Health</h1>
          <p className="mt-1.5 text-sm text-[#6B4A62]">
            Live MCP server connectivity, dynamic tools/list discovery, execution logs, and platform scan metrics.
          </p>
        </div>
        <button
          onClick={() => void loadOverview()}
          className="inline-flex items-center gap-2 rounded-lg border border-pink-300 bg-white px-4 py-2 text-xs font-semibold text-pink-800 hover:bg-pink-50 transition-colors whitespace-nowrap shrink-0"
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Refresh</span>
        </button>
      </div>

      {error && (
        <div role="alert" className="rounded-lg border border-rose-300 bg-rose-50 px-4 py-3 text-xs text-rose-800">
          {error}
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Registered Users', value: data?.stats.userCount ?? 0, bg: 'bg-white border-pink-200', color: 'text-pink-700' },
          { label: 'Total Platform Scans', value: data?.stats.totalScans ?? 0, bg: 'bg-purple-50 border-purple-200', color: 'text-purple-700' },
          { label: 'High-Risk Flagged', value: data?.stats.highRisk ?? 0, bg: 'bg-rose-50 border-rose-200', color: 'text-rose-700' },
          { label: 'Discovered MCP Tools', value: data?.tools.length ?? 0, bg: 'bg-teal-50 border-teal-200', color: 'text-teal-700' },
        ].map((item) => (
          <div key={item.label} className={`rounded-xl border ${item.bg} p-5`}>
            <div className="text-xs font-medium text-[#6B4A62]">{item.label}</div>
            <div className={`mt-2 font-mono text-2xl font-bold tabular-nums ${item.color}`}>
              {loading ? '—' : item.value}
            </div>
          </div>
        ))}
      </div>

      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <Server className="h-4 w-4 text-purple-600" aria-hidden="true" />
          <h2 className="font-display text-base font-semibold text-[#2D1628]">Connected MCP Servers</h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {(data?.servers ?? []).map((srv) => (
            <div key={srv.serverName} className="rounded-xl border border-pink-200 bg-white p-5 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="font-display text-sm font-semibold text-[#2D1628]">{srv.displayName}</div>
                  <span
                    className={`text-xs font-semibold whitespace-nowrap ${
                      srv.status === 'connected' ? 'text-emerald-700' : 'text-rose-700'
                    }`}
                  >
                    {srv.status === 'connected' ? 'Connected' : 'Disconnected'}
                  </span>
                </div>
                <div className="mt-1 font-mono text-xs text-[#6B4A62]">{srv.serverName}</div>
                <div className="mt-3 text-xs text-[#4A2B42]">
                  <span className="text-[#6B4A62]">Tools ({srv.toolCount}): </span>
                  <span className="font-mono text-purple-700 font-medium">{srv.tools.length > 0 ? srv.tools.join(', ') : 'None discovered'}</span>
                </div>
                {srv.lastError && <div className="mt-2 text-xs text-rose-700">{srv.lastError}</div>}
              </div>

              <button
                type="button"
                disabled={busyServer === srv.serverName}
                onClick={() => void handleToggleServer(srv.serverName, srv.status)}
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                  srv.status === 'connected'
                    ? 'border-rose-300 bg-rose-50 text-rose-800 hover:bg-rose-100'
                    : 'border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                }`}
              >
                <Power className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{srv.status === 'connected' ? 'Simulate Disconnect' : 'Reconnect Server'}</span>
              </button>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-xl border border-pink-200 bg-white p-6">
        <div className="flex items-center gap-2">
          <Wrench className="h-4 w-4 text-teal-600" aria-hidden="true" />
          <h2 className="font-display text-base font-semibold text-[#2D1628]">Discovered Tools (via MCP tools/list)</h2>
        </div>
        <div className="mt-4 divide-y divide-pink-100">
          {(data?.tools ?? []).map((tool) => (
            <div key={tool.name} className="py-3 flex flex-col sm:flex-row sm:items-start justify-between gap-2">
              <div>
                <div className="font-mono text-xs font-semibold text-purple-700">{tool.name}</div>
                <div className="mt-1 text-xs text-[#4A2B42] max-w-2xl">{tool.description}</div>
              </div>
              <div className="font-mono text-xs text-[#6B4A62] shrink-0">{tool.serverName}</div>
            </div>
          ))}
          {!loading && (data?.tools.length ?? 0) === 0 && (
            <div className="py-6 text-xs text-[#6B4A62]">No MCP tools are currently discovered. Reconnect servers above.</div>
          )}
        </div>
      </div>

      <div className="rounded-xl border border-pink-200 bg-white p-6">
        <h2 className="font-display text-base font-semibold text-[#2D1628]">Recent Tool Execution Logs</h2>
        <p className="mt-1 text-xs text-[#6B4A62]">Logs tool names, status, and duration without recording sensitive message contents.</p>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-pink-200 text-[#6B4A62]">
              <tr>
                <th className="pb-2 pr-4 font-semibold">Timestamp</th>
                <th className="pb-2 pr-4 font-semibold">Server</th>
                <th className="pb-2 pr-4 font-semibold">Tool</th>
                <th className="pb-2 pr-4 font-semibold">Status</th>
                <th className="pb-2 text-right font-semibold">Duration</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-pink-100 font-mono">
              {(data?.logs ?? []).map((log) => (
                <tr key={log.id}>
                  <td className="py-2 pr-4 text-[#6B4A62] tabular-nums whitespace-nowrap">{new Date(log.created_at).toLocaleString()}</td>
                  <td className="py-2 pr-4 text-[#4A2B42] whitespace-nowrap">{log.server_name}</td>
                  <td className="py-2 pr-4 text-purple-700 font-medium whitespace-nowrap">{log.tool_name}</td>
                  <td className={`py-2 pr-4 font-semibold whitespace-nowrap ${log.status === 'success' ? 'text-emerald-700' : 'text-rose-700'}`}>
                    {log.status}
                  </td>
                  <td className="py-2 text-right text-[#6B4A62] tabular-nums whitespace-nowrap">{log.duration_ms} ms</td>
                </tr>
              ))}
              {!loading && (data?.logs.length ?? 0) === 0 && (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-[#6B4A62] font-sans">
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
