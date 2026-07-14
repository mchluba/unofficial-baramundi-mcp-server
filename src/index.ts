import { randomUUID } from "node:crypto";
import { createServer, IncomingMessage, ServerResponse } from "node:http";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { isInitializeRequest } from "@modelcontextprotocol/sdk/types.js";
import { z } from "zod";
import { BaramundiClient } from "./baramundi-client.js";
import { getConfig } from "./config.js";
import { normalizeToolName, OPERATIONS } from "./operations.js";
import { CallArgs, Primitive } from "./types.js";

function logEvent(event: string, fields: Record<string, unknown>): void {
  const entry = {
    ts: new Date().toISOString(),
    event,
    ...fields
  };
  process.stderr.write(`${JSON.stringify(entry)}\n`);
}

function jsonResult(payload: unknown) {
  const text = JSON.stringify(payload, null, 2);
  const bounded = text.length > 16000 ? `${text.slice(0, 16000)}\n... truncated ...` : text;
  const structuredContent =
    typeof payload === "object" && payload !== null && !Array.isArray(payload)
      ? (payload as Record<string, unknown>)
      : { result: payload };

  return {
    content: [
      {
        type: "text" as const,
        text: bounded
      }
    ],
    structuredContent
  };
}

function normalizeString(value: unknown): string | undefined {
  if (typeof value !== "string") {
    return undefined;
  }

  const trimmed = value.trim();
  return trimmed.length ? trimmed : undefined;
}

function lower(value: string | undefined): string | undefined {
  return value ? value.toLowerCase() : undefined;
}

function toRecord(value: unknown): Record<string, unknown> | undefined {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }

  return undefined;
}

function toArray(value: unknown): unknown[] {
  if (Array.isArray(value)) {
    return value;
  }

  const record = toRecord(value);
  if (!record) {
    return [];
  }

  const candidates = ["items", "Items", "results", "Results", "data", "Data", "value", "Value"];
  for (const key of candidates) {
    const nested = record[key];
    if (Array.isArray(nested)) {
      return nested;
    }
  }

  return [];
}

function buildEndpointPathArgs(id: string | number, pathParams: string[]): Record<string, string | number> {
  const path: Record<string, string | number> = {};
  for (const param of pathParams) {
    const normalized = param.toLowerCase();
    if (normalized === "id" || normalized.endsWith("endpointid")) {
      path[param] = id;
    }
  }
  return path;
}

function buildNextCalls(operations: typeof OPERATIONS, id: string | number) {
  const preferredTools = new Set([
    "endpoints_getendpoint",
    "endpoints_getwindowsendpoint",
    "updatemanagement_getwindowsendpoint",
    "operatingsystems_getwindowsendpoint",
    "defensecontrol_getmicrosoftdefenderstatesbywindowsendpointid",
    "defensecontrol_getbitlockerstatesbywindowsendpointid"
  ].map(normalizeToolName));

  return operations
    .filter((operation) => operation.method === "GET")
    .map((operation) => {
      const path = buildEndpointPathArgs(id, operation.pathParams);
      if (!Object.keys(path).length) {
        return undefined;
      }

      return {
        toolName: operation.toolName,
        args: { path },
        preferred: preferredTools.has(operation.toolName)
      };
    })
    .filter((entry): entry is { toolName: string; args: { path: Record<string, string | number> }; preferred: boolean } =>
      Boolean(entry)
    )
    .sort((a, b) => Number(b.preferred) - Number(a.preferred) || a.toolName.localeCompare(b.toolName))
    .slice(0, 15);
}

function toPrimitive(value: unknown): Primitive | undefined {
  if (value === null) {
    return null;
  }

  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
    return value;
  }

  return undefined;
}

function normalizePathArgs(operation: (typeof OPERATIONS)[number], args: CallArgs | undefined): CallArgs {
  const normalizedPath: Record<string, Primitive> = { ...(args?.path ?? {}) };
  const normalizedQuery: Record<string, Primitive> = { ...(args?.query ?? {}) };

  for (const pathParam of operation.pathParams) {
    const existing = normalizedPath[pathParam];
    if (existing !== undefined && existing !== null && String(existing).trim() !== "") {
      continue;
    }

    const lower = pathParam.toLowerCase();
    const candidates = [pathParam];

    if (lower === "id") {
      candidates.push("endpointId", "EndpointId");
    }

    if (lower.endsWith("endpointid")) {
      candidates.push("id", "Id", "endpointId", "EndpointId");
    }

    let resolved: unknown;
    for (const key of candidates) {
      const candidate = normalizedQuery[key];
      if (candidate !== undefined && candidate !== null && String(candidate).trim() !== "") {
        resolved = candidate;
        break;
      }
    }

    const primitiveResolved = toPrimitive(resolved);
    if (primitiveResolved !== undefined) {
      normalizedPath[pathParam] = primitiveResolved;
    }
  }

  return {
    path: normalizedPath,
    query: normalizedQuery,
    body: args?.body
  };
}

function setCorsHeaders(res: ServerResponse): void {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Headers", "content-type,mcp-session-id,last-event-id");
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,DELETE,OPTIONS");
}

function buildOperationToolDescription(operation: (typeof OPERATIONS)[number]): string {
  const summary = normalizeString(operation.summary) ?? normalizeString(operation.description) ?? "baramundi API operation.";
  const parts = [summary, `HTTP ${operation.method} /${operation.module}${operation.path}.`];

  if (operation.pathParams.length > 0) {
    parts.push(`Path params: ${operation.pathParams.join(", ")}.`);
  }

  if (operation.queryParams.length > 0) {
    parts.push(`Query params: ${operation.queryParams.join(", ")}.`);
  }

  if (operation.hasBody) {
    parts.push("Accepts a JSON request body.");
  }

  if (operation.originalToolName && operation.originalToolName !== operation.toolName) {
    parts.push(`Original baramundi tool name: ${operation.originalToolName}.`);
  }

  return parts.join(" ");
}

function sendJsonRpcError(res: ServerResponse, statusCode: number, message: string): void {
  setCorsHeaders(res);
  res.statusCode = statusCode;
  res.setHeader("Content-Type", "application/json");
  res.end(
    JSON.stringify({
      jsonrpc: "2.0",
      error: {
        code: -32000,
        message
      },
      id: null
    })
  );
}

async function readJsonBody(req: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }

  if (chunks.length === 0) {
    return undefined;
  }

  const body = Buffer.concat(chunks).toString("utf-8");
  return JSON.parse(body);
}

function createMcpServer(client: BaramundiClient, config: ReturnType<typeof getConfig>) {
  const operations = OPERATIONS;
  const operationByToolName = new Map(operations.map((operation) => [operation.toolName, operation]));

  const server = new McpServer({
    name: "baramundi-mcp-server",
    version: "0.1.0"
  });

  const argsSchema = {
    path: z.record(z.string(), z.any()).optional(),
    query: z.record(z.string(), z.any()).optional(),
    body: z.any().optional()
  };

  server.registerTool(
    "health",
    {
      description: "Returns loaded schema/tool information and runtime config summary."
    },
    async () => {
      logEvent("tool.call", { tool: "health" });
      return jsonResult({
        status: "ok",
        loadedTools: operations.length,
        renamedTools: operations.filter((operation) => operation.originalToolName).length,
        allowWriteOperations: config.allowWriteOperations,
        serverUrl: config.serverUrl,
        hasApiKey: Boolean(config.apiKey),
        authMode: config.pfx ? "pfx" : "cert_key",
        ignoreGatewayCa: config.ignoreGatewayCa,
        hasGatewayCa: Boolean(config.gatewayCa)
      });
    }
  );

  server.registerTool(
    "list_operations",
    {
      description: "Lists all generated MCP tools with current tool name, original baramundi name, HTTP method, and route."
    },
    async () => {
      logEvent("tool.call", { tool: "list_operations" });
      return jsonResult(
        operations.map((op) => ({
          toolName: op.toolName,
          originalToolName: op.originalToolName ?? op.toolName,
          method: op.method,
          path: `/${op.module}${op.path}`,
          operationId: op.operationId
        }))
      );
    }
  );

  server.registerTool(
    "resolve_endpoint",
    {
      description:
        "Resolves one or more endpoint IDs from hostname/display name so follow-up tools can query endpoint-specific modules.",
      inputSchema: {
        hostname: z.string().optional(),
        displayName: z.string().optional(),
        strict: z.boolean().optional(),
        pageSize: z.number().int().min(1).max(200).optional()
      }
    },
    async (args: { hostname?: string; displayName?: string; strict?: boolean; pageSize?: number }) => {
      const hostname = normalizeString(args?.hostname);
      const displayName = normalizeString(args?.displayName);
      const strict = Boolean(args?.strict);
      const pageSize = Number.isFinite(args?.pageSize) ? Number(args.pageSize) : 100;

      if (!hostname && !displayName) {
        return jsonResult({
          resolved: false,
          reason: "Provide at least one of 'hostname' or 'displayName'.",
          matches: []
        });
      }

      const getEndpointsOperation = operationByToolName.get("endpoints_getendpoints");
      if (!getEndpointsOperation) {
        return jsonResult({
          resolved: false,
          reason: "Required operation 'endpoints_getendpoints' is not available.",
          matches: []
        });
      }

      const hostnameLower = lower(hostname);
      const displayNameLower = lower(displayName);

      const query: Record<string, string | number> = {
        Page: 0,
        PageSize: pageSize
      };

      // Prefer server-side host filter when available.
      if (hostname) {
        query.HostName = hostname;
      }

      // SearchQuery helps when HostName is not respected by backend.
      query.SearchQuery = displayName ?? hostname ?? "";

      const raw = await client.execute(getEndpointsOperation, { query });
      const rows = toArray(raw);

      const matches = rows
        .map((row) => {
          const item = toRecord(row);
          if (!item) {
            return undefined;
          }

          const rawId = item.Id ?? item.id;
          const id = typeof rawId === "string" || typeof rawId === "number" ? rawId : undefined;
          const hostNameValue = normalizeString(item.HostName ?? item.hostName ?? item.Hostname ?? item.hostname);
          const displayNameValue = normalizeString(item.DisplayName ?? item.displayName ?? item.Name ?? item.name);
          const endpointTypeValue = normalizeString(item.EndpointType ?? item.endpointType ?? item.Type ?? item.type);

          if (id === undefined) {
            return undefined;
          }

          const hostLower = lower(hostNameValue);
          const nameLower = lower(displayNameValue);

          const hostMatches = hostnameLower
            ? strict
              ? hostLower === hostnameLower
              : Boolean(hostLower && hostLower.includes(hostnameLower))
            : true;

          const nameMatches = displayNameLower
            ? strict
              ? nameLower === displayNameLower
              : Boolean(nameLower && nameLower.includes(displayNameLower))
            : true;

          if (!hostMatches || !nameMatches) {
            return undefined;
          }

          return {
            id,
            hostName: hostNameValue ?? null,
            displayName: displayNameValue ?? null,
            endpointType: endpointTypeValue ?? null,
            source: "endpoints.GetEndpoints",
            nextCalls: buildNextCalls(operations, id)
          };
        })
        .filter((entry): entry is {
          id: string | number;
          hostName: string | null;
          displayName: string | null;
          endpointType: string | null;
          source: string;
          nextCalls: Array<{ toolName: string; args: { path: Record<string, string | number> }; preferred: boolean }>;
        } =>
          Boolean(entry)
        );

      return jsonResult({
        resolved: matches.length === 1,
        strict,
        criteria: {
          hostname: hostname ?? null,
          displayName: displayName ?? null,
          pageSize
        },
        count: matches.length,
        matches,
        guidance:
          matches.length === 1
            ? "Use matches[0].nextCalls entries directly; they contain the correct path parameter names (id vs endpointId)."
            : "Refine search (strict=true or both hostname+displayName) to get a unique endpoint ID."
      });
    }
  );

  for (const operation of operations) {
    server.registerTool(
      operation.toolName,
      {
        description: buildOperationToolDescription(operation),
        inputSchema: argsSchema
      },
      async (args: CallArgs) => {
        const normalizedArgs = normalizePathArgs(operation, args);
        const startedAt = Date.now();
        logEvent("tool.call.start", {
          tool: operation.toolName,
          method: operation.method,
          route: `/${operation.module}${operation.path}`,
          hasPathArgs: Boolean(normalizedArgs.path && Object.keys(normalizedArgs.path).length),
          hasQueryArgs: Boolean(normalizedArgs.query && Object.keys(normalizedArgs.query).length),
          hasBody: normalizedArgs.body !== undefined
        });

        if (!config.allowWriteOperations && operation.method !== "GET") {
          logEvent("tool.call.blocked", {
            tool: operation.toolName,
            method: operation.method,
            reason: "write_operations_disabled"
          });
          return jsonResult({
            blocked: true,
            reason:
              "Write operation blocked. Set ALLOW_WRITE_OPERATIONS=true to enable POST/PUT/PATCH/DELETE calls.",
            method: operation.method,
            tool: operation.toolName
          });
        }

        try {
          const result = await client.execute(operation, normalizedArgs);
          logEvent("tool.call.success", {
            tool: operation.toolName,
            method: operation.method,
            durationMs: Date.now() - startedAt
          });
          return jsonResult(result);
        } catch (error: unknown) {
          if (String(error).includes("Missing path parameter:")) {
            const examplePath = Object.fromEntries(operation.pathParams.map((param) => [param, `<${param}>`]));
            return jsonResult({
              error: "Missing required path argument.",
              tool: operation.toolName,
              expectedPathParams: operation.pathParams,
              providedArgs: normalizedArgs,
              exampleArgs: {
                path: examplePath,
                query: normalizedArgs.query ?? {}
              },
              hint:
                "Resolve endpoint first via resolve_endpoint and reuse one entry from matches[0].nextCalls with args.path unchanged."
            });
          }

          logEvent("tool.call.error", {
            tool: operation.toolName,
            method: operation.method,
            durationMs: Date.now() - startedAt,
            error: String(error)
          });
          throw error;
        }
      }
    );
  }

  return server;
}

async function main(): Promise<void> {
  const config = getConfig();
  const client = new BaramundiClient(config, logEvent);
  const sessions = new Map<string, { transport: StreamableHTTPServerTransport; server: McpServer }>();

  const httpServer = createServer(async (req, res) => {
    try {
      setCorsHeaders(res);

      if (req.method === "OPTIONS") {
        res.statusCode = 204;
        res.end();
        return;
      }

      if ((req.url ?? "") !== config.httpPath) {
        res.statusCode = 404;
        res.end("Not Found");
        return;
      }

      const sessionIdHeader = req.headers["mcp-session-id"];
      const sessionId = Array.isArray(sessionIdHeader) ? sessionIdHeader[0] : sessionIdHeader;

      if (req.method === "POST") {
        let parsedBody: unknown;
        try {
          parsedBody = await readJsonBody(req);
        } catch {
          sendJsonRpcError(res, 400, "Invalid JSON request body.");
          return;
        }

        if (sessionId && sessions.has(sessionId)) {
          const state = sessions.get(sessionId)!;
          await state.transport.handleRequest(req, res, parsedBody);
          return;
        }

        if (!sessionId && isInitializeRequest(parsedBody)) {
          const mcpServer = createMcpServer(client, config);
          const transport = new StreamableHTTPServerTransport({
            sessionIdGenerator: () => randomUUID(),
            onsessioninitialized: (id) => {
              sessions.set(id, { transport, server: mcpServer });
              logEvent("http.session.initialized", { sessionId: id });
            }
          });

          transport.onclose = async () => {
            const sid = transport.sessionId;
            if (sid) {
              sessions.delete(sid);
              logEvent("http.session.closed", { sessionId: sid });
            }
            await mcpServer.close();
          };

          await mcpServer.connect(transport);
          await transport.handleRequest(req, res, parsedBody);
          return;
        }

        sendJsonRpcError(res, 400, "Bad Request: missing valid MCP session.");
        return;
      }

      if (req.method === "GET" || req.method === "DELETE") {
        if (req.method === "GET" && !sessionId) {
          setCorsHeaders(res);
          res.statusCode = 200;
          res.setHeader("Content-Type", "application/json");
          res.end(
            JSON.stringify({
              status: "ok",
              service: "baramundi-mcp-server",
              transport: "streamable-http",
              path: config.httpPath
            })
          );
          return;
        }

        if (!sessionId || !sessions.has(sessionId)) {
          sendJsonRpcError(res, 400, "Bad Request: missing valid MCP session.");
          return;
        }

        const state = sessions.get(sessionId)!;
        await state.transport.handleRequest(req, res);
        return;
      }

      sendJsonRpcError(res, 405, "Method Not Allowed.");
    } catch (error: unknown) {
      logEvent("http.request.error", { error: String(error) });
      if (!res.headersSent) {
        sendJsonRpcError(res, 500, "Internal server error.");
      }
    }
  });

  await new Promise<void>((resolve) => {
    httpServer.listen(config.httpPort, config.httpHost, () => resolve());
  });

  logEvent("server.http.started", {
    operations: OPERATIONS.length,
    serverUrl: config.serverUrl,
    allowWriteOperations: config.allowWriteOperations,
    host: config.httpHost,
    port: config.httpPort,
    path: config.httpPath
  });

  process.on("SIGINT", async () => {
    for (const state of sessions.values()) {
      await state.transport.close();
      await state.server.close();
    }
    httpServer.close(() => process.exit(0));
  });
}

main().catch((error: unknown) => {
  process.stderr.write(`Startup failure: ${String(error)}\\n`);
  process.exit(1);
});
