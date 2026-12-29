import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import type { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { db } from '../db.ts';
import { createContentAnalysisMcpServer } from './servers/contentServer.ts';
import { createRiskDataMcpServer } from './servers/riskDataServer.ts';
import { createUrlIntelligenceMcpServer } from './servers/urlServer.ts';

export interface DiscoveredTool {
  serverName: string;
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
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

export interface McpCallTrace {
  serverName: string;
  toolName: string;
  status: 'success' | 'error' | 'timeout' | 'disconnected';
  durationMs: number;
  errorMessage?: string;
}

interface ManagedConnection {
  serverName: string;
  displayName: string;
  factory: () => Server;
  client: Client | null;
  server: Server | null;
  connected: boolean;
  lastError: string;
  lastCheckedAt: string;
  discoveredTools: DiscoveredTool[];
}

export class McpClientManager {
  private connections = new Map<string, ManagedConnection>();
  private initialized = false;

  constructor() {
    this.registerServer('content-analysis-server', 'Content & Language Analysis MCP', createContentAnalysisMcpServer);
    this.registerServer('url-intelligence-server', 'URL & Domain Intelligence MCP', createUrlIntelligenceMcpServer);
    this.registerServer('risk-data-server', 'Risk Scoring & Storage MCP', createRiskDataMcpServer);
  }

  private registerServer(serverName: string, displayName: string, factory: () => Server) {
    this.connections.set(serverName, {
      serverName,
      displayName,
      factory,
      client: null,
      server: null,
      connected: false,
      lastError: '',
      lastCheckedAt: new Date().toISOString(),
      discoveredTools: [],
    });
  }

  public async initialize(): Promise<void> {
    if (this.initialized) return;
    await Promise.all(Array.from(this.connections.keys()).map((name) => this.connectServer(name)));
    this.initialized = true;
  }

  public async connectServer(serverName: string): Promise<void> {
    const conn = this.connections.get(serverName);
    if (!conn) throw new Error(`Unknown MCP server: ${serverName}`);
    if (conn.connected && conn.client) return;

    try {
      const server = conn.factory();
      const client = new Client({ name: 'surakshanetra-agent-client', version: '1.0.0' }, { capabilities: {} });
      const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();

      await server.connect(serverTransport);
      await client.connect(clientTransport);

      // Real dynamic tool discovery via MCP tools/list
      const listed = await client.listTools();
      conn.server = server;
      conn.client = client;
      conn.connected = true;
      conn.lastError = '';
      conn.lastCheckedAt = new Date().toISOString();
      conn.discoveredTools = (listed.tools ?? []).map((t) => ({
        serverName,
        name: t.name,
        description: t.description ?? '',
        inputSchema: (t.inputSchema as Record<string, unknown>) ?? { type: 'object', properties: {} },
      }));
    } catch (err) {
      conn.connected = false;
      conn.lastError = err instanceof Error ? err.message : 'Failed to connect MCP server';
      conn.lastCheckedAt = new Date().toISOString();
      conn.discoveredTools = [];
    }
  }

  public async disconnectServer(serverName: string): Promise<void> {
    const conn = this.connections.get(serverName);
    if (!conn) throw new Error(`Unknown MCP server: ${serverName}`);
    try {
      await conn.client?.close();
    } catch {
      // Ignore close errors
    }
    try {
      await conn.server?.close();
    } catch {
      // Ignore close errors
    }
    conn.client = null;
    conn.server = null;
    conn.connected = false;
    conn.lastError = 'Disconnected manually by administrator.';
    conn.lastCheckedAt = new Date().toISOString();
    conn.discoveredTools = [];
  }

  /**
   * Dynamically discovers all currently available tools across connected MCP servers via tools/list.
   */
  public async discoverAllTools(): Promise<DiscoveredTool[]> {
    await this.initialize();
    const all: DiscoveredTool[] = [];
    for (const conn of this.connections.values()) {
      if (!conn.connected || !conn.client) continue;
      try {
        const listed = await conn.client.listTools();
        conn.discoveredTools = (listed.tools ?? []).map((t) => ({
          serverName: conn.serverName,
          name: t.name,
          description: t.description ?? '',
          inputSchema: (t.inputSchema as Record<string, unknown>) ?? { type: 'object', properties: {} },
        }));
        conn.lastCheckedAt = new Date().toISOString();
        all.push(...conn.discoveredTools);
      } catch (err) {
        conn.lastError = err instanceof Error ? err.message : 'tools/list failed';
        conn.lastCheckedAt = new Date().toISOString();
      }
    }
    return all;
  }

  public getServerForTool(toolName: string): ManagedConnection | null {
    for (const conn of this.connections.values()) {
      if (conn.discoveredTools.some((t) => t.name === toolName)) {
        return conn;
      }
    }
    // Static routing fallback so disconnected server errors are attributed accurately
    if (toolName === 'message_analysis_tool' || toolName === 'phishing_keyword_tool') {
      return this.connections.get('content-analysis-server') ?? null;
    }
    if (toolName === 'url_reputation_tool' || toolName === 'domain_analysis_tool') {
      return this.connections.get('url-intelligence-server') ?? null;
    }
    if (
      toolName === 'risk_assessment_tool' ||
      toolName === 'safety_recommendation_tool' ||
      toolName === 'scan_history_tool' ||
      toolName === 'save_scan_tool'
    ) {
      return this.connections.get('risk-data-server') ?? null;
    }
    return null;
  }

  /**
   * Executes a tool through the MCP client using JSON-RPC tools/call with timeout,
   * response validation, and privacy-safe audit logging.
   */
  public async callTool<T = unknown>(
    toolName: string,
    args: Record<string, unknown>,
    timeoutMs = 8000,
    options?: { skipLog?: boolean }
  ): Promise<{ ok: boolean; data?: T; trace: McpCallTrace }> {
    await this.initialize();
    const start = Date.now();
    const conn = this.getServerForTool(toolName);
    const serverName = conn?.serverName ?? 'unknown-server';

    if (!conn || !conn.connected || !conn.client) {
      const durationMs = Date.now() - start;
      const errorMessage = `MCP server "${serverName}" is disconnected; "${toolName}" could not be executed.`;
      if (!options?.skipLog) {
        try {
          db.logToolExecution({ serverName, toolName, status: 'disconnected', durationMs, errorMessage });
        } catch {
          // Never crash scan pipeline if log DB insert fails
        }
      }
      return {
        ok: false,
        trace: { serverName, toolName, status: 'disconnected', durationMs, errorMessage },
      };
    }

    let timer: NodeJS.Timeout | undefined;
    try {
      const timeoutPromise = new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error('MCP_TIMEOUT')), timeoutMs);
      });

      const response = (await Promise.race([
        conn.client.callTool({ name: toolName, arguments: args }),
        timeoutPromise,
      ])) as { isError?: boolean; content?: Array<{ type: string; text?: string }> };

      if (timer) clearTimeout(timer);
      const durationMs = Date.now() - start;

      const textBlock = response.content?.find((c) => c.type === 'text' && typeof c.text === 'string');
      if (!textBlock?.text) {
        throw new Error('MCP tool returned an empty or malformed response.');
      }

      const parsed = JSON.parse(textBlock.text) as T;
      if (response.isError) {
        const errMsg = typeof parsed === 'object' && parsed && 'error' in parsed ? String((parsed as { error: unknown }).error) : 'Tool reported an execution error.';
        if (!options?.skipLog) {
          try {
            db.logToolExecution({ serverName, toolName, status: 'error', durationMs, errorMessage: errMsg });
          } catch {
            // ignore
          }
        }
        return { ok: false, data: parsed, trace: { serverName, toolName, status: 'error', durationMs, errorMessage: errMsg } };
      }

      if (!options?.skipLog) {
        try {
          db.logToolExecution({ serverName, toolName, status: 'success', durationMs });
        } catch {
          // ignore
        }
      }

      return {
        ok: true,
        data: parsed,
        trace: { serverName, toolName, status: 'success', durationMs },
      };
    } catch (err) {
      if (timer) clearTimeout(timer);
      const durationMs = Date.now() - start;
      const isTimeout = err instanceof Error && err.message === 'MCP_TIMEOUT';
      const errorMessage = isTimeout
        ? `Tool "${toolName}" exceeded ${timeoutMs}ms timeout.`
        : err instanceof Error
        ? err.message
        : 'Unknown MCP invocation error.';

      if (!options?.skipLog) {
        try {
          db.logToolExecution({
            serverName,
            toolName,
            status: isTimeout ? 'timeout' : 'error',
            durationMs,
            errorMessage,
          });
        } catch {
          // ignore
        }
      }

      return {
        ok: false,
        trace: { serverName, toolName, status: isTimeout ? 'timeout' : 'error', durationMs, errorMessage },
      };
    }
  }

  public getHealth(): McpServerHealth[] {
    return Array.from(this.connections.values()).map((conn) => ({
      serverName: conn.serverName,
      displayName: conn.displayName,
      status: conn.connected ? 'connected' : conn.lastError ? 'disconnected' : 'error',
      toolCount: conn.discoveredTools.length,
      tools: conn.discoveredTools.map((t) => t.name),
      lastError: conn.lastError,
      lastCheckedAt: conn.lastCheckedAt,
    }));
  }
}

export const mcpManager = new McpClientManager();
