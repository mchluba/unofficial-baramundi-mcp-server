import dotenv from "dotenv";
import { z } from "zod";
import { BaramundiConfig } from "./types.js";

dotenv.config();

const envSchema = z.object({
  BARAMUNDI_SERVER_URL: z.string().url(),
  MCP_HTTP_HOST: z.string().default("0.0.0.0"),
  MCP_HTTP_PORT: z
    .string()
    .optional()
    .transform((v) => Number(v ?? 3001)),
  MCP_HTTP_PATH: z.string().default("/mcp"),
  BARAMUNDI_CLIENT_CERT_BASE64: z.string().optional(),
  BARAMUNDI_CLIENT_KEY_BASE64: z.string().optional(),
  BARAMUNDI_GATEWAY_CA_BASE64: z.string().optional(),
  BARAMUNDI_IGNORE_GATEWAY_CA: z
    .string()
    .optional()
    .transform((v) => {
      if (v === undefined) {
        return undefined;
      }

      return String(v).toLowerCase() === "true";
    }),
  ALLOW_WRITE_OPERATIONS: z
    .string()
    .optional()
    .transform((v) => String(v ?? "false").toLowerCase() === "true"),
  REQUEST_TIMEOUT_MS: z
    .string()
    .optional()
    .transform((v) => Number(v ?? 30000))
});

function decodeBase64(value: string | undefined): Buffer | undefined {
  if (!value) {
    return undefined;
  }

  return Buffer.from(value, "base64");
}

function normalizeServerUrl(url: string): string {
  const trimmed = url.replace(/\/$/, "");
  return trimmed.endsWith("/bconnect") ? trimmed : `${trimmed}/bconnect`;
}

export function getConfig(): BaramundiConfig {
  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) {
    const msg = parsed.error.issues
      .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
      .join("; ");
    throw new Error(`Invalid environment configuration: ${msg}`);
  }

  const env = parsed.data;

  const cert = decodeBase64(env.BARAMUNDI_CLIENT_CERT_BASE64);
  const key = decodeBase64(env.BARAMUNDI_CLIENT_KEY_BASE64);
  const gatewayCa = decodeBase64(env.BARAMUNDI_GATEWAY_CA_BASE64);
  const pfx = undefined;
  const ignoreGatewayCa = env.BARAMUNDI_IGNORE_GATEWAY_CA ?? (gatewayCa ? false : true);

  if (!(cert && key)) {
    throw new Error(
      "TLS client auth material missing. Provide both BARAMUNDI_CLIENT_CERT_BASE64 and BARAMUNDI_CLIENT_KEY_BASE64."
    );
  }

  if (!Number.isFinite(env.REQUEST_TIMEOUT_MS) || env.REQUEST_TIMEOUT_MS <= 0) {
    throw new Error("REQUEST_TIMEOUT_MS must be a positive integer.");
  }

  if (!Number.isFinite(env.MCP_HTTP_PORT) || env.MCP_HTTP_PORT <= 0) {
    throw new Error("MCP_HTTP_PORT must be a positive integer.");
  }

  const httpPath = env.MCP_HTTP_PATH.startsWith("/") ? env.MCP_HTTP_PATH : `/${env.MCP_HTTP_PATH}`;

  return {
    serverUrl: normalizeServerUrl(env.BARAMUNDI_SERVER_URL),
    httpHost: env.MCP_HTTP_HOST,
    httpPort: env.MCP_HTTP_PORT,
    httpPath,
    apiKey: undefined,
    apiKeyHeader: "X-API-Key",
    allowWriteOperations: env.ALLOW_WRITE_OPERATIONS,
    requestTimeoutMs: env.REQUEST_TIMEOUT_MS,
    ignoreGatewayCa,
    gatewayCa,
    cert,
    key,
    pfx,
    passphrase: undefined
  };
}
