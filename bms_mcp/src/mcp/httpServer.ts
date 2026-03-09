import { createServer, type IncomingMessage, type Server as HttpServer, type ServerResponse } from "node:http";

import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";

import type { AppContext } from "../appContext.js";
import { AppError, ensureError } from "../errors.js";
import { createMcpServer } from "./createServer.js";

const MAX_REQUEST_BYTES = 1024 * 1024;

export async function startHttpServer(context: AppContext): Promise<HttpServer> {
  const server = createServer(async (request, response) => {
    await handleHttpRequest(context, request, response);
  });

  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(context.config.mcpPort, context.config.mcpHost, () => {
      server.off("error", reject);
      resolve();
    });
  });

  context.logger.info("http.server.started", {
    host: context.config.mcpHost,
    port: context.config.mcpPort,
    mcpPath: context.config.mcpPath,
    healthPath: context.config.healthPath
  });

  return server;
}

async function handleHttpRequest(
  context: AppContext,
  request: IncomingMessage,
  response: ServerResponse
): Promise<void> {
  try {
    const method = request.method ?? "GET";
    const url = new URL(request.url ?? "/", "http://localhost");

    if (method === "GET" && url.pathname === context.config.healthPath) {
      sendJson(response, 200, {
        status: "ok"
      });
      return;
    }

    if (url.pathname !== context.config.mcpPath) {
      sendJson(response, 404, {
        error: "Not Found"
      });
      return;
    }

    if (method === "POST") {
      await handleMcpPost(context, request, response);
      return;
    }

    if (method === "GET" || method === "DELETE") {
      sendJsonRpcError(response, 405, -32000, "Method not allowed.");
      return;
    }

    sendJsonRpcError(response, 405, -32000, "Method not allowed.");
  } catch (error) {
    const resolvedError = ensureError(error);
    context.logger.error("http.request.failed", {
      error: resolvedError
    });

    if (response.headersSent) {
      response.end();
      return;
    }

    const appError = resolvedError instanceof AppError ? resolvedError : undefined;
    sendJsonRpcError(
      response,
      appError?.statusCode ?? 500,
      -32603,
      appError?.expose ? appError.message : "Internal server error."
    );
  }
}

async function handleMcpPost(
  context: AppContext,
  request: IncomingMessage,
  response: ServerResponse
): Promise<void> {
  const requestBody = await readJsonBody(request);
  const mcpServer = createMcpServer(context);
  const transport = new StreamableHTTPServerTransport({
    sessionIdGenerator: undefined
  });

  response.on("close", () => {
    void transport.close();
    void mcpServer.close();
  });

  await mcpServer.connect(transport);
  await transport.handleRequest(request, response, requestBody);
}

async function readJsonBody(request: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];
  let bytesRead = 0;

  for await (const chunk of request) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    bytesRead += buffer.byteLength;

    if (bytesRead > MAX_REQUEST_BYTES) {
      throw new AppError({
        code: "request_too_large",
        message: "Request body is too large.",
        statusCode: 413
      });
    }

    chunks.push(buffer);
  }

  const body = Buffer.concat(chunks).toString("utf8").trim();
  if (body === "") {
    return {};
  }

  try {
    return JSON.parse(body) as unknown;
  } catch (error) {
    throw new AppError({
      code: "invalid_json_body",
      message: "Request body must be valid JSON.",
      statusCode: 400,
      cause: error
    });
  }
}

function sendJson(response: ServerResponse, statusCode: number, payload: unknown): void {
  response.statusCode = statusCode;
  response.setHeader("Content-Type", "application/json");
  response.end(JSON.stringify(payload));
}

function sendJsonRpcError(
  response: ServerResponse,
  statusCode: number,
  code: number,
  message: string
): void {
  sendJson(response, statusCode, {
    jsonrpc: "2.0",
    error: {
      code,
      message
    },
    id: null
  });
}
