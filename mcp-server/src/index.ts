import { randomUUID } from "node:crypto";
import { createServer, IncomingMessage, ServerResponse } from "node:http";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { isInitializeRequest } from "@modelcontextprotocol/sdk/types.js";
import { z } from "zod";
import { BaramundiClient } from "./baramundi-client.js";
import { getConfig } from "./config.js";
import { OPERATIONS } from "./operations.js";
import { CallArgs } from "./types.js";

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

function setCorsHeaders(res: ServerResponse): void {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Headers", "content-type,mcp-session-id,last-event-id");
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,DELETE,OPTIONS");
}

function normalizeString(value: unknown): string | undefined {
  if (typeof value !== "string") {
    return undefined;
  }

  const trimmed = value.trim();
  return trimmed.length ? trimmed : undefined;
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

  for (const operation of operations) {
    server.registerTool(
      operation.toolName,
      {
        description: buildOperationToolDescription(operation),
        inputSchema: argsSchema
      },
      async (args: CallArgs) => {
        const startedAt = Date.now();
        logEvent("tool.call.start", {
          tool: operation.toolName,
          method: operation.method,
          route: `/${operation.module}${operation.path}`,
          hasPathArgs: Boolean(args?.path && Object.keys(args.path).length),
          hasQueryArgs: Boolean(args?.query && Object.keys(args.query).length),
          hasBody: args?.body !== undefined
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
          const result = await client.execute(operation, args ?? {});
          logEvent("tool.call.success", {
            tool: operation.toolName,
            method: operation.method,
            durationMs: Date.now() - startedAt
          });
          return jsonResult(result);
        } catch (error: unknown) {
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
